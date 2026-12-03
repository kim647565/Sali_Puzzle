import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { HubLink } from "../../src/components/HubScreen";
import { PuzzleProgress, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { ScreenHeader } from "../../src/components/ScreenHeader";
import { vocabularyStages } from "../../src/data/vocabularyActivities";
import { useAppStore } from "../../src/store";

export default function VocabularyTrail() {
  const ready = useAppStore((state) => state.ready);
  const player = useAppStore((state) => state.player);
  const completed = useAppStore((state) => state.vocabularyProgress);
  const [focused, setFocused] = useState<number>();

  if (!ready) return <Screen><Text>Binubuksan ang talasalitaan…</Text></Screen>;
  if (!player) return <Redirect href="/login" />;

  return <Screen background={puzzle.paper}>
    <ScreenHeader title="Talasalitaan" subtitle="Florante at Laura" backLabel="Bumalik sa Simula"
      back={() => router.dismissTo("/home")} />
    <View style={styles.progress}>
      <PuzzleProgress count={completed} total={vocabularyStages.length} label="natapos na gawain" />
    </View>
    <View style={styles.trail}>
      {vocabularyStages.map((stage, index) => {
        const locked = index > completed;
        const done = index < completed;
        const current = index === completed;
        const status = done ? "Natapos" : locked ? "Sarado pa" : "Susunod na gawain";
        return <Pressable key={stage.title} disabled={locked} accessibilityRole="button"
          accessibilityState={{ disabled: locked }} accessibilityLabel={`${index + 1}. ${stage.title}. ${stage.detail}. ${status}`}
          onPress={() => router.push(`/talasalitaan/${index + 1}`)}
          onFocus={() => setFocused(index)} onBlur={() => setFocused(undefined)}
          style={({ pressed }) => [styles.card, current && styles.current, focused === index && styles.focused, pressed && styles.pressed]}
        >
          <View style={styles.rail} accessible={false}>
            {index > 0 && <View style={[styles.connector, styles.incoming]} />}
            {index < vocabularyStages.length - 1 && <View style={[styles.connector, styles.outgoing]} />}
            <View style={[styles.marker, done && styles.markerDone, current && styles.markerCurrent]}>
              <Text style={puzzleText.label}>{index + 1}</Text>
            </View>
          </View>
          <View style={styles.description}>
            <Text style={puzzleText.label}>{stage.title}</Text>
            <Text style={puzzleText.caption}>{stage.detail}</Text>
            <Text style={[puzzleText.caption, current && styles.statusCurrent, done && styles.statusDone]}>{status}</Text>
          </View>
          <Ionicons name={done ? "checkmark-circle" : locked ? "lock-closed-outline" : stage.icon} size={23}
            color={done ? puzzle.success : puzzle.grape} />
        </Pressable>;
      })}
    </View>
    <View style={styles.dictionary}>
      <HubLink icon="search-outline" tint={puzzle.sunshine} label="Buksan ang Diksyunaryo"
        detail="Hanapin ang baybay at kahulugan ng salita" onPress={() => router.push("/diksyunaryo")} />
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  progress: { padding: 12, borderRadius: 13, backgroundColor: puzzle.white },
  trail: { gap: 1 },
  card: { minHeight: 77, flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 8, borderWidth: 2, borderColor: "transparent", borderRadius: 13 },
  current: { backgroundColor: puzzle.white, borderColor: puzzle.lilac },
  focused: { borderColor: puzzle.grape },
  rail: { width: 40, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
  connector: { position: "absolute", width: 2, backgroundColor: puzzle.lilac },
  incoming: { top: -2, bottom: "50%" },
  outgoing: { top: "50%", bottom: -3 },
  marker: { width: 35, height: 35, borderRadius: 9, backgroundColor: puzzle.lilac, alignItems: "center", justifyContent: "center" },
  markerDone: { backgroundColor: puzzle.mint },
  markerCurrent: { backgroundColor: puzzle.sunshine },
  pressed: { opacity: 0.72 },
  description: { flex: 1, paddingVertical: 9 },
  statusCurrent: { color: puzzle.grape },
  statusDone: { color: puzzle.success },
  dictionary: { backgroundColor: puzzle.white, borderRadius: 13, paddingHorizontal: 8 },
});
