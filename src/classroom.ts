import { x25519 } from "@noble/curves/ed25519";
import { xchacha20poly1305 } from "@noble/ciphers/chacha";
import { hkdf } from "@noble/hashes/hkdf";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { getRandomBytes } from "expo-crypto";
import * as Secure from "expo-secure-store";
import { adminDb, profiles, recordAction, savePlayer, snapshot } from "./database";
import { requireOwner, requireTeacher } from "./profilePins";
import { syncRecords } from "./transfer";

export type Identity = { id: string; nickname: string; name: string; grade: string; section: string };
export type Request = Identity & { peer: string; seen: number };
export type Link = Identity & { ip: string; code: string; teacher?: string; last?: string; revision?: string };
export type Device = { player_id: string; public_key: string; synced_at: string | null; revision: string | null };
export type Status = "pending" | "denied" | "synced" | "upload" | "invalid";
type Exchange = (ip: string, frame: string) => Promise<string>;
const random = (n: number) => bytesToHex(getRandomBytes(n));
const publicKey = (secret: string) => bytesToHex(x25519.getPublicKey(hexToBytes(secret)));
const digest = (str: string) => bytesToHex(sha256(utf8ToBytes(str)));
export const classCode = (key: string) =>
  digest("SALI-class-1:" + key)
    .slice(0, 12)
    .toUpperCase();
export const deviceCode = (key: string) =>
  digest("SALI-device-1:" + key)
    .slice(0, 8)
    .toUpperCase();
export function localIP(ip: string) {
  const parts = ip.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255 || String(Number(p)) !== p))
    return false;
  const [a, b] = parts.map(Number);
  return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}
function assert(ok: unknown): asserts ok {
  if (!ok) throw Error("Hindi tugma ang kahilingan sa klase.");
}
function secret(key: string) {
  const saved = Secure.getItem(key);
  if (saved) return saved;
  const value = random(32);
  Secure.setItem(key, value);
  return value;
}
function studentKey(id: string) {
  requireOwner(id);
  return secret("class.student." + id);
}
export function studentCode(id: string) {
  return deviceCode(publicKey(studentKey(id)));
}
export function readLink(id: string): Link | null {
  requireOwner(id);
  return JSON.parse(Secure.getItem("class.link." + id) || "null");
}
export function saveLink(id: string, link: Link | null) {
  requireOwner(id);
  assert(!link || link.id === id);
  Secure.setItem("class.link." + id, JSON.stringify(link));
}
function shared(privateKey: string, peer: string, challenge: string, client: string, host: string) {
  assert(/^[0-9a-f]{64}$/.test(peer) && /^[0-9a-f]{48}$/.test(challenge));
  return hkdf(
    sha256,
    x25519.getSharedSecret(hexToBytes(privateKey), hexToBytes(peer)),
    hexToBytes(challenge),
    utf8ToBytes("sali-v1:" + client + ":" + host),
    32,
  );
}
function seal(key: Uint8Array, body: unknown, role: string) {
  const nonce = getRandomBytes(24);
  return (
    bytesToHex(nonce) +
    bytesToHex(xchacha20poly1305(key, nonce, utf8ToBytes(role)).encrypt(utf8ToBytes(JSON.stringify(body))))
  );
}
function open(key: Uint8Array, box: string, role: string) {
  const bytes = hexToBytes(box);
  return JSON.parse(
    new TextDecoder().decode(xchacha20poly1305(key, bytes.slice(0, 24), utf8ToBytes(role)).decrypt(bytes.slice(24))),
  );
}
export function devices() {
  return adminDb().getAllSync<Device>("SELECT * FROM classroom_devices");
}
export function revoke(id: string) {
  adminDb().runSync("DELETE FROM classroom_devices WHERE player_id=?", id);
  recordAction("Pag-alis ng koneksyon", id);
}
function validIdentity(p: Identity) {
  assert(typeof p.id === "string" && /^[a-zA-Z0-9_.-]{1,120}$/.test(p.id));
  for (const field of [p.name, p.nickname, p.grade, p.section])
    assert(typeof field === "string" && field.trim() && field.length <= 100 && !/[\u0000-\u001f]/.test(field));
}
export class Classroom {
  private readonly key: string;
  readonly host: string;
  changed = false;
  readonly requests = new Map<string, Request>();
  readonly seen = new Map<string, number>();
  readonly blocked = new Set<string>();
  private readonly challenges = new Map<string, number>();
  constructor() {
    requireTeacher();
    this.key = secret("class.host");
    this.host = publicKey(this.key);
  }
  approve(peer: string, displayed?: Identity) {
    const p = this.requests.get(peer);
    assert(p && p.seen > Date.now() - 90000 && !this.blocked.has(peer));
    if (displayed && (["id", "nickname", "name", "grade", "section"] as const).some((k) => displayed[k] !== p[k]))
      throw Error("Nagbago ang kahilingan. Suriin muli ang detalye.");
    const db = adminDb();
    const roster = profiles();
    const match = roster.find((x) => x.id === p.id);
    if (
      match &&
      (match.archived || (match.nickname !== p.nickname && match.nickname !== p.nickname + "-" + deviceCode(peer)))
    )
      throw Error("Suriin muna ang ID at palayaw sa talaan.");
    if (devices().some((x) => x.player_id === p.id)) throw Error("May nakakabit nang device sa ID na ito.");
    db.withTransactionSync(() => {
      if (!match) {
        const nick = roster.some((x) => x.nickname.toLowerCase() === p.nickname.toLowerCase())
          ? p.nickname + "-" + deviceCode(peer)
          : p.nickname;
        savePlayer(p.id, nick);
        db.runSync(
          "INSERT INTO profiles(player_id,name,grade,section) VALUES(?,?,?,?)",
          p.id,
          p.name,
          p.grade,
          p.section,
        );
        db.runSync("INSERT INTO pending_pin VALUES(?)", p.id);
      }
      db.runSync("INSERT INTO classroom_devices(player_id,public_key) VALUES(?,?)", p.id, peer);
      recordAction("Pag-apruba ng device", p.id);
    });
    this.requests.delete(peer);
  }
  deny(peer: string) {
    requireTeacher();
    this.requests.delete(peer);
    this.blocked.add(peer);
  }
  handle(frame: string) {
    requireTeacher();
    if (frame === "SALI/1") {
      for (const [token, expiry] of this.challenges) if (expiry < Date.now()) this.challenges.delete(token);
      assert(this.challenges.size < 256);
      const token = random(24);
      this.challenges.set(token, Date.now() + 30000);
      return JSON.stringify({ host: this.host, token });
    }
    const { peer, token, box } = JSON.parse(frame);
    assert((this.challenges.get(token) ?? 0) > Date.now());
    this.challenges.delete(token);
    const key = shared(this.key, peer, token, peer, this.host);
    const msg = open(key, box, "request");
    let result: Status;
    try {
      result = this.receive(peer, msg);
    } catch {
      result = "invalid";
    }
    return seal(key, { result }, "reply");
  }
  private receive(
    peer: string,
    msg: { profile: Identity; revision: string; bundle?: ReturnType<typeof snapshot> },
  ): Status {
    const { id, name, nickname, grade, section } = msg.profile;
    validIdentity(msg.profile);
    assert(/^[a-f0-9]{64}$/.test(msg.revision));
    if (this.blocked.has(peer)) return "denied";
    const list = devices();
    const known = list.find((x) => x.public_key === peer);
    if (!known) {
      if (list.some((x) => x.player_id === id)) return "denied";
      for (const [key, p] of this.requests) if (p.seen < Date.now() - 90000) this.requests.delete(key);
      assert(this.requests.has(peer) || this.requests.size < 80);
      this.requests.set(peer, { id, name, nickname, grade, section, peer, seen: Date.now() });
      return "pending";
    }
    if (known.player_id !== id || !profiles().some((x) => x.id === id && !x.archived)) return "denied";
    this.seen.set(peer, Date.now());
    if (known.revision === msg.revision) return "synced";
    if (!msg.bundle) return "upload";
    assert(digest(JSON.stringify(msg.bundle.data)) === msg.revision);
    syncRecords(msg.bundle, id, peer, msg.revision);
    this.changed = true;
    return "synced";
  }
}

export async function synchronize(link: Link, exchange: Exchange, stillActive: () => boolean, confirmed = false) {
  const { ip, id, nickname, name, grade, section } = link;
  assert(localIP(ip));
  validIdentity(link);
  const privateKey = studentKey(id),
    peer = publicKey(privateKey);
  // Reuse the acknowledged revision only within a single foreground worker.
  // A completed round, vocabulary stage, manual retry or login creates a new worker.
  let bundle: ReturnType<typeof snapshot> | undefined;
  function prepare() {
    bundle = snapshot(id);
    bundle.data.players[0].last_active_at = bundle.data.players[0].created_at;
    return digest(JSON.stringify(bundle.data));
  }
  let revision = confirmed ? link.revision : undefined;
  let teacher = link.teacher;
  async function send(upload: boolean): Promise<Status> {
    const { host, token } = JSON.parse(await exchange(ip, "SALI/1"));
    if (classCode(host) !== link.code || (teacher && host !== teacher)) throw Error("CODE");
    assert(stillActive());
    requireOwner(id);
    teacher = host;
    revision ??= prepare();
    const key = shared(privateKey, host, token, peer, host);
    const box = seal(
      key,
      { profile: { id, nickname, name, grade, section }, revision, bundle: upload ? bundle : undefined },
      "request",
    );
    if (box.length > 8300000) throw Error("SIZE");
    assert(stillActive());
    requireOwner(id);
    return open(key, await exchange(ip, JSON.stringify({ peer, token, box })), "reply").result;
  }
  let result = await send(false);
  if (result === "upload") {
    assert(stillActive());
    requireOwner(id);
    if (!bundle) revision = prepare();
    result = await send(true);
  }
  assert(stillActive());
  requireOwner(id);
  if ((result === "synced" && (!confirmed || bundle)) || (result === "pending" && !link.teacher)) {
    saveLink(id, { ...link, teacher, ...(result === "synced" ? { revision, last: new Date().toISOString() } : {}) });
  }
  return result;
}
