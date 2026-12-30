import { useState } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { LetterTiles } from "../src/components/LetterTiles";
import { PinInput } from "../src/components/PinInput";
import { PuzzleButton, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { Screen } from "../src/components/Screen";
import { Forgot } from "../src/components/Account";
import { validPin,pinError } from "../src/profilePins";
import { useAppStore } from "../src/store";
import { colors, surface } from "../src/theme";

export default function Login() {
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [student, setStudent] = useState("");
  const [studentNeedsPin, setStudentNeedsPin] = useState(false);
  const [nickname, setNickname] = useState("");
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const players = useAppStore((state) => state.players);
  const active = useAppStore((state) => state.player);
  const teacher = useAppStore((state) => state.teacher);
  const teacherConfigured = useAppStore((state) => state.teacherConfigured);
  const ready = useAppStore((state) => state.ready);
  const existing = players.find(({ id }) => id === student);
  const creatingPin = role === "teacher" ? !teacherConfigured : !existing || studentNeedsPin;
  const requiresTeacher = role === "student" && !!existing && studentNeedsPin && teacherConfigured;

  function clearPin() {
    setPin("");
    setConfirmation("");
    setError("");
  }

  function chooseStudent(id: string) {
    clearPin();
    try {
      setStudentNeedsPin(!!id && !useAppStore.getState().studentHasPin(id));
      setStudent(id);
    } catch {
      setError("Hindi mabasa ang PIN sa aparatong ito. Subukan muli.");
    }
  }

  function enter() {
    if (!ready || requiresTeacher) return;
    if (role === "student" && !existing && !nickname.trim()) {
      setError("Ilagay ang palayaw mo para makapagsimula.");
      return;
    }
    if (!validPin(pin)) {
      setError("Gumamit ng anim na numero para sa PIN.");
      return;
    }
    if (creatingPin && confirmation !== pin) {
      clearPin();
      setError("Magkaiba ang dalawang PIN. Ilagay muli ang kumpirmasyon.");
      return;
    }
    clearPin();
    const store = useAppStore.getState();
    try {
      if (role === "teacher") {
        if (!store.enterTeacher(pin, !teacherConfigured)) {
          setError(pinError(""));
          return;
        }
        router.dismissTo("/teacher");
      } else {
        const signedIn = existing ? store.setPlayer(existing.id, pin) : store.createPlayer(nickname, pin);
        if (!signedIn) {
          setError(existing ? pinError(existing.id) : "May gumagamit na ng palayaw na ito. Pumili ng ibang palayaw.");
          return;
        }
        router.dismissTo("/home");
      }
    } catch {
      setError("Hindi nabuksan o na-save ang profile. Subukan muli.");
    }
  }

  return <Screen background={puzzle.paper}>
    <View style={styles.welcome}>
      <LetterTiles word="SALI" />
      <Text accessibilityRole="header" style={[puzzleText.title, styles.welcomeText]}>Sali Puzzle</Text>
    </View>
    <View style={styles.roles}>
      {(["student", "teacher"] as const).map((item) => <View key={item} style={styles.role}>
        <PuzzleButton quiet={item !== role} onPress={() => { setRole(item); clearPin(); }}>
          {item === "student" ? "Mag-aaral" : "Guro"}
        </PuzzleButton>
      </View>)}
    </View>
    {role === "student" && players.length > 0 && <View style={styles.list}>
      <Text accessibilityRole="header" style={puzzleText.heading}>Pumili ng Mag-aaral</Text>
      {players.map((player) => <Pressable key={player.id} accessibilityRole="button"
        accessibilityState={{ selected: player.id === student }} onPress={() => chooseStudent(player.id)}
        style={[styles.player, player.id === student && styles.selected]}>
        <Text style={[puzzleText.label, styles.name]}>{player.nickname}</Text>
        <Ionicons name={player.id === student ? "checkmark-circle" : "chevron-forward"} size={20} color={puzzle.grape} />
      </Pressable>)}
      {existing && <PuzzleButton quiet onPress={() => chooseStudent("")}>Gumawa ng Bagong Profile</PuzzleButton>}
    </View>}
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={puzzleText.heading}>
        {role === "teacher" ? teacherConfigured ? "Pagpasok ng Guro" : "Gumawa ng Account ng Guro" : existing?.nickname ?? "Bagong Mag-aaral"}
      </Text>
      {role === "teacher" && !teacherConfigured &&
        <Text style={puzzleText.body}>Ang guro ang magtatakda ng PIN ng account para makita ang mga tala ng klase sa aparatong ito.</Text>}
      {role === "student" && !existing && <TextInput accessibilityLabel="Palayaw" placeholder="Ilagay ang palayaw"
        style={styles.input} value={nickname} maxLength={24} autoCapitalize="words"
        onChangeText={(value) => { setNickname(value); setError(""); }} />}
      {requiresTeacher
        ? <Text style={puzzleText.body}>Hilingin sa guro na magtakda ng PIN para sa dati mong account.</Text>
        : <>
          <PinInput label={creatingPin ? "Bagong 6-digit PIN" : "6-digit PIN"} value={pin}
            onChange={(value) => { setPin(value); setError(""); }} onSubmit={creatingPin ? undefined : enter} />
          {!creatingPin && <Forgot key={role+student} teacher={role==="teacher"} clear={clearPin}/>}
          {creatingPin && <PinInput label="Kumpirmahin ang PIN" value={confirmation}
            onChange={(value) => { setConfirmation(value); setError(""); }} onSubmit={enter} />}
          <PuzzleButton onPress={enter} disabled={!ready}>{creatingPin ? "I-save ang Account" : "Pumasok"}</PuzzleButton>
        </>}
      {error !== "" && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </View>
    {(active || teacher) && <PuzzleButton quiet onPress={() => router.dismissTo(teacher ? "/teacher" : "/home")}>Bumalik</PuzzleButton>}
  </Screen>;
}

const styles = StyleSheet.create({
  welcome: { backgroundColor: puzzle.grape, borderRadius: 25, padding: 20, gap: 6, alignItems: "center", borderBottomWidth: 6, borderBottomColor: puzzle.ink },
  welcomeText: { color: puzzle.white, textAlign: "center" },
  roles: { flexDirection: "row", gap: 8 },
  role: { flex: 1 },
  list: { gap: 7 },
  player: { ...surface, minHeight: 49, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 8, borderRadius: 13 },
  selected: { backgroundColor: puzzle.mint, borderColor: puzzle.mint, borderBottomColor: colors.leafEdge },
  name: { flex: 1 },
  panel: { ...surface, padding: 15, gap: 11 },
  input: { ...puzzleText.body, backgroundColor: puzzle.paper, borderWidth: 2, borderColor: puzzle.lilac, borderRadius: 13, minHeight: 52, padding: 11 },
  error: { ...puzzleText.body, backgroundColor: puzzle.blush, borderRadius: 10, padding: 9, color: puzzle.error },
});
