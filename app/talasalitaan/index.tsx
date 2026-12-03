import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { HubLink, HubScreen } from "../../src/components/HubScreen";
import { PuzzleProgress, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { vocabularyStages } from "../../src/data/vocabularyActivities";
import { useAppStore } from "../../src/store";
import { colors, surface } from "../../src/theme";

const gameColors = [puzzle.sunshine, colors.teal, puzzle.mint, puzzle.lilac];
const gameEdges = [colors.yellowEdge, colors.tealEdge, colors.leafEdge, colors.edge];

export default function VocabularyTrail() {
  const ready = useAppStore((state) => state.ready);
  const player = useAppStore((state) => state.player);
  const completed = useAppStore((state) => state.vocabularyCompleted);
  const [focused, setFocused] = useState<number>();

  if (!ready) return <HubScreen active="vocabulary"><Text style={puzzleText.body}>Binubuksan ang talasalitaan…</Text></HubScreen>;
  if (!player) return <Redirect href="/login" />;

  return <HubScreen active="vocabulary">
    <View style={styles.progress}>
      <Text accessibilityRole="header" style={puzzleText.title}>Talasalitaan</Text>
      <PuzzleProgress count={completed.length} total={vocabularyStages.length} label="natapos na laro" />
    </View>
    <View style={styles.trail}>
      {vocabularyStages.map((stage, index) => {
        const done = completed.includes(index + 1);
        const status = done ? "Laruin muli" : "Magsimula";
        return <Pressable key={stage.title} accessibilityRole="button"
          accessibilityLabel={`${stage.title}. ${stage.detail}. ${status}`}
          onPress={() => router.push(`/talasalitaan/${index + 1}`)}
          onFocus={() => setFocused(index)} onBlur={() => setFocused(undefined)}
          style={({ pressed }) => [styles.card, focused === index && styles.focused, pressed && styles.pressed]}
        >
          <View style={[styles.marker, { backgroundColor: gameColors[index], borderBottomColor: gameEdges[index] }]} accessible={false}>
            <Ionicons name={stage.icon} size={26} color={puzzle.ink} />
          </View>
          <View style={styles.description}>
            <Text style={puzzleText.heading}>{stage.title}</Text>
            <Text style={puzzleText.caption}>{stage.detail}</Text>
            <Text style={[puzzleText.caption, done && styles.statusDone]}>{status}</Text>
          </View>
          <Ionicons name={done ? "checkmark-circle" : "chevron-forward"} size={23}
            color={done ? puzzle.success : puzzle.grape} />
        </Pressable>;
      })}
    </View>
    <View style={styles.dictionary}>
      <HubLink icon="search-outline" tint={puzzle.sunshine} label="Buksan ang Diksyunaryo"
        detail="Hanapin ang baybay at kahulugan ng salita" onPress={() => router.push("/diksyunaryo")} />
    </View>
  </HubScreen>;
}

const styles = StyleSheet.create({
  progress: { backgroundColor: puzzle.mint, borderRadius: 22, padding: 15, gap: 7, borderBottomWidth: 5, borderBottomColor: colors.leafEdge },
  trail: { gap: 10 },
  card: { ...surface, minHeight: 86, flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 10 },
  focused: { borderColor: puzzle.grape },
  marker: { width: 51, height: 50, borderRadius: 15, borderBottomWidth: 4, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.83, transform: [{ translateY: 2 }] },
  description: { flex: 1, paddingVertical: 9 },
  statusDone: { color: puzzle.success },
  dictionary: { backgroundColor: puzzle.white, borderRadius: 13, paddingHorizontal: 8 },
});
