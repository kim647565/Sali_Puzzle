import { Alert, Linking, StyleSheet, Text, useWindowDimensions, View } from "react-native";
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
  const { width, fontScale } = useWindowDimensions();
  return (
    <View style={styles.content}>
      {blocks.map((block, index) => {
        if (block.kind === "table") {
          const [headers, ...rows] = block.rows;
          if (fontScale > 1.25 || (headers.length > 2 && width < 520)) {
            return <View key={index} style={styles.table}>
              {rows.map((row, rowIndex) => <View key={rowIndex} style={styles.stackedRow}>
                {row.map((runs, column) => <View key={column}>
                  <Text style={puzzleText.caption}><LessonText runs={headers[column]} /></Text>
                  <Text style={column === 0 ? puzzleText.label : puzzleText.body}><LessonText runs={runs} /></Text>
                </View>)}
              </View>)}
            </View>;
          }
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
          style={heading ? [puzzleText.heading, styles.heading] : [puzzleText.body, styles.paragraph]}>
          <LessonText runs={block.runs} />
        </Text>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { backgroundColor: puzzle.white, borderRadius: 14, borderWidth: 1, borderColor: puzzle.lilac, padding: 15, gap: 12 },
  heading: { color: puzzle.grape, marginTop: 2 },
  paragraph: { lineHeight: 26 },
  bold: { fontFamily: fonts.button },
  italic: { fontStyle: "italic" },
  link: { color: puzzle.grape, textDecorationLine: "underline" },
  bullet: { flexDirection: "row", gap: 8, paddingLeft: 6 },
  bulletText: { flex: 1 },
  table: { borderWidth: 1, borderColor: puzzle.lilac, borderRadius: 8, overflow: "hidden" },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: puzzle.lilac },
  tableHeader: { backgroundColor: puzzle.lilac },
  cell: { flex: 1, padding: 8 },
  cellDivider: { borderLeftWidth: 1, borderLeftColor: puzzle.lilac },
  stackedRow: { padding: 10, gap: 6, borderBottomWidth: 1, borderBottomColor: puzzle.lilac },
});
