import { useEffect, useState, useRef } from "react";
import {
  AppState,
  DeviceEventEmitter,
  Image,
  Modal,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Text,
  View,
  type Permission,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import qr from "qrcode-generator";
import { create } from "zustand";
import {
  Classroom,
  classCode,
  deviceCode,
  devices,
  localIP,
  readLink,
  revoke,
  saveLink,
  studentCode,
  synchronize,
  type Link,
} from "../classroom";
import { profiles, loadEarnedPoints } from "../database";
import { refreshPlayers, useAppStore } from "../store";
import { teacherActive } from "../profilePins";
import { Field } from "./Account";
import { Detail, Fold, ToolButton, ui } from "./StudentUI";
import { puzzleText as t } from "./PuzzleScreen";
import { Screen } from "./Screen";

const net = NativeModules.SaliClassroom as
  | undefined
  | {
      addresses(): Promise<string[]>;
      start(ip: string): Promise<void>;
      stop(): void;
      exchange(ip: string, body: string): Promise<string>;
      respond(id: number, body: string): void;
      qr(bits: string, size: number): Promise<string>;
    };
const needsBuild = "Kailangan ang bagong Android build para sa koneksyon sa klase.";
async function permission() {
  if (!net) throw Error(needsBuild);
  if (Platform.OS === "android" && Platform.Version >= 37) {
    const p = "android.permission.ACCESS_LOCAL_NETWORK" as Permission;
    if (!(await PermissionsAndroid.check(p)) && (await PermissionsAndroid.request(p)) !== "granted")
      throw Error("Pahintulutan ang lokal na network sa mga setting ng app.");
  }
}
function stamp(iso?: string | null) {
  return iso ? new Date(iso).toLocaleString("fil-PH") : "Wala pa";
}
function message(e: unknown) {
  return e instanceof Error ? e.message : "Subukan muli.";
}
async function qrImage(ip: string, code: string) {
  const matrix = qr(0, "M");
  matrix.addData("SALI1|" + ip + "|" + code);
  matrix.make();
  const size = matrix.getModuleCount();
  let bits = "";
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) bits += matrix.isDark(i, j) ? "1" : "0";
  return net!.qr(bits, size);
}

type Session = { room: Classroom; ip: string; image: string };
export function useHost(enabled: boolean) {
  const [session, set] = useState<Session>();
  const [now, refresh] = useState(() => Date.now());
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const generation = useRef({ value: 0 });
  useEffect(() => {
    if (!enabled) return;
    const counter = generation.current;
    const unsub = useAppStore.subscribe((state) => {
      if (!state.teacher) set(undefined);
    });
    return () => {
      unsub();
      counter.value++;
      net?.stop();
    };
  }, [enabled]);
  useEffect(() => {
    if (!session || !enabled) return;
    const listener = DeviceEventEmitter.addListener("SaliFrame", ({ id, body }: { id: number; body: string }) => {
      if (!teacherActive() || AppState.currentState !== "active") {
        net?.respond(id, "closed");
        return;
      }
      try {
        const room = session.room;
        const reply = room.handle(body);
        net?.respond(id, reply);
        if (room.changed) {
          room.changed = false;
          refreshPlayers();
        }
      } catch {
        net?.respond(id, "invalid");
      }
    });
    const timer = setInterval(() => {
      const now = Date.now();
      for (const [key, p] of session.room.requests) if (now - p.seen >= 90000) session.room.requests.delete(key);
      refresh(now);
    }, 4000);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, [session, enabled]);
  function stop() {
    generation.current.value++;
    net?.stop();
    set(undefined);
    wait(false);
  }
  async function start(ip: string) {
    const token = ++generation.current.value;
    wait(true);
    fail("");
    try {
      await permission();
      const room = new Classroom();
      const image = await qrImage(ip, classCode(room.host));
      if (token !== generation.current.value || !teacherActive()) return;
      await net!.start(ip);
      if (token === generation.current.value && teacherActive()) set({ room, ip, image });
    } catch {
      fail("Hindi mabuksan ang klase. Suriin ang hotspot o Wi-Fi at pahintulot sa network.");
    } finally {
      wait(false);
    }
  }
  return { session, now, busy, error, start, stop, refresh: () => refresh(Date.now()) };
}
export function HostPanel({ host }: { host: ReturnType<typeof useHost> }) {
  const [ips, set] = useState<string[]>([]);
  const [err, fail] = useState("");
  async function find() {
    try {
      fail("");
      await permission();
      const list = (await net!.addresses()).filter(localIP);
      set(list);
      if (!list.length) fail("Buksan muna ang hotspot o kumonekta sa Wi-Fi.");
    } catch (e) {
      fail(message(e));
    }
  }
  function act(fn: () => void) {
    try {
      fail("");
      fn();
      refreshPlayers();
      host.refresh();
    } catch (e) {
      fail(message(e));
    }
  }
  const room = host.session?.room;
  const list = devices(),
    roster = profiles();
  const pending = room ? [...room.requests.values()].filter((p) => host.now - p.seen < 90000) : [];
  const online = (key: string) => !!room && host.now - (room.seen.get(key) ?? 0) < 45000;
  const count = list.filter((d) => online(d.public_key)).length;
  return (
    <>
      {host.session && room ? (
        <View style={ui.card}>
          <Text style={t.heading}>Aktibo ang klase</Text>
          <Image
            accessibilityLabel="QR code ng klase"
            source={{ uri: host.session.image }}
            style={{ width: 230, maxWidth: "100%", aspectRatio: 1, alignSelf: "center" }}
          />
          <Detail label="IP ng guro" value={host.session.ip} />
          <Detail label="Kodigo ng klase" value={classCode(room.host)} />
          <Text style={t.caption}>
            Panatilihing bukas ang Talaan ng Guro. Puwedeng isara ang panel na ito habang tumatanggap ng mga tala.
          </Text>
          <ToolButton label="Isara ang klase" icon="stop-circle-outline" onPress={host.stop} />
        </View>
      ) : (
        <View style={ui.card}>
          <Text style={t.label}>Iisang Wi-Fi o hotspot</Text>
          <Text style={t.body}>
            Ikonekta ang mga mag-aaral sa hotspot mo o sa parehong Wi-Fi. Piliin ang IP ng network na iyon para simulan
            ang klase.
          </Text>
          <ToolButton
            primary
            icon="wifi"
            label={ips.length ? "Hanapin muli ang network" : "Hanapin ang network"}
            disabled={host.busy}
            onPress={find}
          />
          {ips.map((ip) => (
            <ToolButton
              key={ip}
              label={"Simulan ang klase • " + ip}
              onPress={() => host.start(ip)}
              disabled={host.busy}
            />
          ))}
        </View>
      )}
      {!!(err || host.error) && (
        <Text accessibilityLiveRegion="polite" style={t.body}>
          {err || host.error}
        </Text>
      )}
      {!!room && <Text style={t.heading}>Hinihintay ang pag-apruba ({pending.length})</Text>}
      {room &&
        pending.map((p) => (
          <View key={p.peer} style={ui.card}>
            <Text style={t.heading}>{p.name}</Text>
            <Detail label="Palayaw" value={p.nickname} />
            <Detail label="Baitang at seksyon" value={p.grade + " • " + p.section} />
            <Detail label="ID" value={p.id} />
            <Detail label="Kodigo ng device" value={deviceCode(p.peer)} />
            <Text style={t.caption}>Ihambing ang kodigo sa screen ng mag-aaral bago aprubahan.</Text>
            <View style={ui.actions}>
              <ToolButton paired primary label="Aprubahan" onPress={() => act(() => room.approve(p.peer, p))} />
              <ToolButton paired label="Tanggihan" onPress={() => act(() => room.deny(p.peer))} />
            </View>
          </View>
        ))}
      <Text style={t.heading}>Mga device ({list.length})</Text>
      <Detail label="Nakakonekta" value={count} />
      <Detail label="Offline" value={list.length - count} />
      {list.map((d) => {
        const p = roster.find((x) => x.id === d.player_id);
        return (
          <Fold
            key={d.player_id}
            label={p?.name || p?.nickname || d.player_id}
            icon="phone-portrait-outline"
            detail={(online(d.public_key) ? "Nakakonekta" : "Offline") + " • Huling sync " + stamp(d.synced_at)}
          >
            <Detail label="Kabuuang puntos" value={loadEarnedPoints(d.player_id)} />
            <Detail label="ID" value={d.player_id} />
            <Detail label="Kodigo ng device" value={deviceCode(d.public_key)} />
            <ToolButton
              danger
              label="Alisin ang koneksyon"
              onPress={() =>
                act(() => {
                  room?.deny(d.public_key);
                  revoke(d.player_id);
                })
              }
            />
          </Fold>
        );
      })}
    </>
  );
}

const useSync = create<{ id: string; status: string; busy: boolean; tick: number }>(() => ({
  id: "",
  status: "",
  busy: false,
  tick: 0,
}));
function retry() {
  useSync.setState((s) => ({ tick: s.tick + 1 }));
}
export function StudentSync() {
  const id = useAppStore((s) => s.player?.id);
  const result = useAppStore((s) => s.round?.result?.completedAt);
  const vocabulary = useAppStore((s) => s.vocabularyCompleted.length);
  const tick = useSync((s) => s.tick);
  useEffect(() => {
    if (!id || !net) return;
    let active = true,
      busy = false;
    let confirmed = false;
    const live = () =>
      active &&
      useSync.getState().tick === tick &&
      useAppStore.getState().player?.id === id &&
      AppState.currentState === "active";
    async function run() {
      if (busy || !live()) return;
      busy = true;
      let status = "";
      try {
        const link = readLink(id!);
        if (!link) return;
        useSync.setState({ id, busy: true, status: "Kumokonekta…" });
        const response = await synchronize(link, (ip, body) => net!.exchange(ip, body), live, confirmed);
        confirmed = response === "synced";
        status = {
          pending: "Hinihintay ang pag-apruba ng guro.",
          synced: "Na-sync na ang mga tala.",
          denied: "Hindi pinayagan ang device. Makipag-ugnayan sa guro.",
          invalid: "Hindi tinanggap ang tala. Suriin ito kasama ng guro.",
          upload: "Subukan muli.",
        }[response];
      } catch (e) {
        status =
          message(e) === "CODE"
            ? "Hindi tugma ang kodigo. Suriin ang IP at kodigo ng klase."
            : message(e) === "SIZE"
              ? "Malaki ang tala. Gamitin ang paglipat sa file."
              : "Offline • Naka-save ang mga tala. Awtomatikong susubok muli.";
      } finally {
        busy = false;
        if (active && (status || useSync.getState().status)) useSync.setState({ id, status, busy: false });
      }
    }
    void run();
    const timer = setInterval(run, 15000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void run();
    });
    return () => {
      active = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [id, tick, result, vocabulary]);
  return null;
}
export function JoinClass({ id, nickname }: { id: string; nickname: string }) {
  const [visible, show] = useState(false);
  const [camera, scan] = useState(false);
  const [access, ask] = useCameraPermissions();
  const [err, fail] = useState("");
  const sync = useSync();
  const link = readLink(id);
  const [fields, set] = useState([
    link?.name || "",
    link?.grade || "",
    link?.section || "",
    link?.ip || "",
    link?.code || "",
  ]);
  const [name, grade, section, ip, code] = fields.map((x) => x.trim());
  async function join() {
    try {
      fail("");
      if (!name || !grade || !section || [name, grade, section].some((x) => x.length > 100))
        throw Error("Kumpletuhin ang pangalan, baitang at seksyon.");
      if (!localIP(ip) || !/^[A-F0-9]{12}$/i.test(code)) throw Error("Suriin ang IP at 12 karakter ng kodigo.");
      if (link && link.code !== code.toUpperCase())
        throw Error("Alisin muna ang dating koneksyon bago lumipat ng klase.");
      await permission();
      const next: Link = { ...link, id, nickname, name, grade, section, ip, code: code.toUpperCase() };
      saveLink(id, next);
      retry();
    } catch (e) {
      fail(message(e));
    }
  }
  function close() {
    show(false);
    scan(false);
  }
  return (
    <>
      <ToolButton label={link ? "Aking klase" : "Sumali sa klase"} icon="wifi" onPress={() => show(true)} />
      <Modal visible={visible} onRequestClose={close}>
        <Screen>
          <ToolButton label="Bumalik" icon="arrow-back" onPress={close} />
          <Text style={t.title}>Aking klase</Text>
          {!net ? (
            <Text style={t.body}>{needsBuild}</Text>
          ) : (
            <>
              <View style={ui.card}>
                <Text style={t.heading}>{nickname}</Text>
                <Detail label="ID" value={id} />
                <Detail label="Kodigo ng device" value={studentCode(id)} />
                {link && (
                  <>
                    <Text style={t.label} accessibilityLiveRegion="polite">
                      {sync.id === id ? sync.status : ""}
                    </Text>
                    <Detail label="Huling sync" value={stamp(link.last)} />
                    <ToolButton primary icon="sync" label="I-sync ngayon" disabled={sync.busy} onPress={retry} />
                    <ToolButton
                      danger
                      label="Alisin ang koneksyon"
                      onPress={() => {
                        saveLink(id, null);
                        fail("");
                        retry();
                      }}
                    />
                  </>
                )}
              </View>
              <Text style={t.body}>
                Kumonekta sa Wi-Fi o hotspot ng guro. I-scan ang QR o ilagay ang IP at kodigo ng klase.
              </Text>
              {camera && access?.granted && visible ? (
                <View style={ui.group}>
                  <CameraView
                    style={{ height: 260 }}
                    barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                    onBarcodeScanned={({ data }) => {
                      const [tag, address, key] = data.split("|");
                      if (tag !== "SALI1" || !localIP(address) || !/^[0-9A-F]{12}$/.test(key)) {
                        fail("Hindi QR ng klase ang nabasa.");
                        return;
                      }
                      scan(false);
                      fail("");
                      set((v) => [...v.slice(0, 3), address, key]);
                    }}
                  />
                  <ToolButton label="Itigil ang pag-scan" onPress={() => scan(false)} />
                </View>
              ) : (
                <ToolButton
                  label="I-scan ang QR"
                  icon="qr-code-outline"
                  onPress={async () => {
                    if (access?.granted || (await ask()).granted) scan(true);
                    else fail("Ilagay nang manu-mano ang IP at kodigo.");
                  }}
                />
              )}
              {["Buong pangalan", "Baitang", "Seksyon", "IP ng guro", "Kodigo ng klase"].map((label, i) => (
                <View key={label}>
                  <Text style={t.label}>{label}</Text>
                  <Field label={label} value={fields[i]} set={(x) => set((v) => v.map((a, j) => (i === j ? x : a)))} />
                </View>
              ))}
              {!!err && <Text style={t.body}>{err}</Text>}
              <Text style={t.caption}>
                Ipapadala ang pangalan, palayaw, baitang, seksyon at ID mo. Pagkaapruba, awtomatikong ibabahagi ang mga
                opisyal na resulta at sagot habang ginagamit ang app. Hindi kasama ang PIN o pagsasanay.
              </Text>
              <ToolButton
                primary
                label={link ? "I-update ang koneksyon" : "Sumali at ibahagi ang mga tala"}
                onPress={join}
                disabled={sync.busy}
              />
            </>
          )}
        </Screen>
      </Modal>
    </>
  );
}
