import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { LessonContent } from "../../src/components/LessonContent";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { lessonCatalog, readLessonSections } from "../../src/data/lessonDocument";

export default function ReadLesson() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const [page, setPage] = useState(0);
  const lesson = Object.hasOwn(lessonCatalog, lessonId) ? lessonCatalog[lessonId as keyof typeof lessonCatalog] : undefined;
  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/levels?browse=lessons");
  };

  if (!lesson) return <Screen background={puzzle.paper}>
    <Text style={puzzleText.body}>Walang nakitang aralin.</Text>
    <PuzzleButton quiet onPress={close}>Bumalik</PuzzleButton>
  </Screen>;

  const pages = lesson.pages.length;
  const current = Math.min(page, pages - 1);
  return (
    <Screen key={`${lessonId}-${current}`} background={puzzle.paper}>
      <Text accessibilityRole="header" style={puzzleText.title}>{lesson.title}</Text>
      {pages > 1 && <PuzzleProgress count={current + 1} total={pages} label="bahagi ng aralin" />}
      <LessonContent blocks={readLessonSections(lesson.pages[current])} />
      {current + 1 < pages && <PuzzleButton onPress={() => setPage(current + 1)}>Susunod na Bahagi</PuzzleButton>}
      {current > 0 && <PuzzleButton quiet onPress={() => setPage(current - 1)}>Naunang Bahagi</PuzzleButton>}
      <PuzzleButton quiet onPress={close}>Bumalik</PuzzleButton>
    </Screen>
  );
}
