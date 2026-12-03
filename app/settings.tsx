import { router } from "expo-router";
import Constants from "expo-constants";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { HubLink, HubScreen } from "../src/components/HubScreen";
import { puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { getLevel } from "../src/data/levels";
import { gameLabels } from "../src/data/gameGuide";
import { Preferences } from "../src/preferences";
import { useAppStore } from "../src/store";
import { colors, surface } from "../src/theme";

const controls = [
  { key: "soundEffects", label: "Tunog ng sagot", description: "Magpatunog kapag may tama o maling sagot." },
  { key: "backgroundMusic", label: "Musika habang naglalaro", description: "Magpatugtog habang sumasagot sa mga palaisipan." },
  { key: "haptics", label: "Pagyanig", description: "Payanigin nang sandali ang aparato kapag sinusuri ang sagot." },
] as const satisfies readonly { key: keyof Preferences; label: string; description: string }[];

export default function Settings() {
  const preferences = useAppStore((state) => state.preferences);
  const player = useAppStore((state) => state.player);
  const round = useAppStore((state) => state.round);
  const active = round && !round.result ? getLevel(round.levelId) : undefined;
  const change = useAppStore((state) => state.setPreference);

  function resetPuzzle() {
    if (!active) return;
    Alert.alert("Uulitin ang palaisipan?", `Ulitin ang ${active.title} mula sa simula. Mananatili ang mga puntos ng mga natapos na laro.`, [
      { text: "Kanselahin", style: "cancel" },
      { text: "Ulitin ang Palaisipan", style: "destructive", onPress: () => useAppStore.getState().resetRound() },
    ]);
  }

  function resetProgress() {
    if (!player) return;
    Alert.alert("Buburahin ang mga tala ng manlalaro?", `Burahin sa aparatong ito ang mga naitalang laro at puntos ni ${player.nickname}.`, [
      { text: "Kanselahin", style: "cancel" },
      { text: "Burahin ang mga Tala", style: "destructive", onPress: () => useAppStore.getState().resetProgress() },
    ]);
  }

  return <HubScreen active="settings">
    <Text accessibilityRole="header" style={puzzleText.title}>Mga Ayos</Text>
    {player && <View style={styles.profile}>
      <HubLink icon="person" tint={puzzle.sunshine} label={player.nickname} detail="Magpalit ng manlalaro" onPress={() => router.push("/login")} />
    </View>}
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={puzzleText.heading}>Tunog at Pagyanig</Text>
      {controls.map(({ key, label, description }) => (
        <View style={styles.row} key={key}>
          <View style={styles.copy}><Text style={puzzleText.label}>{label}</Text><Text style={puzzleText.body}>{description}</Text></View>
          <Switch accessibilityLabel={label} disabled={!player} value={preferences[key]} onValueChange={(value) => change(key, value)} trackColor={{ true: puzzle.grape, false: puzzle.lilac }} />
        </View>
      ))}
    </View>
    <View>
      <Text accessibilityRole="header" style={puzzleText.heading}>Mga Pagpipilian</Text>
      <HubLink icon="help-buoy-outline" tint={puzzle.mint} label={gameLabels.guide} onPress={() => router.push("/how-to-play")} />
      {!player && <HubLink icon="people-outline" label="Pumili ng Manlalaro" onPress={() => router.push("/login")} />}
      {active && <HubLink icon="refresh-outline" tint={puzzle.blush} label="Ulitin ang Kasalukuyang Palaisipan" onPress={resetPuzzle} />}
      {player && <HubLink icon="trash-outline" tint={puzzle.blush} label="Burahin ang mga Tala ng Manlalaro" onPress={resetProgress} />}
      {player && <HubLink icon="log-out-outline" label="Lumabas sa Account" onPress={() => {
        useAppStore.getState().signOut();
        router.dismissTo("/login");
      }} />}
    </View>
    <View style={styles.panel}>
      <Text style={puzzleText.heading}>Tungkol sa Sali Puzzle</Text>
      <Text style={puzzleText.body}>Maglaro ng mga palaisipang hango sa aralin at tingnan ang mga natapos mo kahit walang internet.</Text>
      <Text style={puzzleText.label}>Bersiyon {Constants.expoConfig?.version ?? "1.0.0"}</Text>
    </View>
  </HubScreen>;
}

const styles = StyleSheet.create({
  profile: { backgroundColor: puzzle.mint, borderRadius: 20, borderBottomWidth: 4, borderBottomColor: colors.leafEdge, paddingHorizontal: 11 },
  panel: { ...surface, padding: 16, gap: 9 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  copy: { flex: 1, gap: 2 },
});
