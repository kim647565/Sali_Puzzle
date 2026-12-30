import { useState } from "react";
import { colors, fonts } from "../theme";
import { Text, Alert, View, StyleSheet } from "react-native";
import { printAsync, printToFileAsync } from "expo-print";
import { File, Directory } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { configure, filters, report, settings, types } from "../reports";
import { requireTeacher } from "../profilePins";
import { Field, useJob } from "./Account";
import { formatDuration } from "../engines/round";
import { getLevel } from "../data/levels";
import { vocabularyStages } from "../data/vocabularyActivities";
import { Choices, Detail, Figures, Fold, StudentBanner, ToolButton, ui } from "./StudentUI";
import { puzzleText as t } from "./PuzzleScreen";

function filename(student: string, type: number) {
  return (
    "SALI_PUZZLE_" +
    (student
      ? "STUDENT_REPORT_" + student
      : ["CLASS", "STUDENT", "SECTION", "LESSON", "VOCABULARY", "REVIEW"][type] + "_REPORT") +
    "_" +
    new Date().toISOString().slice(0, 10) +
    ".pdf"
  );
}
export function Reports({
  student = "",
  csv,
  exporting,
  notice,
  hasRecords,
}: {
  student?: string;
  csv: () => Promise<void>;
  exporting: boolean;
  notice: string;
  hasRecords: boolean;
}) {
  const [fields, F] = useState(filters.map(() => "")),
    [config, C] = useState(settings),
    [mode, M] = useState(0),
    [type, T] = useState(student ? 1 : 0);
  const { busy, run } = useJob();
  const r = report(fields, mode, student, type);
  async function output(action: number) {
    requireTeacher();
    const options = { html: r.html, width: student ? 595 : 842, height: student ? 842 : 595 };
    if (action === 1) return printAsync(options);
    const directory = action === 0 ? await Directory.pickDirectoryAsync() : null;
    requireTeacher();
    const { uri } = await printToFileAsync(options);
    requireTeacher();
    if (!directory) return shareAsync(uri, { mimeType: "application/pdf" });
    const file = directory.createFile(filename(student, type), "application/pdf");
    await file.write(await new File(uri).bytes());
    Alert.alert("Na-save ang ulat.");
  }
  const person = r.person;
  if (student && !person) return <Text style={t.body}>Walang nakitang tala para sa mag-aaral.</Text>;
  const options = student ? [1, 3, 4, 5] : [0, 2, 3, 4, 5];
  const disabled = busy || exporting;
  const filtered = !!mode || fields.some(Boolean);
  return (
    <>
      {person ? (
        <StudentBanner student={person.p}>
          <Figures
            items={[
              ["Puntos", person.points],
              ["Katumpakan", person.accuracy],
              ["Bituin", person.stars],
            ]}
          />
        </StudentBanner>
      ) : (
        <ClassOverview stats={r.overview} filtered={filtered} />
      )}
      <View style={ui.group}>
        <Text style={t.label}>Uri ng ulat</Text>
        <Choices
          items={options.map(
            (i) => ["Buod", "Buod", "Baitang at seksyon", "Aralin", "Talasalitaan", "Maling sagot"][i],
          )}
          value={options.indexOf(type)}
          choose={(i) => T(options[i])}
        />
      </View>
      <View style={ui.group}>
        <Fold
          icon="options-outline"
          label="Mga filter"
          detail={
            filtered
              ? [
                  fields
                    .map((x, i) => (x ? filters[i].split(" ")[0] + " " + x : ""))
                    .filter(Boolean)
                    .join(", "),
                  ["", "Hanap-Salita", "Krosword"][mode],
                ]
                  .filter(Boolean)
                  .join(" • ")
              : "Lahat ng petsa at laro"
          }
        >
          {filters.map((label, i) =>
            student && i < 3 ? null : (
              <Field
                key={label}
                label={label}
                value={fields[i]}
                set={(v) => F(fields.map((x, j) => (i === j ? v : x)))}
              />
            ),
          )}
          <Choices items={["Lahat ng laro", "Hanap-Salita", "Krosword"]} value={mode} choose={M} />
          <ToolButton
            icon="refresh-outline"
            label="Alisin ang mga filter"
            onPress={() => {
              F(filters.map(() => ""));
              M(0);
            }}
          />
        </Fold>
        <Fold icon="settings-outline" label="Mga ayos ng ulat">
          {["Pangalan ng paaralan", "Pangalan ng guro", "Napakahusay (%)", "Mahusay (%)", "Katamtaman (%)"].map(
            (label, i) => (
              <View key={label}>
                <Text style={t.caption}>{label}</Text>
                <Field label={label} value={config[i]} set={(v) => C(config.map((x, j) => (j === i ? v : x)))} />
              </View>
            ),
          )}
          <ToolButton
            primary
            label="I-save ang mga ayos"
            icon="checkmark-outline"
            disabled={disabled}
            onPress={() =>
              run(() => {
                configure(config);
                C(settings());
                Alert.alert("Na-save ang mga ayos.");
              })
            }
          />
        </Fold>
      </View>
      <Fold label="I-export ang ulat" icon="share-outline" detail="PDF, pag-print, pagbabahagi at CSV">
        <View style={ui.actions}>
          <ToolButton
            paired
            primary
            label="I-save ang PDF"
            icon="download-outline"
            disabled={disabled}
            onPress={() => run(() => output(0))}
          />
          <ToolButton
            paired
            label="I-print"
            icon="print-outline"
            disabled={disabled}
            onPress={() => run(() => output(1))}
          />
          <ToolButton
            paired
            label="Ibahagi"
            icon="share-social-outline"
            disabled={disabled}
            onPress={() => run(() => output(2))}
          />
          <ToolButton
            paired
            label="Buong CSV"
            icon="grid-outline"
            disabled={disabled || !hasRecords}
            onPress={() => void csv()}
          />
        </View>
        {filtered && (
          <Text style={t.caption}>
            Kasama sa CSV ang lahat ng tala {student ? "ng mag-aaral" : "ng aktibong klase"} kahit may filter.
          </Text>
        )}
        {(disabled || !!notice) && (
          <Text accessibilityLiveRegion="polite" style={t.body}>
            {disabled ? "Inihahanda ang file…" : notice}
          </Text>
        )}
      </Fold>
      <Text style={t.heading}>{type === 0 ? "Pagganap ng mga mag-aaral" : types[type]}</Text>
      {type === 4 ? (
        <View style={ui.card}>
          {vocabularyStages.map((v, i) => (
            <Detail
              key={v.title}
              label={v.title}
              value={
                person
                  ? person.vocab.some((x) => x.stage === i + 1)
                    ? "Natapos"
                    : "Walang tala sa saklaw"
                  : `${r.rows.filter((row) => row.vocab.some((x) => x.stage === i + 1)).length} sa ${r.count}`
              }
            />
          ))}
        </View>
      ) : type === 5 ? (
        <View style={ui.group}>
          {!r.rows.some((row) => row.errors.length) && (
            <Text style={t.body}>Walang detalyadong maling sagot sa saklaw.</Text>
          )}
          {r.rows
            .filter((row) => row.errors.length)
            .map((row) => (
              <View key={row.p.id} style={ui.card}>
                {!person && <Text style={t.heading}>{row.p.name || row.p.nickname}</Text>}
                {row.errors.map((e, i) => (
                  <View key={i} style={ui.group}>
                    <Text style={t.label}>{getLevel(e.id)?.title || "Dating aralin"}</Text>
                    {!!e.clue && <Text style={t.body}>{e.clue}</Text>}
                    <Detail label="Sagot" value={e.answer} />
                    <Detail label="Tamang salita" value={e.word || "Walang tiyak na tugma"} />
                  </View>
                ))}
              </View>
            ))}
        </View>
      ) : type === 3 ? (
        <View style={ui.group}>
          {!r.lessonRows.length && <Text style={t.body}>Walang aralin sa saklaw na ito.</Text>}
          {r.lessonRows.map((l) => (
            <Fold
              key={l.title}
              label={l.title}
              detail={l.games ? `${l.games} laro • ${l.accuracy} katumpakan` : "Wala pang natapos na laro"}
            >
              {!student && <Detail label="Nakatapos" value={`${l.done} sa ${l.tried}`} />}
              <Detail label="Karaniwang puntos" value={l.games ? l.score : "—"} />
              <Detail label="Oras bawat laro" value={l.games ? l.time : "—"} />
              <Detail label="Maling sagot" value={l.answers} />
              <Detail label="Mga salita" value={l.words} />
              <Detail label="Mga pahiwatig" value={l.clues} />
            </Fold>
          ))}
        </View>
      ) : (
        <>
          {person ? (
            <View style={ui.card}>
              <Performance row={person} />
            </View>
          ) : (
            r.rows.map((row) => (
              <Fold
                key={row.p.id}
                icon="person-outline"
                label={row.p.name || row.p.nickname}
                detail={
                  row.c + row.w
                    ? `${row.points.toLocaleString("fil-PH")} puntos • ${row.accuracy} katumpakan`
                    : "Wala pang naitalang sagot"
                }
              >
                <Performance row={row} showBest />
              </Fold>
            ))
          )}
          {person && (
            <Fold label="Pinakamataas na puntos bawat antas" icon="trophy-outline">
              {person.best.map((b) => (
                <Detail key={b.l.id} label={b.l.title} value={b.done ? b.score + " puntos" : "—"} />
              ))}
            </Fold>
          )}
          <Text style={t.caption}>{r.note}</Text>
        </>
      )}
    </>
  );
}

type Report = ReturnType<typeof report>;
function ClassOverview({ stats: s, filtered }: { stats: Report["overview"]; filtered: boolean }) {
  const answers = s.correct + s.wrong;
  if (!s.count)
    return (
      <View style={ui.card}>
        <Text style={t.label}>
          {filtered ? "Walang mag-aaral na tumugma sa mga filter." : "Wala pang aktibong mag-aaral."}
        </Text>
      </View>
    );
  return (
    <View style={ui.group}>
      <View style={ui.hero}>
        <View style={styles.between}>
          <Text style={[t.heading, ui.white]}>{filtered ? "Buod sa saklaw" : "Buong klase"}</Text>
          <Text style={[t.label, ui.white]}>{s.count} mag-aaral</Text>
        </View>
        {answers ? (
          <View style={ui.group}>
            <View style={styles.between}>
              <Text style={styles.score}>{s.accuracy}</Text>
              <Text style={[t.label, ui.white]}>Katumpakan</Text>
            </View>
            <View style={styles.track} accessible={false}>
              <View style={{ flex: s.correct, backgroundColor: colors.leaf }} />
              <View style={{ flex: s.wrong, backgroundColor: colors.amber }} />
            </View>
            <View style={styles.between}>
              <Text style={[t.label, { color: colors.leaf }]}>{s.correct} tama</Text>
              <Text style={[t.label, { color: colors.amber }]}>{s.wrong} mali</Text>
            </View>
          </View>
        ) : (
          <Text style={[t.body, ui.white]}>Wala pang naitalang sagot sa saklaw na ito.</Text>
        )}
        <Figures
          items={[
            ["Puntos", s.points],
            ["Bawat mag-aaral", s.average],
            ["Bituin", s.stars],
          ]}
        />
      </View>
      <Fold label="Pakikilahok ng klase" detail={`${s.started} sa ${s.count} ang nakapagsimula`} icon="people-outline">
        <Detail label="Hindi pa nagsisimula" value={s.count - s.started} />
        <Detail label="Tapos sa lahat ng antas" value={s.finished} />
        <Detail label="Mga aktibong mag-aaral sa talaan" value={`${s.active} sa ${s.registered}`} />
        <Text style={[t.label, styles.section]}>Kabuuan sa saklaw</Text>
        <Detail label="Natapos na antas" value={s.done} />
        <Detail label="Oras ng paglalaro" value={s.time} />
        <Detail label="Ginamit na pahiwatig" value={s.hints} />
      </Fold>
    </View>
  );
}

function Performance({ row, showBest = false }: { row: Report["rows"][number]; showBest?: boolean }) {
  const next = row.best.find((b) => !b.done);
  const best = row.best.filter((b) => b.done);
  const last = row.p.played ? new Date(row.p.played) : null;
  return (
    <>
      <View style={ui.note}>
        <Text style={t.label}>{row.indicator}</Text>
        <Text style={t.body}>{row.advice.trim()}</Text>
      </View>
      <Text style={t.label}>Pag-usad</Text>
      <Detail label="Natapos na antas" value={`${row.done} sa ${row.best.length}`} />
      <Detail label="Natapos na laro" value={`${row.completed.length} sa ${row.attempts.length}`} />
      {showBest && <Detail label="Mga bituin" value={row.stars} />}
      {next && <Detail label="Susunod na antas" value={next.l.number} />}
      <Detail
        label="Huling aktibidad"
        value={
          last && Number.isFinite(last.getTime())
            ? last.toLocaleString("fil-PH", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })
            : "Wala pa"
        }
      />
      <Text style={[t.label, styles.section]}>Mga sagot at oras</Text>
      <Detail label="Tama" value={row.c} />
      <Detail label="Mali" value={row.w} />
      <Detail label="Pahiwatig" value={row.h} />
      <Detail label="Oras ng paglalaro" value={formatDuration(row.d)} />
      <Text style={[t.label, styles.section]}>Mga laro at gawain</Text>
      <Detail label="Hanap-Salita" value={row.hunt + " puntos"} />
      <Detail label="Krosword" value={row.cross + " puntos"} />
      <Detail label="Talasalitaan" value={`${row.vocab.length} sa ${vocabularyStages.length}`} />
      {showBest && best.length > 0 && (
        <>
          <Text style={[t.label, styles.section]}>Pinakamataas na puntos bawat antas</Text>
          {best.map((b) => (
            <Detail key={b.l.id} label={b.l.title} value={b.score + " puntos"} />
          ))}
        </>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 },
  score: { fontFamily: fonts.heading, fontSize: 32, color: colors.white },
  track: { flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden" },
  section: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, marginTop: 4, color: colors.primary },
});
