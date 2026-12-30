import { GameGrid, Instructions, useDefinition, WordButton } from "../../src/components/GameHelp";
import { type ComponentRef, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Screen } from "../../src/components/Screen";
import { PuzzleButton, PuzzleProgress, PuzzleScreen, puzzle, puzzleText } from "../../src/components/PuzzleScreen";
import { usePuzzleFeedback } from "../../src/components/PuzzleAudio";
import { PausedRound, RoundControls } from "../../src/components/RoundControls";
import { getLevel } from "../../src/data/levels";
import { gameLabels } from "../../src/data/gameGuide";
import { clueCells, clueId, clueInput, crosswordGrid, writeClue, Clue } from "../../src/engines/crossword";
import { pointsPerAnswer, Round } from "../../src/engines/round";
import { useAppStore } from "../../src/store";
import { Level } from "../../src/types";
import { fonts, surface } from "../../src/theme";

const directionLabels = { across: "Pahalang", down: "Pababa" } as const;

export default function Crossword() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const level = getLevel(levelId);
  const round = useAppStore((state) => state.round);
  if (!level || round?.levelId !== level.id || round.practice==="hunt" || round.practice!=="cross" && !level.huntWords.every((word) => round.found[word])) {
    return <Screen><Text>Hanapin ang lahat ng nakatagong salita para mabuksan ang {gameLabels.crossword}.</Text><PuzzleButton onPress={() => router.replace("/levels")}>Tingnan ang mga antas</PuzzleButton></Screen>;
  }
  if (round.paused) return <PuzzleScreen level={level} stage={gameLabels.crossword}><PausedRound /></PuzzleScreen>;
  return <CrosswordBoard key={round.id} level={level} round={round} />;
}

function CrosswordBoard({ level, round }: { level: Level; round: Round }) {
  const board = useMemo(() => crosswordGrid(level.clues), [level.clues]);
  const [current, setCurrent] = useState<Clue | undefined>(level.clues.find((clue) => !round.solved.includes(clueId(clue))));
  const [selected, setSelected] = useState<string>();
  const [editingCell, setEditingCell] = useState<string>();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [typedLength, setTypedLength] = useState<number>();
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const { show, dialog } = useDefinition();
  const [boardWidth, setBoardWidth] = useState(0);
  const playFeedback = usePuzzleFeedback();
  const locked = new Set(level.clues.filter((clue) => round.solved.includes(clueId(clue))).flatMap((clue) => clueCells(clue).map((cell) => cell.key)));
  const currentCells = current ? clueCells(current) : [];
  const path = new Set(currentCells.map((cell) => cell.key));
  const cellSize = boardWidth / board.columns;
  const done = round.solved.length === level.clues.length;
  const value = clueInput(currentCells, round.letters, locked, typedLength);
  const pattern = currentCells.map(({ key }) => round.letters[key] ?? "_").join(" ");
  const activeCell = currentCells.find((cell) => cell.key === editingCell && !locked.has(cell.key));

  function edit(answer: string) {
    if (!current) return;
    const letters = useAppStore.getState().round?.letters ?? round.letters;
    const text = answer.toUpperCase().replace(/[^A-Z]/g, "");
    setTypedLength(text.length);
    useAppStore.getState().writeLetters(writeClue(current, text, letters, locked));
    setAnnouncement("");
    setError("");
  }

  function choose(clue: Clue, key?: string) {
    if (round.solved.includes(clueId(clue))) return;
    setTypedLength(undefined);
    setCurrent(clue);
    setSelected(key);
    setEditingCell(key);
    setError("");
  }

  function check() {
    if (!current) return;
    const store = useAppStore.getState();
    const letters = store.round?.letters ?? {};
    const answer = currentCells.map((cell) => letters[cell.key] ?? " ").join("");
    const result = answer.includes(" ") ? "incomplete" : store.submitClue(clueId(current), answer);
    if (result === "incomplete") {
      setError(`Punan muna ang lahat ng ${current.answer.length} titik.`);
      return;
    }
    if (result === "wrong") {
      playFeedback(false);
      setError(`${gameLabels.retry} Aling salita ang tugma sa pahiwatig?`);
      return;
    }
    playFeedback(true);
    Keyboard.dismiss();
    setError("");
    setAnnouncement(`Tama ang sagot sa bilang ${current.number}! +${pointsPerAnswer} puntos`);
    const solved = useAppStore.getState().round?.solved;
    const next = level.clues.find((clue) => !solved?.includes(clueId(clue)));
    setTypedLength(undefined);
    setCurrent(next);
    setSelected(undefined);
    setEditingCell(undefined);
    if (!next) finish();
  }

  function resumeWord() {
    setEditingCell(undefined);
    requestAnimationFrame(() => input.current?.focus());
  }

  function reveal() {
    const cell = currentCells.find((item) => !locked.has(item.key) && round.letters[item.key] !== item.letter);
    if (!cell) {
      setAnnouncement("Kumpleto na ang mga titik. Piliin ang Suriin ang Sagot.");
      return;
    }
    const store = useAppStore.getState();
    store.writeLetters({ ...round.letters, [cell.key]: cell.letter }, true);
    setTypedLength(undefined);
    resumeWord();
    setSelected(cell.key);
    setError("");
    setAnnouncement("May isang titik na ipinakita.");
  }

  function finish() {
    try {
      if (useAppStore.getState().finishRound(level.id)) router.replace(`/results/${level.id}`);
    } catch {
      setError(`Narito pa ang mga sagot mo. Piliin ang ${gameLabels.results} para subukang i-save itong muli.`);
    }
  }

  return (
    <PuzzleScreen level={level} stage={gameLabels.crossword}>
      <View>
        <Text accessibilityRole="header" style={puzzleText.title}>{gameLabels.crossword}</Text>
        <Text style={puzzleText.body}>{level.title}</Text>
      </View>
      <PuzzleProgress count={round.solved.length} total={level.clues.length} label="nasagutang tanong" points={(Object.keys(round.found).length + round.solved.length) * pointsPerAnswer} />
      <RoundControls round={round} />
      {dialog}
      <Instructions>Pumili ng tanong sa Pahalang o Pababa. I-type ang sagot o pindutin ang salita sa talaan para basahin ang kahulugan at piliin ang “Gamitin bilang sagot”. Pindutin ang “Suriin ang Sagot”.</Instructions>
      <GameGrid columns={board.columns}>
      <View style={styles.board}>
        <View onLayout={(event) => setBoardWidth(event.nativeEvent.layout.width)} style={[styles.grid, { maxWidth: board.columns * 80 }]}>
          {Array.from({ length: board.rows }, (_, row) => (
            <View key={row} style={styles.row}>
              {Array.from({ length: board.columns }, (_, column) => {
                const key = `${row}:${column}`;
                const cell = board.cells.get(key);
                if (!cell) return <View key={key} style={styles.empty} />;
                const solved = locked.has(key);
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={`Hilirang ${row + 1}, kolum ${column + 1}, ${round.letters[key] ?? "walang titik"}${solved ? ", nasagutan" : ""}`}
                    accessibilityState={{ selected: path.has(key), disabled: done }}
                    disabled={done}
                    onPress={() => {
                      const entries = cell.clues.filter((clue) => !round.solved.includes(clueId(clue)));
                      const next = current && selected === key ? entries.find((clue) => clue !== current) : entries.find((clue) => clue === current);
                      if (next || entries[0]) choose(next ?? entries[0], key);
                    }}
                    style={({ pressed }) => [styles.cell, path.has(key) && styles.active, solved && styles.solved, selected === key && styles.selected, pressed && styles.pressed]}
                  >
                    {cell.number !== undefined && <Text allowFontScaling={false} style={styles.number}>{cell.number}</Text>}
                    <Text allowFontScaling={false} style={[styles.letter, { fontSize: Math.min(24, Math.max(12, cellSize * 0.46)) }]}>{round.letters[key] ?? ""}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      </GameGrid>
      {current && (
        <View style={styles.editor}>
          <Text style={puzzleText.heading}>{current.number} {directionLabels[current.direction]}</Text>
          <Text style={puzzleText.body}>{current.clue}</Text>
          {!activeCell && <Text style={puzzleText.label}>Mga titik: {pattern}</Text>}
          <TextInput
            ref={input}
            key={activeCell?.key ?? `${current.number}:${current.direction}`}
            accessibilityLabel={activeCell ? `Titik sa hilirang ${activeCell.row + 1}, kolum ${activeCell.column + 1}` : `Sagot sa bilang ${current.number} na ${directionLabels[current.direction]}, ${current.answer.length} titik`}
            placeholder={activeCell ? "Maglagay ng isang titik" : `Maglagay ng ${current.answer.length} titik`}
            placeholderTextColor={puzzle.grape}
            autoCapitalize="characters"
            autoCorrect={false}
            spellCheck={false}
            maxLength={activeCell ? 1 : current.answer.length}
            selectTextOnFocus={Boolean(activeCell) || value.length === current.answer.length}
            value={activeCell ? round.letters[activeCell.key] ?? "" : value}
            onChangeText={(text) => {
              if (!activeCell) {
                edit(text);
                return;
              }
              const store = useAppStore.getState();
              const letters = { ...store.round?.letters };
              const letter = text.toUpperCase().replace(/[^A-Z]/g, "")[0];
              if (letter) letters[activeCell.key] = letter;
              else delete letters[activeCell.key];
              setTypedLength(undefined);
              store.writeLetters(letters);
              setError("");
            }}
            onSubmitEditing={check}
            returnKeyType="done"
            style={[styles.input, !!error && styles.inputError]}
          />
          <View style={styles.actions}>
            <PuzzleButton onPress={check}>{gameLabels.checkAnswer}</PuzzleButton>
            <PuzzleButton quiet onPress={reveal}>Pahiwatig</PuzzleButton>
            {activeCell && <PuzzleButton quiet onPress={resumeWord}>Baguhin ang Buong Sagot</PuzzleButton>}
          </View>
        </View>
      )}
          {(error || announcement) !== "" && <View style={[styles.message, error ? styles.error : styles.success]}>
            <Ionicons accessible={false} name={error ? "alert-circle" : "checkmark-circle"} size={22} color={error ? puzzle.error : puzzle.success} />
            <Text accessibilityLiveRegion="polite" style={[puzzleText.label, styles.messageCopy]}>{error || announcement}</Text>
          </View>}
      {done && <PuzzleButton onPress={finish}>{gameLabels.results}</PuzzleButton>}
      <View style={styles.bank}>
        <Text style={puzzleText.heading}>{gameLabels.wordBank}</Text>
        <View style={styles.actions}>
          {level.vocabulary.map(({ word, definition }) => (
            <WordButton key={word} word={word} onPress={() => show({ word, definition, answer: done ? undefined : () => {
              if (!current) return;
              if (word.length !== current.answer.length) {
                setError(`Kailangan ng ${current.answer.length} titik. May ${word.length} titik ang ${word}.`);
                return;
              }
              Keyboard.dismiss();
              setEditingCell(undefined);
              edit(word);
            } })} />
          ))}
        </View>
      </View>
      {(["across", "down"] as const).map((direction) => (
        <View key={direction} style={styles.clues}>
          <Text accessibilityRole="header" style={puzzleText.heading}>{directionLabels[direction]}</Text>
          {level.clues.filter((clue) => clue.direction === direction).map((clue) => {
            const solved = round.solved.includes(clueId(clue));
            return <Pressable key={clue.number} accessibilityRole="button" accessibilityState={{ selected: current === clue, disabled: solved }} disabled={solved} onPress={() => choose(clue)} style={[styles.clue, current === clue && styles.active, solved && styles.solved]}>
              <Ionicons name={solved ? "checkmark-circle" : "ellipse-outline"} color={solved ? puzzle.success : puzzle.grape} size={18} />
              <Text style={[puzzleText.body, styles.prompt]}>{clue.number}. {clue.clue}</Text>
            </Pressable>;
          })}
        </View>
      ))}
    </PuzzleScreen>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: puzzle.ink, borderRadius: 16, padding: 8 },
  grid: { width: "100%", alignSelf: "center" },
  row: { flexDirection: "row" },
  empty: { flex: 1, aspectRatio: 1 },
  cell: { flex: 1, aspectRatio: 1, backgroundColor: puzzle.white, alignItems: "center", justifyContent: "center", borderColor: puzzle.ink, borderWidth: 1 },
  active: { backgroundColor: puzzle.lilac },
  solved: { backgroundColor: puzzle.mint },
  selected: { borderWidth: 2, borderColor: puzzle.grape },
  pressed: { opacity: 0.65 },
  number: { position: "absolute", top: 1, start: 3, fontSize: 9, color: puzzle.grape, fontWeight: "800" },
  letter: { color: puzzle.ink, fontFamily: fonts.heading },
  editor: { ...surface, padding: 13, gap: 9 },
  input: { borderWidth: 1, borderColor: puzzle.lilac, borderRadius: 9, minHeight: 46, paddingHorizontal: 10, color: puzzle.ink, fontSize: 18, fontWeight: "800", backgroundColor: puzzle.paper },
  inputError: { borderColor: puzzle.error, backgroundColor: puzzle.blush },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  message: { padding: 10, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  messageCopy: { flex: 1 },
  error: { backgroundColor: puzzle.blush },
  success: { backgroundColor: puzzle.mint },
  bank: { backgroundColor: puzzle.white, borderRadius: 13, borderWidth: 1, borderColor: puzzle.lilac, borderLeftWidth: 4, borderLeftColor: puzzle.sunshine, padding: 12, gap: 8 },
  clues: { gap: 6 },
  clue: { flexDirection: "row", alignItems: "center", padding: 9, minHeight: 44, borderRadius: 9, backgroundColor: puzzle.white, gap: 6 },
  prompt: { flex: 1 },
});
