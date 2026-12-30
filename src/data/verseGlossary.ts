// Keep the printed spelling in the poem, including contractions and accents.
const meanings: Record<string, string> = {
  sa: "Tumutukoy sa lugar o bagay na pinag-uusapan.", isang: "Isa lamang.",
  madilim: "Kulang sa liwanag.", gubat: "Lugar na maraming punongkahoy.",
  na: "Nag-uugnay sa salitang naglalarawan at sa inilalarawan nito.",
  dawag: "Masukal at matinik na halaman.", matinik: "Maraming tinik.",
  ay: "Nag-uugnay sa paksa at sa sinasabi tungkol dito.", walang: "Hindi nagtataglay ng anuman.",
  pagitan: "Puwang sa gitna ng dalawang bagay.", halos: "Malapit nang lubusang mangyari.",
  naghihirap: "Nahihirapan o nagdurusa.", ang: "Pananda ng paksa o tinutukoy na bagay.",
  kay: "Panandang ginagamit bago ang pangalan ng tao.", febong: "Tumutukoy kay Febo, ang diyos ng araw.",
  silang: "Pagsikat o paglitaw ng araw.", dumalaw: "Pumunta o makarating sa isang lugar.",
  loob: "Bahaging nasa gitna o kalooban.", lubhang: "Napaka o sobra.", masukal: "Siksik sa mga halaman.",
  malaking: "May laki o lawak na higit sa karaniwan.", kahoy: "Puno o punongkahoy sa saknong.",
  inihahandog: "Iniaalay o ibinibigay.", pawang: "Puro o lahat.", dalamhati: "Malalim na lungkot.",
  kahapisat: "Pinaikling anyo ng “kahapisan at”. Ang kahapisan ay matinding kalungkutan.",
  lungkot: "Damdamin ng kawalan ng saya.", huni: "Tunog o awit ng ibon.", pa: "Nagpapahiwatig ng karagdagan.",
  ng: "Panandang nag-uugnay ng mga salita, gaya ng huni at ibon.", ibon: "Hayop na may balahibo at pakpak.",
  lalong: "Higit pa.", matimpit: "Mahinahon at may pagpipigil.", nagsasayang: "Nagpapakasaya.",
  mga: "Pananda na higit sa isa ang tinutukoy.", bulaklak: "Bahagi ng halaman na karaniwang may talulot.",
  nagtayong: "Nakatindig o nakatayo.", pinakapamuting: "Nagsisilbing palamuti.",
  nagungos: "Umuusli o nakaungos.", dahon: "Bahagi ng halaman na karaniwang luntian.",
  kulay: "Katangiang nakikita gaya ng pula o itim.", luksa: "Pagdadalamhati dahil sa pagkamatay.",
  at: "Nagdurugtong ng mga salita o kaisipan.", nakikiayon: "Nakikibagay o umaangkop.",
  nakaliliyong: "Nagdudulot ng pagkahilo.", amoy: "Bagay na naaamoy ng ilong.",
  baguntaong: "Binatang nasa kabataan.", basal: "Dalisay o likas.", anyot: "Anyo at. Ang anyo ay hitsura.",
  tindig: "Tikas o paraan ng pagtayo.", kahit: "Sa kabila ng isang kalagayan.", natatali: "Nakagapos.",
  kamay: "Bahagi ng katawan na ginagamit sa paghawak.", paat: "Paa at. Ang paa ay ginagamit sa paglakad.",
  leeg: "Bahagi ng katawan na nagdurugtong sa ulo at katawan.", kundi: "Kung hindi.",
  si: "Pananda bago ang pangalan ng isang tao.", narcisoy: "Narciso ay. Si Narciso ay binatang kilala sa kagandahan sa mitolohiya.",
  tunay: "Totoo o talagang gayon.", mukhay: "Mukha ay. Ang mukha ay harapang bahagi ng ulo.",
  sumisilang: "Lumilitaw o nagliliwanag.", gittna: "Gitna o kalagitnaan.", sakit: "Kirot o pagdurusa.",
  kaliluhat: "Kaliluhan at. Ang kaliluhan ay pagtataksil.", sama: "Kasamaan o paggawa ng mali.",
  uloy: "Ulo ay. Ang pagtataas ng ulo rito ay nagpapahiwatig ng paghahari.", nagtayo: "Nag-angat o nagtaas.",
  kabaitay: "Kabaitan ay. Ang kabaitan ay pagiging mabuti.", kimit: "Kimî at. Ang kimî ay mahiyain o nag-aatubili.",
  nakayuko: "Nakababa ang ulo.", santong: "Banal o marangal.", katuwiray: "Katuwiran ay. Ang katuwiran ay kung ano ang makatarungan.",
  hapo: "Pagod na pagod.", luha: "Patak ng tubig mula sa mata kapag umiiyak.",
  lamang: "Wala nang iba.", pinatutulo: "Hinahayaang pumatak.",
};

export function verseMeaning(word: string, target: { word: string; definition: string; context: string }) {
  const token = word.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
  return token === target.word.toLowerCase() ? target.context || target.definition : meanings[token];
}
