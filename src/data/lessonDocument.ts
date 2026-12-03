import { floranteAtLauraStanzas } from "./floranteAtLaura";

type LessonRun = string | { text: string; bold?: boolean; italic?: boolean; url?: string };

export type LessonBlock =
  | { kind: "heading" | "paragraph" | "bullet"; runs: LessonRun[] }
  | { kind: "table"; rows: LessonRun[][][] };

const documentSections = {
  kahulugan: [
    { kind: "heading", runs: [{"text":"I. ANO ANG TULA?","bold":true}] },
    { kind: "paragraph", runs: ["Ang ",{"text":"tula","bold":true}," ay isang uri ng panitikan na nagpapahayag ng damdamin, kaisipan, karanasan, at pananaw sa pamamagitan ng masining at piling paggamit ng mga salita. Karaniwan itong binubuo ng mga taludtod at saknong. Maaari rin itong magkaroon ng sukat, tugma, kariktan, at talinghaga."] },
    { kind: "paragraph", runs: ["Ayon sa modyul na ",{"text":"Pagsusuri Batay sa Elemento ng Tula at Paraan ng Pagpapahayag","italic":true}," na matatagpuan sa koleksiyon ng National Library of the Philippines, ang tula ay nagpapahayag ng mga kaisipan sa pamamagitan ng maririkit na pananalita at mga taludtod. Tinutukoy rin nito ang apat na pangunahing elemento ng tula: sukat, tugma, kariktan, at talinghaga.","."] },
  ],
  saknong: [
    { kind: "paragraph", runs: [{"text":"Halimbawa mula sa Florante at Laura:","bold":true}] },
    { kind: "paragraph", runs: ["SAKNOng 1"] },
    { kind: "paragraph", runs: [{"text":"Sa isang madilim gubat na mapanglaw,","italic":true}] },
    { kind: "paragraph", runs: [{"text":"Dawag na matinik ay walang pagitan;","italic":true}] },
    { kind: "paragraph", runs: [{"text":"Halos naghihirap ang kay Pebong silang","italic":true}] },
    { kind: "paragraph", runs: [{"text":"Dumalaw sa loob na lubhang masukal.","italic":true}] },
    { kind: "paragraph", runs: [{"text":"Francisco Balagtas, Florante at Laura","bold":true}] },
    { kind: "paragraph", runs: ["Sa mga taludtod na ito, inilalarawan ni Francisco Balagtas ang isang madilim at masukal na kagubatan. Sa pamamagitan ng mga piling salita, naipadarama sa mambabasa ang lungkot at bigat ng kapaligiran."] },
    { kind: "paragraph", runs: ["Ipinakikita nito na ang tula ay hindi lamang nagkukuwento o naglalarawan. Nagbibigay rin ito ng larawan at damdaming maaaring maranasan ng mambabasa."] },
  ],
  elemento: [
    { kind: "heading", runs: [{"text":"II. Mga Elemento ng Tula","bold":true}] },
    { kind: "paragraph", runs: ["Ayon sa sangguniang pampanitikan ng National Library of the Philippines, may apat na tradisyonal na pangunahing elemento ang tula. Ang mga ito ay mahalaga sa pagbuo at pagsusuri ng isang akda."] },
    { kind: "heading", runs: [{"text":"A. Apat na pangunahing elemento","bold":true}] },
  ],
  sukat: [
    { kind: "heading", runs: [{"text":"1. Sukat","bold":true}] },
    { kind: "paragraph", runs: ["Ang sukat ay tumutukoy sa bilang ng mga pantig sa bawat taludtod ng tula. Ang pantig ay bahagi ng salita na binibigkas sa isang kumpas o bigkas."] },
    { kind: "paragraph", runs: ["Sa ",{"text":"Florante at Laura","italic":true},", ginagamit ang lalabindalawahing pantig o labindalawang pantig sa bawat taludtod. Ito ay kinikilala rin sa opisyal na gabay ng DepEd para sa pag-aaral ng akda sa Filipino 8."] },
    { kind: "paragraph", runs: [{"text":"Halimbawa:","bold":true}] },
    { kind: "paragraph", runs: [{"text":"Sa isang madilim gubat na mapanglaw,","italic":true}] },
    { kind: "paragraph", runs: [{"text":"Pagpapantig:","bold":true}] },
    { kind: "paragraph", runs: ["Sa / i / sang / ma / di / lim / gu / bat / na / ma / pang / law"] },
    { kind: "heading", runs: [{"text":"12 pantig","bold":true}] },
    { kind: "paragraph", runs: [{"text":"Halimbawa ng lalabindalawahing taludtod.","italic":true}] },
  ],
  tugma: [
    { kind: "heading", runs: [{"text":"2. Tugma","bold":true}] },
    { kind: "paragraph", runs: ["Ang tugma ay pagkakatulad o pagkakahawig ng tunog sa hulihan ng mga taludtod. Nagbibigay ito ng magandang daloy at himig sa pagbigkas ng tula."] },
    { kind: "paragraph", runs: [{"text":"Halimbawa mula sa Florante at Laura:","bold":true}] },
    { kind: "bullet", runs: ["Mapanglaw"] },
    { kind: "bullet", runs: ["Pagitan"] },
    { kind: "bullet", runs: ["Silang"] },
    { kind: "bullet", runs: ["Masukal"] },
    { kind: "paragraph", runs: ["Ayon sa DepEd Teacher's Note para sa Filipino 8, ang mga hulihang salitang ito ay nagpapakita ng tugmang di-ganap sa saknong."] },
  ],
  kariktan: [
    { kind: "heading", runs: [{"text":"3. Kariktan","bold":true}] },
    { kind: "paragraph", runs: ["Ang kariktan ay tumutukoy sa kagandahan at kaakit-akit na paraan ng pagpapahayag sa tula. Nakakamit ito sa pamamagitan ng paggamit ng mga piling salita na angkop sa damdamin at kaisipang nais ipahayag."] },
    { kind: "paragraph", runs: [{"text":"Halimbawa mula sa Florante at Laura:","bold":true}] },
    { kind: "paragraph", runs: [{"text":"Sa isang madilim gubat na mapanglaw.","italic":true}] },
    { kind: "paragraph", runs: ["Ang salitang ",{"text":"mapanglaw","italic":true}," ay masining na paraan ng pagpapahayag ng kalungkutan. Sa halip na gumamit ng karaniwang salitang ",{"text":"malungkot","italic":true},", nagamit ni Balagtas ang salitang nagbibigay ng mas malalim na damdamin."] },
  ],
  talinghaga: [
    { kind: "heading", runs: [{"text":"4. Talinghaga","bold":true}] },
    { kind: "paragraph", runs: ["Ang talinghaga ay paggamit ng mga salita o pahayag na may nakatagong kahulugan. Hindi lamang literal na kahulugan ang dapat unawain dahil maaari itong magpahiwatig ng mas malalim na ideya o mensahe."] },
    { kind: "paragraph", runs: [{"text":"Halimbawa mula sa Florante at Laura:","bold":true}] },
    { kind: "paragraph", runs: ["Ang madilim at mapanglaw na kagubatan ay maaaring unawain bilang larawan ng paghihirap at kalungkutan na nararanasan ni Florante."] },
    { kind: "paragraph", runs: [{"text":"Tandaan:","bold":true}," Ang kahulugan ng talinghaga ay kailangang ibatay sa konteksto ng buong saknong at akda, hindi lamang sa sariling palagay."] },
  ],
  pagsusuri: [
    { kind: "heading", runs: [{"text":"B. Iba pang elemento sa pagsusuri ng tula","bold":true}] },
    { kind: "paragraph", runs: ["Sa MATATAG Filipino Curriculum, kabilang din sa mga kasanayang pampagkatuto ang pagtukoy at pagsusuri sa persona, sukat, tugma, talinghaga, estilo, paksa, nilalaman, at kaisipan ng isang tula. ",{"text":"Departamento ng Edukasyon (2023","italic":true},")"] },
    { kind: "table", rows: [
      [[{"text":"Elemento","bold":true}],[{"text":"Kahulugan","bold":true}],[{"text":"Halimbawa sa Florante at Laura","bold":true}]],
      [["Persona"],["Nagsasalita sa tula"],["Florante sa mga bahaging nagpapahayag siya ng sariling hinagpis"]],
      [["Paksa"],["Pinag-uusapan sa tula"],["Paghihirap ni Florante"]],
      [["Kaisipan"],["Ideya o aral na ipinahahayag"],["Epekto ng pagtataksil at pang-aapi"]],
      [["Tono"],["Damdaming ipinahahayag"],["Kalungkutan at dalamhati"]],
      [["Larawang-diwa"],["Larawang nabubuo sa isip"],["Madilim at masukal na kagubatan"]],
      [["Simbolismo"],["Bagay o lugar na kumakatawan sa mas malalim na ideya"],["Kagubatan bilang larawan ng pagsubok"]],
      [["Estilo"],["Natatanging paraan ng pagpapahayag ng makata"],["Masining na paglalarawan at paggamit ng matatalinghagang salita"]],
    ] },
    { kind: "paragraph", runs: [{"text":"Mahalagang pagkakaiba:","bold":true}," Ang sukat, tugma, kariktan, at talinghaga ay apat na tradisyonal na elemento. Samantala, ang persona, paksa, tono, at iba pa ay mga konseptong ginagamit sa mas malawak na pagsusuri ng tula."] },
  ],
  paghahanda: [
    { kind: "heading", runs: [{"text":"III. Mga Paraan at Dapat Tandaan sa Pagsulat ng Tula","bold":true}] },
    { kind: "paragraph", runs: ["Ang pagsulat ng tula ay isang proseso na nangangailangan ng paghahanda, pagbuo ng ideya, pagpili ng mga salita, at pagrerebisa."] },
    { kind: "paragraph", runs: ["Ayon sa mga kagamitang pampagtuturo ng DepEd tungkol sa proseso ng pagsulat, mahalagang magkaroon muna ng balangkas, sumulat ng unang burador, at magsagawa ng rebisyon upang mapabuti ang isang akda."] },
    { kind: "paragraph", runs: ["May tatlong pangunahing yugto na dapat sundin:"] },
    { kind: "heading", runs: [{"text":"A. Bago Sumulat ng Tula (Paghahanda)","bold":true}] },
    { kind: "paragraph", runs: ["Bago magsimulang sumulat, kailangang malinaw muna ang paksang tatalakayin at ang layuning nais makamit. Sa yugtong ito, pinaplano ang mga ideya at mensaheng nais ipahayag."] },
    { kind: "paragraph", runs: [{"text":"Gamitin ang dalawang gabay na tanong:","bold":true}] },
    { kind: "heading", runs: [{"text":"1. Ano ang nais mong bigyang-talakay na usapin na may nalalaman ka?","bold":true}] },
    { kind: "paragraph", runs: ["Pumili ng paksang mayroon kang sapat na kaalaman o personal na pag-unawa. Makakatulong ito upang maging malinaw ang iyong mga ideya."] },
    { kind: "paragraph", runs: ["Mga maaaring paksa batay sa ",{"text":"Florante at Laura","italic":true},":"] },
    { kind: "bullet", runs: ["Katapatan sa pag-ibig"] },
    { kind: "bullet", runs: ["Pagtataksil sa kaibigan"] },
    { kind: "bullet", runs: ["Pagmamahal sa bayan"] },
    { kind: "bullet", runs: ["Paghahangad ng katarungan"] },
    { kind: "bullet", runs: ["Pagtitiis sa gitna ng paghihirap"] },
    { kind: "heading", runs: [{"text":"2. Bakit mo nais itong gawan ng isang tula?","bold":true}] },
    { kind: "paragraph", runs: ["Tukuyin ang dahilan kung bakit mahalagang isulat ang napiling paksa. Isipin kung anong mensahe o aral ang nais mong ipaabot sa mga mambabasa."] },
    { kind: "paragraph", runs: [{"text":"Halimbawa ng pagpaplano:","bold":true}] },
    { kind: "table", rows: [
      [[{"text":"Gabay","bold":true}],[{"text":"Halimbawa ng sagot","bold":true}]],
      [["Paksa"],["Katapatan sa pag-ibig"]],
      [["Layunin"],["Ipakita ang kahalagahan ng katapatan sa kabila ng pagsubok."]],
      [["Mensahe"],["Ang tunay na pagmamahal ay nangangailangan ng katapatan at paninindigan."]],
      [["Mga salitang gagamitin"],["Pagsinta, pag-ibig, dalamhati, paninindigan"]],
    ] },
  ],
  pagsulat: [
    { kind: "heading", runs: [{"text":"B. Habang Sumusulat ng Tula","bold":true}] },
    { kind: "paragraph", runs: ["Sa yugtong ito, isinasagawa ang aktuwal na pagsulat. Binubuo ang mga taludtod at saknong batay sa mga ideyang inihanda."] },
    { kind: "paragraph", runs: [{"text":"Mga hakbang at tip:","bold":true}] },
    { kind: "heading", runs: [{"text":"Hakbang 1. Bumuo ng malinaw na ideya.","bold":true}] },
    { kind: "bullet", runs: ["Isulat ang mga kaisipang may kaugnayan sa iyong paksa."] },
    { kind: "bullet", runs: ["Tiyaking malinaw ang mensaheng nais ipahayag."] },
    { kind: "bullet", runs: ["Iwasang magsama ng mga ideyang walang kaugnayan sa paksa."] },
    { kind: "paragraph", runs: [{"text":"Halimbawa sa Florante at Laura:","italic":true}," Inilarawan ni Balagtas ang kagubatan upang maipakita ang kalagayan at paghihirap ni Florante."] },
    { kind: "heading", runs: [{"text":"Hakbang 2. Pumili ng angkop na mga salita.","bold":true}] },
    { kind: "paragraph", runs: ["Gumamit ng mga salitang madaling maunawaan at angkop sa damdaming nais ipahayag."] },
    { kind: "table", rows: [
      [[{"text":"Salita mula sa akda","bold":true}],[{"text":"Kahulugan","bold":true}]],
      [["Mapanglaw"],["Malungkot o malagim"]],
      [["Hinagpis"],["Matinding kalungkutan"]],
      [["Dalamhati"],["Matinding lungkot"]],
      [["Pagsinta"],["Pag-ibig"]],
      [["Nakalulunos"],["Nakaaawa"]],
      [["Kahabag-habag"],["Lubhang kaawa-awa"]],
      [["Kariktan"],["Kagandahan"]],
    ] },
    { kind: "paragraph", runs: [{"text":"Tip:","bold":true}," Huwag piliting gumamit ng malalalim na salita. Tiyaking alam mo ang kahulugan at wastong gamit ng mga ito."] },
    { kind: "heading", runs: [{"text":"Hakbang 3. Ayusin ang pagkakasunod-sunod ng mga ideya.","bold":true}] },
    { kind: "paragraph", runs: ["Maaaring gamitin ang sumusunod na estruktura:"] },
    { kind: "bullet", runs: [{"text":"Simula:","bold":true}," Ipakilala ang paksa o sitwasyon."] },
    { kind: "bullet", runs: [{"text":"Gitna:","bold":true}," Palawakin ang ideya sa pamamagitan ng paglalarawan at pagpapahayag ng damdamin."] },
    { kind: "bullet", runs: [{"text":"Wakas:","bold":true}," Ibigay ang mensahe o aral na nais iparating."] },
    { kind: "paragraph", runs: ["Makikita ang ganitong pag-unlad ng mga pangyayari sa ",{"text":"Florante at Laura","italic":true},", na isang tulang pasalaysay."] },
    { kind: "paragraph", runs: ["Department of Education+1"] },
    { kind: "heading", runs: [{"text":"Hakbang 4. Gamitin ang mga elemento ng tula.","bold":true}] },
    { kind: "paragraph", runs: ["Isaalang-alang ang sukat, tugma, kariktan, at talinghaga upang maging maayos at masining ang pagkakabuo ng tula."] },
    { kind: "heading", runs: [{"text":"Hakbang 5. Gumamit ng tayutay at paglalarawan.","bold":true}] },
    { kind: "paragraph", runs: ["Batay sa modyul ng National Library of the Philippines, kabilang sa mga paraan ng pagpapaganda ng tula ang paggamit ng mga tayutay tulad ng pagtutulad, pagwawangis, pagmamalabis, at pagsasatao."] },
    { kind: "heading", runs: [{"text":"Hakbang 6. Tapusin ang unang burador.","bold":true}] },
    { kind: "paragraph", runs: ["Isulat muna ang kabuuan ng iyong tula. Hindi kailangang maging perpekto agad ang unang bersiyon dahil maaari pa itong baguhin sa yugto ng rebisyon."] },
  ],
  rebisyon: [
    { kind: "heading", runs: [{"text":"C. Pagkatapos Magsulat: Rebisyon","bold":true}] },
    { kind: "paragraph", runs: ["Ang ",{"text":"rebisyon","bold":true}," ay muling pagbasa, pagsusuri, at pagbabago sa isinulat upang mapabuti ang nilalaman, pagkakaugnay ng mga ideya, at paraan ng pagpapahayag."] },
    { kind: "paragraph", runs: ["Ayon sa mga gabay ng DepEd sa proseso ng pagsulat, mahalaga ang pagrerebisa ng burador at paghingi ng mungkahi mula sa guro o kamag-aral upang higit na mapahusay ang isang sulatin."] },
    { kind: "paragraph", runs: ["Department of Education+1"] },
    { kind: "paragraph", runs: [{"text":"Mga dapat suriin:","bold":true}] },
    { kind: "table", rows: [
      [[{"text":"Bahaging susuriin","bold":true}],[{"text":"Mga gabay na tanong","bold":true}]],
      [["Nilalaman"],["Malinaw ba ang paksa at mensahe?"]],
      [["Mga salita"],["Angkop at tama ba ang mga salitang ginamit?"]],
      [["Pagkakabuo"],["Magkakaugnay ba ang mga taludtod at saknong?"]],
      [["Sukat at tugma"],["Napanatili ba ang napiling sukat at tugmaan?"]],
      [["Kariktan at talinghaga"],["Naging masining at makahulugan ba ang pagpapahayag?"]],
      [["Baybay at bantas"],["Wasto ba ang baybay at paggamit ng bantas?"]],
    ] },
    { kind: "paragraph", runs: [{"text":"Halimbawa mula sa Florante at Laura:","bold":true}] },
    { kind: "paragraph", runs: ["Balikan ang taludtod:"] },
    { kind: "paragraph", runs: [{"text":"Sa isang madilim gubat na mapanglaw.","italic":true}] },
    { kind: "paragraph", runs: ["Sa halip na baguhin agad ang taludtod, suriin muna kung wasto ang mga salita, bilang ng pantig, at mensaheng ipinahahayag nito. Ipinakikita nito na ang rebisyon ay hindi palaging nangangahulugang kailangang palitan ang lahat ng isinulat."] },
  ],
  paalala: [
    { kind: "heading", runs: [{"text":"IV. Mga Dapat Tandaan sa Pagsulat ng Tula","bold":true}] },
    { kind: "bullet", runs: ["Magkaroon ng malinaw na paksa at layunin."] },
    { kind: "bullet", runs: ["Pumili ng mga salitang angkop sa mensaheng nais ipahayag."] },
    { kind: "bullet", runs: ["Tiyaking magkakaugnay ang mga ideya."] },
    { kind: "bullet", runs: ["Isaalang-alang ang mga elemento ng tula."] },
    { kind: "bullet", runs: ["Gumamit ng tayutay at paglalarawan kung kinakailangan."] },
    { kind: "bullet", runs: ["Basahin nang malakas ang iyong isinulat upang masuri ang daloy at tunog."] },
    { kind: "bullet", runs: ["Huwag kalimutang rebisahin ang unang burador."] },
    { kind: "bullet", runs: ["Tiyaking tama ang baybay at kahulugan ng mga salitang ginamit."] },
  ],
  sanggunian: [
    { kind: "paragraph", runs: ["Balagtas, F. (2005). ",{"text":"Florante at Laura","italic":true},". Project Gutenberg."," ",{"text":"https://www.gutenberg.org/ebooks/15845","url":"https://www.gutenberg.org/ebooks/15845?utm_source=chatgpt.com"}] },
    { kind: "paragraph", runs: ["Department of Education. (2015, January 9). ",{"text":"EASE modyul 1: Pagsusuri batay sa elemento ng tula at paraan ng paglalahad","italic":true},". DepEd Learning Portal."," ",{"text":"https://lrmds.deped.gov.ph/detail/6888","url":"https://lrmds.deped.gov.ph/detail/6888?utm_source=chatgpt.com"}] },
    { kind: "paragraph", runs: ["Department of Education. (2016). ",{"text":"K to 12 basic education curriculum: Senior high school academic track—Creative writing/Malikhaing pagsulat","italic":true},"."," ",{"text":"https://www.deped.gov.ph/wp-content/uploads/2019/01/Malikhaing-Pagsulat.pdf","url":"https://www.deped.gov.ph/wp-content/uploads/2019/01/Malikhaing-Pagsulat.pdf?utm_source=chatgpt.com"}] },
    { kind: "paragraph", runs: ["Department of Education. (2022, January 12). ",{"text":"Malikhaing pagsulat","italic":true},". DepEd Learning Portal."," ",{"text":"https://lrmds.deped.gov.ph/detail/18997","url":"https://lrmds.deped.gov.ph/detail/18997?utm_source=chatgpt.com"}] },
    { kind: "paragraph", runs: ["Komisyon sa Wikang Filipino. (2014). ",{"text":"Manwal sa masinop na pagsulat","italic":true},"."," ",{"text":"https://kwf.gov.ph/wp-content/uploads/MMP_Full.pdf","url":"https://kwf.gov.ph/wp-content/uploads/MMP_Full.pdf?utm_source=chatgpt.com"}] },
    { kind: "paragraph", runs: ["Yahin, E. A. (2022, January 12). ",{"text":"Malikhaing pagsulat","italic":true}," [Activity sheet]. Department of Education Learning Resource Management and Development System."," ",{"text":"https://lrmds.deped.gov.ph/detail/18997","url":"https://lrmds.deped.gov.ph/detail/18997?utm_source=chatgpt.com"}] },
  ],
} satisfies Record<string, LessonBlock[]>;

type SectionId = keyof typeof documentSections;

const stanzasPerPage = 8;

export const lessonCatalog = {
  "aralin-1": {
    title: "Aralin 1 - Kahulugan ng Tula",
    pages: [readLessonSections(["kahulugan", "saknong"])],
  },
  "aralin-2": {
    title: "Aralin 2 - Mga Elemento ng Tula",
    pages: ([
      ["elemento", "sukat", "tugma"],
      ["kariktan", "talinghaga"],
      ["pagsusuri"],
      ["paghahanda"],
      ["pagsulat"],
      ["rebisyon"],
      ["paalala"],
    ] satisfies SectionId[][]).map(readLessonSections),
  },
  "florante-at-laura": {
    title: "Florante at Laura (Saknong 1–68)",
    pages: Array.from({ length: Math.ceil(floranteAtLauraStanzas.length / stanzasPerPage) }, (_, page) => {
      const start = page * stanzasPerPage;
      return floranteAtLauraStanzas.slice(start, start + stanzasPerPage)
        .map((stanza): LessonBlock => ({ kind: "paragraph", runs: [stanza] }));
    }),
  },
  sanggunian: {
    title: "V. Mga Sanggunian",
    pages: [readLessonSections(["sanggunian"])],
  },
} satisfies Record<string, { title: string; pages: LessonBlock[][] }>;

export const levelReading: Record<string, { lessonId: keyof typeof lessonCatalog; sections: SectionId[] }> = {
  "tula-kahulugan": { lessonId: "aralin-1", sections: ["kahulugan"] },
  "tula-balagtas": { lessonId: "aralin-1", sections: ["saknong"] },
  "tula-sukat-tugma": { lessonId: "aralin-2", sections: ["elemento", "sukat", "tugma"] },
  "tula-anyo": { lessonId: "aralin-2", sections: ["sukat"] },
  "tula-kariktan": { lessonId: "aralin-2", sections: ["kariktan"] },
  "tula-pagsusuri": { lessonId: "aralin-2", sections: ["pagsusuri"] },
  "tula-talinghaga": { lessonId: "aralin-2", sections: ["talinghaga"] },
  "tula-paghahanda": { lessonId: "aralin-2", sections: ["paghahanda"] },
  "tula-burador": { lessonId: "aralin-2", sections: ["pagsulat"] },
  "tula-rebisyon": { lessonId: "aralin-2", sections: ["rebisyon", "paalala"] },
};

export function readLessonSections(sections: SectionId[]): LessonBlock[] {
  return sections.flatMap<LessonBlock>((id) => documentSections[id]);
}

export function lessonPlainText(sections: SectionId[]) {
  const line = (runs: LessonRun[]) => runs.map((run) => typeof run === "string" ? run : run.text).join("");
  return readLessonSections(sections).map((block) =>
    block.kind === "table" ? block.rows.map((row) => row.map(line).join("\t")).join("\n") : line(block.runs)
  ).join("\n");
}
