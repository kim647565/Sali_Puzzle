import { useState } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "../src/components/Screen";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { useAppStore } from "../src/store";

const steps = [
  { title: "Magsimula sa Aralin", icon: "book-outline", description: "Pumili ng yugtong maaari nang laruin. Basahin ang aralin at tandaan ang mahahalagang salita. Magagamit mo ang mga ito sa dalawang palaisipan." },
  { title: "Hanapin ang Nakatagong Salita", icon: "search-outline", description: "Ihagod ang daliri nang pahalang o pababa. Sa katamtaman at mahirap na yugto, maaari ring pahilis. Subukang pindutin ang una at huling titik ng TULA sa ibaba." },
  { title: "Suriin ang Napiling Salita", icon: "checkmark-circle-outline", description: "Mananatiling may kulay ang mga salitang nahanap mo. Bawat isa ay may 100 puntos. Piliin ang Pahiwatig para makita ang unang titik ng isang salita." },
  { title: "Sagutan ang Pahalang-Pababa", icon: "grid-outline", description: "Pumili ng tanong na pahalang o pababa. I-type ang sagot o piliin ito sa mga salita, saka pindutin ang Suriin ang Sagot. May 100 puntos ang bawat tamang sagot. Ang titik sa pinagtagpuan ay kasama sa dalawang sagot." },
  { title: "Buksan ang Susunod na Yugto", icon: "star-outline", description: "Tapusin ang dalawang palaisipan at piliin ang Tingnan ang Resulta. Makikita sa Mga Tala ang mga puntos, bituin at bahagdan ng tamang sagot. Maaari mo nang laruin ang susunod na yugto." },
] as const;

export default function HowToPlay() {
  const [step, setStep] = useState(0);
  const [start, setStart] = useState(false);
  const [demo, setDemo] = useState<"idle" | "again" | "found">("idle");
  const last = step === steps.length - 1;
  const info = steps[step];

  function finish() {
    useAppStore.getState().setPreference("tutorialSeen", true);
    if (router.canGoBack()) router.back();
    else router.replace("/home");
  }

  return <Screen background={puzzle.paper}>
    <Text accessibilityRole="header" style={puzzleText.title}>Paano Maglaro</Text>
    <PuzzleProgress count={step + 1} total={steps.length} label="hakbang" />
    <View style={styles.lesson}>
      <Ionicons name={info.icon} color={puzzle.grape} size={32} />
      <Text style={puzzleText.heading}>{info.title}</Text>
      <Text style={puzzleText.body}>{info.description}</Text>
      {step === 1 && <View style={styles.demo}>
        <View style={styles.letters}>
          {["T", "U", "L", "A", "K"].map((letter, index) => <Pressable key={letter} accessibilityRole="button" accessibilityState={{ selected: (start && index === 0) || (demo === "found" && index < 4) }} onPress={() => {
            if (index === 0) {
              setStart(true);
              setDemo("idle");
            } else {
              setDemo(index === 3 && start ? "found" : "again");
              setStart(false);
            }
          }} style={[styles.letter, start && index === 0 && styles.selected, demo === "found" && index < 4 && styles.found]}>
            <Text style={[puzzleText.heading, demo === "found" && index < 4 && styles.foundText]}>{letter}</Text>
          </Pressable>)}
        </View>
        <Text accessibilityLiveRegion="polite" style={puzzleText.label}>{demo === "found" ? "Nahanap mo ang TULA!" : demo === "again" ? "Pindutin ang T at pagkatapos ay ang A." : start ? "Napili ang T. Pindutin ang A para matapos." : "Pindutin ang T para magsimula."}</Text>
      </View>}
    </View>
    <PuzzleButton onPress={last ? finish : () => setStep(step + 1)}>{last ? "Tapusin" : "Susunod"}</PuzzleButton>
    {step > 0 && <PuzzleButton quiet onPress={() => setStep(step - 1)}>Bumalik</PuzzleButton>}
    {!last && <PuzzleButton quiet onPress={finish}>Laktawan ang Gabay</PuzzleButton>}
  </Screen>;
}

const styles = StyleSheet.create({
  lesson: { padding: 17, gap: 10, borderRadius: 21, backgroundColor: puzzle.sunshine },
  demo: { gap: 8, paddingTop: 6 },
  letters: { flexDirection: "row", gap: 6 },
  letter: { minHeight: 48, flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: puzzle.paper, borderRadius: 10 },
  selected: { backgroundColor: puzzle.lilac, borderColor: puzzle.grape, borderWidth: 2 },
  found: { backgroundColor: puzzle.grape },
  foundText: { color: puzzle.white },
});
