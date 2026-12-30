import { useState } from "react";
import { Alert, Text } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import { getDocumentAsync } from "expo-document-picker";
import { shareAsync } from "expo-sharing";
import { profiles, recordAction } from "../database";
import { requireOwner, requireTeacher } from "../profilePins";
import { refreshPlayers } from "../store";
import { encode, decode, restore } from "../transfer";
import { Field, Panel, confirmAction, useJob } from "./Account";
import { PinInput } from "./PinInput";
import { PuzzleButton as Button, puzzleText as t } from "./PuzzleScreen";

async function save(password: string, id?: string, share = false) {
  const content = await encode(password, id);
  const name = `SALI_PUZZLE_${id ? "RECORDS_" + id : "BACKUP"}_${Date.now()}.${id ? "salirecord" : "salibackup"}`;
  const directory = share ? null : await Directory.pickDirectoryAsync();
  if (id) requireOwner(id);
  else requireTeacher();
  const file = directory ? directory.createFile(name, "application/octet-stream") : new File(Paths.cache, name);
  if (!directory) file.create();
  await file.write(content);
  if (!id) {
    if ((await file.text()) !== content) throw new Error("Hindi mabasa ang kopya. Pumili ng ibang folder.");
    recordAction("Paglikha ng backup");
  }
  if (share) await shareAsync(file.uri, { mimeType: "application/octet-stream" });
  else Alert.alert("Na-save ang file", name);
}
export function ExportRecords({ id }: { id: string }) {
  const { busy, run } = useJob();
  return (
    <>
      <Text style={t.caption}>Kasama ang pangalan at mga sagot. Ipadala lamang sa guro.</Text>
      <Button disabled={busy} onPress={() => run(() => save("", id, true))}>
        Ibahagi ang Aking mga Tala
      </Button>
      <Button quiet disabled={busy} onPress={() => run(() => save("", id))}>
        I-save sa Aparato
      </Button>
    </>
  );
}
export function Files() {
  const [password, P] = useState(""),
    [pin, N] = useState("");
  const [bundle, B] = useState<Awaited<ReturnType<typeof decode>>>();
  const { busy, run } = useJob();
  async function pick(full: boolean) {
    B(undefined);
    N("");
    const result = await getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
    if (result.canceled) {
      P("");
      return;
    }
    const file = new File(result.assets[0].uri);
    try {
      B(await decode(await file.text(), password, full));
    } finally {
      P("");
    }
  }
  const full = bundle?.kind === "backup";
  async function apply(replace: boolean) {
    N("");
    P("");
    if (!bundle) return;
    requireTeacher(pin);
    if (
      !(await confirmAction(
        replace ? "Palitan ang lahat ng tala?" : "Pagsamahin ang mga tala?",
        replace
          ? "Papalitan ang lahat ng lokal na profile at laro. Pumili ng folder para sa pangkaligtasang backup."
          : full
            ? "Mananatili ang kasalukuyang mga profile."
            : "Hindi napatunayan ang pinagmulan. Isama sa opisyal na tala pagkatapos ng iyong pagsusuri?",
      ))
    )
      return;
    if (replace) await save(password);
    const message = restore(bundle, pin, replace);
    refreshPlayers();
    B(undefined);
    Alert.alert("Matagumpay na naibalik ang mga tala.", message);
  }
  return (
    <>
      <Field secret label="Parirala para sa backup (12+ karakter)" value={password} set={P} />
      <Button
        disabled={busy}
        onPress={() =>
          run(async () => {
            P("");
            await save(password);
          })
        }
      >
        Gumawa ng Backup
      </Button>
      <Button disabled={busy} quiet onPress={() => run(() => pick(true))}>
        Ibalik ang Backup
      </Button>
      <Button disabled={busy} quiet onPress={() => run(() => pick(false))}>
        Mag-import ng Tala ng Mag-aaral
      </Button>
      {busy && <Text style={t.body}>Sandali…</Text>}
      {bundle && (
        <>
          <Text style={t.label}>
            {full ? "Backup" : "Hindi beripikado • Suriin bago tanggapin"} • {bundle.stamp}
          </Text>
          {bundle.data.players.map((p) => {
            const info = bundle.data.profiles.find((x) => x.player_id === p.id);
            const games = bundle.data.game_attempts.filter((a) => a.player_id === p.id);
            return (
              <Text key={String(p.id)} style={t.body}>
                {info?.name} ({p.nickname}) • {info?.grade} {info?.section} • {p.id} • {games.length} laro •{" "}
                {bundle.data.vocabulary_completions.filter((a) => a.player_id === p.id).length} gawain
                {!full &&
                  games.map(
                    (a) =>
                      `\n${a.level_id} • ${a.total_score} puntos • ${a.accuracy}% • ${a.stars} bituin • ${a.completed_at}`,
                  )}
              </Text>
            );
          })}
          {full && (
            <Text style={t.body}>
              Para palitan ang mga tala, maglagay sa itaas ng parirala para sa pangkaligtasang backup.
            </Text>
          )}
          <PinInput label="PIN ng guro" value={pin} onChange={N} />
          <Button disabled={busy} onPress={() => run(() => apply(false))}>
            Pagsamahin ang mga Tala
          </Button>
          {full && (
            <Button disabled={busy} quiet onPress={() => run(() => apply(true))}>
              Palitan ang Kasalukuyang mga Tala
            </Button>
          )}
          <Button
            quiet
            onPress={() => {
              B(undefined);
              N("");
              P("");
            }}
          >
            Kanselahin
          </Button>
        </>
      )}
      <Panel label="Mag-export ng mga Tala">
        {profiles().map((p) => (
          <Button key={p.id} disabled={busy} onPress={() => run(() => save("", p.id))}>
            {p.nickname}
          </Button>
        ))}
      </Panel>
    </>
  );
}
