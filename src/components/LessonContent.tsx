import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import type { LessonBlock } from "../data/lessonDocument";
import { fonts } from "../theme";
import { puzzle, puzzleText } from "./PuzzleScreen";

type LessonRuns = Extract<LessonBlock, { runs: unknown }>["runs"];

function LessonText({ runs }: { runs: LessonRuns }) {
  return runs.map((run, index) => {
    if (typeof run === "string") return run;
    const { url } = run;
    return <Text
      key={index}
      style={[run.bold && styles.bold, run.italic && styles.italic, url && styles.link]}
      accessibilityRole={url ? "link" : undefined}
      onPress={url ? () => {
        void Linking.openURL(url).catch(() => Alert.alert("Hindi mabuksan ang sanggunian."));
      } : undefined}
    >{run.text}</Text>;
  });
}

export function LessonContent({ blocks }: { blocks: LessonBlock[] }) {
  return (
    <View style={styles.content}>
      {blocks.map((block, index) => {
        if (block.kind === "table") {
          return (
            <View key={index} style={styles.table}>
              {block.rows.map((row, rowIndex) => (
                <View key={rowIndex} style={[styles.row, rowIndex === 0 && styles.tableHeader]}>
                  {row.map((runs, column) => (
                    <Text
                      key={column}
                      style={[puzzleText.body, styles.cell, column > 0 && styles.cellDivider, rowIndex === 0 && styles.bold]}
                    ><LessonText runs={runs} /></Text>
                  ))}
                </View>
              ))}
            </View>
          );
        }
        if (block.kind === "bullet") {
          return (
            <View key={index} style={styles.bullet}>
              <Text style={puzzleText.body} accessible={false}>•</Text>
              <Text style={[puzzleText.body, styles.bulletText]}><LessonText runs={block.runs} /></Text>
            </View>
          );
        }
        const heading = block.kind === "heading";
        return <Text key={index} accessibilityRole={heading ? "header" : undefined}
          style={heading ? puzzleText.heading : puzzleText.body}><LessonText runs={block.runs} /></Text>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { backgroundColor: puzzle.white, borderRadius: 17, padding: 15, gap: 9 },
  bold: { fontFamily: fonts.button },
  italic: { fontStyle: "italic" },
  link: { color: puzzle.grape, textDecorationLine: "underline" },
  bullet: { flexDirection: "row", gap: 8, paddingLeft: 6 },
  bulletText: { flex: 1 },
  table: { borderWidth: 1, borderColor: puzzle.lilac, borderRadius: 8, overflow: "hidden" },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: puzzle.lilac },
  tableHeader: { backgroundColor: puzzle.lilac },
  cell: { flex: 1, padding: 6 },
  cellDivider: { borderLeftWidth: 1, borderLeftColor: puzzle.lilac },
});
