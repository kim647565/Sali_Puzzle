import { PropsWithChildren, type ReactNode, useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { GestureDetector, type NativeGesture } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { Level } from "../types";
import { gameLabels } from "../data/gameGuide";
import { useAppStore } from "../store";
import { colors, fonts } from "../theme";
import { Button } from "./Button";
import { ScreenFooter } from "./Screen";

export const puzzle = {
  paper: colors.paper,
  sunshine: colors.amber,
  ink: colors.ink,
  grape: colors.primary,
  lilac: colors.line,
  white: colors.white,
  success: colors.primary,
  mint: colors.leaf,
  error: colors.error,
  blush: colors.errorBackground,
} as const;

type PuzzleScreenProps = PropsWithChildren<{
  level: Level;
  stage: "Hanap-Salita" | typeof gameLabels.crossword | "Resulta";
  scrollGesture?: NativeGesture;
  footer?: ReactNode;
}>;

export function PuzzleScreen({ level, stage, scrollGesture, children, footer }: PuzzleScreenProps) {
  const { height, fontScale } = useWindowDimensions();
  const inlineFooter = height < 520 || fontScale > 1.4;
  const practice=useAppStore(s=>s.round?.practice);
  const audioOn = useAppStore((state) => state.preferences.soundEffects);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const content = (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      style={styles.viewport}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.scroll}
      scrollEnabled={!scrollGesture || contentHeight > viewportHeight + 1}
      onLayout={scrollGesture ? (event) => setViewportHeight(event.nativeEvent.layout.height) : undefined}
      onContentSizeChange={scrollGesture ? (_, height) => setContentHeight(height) : undefined}
    >
      <View style={styles.content}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Bumalik" onPress={() => router.canGoBack() ? router.back() : router.replace("/levels")} style={({ pressed }) => [styles.icon, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={22} color={puzzle.ink} />
          </Pressable>
          <Text style={styles.stage}>Antas {level.number} / {stage}</Text>
          <Pressable accessibilityRole="switch" accessibilityLabel="Tunog ng sagot" accessibilityState={{ checked: audioOn }} onPress={() => useAppStore.getState().setPreference("soundEffects", !audioOn)} style={({ pressed }) => [styles.icon, audioOn && styles.audioOn, pressed && styles.pressed]}>
            <Ionicons name={audioOn ? "volume-high" : "volume-mute"} size={22} color={audioOn ? puzzle.white : puzzle.ink} />
          </Pressable>
        </View>
        {practice&&<Text style={puzzleText.label}>Mode ng Pagsasanay</Text>}
        {practice && stage!=="Resulta"&&<Text style={puzzleText.caption}>Ang iyong puntos sa pagsasanay ay hindi makaaapekto sa opisyal mong tala.</Text>}
        {children}
        {inlineFooter && footer}
      </View>
    </ScrollView>
  );
  return (
    <SafeAreaView style={styles.safe}>
      {scrollGesture ? <GestureDetector gesture={scrollGesture}>{content}</GestureDetector> : content}
      {!inlineFooter && footer && <ScreenFooter>{footer}</ScreenFooter>}
    </SafeAreaView>
  );
}

export function PuzzleProgress({ count, total, label, points }: { count: number; total: number; label: string; points?: number }) {
  return (
    <View style={styles.progress}>
      <View style={styles.progressRow}>
        <Text style={styles.progressText}>{count} sa {total} {label}</Text>
        {points !== undefined && <Text style={styles.progressText}>{points} puntos</Text>}
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: total, now: count }} style={styles.track}>
        {Array.from({ length: total }, (_, index) => <View key={index} style={[styles.segment, index < count && styles.filled]} />)}
      </View>
    </View>
  );
}

export const puzzleText = StyleSheet.create({
  title: { color: puzzle.ink, fontSize: 33, lineHeight: 42, fontFamily: fonts.heading, letterSpacing: -1.1 },
  heading: { color: puzzle.ink, fontSize: 19, lineHeight: 26, fontFamily: fonts.heading },
  body: { color: puzzle.ink, fontSize: 16, lineHeight: 24, fontFamily: fonts.body },
  label: { color: puzzle.ink, fontSize: 14, lineHeight: 21, fontFamily: fonts.button },
  caption: { color: colors.muted, fontSize: 14, lineHeight: 19, fontFamily: fonts.body },
});

export function PuzzleButton({ children, onPress, quiet = false, sunshine = false, disabled = false }: PropsWithChildren<{
  onPress: () => void;
  quiet?: boolean;
  sunshine?: boolean;
  disabled?: boolean;
}>) {
  return <Button variant={sunshine ? "secondary" : quiet ? "quiet" : "primary"} onPress={onPress} disabled={disabled}>{children}</Button>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: puzzle.paper },
  viewport: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: { width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 14 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingBottom: 9, borderBottomWidth: 2, borderBottomColor: puzzle.lilac },
  icon: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: puzzle.white, borderWidth: 2, borderColor: puzzle.lilac },
  audioOn: { backgroundColor: puzzle.grape, borderColor: puzzle.grape },
  stage: { flexShrink: 1, textAlign: "center", color: puzzle.grape, fontSize: 14, fontFamily: fonts.button },
  progress: { gap: 7 },
  progressRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 4 },
  progressText: { color: puzzle.ink, fontFamily: fonts.button, fontSize: 14 },
  track: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 10, borderRadius: 8, backgroundColor: puzzle.lilac },
  filled: { backgroundColor: colors.tealEdge },
  pressed: { opacity: 0.72 },
});
