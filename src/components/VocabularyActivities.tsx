import {useCheckpoint,useSubmission} from "./VocabPractice";
import { GameGrid, Instructions, useDefinition, WordButton } from "./GameHelp";
import { verseMeaning } from "../data/verseGlossary";
import { useAudioPlayer } from "expo-audio";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { gameLabels } from "../data/gameGuide";
import { contextRounds, pronunciation, synonymHunts, vocabularyClues } from "../data/vocabularyActivities";
import { clueCells, clueId, crosswordGrid, writeClue, type Clue } from "../engines/crossword";
import { sameCell, selectionToWord, type Cell } from "../engines/wordHunt";
import { colors, readingFont, surface } from "../theme";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "./PuzzleScreen";

type ActivityProps = { onComplete: () => void; completeLabel: string };

function AnswerNotice({ message, tone }: { message: string; tone: "correct" | "wrong" | "guide" }) {
  return <View style={[styles.notice, tone === "correct" && styles.found, tone === "wrong" && styles.incorrect]}>
    <Ionicons accessible={false} name={tone === "correct" ? "checkmark-circle" : tone === "wrong" ? "alert-circle" : "information-circle-outline"}
      color={tone === "wrong" ? puzzle.error : puzzle.grape} size={22} />
    <Text accessibilityLiveRegion="polite" style={[puzzleText.label, styles.noticeCopy]}>{message}</Text>
  </View>;
}

export function Pronunciation({ onComplete, completeLabel }: ActivityProps) {
  const { show, dialog } = useDefinition();
  const [index, setIndex] = useCheckpoint("index",0);
  const [feedback, setFeedback] = useState("");
  const request = useRef(0);
  const { item, syllables, recording } = pronunciation[index];
  const player = useAudioPlayer(recording());
  const last = index === pronunciation.length - 1;

  useEffect(() => () => {
    request.current += 1;
  }, [player]);

  async function listen() {
    const id = ++request.current;
    try {
      setFeedback("");
      player.pause();
      await player.seekTo(0);
      if (request.current === id) player.play();
    } catch {
      if (request.current === id) {
        setFeedback("Hindi napakinggan ang salita. Gamitin ang pagpapantig sa ibaba.");
      }
    }
  }

  return <>
    {dialog}
    <PuzzleProgress count={index + 1} total={pronunciation.length} label="salita" />
    <Instructions>Pindutin ang salita para makita ang kahulugan. Pakinggan ang pagbigkas, basahin ang mga pantig, at ulitin nang malakas. Pindutin ang “Nabigkas Ko Na” kapag handa na.</Instructions>
    <View style={styles.pronunciation}>
      <WordButton large word={item.word} onPress={() => show({ word: item.word, definition: item.definition || item.context })} />
      <Text style={puzzleText.caption}>{item.form || "Pangngalan"}</Text>
      <View style={styles.syllables}>
        <Text style={puzzleText.caption}>Pagpapantig</Text>
        <Text style={puzzleText.heading}>{syllables}</Text>
      </View>
      <PuzzleButton onPress={() => void listen()}>Pakinggan ang Pagbigkas</PuzzleButton>
      {feedback !== "" && <AnswerNotice message={feedback} tone="guide" />}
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
  const { show, dialog } = useDefinition();
  const [zoom, setZoom] = useState(false);
  const [current, setCurrent] = useCheckpoint<Clue>("current",vocabularyClues[0]);
  const [letters, setLetters] = useCheckpoint<Record<string, string>>("letters",{});
  const [answer, setAnswer] = useCheckpoint("answer","");
  const [solved, setSolved] = useCheckpoint<string[]>("solved",[]);
  const [feedback, setFeedback] = useState<{ message: string; tone: "correct" | "wrong" | "guide" }>();
  const locked = new Set(Object.keys(letters));
  const preview = writeClue(current, answer, letters, locked);
  const selected = new Set(clueCells(current).map(({ key }) => key));
  const done = solved.length === vocabularyClues.length;

  function choose(clue: Clue) {
    setCurrent(clue);
    setAnswer("");
    setFeedback(undefined);
  }

  const record=useSubmission();
  function check() {
    if (answer.length !== current.answer.length) {
      setFeedback({ message: "Punan muna ang lahat ng titik.", tone: "guide" });
      return;
    }
    record?.(answer,current.answer,answer===current.answer);
    if (answer !== current.answer) {
      setFeedback({ message: `${gameLabels.retry} Balikan ang depinisyon.`, tone: "wrong" });
      return;
    }
    const nextSolved = [...solved, clueId(current)];
    setLetters(preview);
    setSolved(nextSolved);
    const next = vocabularyClues.find((clue) => !nextSolved.includes(clueId(clue)));
    if (next) choose(next);
    setFeedback({ message: "Tama ang sagot!", tone: "correct" });
  }

  return <>
    {dialog}
    <PuzzleProgress count={solved.length} total={vocabularyClues.length} label="nasagutang depinisyon" />
    <Instructions>Pumili ng depinisyon. I-type ang buong salita at pindutin ang “Suriin ang Sagot”. Pindutin ang nasagutang salita para balikan ang kahulugan.</Instructions>
    <GameGrid onZoom={setZoom} columns={crossword.columns}>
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
              {cell.number !== undefined && <Text maxFontSizeMultiplier={1.2} style={[styles.number, zoom && { fontSize: 13 }]}>{cell.number}</Text>}
              <Text maxFontSizeMultiplier={1.35} style={[styles.gridLetter, zoom && styles.largeLetter]}>{preview[key] ?? ""}</Text>
            </Pressable>;
          })}
        </View>
      ))}
    </View>
    </GameGrid>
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
          setFeedback(undefined);
        }}
      />
      <PuzzleButton onPress={check}>{gameLabels.checkAnswer}</PuzzleButton>
    </View>}
    {feedback && <AnswerNotice {...feedback} />}
    <View style={styles.card}>
      {(["across", "down"] as const).map((direction) => (
        <View key={direction} style={styles.clues}>
          <Text accessibilityRole="header" style={puzzleText.heading}>{directionLabels[direction]}</Text>
          {vocabularyClues.filter((clue) => clue.direction === direction).map((clue) => {
            const correct = solved.includes(clueId(clue));
            if (correct) return <WordButton key={clueId(clue)} found word={clue.answer}
              onPress={() => show({ word: clue.answer, definition: clue.clue })} />;
            return <Pressable key={clueId(clue)}
              accessibilityRole="button" accessibilityState={{ selected: clue === current }}
              style={[styles.clue, clue === current && styles.selected]}
              onPress={() => choose(clue)}
            ><Text style={puzzleText.body}>{clue.number}. {clue.clue}</Text></Pressable>;
          })}
        </View>
      ))}
    </View>
    {done && <PuzzleButton onPress={onComplete}>{completeLabel}</PuzzleButton>}
  </>;
}

export function SynonymHunt({ onComplete, completeLabel }: ActivityProps) {
  const { show, dialog } = useDefinition();
  const [index, setIndex] = useCheckpoint("index",0);
  const { item, grid, answer } = synonymHunts[index];
  const [zoom, setZoom] = useState(false);
  const [start, setStart] = useState<Cell | null>(null);
  const [found, setFound] = useCheckpoint<Cell[]>("found",[]);
  const [feedback, setFeedback] = useState("");
  const record=useSubmission();
  const last = index === synonymHunts.length - 1;

  function select(cell: Cell) {
    if (!start) {
      setStart(cell);
      setFeedback("Pindutin ang huling titik.");
      return;
    }
    setStart(null);
    const selection = selectionToWord(grid, start, cell);
    if(selection)record?.(selection.word,answer,selection.word===answer||[...selection.word].reverse().join("")===answer);
    if (selection && (selection.word === answer || [...selection.word].reverse().join("") === answer)) {
      setFound(selection.cells);
      setFeedback(`Tama! Ang ${answer} ay kasingkahulugan ng ${item.word}.`);
    } else {
      setFeedback(`${gameLabels.retry} Pumili ng mga titik sa iisang tuwid na linya.`);
    }
  }

  return <>
    {dialog}
    <PuzzleProgress count={index + 1} total={synonymHunts.length} label="hanap-salita" />
    <Instructions>Pindutin ang salita para basahin ang kahulugan. Hanapin ang kasingkahulugan nito sa mga titik, pahalang, patayo o pahilis. Pindutin ang una at huling titik, kahit pabalik.</Instructions>
    <View style={[styles.card, styles.antonym]}>
      <WordButton large word={item.word} onPress={() => show({ word: item.word, definition: item.definition || item.context })} />
      <Text style={puzzleText.body}>Kasalungat na pahiwatig</Text>
      <Text style={puzzleText.label}>{item.antonym}</Text>
    </View>
    <GameGrid onZoom={setZoom} columns={grid.length}>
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
            ><Text style={[styles.gridLetter, zoom && styles.largeLetter]} maxFontSizeMultiplier={1.35}>{letter}</Text></Pressable>;
          })}
        </View>
      ))}
    </View>
    </GameGrid>
    {found.length > 0 && <WordButton found word={answer} onPress={() => show({ word: answer, definition: synonymHunts[index].meaning })} />}
    {feedback !== "" && <AnswerNotice message={feedback} tone={found.length > 0 ? "correct" : start ? "guide" : "wrong"} />}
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
  const { show, dialog } = useDefinition();
  const [index, setIndex] = useCheckpoint("index",0);
  const [choice, setChoice] = useCheckpoint("choice","");
  const { item, lines, prompt } = contextRounds[index];
  const record=useSubmission();
  const correct = choice === item.word.toLowerCase();
  const last = index === contextRounds.length - 1;

  return <>
    {dialog}
    <PuzzleProgress count={index + 1} total={contextRounds.length} label="saknong" />
    <Instructions>Basahin ang tanong at saknong. Pindutin ang anumang salita para makita ang kahulugan. Piliin ang “Gamitin bilang sagot” kung ito ang sagot mo, o “Isara” para magpatuloy sa pagbasa.</Instructions>
    <Text style={puzzleText.body}>{prompt}</Text>
    <View style={[styles.card, styles.poem]}>
      <Text accessibilityRole="header" style={puzzleText.heading}>Florante at Laura · Saknong {item.stanza}</Text>
      {lines.map((line) => (<View key={line} style={styles.verse}>
        {line.split(" ").map((word, index) => {
          const token = word.replace(/[^\p{L}]/gu, "").toLowerCase();
          const selected = token === choice;
          return <Pressable key={index} accessibilityRole="button" accessibilityLabel={word}
            accessibilityState={{ selected }} accessibilityHint="Buksan ang kahulugan ng salita"
            style={[styles.verseWord, selected && (correct ? styles.found : styles.incorrect)]}
            onPress={() => show({
              word: word.replace(/[,.;]$/, ""),
              definition: verseMeaning(word, item),
              answer: correct ? undefined : () => {record?.(token,item.word,token===item.word.toLowerCase());setChoice(token)},
            })}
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
  card: { ...surface, padding: 14, gap: 8 },
  pronunciation: { ...surface, borderBottomColor: colors.yellowEdge, padding: 16, gap: 8 },
  syllables: { backgroundColor: puzzle.paper, borderRadius: 9, padding: 9, marginVertical: 3 },
  board: { width: "100%", alignSelf: "center", gap: 3 },
  crossword: { backgroundColor: puzzle.lilac, padding: 8, borderRadius: 13 },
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
  largeLetter: { fontSize: 24 },
  gridLetter: { color: puzzle.ink, fontSize: 17, fontWeight: "700" },
  input: { ...puzzleText.body, minHeight: 49, padding: 9, borderWidth: 2, borderColor: puzzle.lilac, backgroundColor: puzzle.paper, borderRadius: 12 },
  notice: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: puzzle.lilac },
  noticeCopy: { flex: 1 },
  clues: { gap: 5 },
  clue: { borderRadius: 8, padding: 9, minHeight: 44, justifyContent: "center" },
  verse: { flexDirection: "row", flexWrap: "wrap", columnGap: 3 },
  verseWord: { paddingHorizontal: 3, maxWidth: "100%", minHeight: 48, justifyContent: "center", borderRadius: 5 },
  verseText: { color: puzzle.ink, fontFamily: readingFont, fontSize: 17, lineHeight: 24 },
});
