import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { LessonContent } from "../../src/components/LessonContent";
import { PuzzleButton, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { lessonCatalog, levelReading, readLessonSections } from "../../src/data/lessonDocument";
import { difficultyLabels, getLevel, isLevelUnlocked } from "../../src/data/levels";
import { useAppStore } from "../../src/store";
import { Level } from "../../src/types";

export default function Lesson() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const level = getLevel(levelId);
  const ready = useAppStore((state) => state.ready);
  const player = useAppStore((state) => state.player);
  const progress = useAppStore((state) => state.progress);
  if (!ready) return <Screen><Text>Binubuksan ang aralin…</Text></Screen>;
  if (!level) return <Screen><Text>Walang nakitang aralin.</Text><PuzzleButton onPress={() => router.replace("/levels")}>Tingnan ang mga yugto</PuzzleButton></Screen>;
  if (!player) return <Screen><Text>Pumili ng manlalaro para masimulan ang aralin.</Text><PuzzleButton onPress={() => router.replace("/login")}>Pumili ng Manlalaro</PuzzleButton></Screen>;
  if (!isLevelUnlocked(level, progress)) return <Screen><Text>Tapusin ang naunang yugto para mabuksan ang araling ito.</Text><PuzzleButton onPress={() => router.replace("/levels")}>Tingnan ang mga yugto</PuzzleButton></Screen>;
  return <LessonPages key={level.id} level={level} />;
}

function LessonPages({ level }: { level: Level }) {
  const reading = levelReading[level.id];
  const round = useAppStore((state) => state.round);
  const ongoing = round?.levelId === level.id && !round.result;
  function start() {
    const store = useAppStore.getState();
    if (!store.startRound(level.id)) return;
    const huntReady = level.huntWords.every((word) => useAppStore.getState().round?.found[word]);
    router.push(huntReady ? `/crossword/${level.id}` : `/word-hunt/${level.id}`);
  }

  return <Screen background={puzzle.paper}>
    <Text style={puzzleText.label}>Yugto {level.number} / {difficultyLabels[level.difficulty]}</Text>
    <Text accessibilityRole="header" style={puzzleText.title}>{lessonCatalog[reading.lessonId].title}</Text>
    <LessonContent blocks={readLessonSections(reading.sections)} />
    <PuzzleButton onPress={start}>{ongoing ? "Ituloy ang Laro" : "Simulan ang Hanap-Salita"}</PuzzleButton>
    <PuzzleButton quiet onPress={() => router.push(`/aralin/${reading.lessonId}`)}>Basahin ang Buong Aralin</PuzzleButton>
    <PuzzleButton quiet onPress={() => router.dismissTo("/levels")}>Bumalik sa mga Yugto</PuzzleButton>
  </Screen>;
}
