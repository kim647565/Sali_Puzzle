import { Level, Progress } from "../types";
import { generateGrid } from "../engines/wordHunt";
import { crosswordLayouts } from "./crosswordLayouts";

type LessonData = Omit<Level, "grid" | "huntWords" | "clues"> & {
  clues: Pick<Level["clues"][number], "clue" | "answer">[];
};

const lessons: LessonData[] = [
  {
    id: "tula-kahulugan", number: 1, title: "Kahulugan ng Tula", difficulty: "Easy",
    vocabulary: [
      { word: "TULA", definition: "Masining na anyo ng panitikan na karaniwang binubuo ng mga taludtod." },
      { word: "DIWA", definition: "Kaisipang ipinahahayag ng isang akda." },
      { word: "TINIG", definition: "Boses na naririnig o nadarama ng mambabasa sa tula." },
    ],
    clues: [
      { clue: "Anong anyo ng panitikan ang karaniwang may mga taludtod at saknong?", answer: "TULA" },
      { clue: "Ano ang tawag sa kaisipang ipinahahayag ng akda?", answer: "DIWA" },
      { clue: "Anong salita ang kasingkahulugan ng boses?", answer: "TINIG" },
    ],
  },
  {
    id: "tula-balagtas", number: 2, title: "Ang Gubat sa Florante at Laura", difficulty: "Easy",
    vocabulary: [
      { word: "GUBAT", definition: "Lugar na maraming puno at halaman." },
      { word: "DAWAG", definition: "Masukal na mga halamang may tinik." },
      { word: "SIKAT", definition: "Liwanag na nagmumula sa araw." },
    ],
    clues: [
      { clue: "Saan nagaganap ang paglalarawan sa unang saknong?", answer: "GUBAT" },
      { clue: "Anong matinik na halaman ang binanggit sa ikalawang taludtod?", answer: "DAWAG" },
      { clue: "Anong salita ang bubuo sa pariralang “___ ng araw”?", answer: "SIKAT" },
    ],
  },
  {
    id: "tula-sukat-tugma", number: 3, title: "Sukat at Tugma", difficulty: "Easy",
    vocabulary: [
      { word: "SUKAT", definition: "Bilang ng pantig sa bawat taludtod." },
      { word: "TUGMA", definition: "Pagkakahawig ng tunog sa hulihan ng mga taludtod." },
      { word: "HIMIG", definition: "Daloy o tunog na naririnig sa pagbigkas." },
    ],
    clues: [
      { clue: "Anong elemento ang natutukoy sa pagbilang ng pantig sa taludtod?", answer: "SUKAT" },
      { clue: "Ano ang tawag sa pagkakahawig ng hulihang tunog ng mga taludtod?", answer: "TUGMA" },
      { clue: "Ano ang tawag sa tunog o daloy na nalilikha sa pagbigkas ng tula?", answer: "HIMIG" },
    ],
  },
  {
    id: "tula-anyo", number: 4, title: "Pantig, Taludtod at Saknong", difficulty: "Medium",
    vocabulary: [
      { word: "PANTIG", definition: "Bahagi ng salitang binibigkas sa isang kumpas." },
      { word: "SAKNONG", definition: "Pangkat ng mga taludtod sa isang tula." },
      { word: "LINYA", definition: "Isang hanay ng mga salita. Sa tula, tinatawag din itong taludtod." },
    ],
    clues: [
      { clue: "Ano ang tawag sa bawat bahagi ng salitang binibigkas sa isang kumpas?", answer: "PANTIG" },
      { clue: "Ano ang tawag sa pangkat ng mga taludtod?", answer: "SAKNONG" },
      { clue: "Anong karaniwang salita ang katumbas ng isang taludtod?", answer: "LINYA" },
    ],
  },
  {
    id: "tula-kariktan", number: 5, title: "Kariktan at Pagpili ng Salita", difficulty: "Medium",
    vocabulary: [
      { word: "KARIKTAN", definition: "Kagandahan ng pagpapahayag sa tula." },
      { word: "DAMDAMIN", definition: "Nararamdaman, tulad ng lungkot o tuwa." },
      { word: "PAGSINTA", definition: "Masining na salita para sa pag-ibig." },
    ],
    clues: [
      { clue: "Anong elemento ng tula ang tumutukoy sa ganda ng pagpapahayag?", answer: "KARIKTAN" },
      { clue: "Ano ang tawag sa nararamdamang lungkot o tuwa?", answer: "DAMDAMIN" },
      { clue: "Anong salita sa aralin ang kasingkahulugan ng pag-ibig?", answer: "PAGSINTA" },
    ],
  },
  {
    id: "tula-pagsusuri", number: 6, title: "Persona, Paksa at Tono", difficulty: "Medium",
    vocabulary: [
      { word: "PERSONA", definition: "Nagsasalita sa tula." },
      { word: "PAKSA", definition: "Pinag-uusapan sa isang akda." },
      { word: "TONO", definition: "Damdaming ipinahahayag sa tula." },
    ],
    clues: [
      { clue: "Ano ang tawag sa nagsasalita sa tula?", answer: "PERSONA" },
      { clue: "Ano ang tawag sa bagay o usaping tinatalakay?", answer: "PAKSA" },
      { clue: "Anong elemento ang maririnig sa malungkot na paraan ng pagpapahayag?", answer: "TONO" },
    ],
  },
  {
    id: "tula-talinghaga", number: 7, title: "Talinghaga at Simbolismo", difficulty: "Hard",
    vocabulary: [
      { word: "TALINGHAGA", definition: "Pahayag na nagpapahiwatig ng mas malalim na kahulugan." },
      { word: "SIMBOLISMO", definition: "Paggamit ng bagay o lugar upang kumatawan sa isang ideya." },
      { word: "LARAWAN", definition: "Anyong nabubuo sa isip mula sa paglalarawan." },
    ],
    clues: [
      { clue: "Ano ang tawag sa masining na pahayag na may nakatagong kahulugan?", answer: "TALINGHAGA" },
      { clue: "Anong paraan ng pagpapahayag ang ginamit kung ang gubat ay kumakatawan sa pagsubok?", answer: "SIMBOLISMO" },
      { clue: "Anong salita ang bubuo sa terminong “___-diwa”?", answer: "LARAWAN" },
    ],
  },
  {
    id: "tula-paghahanda", number: 8, title: "Paghahanda sa Pagsulat", difficulty: "Hard",
    vocabulary: [
      { word: "LAYUNIN", definition: "Dahilan kung bakit isinusulat ang tula o bungang nais makamit." },
      { word: "MENSAHE", definition: "Kaisipang nais ipaabot sa mambabasa." },
      { word: "BALANGKAS", definition: "Plano ng pagkakasunod-sunod ng mga ideya bago sumulat." },
    ],
    clues: [
      { clue: "Ano ang itinatakda mo kapag tinanong mo ang sarili kung bakit ka susulat?", answer: "LAYUNIN" },
      { clue: "Ano ang tawag sa nais mong ipaabot sa mambabasa?", answer: "MENSAHE" },
      { clue: "Anong plano ang tumutulong na ayusin ang mga ideya bago sumulat?", answer: "BALANGKAS" },
    ],
  },
  {
    id: "tula-burador", number: 9, title: "Pagsulat ng Unang Burador", difficulty: "Hard",
    vocabulary: [
      { word: "TAYUTAY", definition: "Masining na paraan ng pagpapahayag, gaya ng pagtutulad at pagwawangis." },
      { word: "TALUDTOD", definition: "Isang linya sa tula." },
      { word: "BURADOR", definition: "Unang bersiyon ng sulatin na maaari pang baguhin." },
    ],
    clues: [
      { clue: "Saan nabibilang ang pagtutulad, pagwawangis at pagsasatao?", answer: "TAYUTAY" },
      { clue: "Ano ang tawag sa isang linya ng tula?", answer: "TALUDTOD" },
      { clue: "Ano ang tawag sa unang bersiyon ng tulang rerebisahin pa?", answer: "BURADOR" },
    ],
  },
  {
    id: "tula-rebisyon", number: 10, title: "Pagbasa at Rebisyon", difficulty: "Hard",
    vocabulary: [
      { word: "REBISYON", definition: "Muling pagbasa, pagsusuri at pagbabago upang mapahusay ang isinulat." },
      { word: "BAYBAY", definition: "Wastong pagkakasunod-sunod ng mga titik sa isang salita." },
      { word: "BANTAS", definition: "Mga tandang gaya ng kuwit, tuldok at tandang pananong." },
    ],
    clues: [
      { clue: "Ano ang tawag sa muling pagsusuri at pagpapahusay ng burador?", answer: "REBISYON" },
      { clue: "Ano ang sinusuri kapag tinitingnan kung tama ang mga titik sa isang salita?", answer: "BAYBAY" },
      { clue: "Ano ang tawag sa mga tandang gaya ng kuwit at tuldok?", answer: "BANTAS" },
    ],
  },
];

const gridSizes = { Easy: 5, Medium: 8, Hard: 12 };

export const difficultyLabels: Record<Level["difficulty"], string> = {
  Easy: "Madali",
  Medium: "Katamtaman",
  Hard: "Mahirap",
};

export const legacyLevelTitles: Readonly<Record<string, string>> = {
  plants: "Mga Bahagi ng Halaman",
  animals: "Pag-angkop ng mga Hayop",
  body: "Katawan ng Tao",
  weather: "Panahon",
  solar: "Sistemang Solar",
  environment: "Pangangalaga sa Kalikasan",
  matter: "Mga Anyo ng Materya",
  geography: "Mapa ng Mundo",
  filipino: "Talasalitaan sa Filipino",
  science: "Detektib sa Agham",
};

export const levels: Level[] = lessons.map((lesson) => {
  const entries = lesson.clues.map((clue, index) => {
    const [row, column, down] = crosswordLayouts[lesson.id][index];
    return { ...clue, row, column, direction: down ? "down" as const : "across" as const };
  }).sort((a, b) => a.row - b.row || a.column - b.column);
  const numbers = new Map<string, number>();
  const clues = entries.map((clue) => {
    const key = `${clue.row}:${clue.column}`;
    if (!numbers.has(key)) numbers.set(key, numbers.size + 1);
    return { ...clue, number: numbers.get(key)! };
  });
  const huntWords = lesson.vocabulary.map(({ word }) => word);
  return {
    ...lesson,
    clues,
    huntWords,
    grid: generateGrid(huntWords, gridSizes[lesson.difficulty], lesson.number * 31, lesson.difficulty !== "Easy"),
  };
});

export const getLevel = (id: string) => levels.find((level) => level.id === id);

export function isLevelUnlocked(level: Level, progress: Progress) {
  const previous = levels.find((item) => item.number === level.number - 1);
  return !previous || progress[previous.id]?.status === "COMPLETED";
}
