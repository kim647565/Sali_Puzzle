import type { Clue } from "../engines/crossword";
import { generateGrid } from "../engines/wordHunt";
import { dictionary } from "./dictionary";

export const vocabularyStages = [
  { title: "DILA’T DIWA", detail: "Anyo, baybay at pagbigkas", icon: "volume-high-outline" },
  { title: "KAHULUGRAMA", detail: "Kahulugan batay sa depinisyon", icon: "grid-outline" },
  { title: "SALITRAP", detail: "Kasingkahulugan at kasalungat", icon: "search-outline" },
  { title: "SALITA LINGHAGA", detail: "Kahulugan batay sa konteksto", icon: "book-outline" },
] as const;

function entry(stanza: number, word: string) {
  const item = dictionary.find((item) => item.stanza === stanza && item.word === word);
  if (!item) throw new Error(`Missing dictionary entry: ${stanza}, ${word}`);
  return item;
}

export const pronunciation = [
  { item: entry(1, "Mapanglaw"), syllables: "ma-pang-law", recording: () => require("../../assets/audio/dila-diwa/mapanglaw.m4a") },
  { item: entry(10, "Balantok"), syllables: "ba-lan-tok", recording: () => require("../../assets/audio/dila-diwa/balantok.m4a") },
  { item: entry(17, "Lugami"), syllables: "lu-ga-mi", recording: () => require("../../assets/audio/dila-diwa/lugami.m4a") },
  { item: entry(27, "Hinagpis"), syllables: "hi-nag-pis", recording: () => require("../../assets/audio/dila-diwa/hinagpis.m4a") },
  { item: entry(37, "Panambitan"), syllables: "pa-nam-bi-tan", recording: () => require("../../assets/audio/dila-diwa/panambitan.m4a") },
  { item: entry(38, "Alingawngaw"), syllables: "a-li-ngaw-ngaw", recording: () => require("../../assets/audio/dila-diwa/alingawngaw.m4a") },
  { item: entry(44, "Plumahe"), syllables: "plu-ma-he", recording: () => require("../../assets/audio/dila-diwa/plumahe.m4a") },
  { item: entry(53, "Panimdim"), syllables: "pa-nim-dim", recording: () => require("../../assets/audio/dila-diwa/panimdim.m4a") },
  { item: entry(64, "Himutok"), syllables: "hi-mu-tok", recording: () => require("../../assets/audio/dila-diwa/himutok.m4a") },
];

function clue(number: number, row: number, column: number, direction: Clue["direction"], item: ReturnType<typeof entry>): Clue {
  return { number, row, column, direction, clue: item.definition, answer: item.word.toUpperCase() };
}

export const vocabularyClues = [
  clue(1, 0, 1, "across", entry(28, "Dalita")),
  clue(2, 0, 4, "down", entry(23, "Iling")),
  clue(3, 2, 0, "down", entry(29, "Sula")),
  clue(4, 2, 3, "across", entry(28, "Lilo")),
  clue(5, 4, 0, "across", entry(23, "Luhog")),
];

export const synonymHunts = [
  { item: entry(1, "Mapanglaw"), answer: "MALUMBAY", meaning: "Malungkot o hindi masaya." },
  { item: entry(28, "Dalita"), answer: "HIRAP", meaning: "Pagdurusa o kakulangan sa mga pangangailangan." },
  { item: entry(28, "Lilo"), answer: "TAKSIL", meaning: "Taong sumisira sa tiwala ng iba." },
  { item: entry(30, "Hapis"), answer: "KALUNGKUTAN", meaning: "Damdamin ng lungkot o dalamhati." },
  { item: entry(31, "Sawi"), answer: "BIGO", meaning: "Hindi nagtagumpay sa isang hangarin." },
].map((round, index) => ({ ...round, grid: generateGrid([round.answer], Math.max(7, round.answer.length), 151 + index * 31) }));

// Verses supplied in the saknong tab of APP REQUIREMENTS.
export const contextRounds = [
  {
    item: entry(1, "Mapanglaw"),
    prompt: "Aling salita ang nagpapahiwatig ng lungkot sa paglalarawan sa gubat?",
    lines: [
      "Sa Isang madilim gubat na mapanglaw",
      "dawag na matinik ay walang pagitan,",
      "halos naghihirap ang kay Febong silang",
      "dumalaw sa loob na lubhang masukal.",
    ],
  },
  {
    item: entry(2, "Nakalulunos"),
    prompt: "Aling salita ang nagsasabing nakaaawa ang huni ng ibon?",
    lines: [
      "Malaking kahoy ang inihahandog",
      "pawang dalamhati, kahapisa't lungkot;",
      "huni pa ng ibon ay nakalulunos",
      "sa lalong matimpit nagsasayang loob.",
    ],
  },
  {
    item: entry(4, "Masangsang"),
    prompt: "Aling salita ang naglalarawan sa tindi ng amoy?",
    lines: [
      "Ang mga bulaklak ng nagtayong kahoy",
      "pinakapamuting nag-ungos sa dahon,",
      "pawang kulay luksa at nakikiayon",
      "sa nakaliliyong masangsang na amoy.",
    ],
  },
  {
    item: entry(9, "Adonis"),
    prompt: "Aling pangalan ang tumutukoy sa ginoong ginawang halimbawa ng kakisigan, pagkatapos banggitin si Narciso?",
    lines: [
      "Baguntaong basal na ang anyo’t tindig",
      "kahit natatali kamay, paa’t leeg,",
      "kundi si Narciso’y tunay na Adonis,",
      "mukha’y sumisilang sa gittna ng sakit.",
    ],
  },
  {
    item: entry(17, "Lugami"),
    prompt: "Aling salita ang naglalarawan sa pagbagsak ng katuwiran?",
    lines: [
      "Kalilúha't sama ang úlo'y nagtayô",
      "at ang kabaíta'y kimî't nakayukô,",
      "santóng katuwíra'y lugami at hapô,",
      "ang luhà na lámang ang pinatutulò.",
    ],
  },
];
