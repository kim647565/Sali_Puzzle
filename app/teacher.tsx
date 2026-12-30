import { Redirect, router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Directory } from "expo-file-system";
import { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Account, Manage, Roster, History } from "../src/components/Account";
import { Choices, Detail, Figures, Fold, StudentBanner, ToolButton, ui } from "../src/components/StudentUI";
import { useHost, HostPanel } from "../src/components/Classroom";
import { Reports } from "../src/components/Reports";
import { Files } from "../src/components/Files";
import { profiles, type Profile, type ClassActivity } from "../src/database";
import { PuzzleButton, PuzzleProgress, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { HubLink } from "../src/components/HubScreen";
import { Screen } from "../src/components/Screen";
import { getLevel, legacyLevelTitles, levels } from "../src/data/levels";
import { vocabularyStages } from "../src/data/vocabularyActivities";
import { teacherRecordsCsv } from "../src/engines/recordsCsv";
import { teacherActive } from "../src/profilePins";
import { useAppStore } from "../src/store";
import { settings } from "../src/reports";
import { colors, fonts, text } from "../src/theme";

const tabs = [
  { id: "overview", label: "Buod", title: "Talaan ng Guro", icon: "home-outline" },
  { id: "students", label: "Klase", title: "Mga mag-aaral", icon: "people-outline" },
  { id: "add", label: "Magdagdag", title: "Magdagdag ng mag-aaral", icon: "add" },
  { id: "vocabulary", label: "Salita", title: "Talasalitaan", icon: "extension-puzzle-outline" },
  { id: "account", label: "Account", title: "Account ng guro", icon: "person-outline" },
] as const;
type Tab = Exclude<(typeof tabs)[number]["id"], "add">;
const tools = {
  classroom: "Koneksyon sa klase",
  reports: "Mga ulat",
  files: "Pamamahala ng mga tala",
  manage: "Pamahalaan ang profile",
  add: "Magdagdag ng mag-aaral",
  history: "Kasaysayan ng mga gawain",
  change: "Palitan ang PIN",
  setup: "Pagbawi ng PIN",
};
type Tool = keyof typeof tools;
const levelTitle = (id: string) => getLevel(id)?.title ?? legacyLevelTitles[id] ?? "Dating aralin";

export default function Teacher() {
  const ready = useAppStore((state) => state.ready);
  const teacher = useAppStore((state) => state.teacher);
  const host = useHost(teacher);
  const player = useAppStore((state) => state.player);
  const students = useAppStore((state) => state.players);
  const { width, fontScale } = useWindowDimensions();
  const compact = (Math.min(width, 600) - 36) / fontScale < 286;
  const [focus, setFocus] = useState("");
  const [tool, setTool] = useState<Tool>();
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const exportInProgress = useRef(false);
  if (!ready)
    return (
      <Screen>
        <Text>Binubuksan ang mga tala…</Text>
      </Screen>
    );
  if (!teacher || !teacherActive()) return <Redirect href={player ? "/home" : "/login"} />;
  const student = selected ? profiles().find(({ id }) => id === selected) : undefined;
  const store = useAppStore.getState();
  const totals = tab === "overview" ? store.studentTotals() : [];
  const classActivity = tab === "overview" ? store.classActivity() : null;
  const vocabularyTotals = tab === "vocabulary" ? store.classVocabulary() : [];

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

  function back() {
    if (tool) setTool(undefined);
    else setSelected("");
    setNotice("");
  }
  function roster() {
    setTool(undefined);
    setSelected("");
    setNotice("");
    setTab("students");
  }
  const current = tabs.find((t) => t.id === tab)!;
  const [school, name] = settings();
  const title = tool ? tools[tool] : "Profile ng mag-aaral";
  const nav = (
    <View style={styles.nav}>
      {tabs.map((item) => {
        const add = item.id === "add",
          active = item.id === tab;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            accessibilityState={{ selected: active }}
            onFocus={() => setFocus(item.id)}
            onBlur={() => setFocus("")}
            onPress={() => (item.id === "add" ? setTool("add") : setTab(item.id))}
            style={({ pressed }) => [
              styles.navItem,
              focus === item.id && styles.focusDark,
              pressed && styles.tabPressed,
            ]}
          >
            <View style={[styles.navIcon, active && styles.activeIcon, add && styles.addIcon]}>
              <Ionicons
                name={item.icon}
                size={add ? 28 : 22}
                color={add ? colors.white : active ? colors.primary : colors.muted}
              />
            </View>
            {!add && (!compact || active) && (
              <Text style={[styles.navLabel, active && styles.activeLabel]}>{item.label}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <>
      <Screen key={tab} background={puzzle.paper} footer={nav}>
        {tab !== "account" && (
          <View style={styles.mastheadTop}>
            <View style={styles.mastheadCopy}>
              {tab === "overview" && (
                <Text style={puzzleText.caption}>{name ? `Kumusta, ${name}!` : "Kumusta, Guro!"}</Text>
              )}
              <Text accessibilityRole="header" style={[text.heading, styles.pageTitle]}>
                {current.title}
              </Text>
              {tab === "overview" && <Text style={puzzleText.caption}>{students.length} aktibong mag-aaral</Text>}
            </View>
            {!compact && tab !== "overview" && (
              <Action
                icon="document-text-outline"
                label="Mga ulat"
                onPress={() => setTool("reports")}
                tint={colors.white}
                iconOnly
              />
            )}
            <Action
              icon="school"
              label="Account ng guro"
              onPress={() => setTab("account")}
              tint={colors.leaf}
              iconOnly
            />
          </View>
        )}
        {tab === "overview" && (
          <ToolButton
            icon="wifi"
            label={
              host.session ? `Aktibo ang klase • ${host.session.room.requests.size} naghihintay` : "Koneksyon sa klase"
            }
            onPress={() => setTool("classroom")}
          />
        )}
        {classActivity && (
          <ClassOverview
            activity={classActivity}
            studentCount={totals.length}
            points={totals.reduce((sum, p) => sum + p.points, 0)}
            openRoster={roster}
            select={setSelected}
            open={setTool}
            compact={compact}
          />
        )}
        {tab === "students" && <Roster select={setSelected} />}
        {tab === "vocabulary" && (
          <>
            <Text style={puzzleText.caption}>Mga mag-aaral na nakatapos sa bawat laro</Text>
            {vocabularyStages.map((game, index) => (
              <ProgressLine
                key={game.title}
                icon={game.icon}
                label={game.title}
                count={vocabularyTotals.find(({ stage }) => stage === index + 1)?.count ?? 0}
                total={students.length}
              />
            ))}
          </>
        )}
        {tab === "account" && (
          <>
            <View style={styles.accountHeader}>
              <View style={styles.avatar}>
                <Ionicons name="school" color={colors.ink} size={28} />
              </View>
              <Text accessibilityRole="header" style={[text.heading, { color: colors.white }]}>
                {name || "Account ng guro"}
              </Text>
              <Text style={[puzzleText.body, { color: colors.white }]}>{school || "SALI PUZZLE"}</Text>
            </View>
            <View style={styles.linkCard}>
              <HubLink
                icon="bar-chart-outline"
                label="Mga ulat"
                detail="Pagsusuri, CSV at PDF"
                onPress={() => setTool("reports")}
              />
              <HubLink icon="folder-open-outline" label="Pamamahala ng mga tala" onPress={() => setTool("files")} />
              <HubLink icon="time-outline" label="Kasaysayan ng mga gawain" onPress={() => setTool("history")} />
            </View>
            <View style={styles.linkCard}>
              <HubLink icon="lock-closed-outline" label="Palitan ang PIN" onPress={() => setTool("change")} />
              <HubLink icon="key-outline" label="Pagbawi ng PIN" onPress={() => setTool("setup")} />
            </View>
            <PuzzleButton
              quiet
              onPress={() => {
                store.signOut();
                router.dismissTo("/login");
              }}
            >
              Lumabas sa account
            </PuzzleButton>
          </>
        )}
      </Screen>
      <Modal visible={!!student || !!tool} onRequestClose={back} animationType="none">
        {(student || tool) && (
          <Screen key={tool ?? student?.id}>
            <Pressable
              accessibilityRole="button"
              onFocus={() => setFocus("back")}
              onBlur={() => setFocus("")}
              onPress={back}
              style={({ pressed }) => [styles.back, focus === "back" && styles.focusDark, pressed && styles.tabPressed]}
            >
              <Ionicons name="arrow-back" size={22} color={puzzle.grape} />
              <Text style={[puzzleText.label, styles.shrink]}>
                {student && tool ? "Tala ng mag-aaral" : current.title}
              </Text>
            </Pressable>
            <Text accessibilityRole="header" style={[text.heading, styles.pageTitle]}>
              {title}
            </Text>
            {tool === "classroom" && <HostPanel host={host} />}
            {tool === "reports" && (
              <Reports
                student={student?.id}
                csv={download}
                exporting={exporting}
                notice={notice}
                hasRecords={!!student || students.length > 0}
              />
            )}
            {tool === "files" && <Files />}
            {tool === "history" && (
              <View style={styles.card}>
                <History />
              </View>
            )}
            {(tool === "setup" || tool === "change" || tool === "add") && (
              <View style={styles.card}>
                <Account mode={tool} done={tool === "add" ? roster : back} />
              </View>
            )}
            {student && tool === "manage" && <Manage student={student} back={roster} />}
            {student && !tool && (
              <StudentResults student={student} reports={() => setTool("reports")} manage={() => setTool("manage")} />
            )}
          </Screen>
        )}
      </Modal>
    </>
  );
}

type Icon = React.ComponentProps<typeof Ionicons>["name"];
function Action({
  icon,
  label,
  tint,
  onPress,
  iconOnly = false,
}: {
  icon: Icon;
  label: string;
  tint: string;
  onPress: () => void;
  iconOnly?: boolean;
}) {
  const [focused, set] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const wide = (Math.min(width, 600) - 36) / fontScale < 286;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      onFocus={() => set(true)}
      onBlur={() => set(false)}
      style={({ pressed }) => [
        styles.action,
        !iconOnly && styles.actionWide,
        !iconOnly && wide && styles.pair,
        focused && styles.focusDark,
        pressed && styles.tabPressed,
      ]}
    >
      <View style={[styles.actionIcon, { backgroundColor: tint }, iconOnly && styles.roundIcon]}>
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      {!iconOnly && <Text style={styles.actionLabel}>{label}</Text>}
    </Pressable>
  );
}

function ProgressLine({ icon, label, count, total }: { icon: Icon; label: string; count: number; total: number }) {
  return (
    <View style={[styles.card, styles.row]}>
      <View style={styles.avatar}>
        <Ionicons name={icon} size={22} color={colors.ink} />
      </View>
      <View style={styles.mastheadCopy}>
        <Text style={puzzleText.label}>{label}</Text>
        <Text style={puzzleText.caption}>{total ? `${count} sa ${total} ang nakatapos` : "Wala pang mag-aaral"}</Text>
        {total > 0 && (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={label}
            accessibilityValue={{ min: 0, max: total, now: count }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${(100 * count) / total}%` }]} />
          </View>
        )}
      </View>
    </View>
  );
}

// Reveal the right and left semicircles in turn. The center stays legible at any percentage.
function Ring({ count, total }: { count: number; total: number }) {
  const fraction = total ? Math.min(1, count / total) : 0;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Mga mag-aaral na may natapos na palaisipan"
      accessibilityValue={{ text: total ? `${count} sa ${total}` : "Wala pang datos" }}
      style={styles.ring}
    >
      {[0, 1].map((i) => {
        const sweep = Math.min(180, Math.max(0, fraction * 360 - i * 180));
        if (!sweep) return null;
        return (
          <View key={i} style={[styles.clip, i ? { left: 0 } : { right: 0 }]}>
            <View style={[styles.disk, { left: i ? 0 : -44, transform: [{ rotate: `${sweep}deg` }] }]}>
              <View style={[styles.half, i ? { right: 0 } : { left: 0 }]} />
            </View>
          </View>
        );
      })}
      <View style={styles.center}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.percent}>
          {total ? `${Math.round(fraction * 100)}%` : "—"}
        </Text>
      </View>
    </View>
  );
}

function ClassOverview({
  activity,
  studentCount,
  points,
  openRoster,
  select,
  open,
  compact,
}: {
  activity: ClassActivity;
  studentCount: number;
  points: number;
  openRoster: () => void;
  select: (id: string) => void;
  open: (tool: Tool) => void;
  compact: boolean;
}) {
  const {
    completedGames,
    studentsWithCompletedGames: finishers,
    completedLevels,
    vocabularyStagesCompleted,
    correct,
    wrong,
    hints,
  } = activity;
  const metrics = [
    { icon: "star", label: "Mga puntos", value: points.toLocaleString("fil-PH"), tint: colors.amber },
    {
      icon: "checkmark-circle",
      label: "Katumpakan",
      value: correct + wrong ? `${Math.round((correct * 100) / (correct + wrong))}%` : "—",
      tint: colors.leaf,
    },
    {
      icon: "flag",
      label: "Natapos na antas",
      value: `${completedLevels} / ${studentCount * levels.length}`,
      tint: colors.line,
    },
    {
      icon: "extension-puzzle",
      label: "Mga palaisipan",
      value: completedGames.toLocaleString("fil-PH"),
      tint: colors.leaf,
    },
  ] as const;
  const recent = profiles()
    .filter((p) => !p.archived && p.played)
    .sort((a, b) => b.played.localeCompare(a.played))
    .slice(0, 3);
  return (
    <>
      <View style={styles.hero}>
        <View style={styles.between}>
          <Text style={[puzzleText.heading, styles.shrink]}>Progreso ng klase</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buksan ang progreso sa mga ulat"
            hitSlop={10}
            onPress={() => open("reports")}
          >
            <Ionicons name="chevron-forward" size={22} color={colors.primary} />
          </Pressable>
        </View>
        <View style={[styles.row, compact && styles.stack]}>
          <Ring count={finishers} total={studentCount} />
          <View style={compact ? styles.copy : styles.mastheadCopy}>
            <Text style={puzzleText.label}>
              {studentCount ? `${finishers} sa ${studentCount} mag-aaral` : "Simulan ang iyong klase"}
            </Text>
            <Text style={puzzleText.body}>
              {studentCount
                ? "ang nakatapos ng kahit isang palaisipan."
                : "Pindutin ang + para magdagdag ng mag-aaral."}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.metrics}>
        {metrics.map((m) => (
          <View key={m.label} style={[styles.metric, compact && styles.full]}>
            <View style={[styles.metricIcon, { backgroundColor: m.tint }]}>
              <Ionicons name={m.icon} color={colors.primary} size={18} />
            </View>
            <View style={styles.mastheadCopy}>
              <Text style={styles.small}>{m.label}</Text>
              <Text style={styles.value}>{m.value}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.group}>
        <Text accessibilityRole="header" style={puzzleText.heading}>
          Mga gawain
        </Text>
        <View style={styles.actions}>
          <Action icon="person-add-outline" label="Magdagdag" tint={colors.leaf} onPress={() => open("add")} />
          <Action icon="bar-chart-outline" label="Mga ulat" tint={colors.amber} onPress={() => open("reports")} />
          <Action icon="folder-open-outline" label="Mga tala" tint={colors.line} onPress={() => open("files")} />
          <Action icon="time-outline" label="Kasaysayan" tint={colors.white} onPress={() => open("history")} />
        </View>
      </View>
      <View style={styles.group}>
        <View style={styles.between}>
          <Text accessibilityRole="header" style={[puzzleText.heading, styles.shrink]}>
            Huling naglaro
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={openRoster}>
            <Text style={styles.link}>Tingnan lahat</Text>
          </Pressable>
        </View>
        {recent.length ? (
          recent.map((p) => (
            <View key={p.id} style={styles.linkCard}>
              <HubLink
                icon="person-outline"
                tint={colors.leaf}
                label={p.name || p.nickname}
                detail={new Date(p.played).toLocaleDateString("fil-PH", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
                onPress={() => select(p.id)}
              />
            </View>
          ))
        ) : (
          <Text style={puzzleText.caption}>Dito makikita ang mga mag-aaral na naglaro kamakailan.</Text>
        )}
      </View>
      {studentCount > 0 && (
        <ProgressLine
          icon="book-outline"
          label="Mga gawain sa Talasalitaan"
          count={vocabularyStagesCompleted}
          total={studentCount * vocabularyStages.length}
        />
      )}
      {completedGames > 0 && (
        <View style={styles.card}>
          <Text style={puzzleText.label}>Gabay para sa klase</Text>
          <Text style={puzzleText.body}>
            {classFeedback(wrong, hints, activity.wordHuntMistakes, activity.crosswordMistakes)}
          </Text>
        </View>
      )}
    </>
  );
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

function StudentResults({ student, reports, manage }: { student: Profile; reports: () => void; manage: () => void }) {
  const [section, setSection] = useState(0);
  const report = useAppStore.getState().studentReport(student.id);
  if (!report) return null;
  const games = report.attempts.filter((a) => a.status === "COMPLETED");
  const correct = games.reduce((n, a) => n + a.correct, 0);
  const submissions = games.reduce((n, a) => n + a.wrong, correct);
  return (
    <>
      <StudentBanner student={student}>
        <Figures
          items={[
            ["Puntos", report.points],
            ["Antas", `${report.completedLevels}/${levels.length}`],
            ["Katumpakan", submissions ? `${Math.round((correct * 100) / submissions)}%` : "—"],
          ]}
        />
      </StudentBanner>
      <View style={ui.actions}>
        <ToolButton paired primary icon="document-text-outline" label="Mga ulat" onPress={reports} />
        <ToolButton paired icon="settings-outline" label="Pamahalaan" onPress={manage} />
      </View>
      <Choices items={["Buod", "Mga laro", "Talasalitaan"]} value={section} choose={setSection} />
      {section === 0 && (
        <>
          <View style={ui.card}>
            <Text style={puzzleText.heading}>Progreso</Text>
            <PuzzleProgress count={report.completedLevels} total={levels.length} label="natapos na antas" />
            <PuzzleProgress
              count={report.vocabularyCompleted.length}
              total={vocabularyStages.length}
              label="gawain sa Talasalitaan"
            />
            <Detail label="Natapos na palaisipan" value={games.length} />
            <Detail
              label="Huling paglalaro"
              value={student.played ? new Date(student.played).toLocaleDateString("fil-PH") : "Wala pa"}
            />
          </View>
          <Fold label="Impormasyon ng mag-aaral" icon="person-outline">
            <Detail label="Palayaw" value={student.nickname} />
            <Detail label="Baitang" value={student.grade || "—"} />
            <Detail label="Seksyon" value={student.section || "—"} />
            <Detail label="Petsa ng rehistro" value={new Date(student.created_at).toLocaleDateString("fil-PH")} />
            <Detail label="ID ng mag-aaral" value={student.id} />
          </Fold>
        </>
      )}
      {section === 1 && (
        <View style={ui.group}>
          {!games.length && <Text style={puzzleText.body}>Wala pang natapos na palaisipan.</Text>}
          {games.map((a) => (
            <Fold
              key={a.id}
              icon="game-controller-outline"
              label={levelTitle(a.levelId)}
              detail={`${a.completedAt ? new Date(a.completedAt).toLocaleDateString("fil-PH") : ""} • ${a.score} puntos`}
            >
              <Detail label="Katumpakan" value={a.accuracy === null ? "—" : Math.round(a.accuracy) + "%"} />
              <Detail label="Hanap-Salita" value={a.wordHuntScore + " puntos"} />
              <Detail label="Krosword" value={a.crosswordScore + " puntos"} />
              <Detail label="Pahiwatig" value={a.hints} />
              <View style={ui.note}>
                <Text style={puzzleText.label}>Gabay sa paglalaro</Text>
                <Text style={puzzleText.body}>{a.feedback}</Text>
              </View>
            </Fold>
          ))}
        </View>
      )}
      {section === 2 && (
        <View style={ui.card}>
          {vocabularyStages.map((game, i) => (
            <Detail
              key={game.title}
              label={game.title}
              value={report.vocabularyCompleted.some((v) => v.stage === i + 1) ? "Natapos" : "Hindi pa tapos"}
            />
          ))}
        </View>
      )}
    </>
  );
}

const tile = {
  backgroundColor: colors.white,
  borderColor: colors.line,
  borderWidth: 1,
  borderRadius: 18,
  shadowColor: colors.ink,
  shadowOpacity: 0.06,
  shadowOffset: { width: 0, height: 3 },
  shadowRadius: 7,
  elevation: 1,
} as const;
const styles = StyleSheet.create({
  nav: { flexDirection: "row", alignItems: "center", gap: 2, marginHorizontal: -12 },
  navItem: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: 12, gap: 2 },
  navIcon: { width: 40, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 15 },
  activeIcon: { backgroundColor: colors.leaf },
  addIcon: {
    backgroundColor: colors.primary,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderBottomWidth: 3,
    borderBottomColor: colors.ink,
  },
  navLabel: { fontFamily: fonts.button, fontSize: 11, textAlign: "center", color: colors.muted },
  activeLabel: { color: colors.primary },
  mastheadTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  mastheadCopy: { flex: 1, gap: 2, minWidth: 0 },
  copy: { gap: 2 },
  shrink: { flexShrink: 1 },
  back: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 46 },
  pageTitle: { color: colors.ink },
  focusDark: { outlineWidth: 2, outlineColor: colors.primary, outlineOffset: 1 },
  tabPressed: { opacity: 0.65 },
  avatar: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.leaf,
    borderRadius: 16,
  },
  accountHeader: { backgroundColor: colors.primary, borderRadius: 22, padding: 22, alignItems: "center", gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  stack: { flexDirection: "column", alignItems: "flex-start" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
  card: { ...tile, padding: 16, gap: 9 },
  hero: { ...tile, padding: 16, gap: 12 },
  linkCard: { ...tile, paddingHorizontal: 10, paddingVertical: 3 },
  group: { gap: 10 },
  ring: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  clip: { position: "absolute", width: 44, height: 88, top: 0, overflow: "hidden" },
  disk: { position: "absolute", width: 88, height: 88 },
  half: { position: "absolute", width: 44, height: 88, backgroundColor: colors.primary },
  center: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  percent: { fontFamily: fonts.heading, color: colors.primary, fontSize: 19 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: {
    ...tile,
    flexBasis: "46%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 11,
    borderRadius: 15,
    minHeight: 76,
  },
  full: { flexBasis: "100%" },
  metricIcon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  small: { ...text.small, color: colors.muted },
  value: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 23, color: colors.ink },
  actions: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", rowGap: 10 },
  action: { alignItems: "center", gap: 6, borderRadius: 15 },
  pair: { flexBasis: "50%" },
  actionWide: { flexBasis: "25%", flexGrow: 1, minWidth: 68 },
  actionIcon: { width: 48, height: 48, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  roundIcon: { width: 44, height: 44, borderRadius: 22 },
  actionLabel: { fontFamily: fonts.button, fontSize: 11, lineHeight: 17, color: colors.ink, textAlign: "center" },
  link: { fontFamily: fonts.button, fontSize: 13, color: colors.primary, paddingVertical: 8 },
  track: { backgroundColor: colors.line, borderRadius: 6, height: 8, marginTop: 5 },
  fill: { backgroundColor: colors.primary, borderRadius: 6, height: 8 },
});
