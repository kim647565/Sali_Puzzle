import { xchacha20poly1305 } from "@noble/ciphers/chacha";
import { scryptAsync } from "@noble/hashes/scrypt";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { getRandomBytes } from "expo-crypto";
import { adminDb, profiles, recordAction, type Row, snapshot, tables } from "./database";
import { getLevel, legacyLevelTitles } from "./data/levels";
import { vocabularyStages } from "./data/vocabularyActivities";
import { requireTeacher } from "./profilePins";
import { clueId } from "./engines/crossword";
import { pointsPerAnswer } from "./engines/round";

type Bundle = ReturnType<typeof snapshot>;
const hash = (s: string) => bytesToHex(sha256(utf8ToBytes(s)));
const derive = (password: string, salt: Uint8Array) => scryptAsync(password, salt, { N: 16384, r: 8, p: 1, dkLen: 32 });
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Hindi wastong file o may salungat na tala.");
}
export async function encode(password: string, owner?: string) {
  const body = JSON.stringify(snapshot(owner));
  if (owner) return JSON.stringify({ body, checksum: hash(body) });
  if (password.trim().length < 12) throw new Error("Gumamit ng hiwalay na pariralang may 12 o higit pang karakter.");
  const salt = getRandomBytes(16),
    nonce = getRandomBytes(24);
  const key = await derive(password, salt);
  try {
    return JSON.stringify({
      format: "SALI-1",
      salt: bytesToHex(salt),
      nonce: bytesToHex(nonce),
      box: bytesToHex(xchacha20poly1305(key, nonce).encrypt(utf8ToBytes(body))),
    });
  } finally {
    key.fill(0);
  }
}
export async function decode(raw: string, password: string, backup: boolean) {
  requireTeacher();
  try {
    const file = JSON.parse(raw);
    let body: string;
    if (backup) {
      check(file.format === "SALI-1" && file.salt.length === 32 && file.nonce.length === 48);
      const key = await derive(password, hexToBytes(file.salt));
      try {
        body = new TextDecoder().decode(xchacha20poly1305(key, hexToBytes(file.nonce)).decrypt(hexToBytes(file.box)));
      } finally {
        key.fill(0);
      }
    } else {
      body = file.body;
      check(hash(body) === file.checksum);
    }
    const bundle: Bundle = JSON.parse(body);
    check(bundle.kind === (backup ? "backup" : "records"));
    validate(bundle);
    return bundle;
  } catch {
    throw new Error("Hindi wastong file o parirala para sa backup.");
  }
}
const idOK = (x: unknown) => typeof x === "string" && /^[a-zA-Z0-9_.-]{1,120}$/.test(x);
const dateOK = (x: unknown) => typeof x === "string" && Number.isFinite(Date.parse(x));
const int = (x: unknown, max = 1e9) => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max;
function validate({ version, stamp, data: d, kind }: Bundle) {
  const db = adminDb(),
    full = kind === "backup";
  check(version === 1 && dateOK(stamp) && (full || (kind === "records" && d.players.length === 1)));
  const ids = new Set(d.players.map((p) => p.id));
  check(new Set(d.players.map((p) => String(p.nickname).trim().toLowerCase())).size === ids.size);
  check(ids.size === d.players.length);
  const gameById = new Map(d.game_attempts.map((a) => [a.id, a]));
  const games = new Set(d.game_attempts.map((a) => a.id));
  check(games.size === d.game_attempts.length);
  for (const table of tables) {
    if (!full && ["player_preferences", "practice", "activity", "options", "imports"].includes(table)) {
      check(!d[table]);
      continue;
    }
    const cols = db.getAllSync<{ name: string; type: string; notnull: number }>(`PRAGMA table_info(${table})`);
    check(Array.isArray(d[table]));
    for (const r of d[table]) {
      for (const c of cols) {
        const v = r[c.name];
        check(
          v === null
            ? !c.notnull
            : c.type === "TEXT"
              ? typeof v === "string"
              : c.type === "REAL"
                ? typeof v === "number"
                : int(v),
        );
        if (c.name.endsWith("_at") && v !== null) check(dateOK(v));
      }
      if ("player_id" in r) check(ids.has(r.player_id));
      if ("id" in r) check(idOK(r.id));
      if (table === "options")
        check(
          r.id === "report" &&
            Array.isArray(JSON.parse(String(r.data))) &&
            JSON.parse(String(r.data)).length === 5 &&
            JSON.parse(String(r.data)).every((v: unknown) => typeof v === "string"),
        );
      if (table === "players") check(String(r.nickname).trim());
      if (table === "profiles") check(int(r.archived, 1));
      if (table === "vocabulary_completions") check(int(r.stage, vocabularyStages.length) && r.stage);
      if (table === "practice" || table === "options" || table === "player_preferences") {
        const parsed = JSON.parse(String(r.data ?? r.settings));
        check(parsed && typeof parsed === "object");
        if (table === "practice" && !r.finished && !String(r.kind).startsWith("vocab"))
          check(parsed.practice && parsed.id === r.id && parsed.playerId === r.player_id && getLevel(parsed.levelId));
      }
      if ("level_id" in r) {
        const level = getLevel(String(r.level_id));
        check(level || Object.hasOwn(legacyLevelTitles, String(r.level_id)));
        if ("status" in r)
          check(
            (full ? ["LOCKED", "UNLOCKED", "IN_PROGRESS", "ABANDONED", "COMPLETED"] : ["COMPLETED"]).includes(
              String(r.status),
            ),
          );
        const max = level ? (level.clues.length + level.huntWords.length) * pointsPerAnswer : 100000;
        check(int(r.total_score ?? r.best_score, max));
        if ("stars" in r || "best_stars" in r) check(int(r.stars ?? r.best_stars, 3));
        if (r.accuracy != null) check(Number(r.accuracy) >= 0 && Number(r.accuracy) <= 100);
        if (table === "game_attempts") {
          const round = JSON.parse(String(r.round_json));
          check(
            !round.practice &&
              round.id === r.id &&
              round.playerId === r.player_id &&
              round.levelId === r.level_id &&
              Array.isArray(round.solved) &&
              round.found &&
              round.letters,
          );
          check(
            r.total_score === Number(r.correct_answers) * pointsPerAnswer &&
              r.total_score === Number(r.word_hunt_score) + Number(r.crossword_score),
          );
          if (r.status === "COMPLETED") {
            const accuracy = (100 * Number(r.correct_answers)) / (Number(r.correct_answers) + Number(r.wrong_attempts));
            check(dateOK(r.completed_at));
            if (!full) check(accuracy === r.accuracy && r.stars === (accuracy >= 90 ? 3 : accuracy >= 75 ? 2 : 1));
            if (!full && level)
              check(r.total_score === max && r.word_hunt_score === level.huntWords.length * pointsPerAnswer);
          }
        }
      }
    }
  }
  for (const p of d.player_progress) {
    if (!full && getLevel(String(p.level_id))) {
      const matches = d.game_attempts.filter((a) => a.level_id === p.level_id);
      check(
        matches.length > 0 &&
          p.best_score === Math.max(...matches.map((a) => Number(a.total_score))) &&
          p.best_stars === Math.max(...matches.map((a) => Number(a.stars))),
      );
    }
  }
  for (const l of d.logs) {
    const level = getLevel(String(gameById.get(l.attempt_id)?.level_id));
    if (level && l.reference) {
      if (l.stage === "crossword") check(level.clues.some((c) => clueId(c) === l.reference));
      else
        check(
          String(l.reference)
            .split("|")
            .every((w) => level.huntWords.includes(w)),
        );
    }
    check(
      games.has(l.attempt_id) &&
        ["crossword", "word-hunt"].includes(String(l.stage)) &&
        typeof l.submitted_answer === "string" &&
        int(l.is_correct, 1) &&
        dateOK(l.created_at) &&
        (l.reference === null || typeof l.reference === "string"),
    );
  }
}
export function restore(bundle: Bundle, pin: string, replace: boolean) {
  requireTeacher(pin);
  return mergeBundle(bundle, replace);
}

// The network path accepts only approved, single-owner official records.
// Keep the teacher's profile and credentials authoritative.
export function syncRecords(bundle: Bundle, id: string, device: string, revision: string) {
  const db = adminDb();
  const owner = profiles().find((p) => p.id === id && !p.archived);
  check(owner && db.getFirstSync("SELECT 1 FROM classroom_devices WHERE player_id=? AND public_key=?", id, device));
  check(bundle.kind === "records" && bundle.data.players.length === 1 && bundle.data.players[0].id === id);
  const d = bundle.data;
  d.players[0].nickname = owner.nickname;
  d.profiles = [];
  for (const table of tables) {
    if (table !== "players") for (const row of d[table] ?? []) check(row.player_id === id);
  }
  // Legacy points must never duplicate a modern level or an attempt.
  for (const p of d.progress)
    check(Object.hasOwn(legacyLevelTitles, String(p.level_id)) && !getLevel(String(p.level_id)));
  for (const a of d.game_attempts) {
    const level = getLevel(String(a.level_id));
    if (!level) continue;
    const round = JSON.parse(String(a.round_json));
    check(round.wrong === a.wrong_attempts && round.hints === a.hints_used && round.result?.score === a.total_score);
    check(level.clues.every((c) => round.solved.includes(clueId(c))) && level.huntWords.every((w) => round.found[w]));
  }
  mergeBundle(bundle, false, { id, device, revision });
}
function mergeBundle(bundle: Bundle, replace: boolean, sync?: { id: string; device: string; revision: string }) {
  validate(bundle);
  const db = adminDb(),
    d = bundle.data,
    full = bundle.kind === "backup";
  check(full || !replace);
  const fingerprint = hash(JSON.stringify(d));
  const existing = profiles();
  let added = 0,
    skipped = 0,
    created = 0;
  db.withTransactionSync(() => {
    if (!sync && !replace && db.getFirstSync("SELECT id FROM imports WHERE id=?", fingerprint))
      throw new Error("Na-import na ang tala na ito.");
    if (replace) for (const table of [...tables].reverse()) db.runSync(`DELETE FROM ${table}`);
    // Older games may refer to a retired board missing on a fresh installation.
    for (const row of [...d.game_attempts, ...d.player_progress]) {
      const id = String(row.level_id);
      if (!getLevel(id) && Object.hasOwn(legacyLevelTitles, id))
        db.runSync("INSERT OR IGNORE INTO levels VALUES(?,0,?,'Legacy',0,?)", id, legacyLevelTitles[id], bundle.stamp);
    }
    const fresh = new Set<string>();
    const games = new Set<string>();
    for (const table of tables) {
      const keys = db.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`).map((c) => c.name);
      for (const row of d[table] ?? []) {
        if (table === "players") {
          const id = String(row.id),
            match = existing.find((p) => p.id === id);
          const info = d.profiles.find((r) => r.player_id === id);
          if (
            !replace &&
            existing.some((p) => p.id !== id && p.nickname.toLowerCase() === String(row.nickname).toLowerCase())
          )
            throw new Error("May ibang ID ang kaparehong palayaw.");
          if (match && !replace) {
            if (
              match.nickname !== row.nickname ||
              ["name", "grade", "section"].some(
                (k) => info?.[k] && match[k as "name"] && info[k] !== match[k as "name"],
              )
            )
              throw new Error("Hindi tugma ang pagkakakilanlan ng mag-aaral.");
            continue;
          }
          fresh.add(id);
          created++;
        }
        if (table === "profiles" && !full) row.archived = 0;
        if (table === "game_attempts" || table === "attempts" || table === "practice") {
          const old = db.getFirstSync<Row>(`SELECT * FROM ${table} WHERE id=?`, row.id);
          if (old) {
            check(old.player_id === row.player_id && old.level_id === row.level_id);
            if (table === "game_attempts" && old.status === "IN_PROGRESS" && row.status === "COMPLETED") {
              throw new Error("May kasalukuyang laro na may parehong ID. Tapusin muna ito.");
            } else {
              if (old.status === "COMPLETED" && row.status === "COMPLETED")
                check(
                  old.total_score === row.total_score &&
                    old.wrong_attempts === row.wrong_attempts &&
                    old.completed_at === row.completed_at,
                );
              skipped++;
              continue;
            }
          }
          if (table === "game_attempts") {
            games.add(String(row.id));
            added++;
          }
        }
        let suffix = "";
        if (!replace && (table === "player_progress" || table === "progress")) {
          const stars = table === "progress" ? "stars" : "best_stars";
          suffix = ` ON CONFLICT(player_id,level_id) DO UPDATE SET best_score=max(best_score,excluded.best_score),${stars}=max(${stars},excluded.${stars}),status='COMPLETED'${table === "progress" ? "" : ",completed_at=coalesce(completed_at,excluded.completed_at)"} WHERE excluded.status='COMPLETED'`;
        }
        const result = db.runSync(
          `INSERT ${replace || table === "players" || table === "game_attempts" ? "" : "OR IGNORE"} INTO ${table} VALUES(${keys.map(() => "?").join(",")})${suffix}`,
          ...keys.map((k) => row[k]),
        );
        if (table === "vocabulary_completions") added += result.changes;
      }
    }
    for (const id of fresh) db.runSync("INSERT INTO pending_pin VALUES(?)", id);
    for (const l of d.logs)
      if (games.has(String(l.attempt_id))) {
        db.runSync(
          "INSERT INTO answer_logs(attempt_id,stage,submitted_answer,is_correct,created_at) VALUES(?,?,?,?,?)",
          l.attempt_id,
          l.stage,
          l.submitted_answer,
          l.is_correct,
          l.created_at,
        );
        if (l.reference) db.runSync("INSERT INTO answer_refs VALUES(last_insert_rowid(),?)", l.reference);
      }
    if (sync) {
      db.runSync(
        "UPDATE classroom_devices SET revision=?, synced_at=? WHERE player_id=? AND public_key=?",
        sync.revision,
        new Date().toISOString(),
        sync.id,
        sync.device,
      );
      if (added) recordAction("Na-sync na mga resulta", sync.id);
      return;
    }
    if (!full && !added && !created && skipped) throw new Error("Na-import na ang tala na ito.");
    db.runSync("INSERT OR IGNORE INTO imports VALUES(?,?)", fingerprint, new Date().toISOString());
    recordAction(full ? "Pagbalik ng backup" : "Pag-import na sinuri ng guro", full ? "" : String(d.players[0].id));
  });
  return `${created} bagong profile • ${added} bagong laro o gawain • ${skipped} nilaktawan. Magtakda ng PIN para sa mga naibalik na profile.`;
}
