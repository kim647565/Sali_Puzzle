import { useState } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "../src/components/Screen";
import { ScreenHeader } from "../src/components/ScreenHeader";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { gameLabels, guideSteps } from "../src/data/gameGuide";
import { useAppStore } from "../src/store";
import { colors, surface } from "../src/theme";

export default function HowToPlay() {
  const [step, setStep] = useState(0);
  const [start, setStart] = useState(false);
  const [demo, setDemo] = useState<"idle" | "again" | "found">("idle");
  const last = step === guideSteps.length - 1;
  const info = guideSteps[step];

  function finish() {
    useAppStore.getState().setPreference("tutorialSeen", true);
    if (router.canGoBack()) router.back();
    else router.replace("/home");
  }

  return <Screen background={puzzle.paper} footer={
    <PuzzleButton onPress={last ? finish : () => setStep(step + 1)}>{last ? "Tapusin" : "Susunod"}</PuzzleButton>
  }>
    <ScreenHeader title={gameLabels.guide} back={() => router.canGoBack() ? router.back() : router.replace("/home")} />
    <PuzzleProgress count={step + 1} total={guideSteps.length} label="hakbang" />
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
    {step > 0 && <PuzzleButton quiet onPress={() => setStep(step - 1)}>Nakaraan</PuzzleButton>}
    {!last && <PuzzleButton quiet onPress={finish}>Laktawan ang Gabay</PuzzleButton>}
  </Screen>;
}

const styles = StyleSheet.create({
  lesson: { padding: 17, gap: 10, borderRadius: 21, backgroundColor: puzzle.sunshine, borderBottomWidth: 5, borderBottomColor: colors.yellowEdge },
  demo: { gap: 8, paddingTop: 6 },
  letters: { flexDirection: "row", gap: 6 },
  letter: { ...surface, minHeight: 48, flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  selected: { backgroundColor: puzzle.lilac, borderColor: puzzle.grape, borderWidth: 2 },
  found: { backgroundColor: puzzle.grape, borderColor: puzzle.grape, borderBottomColor: puzzle.ink },
  foundText: { color: puzzle.white },
});
