import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { gameLabels } from "../data/gameGuide";
import { contextRounds, pronunciation, synonymHunts, vocabularyClues } from "../data/vocabularyActivities";
import { clueCells, clueId, crosswordGrid, writeClue, type Clue } from "../engines/crossword";
import { sameCell, selectionToWord, type Cell } from "../engines/wordHunt";
import { readingFont } from "../theme";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "./PuzzleScreen";

type ActivityProps = { onComplete: () => void; completeLabel: string };

export function Pronunciation({ onComplete, completeLabel }: ActivityProps) {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState("");
  const request = useRef(0);
  const { item, syllables } = pronunciation[index];
  const last = index === pronunciation.length - 1;

  useEffect(() => () => {
    request.current += 1;
    void Speech.stop().catch(() => {});
  }, [index]);

  async function listen() {
    const id = ++request.current;
    const report = (message: string) => {
      if (request.current === id) setFeedback(message);
    };
    try {
      setFeedback("");
      await Speech.stop();
      const voices = await Speech.getAvailableVoicesAsync();
      const voice = voices.find(({ language }) => /^(fil|tl)([-_]|$)/i.test(language));
      if (!voice) {
        report("Walang boses sa Filipino sa aparatong ito. Gamitin ang gabay sa pagpapantig sa ibaba.");
        return;
      }
      if (request.current === id) {
        Speech.speak(item.word, {
          voice: voice.identifier,
          language: voice.language,
          rate: 0.82,
          onError: () => report("Hindi napakinggan ang salita. Gamitin ang pagpapantig sa ibaba."),
        });
      }
    } catch {
      report("Hindi napakinggan ang salita. Gamitin ang pagpapantig sa ibaba.");
    }
  }

  return <>
    <PuzzleProgress count={index + 1} total={pronunciation.length} label="salita" />
    <Text style={puzzleText.body}>Pakinggan ang salita, basahin ang mga pantig at bigkasin ito nang malakas.</Text>
    <View style={styles.pronunciation}>
      <Text accessibilityRole="header" style={styles.spokenWord}>{item.word}</Text>
      <Text style={puzzleText.caption}>{item.form}</Text>
      <View style={styles.syllables}>
        <Text style={puzzleText.caption}>Pagpapantig</Text>
        <Text style={puzzleText.heading}>{syllables}</Text>
      </View>
      <PuzzleButton onPress={() => void listen()}>Pakinggan ang Pagbigkas</PuzzleButton>
      {feedback !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.body}>{feedback}</Text>}
    </View>
    <PuzzleButton quiet onPress={() => {
      if (last) onComplete();
      else {
        setFeedback("");
        setIndex(index + 1);
      }
    }}>{last ? completeLabel : "Nabigkas Ko Na · Susunod na Salita"}</PuzzleButton>
  </>;
}

const crossword = crosswordGrid(vocabularyClues);
const directionLabels = { across: "Pahalang", down: "Pababa" };

export function DefinitionCrossword({ onComplete, completeLabel }: ActivityProps) {
  const [current, setCurrent] = useState<Clue>(vocabularyClues[0]);
  const [letters, setLetters] = useState<Record<string, string>>({});
  const [answer, setAnswer] = useState("");
  const [solved, setSolved] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const locked = new Set(Object.keys(letters));
  const preview = writeClue(current, answer, letters, locked);
  const selected = new Set(clueCells(current).map(({ key }) => key));
  const done = solved.length === vocabularyClues.length;

  function choose(clue: Clue) {
    setCurrent(clue);
    setAnswer("");
    setFeedback("");
  }

  function check() {
    if (answer.length !== current.answer.length) {
      setFeedback("Punan muna ang lahat ng titik.");
      return;
    }
    if (answer !== current.answer) {
      setFeedback(`${gameLabels.retry} Balikan ang depinisyon.`);
      return;
    }
    const nextSolved = [...solved, clueId(current)];
    setLetters(preview);
    setSolved(nextSolved);
    const next = vocabularyClues.find((clue) => !nextSolved.includes(clueId(clue)));
    if (next) choose(next);
    setFeedback("Tama ang sagot!");
  }

  return <>
    <PuzzleProgress count={solved.length} total={vocabularyClues.length} label="nasagutang depinisyon" />
    <Text style={puzzleText.body}>Piliin ang isang depinisyon sa ibaba. Isulat ang salitang tinutukoy nito.</Text>
    <View style={[styles.board, styles.crossword]}>
      {Array.from({ length: crossword.rows }, (_, row) => (
        <View key={row} style={styles.gridRow}>
          {Array.from({ length: crossword.columns }, (_, column) => {
            const key = `${row}:${column}`;
            const cell = crossword.cells.get(key);
            if (!cell) return <View key={key} style={styles.empty} />;
            const choices = cell.clues.filter((clue) => !solved.includes(clueId(clue)));
            const next = choices.find((choice) => choice !== current) ?? choices[0];
            return <Pressable
              key={key} style={[styles.cell, selected.has(key) && styles.selected, locked.has(key) && styles.found]}
              disabled={!next} accessibilityRole="button" accessibilityState={{ selected: selected.has(key), disabled: !next }}
              accessibilityLabel={`Hilirang ${row + 1}, kolum ${column + 1}, ${preview[key] || "walang titik"}`}
              onPress={() => next && choose(next)}
            >
              {cell.number !== undefined && <Text style={styles.number}>{cell.number}</Text>}
              <Text style={puzzleText.label}>{preview[key] ?? ""}</Text>
            </Pressable>;
          })}
        </View>
      ))}
    </View>
    {!done && <View style={styles.card}>
      <Text accessibilityRole="header" style={puzzleText.heading}>{current.number}. {directionLabels[current.direction]}</Text>
      <Text style={puzzleText.body}>{current.clue}</Text>
      <TextInput
        key={clueId(current)}
        style={styles.input} autoCapitalize="characters" autoCorrect={false} spellCheck={false}
        placeholder={`${current.answer.length} titik`} accessibilityLabel={`Sagot sa bilang ${current.number}`}
        value={answer} maxLength={current.answer.length} returnKeyType="done" onSubmitEditing={check}
        onChangeText={(text) => {
          setAnswer(text.toUpperCase().replace(/[^A-Z]/g, ""));
          setFeedback("");
        }}
      />
      <PuzzleButton onPress={check}>{gameLabels.checkAnswer}</PuzzleButton>
    </View>}
    {feedback !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.label}>{feedback}</Text>}
    <View style={styles.card}>
      {(["across", "down"] as const).map((direction) => (
        <View key={direction} style={styles.clues}>
          <Text accessibilityRole="header" style={puzzleText.heading}>{directionLabels[direction]}</Text>
          {vocabularyClues.filter((clue) => clue.direction === direction).map((clue) => {
            const correct = solved.includes(clueId(clue));
            return <Pressable key={clueId(clue)} disabled={correct}
              accessibilityRole="button" accessibilityState={{ selected: clue === current && !done, disabled: correct }}
              style={[styles.clue, clue === current && !done && styles.selected, correct && styles.found]}
              onPress={() => choose(clue)}
            ><Text style={puzzleText.body}>{correct ? "✓ " : ""}{clue.number}. {clue.clue}</Text></Pressable>;
          })}
        </View>
      ))}
    </View>
    {done && <PuzzleButton onPress={onComplete}>{completeLabel}</PuzzleButton>}
  </>;
}

export function SynonymHunt({ onComplete, completeLabel }: ActivityProps) {
  const [index, setIndex] = useState(0);
  const { item, grid, answer } = synonymHunts[index];
  const [start, setStart] = useState<Cell | null>(null);
  const [found, setFound] = useState<Cell[]>([]);
  const [feedback, setFeedback] = useState("");
  const last = index === synonymHunts.length - 1;

  function select(cell: Cell) {
    if (!start) {
      setStart(cell);
      setFeedback("Pindutin ang huling titik.");
      return;
    }
    setStart(null);
    const selection = selectionToWord(grid, start, cell);
    if (selection && (selection.word === answer || [...selection.word].reverse().join("") === answer)) {
      setFound(selection.cells);
      setFeedback(`Tama! Ang ${answer} ay kasingkahulugan ng ${item.word}.`);
    } else {
      setFeedback(`${gameLabels.retry} Pumili ng mga titik sa iisang tuwid na linya.`);
    }
  }

  return <>
    <PuzzleProgress count={index + 1} total={synonymHunts.length} label="hanap-salita" />
    <Text style={puzzleText.body}>Hanapin ang kasingkahulugan. Pindutin ang una at huling titik ng salita sa hanay.</Text>
    <View style={[styles.board, styles.hunt]}>
      {grid.map((row, r) => (
        <View key={r} style={styles.gridRow}>
          {row.map((letter, column) => {
            const cell = { row: r, column };
            const active = sameCell(start, cell);
            const correct = found.some((candidate) => sameCell(candidate, cell));
            return <Pressable key={column} accessibilityRole="button"
              accessibilityLabel={`${letter}, hilirang ${r + 1}, kolum ${column + 1}`}
              accessibilityState={{ selected: active || correct, disabled: found.length > 0 }} disabled={found.length > 0}
              style={[styles.cell, active && styles.selected, correct && styles.found]} onPress={() => select(cell)}
            ><Text style={styles.gridLetter} maxFontSizeMultiplier={1.35}>{letter}</Text></Pressable>;
          })}
        </View>
      ))}
    </View>
    <View style={[styles.card, styles.antonym]}>
      <Text accessibilityRole="header" style={puzzleText.heading}>{item.word}</Text>
      <Text style={puzzleText.body}>Kasalungat na pahiwatig</Text>
      <Text style={puzzleText.label}>{item.antonym}</Text>
    </View>
    {feedback !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.label}>{feedback}</Text>}
    {found.length > 0 && <PuzzleButton onPress={() => {
      if (last) onComplete();
      else {
        setFeedback("");
        setFound([]);
        setIndex(index + 1);
      }
    }}>{last ? completeLabel : "Susunod na Salita"}</PuzzleButton>}
  </>;
}

export function ContextWords({ onComplete, completeLabel }: ActivityProps) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const { item, lines, prompt } = contextRounds[index];
  const correct = choice === item.word.toLowerCase();
  const last = index === contextRounds.length - 1;

  return <>
    <PuzzleProgress count={index + 1} total={contextRounds.length} label="saknong" />
    <Text style={puzzleText.body}>{prompt} Pindutin ang salita sa saknong.</Text>
    <View style={[styles.card, styles.poem]}>
      <Text accessibilityRole="header" style={puzzleText.heading}>Florante at Laura · Saknong {item.stanza}</Text>
      {lines.map((line) => (<View key={line} style={styles.verse}>
        {line.split(" ").map((word, index) => {
          const token = word.replace(/[^\p{L}]/gu, "").toLowerCase();
          const selected = token === choice;
          return <Pressable key={index} accessibilityRole="button" accessibilityLabel={word}
            accessibilityState={{ selected, disabled: correct }} disabled={correct}
            style={[styles.verseWord, selected && (correct ? styles.found : styles.incorrect)]}
            onPress={() => setChoice(token)}
          ><Text style={styles.verseText}>{word}</Text></Pressable>;
        })}
      </View>))}
    </View>
    {choice !== "" && <View accessibilityLiveRegion="polite" style={[styles.card, correct ? styles.found : styles.incorrect]}>
      <Text style={puzzleText.label}>{correct ? `Tama! ${item.word}` : `${gameLabels.retry} Basahin ang mga taludtod.`}</Text>
      {correct && <Text style={puzzleText.body}>{item.context}</Text>}
    </View>}
    {correct && <PuzzleButton onPress={() => {
      if (last) onComplete();
      else {
        setChoice("");
        setIndex(index + 1);
      }
    }}>{last ? completeLabel : "Susunod na Saknong"}</PuzzleButton>}
  </>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, backgroundColor: puzzle.white, borderWidth: 1, borderColor: puzzle.lilac, padding: 14, gap: 8 },
  pronunciation: { borderRadius: 16, backgroundColor: puzzle.white, borderTopWidth: 5, borderColor: puzzle.sunshine, padding: 16, gap: 8 },
  spokenWord: { fontFamily: readingFont, fontSize: 33, lineHeight: 41, color: puzzle.ink },
  syllables: { backgroundColor: puzzle.paper, borderRadius: 9, padding: 9, marginVertical: 3 },
  board: { width: "100%", alignSelf: "center", maxWidth: 450, gap: 3 },
  crossword: { maxWidth: 340, backgroundColor: puzzle.lilac, padding: 8, borderRadius: 13 },
  hunt: { backgroundColor: puzzle.lilac, padding: 7, borderRadius: 13 },
  antonym: { borderLeftWidth: 4, borderLeftColor: puzzle.sunshine },
  poem: { borderLeftWidth: 4, borderLeftColor: puzzle.grape },
  gridRow: { flexDirection: "row", gap: 3 },
  cell: { flex: 1, aspectRatio: 1, borderRadius: 5, backgroundColor: puzzle.white, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, aspectRatio: 1 },
  selected: { backgroundColor: puzzle.sunshine },
  found: { backgroundColor: puzzle.mint },
  incorrect: { backgroundColor: puzzle.blush },
  number: { position: "absolute", left: 3, top: 1, color: puzzle.grape, fontSize: 10 },
  gridLetter: { color: puzzle.ink, fontSize: 15, fontWeight: "700" },
  input: { ...puzzleText.body, minHeight: 48, padding: 8, borderWidth: 1, borderColor: puzzle.grape, borderRadius: 8 },
  clues: { gap: 5 },
  clue: { borderRadius: 8, padding: 9, minHeight: 44, justifyContent: "center" },
  verse: { flexDirection: "row", flexWrap: "wrap", columnGap: 3 },
  verseWord: { paddingHorizontal: 3, minHeight: 40, justifyContent: "center", borderRadius: 5 },
  verseText: { color: puzzle.ink, fontFamily: readingFont, fontSize: 17, lineHeight: 24 },
});
