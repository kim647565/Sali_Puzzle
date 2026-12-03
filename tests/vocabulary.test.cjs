const { dictionary } = require("../src/data/dictionary");
const { contextRounds, pronunciation, synonymHunts, vocabularyClues, vocabularyStages } = require("../src/data/vocabularyActivities");
const { crosswordGrid } = require("../src/engines/crossword");
const { findWordStart } = require("../src/engines/wordHunt");
const { teacherRecordsCsv } = require("../src/engines/recordsCsv");

test("teacher CSV distinguishes all four games and escapes spreadsheet formulas", () => {
  const csv = teacherRecordsCsv([{
    id: "a1", nickname: '=Ana, "A"', points: 600, completedLevels: 1,
    vocabularyCompleted: [{ stage: 4, completedAt: null }],
    attempts: [],
  }], () => "Aralin");
  expect(csv.startsWith("\uFEFF")).toBe(true);
  expect(csv).toContain('"\'=Ana, ""A"""');
  expect(csv).toContain('"SALITA LINGHAGA","","Natapos"');
  expect(csv).toContain('"DILA’T DIWA","","Hindi pa tapos"');
  expect(csv.trimEnd().split("\r\n")).toHaveLength(6);
});

test("keeps the activity order and the dictionary's distinct stanza meanings", () => {
  expect(vocabularyStages.map((stage) => stage.title)).toEqual(["DILA’T DIWA", "KAHULUGRAMA", "SALITRAP", "SALITA LINGHAGA"]);
  expect(dictionary).toHaveLength(76);
  const kutad = dictionary.filter(({ word }) => word === "Kutad");
  expect(kutad.map(({ stanza }) => stanza)).toEqual([5, 63]);
  expect(kutad[0].context).not.toBe(kutad[1].context);
  expect(dictionary.find(({ word }) => word === "Sipres").antonym).toBe("");
  for (const { item, syllables } of pronunciation) {
    expect(dictionary).toContain(item);
    expect(syllables.replaceAll("-", "")).toBe(item.word.toLowerCase());
  }
});

test("crossword uses nonempty dictionary definitions and forms a connected board", () => {
  for (const clue of vocabularyClues) {
    expect(clue.clue).not.toBe("");
    expect(dictionary.some(({ word, definition }) => word.toUpperCase() === clue.answer && definition === clue.clue)).toBe(true);
  }
  const { cells } = crosswordGrid(vocabularyClues);
  const connected = new Set([vocabularyClues[0]]);
  for (let pass = 0; pass < vocabularyClues.length; pass++) {
    for (const cell of cells.values()) {
      if (cell.clues.some((clue) => connected.has(clue))) cell.clues.forEach((clue) => connected.add(clue));
    }
  }
  expect(connected.size).toBe(vocabularyClues.length);
});

test("the word hunt hides the synonym and the stanzas contain their clickable target", () => {
  for (const { item, answer, grid } of synonymHunts) {
    expect(item.antonym).not.toBe("");
    expect(item.synonym.toUpperCase().split(/[,/ ]+/)).toContain(answer);
    expect(findWordStart(grid, answer)).not.toBeNull();
  }
  for (const { item, lines } of contextRounds) {
    const tokens = lines.join(" ").toLowerCase().match(/\p{L}+/gu);
    expect(lines).toHaveLength(4);
    expect(tokens).toContain(item.word.toLowerCase());
    expect(item.context).not.toBe("");
  }
});
