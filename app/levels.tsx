import { useCallback, useState } from "react";
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { HubLink, HubScreen } from "../src/components/HubScreen";
import { PuzzleProgress, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { difficultyLabels, isLevelUnlocked, levels } from "../src/data/levels";
import { lessonCatalog } from "../src/data/lessonDocument";
import { loadOpenRounds } from "../src/database";
import { useAppStore } from "../src/store";
import { fonts } from "../src/theme";

export default function Levels() {
  const { browse } = useLocalSearchParams<{ browse?: string }>();
  const lessons = browse === "lessons";
  const player = useAppStore((state) => state.player);
  const ready = useAppStore((state) => state.ready);
  const progress = useAppStore((state) => state.progress);
  const [unfinished, setUnfinished] = useState<{ playerId: string; ids: string[] }>();
  const [focusedLevel, setFocusedLevel] = useState<string>();

  useFocusEffect(useCallback(() => {
    if (player) setUnfinished({ playerId: player.id, ids: loadOpenRounds(player.id).map((round) => round.levelId) });
  }, [player]));

  if (!ready) return <HubScreen active="trail"><Text style={puzzleText.body}>Binubuksan ang mga antas…</Text></HubScreen>;
  if (!player) return <Redirect href="/login" />;

  const completedCount = levels.filter((level) => progress[level.id]?.status === "COMPLETED").length;

  return (
    <HubScreen active="trail">
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={puzzleText.title}>{lessons ? "Mga Aralin" : "Mga Antas ng Laro"}</Text>
        {!lessons && <PuzzleProgress count={completedCount} total={levels.length} label="natapos na antas" />}
      </View>
      <View style={styles.modePicker}>
        <TrailMode label="Mga Antas" active={!lessons} onPress={() => router.setParams({ browse: "trail" })} />
        <TrailMode label="Mga Aralin" active={lessons} onPress={() => router.setParams({ browse: "lessons" })} />
      </View>

      {lessons ? <View>
        {Object.entries(lessonCatalog).map(([id, lesson]) => (
          <HubLink key={id} icon={id === "sanggunian" ? "list-outline" : "book-outline"} label={lesson.title}
            onPress={() => router.push(`/aralin/${id}`)} />
        ))}
      </View> : <View>
        {levels.map((level, index) => {
          const record = progress[level.id];
          const unlocked = isLevelUnlocked(level, progress);
          const completed = record?.status === "COMPLETED";
          const ongoing = unfinished?.playerId === player.id && unfinished.ids.includes(level.id);
          const current = unlocked && !completed;
          const previousComplete = index > 0 && progress[levels[index - 1].id]?.status === "COMPLETED";
          const action = ongoing ? "Ituloy ang Antas" : completed ? "Laruin Muli ang Antas" : "Simulan ang Aralin";
          const status = !unlocked ? "Sarado pa" : ongoing ? "Sinimulan na" : completed ? `${record.stars} sa 3 bituin` : "Handa nang laruin";

          return (
            <Pressable
              key={level.id}
              accessible
              accessibilityRole="button"
              accessibilityState={{ disabled: !unlocked }}
              accessibilityLabel={`Antas ${level.number}, ${difficultyLabels[level.difficulty]}, ${level.title}, ${status}${unlocked ? `, ${action}` : ""}`}
              disabled={!unlocked}
              onPress={() => router.push(`/lesson/${level.id}`)}
              onFocus={() => setFocusedLevel(level.id)}
              onBlur={() => setFocusedLevel(undefined)}
              style={({ pressed }) => [styles.stop, focusedLevel === level.id && styles.focusedStop, pressed && styles.pressed]}
            >
              <View style={styles.rail}>
                {index > 0 && <View style={[styles.connector, styles.incoming, previousComplete && styles.connectorComplete]} />}
                {index < levels.length - 1 && <View style={[styles.connector, styles.outgoing, completed && styles.connectorComplete]} />}
                <View style={[styles.node, current && styles.nodeCurrent, completed && styles.nodeComplete]}>
                  <Ionicons name={!unlocked ? "lock-closed" : ongoing ? "play" : completed ? "checkmark" : "flag"}
                    size={21} color={puzzle.grape} />
                </View>
              </View>
              <View style={[styles.stopCopy, current && styles.currentCopy]}>
                <Text style={styles.metadata}>Antas {level.number} / {difficultyLabels[level.difficulty]}</Text>
                <Text style={styles.levelTitle}>{level.title}</Text>
                <Text style={styles.status}>{current && !ongoing ? action : status}</Text>
                {completed && <Text style={styles.status}>Pinakamataas na puntos: {record.bestScore}</Text>}
              </View>
              {unlocked && <Ionicons name="chevron-forward" size={18} color={puzzle.grape} style={styles.chevron} />}
            </Pressable>
          );
        })}
      </View>}
    </HubScreen>
  );
}

function TrailMode({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.mode, active && styles.modeActive, focused && styles.modeFocused, pressed && styles.pressed]}
    >
      <Text style={[styles.modeLabel, active && styles.modeLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 12 },
  modePicker: { flexDirection: "row", backgroundColor: puzzle.lilac, borderRadius: 15, padding: 4, gap: 4 },
  mode: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "transparent" },
  modeActive: { backgroundColor: puzzle.grape },
  modeFocused: { borderColor: puzzle.ink },
  modeLabel: { color: puzzle.grape, fontFamily: fonts.button, fontSize: 15 },
  modeLabelActive: { color: puzzle.white },
  stop: { minHeight: 91, flexDirection: "row", alignItems: "center", gap: 12, paddingRight: 10, borderRadius: 15 },
  focusedStop: { outlineWidth: 2, outlineColor: puzzle.grape, outlineStyle: "solid" },
  pressed: { opacity: 0.72 },
  rail: { width: 58, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
  connector: { position: "absolute", width: 4, left: 27, backgroundColor: puzzle.lilac },
  connectorComplete: { backgroundColor: puzzle.grape },
  incoming: { top: 0, bottom: "50%" },
  outgoing: { top: "50%", bottom: 0 },
  node: { width: 47, height: 45, borderRadius: 14, backgroundColor: puzzle.lilac, alignItems: "center", justifyContent: "center", borderBottomWidth: 4, borderBottomColor: puzzle.white },
  nodeCurrent: { width: 54, height: 51, backgroundColor: puzzle.sunshine, borderBottomColor: puzzle.grape },
  nodeComplete: { backgroundColor: puzzle.mint, borderBottomColor: puzzle.success },
  stopCopy: { flex: 1, paddingVertical: 11, borderBottomColor: puzzle.lilac, borderBottomWidth: 1, gap: 1 },
  currentCopy: { paddingLeft: 11, backgroundColor: puzzle.white, borderRadius: 12, borderBottomWidth: 0 },
  metadata: { fontFamily: fonts.body, fontSize: 13, color: puzzle.grape },
  levelTitle: { color: puzzle.ink, fontFamily: fonts.heading, fontSize: 16 },
  status: { color: puzzle.ink, fontFamily: fonts.body, fontSize: 14 },
  chevron: { marginLeft: -2 },
});
