import { Cell } from "./wordHunt";

export type Round = {
  practice?: "hunt" | "cross";
  answers?: AnswerLog[];
  id: string;
  playerId: string;
  levelId: string;
  startedAt: string;
  elapsedMs: number;
  paused: boolean;
  found: Record<string, Cell[]>;
  solved: string[];
  letters: Record<string, string>;
  wrong: number;
  hints: number;
  result?: { score: number; accuracy: number; stars: number; completedAt: string };
};

export const pointsPerAnswer = 100;

export function scoreRound(round: Round, completedAt: string) {
  const correct = Object.keys(round.found).length + round.solved.length;
  const submissions = correct + round.wrong;
  const accuracy = submissions ? 100 * correct / submissions : 0;
  return { score: correct * pointsPerAnswer, accuracy, stars: accuracy >= 90 ? 3 : accuracy >= 75 ? 2 : 1, completedAt };
}

export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export type AnswerLog = { reference?: string; time?: string; stage: "word-hunt" | "crossword"; answer: string; correct: boolean };

export type PuzzleMistakes = { wordHunt: number; crossword: number };

export function roundFeedback(round: Pick<Round, "wrong" | "hints">, mistakes: PuzzleMistakes) {
  if (round.wrong === 0) {
    return round.hints > 0
      ? "Tama ang lahat ng sagot mo. Sa susunod mong laro, subukan munang alalahanin ang salita bago gumamit ng pahiwatig."
      : "Tama ang lahat ng sagot mo. Subukang ipaliwanag ang kahulugan ng bawat salitang natutuhan mo sa sarili mong pananalita.";
  }
  if (mistakes.wordHunt + mistakes.crossword !== round.wrong || mistakes.wordHunt === mistakes.crossword) {
    return "Balikan ang baybay at kahulugan ng mahahalagang salita sa aralin. Pagkatapos, subukang laruin muli ang antas.";
  }
  if (mistakes.wordHunt > mistakes.crossword) {
    return "Sa Hanap-Salita, basahin muna ang buong salita. Sundan ang mga titik sa isang tuwid na linya at suriin ang baybay bago pumili.";
  }
  return "Sa Krosword, basahin muli ang pahiwatig. Ihambing ito sa kahulugan ng mga salita sa aralin at suriin ang mga titik sa pinagtagpuan.";
}

export type Attempt = {
  id: string;
  levelId: string;
  status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  startedAt: string;
  completedAt: string | null;
  wordHuntScore: number;
  crosswordScore: number;
  score: number;
  correct: number;
  wrong: number;
  accuracy: number | null;
  hints: number;
  duration: number;
  stars: number;
};
