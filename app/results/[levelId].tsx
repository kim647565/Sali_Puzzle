import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { Button } from "../../src/components/Button";
import { Screen } from "../../src/components/Screen";
import { PuzzleButton, PuzzleScreen, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { getLevel, levels } from "../../src/data/levels";
import { gameLabels } from "../../src/data/gameGuide";
import { loadPuzzleMistakes } from "../../src/database";
import { formatDuration, pointsPerAnswer, roundFeedback } from "../../src/engines/round";
import { useAppStore } from "../../src/store";
import { colors, fonts, surface } from "../../src/theme";

import {Review,practice} from "../../src/components/Practice";
const starReveal = FadeInDown.duration(300).reduceMotion(ReduceMotion.System);

export default function Results() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const level = getLevel(levelId);
  const round = useAppStore((state) => state.round);
  if (!level || round?.levelId !== level.id || !round.result) {
    return <Screen><Text>Tapusin ang dalawang palaisipan para makita ang resulta.</Text><Button onPress={() => router.replace("/levels")}>Tingnan ang mga antas</Button></Screen>;
  }

  const { score, accuracy, stars, completedAt } = round.result;
  if(round.practice){
    const kind=round.practice;
    return <PuzzleScreen level={level} stage="Resulta">
    <Text style={puzzleText.heading}>{level.title}</Text>
    <Text style={puzzleText.body}>Tamang sagot • {round.solved.length+Object.keys(round.found).length}{"\n"}Maling sagot • {round.wrong}{"\n"}Katumpakan • {Math.round(accuracy)}%{"\n"}Oras ng pagsasanay • {formatDuration(Math.floor(round.elapsedMs/1000))}</Text>
    {round.wrong>0&&<Review id={round.id} levelId={level.id} logs={round.answers}/>}
    <PuzzleButton onPress={()=>practice(level.id,kind)}>Magsanay Muli</PuzzleButton>
    <PuzzleButton quiet onPress={()=>router.dismissTo("/levels")}>Bumalik sa Mga Antas</PuzzleButton>
    </PuzzleScreen>
  }
  const next = levels.find((item) => item.number === level.number + 1);
  const wordHuntCorrect = Object.keys(round.found).length;
  const crosswordCorrect = round.solved.length;
  const maxScore = (level.huntWords.length + level.clues.length) * pointsPerAnswer;
  const mistakes = loadPuzzleMistakes(round.playerId, round.id);
  const hasBreakdown = mistakes.wordHunt + mistakes.crossword === round.wrong;
  const puzzles = [
    { label: "Hanap-Salita", correct: wordHuntCorrect, total: level.huntWords.length, wrong: mistakes.wordHunt },
    { label: "Krosword", correct: crosswordCorrect, total: level.clues.length, wrong: mistakes.crossword },
  ];
  const stats = [
    ["Mga tamang sagot", String(wordHuntCorrect + crosswordCorrect)],
    ["Mga maling sagot", String(round.wrong)],
    ["Mga ginamit na pahiwatig", String(round.hints)],
    ["Oras ng paglalaro", formatDuration(Math.floor(round.elapsedMs / 1000))],
    ["Petsa ng pagtatapos", new Date(completedAt).toLocaleDateString("fil-PH")],
  ];

  return (
    <PuzzleScreen level={level} stage="Resulta" footer={
      <PuzzleButton onPress={() => router.replace(next ? `/lesson/${next.id}` : "/levels")}>{next ? "Laruin ang Susunod na Antas" : "Tingnan ang mga Antas"}</PuzzleButton>
    }>
      <View>
        <Text accessibilityRole="header" style={puzzleText.title}>{gameLabels.levelCompleted}</Text>
        <Text style={puzzleText.body}>{level.title}</Text>
      </View>
      <View style={styles.scoreCard}>
        <Animated.View entering={starReveal} accessible accessibilityLabel={`${stars} sa 3 bituin`} style={styles.stars}>
          {[1, 2, 3].map((index) => <Ionicons key={index} name={index <= stars ? "star" : "star-outline"} size={index === 2 ? 48 : 37} color={puzzle.grape} />)}
        </Animated.View>
        <Text style={styles.score}>{score} sa {maxScore} puntos</Text>
        <Text style={puzzleText.label}>{round.wrong === 0 ? gameLabels.perfect : gameLabels.congrats}</Text>
        <Text style={puzzleText.label}>{gameLabels.accuracy} {Math.round(accuracy)}%</Text>
        <Text style={puzzleText.body}>{next ? `Maaari nang laruin ang Antas ${next.number}` : "Natapos mo ang lahat ng antas!"}</Text>
      </View>
      <View style={styles.feedback}>
        <Text accessibilityRole="header" style={puzzleText.heading}>Gabay sa susunod na laro</Text>
        <Text style={puzzleText.body}>{roundFeedback(round, mistakes)}</Text>
      </View>
      <View style={styles.breakdown}>
        <Text accessibilityRole="header" style={puzzleText.heading}>Puntos sa bawat palaisipan</Text>
        {puzzles.map(({ label, correct, total, wrong }) => (
          <View key={label} style={styles.puzzleResult}>
            <Text style={puzzleText.label}>{label}</Text>
            <Text style={puzzleText.body}>{correct * pointsPerAnswer} sa {total * pointsPerAnswer} puntos</Text>
            {hasBreakdown && <Text style={puzzleText.caption}>{correct} tama, {wrong} maling sagot</Text>}
          </View>
        ))}
      </View>
      <View style={styles.stats}>
        {stats.map(([label, value]) => (
          <View key={label} style={styles.stat}>
            <Text style={puzzleText.heading}>{value}</Text>
            <Text style={puzzleText.body}>{label}</Text>
          </View>
        ))}
      </View>
      {round.wrong>0&&<Review id={round.id} levelId={level.id}/>}
      <PuzzleButton quiet onPress={() => router.replace(`/lesson/${level.id}`)}>Laruin Muli ang Antas</PuzzleButton>
      <PuzzleButton quiet onPress={() => router.push("/records")}>{gameLabels.viewRecords}</PuzzleButton>
      <PuzzleButton quiet onPress={() => router.dismissTo("/home")}>Bumalik sa Simula</PuzzleButton>
    </PuzzleScreen>
  );
}

const styles = StyleSheet.create({
  scoreCard: { padding: 20, backgroundColor: puzzle.sunshine, borderRadius: 25, alignItems: "center", gap: 7, borderBottomWidth: 6, borderBottomColor: colors.yellowEdge },
  stars: { flexDirection: "row", alignItems: "center", gap: 9 },
  score: { fontSize: 34, fontFamily: fonts.heading, letterSpacing: -1, color: puzzle.ink, textAlign: "center" },
  feedback: { gap: 5, padding: 14, borderRadius: 15, backgroundColor: puzzle.mint },
  breakdown: { ...surface, gap: 8, padding: 14 },
  puzzleResult: { paddingTop: 8, borderTopWidth: 1, borderTopColor: puzzle.lilac },
  stats: { ...surface, flexDirection: "row", flexWrap: "wrap", rowGap: 14, padding: 16 },
  stat: { width: "50%", paddingEnd: 5, gap: 3 },
});
