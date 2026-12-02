import { Redirect, router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { HubLink, HubScreen } from "../src/components/HubScreen";
import { LetterTiles } from "../src/components/LetterTiles";
import { PuzzleButton, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { difficultyLabels, getLevel, isLevelUnlocked, levels } from "../src/data/levels";
import { loadEarnedPoints } from "../src/database";
import { useAppStore } from "../src/store";
import { fonts } from "../src/theme";

const stages = [
  { label: "Aralin", icon: "book" },
  { label: "Hanap-Salita", icon: "search" },
  { label: "Pahalang-Pababa", icon: "grid" },
] as const;

export default function Home() {
  const player = useAppStore((state) => state.player);
  const progress = useAppStore((state) => state.progress);
  const round = useAppStore((state) => state.round);
  const ready = useAppStore((state) => state.ready);
  const [total, setTotal] = useState<{ playerId: string; points: number }>();
  const [profileFocused, setProfileFocused] = useState(false);

  useFocusEffect(useCallback(() => {
    if (player) setTotal({ playerId: player.id, points: loadEarnedPoints(player.id) });
  }, [player]));

  if (!ready) return <HubScreen active="home"><Text style={puzzleText.body}>Kinukuha ang tala ng paglalaro?</Text></HubScreen>;
  if (!player) return <Redirect href="/login" />;

  const completed = levels.filter((level) => progress[level.id]?.status === "COMPLETED");
  const next = levels.find((level) => isLevelUnlocked(level, progress) && progress[level.id]?.status !== "COMPLETED");
  const ongoing = round && !round.result ? getLevel(round.levelId) : undefined;
  const crosswordReady = !!round && !!ongoing && ongoing.huntWords.every((word) => round.found[word]);
  const points = total?.playerId === player.id ? total.points : 0;
  const featured = ongoing ?? next;
  const tileWord = featured?.huntWords.find((word) => word.length <= 4) ?? "SALI";
  const currentStage = ongoing ? (crosswordReady ? 2 : 1) : 0;

  function play() {
    if (ongoing) router.push(crosswordReady ? `/crossword/${ongoing.id}` : `/word-hunt/${ongoing.id}`);
    else if (next) router.push(`/lesson/${next.id}`);
    else router.navigate("/levels?browse=trail");
  }

  return (
    <HubScreen active="home">
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text style={styles.brand}>Sali Puzzle</Text>
          <Text accessibilityRole="header" style={puzzleText.title}>Kumusta, {player.nickname}!</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Magpalit ng manlalaro" onPress={() => router.push("/login")}
          onFocus={() => setProfileFocused(true)} onBlur={() => setProfileFocused(false)}
          style={({ pressed }) => [styles.avatar, profileFocused && styles.avatarFocused, pressed && styles.pressed]}>
          <Text style={styles.avatarLetter}>{[...player.nickname][0]?.toUpperCase()}</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>{featured ? `Yugto ${featured.number} / ${difficultyLabels[featured.difficulty]}` : "Tapos na ang lahat ng yugto"}</Text>
          <Ionicons name={featured ? "extension-puzzle" : "trophy"} size={21} color={puzzle.sunshine} />
        </View>
        <Text accessibilityRole="header" style={styles.lesson}>{featured?.title ?? "Nalutas mo ang lahat ng palaisipan!"}</Text>
        <LetterTiles word={tileWord} />
        <PuzzleButton sunshine onPress={play}>
          {ongoing ? (crosswordReady ? "Ituloy ang Pahalang-Pababa" : "Ituloy ang Hanap-Salita") : next ? "Simulan ang Aralin" : "Laruin Muli ang Isang Yugto"}
        </PuzzleButton>
      </View>

      {featured && <View accessible style={styles.stages} accessibilityLabel={`Kasalukuyang bahagi ng laro, ${stages[currentStage].label}`}>
        {stages.map(({ label, icon }, index) => (
          <View key={label} style={styles.stage}>
            <View style={[styles.stageIcon, index === currentStage && styles.stageActive, index < currentStage && styles.stageDone]}>
              <Ionicons name={index < currentStage ? "checkmark" : icon} size={17} color={index === currentStage ? puzzle.white : puzzle.grape} />
            </View>
            <Text style={[styles.stageLabel, index === currentStage && styles.stageLabelActive]}>{label}</Text>
          </View>
        ))}
      </View>}

      <View style={styles.progress}>
        <View style={styles.progressHeading}>
          <Text accessibilityRole="header" style={puzzleText.heading}>Mga Natapos Mo</Text>
          <View style={styles.points}>
            <Ionicons name="star" size={17} color={puzzle.grape} />
            <Text style={puzzleText.label}>{points} puntos</Text>
          </View>
        </View>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="Mga natapos na yugto" accessibilityValue={{ min: 0, max: levels.length, now: completed.length }}>
          {levels.map((level) => <View key={level.id} style={[styles.segment, progress[level.id]?.status === "COMPLETED" && styles.filled]} />)}
        </View>
        <Text style={puzzleText.body}>{completed.length} sa {levels.length} yugto ang natapos</Text>
      </View>

      <View>
        {ongoing && next && next.id !== ongoing.id && <HubLink icon="play-outline" label="Laruin ang Susunod na Yugto" onPress={() => router.push(`/lesson/${next.id}`)} />}
        <HubLink icon="book-outline" label="Tingnan ang mga Aralin" onPress={() => router.push("/levels?browse=lessons")} />
        <HubLink icon="help-buoy-outline" label="Paano Maglaro" tint={puzzle.mint} onPress={() => router.push("/how-to-play")} />
      </View>
    </HubScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  greeting: { flex: 1, gap: 2 },
  brand: { color: puzzle.grape, fontFamily: fonts.button, fontSize: 15 },
  avatar: { borderRadius: 16, backgroundColor: puzzle.lilac, borderColor: puzzle.lilac, borderWidth: 2, width: 50, height: 50, alignItems: "center", justifyContent: "center" },
  avatarFocused: { borderColor: puzzle.grape },
  avatarLetter: { color: puzzle.grape, fontSize: 21, fontFamily: fonts.heading },
  pressed: { opacity: 0.72 },
  hero: { borderRadius: 25, backgroundColor: puzzle.grape, padding: 18, gap: 8, borderBottomWidth: 5, borderBottomColor: puzzle.ink },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  heroLabel: { color: puzzle.lilac, fontFamily: fonts.button, fontSize: 13, flexShrink: 1 },
  lesson: { color: puzzle.white, fontFamily: fonts.heading, fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  stages: { flexDirection: "row", paddingVertical: 2 },
  stage: { flex: 1, alignItems: "center", gap: 5, paddingHorizontal: 2 },
  stageIcon: { width: 35, height: 34, borderRadius: 11, backgroundColor: puzzle.lilac, alignItems: "center", justifyContent: "center" },
  stageActive: { backgroundColor: puzzle.grape },
  stageDone: { backgroundColor: puzzle.mint },
  stageLabel: { color: puzzle.ink, fontSize: 13, fontFamily: fonts.body, textAlign: "center" },
  stageLabelActive: { fontFamily: fonts.button, color: puzzle.grape },
  progress: { gap: 8, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: puzzle.lilac },
  progressHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  points: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: puzzle.sunshine, borderRadius: 9 },
  track: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 7, borderRadius: 4, backgroundColor: puzzle.lilac },
  filled: { backgroundColor: puzzle.grape },
});
