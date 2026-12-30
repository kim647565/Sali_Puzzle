import { useState, useRef, type ReactNode } from "react";
import { Alert, Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import { PuzzleButton as Button, puzzleText as t, puzzle } from "./PuzzleScreen";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Detail, StudentBanner, ToolButton, ui } from "./StudentUI";
import { PinInput } from "./PinInput";
import { colors, fonts, surface } from "../theme";
import { changePin, configureRecovery, verifyRecovery, recovery, requireTeacher, validPin } from "../profilePins";
import {
  adminDb,
  clearProgress,
  loadEarnedPoints,
  loadProgress,
  profiles,
  resetPin,
  saveProfile,
  setArchived,
  type Profile,
} from "../database";
import { levels } from "../data/levels";
import { refreshPlayers, useAppStore } from "../store";

export function Panel({ label, children, close }: { label: string; children: ReactNode; close?: string }) {
  const [open, set] = useState(false);
  return (
    <>
      <Button quiet onPress={() => set(!open)}>
        {label}
      </Button>
      {open && (
        <View style={{ ...surface, padding: 16, gap: 9 }}>
          {children}
          {close && (
            <Button quiet onPress={() => set(false)}>
              {close}
            </Button>
          )}
        </View>
      )}
    </>
  );
}
export function Field({
  label,
  value,
  set,
  secret = false,
}: {
  label: string;
  value: string;
  set: (x: string) => void;
  secret?: boolean;
}) {
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      secureTextEntry={secret}
      autoCorrect={false}
      autoCapitalize="none"
      maxLength={150}
      value={value}
      onChangeText={set}
      style={{
        ...t.body,
        backgroundColor: puzzle.paper,
        borderWidth: 2,
        borderColor: puzzle.lilac,
        borderRadius: 13,
        minHeight: 52,
        padding: 11,
      }}
    />
  );
}
export function useJob() {
  const [busy, set] = useState(false),
    running = useRef(false);
  async function run(fn: () => unknown) {
    if (running.current) return;
    running.current = true;
    set(true);
    try {
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (!/cancelled|canceled/i.test(msg))
        Alert.alert(
          "Hindi naisagawa",
          /^(Mali|Masyado|Hindi |Gumamit|Kailangan|Kumpletuhin|May |Na-import|Walang |Pumili)/.test(msg)
            ? msg
            : "Subukan muli.",
        );
    } finally {
      running.current = false;
      set(false);
    }
  }
  return { run, busy };
}
export function confirmAction(label: string, message: string) {
  return new Promise<boolean>((resolve) =>
    Alert.alert(
      label,
      message,
      [
        { text: "Kanselahin", onPress: () => resolve(false) },
        { text: "Ituloy", style: "destructive", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
export function Forgot({ teacher, clear }: { teacher: boolean; clear: () => void }) {
  const [open, set] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          clear();
          if (!teacher) return Alert.alert("Makipag-ugnayan sa iyong guro upang ma-reset ang iyong PIN.");
          const methods = recovery();
          if (!methods.device && !methods.code)
            return Alert.alert(
              "Walang paraan ng pagbawi na naitala. Pumasok gamit ang PIN upang magtakda nito. Ligtas pa rin ang mga tala.",
            );
          set(!open);
        }}
      >
        <Text style={t.label}>Nakalimutan ang PIN?</Text>
      </Pressable>
      {open && (
        <Account
          mode="recover"
          done={() => {
            useAppStore.getState().signOut();
            set(false);
          }}
        />
      )}
    </>
  );
}
export function Account({
  mode = "change",
  student,
  done = () => {},
}: {
  mode?: "change" | "recover" | "setup" | "reset" | "edit" | "add" | "archive" | "clear" | "delete";
  student?: Profile;
  done?: () => void;
}) {
  const [authorize, setAuthorize] = useState<(next: string) => void>();
  const verifying = mode === "recover" && !authorize;
  const [old, O] = useState(""),
    [pin, P] = useState(""),
    [again, A] = useState(""),
    [code, C] = useState("");
  const [fields, F] = useState([
    student?.name ?? "",
    student?.nickname ?? "",
    student?.grade ?? "",
    student?.section ?? "",
  ]);
  const { run, busy } = useJob();
  const profile = mode === "add" || mode === "edit",
    erase = mode === "clear" || mode === "delete",
    needsNew = !erase && !["archive", "edit", "setup"].includes(mode);
  const warning = `${student?.name || student?.nickname} (${student?.id}) • Permanenteng mabubura ang mga puntos, bituin, antas, sagot, laro, pagsasanay at talasalitaan${mode === "delete" ? " pati ang profile" : ""}.`;
  function submit(device = false) {
    void run(async () => {
      O("");
      P("");
      A("");
      C("");
      if (verifying) {
        const finish = await verifyRecovery(code, device);
        setAuthorize(() => finish);
        return;
      }
      if (needsNew && (!validPin(pin) || pin !== again))
        throw new Error("Hindi magkapareho ang PIN o kulang sa anim na numero.");
      if (mode === "setup") {
        const result = await configureRecovery(old, device);
        return Alert.alert("Itago nang ligtas ang bagong kodigo. Isang beses lamang ito magagamit.", result);
      }
      if (mode === "recover" && authorize) authorize(pin);
      else if (mode === "change") changePin(old, pin);
      else if (profile) saveProfile(student?.id ?? "", fields, pin);
      else if (student) {
        if (mode === "reset") resetPin(student.id, pin, old);
        else if (mode === "archive") setArchived(student.id, !student.archived, old);
        else {
          requireTeacher(old);
          if (!(await confirmAction("Tiyak ka bang buburahin?", warning))) return;
          clearProgress(student.id, old, mode === "delete");
        }
      }
      refreshPlayers();
      if (mode === "add") F(["", "", "", ""]);
      done();
      Alert.alert(
        needsNew && mode !== "add"
          ? "Matagumpay na napalitan ang iyong PIN."
          : "Matagumpay na na-save ang mga pagbabago.",
      );
    });
  }
  return (
    <>
      {erase && <Text style={t.body}>{warning}</Text>}
      {profile &&
        ["Buong Pangalan", "Palayaw", "Baitang", "Seksyon"].map((label, i) => (
          <View key={label}>
            <Text style={t.label}>{label}</Text>
            <Field label={label} value={fields[i]} set={(v) => F(fields.map((x, j) => (j === i ? v : x)))} />
          </View>
        ))}
      {!profile && mode !== "recover" && (
        <PinInput label={mode === "change" ? "Kasalukuyang PIN" : "PIN ng guro"} value={old} onChange={O} />
      )}
      {verifying && <Field label="Kodigo sa pagbawi" secret value={code} set={C} />}
      {needsNew && !verifying && (
        <>
          <PinInput label="Bagong PIN" value={pin} onChange={P} />
          <PinInput label="Kumpirmahin ang Bagong PIN" value={again} onChange={A} />
        </>
      )}
      {mode === "setup" && (
        <Text style={t.body}>
          Sa pinagsasaluhang aparato, kodigo lamang ang piliin. Papalitan nito ang lumang kodigo at isasara ang pagbawi
          gamit ang aparato.
        </Text>
      )}
      <Button disabled={busy} onPress={() => submit()}>
        {busy
          ? "Sandali…"
          : verifying
            ? "Patunayan ang kodigo"
            : mode === "setup"
              ? "Kodigo lamang"
              : erase
                ? "Suriin bago burahin"
                : mode === "archive"
                  ? student?.archived
                    ? "Ibalik ang mag-aaral"
                    : "I-archive ang mag-aaral"
                  : mode === "reset"
                    ? "I-reset ang PIN"
                    : mode === "edit"
                      ? "I-save ang profile"
                      : "I-save"}
      </Button>
      {(mode === "setup" || (verifying && recovery().device)) && (
        <Button quiet disabled={busy} onPress={() => submit(true)}>
          {mode === "setup" ? "Personal lamang • Kodigo at lock ng aparato" : "Gamitin ang lock ng aparato"}
        </Button>
      )}
    </>
  );
}
export function Manage({ student: p, back }: { student: Profile; back: () => void }) {
  const actions = [
    { mode: "edit", label: "I-edit ang profile", icon: "create-outline" },
    { mode: "reset", label: "I-reset ang PIN", icon: "key-outline" },
    {
      mode: "archive",
      label: p.archived ? "Ibalik ang mag-aaral" : "I-archive ang mag-aaral",
      icon: "archive-outline",
    },
    { mode: "clear", label: "Burahin ang mga tala", icon: "refresh-outline" },
    { mode: "delete", label: "Burahin ang account", icon: "trash-outline" },
  ] as const;
  const [selected, select] = useState<(typeof actions)[number]["mode"]>();
  const action = actions.find((a) => a.mode === selected);
  return (
    <>
      <StudentBanner student={p} />
      {action ? (
        <View style={ui.card} key={action.mode}>
          <Text style={t.heading}>{action.label}</Text>
          {selected === "archive" && (
            <Text style={t.body}>
              {p.archived
                ? "Maaari nang pumasok muli ang mag-aaral kapag naibalik ang profile."
                : "Mawawala ang pangalan sa listahan ng aktibong mag-aaral. Mananatili ang mga tala."}
            </Text>
          )}
          <Account student={p} mode={action.mode} done={back} />
          <ToolButton label="Kanselahin" onPress={() => select(undefined)} />
        </View>
      ) : (
        <>
          <View style={ui.card}>
            <Detail label="Palayaw" value={p.nickname} />
            <Detail label="Baitang" value={p.grade || "—"} />
            <Detail label="Seksyon" value={p.section || "—"} />
            <Detail label="ID ng mag-aaral" value={p.id} />
            <Detail label="Rehistro" value={p.created_at.slice(0, 10)} />
            <Detail label="Huling paglalaro" value={p.played.slice(0, 10) || "Wala pa"} />
          </View>
          <View style={ui.group}>
            {actions.slice(0, 3).map((a) => (
              <ToolButton
                key={a.mode}
                label={a.label}
                primary={a.mode === "edit"}
                icon={a.icon}
                onPress={() => select(a.mode)}
              />
            ))}
          </View>
          <Panel label="Permanenteng pagbura">
            {actions.slice(3).map((a) => (
              <ToolButton key={a.mode} danger label={a.label} icon={a.icon} onPress={() => select(a.mode)} />
            ))}
          </Panel>
        </>
      )}
    </>
  );
}
function countLevels(id: string) {
  const progress = loadProgress(id);
  return levels.filter((l) => progress[l.id]?.status === "COMPLETED").length;
}
export function Roster({ select }: { select: (id: string) => void }) {
  const [filters, F] = useState(["", "", ""]),
    [archive, A] = useState(false),
    [sort, S] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [focus, setFocus] = useState("");
  const filtering = !!(filters[1] || filters[2] || sort);
  const rows = profiles()
    .filter(
      (p) =>
        !!p.archived === archive &&
        [p.name + " " + p.nickname, p.grade, p.section].every((v, i) =>
          v.toLowerCase().includes(filters[i].trim().toLowerCase()),
        ),
    )
    .map((p) => ({ ...p, points: loadEarnedPoints(p.id), completedLevels: countLevels(p.id) }));
  rows.sort(
    (a, b) =>
      [
        (a.name || a.nickname).localeCompare(b.name || b.nickname),
        b.points - a.points,
        b.completedLevels - a.completedLevels,
        b.played.localeCompare(a.played),
      ][sort],
  );
  return (
    <>
      <View style={list.row}>
        <View style={list.search}>
          <Ionicons name="search-outline" color={colors.muted} size={20} />
          <TextInput
            style={list.input}
            accessibilityLabel="Hanapin ang pangalan o palayaw"
            placeholder="Pangalan o palayaw"
            placeholderTextColor={colors.muted}
            autoCorrect={false}
            value={filters[0]}
            onChangeText={(v) => F([v, filters[1], filters[2]])}
          />
          {!!filters[0] && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Alisin ang hinahanap"
              hitSlop={8}
              onPress={() => F(["", filters[1], filters[2]])}
            >
              <Ionicons name="close-circle" size={20} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Salain at ayusin"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          onFocus={() => setFocus("filter")}
          onBlur={() => setFocus("")}
          style={({ pressed }) => [
            list.filter,
            (expanded || filtering) && list.highlight,
            focus === "filter" && list.focus,
            pressed && list.pressed,
          ]}
        >
          <Ionicons name="options-outline" size={23} color={colors.primary} />
        </Pressable>
      </View>
      {expanded && (
        <View style={list.options}>
          <View style={list.wrap}>
            {["Baitang", "Seksyon"].map((label, i) => (
              <View key={label} style={list.field}>
                <Field
                  label={label}
                  value={filters[i + 1]}
                  set={(v) => F(filters.map((x, j) => (j === i + 1 ? v : x)))}
                />
              </View>
            ))}
          </View>
          <Text style={t.label}>Ayusin ayon sa</Text>
          <View style={list.wrap}>
            {["Pangalan", "Puntos", "Natapos na antas", "Huling paglalaro"].map((label, i) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityState={{ selected: sort === i }}
                onPress={() => S(i)}
                onFocus={() => setFocus(label)}
                onBlur={() => setFocus("")}
                style={[list.chip, sort === i && list.highlight, focus === label && list.focus]}
              >
                <Text style={t.label}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Button
            quiet
            onPress={() => {
              F(["", "", ""]);
              S(0);
              A(false);
              setExpanded(false);
            }}
          >
            Alisin ang mga filter
          </Button>
        </View>
      )}
      {!expanded && filtering && (
        <Text style={t.caption}>
          {[
            filters[1] && "Baitang " + filters[1],
            filters[2],
            ["", "Pinakamataas na puntos", "Pinakamaraming natapos", "Huling naglaro"][sort],
          ]
            .filter(Boolean)
            .join(" • ")}
        </Text>
      )}
      <View style={list.wrap}>
        {["Aktibo", "Naka-archive"].map((label, i) => {
          const active = archive === !!i;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={label}
              onFocus={() => setFocus(label)}
              onBlur={() => setFocus("")}
              onPress={() => A(!!i)}
              style={[list.chip, active && list.active, focus === label && list.focus]}
            >
              <Text style={[t.label, active && list.onActive]}>
                {label}
                {active ? ` (${rows.length})` : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!rows.length && (
        <Text style={t.body}>
          {filters.some(Boolean)
            ? "Walang tugma. Subukang palitan ang pangalan o alisin ang mga filter."
            : archive
              ? "Walang naka-archive na mag-aaral."
              : "Pindutin ang + para magdagdag ng mag-aaral."}
        </Text>
      )}
      <View style={list.group}>
        {rows.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            onPress={() => select(p.id)}
            onFocus={() => setFocus(p.id)}
            onBlur={() => setFocus("")}
            style={({ pressed }) => [list.student, focus === p.id && list.focus, pressed && list.pressed]}
          >
            <View style={[list.initial, !!p.archived && list.inactive]}>
              <Text style={t.label}>{(p.name || p.nickname).trim().slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={list.details}>
              <Text style={t.label}>{p.name || p.nickname}</Text>
              {!!(p.name || p.grade || p.section) && (
                <Text style={t.caption}>
                  {[p.name && p.nickname, p.grade && "Baitang " + p.grade, p.section].filter(Boolean).join(" • ")}
                </Text>
              )}
              <View style={list.wrap}>
                <Text style={list.points}>{p.points.toLocaleString("fil-PH")} puntos</Text>
                <Text style={t.caption}>
                  {p.completedLevels} sa {levels.length} antas
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    </>
  );
}

const list = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  group: { gap: 9 },
  wrap: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  field: { flexBasis: 112, flexGrow: 1 },
  filter: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
  },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 13,
  },
  input: { ...t.body, minHeight: 48, flex: 1, paddingVertical: 8 },
  options: { padding: 12, gap: 10, borderRadius: 16, backgroundColor: colors.white },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  active: { backgroundColor: colors.primary, borderColor: colors.primary },
  onActive: { color: colors.white },
  focus: { outlineColor: colors.primary, outlineWidth: 2, outlineOffset: 1 },
  pressed: { opacity: 0.7 },
  highlight: { backgroundColor: colors.leaf },
  student: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  initial: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.leaf,
    alignItems: "center",
    justifyContent: "center",
  },
  inactive: { backgroundColor: colors.line },
  details: { flex: 1, gap: 4 },
  points: {
    fontFamily: fonts.button,
    fontSize: 12,
    color: colors.primary,
    backgroundColor: colors.paper,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
});
export function History() {
  const entries = adminDb().getAllSync<{
    id: string;
    action: string;
    student: string;
    stamp: string;
    status: string;
    nickname: string | null;
  }>(
    "SELECT activity.*, players.nickname FROM activity LEFT JOIN players ON players.id=activity.student ORDER BY stamp DESC",
  );
  if (!entries.length) return <Text style={t.body}>Wala pang naitalang gawain.</Text>;
  return (
    <>
      {entries.map((entry, i) => {
        const stamp = new Date(entry.stamp);
        const startDay = !i || stamp.toDateString() !== new Date(entries[i - 1].stamp).toDateString();
        return (
          <View key={entry.id} style={historyStyles.group}>
            {startDay && (
              <Text accessibilityRole="header" style={t.label}>
                {stamp.toLocaleDateString("fil-PH", { day: "numeric", month: "long", year: "numeric" })}
              </Text>
            )}
            <View style={historyStyles.row}>
              <Text style={t.caption}>
                {stamp.toLocaleTimeString("fil-PH", { hour: "2-digit", minute: "2-digit", hour12: false })}
              </Text>
              <View style={historyStyles.entry}>
                <Text style={t.label}>{entry.action}</Text>
                {!!entry.student && <Text style={t.body}>{entry.nickname || entry.student}</Text>}
                <Text style={t.caption}>{entry.status}</Text>
              </View>
            </View>
          </View>
        );
      })}
    </>
  );
}
const historyStyles = StyleSheet.create({
  group: { gap: 10, paddingVertical: 3 },
  row: { flexDirection: "row", gap: 12, alignItems: "center" },
  entry: { flex: 1, borderLeftWidth: 4, borderLeftColor: colors.teal, paddingLeft: 12, gap: 2 },
});
