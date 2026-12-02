import { Attempt } from "./round";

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
  return [columns, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
