import * as SecureStore from "expo-secure-store";
import { randomUUID } from "expo-crypto";
import * as Local from "expo-local-authentication";

const read = SecureStore.getItem,
  write = SecureStore.setItem;
const key = (id?: string) => (id ? `student.${id}.pin` : "teacher.pin");
let session: string | null = null;
export const teacherActive = () => session === "";
export function requireTeacher(pin?: string) {
  if (!teacherActive()) throw new Error("Kailangan ang pahintulot ng guro.");
  if (arguments.length && (typeof pin !== "string" || !verify("", pin))) throw new Error(pinError(""));
}
export function requireOwner(id: string) {
  if (!id || (session !== id && !teacherActive())) throw new Error("Walang pahintulot.");
}
export const logout = () => {
  session = null;
};
export const validPin = (pin: string) => /^\d{6}$/.test(pin);
export const configured = (id = "") => read(key(id)) !== null;
const lock = (id: string) => JSON.parse(read(key(id) + ".lock") ?? "[0,0]") as number[];
export const pinError = (id: string) =>
  lock(id)[1] > Date.now()
    ? "Masyadong maraming pagtatangka. Subukan muli sa loob ng 60 segundo."
    : "Mali ang iyong PIN.";
function check(id: string, ok: boolean) {
  const [n, until] = lock(id);
  if (until > Date.now()) return false;
  const count = ok ? 0 : n + 1;
  write(key(id) + ".lock", JSON.stringify(count >= 5 ? [0, Date.now() + 60000] : [count, 0]));
  return ok;
}
function verify(id: string, pin: string) {
  return check(id, validPin(pin) && read(key(id)) === pin);
}
function update(id: string, pin: string) {
  if (!validPin(pin) || pin === read(key(id))) throw new Error("Gumamit ng ibang PIN na may anim na numero.");
  write(key(id), pin);
  write(key(id) + ".lock", "[0,0]");
}
export function login(id: string, pin: string, setup: boolean) {
  if (!validPin(pin)) return false;
  if (setup) {
    if (configured(id) || (id && configured())) return false;
    update(id, pin);
  } else if (!verify(id, pin)) return false;
  session = id;
  return true;
}
export function issueStudent(pin: string) {
  const id = randomUUID();
  update(id, pin);
  return id;
}
export function resetStudent(id: string, pin: string, authorization: string) {
  requireTeacher(authorization);
  if (!id) throw new Error("Pumili ng mag-aaral.");
  update(id, pin);
}
export function changePin(old: string, next: string) {
  if (session === null) throw new Error("Pumasok muna.");
  if (!verify(session, old)) throw new Error(pinError(session));
  update(session, next);
}
export const recovery = () => ({ device: read("personal") === "yes", code: !!read("recovery") });
async function authenticate() {
  if (
    !(await Local.isEnrolledAsync()) ||
    !(await Local.authenticateAsync({ promptMessage: "Patunayan ang pagkakakilanlan", cancelLabel: "Kanselahin" }))
      .success
  )
    throw new Error("Hindi napatunayan ang pagkakakilanlan sa aparato.");
}
export async function configureRecovery(pin: string, device: boolean) {
  requireTeacher(pin);
  if (device) await authenticate();
  requireTeacher();
  const code = randomUUID().replace(/-/g, "");
  write(key("recovery") + ".lock", "[0,0]");
  write("personal", device ? "yes" : "no");
  write("recovery", code);
  return code;
}
export async function verifyRecovery(code: string, device = false) {
  if (device && recovery().device) {
    await authenticate();
    if (!recovery().device) throw new Error("Hindi pinahihintulutan ang aparato.");
  } else if (!check("recovery", /^[0-9a-f]{32}$/.test(code.trim()) && code.trim() === read("recovery")))
    throw new Error(pinError("recovery").replace("PIN", "kodigo"));
  const previous = read(key());
  const originalCode = read("recovery");
  const expires = Date.now() + 120000;
  let used = false;
  return (next: string) => {
    if (used || Date.now() > expires || previous !== read(key()) || originalCode !== read("recovery"))
      throw new Error("Kailangan munang patunayan muli ang pagkakakilanlan.");
    update("", next);
    used = true;
    write("recovery", "");
    logout();
  };
}
