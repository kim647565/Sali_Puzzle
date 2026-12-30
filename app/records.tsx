import {ExportRecords} from "../src/components/Files";
import {Panel} from "../src/components/Account";
import {Review} from "../src/components/Practice";
import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { HubScreen } from "../src/components/HubScreen";
import { PuzzleButton, puzzle, puzzleText } from "../src/components/PuzzleScreen";
import { gameLabels } from "../src/data/gameGuide";
import { getLevel, isLevelUnlocked, legacyLevelTitles, levels } from "../src/data/levels";
import { vocabularyStages } from "../src/data/vocabularyActivities";
import { loadAttempts, loadEarnedPoints } from "../src/database";
import { attemptStatusLabels, recordsCsv } from "../src/engines/recordsCsv";
import { Attempt, formatDuration } from "../src/engines/round";
import { useAppStore } from "../src/store";
import { colors, fonts, surface } from "../src/theme";

const statuses = {
  COMPLETED: { icon: "checkmark", color: puzzle.success, tint: puzzle.mint },
  IN_PROGRESS: { icon: "time-outline", color: puzzle.ink, tint: puzzle.sunshine },
  ABANDONED: { icon: "refresh", color: puzzle.error, tint: puzzle.blush },
} as const;
const views = [{ id: "attempts", label: "Mga Paglaro" }, { id: "levels", label: "Bawat Antas" }] as const;
const levelTitle = (id: string) => getLevel(id)?.title ?? legacyLevelTitles[id] ?? "Dating aralin";
const accuracyText = (accuracy: number | null) => accuracy === null ? "Wala pang datos" : `${Math.round(accuracy)}%`;

export default function Records() {
  const player = useAppStore((state) => state.player);
  const progress = useAppStore((state) => state.progress);
  const vocabularyCompleted = useAppStore((state) => state.vocabularyCompleted);
  const [history, setHistory] = useState<{ playerId: string; entries: Attempt[]; earned: number }>();
  const [view, setView] = useState<(typeof views)[number]["id"]>("attempts");
  const [focused, setFocused] = useState<string>();
  const [expanded, setExpanded] = useState<string>();
  const [exporting, setExporting] = useState(false);
  const exportInProgress = useRef(false);
  const [message, setMessage] = useState("");
  useFocusEffect(useCallback(() => {
    if (player) setHistory({ playerId: player.id, entries: loadAttempts(player.id), earned: loadEarnedPoints(player.id) });
  }, [player]));

  if (!player) return <HubScreen active="records">
    <Text accessibilityRole="header" style={puzzleText.title}>{gameLabels.records}</Text>
    <Text style={puzzleText.body}>Pumili ng manlalaro para makita ang kaniyang mga tala.</Text>
    <PuzzleButton onPress={() => router.push("/login")}>Pumili ng Manlalaro</PuzzleButton>
  </HubScreen>;
  const loaded = history?.playerId === player.id ? history : undefined;
  const attempts = loaded?.entries ?? [];
  const completed = levels.filter((level) => progress[level.id]?.status === "COMPLETED");
  const current = levels.find((level) => isLevelUnlocked(level, progress) && progress[level.id]?.status !== "COMPLETED");
  const finished = attempts.filter((attempt) => attempt.status === "COMPLETED");
  const rated = finished.filter((attempt) => attempt.accuracy !== null);
  const average = rated.length ? rated.reduce((sum, attempt) => sum + (attempt.accuracy ?? 0), 0) / rated.length : null;
  const points = loaded?.earned ?? 0;
  const playtime = attempts.reduce((sum, attempt) => sum + attempt.duration, 0);
  const catalog = [...levels, ...Object.entries(legacyLevelTitles).map(([id, title], index) => ({
    id, title, number: index + 1,
  }))];
  const chart = catalog.flatMap((level) => {
    const entries = attempts.filter((attempt) => attempt.levelId === level.id);
    const record = progress[level.id];
    const best = record?.status === "COMPLETED" ? record : undefined;
    if (!entries.length && !best) return [];
    return [{
      level, best, correct: entries.reduce((sum, attempt) => sum + attempt.correct, 0), wrong: entries.reduce((sum, attempt) => sum + attempt.wrong, 0),
    }];
  });
  const maxSubmissions = Math.max(1, ...chart.map((row) => row.correct + row.wrong));

  async function share() {
    if (!player || !attempts.length || exportInProgress.current) return;
    exportInProgress.current = true;
    setExporting(true);
    setMessage("");
    try {
      if (!await Sharing.isAvailableAsync()) {
        setMessage("Hindi maaaring magbahagi ng CSV mula sa aparatong ito.");
        return;
      }
      const file = new File(Paths.cache, `sali-puzzle-records-${player.id}-${Date.now()}.csv`);
      file.create();
      await file.write(recordsCsv(player, attempts, levelTitle));
      await Sharing.shareAsync(file.uri, { mimeType: "text/csv", dialogTitle: "Ibahagi ang mga tala sa Sali Puzzle" });
    } catch {
      setMessage("Hindi nailabas ang mga tala. Subukan muli.");
    } finally {
      exportInProgress.current = false;
      setExporting(false);
    }
  }

  return (
    <HubScreen active="records">
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={puzzleText.title}>{gameLabels.records}</Text>
        <Text style={puzzleText.body}>{player.nickname}</Text>
      </View>
      {!loaded ? <ActivityIndicator accessibilityLabel="Kinukuha ang mga tala" color={puzzle.grape} /> : <>
        <View style={styles.summary}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryLabel}>Mga Nakuhang Puntos</Text>
              <Text style={styles.points}>{points.toLocaleString()}</Text>
            </View>
            <View style={styles.trophy} accessible={false}>
              <Ionicons name="trophy" size={29} color={puzzle.ink} />
            </View>
          </View>
          <View style={styles.segments} accessibilityRole="progressbar" accessibilityLabel="Mga natapos na antas"
            accessibilityValue={{ min: 0, max: levels.length, now: completed.length }}>
            {levels.map((level) => <View key={level.id} style={[styles.segment, progress[level.id]?.status === "COMPLETED" && styles.segmentComplete]} />)}
          </View>
          <View style={styles.summaryFooter}>
            <Text style={styles.summaryLabel}>{completed.length} sa {levels.length} antas ang natapos</Text>
            <Text style={styles.summaryLabel}>{current ? `Susunod ang Antas ${current.number}` : "Tapos na ang lahat ng antas"}</Text>
          </View>
        </View>

        <View style={styles.metrics}>
          {([
            { label: gameLabels.accuracy, value: accuracyText(average), icon: "locate-outline" },
            { label: "Oras (minuto:segundo)", value: formatDuration(playtime), icon: "time-outline" },
            { label: "Mga Paglaro", value: attempts.length.toLocaleString(), icon: "layers-outline" },
          ] as const).map(({ label, value, icon }) => (
            <View key={label} style={styles.metric} accessible accessibilityLabel={`${label}: ${value}`}>
              <Ionicons name={icon} size={17} color={puzzle.grape} />
              <Text style={styles.metricValue}>{value}</Text>
              <Text style={styles.caption}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={puzzleText.heading}>Mga Gawain sa Talasalitaan</Text>
          <Text style={puzzleText.caption}>{vocabularyCompleted.length} sa {vocabularyStages.length} ang natapos</Text>
          <View style={styles.vocabularyList}>
            {vocabularyStages.map((stage, index) => {
              const completedStage = vocabularyCompleted.includes(index + 1);
              return <View key={stage.title} style={styles.vocabularyRow}>
                <Ionicons name={completedStage ? "checkmark-circle" : "ellipse-outline"}
                  size={18} color={completedStage ? puzzle.success : puzzle.grape} />
                <Text style={[puzzleText.label, styles.vocabularyTitle]}>{stage.title}</Text>
                <Text style={puzzleText.caption}>{completedStage ? "Natapos" : "Hindi pa tapos"}</Text>
              </View>;
            })}
          </View>
          <PuzzleButton quiet onPress={() => router.push("/talasalitaan")}>Buksan ang Talasalitaan</PuzzleButton>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text accessibilityRole="header" style={puzzleText.heading}>Mga Larong Naitala</Text>
            {attempts.length > 0 && (
              <Pressable accessibilityRole="button" accessibilityLabel={exporting ? "Inihahanda ang CSV" : "Ilabas ang mga tala bilang CSV"}
                accessibilityState={{ disabled: exporting, busy: exporting }} disabled={exporting}
                onPress={() => void share()} onFocus={() => setFocused("export")} onBlur={() => setFocused(undefined)}
                style={({ pressed }) => [styles.export, focused === "export" && styles.focused, pressed && styles.pressed]}>
                <Ionicons name="download-outline" size={17} color={puzzle.grape} />
                <Text style={styles.exportLabel}>{exporting ? "Inihahanda ang CSV…" : "Ilabas ang CSV"}</Text>
              </Pressable>
            )}
          </View>
          {message !== "" && <Text accessibilityLiveRegion="polite" style={puzzleText.body}>{message}</Text>}
          <Panel key={player.id} label="Ibahagi ang Aking mga Tala"><ExportRecords id={player.id}/></Panel>
          {attempts.length > 0 || chart.length > 0 ? (
            <>
              <View style={styles.tabs} accessibilityRole="tablist">
                {views.map(({ id, label }) => (
                  <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: view === id }}
                    onPress={() => setView(id)} onFocus={() => setFocused(id)} onBlur={() => setFocused(undefined)}
                    style={({ pressed }) => [styles.tab, view === id && styles.tabSelected, focused === id && styles.focused, pressed && styles.pressed]}>
                    <Text style={[styles.tabLabel, view === id && styles.tabLabelSelected]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.list}>
                {view === "attempts" ? (
                  attempts.length ? attempts.map((attempt) => (
                    <AttemptRow key={attempt.id} attempt={attempt} open={expanded === attempt.id}
                      onToggle={() => setExpanded(expanded === attempt.id ? undefined : attempt.id)} />
                  )) : <Text style={styles.listMessage}>Wala pang naitalang laro.</Text>
                ) : (
                  chart.length ? chart.map(({ level, best, correct, wrong }) => (
                    <View key={level.id} style={styles.level}>
                      <Text style={styles.caption}>{getLevel(level.id) ? "Antas" : "Dating antas"} {level.number}</Text>
                      <Text style={styles.rowTitle}>{level.title}</Text>
                      {best && <View style={styles.best}>
                        <Ionicons name="star" size={16} color={puzzle.grape} />
                        <Text style={puzzleText.label}>Pinakamataas na puntos: {best.bestScore.toLocaleString()} · {best.stars} sa 3 bituin</Text>
                      </View>}
                      {correct + wrong > 0 && <>
                        <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                          <View style={[styles.correctBar, { width: `${100 * correct / maxSubmissions}%` }]} />
                          <View style={[styles.wrongBar, { width: `${100 * wrong / maxSubmissions}%` }]} />
                        </View>
                        <View style={styles.answerKey}>
                          <Text style={styles.correctText}>{correct} tama</Text>
                          <Text style={styles.wrongText}>{wrong} mali</Text>
                        </View>
                      </>}
                    </View>
                  )) : <Text style={styles.listMessage}>Maglaro ng isang antas para makita rito ang puntos.</Text>
                )}
              </View>
            </>
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Ionicons name="journal-outline" size={26} color={puzzle.grape} /></View>
              <Text style={styles.rowTitle}>Wala pang naitalang laro</Text>
              <Text style={puzzleText.body}>Makikita rito ang mga puntos at sagot mo kapag nagsimula ka nang maglaro.</Text>
              <PuzzleButton onPress={() => router.navigate("/levels?browse=trail")}>Tingnan ang mga Antas</PuzzleButton>
            </View>
          )}
        </View>
      </>}
    </HubScreen>
  );
}

function AttemptRow({ attempt, open, onToggle }: { attempt: Attempt; open: boolean; onToggle: () => void }) {
  const [focused, setFocused] = useState(false);
  const status = statuses[attempt.status];
  const date = new Date(attempt.completedAt ?? attempt.startedAt).toLocaleDateString("fil-PH", {
    month: "short", day: "numeric", year: "numeric",
  });

  return (
    <View style={styles.attempt}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={({ pressed }) => [styles.attemptButton, focused && styles.focused, pressed && styles.pressed]}>
        <View style={styles.attemptTop}>
          <View style={[styles.statusIcon, { backgroundColor: status.tint }]}>
            <Ionicons name={status.icon} size={19} color={status.color} />
          </View>
          <View style={styles.attemptCopy}>
            <Text style={styles.rowTitle}>{levelTitle(attempt.levelId)}</Text>
            <Text style={styles.caption}>{attemptStatusLabels[attempt.status]} · {date}</Text>
          </View>
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={puzzle.grape} />
        </View>
        <View style={styles.attemptStats}>
          <Text style={styles.attemptPoints}>{attempt.score.toLocaleString()} puntos</Text>
          <Text style={styles.caption}>{attempt.accuracy === null ? accuracyText(null) : `${accuracyText(attempt.accuracy)} tama`}</Text>
          <Text style={styles.caption}>{formatDuration(attempt.duration)} na paglalaro</Text>
        </View>
      </Pressable>
      {open && <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={puzzleText.body}>Hanap-Salita</Text>
          <Text style={puzzleText.label}>{attempt.wordHuntScore.toLocaleString()} puntos</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={puzzleText.body}>{gameLabels.crossword}</Text>
          <Text style={puzzleText.label}>{attempt.crosswordScore.toLocaleString()} puntos</Text>
        </View>
        <Text style={styles.caption}>{attempt.correct} tama · {attempt.wrong} mali · {attempt.hints} pahiwatig</Text>
        {attempt.status==="COMPLETED" && attempt.wrong>0 && <Review id={attempt.id} levelId={attempt.levelId}/>}
        {attempt.status === "COMPLETED" && <Text style={puzzleText.label}>{attempt.stars} sa 3 bituin</Text>}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  vocabularyList: { gap: 5 },
  vocabularyRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, padding: 8, borderRadius: 9, backgroundColor: puzzle.white },
  vocabularyTitle: { flex: 1, minWidth: 100 },
  heading: { gap: 2 },
  summary: { borderRadius: 23, backgroundColor: puzzle.grape, padding: 17, gap: 10, borderBottomWidth: 5, borderBottomColor: puzzle.ink },
  summaryTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  summaryCopy: { flex: 1 },
  summaryLabel: { color: puzzle.lilac, fontFamily: fonts.button, fontSize: 12 },
  points: { color: puzzle.white, fontFamily: fonts.heading, fontSize: 37, letterSpacing: -1.2 },
  trophy: { width: 58, height: 58, borderRadius: 17, backgroundColor: puzzle.sunshine, borderBottomWidth: 4, borderBottomColor: colors.yellowEdge, alignItems: "center", justifyContent: "center", transform: [{ rotate: "7deg" }] },
  segments: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 8, borderRadius: 4, backgroundColor: puzzle.ink },
  segmentComplete: { backgroundColor: puzzle.mint },
  summaryFooter: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 5 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: puzzle.lilac },
  metric: { flexGrow: 1, flexBasis: 79, paddingHorizontal: 3, gap: 2 },
  metricValue: { color: puzzle.ink, fontFamily: fonts.heading, fontSize: 20 },
  caption: { color: puzzle.ink, fontFamily: fonts.body, fontSize: 13 },
  section: { gap: 10 },
  sectionHeading: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", justifyContent: "space-between", gap: 7 },
  export: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, borderRadius: 11, borderWidth: 2, borderColor: "transparent", backgroundColor: puzzle.white },
  exportLabel: { color: puzzle.grape, fontSize: 13, fontFamily: fonts.button },
  tabs: { flexDirection: "row", backgroundColor: puzzle.lilac, borderRadius: 14, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", paddingVertical: 5, borderRadius: 10, borderWidth: 2, borderColor: "transparent" },
  tabSelected: { backgroundColor: puzzle.grape },
  tabLabel: { color: puzzle.grape, fontFamily: fonts.button, fontSize: 14, textAlign: "center" },
  tabLabelSelected: { color: puzzle.white },
  focused: { borderColor: puzzle.ink },
  pressed: { opacity: 0.72 },
  list: { ...surface, overflow: "hidden" },
  listMessage: { color: puzzle.ink, fontFamily: fonts.body, fontSize: 16, padding: 15 },
  attempt: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: puzzle.lilac },
  attemptButton: { padding: 11, gap: 8, borderRadius: 12, borderWidth: 2, borderColor: "transparent" },
  attemptTop: { flexDirection: "row", alignItems: "center", gap: 9 },
  statusIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  attemptCopy: { flex: 1, gap: 2 },
  rowTitle: { color: puzzle.ink, fontFamily: fonts.button, fontSize: 15 },
  attemptStats: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 3 },
  attemptPoints: { color: puzzle.grape, fontFamily: fonts.button, fontSize: 14 },
  details: { backgroundColor: puzzle.paper, marginHorizontal: 12, marginBottom: 12, borderRadius: 10, padding: 10, gap: 5 },
  detailRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 },
  level: { padding: 14, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: puzzle.lilac },
  best: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  track: { flexDirection: "row", height: 11, backgroundColor: puzzle.paper, borderRadius: 6, overflow: "hidden" },
  correctBar: { backgroundColor: puzzle.success },
  wrongBar: { backgroundColor: puzzle.error },
  answerKey: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 3 },
  correctText: { color: puzzle.success, fontFamily: fonts.body, fontSize: 13 },
  wrongText: { color: puzzle.error, fontFamily: fonts.body, fontSize: 13 },
  empty: { ...surface, padding: 15, gap: 8 },
  emptyIcon: { width: 44, height: 44, borderRadius: 13, backgroundColor: puzzle.lilac, alignItems: "center", justifyContent: "center" },
});
