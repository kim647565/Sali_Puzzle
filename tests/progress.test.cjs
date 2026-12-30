jest.mock("expo-crypto",()=>({randomUUID:require("node:crypto").randomUUID,getRandomBytes:n=>new Uint8Array(require("node:crypto").randomBytes(n))}));
jest.mock("expo-local-authentication",()=>({isEnrolledAsync:async()=>true,authenticateAsync:async()=>({success:true})}));
let mockCompletionFailure = false;
let mockDb;

jest.mock("expo-secure-store", () => {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, pin) => entries.set(key, pin),
  };
});

jest.mock("expo-sqlite", () => ({
  openDatabaseSync: () => {
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(":memory:");
    mockDb = db;
    db.exec(`
      CREATE TABLE players (id TEXT PRIMARY KEY NOT NULL, nickname TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL, last_active_at TEXT NOT NULL);
      CREATE TABLE progress (player_id TEXT NOT NULL, level_id TEXT NOT NULL, status TEXT NOT NULL, best_score INTEGER NOT NULL, stars INTEGER NOT NULL, PRIMARY KEY (player_id, level_id));
      CREATE TABLE levels (id TEXT PRIMARY KEY, level_number INTEGER NOT NULL, title TEXT NOT NULL, difficulty TEXT NOT NULL, grid_size INTEGER NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE player_progress (
        player_id TEXT NOT NULL REFERENCES players(id), level_id TEXT NOT NULL REFERENCES levels(id),
        status TEXT NOT NULL, unlocked_at TEXT, completed_at TEXT, best_score INTEGER NOT NULL DEFAULT 0,
        best_stars INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player_id, level_id)
      );
      INSERT INTO players VALUES ('legacy', 'Legacy player', '2025-01-01', '2025-01-01');
      INSERT INTO progress VALUES ('legacy', 'plants', 'COMPLETED', 500, 2);
      INSERT INTO levels VALUES ('plants', 1, 'Parts of a plant', 'Easy', 5, '2025-01-01');
      INSERT INTO player_progress VALUES ('legacy', 'plants', 'COMPLETED', '2025-01-01', '2025-01-01', 500, 2);
      PRAGMA user_version = 1;
    `);
    return {
      execSync: (sql) => db.exec(sql),
      runSync: (sql, ...args) => {
        if (mockCompletionFailure && sql.includes("INSERT INTO player_progress") && sql.includes("completed_at =")) throw new Error("Simulated storage failure");
        return db.prepare(sql).run(...args);
      },
      getFirstSync: (sql, ...args) => db.prepare(sql).get(...args),
      getAllSync: (sql, ...args) => db.prepare(sql).all(...args),
      withTransactionSync: (task) => {
        db.exec("BEGIN");
        try {
          task();
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
    };
  },
}));

const database = require("../src/database");
const { hydratePlayers, useAppStore } = require("../src/store");
const { levels } = require("../src/data/levels");
const { lessonPlainText, levelReading } = require("../src/data/lessonDocument");
const { findWordStart, selectionToWord } = require("../src/engines/wordHunt");
const { clueId } = require("../src/engines/crossword");
const { recordsCsv } = require("../src/engines/recordsCsv");
const state = useAppStore.getState;

beforeAll(() => {
  database.initializeDatabase();
  database.initializeDatabase();
  hydratePlayers();
});

function submitWord(level, word, backwards = false) {
  const start = findWordStart(level.grid, word, level.difficulty !== "Easy");
  const cells = level.grid.flatMap((row, r) => row.map((_, column) => ({ row: r, column })));
  const end = cells.find((cell) => (level.difficulty !== "Easy" || cell.row === start.row || cell.column === start.column) && selectionToWord(level.grid, start, cell)?.word === word);
  return backwards ? state().submitWord(end, start) : state().submitWord(start, end);
}

test("keeps legacy scores without counting them as poetry progress", () => {
  expect(state().setPlayer("legacy", "111111")).toBe(true);
  expect(database.loadProgress("legacy").plants).toEqual({ status: "COMPLETED", bestScore: 500, stars: 2 });
  expect(database.loadAttempts("legacy")).toHaveLength(0);
  expect(database.loadEarnedPoints("legacy")).toBe(500);
  expect(state().setPlayer("legacy", "111111")).toBe(true);
  expect(state().progress[levels[0].id]).toBeUndefined();
  expect(state().startRound(levels[1].id)).toBe(false);
});

test("keeps previous puzzle attempts in history without reopening an obsolete board", () => {
  database.saveRound({
    id: "previous-attempt", playerId: "legacy", levelId: "plants", startedAt: "2025-01-01",
    elapsedMs: 0, paused: false, found: { ROOTS: [] }, solved: [], letters: {}, wrong: 0, hints: 0,
  });
  hydratePlayers();
  expect(state().round).toBeNull();
  expect(()=>database.loadAttempts("legacy")).toThrow();
  state().setPlayer("legacy","111111");
  expect(database.loadAttempts("legacy")[0]).toMatchObject({ levelId: "plants", wordHuntScore: 100 });
  expect(state().setPlayer("legacy", "111111")).toBe(true);
  expect(state().startRound(levels[0].id)).toBe(true);
  expect(state().round.found).toEqual({});
});

test("profiles, resumption, stage gates, completion, export, and progress reset", () => {
  expect(state().createPlayer("", "123456")).toBe(false);
  expect(state().createPlayer('=Learner, "One"', "123456")).toBe(true);
  expect(state().createPlayer(' =learner, "one" ', "123456")).toBe(false);
  const first = state().player;
  const level = levels[0];
  expect(state().startRound(levels[1].id)).toBe(false);
  expect(state().startRound(level.id)).toBe(true);
  const attemptId = state().round.id;
  expect(state().submitClue(clueId(level.clues[0]), level.clues[0].answer)).toBe("incomplete");
  expect(state().submitWord({ row: 0, column: 0 }, { row: 0, column: 1 })).toBe("wrong");
  expect(submitWord(level, level.huntWords[0], true)).toBe("correct");
  expect(submitWord(level, level.huntWords[0])).toBe("duplicate");
  state().useHint();
  state().setPaused(true);
  state().setPreference("backgroundMusic", true);
  state().setPreference("tutorialSeen", true);
  hydratePlayers();
  expect(state().player).toBeNull();
  expect(state().setPlayer(first.id, "123456")).toBe(true);
  expect(state().round).toMatchObject({ id: attemptId, paused: true, hints: 1 });
  expect(state().preferences).toMatchObject({ backgroundMusic: true, tutorialSeen: true });
  state().setPaused(false);
  for (const word of level.huntWords.slice(1)) expect(submitWord(level, word)).toBe("correct");
  const [clue] = level.clues;
  expect(state().submitClue(clueId(clue), "Z".repeat(clue.answer.length))).toBe("wrong");
  expect(state().finishRound(level.id)).toBe(false);
  for (const item of level.clues) expect(state().submitClue(clueId(item), item.answer)).toBe("correct");
  mockCompletionFailure = true;
  try {
    expect(() => state().finishRound(level.id)).toThrow("Simulated storage failure");
    expect(database.loadAttempts(first.id)[0].status).toBe("IN_PROGRESS");
    expect(state().startRound(levels[1].id)).toBe(false);
  } finally {
    mockCompletionFailure = false;
  }
  expect(state().finishRound(level.id)).toBe(true);
  expect(state().finishRound(level.id)).toBe(true);
  const [attempt, extra] = database.loadAttempts(first.id);
  expect(extra).toBeUndefined();
  expect(attempt).toMatchObject({ id: attemptId, status: "COMPLETED", score: 600, correct: 6, wrong: 2, hints: 1, stars: 2 });
  expect(database.loadPuzzleMistakes(first.id, attemptId)).toEqual({ wordHunt: 1, crossword: 1 });
  expect(()=>database.loadPuzzleMistakes("legacy", attemptId)).toThrow();
  const csv = recordsCsv(first, [attempt], () => level.title);
  expect(csv).toContain('"\'=Learner, ""One"""');
  expect(csv).toContain('"Puntos sa Hanap-Salita"');
  expect(csv).toContain('"Natapos"');
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  expect(state().startRound(levels[1].id)).toBe(true);
  state().resetRound();
  expect(database.loadAttempts(first.id).some((item) => item.status === "ABANDONED")).toBe(true);
  expect(state().createPlayer("Second", "222222")).toBe(true);
  expect(database.loadAttempts(state().player.id)).toHaveLength(0);
  expect(state().startRound(levels[1].id)).toBe(false);
  expect(state().preferences.backgroundMusic).toBe(false);
  expect(state().setPlayer(first.id, "123456")).toBe(true);
  expect(()=>database.clearProgress(first.id,"")).toThrow();
  expect(database.loadEarnedPoints(first.id)).toBeGreaterThan(0);
  expect(state().enterTeacher("555555",false)).toBe(false);
  expect(state().enterTeacher("555555",true)).toBe(true);
  database.clearProgress(first.id,"555555");
  expect(database.loadProgress(first.id)).toEqual({});
  expect(database.loadAttempts(first.id)).toHaveLength(0);
  expect(database.loadEarnedPoints(first.id)).toBe(0);
  expect(database.loadProgress("legacy").plants.bestScore).toBe(500);
  expect(state().setPlayer(first.id,"123456")).toBe(true);
});

test("the saved play clock excludes time spent paused", () => {
  expect(state().startRound(levels[0].id)).toBe(true);
  const now = jest.spyOn(Date, "now");
  try {
    now.mockReturnValue(1000);
    state().setClockRunning(true);
    now.mockReturnValue(5500);
    state().setPaused(true);
    now.mockReturnValue(15000);
    state().checkpoint();
    expect(state().round.elapsedMs).toBe(4500);
    state().setPaused(false);
    state().setClockRunning(true);
    now.mockReturnValue(16800);
    state().setClockRunning(false);
    expect(database.loadOpenRounds(state().player.id)[0].elapsedMs).toBe(6300);
  } finally {
    now.mockRestore();
  }
});

test("updates version 2 lesson text and keeps the saved puzzle", () => {
  const level = levels[0];
  expect(state().startRound(level.id)).toBe(true);
  const { id, playerId } = state().round;
  mockDb.prepare("UPDATE lessons SET content = 'Lumang buod' WHERE level_id = ?").run(level.id);
  mockDb.exec("PRAGMA user_version = 2");

  database.initializeDatabase();

  const lesson = mockDb.prepare("SELECT title, content FROM lessons WHERE level_id = ?").get(level.id);
  expect(lesson.title).toBe("Aralin 1 - Kahulugan ng Tula");
  expect(lesson.content).toBe(lessonPlainText(levelReading[level.id].sections));
  expect(database.loadOpenRounds(playerId)[0].id).toBe(id);
});

test("vocabulary games can be completed independently, persist per player and clear on reset", () => {
  expect(state().createPlayer("Talasalitaan", "333333")).toBe(true);
  const player = state().player;
  expect(state().completeVocabularyStage(4)).toBe(true);
  expect(state().completeVocabularyStage(1)).toBe(true);
  expect(state().completeVocabularyStage(2)).toBe(true);
  expect(state().completeVocabularyStage(1)).toBe(true);
  hydratePlayers();
  expect(state().setPlayer(player.id, "333333")).toBe(true);
  expect(state().vocabularyCompleted).toEqual([1, 2, 4]);
  expect(state().createPlayer("Bagong Talasalitaan", "444444")).toBe(true);
  expect(state().vocabularyCompleted).toEqual([]);
  expect(state().setPlayer(player.id, "333333")).toBe(true);
  expect(state().vocabularyCompleted).toEqual([1, 2, 4]);
  expect(state().completeVocabularyStage(3)).toBe(true);
  expect(state().completeVocabularyStage(4)).toBe(true);
  expect(state().completeVocabularyStage(5)).toBe(false);
  expect(()=>database.clearProgress(player.id,"")).toThrow();
  state().enterTeacher("555555",false);
  database.clearProgress(player.id,"555555");
  expect(database.loadVocabularyCompletions(player.id)).toEqual([]);
});

test("migrates finished games from the old Talasalitaan sequence without inventing dates", () => {
  mockDb.exec("INSERT INTO vocabulary_progress VALUES ('legacy', 2); PRAGMA user_version = 3");
  database.initializeDatabase();
  database.initializeDatabase();
  expect(database.loadVocabularyCompletions("legacy")).toEqual([
    { stage: 1, completedAt: null }, { stage: 2, completedAt: null },
  ]);
});

test("teacher access requires its PIN and student profiles require their own PINs", () => {
  database.savePlayer("old-student", "Dating Student");
  const completed = {
    id: "old-student-attempt", levelId: levels[0].id, playerId: "old-student",
    startedAt: "2025-01-01", elapsedMs: 1000, paused: false,
    found: { TULA: [] }, solved: [], letters: {}, wrong: 0, hints: 1,
    result: { score: 100, accuracy: 100, stars: 3, completedAt: "2025-01-01" },
  };
  database.saveRound(completed);
  hydratePlayers();
  expect(state().enterTeacher("000000", false)).toBe(false);
  expect(state().enterTeacher("555555", false)).toBe(true);
  expect(state().player).toBeNull();
  expect(state().studentTotals()).toContainEqual(expect.objectContaining({ id: "legacy", points: 500 }));
  expect(state().classVocabulary()).toEqual([{ stage: 1, count: 1 }, { stage: 2, count: 1 }]);
  expect(state().setPlayer("old-student", "654321")).toBe(false);
  database.resetPin("old-student","654321","555555");
  expect(()=>database.resetPin("old-student","555555","111111")).toThrow();
  expect(state().studentReport("old-student")).toMatchObject({
    points: 100,
    attempts: [{ score: 100, feedback: expect.stringContaining("bago gumamit ng pahiwatig") }],
  });
  database.saveRound({ ...completed, id: "old-student-replay", result: undefined, wrong: 1 },
    { stage: "word-hunt", answer: "TU", correct: false });
  expect(state().classActivity()).toMatchObject({
    studentsWithCompletedGames: 1, completedLevels: 1, completedGames: 1,
    correct: 1, wrong: 0, hints: 1, wordHuntMistakes: 0, crosswordMistakes: 0,
  });
  database.saveRound({ ...completed, id: "old-student-replay", wrong: 1 });
  expect(state().classActivity()).toMatchObject({
    studentsWithCompletedGames: 1, completedLevels: 1, completedGames: 2,
    correct: 2, wrong: 1, hints: 2, wordHuntMistakes: 1, crosswordMistakes: 0,
  });
  expect(state().enterTeacher("000000", true)).toBe(false);
  state().signOut();
  expect(state().setPlayer("old-student", "555555")).toBe(false);
  expect(state().setPlayer("old-student", "654321")).toBe(true);
  expect(state().studentReport("legacy")).toBeUndefined();
  expect(state().studentTotals()).toEqual([]);
  expect(state().classActivity()).toBeNull();
  expect(state().classVocabulary()).toEqual([]);
  expect(()=>database.resetPin("legacy","654321","555555")).toThrow();
  hydratePlayers();
  expect(state()).toMatchObject({ teacher: false, teacherConfigured: true, player: null });
  expect(state().enterTeacher("555555", false)).toBe(true);
});

const pins=require("../src/profilePins");
async function recover(code,pin,device=false){const complete=await pins.verifyRecovery(code,device);complete(pin)}
const transfer=require("../src/transfer");
const reports=require("../src/reports");
test("stable IDs, archive, duplicate rejection, recovery and persistent throttling",async()=>{
 const time=jest.spyOn(Date,"now").mockReturnValue(100000);
 try{
 database.saveProfile("",["María Ñ <B>","Maria","7","A"],"123123");
 const {id}=database.profiles().find(p=>p.nickname==="Maria");
 database.saveProfile(id,["María Ñ <B>","Mia","8","A"],"");
 expect(()=>database.saveProfile("",["Duplicate","mIA","9","B"],"123123")).toThrow();
 database.setArchived(id,true,"555555");
 expect(state().setPlayer(id,"123123")).toBe(false);
 expect(database.loadPlayers().some(p=>p.id===id)).toBe(false);
 database.setArchived(id,false,"555555");
 for(let i=0;i<5;i++)expect(state().setPlayer(id,"000000")).toBe(false);
 hydratePlayers();
 expect(state().setPlayer(id,"123123")).toBe(false);
 time.mockReturnValue(160001);
 expect(state().setPlayer(id,"123123")).toBe(true);
 expect(()=>pins.changePin("123123","123123")).toThrow();
 pins.changePin("123123","321321");
 expect(state().setPlayer(id,"123123")).toBe(false);
 expect(state().setPlayer(id,"321321")).toBe(true);
 expect(useAppStore.setState).toBeUndefined();
 expect(()=>database.profiles()).toThrow();
 expect(()=>database.loadAttempts("legacy")).toThrow();
 expect(state().enterTeacher("555555",false)).toBe(true);
 const code=await pins.configureRecovery("555555",false);
 state().signOut();
 await expect(recover("bad","121212",true)).rejects.toThrow();
 await recover(code,"121212");
 await expect(recover(code,"555555")).rejects.toThrow();
 await expect(recover("   ","555555")).rejects.toThrow();
 expect(state().enterTeacher("555555",false)).toBe(false);
 expect(state().enterTeacher("121212",false)).toBe(true);
 pins.changePin("121212","555555");
 }finally{time.mockRestore()}
});
test("resumable practice uses neither official attempts nor level unlocks",()=>{
 const {id}=database.profiles().find(p=>p.nickname==="Mia");
 const level=levels[0];
 state().setPlayer(id,"321321");
 state().startRound(level.id);
 const official=state().round.id;
 expect(state().startRound(levels[1].id,"hunt")).toBe(false);
 state().startRound(level.id,"hunt");
 state().submitWord({row:0,column:0},{row:0,column:1});
 const practice=state().round.id;
 hydratePlayers();state().setPlayer(id,"321321");
 expect(state().round.id).toBe(official);
 state().startRound(level.id,"hunt");
 expect(state().round.id).toBe(practice);
 for(const w of level.huntWords)submitWord(level,w);
 expect(state().finishRound(level.id)).toBe(true);
 expect(state().round.answers[0].reference).toContain(level.huntWords[0]);
 state().startRound(level.id,"cross");
 for(const c of level.clues)state().submitClue(clueId(c),c.answer);
 expect(state().finishRound(level.id)).toBe(true);
 expect(state().progress).toEqual({[level.id]:{status:"IN_PROGRESS",bestScore:0,stars:0}});
 expect(database.loadEarnedPoints(id)).toBe(0);
 expect(database.loadAttempts(id)).toMatchObject([{id:official,status:"IN_PROGRESS",accuracy:null}]);
 expect(state().enterTeacher("555555",false)).toBe(true);
});
test("reports filter profiles, escape HTML and separate cumulative points from best scores",()=>{
 const f=reports.filters.map(()=>"");
 f[0]="8";f[1]="A";
 const r=reports.report(f,0);
 expect(r.count).toBe(1);
 expect(r.html).toContain("María Ñ &lt;B&gt;");
 expect(r.html).not.toContain("321321");
 expect(r.rows[0].indicator).toBe("Wala pang sapat na datos");
 f[1]="unknown";expect(reports.report(f,0).count).toBe(0);
 const individual=reports.report(f,0,"old-student",1);
 expect(individual.rows[0]).toMatchObject({points:200,done:1,c:2,w:1});
 expect(individual.summary).toContain("66.67%");
 const byName=reports.filters.map(()=>"");
 byName[2]="old-student";
 expect(reports.report(byName,0).overview).toMatchObject({
  count:1,started:1,correct:2,wrong:1,accuracy:"66.67%",points:200,average:200,done:1
 });
 expect(r.overview).toMatchObject({count:1,accuracy:"—",correct:0,wrong:0,started:1});
 byName[5]="2999-01-01";
 expect(reports.report(byName,0).overview).toMatchObject({started:0,accuracy:"—",points:0});
 expect(individual.html).toContain("portrait");
});
test("individual PDF reports show only the selected student's results",()=>{
 const fields=reports.filters.map(()=>"");
 for(const [type,heading] of [
  [1,/Pinakamataas na puntos bawat antas/],
  [3,/Aralin o antas/],
  [4,/Gawain sa Talasalitaan/],
  [5,/Tamang salita|Walang detalyadong maling sagot/],
 ]){
  const result=reports.report(fields,0,"old-student",type);
  expect(result.person.p.id).toBe("old-student");
  expect(result.html).toContain("old-student");
  expect(result.html).toContain(reports.types[type]);
  expect(result.html).toMatch(heading);
  expect(result.html).not.toMatch(/aktibo sa|mag-aaral sa saklaw|María|Lahat ng baitang|Lahat ng seksyon/);
 }
});
test("authenticated backup, rollback and new-device PIN provisioning",async()=>{
 const raw=await transfer.encode("sample backup phrase");
 expect(raw).not.toContain("María");
 await expect(transfer.decode(raw,"wrong phrase",true)).rejects.toThrow();
 const b=await transfer.decode(raw,"sample backup phrase",true);
 const count=database.profiles().length;
 mockDb.exec("CREATE TRIGGER fail_restore BEFORE INSERT ON players BEGIN SELECT RAISE(ABORT,'fail'); END;");
 expect(()=>transfer.restore(b,"555555",true)).toThrow();
 expect(database.profiles()).toHaveLength(count);
 mockDb.exec("DROP TRIGGER fail_restore");
 transfer.restore(b,"555555",true);
 expect(database.profiles()).toHaveLength(count);
 expect(database.needsSetup("old-student")).toBe(true);
 expect(state().setPlayer("old-student","654321")).toBe(false);
 expect(database.loadEarnedPoints("old-student")).toBe(200);
},30000);
test("offline records are scoped, checked before import and deduplicated",async()=>{
 state().createPlayer("Transfer","123456");
 const id=state().player.id,l=levels[0];
 state().startRound(l.id);
 for(const w of l.huntWords)submitWord(l,w);
 for(const c of l.clues)state().submitClue(clueId(c),c.answer);
 state().finishRound(l.id);
 const raw=await transfer.encode("",id);
 expect(raw).not.toContain("old-student");
 state().enterTeacher("555555",false);
 await expect(transfer.decode(raw.replace("Transfer","Tampered"),"",false)).rejects.toThrow();
 const b=await transfer.decode(raw,"",false);
 database.clearProgress(id,"555555",true);
 transfer.restore(b,"555555",false);
 expect(()=>transfer.restore(b,"555555",false)).toThrow();
 expect(database.loadAttempts(id)).toHaveLength(1);
 b.data.game_attempts[0].total_score=100000;
 expect(()=>transfer.restore(b,"555555",false)).toThrow();
 expect(database.loadAttempts(id)).toHaveLength(1);
});

test("a failed migration preserves the previous schema version and retries cleanly",()=>{
 const before=database.profiles().length;
 mockDb.exec("PRAGMA user_version=3; CREATE TRIGGER fail_migration BEFORE INSERT ON vocabulary_completions BEGIN SELECT RAISE(ABORT,'migration failed'); END;");
 expect(()=>database.initializeDatabase()).toThrow("migration failed");
 expect(mockDb.prepare("PRAGMA user_version").get().user_version).toBe(3);
 expect(database.profiles()).toHaveLength(before);
 mockDb.exec("DROP TRIGGER fail_migration");
 database.initializeDatabase();
 expect(mockDb.prepare("PRAGMA user_version").get().user_version).toBe(5);
 expect(mockDb.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
});
test("replacement and identity conflicts require teacher verification and preserve the roster",()=>{
 const bundle=database.snapshot();
 const old=database.profiles();
 expect(()=>transfer.restore(bundle,"123456",true)).toThrow();
 bundle.data.players[0].nickname="Ibang palayaw";
 expect(()=>transfer.restore(bundle,"555555",false)).toThrow();
 expect(database.profiles()).toEqual(old);
});
test("long class report retains every student and repeats the header in print CSS",()=>{
 mockDb.exec("SAVEPOINT long_class");
 try{
 for(let i=0;i<85;i++){
   database.savePlayer("report-test-"+i,"Bata"+i);
   mockDb.prepare("INSERT INTO profiles VALUES(?,?,?,?,0)").run("report-test-"+i,"María Ñ".repeat(12),"10","Mahogany");
 }
 const result=reports.report(["10","Mahogany","","","","",""],0);
 expect(result.count).toBe(85);
 expect(result.html).toContain("table-header-group");
 expect(result.html).toContain("landscape");
 for(const r of result.rows)expect(result.html).toContain(r.p.id);
 expect(result.html).not.toContain("321123");
 }finally{mockDb.exec("ROLLBACK TO long_class; RELEASE long_class")}
});

test("two offline databases pair, retry lost acknowledgements and sync only approved results",async()=>{
 const {Classroom,classCode,devices,revoke,localIP}=require("../src/classroom");
 expect(localIP("192.168.43.1")).toBe(true);
 for(const ip of ["127.0.0.1","example.org","10.256.1.2","8.8.8.8"]) expect(localIP(ip)).toBe(false);
 const teacherDB=mockDb;
 let client,store;
 jest.isolateModules(()=>{
  require("../src/database").initializeDatabase();
  client=require("../src/classroom");
  const app=require("../src/store");
  app.hydratePlayers();
  store=app.useAppStore.getState;
 });
 mockDb=teacherDB;
 expect(store().createPlayer("Magiliw","234567")).toBe(true);
 const {id,nickname}=store().player;
 const l=levels[0];
 function finish(){
  expect(store().startRound(l.id)).toBe(true);
  for(const word of l.huntWords){
   const start=findWordStart(l.grid,word,l.difficulty!=="Easy");
   const end=l.grid.flatMap((row,r)=>row.map((_,column)=>({row:r,column}))).find(cell=>selectionToWord(l.grid,start,cell)?.word===word);
   store().submitWord(start,end);
  }
  for(const c of l.clues)store().submitClue(clueId(c),c.answer);
  expect(store().finishRound(l.id)).toBe(true);
 }
 finish();
 let room=new Classroom(),captured;
 const info={id,nickname,ip:"192.168.43.1",code:classCode(room.host),name:"Ana Cruz",grade:"8",section:"Narra"};
 client.saveLink(id,info);
 const deliver=async(ip,data)=>{
  expect(ip).toBe(info.ip);
  expect(data).not.toContain("Ana Cruz");
  if(data!=="SALI/1")captured=data;
  return room.handle(data);
 };
 const run=(fn=deliver)=>client.synchronize(client.readLink(id),fn,()=>true);
 await expect(client.synchronize({...info,code:"BAD"},deliver,()=>true)).rejects.toThrow("CODE");
 expect(await run()).toBe("pending");
 expect(()=>room.handle(captured)).toThrow();
 expect(database.profiles().some(p=>p.id===id)).toBe(false);
 const peer=[...room.requests.keys()][0];
 room.approve(peer);
 expect(devices().find(d=>d.player_id===id).synced_at).toBeNull();
 let packets=0;
 await expect(run(async(ip,data)=>{
  const response=await deliver(ip,data);
  if(++packets===4)throw Error("lost ack");
  return response;
 })).rejects.toThrow("lost ack");
 expect(database.loadAttempts(id)).toHaveLength(1);
 room=new Classroom();
 expect(await run()).toBe("synced");
 expect(database.loadAttempts(id)).toHaveLength(1);
 expect(client.readLink(id).last).toBeTruthy();
 const approved=devices().find(d=>d.player_id===id);
 const foreign=database.snapshot("old-student");
 expect(()=>transfer.syncRecords(foreign,id,peer,"other")).toThrow();
 expect(devices().find(d=>d.player_id===id)).toEqual(approved);
 expect(()=>transfer.syncRecords(database.snapshot(id),id,"unknown","other")).toThrow();
 expect(await client.synchronize(client.readLink(id),deliver,()=>true,true)).toBe("synced");
 finish();
 store().completeVocabularyStage(1);
 await expect(run(async()=>{throw Error("offline")})).rejects.toThrow("offline");
 expect(database.loadVocabularyCompletions(id)).toHaveLength(0);
 expect(database.loadAttempts(id)).toHaveLength(1);
 mockDb.exec("CREATE TRIGGER failed_ack BEFORE UPDATE ON classroom_devices BEGIN SELECT RAISE(ABORT,'failed ack'); END;");
 try{
  expect(await run()).toBe("invalid");
  expect(database.loadVocabularyCompletions(id)).toHaveLength(0);
  expect(database.loadAttempts(id)).toHaveLength(1);
 }finally{mockDb.exec("DROP TRIGGER failed_ack")}
 expect(await run()).toBe("synced");
 expect(database.loadVocabularyCompletions(id)).toHaveLength(1);
 expect(database.loadAttempts(id)).toHaveLength(2);
 expect(database.loadEarnedPoints(id)).toBe(2*(l.huntWords.length+l.clues.length)*100);
 database.setArchived(id,true,"555555");
 expect(await run()).toBe("denied");
 database.setArchived(id,false,"555555");
 revoke(id);
 expect(await run()).toBe("pending");
 room.deny(peer);
 expect(await run()).toBe("denied");
},30000);
