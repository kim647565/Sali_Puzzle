import { randomUUID } from "expo-crypto";
import { create } from "zustand";
import { Progress } from "./types";
import {
  abandonRound,
  needsSetup,
  duplicate,
  resume,
  loadAttempts,
  loadClassActivity,
  loadClassVocabulary,
  loadEarnedPoints,
  loadOpenRounds,
  loadPlayers,
  loadPreferences,
  loadProgress,
  loadPuzzleMistakes,
  loadVocabularyCompletions,
  savePlayer,
  savePreferences,
  saveRound,
  saveVocabularyCompletion,
  touchPlayer,
} from "./database";
import { getLevel, isLevelUnlocked, levels } from "./data/levels";
import { Cell, selectionToWord } from "./engines/wordHunt";
import { AnswerLog, type Attempt, Round, roundFeedback, scoreRound } from "./engines/round";
import { clueId, writeClue } from "./engines/crossword";
import { defaultPreferences, Preferences } from "./preferences";
import { vocabularyStages } from "./data/vocabularyActivities";
import { configured, login, issueStudent, logout, teacherActive, validPin } from "./profilePins";

type Player = { id: string; nickname: string };
export type StudentReport = {
  points: number;
  completedLevels: number;
  vocabularyCompleted: ReturnType<typeof loadVocabularyCompletions>;
  attempts: (Attempt & { feedback: string })[];
};
type AppState = {
  player: Player | null;
  ready: boolean;
  teacher: boolean;
  teacherConfigured: boolean;
  players: Player[];
  progress: Progress;
  vocabularyCompleted: number[];
  preferences: Preferences;
  round: Round | null;
  clockAt: number | null;
  setPlayer: (id: string, pin: string) => boolean;
  createPlayer: (nickname: string, pin: string) => boolean;
  signOut: () => void;
  enterTeacher: (pin: string, setup: boolean) => boolean;
  studentHasPin: (id: string) => boolean;
  studentTotals: () => (Player & { points: number })[];
  classActivity: () => ReturnType<typeof loadClassActivity>;
  classVocabulary: () => ReturnType<typeof loadClassVocabulary>;
  studentReport: (id: string) => StudentReport | undefined;
  setPreference: (key: keyof Preferences, value: boolean) => void;
  startRound: (levelId: string, practice?: Round["practice"]) => boolean;
  setClockRunning: (running: boolean) => void;
  checkpoint: () => void;
  setPaused: (paused: boolean) => void;
  submitWord: (start: Cell, end: Cell) => "invalid" | "wrong" | "duplicate" | "correct";
  useHint: () => void;
  writeLetters: (letters: Record<string, string>, hinted?: boolean) => void;
  submitClue: (id: string, answer: string) => "incomplete" | "wrong" | "correct";
  finishRound: (levelId: string) => boolean;
  resetRound: () => void;

  completeVocabularyStage: (stage: number) => boolean;
};

function playerData(player: Player | null) {
  return {
    player,
    progress: player ? loadProgress(player.id) : {},
    vocabularyCompleted: player ? loadVocabularyCompletions(player.id).map(({ stage }) => stage) : [],
    preferences: player ? loadPreferences(player.id) : defaultPreferences,
    round: player ? (loadOpenRounds(player.id)[0] ?? null) : null,
    clockAt: null,
  };
}

function newId() {
  return randomUUID();
}

const store = create<AppState>((set, get) => {
  function save(round: Round, log?: AnswerLog, stop = false) {
    const { clockAt } = get();
    const now = Date.now();
    const snapshot = clockAt === null ? round : { ...round, elapsedMs: round.elapsedMs + Math.max(0, now - clockAt) };
    saveRound(snapshot, log);
    set({ round: snapshot, clockAt: stop || clockAt === null ? null : now });
  }

  return {
    player: null,
    ready: false,
    teacher: false,
    teacherConfigured: false,
    players: [],
    progress: {},
    vocabularyCompleted: [],
    preferences: defaultPreferences,
    round: null,
    clockAt: null,
    signOut: () => {
      get().setClockRunning(false);
      logout();
      set({ ...playerData(null), teacher: false });
    },
    enterTeacher: (pin, setup) => {
      if (!get().ready || !validPin(pin)) return false;
      get().setClockRunning(false);
      if (!login("", pin, setup)) return false;
      set({ ...playerData(null), teacher: true, teacherConfigured: true });
      return true;
    },
    studentHasPin: (id) => configured(id) && !needsSetup(id),
    setPlayer: (id, pin) => {
      const player = loadPlayers().find((p) => p.id === id);
      if (!player || needsSetup(id)) return false;
      get().setClockRunning(false);
      if (!login(id, pin, !configured(id))) return false;
      touchPlayer(player.id);
      set({ ...playerData(player), teacher: false });
      return true;
    },
    createPlayer: (nickname, pin) => {
      const normalized = nickname.trim();
      if (!get().ready || !normalized || !validPin(pin) || duplicate(normalized)) return false;
      get().setClockRunning(false);
      const player = { id: issueStudent(pin), nickname: normalized };

      savePlayer(player.id, player.nickname);
      login(player.id, pin, false);
      set((state) => ({ ...playerData(player), teacher: false, players: [player, ...state.players] }));
      return true;
    },
    studentTotals: () =>
      teacherActive() ? get().players.map((player) => ({ ...player, points: loadEarnedPoints(player.id) })) : [],
    classActivity: () => (teacherActive() ? loadClassActivity() : null),
    classVocabulary: () => (teacherActive() ? loadClassVocabulary() : []),
    studentReport: (id) => {
      if (!teacherActive()) return undefined;
      const progress = loadProgress(id);
      return {
        points: loadEarnedPoints(id),
        completedLevels: levels.filter((level) => progress[level.id]?.status === "COMPLETED").length,
        vocabularyCompleted: loadVocabularyCompletions(id),
        attempts: loadAttempts(id).map((attempt) => ({
          ...attempt,
          feedback: attempt.status === "COMPLETED" ? roundFeedback(attempt, loadPuzzleMistakes(id, attempt.id)) : "",
        })),
      };
    },
    setPreference: (key, value) => {
      const { player, preferences } = get();
      if (!player) return;
      const updated = { ...preferences, [key]: value };
      savePreferences(player.id, updated);
      set({ preferences: updated });
    },
    startRound: (levelId, practice) => {
      const { player, round } = get();
      const level = getLevel(levelId);
      if (!player || !level || !isLevelUnlocked(level, loadProgress(player.id))) return false;
      if (round?.levelId === levelId && round.practice === practice && !round.result) return true;
      get().setClockRunning(false);
      const existing = practice
        ? resume(player.id, practice + levelId)
        : loadOpenRounds(player.id).find((item) => item.levelId === levelId);
      save(
        existing ?? {
          practice,
          id: newId(),
          playerId: player.id,
          levelId,
          startedAt: new Date().toISOString(),
          elapsedMs: 0,
          paused: false,
          found: {},
          solved: [],
          letters: {},
          wrong: 0,
          hints: 0,
        },
      );
      return true;
    },
    setClockRunning: (running) => {
      const { round, clockAt } = get();
      if (!round || round.result) return;
      if (running && !round.paused && clockAt === null) set({ clockAt: Date.now() });
      else if (!running && clockAt !== null) save(round, undefined, true);
    },
    checkpoint: () => {
      const { round, clockAt } = get();
      if (round && !round.result && clockAt !== null) save(round);
    },
    setPaused: (paused) => {
      const { round } = get();
      if (round && !round.result) save({ ...round, paused }, undefined, paused);
    },
    submitWord: (start, end) => {
      const { round } = get();
      const level = round && getLevel(round.levelId);
      if (
        !round ||
        !level ||
        round.result ||
        round.paused ||
        Object.keys(round.found).length === level.huntWords.length
      )
        return "invalid";
      if (round.practice === "cross") return "invalid";
      if (level.difficulty === "Easy" && start.row !== end.row && start.column !== end.column) return "invalid";
      const selection = selectionToWord(level.grid, start, end);
      if (!selection) return "invalid";
      const reverse = [...selection.word].reverse().join("");
      const word = level.huntWords.includes(selection.word) ? selection.word : reverse;
      if (!level.huntWords.includes(word)) {
        save(
          { ...round, wrong: round.wrong + 1 },
          {
            stage: "word-hunt",
            answer: selection.word,
            reference: level.huntWords.filter((w) => !round.found[w]).join("|"),
            correct: false,
          },
        );
        return "wrong";
      }
      if (round.found[word]) return "duplicate";
      save(
        { ...round, found: { ...round.found, [word]: selection.cells } },
        { stage: "word-hunt", answer: selection.word, reference: word, correct: true },
      );
      return "correct";
    },
    useHint: () => {
      const { round } = get();
      if (round && !round.result && !round.paused) save({ ...round, hints: round.hints + 1 });
    },
    writeLetters: (letters, hinted = false) => {
      const { round } = get();
      if (round && !round.result && !round.paused) save({ ...round, letters, hints: round.hints + Number(hinted) });
    },
    submitClue: (id, answer) => {
      const { round } = get();
      const level = round && getLevel(round.levelId);
      if (
        !round ||
        !level ||
        round.result ||
        round.paused ||
        round.practice === "hunt" ||
        (round.practice !== "cross" && !level.huntWords.every((word) => round.found[word]))
      )
        return "incomplete";
      const clue = level.clues.find((item) => clueId(item) === id);
      if (!clue || answer.length !== clue.answer.length) return "incomplete";
      if (round.solved.includes(id)) return "correct";
      const correct = answer === clue.answer;
      save(
        correct
          ? { ...round, solved: [...round.solved, id], letters: writeClue(clue, answer, round.letters, new Set()) }
          : { ...round, wrong: round.wrong + 1 },
        { stage: "crossword", answer, correct, reference: id },
      );
      return correct ? "correct" : "wrong";
    },
    finishRound: (levelId) => {
      const { player, round, progress } = get();
      const level = getLevel(levelId);
      if (!player || !level || round?.playerId !== player.id || round.levelId !== levelId) return false;
      if (
        (round.practice !== "cross" && !level.huntWords.every((word) => round.found[word])) ||
        (round.practice !== "hunt" && !level.clues.every((clue) => round.solved.includes(clueId(clue))))
      )
        return false;
      if (round.result) return true;
      const result = scoreRound(round, new Date().toISOString());
      save({ ...round, result }, undefined, true);
      if (round.practice) return true;
      const best = progress[levelId];
      set({
        progress: {
          ...progress,
          [levelId]: {
            status: "COMPLETED",
            bestScore: Math.max(result.score, best?.bestScore ?? 0),
            stars: Math.max(result.stars, best?.stars ?? 0),
          },
        },
      });
      return true;
    },
    resetRound: () => {
      get().setClockRunning(false);
      const { player, round } = get();
      if (!player || !round || round.result) return;
      abandonRound(round);
      set({ round: loadOpenRounds(player.id)[0] ?? null, clockAt: null });
    },
    completeVocabularyStage: (stage) => {
      const { player, vocabularyCompleted } = get();
      if (!player || !Number.isInteger(stage) || stage < 1 || stage > vocabularyStages.length) return false;
      if (!vocabularyCompleted.includes(stage)) {
        saveVocabularyCompletion(player.id, stage);
        set({ vocabularyCompleted: [...vocabularyCompleted, stage] });
      }
      return true;
    },
  };
});

// Limit the public store to selectors and actions. Role changes must pass login.
export const useAppStore = Object.assign(<T>(selector: (state: AppState) => T) => store(selector), {
  getState: store.getState,
  subscribe: store.subscribe,
});
export function refreshPlayers() {
  store.setState({ players: loadPlayers() });
}
export function hydratePlayers() {
  logout();
  const players = loadPlayers();
  store.setState({ ready: true, players, teacher: false, teacherConfigured: configured(), ...playerData(null) });
}
