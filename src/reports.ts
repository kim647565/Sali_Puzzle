import { adminDb, profiles, loadEarnedPoints, loadAttempts, answers, loadVocabularyCompletions } from "./database";
import { levels, getLevel } from "./data/levels";
import { lessonCatalog, levelReading } from "./data/lessonDocument";
import { vocabularyStages } from "./data/vocabularyActivities";
import { clueId } from "./engines/crossword";
import { pointsPerAnswer, formatDuration } from "./engines/round";

export const types = [
  "Buod ng Buong Klase",
  "Indibidwal na Ulat ng Mag-aaral",
  "Ulat Ayon sa Baitang at Seksyon",
  "Ulat Ayon sa Aralin",
  "Ulat ng Talasalitaan",
  "Ulat ng mga Maling Sagot",
];
export const filters = [
  "Baitang",
  "Seksyon",
  "Pangalan, palayaw o ID",
  "Aralin (bilang)",
  "Antas (bilang)",
  "Mula YYYY-MM-DD",
  "Hanggang YYYY-MM-DD",
];
export function settings(): string[] {
  return JSON.parse(
    adminDb().getFirstSync<{ data: string }>("SELECT data FROM options WHERE id='report'")?.data ??
      '["","","90","80","75"]',
  );
}
export function configure(fields: string[]) {
  const [a, b, c] = fields.slice(2).map(Number);
  if (!(a <= 100 && a > b && b > c && c >= 0)) throw new Error("Gumamit ng pababang hangganan mula 100 hanggang 0.");
  adminDb().runSync("INSERT OR REPLACE INTO options VALUES('report',?)", JSON.stringify(fields));
}
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const avg = (n: number, d: number) => (d ? +(n / d).toFixed(2) : 0);
const accuracy = (c: number, w: number) => (c + w ? avg(100 * c, c + w) + "%" : "—");
export function report(f: string[], mode: number, student = "", type = 0) {
  const [school, teacher, ...limits] = settings();
  const [grade, section, name, lesson, level, from, to] = f.map((v) => v.trim().toLowerCase());
  const inRange = (stamp: string | null) =>
    (!from && !to) || (!!stamp && (!from || stamp.slice(0, 10) >= from) && (!to || stamp.slice(0, 10) <= to));
  const selected = levels.filter(
    (l) => (!level || Number(level) === l.number) && (!lesson || levelReading[l.id].lessonId === "aralin-" + lesson),
  );
  const all = profiles();
  const rows = all
    .filter((p) =>
      student
        ? p.id === student
        : !p.archived &&
          (!grade || p.grade.toLowerCase() === grade) &&
          (!section || p.section.toLowerCase() === section) &&
          [p.nickname, p.id, p.name].some((v) => v.toLowerCase().includes(name)),
    )
    .map((p) => {
      const attempts = loadAttempts(p.id).filter(
        (a) =>
          inRange(a.completedAt ?? a.startedAt) && ((!level && !lesson) || selected.some((l) => l.id === a.levelId)),
      );
      const completed = attempts
        .filter((a) => a.status === "COMPLETED")
        .map((a) => {
          const logs = answers(p.id, a.id).filter((x) => !mode || x.stage === (mode === 1 ? "word-hunt" : "crossword"));
          const errors = logs.filter((x) => !x.correct);
          const score = mode === 1 ? a.wordHuntScore : mode === 2 ? a.crosswordScore : a.score;
          return {
            ...a,
            score,
            errors,
            correct: mode ? score / pointsPerAnswer : a.correct,
            wrong: mode ? errors.length : a.wrong,
          };
        });
      const total = (
        k: "score" | "wrong" | "correct" | "duration" | "stars" | "hints" | "wordHuntScore" | "crosswordScore",
      ) => sum(completed.map((a) => a[k]));
      const c = total("correct"),
        w = total("wrong"),
        h = total("hints"),
        d = total("duration");
      const pct = c + w ? (100 * c) / (c + w) : null;
      const indicator =
        pct === null
          ? "Wala pang sapat na datos"
          : pct >= +limits[0]
            ? "Napakahusay"
            : pct >= +limits[1]
              ? "Mahusay"
              : pct >= +limits[2]
                ? "Katamtaman"
                : "Kailangan ng Karagdagang Pagsasanay";
      const points = mode || from || to || lesson || level ? total("score") : loadEarnedPoints(p.id);
      const best = selected.map((l) => {
        const matches = completed.filter((a) => a.levelId === l.id);
        return {
          l,
          done: !!matches.length,
          score: Math.max(0, ...matches.map((a) => a.score)),
          stars: Math.max(0, ...matches.map((a) => a.stars)),
        };
      });
      const done = best.filter((b) => b.done).length,
        stars = sum(best.map((b) => b.stars));
      const vocab = loadVocabularyCompletions(p.id).filter((v) => inRange(v.completedAt));
      const errors = completed.flatMap((a) =>
        a.errors.map((e) => {
          const clue =
            e.stage === "crossword" ? getLevel(a.levelId)?.clues.find((x) => clueId(x) === e.reference) : undefined;
          return {
            id: a.levelId,
            answer: e.answer,
            clue: clue?.clue,
            word:
              clue?.answer ??
              (e.stage === "word-hunt" && e.reference && !e.reference.includes("|") ? e.reference : undefined),
          };
        }),
      );
      const advice = [
        w
          ? errors.some((e) => e.clue)
            ? "Balikan ang mga pahiwatig ng Krosword."
            : errors.length
              ? "Magsanay sa Hanap-Salita."
              : "Balikan ang aralin."
          : c
            ? "Ipaliwanag ang mga salitang natutuhan."
            : "Subukang tapusin ang isang antas.",
        h ? "Subukang gumamit ng mas kaunting pahiwatig." : "",
      ].join(" ");
      const title = `${p.name || p.nickname} • ${p.id} • ${p.grade} ${p.section}`;
      const body = `${points} puntos • ${done} antas • ${stars} bituin • ${accuracy(c, w)} • ${indicator}
${completed.length} natapos sa ${attempts.length} pagsubok • ${c} tama • ${w} mali • ${h} pahiwatig • ${formatDuration(d)}
Hanap-Salita ${total("wordHuntScore")} • Krosword ${total("crosswordScore")} • Talasalitaan ${vocab.length}/${vocabularyStages.length}
Susunod na antas sa saklaw • ${best.find((b) => !b.done)?.l.number ?? "—"} • Huling aktibidad ${p.played || "—"}
Pinakamataas • ${
        best
          .filter((b) => b.done)
          .map((b) => b.l.title + " " + b.score)
          .join(", ") || "—"
      }
${advice}`;
      return {
        p,
        title,
        body,
        c,
        w,
        h,
        d,
        done,
        stars,
        points,
        indicator,
        attempts,
        completed,
        errors,
        vocab,
        advice,
        best,
        accuracy: accuracy(c, w),
        hunt: total("wordHuntScore"),
        cross: total("crosswordScore"),
      };
    });
  const count = rows.length;
  const total = (k: "c" | "w" | "h" | "d" | "points" | "done" | "stars") => sum(rows.map((r) => r[k]));
  const started = rows.filter((r) => r.attempts.length || r.vocab.length).length;
  const person = student ? rows[0] : undefined;
  const stats = {
    count,
    started,
    active: all.filter((p) => !p.archived).length,
    registered: all.length,
    finished: rows.filter((r) => r.done === levels.length).length,
    points: total("points"),
    done: total("done"),
    stars: total("stars"),
    time: formatDuration(total("d")),
    hints: total("h"),
    correct: total("c"),
    wrong: total("w"),
  };
  const overview = { ...stats, average: avg(stats.points, count), accuracy: accuracy(stats.correct, stats.wrong) };
  const summary = person
    ? `${person.points} puntos • ${person.accuracy} katumpakan • ${person.done} antas • ${person.stars} bituin`
    : `${count} mag-aaral sa saklaw • ${stats.active} aktibo sa ${stats.registered} nakarehistro
${started} nakapagsimula • ${count - started} hindi pa nagsisimula • ${stats.finished} tapos sa lahat
${stats.points} puntos • Karaniwan ${overview.average} • Katumpakan ${overview.accuracy}
${stats.done} natapos na antas • ${stats.stars} bituin • ${stats.time} • ${stats.hints} pahiwatig • ${stats.wrong} mali`;
  const rank = (items: (string | undefined)[]) => {
    const counts = new Map<string, number>();
    for (const x of items) if (x) counts.set(x, (counts.get(x) ?? 0) + 1);
    return (
      [...counts]
        .sort((a, b) => b[1] - a[1])
        .map(([x, n]) => x + " × " + n)
        .join(", ") || "—"
    );
  };
  const groups = [...new Set(selected.map((l) => levelReading[l.id].lessonId))].map((id) => ({
    title: lessonCatalog[id].title,
    ids: selected.filter((l) => levelReading[l.id].lessonId === id).map((l) => l.id),
  }));
  const lessonRows = [...groups, ...selected.map((l) => ({ title: l.number + ". " + l.title, ids: [l.id] }))].map(
    ({ title, ids }) => {
      const tried = rows.filter((r) => r.attempts.some((a) => ids.includes(a.levelId))).length;
      const done = rows.filter((r) => ids.every((id) => r.completed.some((a) => a.levelId === id))).length;
      const games = rows.flatMap((r) => r.completed.filter((a) => ids.includes(a.levelId)));
      const errors = rows.flatMap((r) => r.errors.filter((e) => ids.includes(e.id)));
      return {
        title,
        tried,
        done,
        games: games.length,
        accuracy: accuracy(sum(games.map((a) => a.correct)), sum(games.map((a) => a.wrong))),
        score: avg(sum(games.map((a) => a.score)), games.length),
        time: formatDuration(Math.round(avg(sum(games.map((a) => a.duration)), games.length))),
        answers: rank(errors.map((e) => e.answer)),
        words: rank(errors.map((e) => e.word)),
        clues: rank(errors.map((e) => e.clue)),
      };
    },
  );
  const lessons = lessonRows.map(
    (
      l,
    ) => `${l.title} • ${l.done}/${l.tried} nakatapos (${avg(l.done * 100, l.tried)}%) • ${l.accuracy} • Karaniwan ${l.score} puntos • ${l.time}
Mali • ${l.answers} • Salita • ${l.words} • Pahiwatig • ${l.clues}`,
  );
  const vocabulary = vocabularyStages.map(
    (v, i) => v.title + " • " + rows.filter((r) => r.vocab.some((x) => x.stage === i + 1)).length + "/" + count,
  );
  const details =
    type === 4
      ? vocabulary
      : type === 5
        ? rows.map((r) => r.title + " • " + rank(r.errors.map((e) => e.answer)))
        : type === 3
          ? lessons
          : [...rows.map((r) => r.title + "\n" + r.body), ...lessons];
  const meta = [
    school || "Paaralan —",
    teacher || "Guro —",
    student ? "" : grade || "Lahat ng baitang",
    student ? "" : section || "Lahat ng seksyon",
    (from || "Simula") + " – " + (to || "Ngayon"),
    new Date().toLocaleDateString("fil-PH"),
    ["Lahat ng laro", "Hanap-Salita", "Krosword"][mode],
    lesson && "Aralin " + lesson,
    level && "Antas " + level,
  ]
    .filter(Boolean)
    .join(" • ");
  const note =
    "Gabay sa pagkatuto lamang ang mga tagapagpahiwatig. Hindi ito opisyal na marka. Ang oras, bituin at pahiwatig ay para sa buong laro.";
  const esc = (x: unknown) => String(x).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const cells = (values: unknown[]) => "<tr>" + values.map((v) => "<td>" + esc(v) + "</td>").join("") + "</tr>";
  const table = (headers: string[], data: unknown[][]) =>
    `<table><thead>${cells(headers)}</thead><tbody>${data.map(cells).join("")}</tbody></table>`;
  const studentHeader = person
    ? `<section><h3>${esc(person.p.name || person.p.nickname)}</h3>
    <p>Palayaw • ${esc(person.p.nickname)}<br>ID • ${esc(person.p.id)}<br>Baitang • ${esc(person.p.grade || "—")} &nbsp; Seksyon • ${esc(person.p.section || "—")}</p></section>`
    : "";
  function individual(r: (typeof rows)[number]) {
    if (type === 4)
      return table(
        ["Gawain sa Talasalitaan", "Kalagayan"],
        vocabularyStages.map((v, i) => [
          v.title,
          r.vocab.some((x) => x.stage === i + 1) ? "Natapos" : "Walang tala sa saklaw",
        ]),
      );
    if (type === 5)
      return r.errors.length
        ? table(
            ["Antas", "Pahiwatig", "Sagot", "Tamang salita"],
            r.errors.map((e) => [getLevel(e.id)?.title ?? e.id, e.clue || "—", e.answer, e.word || "—"]),
          )
        : "<p>Walang detalyadong maling sagot sa saklaw.</p>";
    const breakdown = table(
      ["Aralin o antas", "Mga laro", "Katumpakan", "Karaniwang puntos", "Oras bawat laro"],
      lessonRows.map((l) => [l.title, l.games, l.accuracy, l.games ? l.score : "—", l.games ? l.time : "—"]),
    );
    if (type === 3)
      return (
        breakdown +
        lessonRows
          .filter((l) => l.answers !== "—")
          .map(
            (l) =>
              `<h4>${esc(l.title)}</h4><p>Mali • ${esc(l.answers)}<br>Salita • ${esc(l.words)}<br>Pahiwatig • ${esc(l.clues)}</p>`,
          )
          .join("")
      );
    return `<h3>${esc(r.indicator)}</h3>${table(["Tama", "Mali", "Pahiwatig", "Oras", "Natapos na laro"], [[r.c, r.w, r.h, formatDuration(r.d), r.completed.length]])}
    <p>Hanap-Salita • ${r.hunt} puntos &nbsp; Krosword • ${r.cross} puntos<br>Talasalitaan • ${r.vocab.length} sa ${vocabularyStages.length} gawain<br>Huling paglalaro • ${esc(r.p.played?.slice(0, 10) || "—")}</p>
    <h3>Gabay sa pag-aaral</h3><p>${esc(r.advice)}</p><h3>Pagganap sa bawat aralin</h3>${breakdown}
    <h3>Pinakamataas na puntos bawat antas</h3>${table(
      ["Antas", "Puntos", "Bituin"],
      r.best.map((b) => [b.l.title, b.done ? b.score : "—", b.done ? b.stars : "—"]),
    )}`;
  }
  const html = `<html><head><meta charset="UTF-8"><style>@page{size:A4 ${student ? "portrait" : "landscape"};margin:14mm;@bottom-center{content:counter(page)}}h1,h2,h3,h4{break-after:avoid;margin:12px 0 5px}table{margin-bottom:12px}section{border-left:4px solid #0D5354;padding-left:12px}body{font:11pt/1.45 sans-serif;color:#103637;overflow-wrap:anywhere}p{white-space:pre-wrap}table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group;background:#eee;font-weight:bold}tr{break-inside:avoid}td{border:1px solid #456256;padding:5px}</style></head><body><h1>SALI PUZZLE</h1><h2>Ulat ng Pagganap ng Mag-aaral</h2><h3>${types[type]}</h3><p>${esc(meta)}</p>${studentHeader}<p>${esc(summary)}</p><p>${note}</p>${!student && type < 3 ? `<table><thead>${cells(["Bilang", "Pangalan", "Baitang at Seksyon", "Natapos na Antas", "Puntos", "Katumpakan", "Bituin", "Tagapagpahiwatig"])}</thead><tbody>${rows.map((r, i) => cells([i + 1, r.p.name || r.p.nickname, r.p.grade + " " + r.p.section, r.done, r.points, accuracy(r.c, r.w), r.stars, r.indicator])).join("")}</tbody></table>` : ""}${person ? individual(person) : count ? details.map((x) => "<p>" + esc(x) + "</p>").join("") : "Walang nakitang tala."}<br><br>____________________<br>Lagda ng Guro</body></html>`;
  return { overview, summary, details, html, note, count, rows, person, lessonRows, vocabulary, meta };
}
