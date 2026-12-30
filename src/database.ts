import * as SQLite from "expo-sqlite";
import { lessonCatalog, lessonPlainText, levelReading } from "./data/lessonDocument";
import { getLevel, levels } from "./data/levels";
import { vocabularyStages } from "./data/vocabularyActivities";
import { Progress } from "./types";
import { AnswerLog, Attempt, pointsPerAnswer, scoreRound, Round, type PuzzleMistakes } from "./engines/round";
import { defaultPreferences, Preferences } from "./preferences";

import { teacherActive, requireTeacher, requireOwner, resetStudent, issueStudent } from "./profilePins";
import { randomUUID } from "expo-crypto";
const database = SQLite.openDatabaseSync("sali-puzzle.db");

export function initializeDatabase() {
  database.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY NOT NULL, nickname TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL, last_active_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS classroom_devices (
      player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      public_key TEXT UNIQUE NOT NULL, revision TEXT, synced_at TEXT
    );
    CREATE TABLE IF NOT EXISTS progress (player_id TEXT NOT NULL, level_id TEXT NOT NULL, status TEXT NOT NULL, best_score INTEGER NOT NULL DEFAULT 0, stars INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player_id, level_id));
    CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY NOT NULL, player_id TEXT NOT NULL, level_id TEXT NOT NULL, total_score INTEGER NOT NULL, accuracy REAL NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS levels (
      id TEXT PRIMARY KEY, level_number INTEGER NOT NULL, title TEXT NOT NULL, difficulty TEXT NOT NULL,
      grid_size INTEGER NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY, level_id TEXT NOT NULL UNIQUE REFERENCES levels(id), title TEXT NOT NULL,
      objectives TEXT NOT NULL, content TEXT NOT NULL, summary TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS word_hunt_words (
      level_id TEXT NOT NULL REFERENCES levels(id), word TEXT NOT NULL, definition TEXT NOT NULL, PRIMARY KEY (level_id, word)
    );
    CREATE TABLE IF NOT EXISTS crossword_clues (
      level_id TEXT NOT NULL REFERENCES levels(id), clue_number INTEGER NOT NULL, direction TEXT NOT NULL,
      clue TEXT NOT NULL, answer TEXT NOT NULL, start_row INTEGER NOT NULL, start_column INTEGER NOT NULL, PRIMARY KEY (level_id, clue_number, direction)
    );
    CREATE TABLE IF NOT EXISTS player_progress (
      player_id TEXT NOT NULL REFERENCES players(id), level_id TEXT NOT NULL REFERENCES levels(id),
      status TEXT NOT NULL, unlocked_at TEXT, completed_at TEXT, best_score INTEGER NOT NULL DEFAULT 0,
      best_stars INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player_id, level_id)
    );
    CREATE TABLE IF NOT EXISTS player_preferences (player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE, settings TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS vocabulary_progress (
      player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      completed INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vocabulary_completions (
      player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      stage INTEGER NOT NULL,
      completed_at TEXT,
      PRIMARY KEY (player_id, stage)
    );
    CREATE TABLE IF NOT EXISTS game_attempts (
      id TEXT PRIMARY KEY, player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, level_id TEXT NOT NULL REFERENCES levels(id),
      status TEXT NOT NULL CHECK(status IN ('IN_PROGRESS','COMPLETED','ABANDONED')), started_at TEXT NOT NULL,
      updated_at TEXT NOT NULL, completed_at TEXT, round_json TEXT NOT NULL,
      word_hunt_score INTEGER NOT NULL, crossword_score INTEGER NOT NULL, total_score INTEGER NOT NULL,
      correct_answers INTEGER NOT NULL, wrong_attempts INTEGER NOT NULL, accuracy REAL, hints_used INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL, stars INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS game_attempts_player ON game_attempts (player_id, updated_at DESC);
    CREATE UNIQUE INDEX IF NOT EXISTS game_attempts_open ON game_attempts (player_id, level_id) WHERE status = 'IN_PROGRESS';
    CREATE TABLE IF NOT EXISTS answer_logs (
      id INTEGER PRIMARY KEY, attempt_id TEXT NOT NULL REFERENCES game_attempts(id) ON DELETE CASCADE,
      stage TEXT NOT NULL, submitted_answer TEXT NOT NULL, is_correct INTEGER NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS answer_logs_attempt ON answer_logs (attempt_id);
  `);
  const version = database.getFirstSync<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
  if (version > 5) throw new Error("Hindi tugma ang bersiyon ng mga tala.");
  if (version === 5) return;
  database.withTransactionSync(() => {
    if (version < 2) {
      const now = new Date().toISOString();
      for (const level of levels) {
        database.runSync(
          "INSERT INTO levels VALUES (?, ?, ?, ?, ?, ?)",
          level.id,
          level.number,
          level.title,
          level.difficulty,
          level.grid.length,
          now,
        );
        for (const word of level.vocabulary)
          database.runSync("INSERT INTO word_hunt_words VALUES (?, ?, ?)", level.id, word.word, word.definition);
        for (const clue of level.clues)
          database.runSync(
            "INSERT INTO crossword_clues VALUES (?, ?, ?, ?, ?, ?, ?)",
            level.id,
            clue.number,
            clue.direction,
            clue.clue,
            clue.answer,
            clue.row,
            clue.column,
          );
      }
    }
    if (version < 3) {
      for (const level of levels) {
        const { lessonId, sections } = levelReading[level.id];
        database.runSync(
          `INSERT INTO lessons (id, level_id, title, objectives, content, summary) VALUES (?, ?, ?, '[]', ?, '')
           ON CONFLICT(level_id) DO UPDATE SET title = excluded.title, objectives = excluded.objectives,
           content = excluded.content, summary = excluded.summary`,
          level.id,
          level.id,
          lessonCatalog[lessonId].title,
          lessonPlainText(sections),
        );
      }
    }
    for (const stage of vocabularyStages.keys()) {
      database.runSync(
        `
        INSERT OR IGNORE INTO vocabulary_completions (player_id, stage)
        SELECT player_id, ? FROM vocabulary_progress WHERE completed >= ?
      `,
        stage + 1,
        stage + 1,
      );
    }
    database.execSync(`
      CREATE TABLE IF NOT EXISTS pending_pin(player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE);
      CREATE TABLE IF NOT EXISTS profiles(player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE, name TEXT, grade TEXT, section TEXT, archived INTEGER DEFAULT 0);
      CREATE VIEW IF NOT EXISTS active_players AS SELECT id FROM players WHERE id NOT IN (SELECT player_id FROM profiles WHERE archived=1);
      CREATE TABLE IF NOT EXISTS activity(id TEXT PRIMARY KEY, action TEXT, student TEXT, stamp TEXT, status TEXT);
      CREATE TABLE IF NOT EXISTS practice(id TEXT PRIMARY KEY, player_id TEXT REFERENCES players(id) ON DELETE CASCADE, kind TEXT, stamp TEXT, data TEXT, finished INTEGER);
      CREATE INDEX IF NOT EXISTS practice_owner ON practice(player_id,kind,finished);
      CREATE TABLE IF NOT EXISTS options(id TEXT PRIMARY KEY, data TEXT);
      CREATE TABLE IF NOT EXISTS imports(id TEXT PRIMARY KEY, stamp TEXT);
      CREATE TABLE IF NOT EXISTS answer_refs(log_id INTEGER PRIMARY KEY REFERENCES answer_logs(id) ON DELETE CASCADE, reference TEXT);
      PRAGMA user_version = 5;`);
  });
}

export function loadPlayers() {
  return database.getAllSync<{ id: string; nickname: string }>(
    "SELECT id, nickname FROM players WHERE id IN (SELECT id FROM active_players) ORDER BY last_active_at DESC",
  );
}

export function savePlayer(id: string, nickname: string) {
  const now = new Date().toISOString();
  database.runSync(
    "INSERT INTO players (id, nickname, created_at, last_active_at) VALUES (?, ?, ?, ?)",
    id,
    nickname,
    now,
    now,
  );
  audit("Paglikha", id);
}

export function touchPlayer(id: string) {
  requireOwner(id);
  database.runSync("UPDATE players SET last_active_at = ? WHERE id = ?", new Date().toISOString(), id);
}

export function loadProgress(playerId: string): Progress {
  requireOwner(playerId);
  const rows = database.getAllSync<{
    level_id: string;
    status: Progress[string]["status"];
    best_score: number;
    stars: number;
  }>(
    `SELECT level_id, status, best_score, best_stars AS stars FROM player_progress WHERE player_id = ?
     UNION ALL
     SELECT level_id, status, best_score, stars FROM progress AS legacy
     WHERE player_id = ? AND NOT EXISTS (
       SELECT 1 FROM player_progress WHERE player_id = legacy.player_id AND level_id = legacy.level_id
     )`,
    playerId,
    playerId,
  );
  return Object.fromEntries(
    rows.map((row) => [row.level_id, { status: row.status, bestScore: row.best_score, stars: row.stars }]),
  );
}

function saveProgress(playerId: string, levelId: string, score: number, stars: number, timestamp: string) {
  database.runSync(
    `INSERT INTO player_progress VALUES (?, ?, 'COMPLETED', ?, ?, ?, ?)
     ON CONFLICT(player_id, level_id) DO UPDATE SET status = 'COMPLETED',
     completed_at = COALESCE(player_progress.completed_at, excluded.completed_at),
     best_score = MAX(best_score, excluded.best_score), best_stars = MAX(best_stars, excluded.best_stars)`,
    playerId,
    levelId,
    timestamp,
    timestamp,
    score,
    stars,
  );
  const number = getLevel(levelId)?.number;
  const next = levels.find((level) => level.number === (number ?? 0) + 1);
  if (next)
    database.runSync(
      "INSERT OR IGNORE INTO player_progress (player_id, level_id, status, unlocked_at) VALUES (?, ?, 'UNLOCKED', ?)",
      playerId,
      next.id,
      timestamp,
    );
}

export function clearProgress(playerId: string, pin: string, remove = false) {
  requireTeacher(pin);
  database.withTransactionSync(() => {
    database.runSync("DELETE FROM classroom_devices WHERE player_id=?", playerId);
    audit(remove ? "Pagbura ng account" : "Pagbura ng pag-unlad", playerId);
    database.runSync("DELETE FROM practice WHERE player_id=?", playerId);
    database.runSync("DELETE FROM progress WHERE player_id = ?", playerId);
    database.runSync("DELETE FROM player_progress WHERE player_id = ?", playerId);
    database.runSync("DELETE FROM game_attempts WHERE player_id = ?", playerId);
    database.runSync("DELETE FROM attempts WHERE player_id = ?", playerId);
    database.runSync("DELETE FROM vocabulary_progress WHERE player_id = ?", playerId);
    database.runSync("DELETE FROM vocabulary_completions WHERE player_id = ?", playerId);
    if (remove) database.runSync("DELETE FROM players WHERE id=?", playerId);
  });
}

export function loadVocabularyCompletions(playerId: string) {
  requireOwner(playerId);
  return database.getAllSync<{ stage: number; completedAt: string | null }>(
    "SELECT stage, completed_at AS completedAt FROM vocabulary_completions WHERE player_id = ? ORDER BY stage",
    playerId,
  );
}

export function saveVocabularyCompletion(playerId: string, stage: number) {
  requireOwner(playerId);
  database.runSync(
    "INSERT OR IGNORE INTO vocabulary_completions VALUES (?, ?, ?)",
    playerId,
    stage,
    new Date().toISOString(),
  );
}

export function loadClassVocabulary() {
  requireTeacher();
  return database.getAllSync<{ stage: number; count: number }>(
    "SELECT stage, COUNT(*) AS count FROM vocabulary_completions WHERE player_id IN (SELECT id FROM active_players) GROUP BY stage ORDER BY stage",
  );
}

export function loadPreferences(playerId: string): Preferences {
  requireOwner(playerId);
  const row = database.getFirstSync<{ settings: string }>(
    "SELECT settings FROM player_preferences WHERE player_id = ?",
    playerId,
  );
  return row ? { ...defaultPreferences, ...JSON.parse(row.settings) } : defaultPreferences;
}

export function savePreferences(playerId: string, preferences: Preferences) {
  requireOwner(playerId);
  database.runSync(
    "INSERT INTO player_preferences VALUES (?, ?) ON CONFLICT(player_id) DO UPDATE SET settings = excluded.settings",
    playerId,
    JSON.stringify(preferences),
  );
}

export function loadOpenRounds(playerId: string): Round[] {
  requireOwner(playerId);
  return database
    .getAllSync<{ level_id: string; round_json: string }>(
      "SELECT level_id, round_json FROM game_attempts WHERE player_id = ? AND status = 'IN_PROGRESS' ORDER BY updated_at DESC, rowid DESC",
      playerId,
    )
    .filter((row) => getLevel(row.level_id))
    .map((row) => JSON.parse(row.round_json));
}

export function saveRound(round: Round, log?: AnswerLog) {
  requireOwner(round.playerId);
  if (!round.practice && database.getFirstSync("SELECT id FROM practice WHERE id=?", round.id))
    throw new Error("Hindi opisyal na laro.");
  const now = new Date().toISOString();
  if (round.practice) {
    if (log) round.answers = [...(round.answers ?? []), { ...log, time: now }];
    savePractice(round.playerId, round.id, round.practice + round.levelId, round, !!round.result);
    return;
  }
  // A completed game must finalize the matching persisted, unfinished board.
  // The store records each selection before it calls finishRound.
  if (round.result && !teacherActive()) {
    const saved = loadOpenRounds(round.playerId).find((r) => r.id === round.id);
    const level = getLevel(round.levelId);
    const attempts = Object.keys(round.found).length + round.solved.length;
    const expected = scoreRound(round, round.result.completedAt);
    if (
      !level ||
      !saved ||
      saved.levelId !== round.levelId ||
      saved.wrong !== round.wrong ||
      saved.hints !== round.hints ||
      JSON.stringify(saved.found) !== JSON.stringify(round.found) ||
      JSON.stringify(saved.solved) !== JSON.stringify(round.solved) ||
      attempts !== level.huntWords.length + level.clues.length ||
      round.result.score !== expected.score ||
      round.result.accuracy !== expected.accuracy ||
      round.result.stars !== expected.stars
    )
      throw new Error("Hindi tugma ang tala ng larong ito.");
  }
  const hunt = Object.keys(round.found).length;
  const crossword = round.solved.length;
  const correct = hunt + crossword;
  const accuracy = correct + round.wrong ? (100 * correct) / (correct + round.wrong) : null;
  database.withTransactionSync(() => {
    database.runSync("UPDATE players SET last_active_at=? WHERE id=?", now, round.playerId);
    const status = round.result ? "COMPLETED" : "IN_PROGRESS";
    const written = database.runSync(
      `INSERT INTO game_attempts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at,
       completed_at = excluded.completed_at, round_json = excluded.round_json, word_hunt_score = excluded.word_hunt_score,
       crossword_score = excluded.crossword_score, total_score = excluded.total_score, correct_answers = excluded.correct_answers,
       wrong_attempts = excluded.wrong_attempts, accuracy = excluded.accuracy, hints_used = excluded.hints_used,
       duration_seconds = excluded.duration_seconds, stars = excluded.stars WHERE game_attempts.status = 'IN_PROGRESS' AND game_attempts.player_id=excluded.player_id AND game_attempts.level_id=excluded.level_id`,
      round.id,
      round.playerId,
      round.levelId,
      status,
      round.startedAt,
      now,
      round.result?.completedAt ?? null,
      JSON.stringify(round),
      hunt * pointsPerAnswer,
      crossword * pointsPerAnswer,
      correct * pointsPerAnswer,
      correct,
      round.wrong,
      accuracy,
      round.hints,
      Math.floor(round.elapsedMs / 1000),
      round.result?.stars ?? 0,
    );
    if (!written.changes) return;
    if (log)
      database.runSync(
        "INSERT INTO answer_logs (attempt_id, stage, submitted_answer, is_correct, created_at) VALUES (?, ?, ?, ?, ?)",
        round.id,
        log.stage,
        log.answer,
        Number(log.correct),
        now,
      );
    if (log?.reference) database.runSync("INSERT INTO answer_refs VALUES(last_insert_rowid(),?)", log.reference);
    if (round.result) {
      saveProgress(round.playerId, round.levelId, round.result.score, round.result.stars, round.result.completedAt);
    } else {
      database.runSync(
        `INSERT INTO player_progress (player_id, level_id, status, unlocked_at) VALUES (?, ?, 'IN_PROGRESS', ?)
         ON CONFLICT(player_id, level_id) DO UPDATE SET status = 'IN_PROGRESS' WHERE player_progress.status <> 'COMPLETED'`,
        round.playerId,
        round.levelId,
        round.startedAt,
      );
    }
  });
}

export function abandonRound(round: Round) {
  requireOwner(round.playerId);
  if (round.practice) {
    savePractice(round.playerId, round.id, round.practice + round.levelId, round, true);
    return;
  }
  database.withTransactionSync(() => {
    database.runSync(
      "UPDATE game_attempts SET status = 'ABANDONED', updated_at = ? WHERE id = ? AND player_id = ? AND status = 'IN_PROGRESS'",
      new Date().toISOString(),
      round.id,
      round.playerId,
    );
    database.runSync(
      "UPDATE player_progress SET status = 'UNLOCKED' WHERE player_id = ? AND level_id = ? AND status = 'IN_PROGRESS'",
      round.playerId,
      round.levelId,
    );
  });
}

export function loadAttempts(playerId: string): Attempt[] {
  requireOwner(playerId);
  return database.getAllSync<Attempt>(
    `SELECT id, level_id AS levelId, status, started_at AS startedAt, completed_at AS completedAt,
     word_hunt_score AS wordHuntScore, crossword_score AS crosswordScore, total_score AS score, correct_answers AS correct,
     wrong_attempts AS wrong, accuracy, hints_used AS hints, duration_seconds AS duration, stars
     FROM game_attempts WHERE player_id = ? ORDER BY updated_at DESC, rowid DESC`,
    playerId,
  );
}

export function loadPuzzleMistakes(playerId: string, attemptId: string): PuzzleMistakes {
  requireOwner(playerId);
  return (
    database.getFirstSync<PuzzleMistakes>(
      `
    SELECT COUNT(CASE WHEN logs.stage = 'word-hunt' THEN 1 END) AS wordHunt,
           COUNT(CASE WHEN logs.stage = 'crossword' THEN 1 END) AS crossword
    FROM answer_logs AS logs JOIN game_attempts AS attempt ON attempt.id = logs.attempt_id
    WHERE attempt.player_id = ? AND attempt.id = ? AND logs.is_correct = 0
  `,
      playerId,
      attemptId,
    ) ?? { wordHunt: 0, crossword: 0 }
  );
}

export type ClassActivity = {
  studentsWithCompletedGames: number;
  completedGames: number;
  completedLevels: number;
  vocabularyStagesCompleted: number;
  correct: number;
  wrong: number;
  hints: number;
  wordHuntMistakes: number;
  crosswordMistakes: number;
};

export function loadClassActivity() {
  requireTeacher();
  const levelIds = levels.map(({ id }) => id);
  return database.getFirstSync<ClassActivity>(
    `
    WITH completed_games AS (
      SELECT id, player_id, correct_answers, wrong_attempts, hints_used
      FROM game_attempts WHERE player_id IN (SELECT id FROM active_players) AND status = 'COMPLETED'
    ), mistakes AS (
      SELECT COUNT(CASE WHEN logs.stage = 'word-hunt' THEN 1 END) AS wordHuntMistakes,
             COUNT(CASE WHEN logs.stage = 'crossword' THEN 1 END) AS crosswordMistakes
      FROM answer_logs AS logs JOIN completed_games AS game ON game.id = logs.attempt_id
      WHERE logs.is_correct = 0
    )
    SELECT COUNT(DISTINCT player_id) AS studentsWithCompletedGames, COUNT(*) AS completedGames,
           (SELECT COUNT(*) FROM player_progress
             WHERE player_id IN (SELECT id FROM active_players) AND status = 'COMPLETED' AND level_id IN (${levelIds.map(() => "?").join(", ")})) AS completedLevels,
           (SELECT COUNT(*) FROM vocabulary_completions WHERE player_id IN (SELECT id FROM active_players)) AS vocabularyStagesCompleted,
           COALESCE(SUM(correct_answers), 0) AS correct, COALESCE(SUM(wrong_attempts), 0) AS wrong,
           COALESCE(SUM(hints_used), 0) AS hints,
           (SELECT wordHuntMistakes FROM mistakes) AS wordHuntMistakes,
           (SELECT crosswordMistakes FROM mistakes) AS crosswordMistakes
    FROM completed_games
  `,
    ...levelIds,
  );
}

export function loadEarnedPoints(playerId: string) {
  requireOwner(playerId);
  return (
    database.getFirstSync<{ points: number }>(
      `
    SELECT
      (SELECT COALESCE(SUM(total_score), 0) FROM game_attempts WHERE player_id = ? AND status = 'COMPLETED') +
      (SELECT COALESCE(SUM(best_score), 0) FROM progress WHERE player_id = ? AND status = 'COMPLETED')
      AS points
  `,
      playerId,
      playerId,
    )?.points ?? 0
  );
}

export function adminDb() {
  requireTeacher();
  return database;
}
function audit(action: string, student = "", status = "Tagumpay") {
  database.runSync(
    "INSERT INTO activity VALUES(?,?,?,?,?)",
    randomUUID(),
    action,
    student,
    new Date().toISOString(),
    status,
  );
}
export function recordAction(action: string, student = "", status = "Tagumpay") {
  requireTeacher();
  audit(action, student, status);
}
export type Profile = {
  id: string;
  nickname: string;
  name: string;
  grade: string;
  section: string;
  archived: number;
  created_at: string;
  last_active_at: string;
  played: string;
};
export function profiles() {
  return adminDb().getAllSync<Profile>(
    `SELECT players.*, coalesce((SELECT max(stamp) FROM (
        SELECT updated_at stamp FROM game_attempts WHERE player_id=players.id
        UNION ALL SELECT completed_at FROM vocabulary_completions WHERE player_id=players.id
        UNION ALL SELECT created_at FROM attempts WHERE player_id=players.id
      )), '') played, coalesce(name,'') name, coalesce(grade,'') grade, coalesce(section,'') section, coalesce(archived,0) archived FROM players LEFT JOIN profiles ON id=player_id`,
  );
}
export function duplicate(nickname: string, id = "") {
  return database
    .getAllSync<{ id: string; nickname: string }>("SELECT id,nickname FROM players")
    .some((p) => p.id !== id && p.nickname.toLowerCase() === nickname.trim().toLowerCase());
}
export function saveProfile(id: string, fields: string[], pin: string) {
  requireTeacher();
  const [name, nickname, grade, section] = fields.map((x) => x.trim());
  if (!name || !nickname || !grade || !section) throw new Error("Kumpletuhin ang lahat ng patlang.");
  if (duplicate(nickname, id)) throw new Error("May gumagamit na ng palayaw na ito.");
  database.withTransactionSync(() => {
    if (!id) {
      id = issueStudent(pin);
      savePlayer(id, nickname);
    } else {
      database.runSync("UPDATE players SET nickname=? WHERE id=?", nickname, id);
      audit("Pag-edit", id);
    }
    database.runSync(
      "INSERT INTO profiles(player_id,name,grade,section) VALUES(?,?,?,?) ON CONFLICT(player_id) DO UPDATE SET name=excluded.name,grade=excluded.grade,section=excluded.section",
      id,
      name,
      grade,
      section,
    );
  });
}
export function setArchived(id: string, value: boolean, pin: string) {
  requireTeacher(pin);
  database.withTransactionSync(() => {
    database.runSync(
      "INSERT INTO profiles(player_id,archived) VALUES(?,?) ON CONFLICT(player_id) DO UPDATE SET archived=excluded.archived",
      id,
      Number(value),
    );
    audit(value ? "Pag-archive" : "Pagbalik", id);
  });
}
export function resetPin(id: string, next: string, pin: string) {
  if (!profiles().some((p) => p.id === id)) throw new Error("Walang tala.");
  resetStudent(id, next, pin);
  database.runSync("DELETE FROM pending_pin WHERE player_id=?", id);
  audit("Pag-reset ng PIN", id);
}
export function savePractice(id: string, attempt: string, kind: string, data: unknown, finished: boolean) {
  requireOwner(id);
  database.runSync(
    "INSERT INTO practice VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,data=excluded.data,finished=excluded.finished WHERE practice.player_id=excluded.player_id AND practice.finished=0",
    attempt,
    id,
    kind,
    new Date().toISOString(),
    JSON.stringify(data),
    Number(finished),
  );
}
export function resume<T = Round>(id: string, kind: string): T | undefined {
  requireOwner(id);
  const row = database.getFirstSync<{ data: string }>(
    "SELECT data FROM practice WHERE player_id=? AND kind=? AND finished=0 ORDER BY stamp DESC",
    id,
    kind,
  );
  return row && JSON.parse(row.data);
}
export function answers(id: string, attempt: string) {
  requireOwner(id);
  return database.getAllSync<AnswerLog>(
    `SELECT stage,submitted_answer answer,is_correct correct,reference,created_at time FROM answer_logs l JOIN game_attempts g ON g.id=l.attempt_id LEFT JOIN answer_refs r ON r.log_id=l.id WHERE g.player_id=? AND g.id=? AND g.status='COMPLETED' ORDER BY l.id`,
    id,
    attempt,
  );
}

export const needsSetup = (id: string) => !!database.getFirstSync("SELECT 1 FROM pending_pin WHERE player_id=?", id);
export const tables = [
  "players",
  "profiles",
  "progress",
  "attempts",
  "player_progress",
  "vocabulary_progress",
  "vocabulary_completions",
  "game_attempts",
  "player_preferences",
  "practice",
  "activity",
  "options",
  "imports",
] as const;
export type Row = Record<string, string | number | null>;
export function snapshot(owner?: string) {
  if (owner !== undefined) requireOwner(owner);
  else requireTeacher();
  const data: Record<string, Row[]> = {};
  for (const table of tables) {
    if (owner && ["player_preferences", "practice", "activity", "options", "imports"].includes(table)) continue;
    const where = owner
      ? ` WHERE ${table === "players" ? "id" : "player_id"}=?${["game_attempts", "player_progress", "progress"].includes(table) ? " AND status='COMPLETED'" : ""}`
      : "";
    data[table] = database.getAllSync<Row>(`SELECT * FROM ${table}${where}`, ...(owner ? [owner] : []));
  }
  data.logs = database.getAllSync<Row>(
    `SELECT l.attempt_id,l.stage,l.submitted_answer,l.is_correct,l.created_at,r.reference FROM answer_logs l JOIN game_attempts a ON a.id=l.attempt_id LEFT JOIN answer_refs r ON r.log_id=l.id ${owner ? "WHERE a.player_id=? AND a.status='COMPLETED'" : ""} ORDER BY l.id`,
    ...(owner ? [owner] : []),
  );
  return { version: 1, stamp: new Date().toISOString(), kind: owner ? "records" : "backup", data };
}
