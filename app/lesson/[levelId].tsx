import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { LessonContent } from "../../src/components/LessonContent";
import { PuzzleButton, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { ScreenHeader } from "../../src/components/ScreenHeader";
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
  if (!level) return <Screen><Text>Walang nakitang aralin.</Text><PuzzleButton onPress={() => router.replace("/levels")}>Tingnan ang mga antas</PuzzleButton></Screen>;
  if (!player) return <Screen><Text>Pumili ng manlalaro para masimulan ang aralin.</Text><PuzzleButton onPress={() => router.replace("/login")}>Pumili ng Manlalaro</PuzzleButton></Screen>;
  if (!isLevelUnlocked(level, progress)) return <Screen><Text>Tapusin ang naunang antas para mabuksan ang araling ito.</Text><PuzzleButton onPress={() => router.replace("/levels")}>Tingnan ang mga antas</PuzzleButton></Screen>;
  return <LessonPages key={level.id} level={level} />;
}

function LessonPages({ level }: { level: Level }) {
  const reading = levelReading[level.id];
  const round = useAppStore((state) => state.round);
  const ongoing = round?.levelId === level.id && !round.practice && !round.result;
  function start() {
    const store = useAppStore.getState();
    if (!store.startRound(level.id)) return;
    const huntReady = level.huntWords.every((word) => useAppStore.getState().round?.found[word]);
    router.push(huntReady ? `/crossword/${level.id}` : `/word-hunt/${level.id}`);
  }

  return <Screen background={puzzle.paper} footer={
    <PuzzleButton onPress={start}>{ongoing ? "Ituloy ang Laro" : "Simulan ang Hanap-Salita"}</PuzzleButton>
  }>
    <ScreenHeader title={level.title} subtitle={`Antas ${level.number} / ${difficultyLabels[level.difficulty]}`}
      backLabel="Bumalik sa mga Antas" back={() => router.canGoBack() ? router.back() : router.replace("/levels")} />
    <Text style={puzzleText.caption}>{lessonCatalog[reading.lessonId].title}</Text>
    <PuzzleButton quiet onPress={() => router.push(`/aralin/${reading.lessonId}`)}>Basahin ang Buong Aralin</PuzzleButton>
    <LessonContent blocks={readLessonSections(reading.sections)} />
    {reading.sections.includes("saknong") && (
      <PuzzleButton quiet onPress={() => router.push("/aralin/florante-at-laura")}>Basahin ang Saknong 1–68</PuzzleButton>
    )}
    <Text style={puzzleText.caption}>Makikita ang puntos at gabay pagkatapos sagutan ang Hanap-Salita at Krosword.</Text>
  </Screen>;
}
