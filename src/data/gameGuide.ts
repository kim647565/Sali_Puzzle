// Player-facing terms and tutorial copy from the APP REQUIREMENTS document.
export const gameLabels = {
  guide: "Gabay sa Paglalaro",
  crossword: "Palaisipang Krosword",
  wordBank: "Talaan ng mga Salita",
  checkAnswer: "Suriin ang Sagot",
  results: "Tingnan ang mga Resulta",
  viewRecords: "Tingnan ang Talaan ng mga Resulta",
  records: "Talaan ng mga Resulta",
  accuracy: "Katumpakan ng mga Sagot",
  levelCompleted: "Natapos mo na ang antas!",
  retry: "Subukan mong muli!",
  congrats: "Binabati kita!",
  perfect: "Perpektong Iskor!",
} as const;

export const guideSteps = [
  {
    title: "HAKBANG 1: Magsimula sa Aralin",
    icon: "book-outline",
    description: "Pumili ng antas na maaari nang laruin. Basahing mabuti ang aralin at bigyang-pansin ang mahahalagang salita. Tandaan ang mga salitang matututuhan dahil ang mga ito rin ang makikita sa dalawang palaisipang sasagutan.",
  },
  {
    title: "HAKBANG 2: Hanapin ang Nakatagong Salita",
    icon: "search-outline",
    description: "Pindutin ang salita sa talaan para makita ang kahulugan. Igalaw ang iyong daliri sa mga titik nang tuwid, pahalang o pababa, upang mabuo ang nakatagong salita. Sa katamtaman at mahirap na antas, maaari ring hanapin ang mga salita nang pahilis. Piliin ang magkakasunod na titik na bumubuo sa salitang hinahanap.",
  },
  {
    title: "HAKBANG 3: Suriin ang Iyong mga Sagot",
    icon: "checkmark-circle-outline",
    description: "Mananatiling nakakulay ang mga salitang matagumpay mong nahanap. Bawat salitang matutukoy ay katumbas ng 100 puntos. Kung nahihirapan kang hanapin ang isang salita, pindutin ang Pahiwatig upang makita ang unang titik nito.",
  },
  {
    title: "HAKBANG 4: Sagutan ang Palaisipang Krosword",
    icon: "grid-outline",
    description: "Pumili ng pahiwatig na sasagutan nang pahalang o pababa. I-type ang iyong sagot o pindutin ang salita sa talaan at piliin ang “Gamitin bilang sagot”. Pagkatapos, pindutin ang Suriin ang Sagot upang malaman kung tama ang iyong inilagay. Bawat wastong sagot ay katumbas ng 100 puntos. Ang mga titik ng iyong sagot ay magsisilbi ring bahagi ng mga sagot sa iba pang pahiwatig na nagtatagpo rito.",
  },
  {
    title: "HAKBANG 5: Buksan ang Susunod na Antas",
    icon: "star-outline",
    description: "Kumpletuhin ang dalawang palaisipan at pindutin ang Tingnan ang mga Resulta. Ang iyong nakuhang puntos, mga bituin, at katumpakan ng iyong mga sagot ay maitatala sa Talaan ng mga Resulta. Kapag natapos ang dalawang palaisipan, mabubuksan ang susunod na antas.",
  },
] as const;
