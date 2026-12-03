import { Redirect, router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Directory } from "expo-file-system";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { HubLink } from "../src/components/HubScreen";
import { PinInput } from "../src/components/PinInput";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { Screen } from "../src/components/Screen";
import { getLevel, legacyLevelTitles, levels } from "../src/data/levels";
import { vocabularyStages } from "../src/data/vocabularyActivities";
import type { ClassActivity } from "../src/database";
import { teacherRecordsCsv } from "../src/engines/recordsCsv";
import { validPin } from "../src/profilePins";
import { useAppStore } from "../src/store";
import { colors, surface } from "../src/theme";

const tabs = [
  { id: "overview", label: "Buod", icon: "bar-chart-outline" },
  { id: "students", label: "Mga Mag-aaral", icon: "people-outline" },
  { id: "vocabulary", label: "Talasalitaan", icon: "extension-puzzle-outline" },
] as const;

const levelTitle = (id: string) => getLevel(id)?.title ?? legacyLevelTitles[id] ?? "Dating aralin";

export default function Teacher() {
  const ready = useAppStore((state) => state.ready);
  const teacher = useAppStore((state) => state.teacher);
  const player = useAppStore((state) => state.player);
  const students = useAppStore((state) => state.players);
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("overview");
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const exportInProgress = useRef(false);
  if (!ready) return <Screen><Text>Binubuksan ang mga tala…</Text></Screen>;
  if (!teacher) return <Redirect href={player ? "/home" : "/login"} />;
  const student = students.find(({ id }) => id === selected);
  const store = useAppStore.getState();
  const totals = student || tab === "vocabulary" ? [] : store.studentTotals();
  const classActivity = !student && tab === "overview" ? store.classActivity() : null;
  const vocabularyTotals = !student && tab === "vocabulary" ? store.classVocabulary() : [];

  async function download() {
    if (exportInProgress.current || !useAppStore.getState().teacher) return;
    exportInProgress.current = true;
    setExporting(true);
    setNotice("");
    try {
      const directory = await Directory.pickDirectoryAsync();
      const active = useAppStore.getState();
      if (!active.teacher) return;
      const reports = (student ? [student] : active.players).flatMap((item) => {
        const report = active.studentReport(item.id);
        return report ? [{ ...item, ...report }] : [];
      });
      if (!reports.length) return;
      const fileName = `salipuzzle-${student ? "mag-aaral" : "buong-klase"}-${Date.now()}.csv`;
      const file = directory.createFile(fileName, "text/csv");
      await file.write(teacherRecordsCsv(reports, levelTitle));
      setNotice(`Nai-save ang ${file.name} sa napiling folder.`);
    } catch (error) {
      const cancelled = error instanceof Error && /cancelled by the user|canceled by the user/i.test(error.message);
      if (!cancelled) setNotice("Hindi nai-save ang CSV. Pumili ng folder na maaaring sulatan at subukan muli.");
    } finally {
      exportInProgress.current = false;
      setExporting(false);
    }
  }

  return <Screen background={puzzle.paper}>
    <View style={styles.masthead}>
      <View style={styles.mastheadTop}>
        <View style={styles.mastheadCopy}>
          <Text accessibilityRole="header" style={[puzzleText.title, styles.onDark]}>Talaan ng Guro</Text>
          {!student && <Text style={[puzzleText.body, styles.onDark]}>{students.length} mag-aaral sa aparatong ito</Text>}
        </View>
        <View style={styles.badge}><Ionicons name={student ? "person" : "school"} size={25} color={puzzle.ink} /></View>
      </View>
      <PuzzleButton sunshine disabled={exporting || students.length === 0} onPress={() => void download()}>
        {exporting ? "Inihahanda ang CSV…" : student ? "I-download ang Tala ng Mag-aaral" : "I-download ang Tala ng Klase"}
      </PuzzleButton>
    </View>
    {notice !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.body}>{notice}</Text>}
    {student
      ? <StudentResults key={student.id} student={student} back={() => { setSelected(""); setNotice(""); }} />
      : <>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {tabs.map(({ id, label, icon }) => <Pressable key={id} accessibilityRole="tab" accessibilityLabel={label}
            accessibilityState={{ selected: tab === id }} onPress={() => { setTab(id); setNotice(""); }}
            style={({ pressed }) => [styles.tab, tab === id && styles.tabActive, pressed && styles.tabPressed]}>
            <Ionicons name={icon} size={20} color={puzzle.grape} />
            <Text style={[puzzleText.label, styles.tabLabel]}>{label}</Text>
          </Pressable>)}
        </View>
        {classActivity && <ClassOverview activity={classActivity}
          studentCount={totals.length} points={totals.reduce((sum, student) => sum + student.points, 0)} />}
        {tab === "students" && <>
          <Text accessibilityRole="header" style={puzzleText.heading}>Mga Mag-aaral</Text>
          {totals.length === 0 ? <Text style={puzzleText.body}>Wala pang nakatalang mag-aaral.</Text> : <View style={styles.card}>
            {totals.map(({ id, nickname, points }) => <HubLink key={id} icon="person-outline" label={nickname}
              detail={`${points.toLocaleString("fil-PH")} kabuuang puntos`} onPress={() => { setSelected(id); setNotice(""); }} />)}
          </View>}
        </>}
        {tab === "vocabulary" && <View style={styles.card}>
          <Text accessibilityRole="header" style={puzzleText.heading}>Mga Laro sa Talasalitaan</Text>
          {vocabularyStages.map((game, index) => {
            const count = vocabularyTotals.find(({ stage }) => stage === index + 1)?.count ?? 0;
            return <View key={game.title} style={styles.vocabularyRow}>
              <View style={styles.badgeSmall}><Ionicons name={game.icon} size={20} color={puzzle.ink} /></View>
              <View style={styles.mastheadCopy}>
                <Text style={puzzleText.label}>{game.title}</Text>
                <Text style={puzzleText.caption}>{count} sa {students.length} mag-aaral ang nakatapos</Text>
              </View>
            </View>;
          })}
        </View>}
      </>}
    <PuzzleButton quiet onPress={() => {
      useAppStore.getState().signOut();
      router.dismissTo("/login");
    }}>Lumabas sa Account</PuzzleButton>
  </Screen>;
}

function ClassOverview({ activity, studentCount, points }: {
  activity: ClassActivity;
  studentCount: number;
  points: number;
}) {
  const { completedGames, studentsWithCompletedGames, completedLevels, vocabularyStagesCompleted, correct, wrong, hints } = activity;
  const submissions = correct + wrong;
  const accuracy = submissions ? `${Math.round(correct * 100 / submissions)}%` : "Wala pang datos";
  const metrics = [
    { label: "Kabuuang puntos", value: points.toLocaleString("fil-PH"), icon: "star" },
    { label: "Natapos na antas ng klase", value: `${completedLevels} sa ${studentCount * levels.length}`, icon: "flag" },
    { label: "Natapos na palaisipan", value: String(completedGames), icon: "extension-puzzle" },
    { label: "Katumpakan ng mga sagot", value: accuracy, icon: "checkmark-circle" },
  ] as const;
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={puzzleText.heading}>Buod ng Buong Klase</Text>
    {studentCount === 0 ? <Text style={puzzleText.body}>Lalabas dito ang buod kapag may nakatalang mag-aaral.</Text> : <>
      <Text style={puzzleText.body}>{studentsWithCompletedGames} sa {studentCount} mag-aaral ang may natapos na palaisipan</Text>
      <View style={styles.metrics}>
        {metrics.map(({ label, value, icon }) => <View key={label} style={styles.metric}>
          <Ionicons name={icon} size={21} color={puzzle.grape} />
          <Text style={puzzleText.heading}>{value}</Text>
          <Text style={puzzleText.caption}>{label}</Text>
        </View>)}
      </View>
      <Text style={puzzleText.caption}>{vocabularyStagesCompleted} sa {studentCount * vocabularyStages.length} gawain sa Talasalitaan ang natapos</Text>
      {completedGames > 0 && <View style={styles.advice}>
        <Text style={puzzleText.label}>Gabay para sa klase</Text>
        <Text style={puzzleText.body}>{classFeedback(wrong, hints, activity.wordHuntMistakes, activity.crosswordMistakes)}</Text>
      </View>}
    </>}
  </View>;
}

function classFeedback(wrong: number, hints: number, wordHunt: number, crossword: number) {
  if (wrong === 0) {
    return hints > 0
      ? "Subukang ipakilala muna ang mga salita at hayaang alalahanin ng klase ang mga ito bago gumamit ng pahiwatig."
      : "Ipagamit sa klase ang mga salitang natutuhan sa sariling pangungusap o maikling taludtod.";
  }
  if (wordHunt + crossword !== wrong || wordHunt === crossword) {
    return "Balikan kasama ng klase ang baybay at kahulugan ng mahahalagang salita bago maglaro muli.";
  }
  return wordHunt > crossword
    ? "Mas marami ang maling sagot sa Hanap-Salita. Magsanay muna sa wastong baybay at pagsunod sa hanay ng mga titik."
    : "Mas marami ang maling sagot sa Krosword. Balikan ang kahulugan ng mga salita at ipagamit ang mga titik na nagtatagpo bilang dagdag na pahiwatig.";
}

function StudentResults({ student, back }: { student: { id: string; nickname: string }; back: () => void }) {
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const store = useAppStore.getState();
  const report = store.studentReport(student.id);
  if (!report) return null;
  const completedAttempts = report.attempts.filter(({ status }) => status === "COMPLETED");
  const needsPin = !store.studentHasPin(student.id);

  function savePin() {
    if (!validPin(pin) || confirmation !== pin) {
      setMessage("Maglagay at magkumpirma ng anim na numerong PIN.");
      return;
    }
    try {
      if (!store.setLegacyStudentPin(student.id, pin)) return;
      setPin("");
      setConfirmation("");
      setMessage("Na-save ang PIN ng mag-aaral.");
    } catch {
      setMessage("Hindi na-save ang PIN. Subukan muli.");
    }
  }

  return <>
    <PuzzleButton quiet onPress={back}>Bumalik sa mga Mag-aaral</PuzzleButton>
    <View style={styles.summary}>
      <Text accessibilityRole="header" style={puzzleText.heading}>{student.nickname}</Text>
      <Text style={puzzleText.title}>{report.points.toLocaleString("fil-PH")} puntos</Text>
      <PuzzleProgress count={report.completedLevels} total={levels.length} label="natapos na antas" />
      <Text style={puzzleText.body}>{report.vocabularyCompleted.length} sa {vocabularyStages.length} laro sa Talasalitaan ang natapos</Text>
    </View>
    {needsPin && <View style={styles.card}>
      <Text style={puzzleText.heading}>Magtakda ng PIN para sa dating profile</Text>
      <PinInput label="Bagong PIN ng mag-aaral" value={pin} onChange={setPin} />
      <PinInput label="Kumpirmahin ang PIN ng mag-aaral" value={confirmation} onChange={setConfirmation} />
      <PuzzleButton onPress={savePin}>I-save ang PIN</PuzzleButton>
    </View>}
    {message !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.body}>{message}</Text>}
    <View style={styles.card}>
      <Text accessibilityRole="header" style={puzzleText.heading}>Talasalitaan</Text>
      {vocabularyStages.map((game, index) => <View key={game.title} style={styles.studentGame}>
        <Text style={puzzleText.label}>{game.title}</Text>
        <Text style={puzzleText.caption}>{report.vocabularyCompleted.some(({ stage }) => stage === index + 1) ? "Natapos" : "Hindi pa tapos"}</Text>
      </View>)}
    </View>
    <Text accessibilityRole="header" style={puzzleText.heading}>Mga Natapos na Palaisipan</Text>
    {completedAttempts.length === 0 && <Text style={puzzleText.body}>Wala pang natapos na palaisipan.</Text>}
    {completedAttempts.map((attempt) => (
      <View key={attempt.id} style={styles.card}>
        <Text style={puzzleText.heading}>{levelTitle(attempt.levelId)}</Text>
        <Text style={puzzleText.caption}>{attempt.completedAt ? new Date(attempt.completedAt).toLocaleDateString("fil-PH") : ""}</Text>
        <Text style={puzzleText.label}>{attempt.score} puntos{attempt.accuracy === null ? "" : `, ${Math.round(attempt.accuracy)}% ang katumpakan`}</Text>
        <Text style={puzzleText.caption}>Hanap-Salita {attempt.wordHuntScore} puntos, Krosword {attempt.crosswordScore} puntos</Text>
        <Text style={puzzleText.label}>Gabay sa paglalaro</Text>
        <Text style={puzzleText.body}>{attempt.feedback}</Text>
      </View>
    ))}
  </>;
}

const styles = StyleSheet.create({
  masthead: { backgroundColor: puzzle.grape, borderRadius: 24, padding: 16, gap: 12, borderBottomWidth: 6, borderBottomColor: puzzle.ink },
  mastheadTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  mastheadCopy: { flex: 1 },
  badge: { width: 49, height: 49, borderRadius: 15, backgroundColor: puzzle.mint, borderBottomWidth: 4, borderBottomColor: colors.leafEdge, alignItems: "center", justifyContent: "center" },
  badgeSmall: { width: 38, height: 37, borderRadius: 10, backgroundColor: puzzle.mint, alignItems: "center", justifyContent: "center" },
  onDark: { color: puzzle.white },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 5, padding: 5, borderRadius: 16, backgroundColor: puzzle.white },
  tab: { flexGrow: 1, flexBasis: 83, minHeight: 56, gap: 3, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 11, justifyContent: "center", alignItems: "center", borderBottomWidth: 3, borderBottomColor: "transparent" },
  tabActive: { backgroundColor: puzzle.mint, borderBottomColor: colors.leafEdge },
  tabPressed: { opacity: 0.7 },
  tabLabel: { textAlign: "center" },
  vocabularyRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: puzzle.lilac },
  studentGame: { gap: 3, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: puzzle.lilac },
  card: { ...surface, padding: 14, gap: 9 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metric: { flexGrow: 1, flexBasis: 126, padding: 11, gap: 4, borderRadius: 12, backgroundColor: puzzle.paper },
  advice: { gap: 4, backgroundColor: puzzle.mint, borderRadius: 12, padding: 11 },
  summary: { backgroundColor: puzzle.sunshine, borderRadius: 19, padding: 16, gap: 10, borderBottomWidth: 5, borderBottomColor: colors.yellowEdge },
});
