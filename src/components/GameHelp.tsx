import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type PropsWithChildren } from "react";
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PuzzleButton, puzzle, puzzleText } from "./PuzzleScreen";

export function Instructions({ children }: { children: string }) {
  return <View style={styles.guide}>
    <Text accessibilityRole="header" style={puzzleText.label}>Panuto</Text>
    <Text style={puzzleText.body}>{children}</Text>
  </View>;
}

type Definition = { word: string; definition: string; answer?: () => void };

export function useDefinition() {
  const [entry, setEntry] = useState<Definition>();
  const close = () => setEntry(undefined);
  function show(entry: Definition) {
    Keyboard.dismiss();
    setEntry(entry);
  }
  const dialog = entry && (
    <Modal transparent animationType="none" onRequestClose={close}>
      <SafeAreaView style={styles.shade} accessibilityViewIsModal onAccessibilityEscape={close}>
        <View style={styles.dialog}>
          <ScrollView contentContainerStyle={styles.details} keyboardShouldPersistTaps="handled">
            <Text style={puzzleText.caption}>Kahulugan</Text>
            <Text accessibilityRole="header" style={puzzleText.heading}>{entry.word}</Text>
            <Text style={puzzleText.body}>{entry.definition}</Text>
            {entry.answer && <PuzzleButton onPress={() => { close(); entry.answer?.(); }}>Gamitin bilang sagot</PuzzleButton>}
            <PuzzleButton quiet onPress={close}>Isara</PuzzleButton>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
  return { show, dialog };
}

export function WordButton({ word, onPress, found, large }: {
  word: string; onPress: () => void; found?: boolean; large?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" onPress={onPress}
    accessibilityLabel={`${word}${found ? ", nahanap na" : ""}, tingnan ang kahulugan`}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.word, found && styles.found, (pressed || focused) && styles.highlight]}>
    {found && <Ionicons accessible={false} name="checkmark-circle" size={18} color={puzzle.success} />}
    <Text style={[large ? puzzleText.heading : puzzleText.label, styles.link]}>{word}</Text>
    <Ionicons accessible={false} name="book-outline" size={17} color={puzzle.grape} />
  </Pressable>;
}

export function GameGrid({ children, columns, onZoom, dragSelection }: PropsWithChildren<{
  columns: number; dragSelection?: boolean; onZoom?: (zoomed: boolean) => void;
}>) {
  const [focused, setFocused] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const size = Math.ceil(48 * Math.min(1.5, Math.max(1, fontScale)));
  return <View style={styles.grid} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: zoom }}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.zoom, (pressed || focused) && styles.highlight]}
      onPress={() => { onZoom?.(!zoom); setZoom(!zoom); }}>
      <Ionicons accessible={false} name={zoom ? "contract-outline" : "expand-outline"} size={19} color={puzzle.grape} />
      <Text style={[puzzleText.label, styles.flex]}>{zoom ? "Ibalik sa dating laki" : "Palakihin ang mga titik"}</Text>
    </Pressable>
    {zoom ? <>
      <Text style={puzzleText.caption}>I-scroll pakaliwa o pakanan para makita ang iba pang titik.{dragSelection ? " Pindutin ang una at huling titik para pumili." : ""}</Text>
      <ScrollView horizontal nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={styles.zoomContent}>
        <View style={{ width: Math.max(width * 1.2, (size + 3) * columns + 20) }}>{children}</View>
      </ScrollView>
    </> : children}
  </View>;
}

const styles = StyleSheet.create({
  guide: { backgroundColor: puzzle.white, borderLeftColor: puzzle.sunshine, borderLeftWidth: 4, borderRadius: 12, padding: 12, gap: 4 },
  shade: { flex: 1, backgroundColor: "rgba(20,12,40,0.55)", justifyContent: "center", alignItems: "center" },
  dialog: { width: "92%", maxWidth: 460, maxHeight: "90%", backgroundColor: puzzle.white, borderRadius: 18, overflow: "hidden" },
  details: { padding: 18, gap: 12 },
  word: { flexDirection: "row", alignSelf: "flex-start", alignItems: "center", maxWidth: "100%", minHeight: 48, gap: 6, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: puzzle.white, borderWidth: 2, borderRadius: 14, borderColor: puzzle.lilac },
  link: { flexShrink: 1, textDecorationLine: "underline", color: puzzle.grape },
  found: { backgroundColor: puzzle.mint },
  highlight: { borderColor: puzzle.grape, backgroundColor: puzzle.lilac },
  grid: { gap: 6 },
  zoom: { flexDirection: "row", alignItems: "center", alignSelf: "flex-end", minHeight: 48, gap: 6, borderRadius: 10, paddingHorizontal: 8, borderWidth: 2, borderColor: "transparent" },
  zoomContent: { flexGrow: 1, justifyContent: "center" },
  flex: { flexShrink: 1 },
});
