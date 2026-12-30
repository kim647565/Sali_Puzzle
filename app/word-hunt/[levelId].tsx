import { GameGrid, Instructions, useDefinition, WordButton } from "../../src/components/GameHelp";
import { useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GestureDetector, useNativeGesture, usePanGesture } from "react-native-gesture-handler";
import { PuzzleButton, PuzzleProgress, PuzzleScreen, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { usePuzzleFeedback } from "../../src/components/PuzzleAudio";
import { PausedRound, RoundControls } from "../../src/components/RoundControls";
import { Button } from "../../src/components/Button";
import { Screen } from "../../src/components/Screen";
import { getLevel } from "../../src/data/levels";
import { gameLabels } from "../../src/data/gameGuide";
import { pointsPerAnswer, Round } from "../../src/engines/round";
import { Cell, findWordStart, sameCell, selectionToWord } from "../../src/engines/wordHunt";
import { useAppStore } from "../../src/store";
import { Level } from "../../src/types";
import { fonts, surface } from "../../src/theme";

type Path = { start: Cell; end: Cell };
type Feedback = { message: string; tone: "info" | "correct" | "wrong" };

export default function WordHunt() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const level = getLevel(levelId);
  const round = useAppStore((state) => state.round);
  if (!level || round?.levelId !== level.id) {
    return <Screen><Text>Magbukas ng aralin para masimulan ang Hanap-Salita.</Text><Button onPress={() => router.replace("/levels")}>Tingnan ang mga antas</Button></Screen>;
  }
  if (round.paused) return <PuzzleScreen level={level} stage="Hanap-Salita"><PausedRound /></PuzzleScreen>;
  return <HuntBoard key={round.id} level={level} round={round} />;
}

function HuntBoard({ level, round }: { level: Level; round: Round }) {
  const diagonals = level.difficulty !== "Easy";
  const instructions = `Ihagod ang daliri nang ${diagonals ? "pahalang, pababa o pahilis" : "pahalang o pababa"}. Maaari ring pindutin ang una at huling titik.`;
  const { show, dialog } = useDefinition();
  const [zoom, setZoom] = useState(false);
  const [boardWidth, setBoardWidth] = useState(0);
  const [start, setStart] = useState<Cell | null>(null);
  const [drag, setDrag] = useState<Path | null>(null);
  const [wrongPath, setWrongPath] = useState<Path | null>(null);
  const [hint, setHint] = useState<Cell | null>(null);
  const [feedback, setFeedback] = useState<Feedback>({ message: "Hanapin ang mga salita sa talaan.", tone: "info" });
  const tapStart = useRef<Cell | null>(null);
  const origin = useRef<Cell | null>(null);
  const dragEnd = useRef<Cell | null>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playFeedback = usePuzzleFeedback();
  const found = Object.keys(round.found).length;
  const done = found === level.huntWords.length;
  const size = level.grid.length;
  const cellSize = boardWidth / size;
  const active = drag ?? (start && { start, end: start });
  const activeSelection = active && selectionToWord(level.grid, active.start, active.end);
  const activeWord = active && (activeSelection?.word ?? level.grid[active.start.row][active.start.column]);
  const activePath = active && (activeSelection?.cells ?? [active.start, active.end]);
  const rejectedCells = wrongPath && selectionToWord(level.grid, wrongPath.start, wrongPath.end)?.cells;
  const foundPaths = Object.entries(round.found);

  useEffect(() => () => {
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
  }, []);

  const clearWrong = () => {
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    setWrongPath(null);
  };

  function selectStart(cell: Cell | null) {
    tapStart.current = cell;
    setStart(cell);
  }

  const check = (first: Cell, last: Cell) => {
    clearWrong();
    selectStart(null);
    const outcome = useAppStore.getState().submitWord(first, last);
    if (outcome === "correct") {
      const word = selectionToWord(level.grid, first, last)!.word;
      const target = level.huntWords.includes(word) ? word : [...word].reverse().join("");
      setHint(null);
      setFeedback({ message: `Nahanap mo ang ${target}! +${pointsPerAnswer} puntos`, tone: "correct" });
      playFeedback(true);
    } else if (outcome === "duplicate") {
      setFeedback({ message: "Nahanap mo na ang salitang iyan. Pumili ng iba sa listahan.", tone: "info" });
    } else if (outcome === "wrong") {
      playFeedback(false);
      setWrongPath({ start: first, end: last });
      wrongTimer.current = setTimeout(() => setWrongPath(null), 650);
      setFeedback({ message: `${gameLabels.retry} Maghanap ng salita mula sa talaan.`, tone: "wrong" });
    } else {
      setFeedback({ message: diagonals ? "Pumili ng tuwid na linya na pahalang, pababa o pahilis." : "Pumili ng tuwid na linyang pahalang o pababa.", tone: "wrong" });
    }
  };

  function tap(cell: Cell) {
    const first = tapStart.current;
    if (first && !sameCell(first, cell)) {
      check(first, cell);
      return;
    }
    clearWrong();
    selectStart(first ? null : cell);
    setFeedback({ message: "Piliin ang unang titik.", tone: "info" });
  }

  function cellAt(x: number, y: number) {
    if (!cellSize || x < 0 || y < 0 || x >= boardWidth || y >= boardWidth) return null;
    return { row: Math.floor(y / cellSize), column: Math.floor(x / cellSize) };
  }

  const scrollGesture = useNativeGesture({ delaysChildPressedState: false });
  const gesture = usePanGesture({
    block: scrollGesture,
    enabled: !done && !zoom,
    runOnJS: true,
    minDistance: 7,
    maxPointers: 1,
    onBegin: ({ x, y }) => { origin.current = cellAt(x, y); },
    onActivate: () => {
      dragEnd.current = null;
      clearWrong();
      selectStart(null);
      setFeedback({ message: "Piliin ang unang titik.", tone: "info" });
      if (origin.current) setDrag({ start: origin.current, end: origin.current });
    },
    onUpdate: ({ x, y }) => {
      const first = origin.current;
      const end = cellAt(x, y);
      if (!first || !end || sameCell(dragEnd.current, end)) return;
      dragEnd.current = end;
      setDrag({ start: first, end });
    },
    onDeactivate: ({ canceled, x, y }) => {
      const first = origin.current;
      const last = cellAt(x, y) ?? dragEnd.current;
      setDrag(null);
      if (!canceled && first && last && !sameCell(first, last)) check(first, last);
    },
  });

  function revealHint() {
    const word = level.huntWords.find((target) => !round.found[target]);
    const cell = word && findWordStart(level.grid, word, diagonals);
    if (!word || !cell) return;
    if (!sameCell(hint, cell)) useAppStore.getState().useHint();
    selectStart(null);
    clearWrong();
    setHint(cell);
    setFeedback({ message: `Hanapin ang ${word} mula sa titik na may balangkas.`, tone: "info" });
  }

  return (
    <PuzzleScreen level={level} stage="Hanap-Salita" scrollGesture={scrollGesture} footer={!done?null:
      round.practice==="hunt"?<PuzzleButton onPress={()=>{if(useAppStore.getState().finishRound(level.id))router.replace(`/results/${level.id}`)}}>Tapusin ang Pagsasanay</PuzzleButton>:
      <PuzzleButton onPress={() => router.push(`/crossword/${level.id}`)}>Sagutan ang {gameLabels.crossword}</PuzzleButton>}>
      <View>
        <Text accessibilityRole="header" style={puzzleText.title}>Hanap-Salita</Text>
        <Text style={puzzleText.body}>{level.title}</Text>
      </View>
      <PuzzleProgress count={found} total={level.huntWords.length} label="mga salitang nahanap" points={found * pointsPerAnswer} />
      <RoundControls round={round} />
      {dialog}
      <Instructions>{`Hanapin ang lahat ng salita sa talaan. ${zoom ? "Pindutin ang una at huling titik." : instructions} Pindutin ang salita sa talaan para makita ang kahulugan.`}</Instructions>
      <GameGrid columns={size} dragSelection onZoom={setZoom}>
      <View style={styles.board}>
        <GestureDetector gesture={gesture} touchAction={zoom ? "auto" : "none"}>
          <View collapsable={false} style={styles.grid} onLayout={(event) => setBoardWidth(event.nativeEvent.layout.width)}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {foundPaths.map(([word, cells]) => <Trace key={word} start={cells[0]} end={cells[cells.length - 1]} size={cellSize} color={puzzle.grape} />)}
              {wrongPath && <Trace {...wrongPath} size={cellSize} color={puzzle.error} />}
              {active && activeSelection && <Trace {...active} size={cellSize} color={puzzle.lilac} />}
            </View>
            {level.grid.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.row}>
                {row.map((letter, columnIndex) => {
                  const cell = { row: rowIndex, column: columnIndex };
                  const selected = activePath?.some((item) => sameCell(item, cell)) ?? false;
                  const completed = foundPaths.some(([, path]) => path.some((item) => sameCell(item, cell)));
                  const rejected = rejectedCells?.some((item) => sameCell(item, cell));
                  const hinted = sameCell(hint, cell);
                  return (
                    <Pressable
                      key={columnIndex}
                      disabled={done}
                      accessibilityRole="button"
                      accessibilityLabel={`${letter}, hilirang ${rowIndex + 1}, kolum ${columnIndex + 1}${completed ? ", nahanap na" : ""}${hinted ? ", pahiwatig" : ""}`}
                      accessibilityState={{ selected, disabled: done }}
                      onPress={() => tap(cell)}
                      style={({ pressed }) => [styles.cell, (pressed || selected) && styles.pressedCell, hinted && styles.hinted]}
                    >
                      <Text allowFontScaling={false} style={[styles.letter, { fontSize: Math.max(16, Math.min(zoom ? 40 : 32, cellSize * 0.62)) }, (completed || rejected) && !selected && styles.lightLetter]}>{letter}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </GestureDetector>
      </View>
      </GameGrid>
      <View style={[styles.feedback, !active && feedback.tone === "correct" && styles.correct, !active && feedback.tone === "wrong" && styles.wrong]}>
        <Ionicons accessible={false} name={active ? "finger-print" : feedback.tone === "correct" ? "checkmark-circle" : feedback.tone === "wrong" ? "alert-circle" : "information-circle-outline"}
          color={!active && feedback.tone === "wrong" ? puzzle.error : puzzle.grape} size={23} />
        <Text accessibilityLiveRegion={drag ? "none" : "polite"} style={[puzzleText.body, styles.feedbackCopy]}>
          {activeWord ? `Napili ang ${activeWord}.${start ? " Pindutin ang huling titik." : ""}` : feedback.message}
        </Text>
      </View>
      <View style={styles.bank}>
        <View style={styles.bankHeader}>
          <Text style={puzzleText.heading}>Mga Salitang Hahanapin</Text>
          {!done && (
            <Pressable accessibilityRole="button" onPress={revealHint} style={({ pressed }) => [styles.hintButton, pressed && { opacity: 0.65 }]}>
              <Ionicons name="bulb-outline" size={17} color={puzzle.grape} /><Text style={puzzleText.label}>Pahiwatig</Text>
            </Pressable>
          )}
        </View>
        <View style={styles.chips}>
          {level.vocabulary.map((entry) => (
            <WordButton key={entry.word} word={entry.word} found={!!round.found[entry.word]} onPress={() => show(entry)} />
          ))}
        </View>
      </View>
    </PuzzleScreen>
  );
}

function Trace({ start, end, size, color }: Path & { size: number; color: string }) {
  const dx = (end.column - start.column) * size;
  const dy = (end.row - start.row) * size;
  const height = size * 0.81;
  const width = Math.hypot(dx, dy) + height;
  return (
    <View style={{
      position: "absolute",
      left: (start.column + 0.5) * size + dx / 2 - width / 2,
      top: (start.row + 0.5) * size + dy / 2 - height / 2,
      width, height, borderRadius: height / 2, backgroundColor: color,
      transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
    }} />
  );
}

const styles = StyleSheet.create({
  board: { ...surface, padding: 9 },
  grid: { width: "100%", aspectRatio: 1 },
  row: { flex: 1, flexDirection: "row" },
  cell: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 30, borderWidth: 2, borderColor: "transparent" },
  pressedCell: { backgroundColor: puzzle.lilac, borderColor: puzzle.grape },
  hinted: { borderColor: puzzle.grape, borderStyle: "dashed" },
  letter: { fontFamily: fonts.heading, color: puzzle.ink, includeFontPadding: false },
  lightLetter: { color: puzzle.white },
  feedback: { backgroundColor: puzzle.lilac, paddingHorizontal: 12, paddingVertical: 10, minHeight: 48, borderRadius: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  feedbackCopy: { flex: 1 },
  correct: { backgroundColor: puzzle.mint },
  wrong: { backgroundColor: puzzle.blush },
  bank: { gap: 8 },
  bankHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6 },
  hintButton: { minHeight: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: puzzle.lilac, flexDirection: "row", alignItems: "center", gap: 5 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
