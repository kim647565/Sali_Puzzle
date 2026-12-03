import { Attempt } from "./round";
import type { StudentReport } from "../store";
import { vocabularyStages } from "../data/vocabularyActivities";

export const attemptStatusLabels: Record<Attempt["status"], string> = {
  COMPLETED: "Natapos",
  IN_PROGRESS: "Sinimulan na",
  ABANDONED: "Inulit mula sa simula",
};

function cell(value: string | number | null) {
  const raw = String(value ?? "");
  const safe = typeof value === "string" && /^[\s]*[=+\-@]|^[\t\r\n]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function encodeCsv(rows: (string | number | null)[][]) {
  return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function recordsCsv(player: { id: string; nickname: string }, attempts: Attempt[], titleFor: (id: string) => string) {
  const columns = [
    "ID ng manlalaro", "Palayaw", "ID ng yugto", "Pangalan ng yugto", "ID ng laro", "Kalagayan",
    "Oras ng pagsisimula", "Oras ng pagtatapos", "Puntos sa Hanap-Salita", "Puntos sa Pahalang-Pababa",
    "Kabuuang puntos", "Mga tamang sagot", "Mga maling sagot", "Bahagdan ng tamang sagot",
    "Mga ginamit na pahiwatig", "Tagal sa segundo", "Mga bituin",
  ];
  const rows = attempts.map((attempt) => [
    player.id, player.nickname, attempt.levelId, titleFor(attempt.levelId), attempt.id, attemptStatusLabels[attempt.status], attempt.startedAt,
    attempt.completedAt, attempt.wordHuntScore, attempt.crosswordScore, attempt.score, attempt.correct, attempt.wrong,
    attempt.accuracy === null ? null : Number(attempt.accuracy.toFixed(2)), attempt.hints, attempt.duration, attempt.stars,
  ]);
  return encodeCsv([columns, ...rows]);
}

export function teacherRecordsCsv(students: ({ id: string; nickname: string } & StudentReport)[], titleFor: (id: string) => string) {
  const columns = [
    "Uri ng tala", "ID ng mag-aaral", "Palayaw", "Antas o gawain", "ID ng laro", "Kalagayan",
    "Oras ng pagsisimula", "Oras ng pagtatapos", "Kabuuang puntos", "Puntos sa Hanap-Salita", "Puntos sa Krosword",
    "Tamang sagot", "Maling sagot", "Katumpakan (%)", "Mga pahiwatig", "Tagal sa segundo", "Mga bituin",
    "Natapos na antas", "Natapos na laro sa Talasalitaan", "Gabay",
  ];
  const rows = students.flatMap(({ id, nickname, points, completedLevels, vocabularyCompleted, attempts }) => [
    ["Buod", id, nickname, null, null, null, null, null, points, null, null, null, null, null, null, null, null,
      completedLevels, vocabularyCompleted.length, null],
    ...attempts.map((attempt) => [
      "Palaisipan", id, nickname, titleFor(attempt.levelId), attempt.id, attemptStatusLabels[attempt.status],
      attempt.startedAt, attempt.completedAt, attempt.score, attempt.wordHuntScore, attempt.crosswordScore,
      attempt.correct, attempt.wrong, attempt.accuracy === null ? null : Number(attempt.accuracy.toFixed(2)),
      attempt.hints, attempt.duration, attempt.stars, null, null, attempt.feedback,
    ]),
    ...vocabularyStages.map(({ title }, index) => {
      const completed = vocabularyCompleted.find(({ stage }) => stage === index + 1);
      return [
        "Talasalitaan", id, nickname, title, null, completed ? "Natapos" : "Hindi pa tapos", null,
        completed?.completedAt ?? null, null, null, null, null, null, null, null, null, null, null, null, null,
      ];
    }),
  ]);
  return "\uFEFF" + encodeCsv([columns, ...rows]);
}
