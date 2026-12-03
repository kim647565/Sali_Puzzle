import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { LessonContent } from "../../src/components/LessonContent";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { ScreenHeader } from "../../src/components/ScreenHeader";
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
    <Screen key={`${lessonId}-${current}`} background={puzzle.paper} footer={pages > 1 && <View style={styles.pages}>
      {current > 0 && <View style={styles.pageButton}>
        <PuzzleButton quiet onPress={() => setPage(current - 1)}>Naunang Bahagi</PuzzleButton>
      </View>}
      {current + 1 < pages && <View style={styles.pageButton}>
        <PuzzleButton onPress={() => setPage(current + 1)}>Susunod na Bahagi</PuzzleButton>
      </View>}
    </View>}>
      <ScreenHeader title={lesson.title} back={close} />
      {pages > 1 && <PuzzleProgress count={current + 1} total={pages} label="bahagi ng aralin" />}
      <LessonContent blocks={readLessonSections(lesson.pages[current])} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pages: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pageButton: { flexGrow: 1, flexBasis: 135 },
});
