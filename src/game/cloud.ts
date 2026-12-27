/**
 * Đăng nhập (tên + mật khẩu ở game/account.ts, Google hoặc Discord) và lưu ván chơi lên máy chủ (bảng `saves` trên Supabase, docs/supabase-saves.sql).
 * Luật đồng bộ nằm ở game/cloudSync.ts; file này nối với Supabase, hẹn giờ gửi và giữ trạng thái cho giao diện.
 * Bắt buộc đăng nhập mới vào game (người chơi chốt 2026-12-27). Đã đăng nhập mà mất mạng thì vẫn chơi bằng ván trên máy.
 * Chưa cấu hình Supabase (bản chạy thử trên máy) thì tắt hẳn, vào chơi không cần đăng nhập.
 */
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { emailOf, loginOf } from "./account";
import { makeSync, type Ask, type CloudPort, type Head, type Mark } from "./cloudSync";
import { giftLines, takeGifts, type GiftRow } from "./adminGift";
import { DEV_SKIP } from "./devSkip";
import { game, persist, pushToast, reloadSave, resetGame } from "./gameStore";
import { SAVE_EPOCH, backupRaw, clearSave, readRaw, writeRaw } from "./save";
import { createStore } from "./store";
import { SUPABASE_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "./supabase";

/** Gửi ván lên máy chủ mỗi bấy nhiêu phút (người chơi chốt 2026-12-27) */
const PUSH_MIN = 5;
/** Lỗi mạng thì giãn dần 1, 2, 4… tới mức này (tự đặt) */
const RETRY_MAX_MIN = 30;
/** Lúc mở game chờ máy chủ tối đa bấy lâu rồi vào chơi bằng ván trên máy (tự đặt) */
const BOOT_WAIT_MS = 4_000;
const TICK_MS = 15_000;
/** Trình duyệt chỉ cho gửi khoảng 64 KB khi trang đang đóng */
const KEEPALIVE_MAX = 60_000;
const AUTH_KEY = "ccn-auth";
const MARK_KEY = "ccn-cloud-v1";
const MIN = 60_000;

export interface CloudState {
  /** tat: chưa cấu hình; khach: chưa đăng nhập, không vào game được; kiem-tra: đang hỏi máy chủ lúc mở game; vao: đã đăng nhập */
  phase: "tat" | "khach" | "kiem-tra" | "vao";
  user: { id: string; name: string } | null;
  /** Đã so được với máy chủ từ lúc đăng nhập: chưa so xong thì chưa cho tạo nhân vật, kẻo đè lên nhân vật cũ */
  synced: boolean;
  /** Lần gửi / tải thành công gần nhất trong phiên này */
  okAt: number | null;
  busy: boolean;
  err: string | null;
  ask: Ask | null;
}

const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const hasSession = () => !!lsGet(AUTH_KEY);
const query = () => new URLSearchParams(globalThis.location?.search ?? "");
/** Vừa từ trang Google / Discord quay về */
const comingBack = () => { const q = query(); return q.has("code") || q.has("error"); };

export const cloud = createStore<CloudState>({
  phase: !SUPABASE_ENABLED || DEV_SKIP ? "tat" : hasSession() || comingBack() ? "kiem-tra" : "khach",
  user: null, synced: false, okAt: null, busy: false, err: null, ask: null,
});
const patch = (x: Partial<CloudState>) => cloud.set((s) => ({ ...s, ...x }));

function readMark(): Mark | null {
  try { return JSON.parse(lsGet(MARK_KEY) ?? "null"); } catch { return null; }
}
function writeMark(m: Mark | null) {
  try { if (m) localStorage.setItem(MARK_KEY, JSON.stringify(m)); else localStorage.removeItem(MARK_KEY); } catch { /* chặn lưu trữ */ }
}

let hiding = false;
let client: Promise<SupabaseClient> | null = null;
function sb() {
  client ??= import("@supabase/supabase-js").then(({ createClient }) => {
    const c = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { flowType: "pkce", storageKey: AUTH_KEY, detectSessionInUrl: false },
      global: { fetch: (url, o) => fetch(url, { ...o, keepalive: hiding && typeof o?.body === "string" && new Blob([o.body]).size < KEEPALIVE_MAX }) },
    });
    c.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_OUT" && cloud.get().user) { sync = null; patch({ phase: "khach", user: null, ask: null, err: "Phiên đã hết hạn, hãy đăng nhập lại để chơi tiếp." }); }
    });
    return c;
  });
  client.catch(() => { client = null; }); // tải thư viện hỏng vì mạng: lần sau thử lại
  return client;
}

function portOf(c: SupabaseClient, user: string): CloudPort {
  const fail = (e: { message: string }) => new Error(e.message.includes("epoch_cu") ? "Game đã có bản mới, hãy tải lại trang." : "Chưa lưu được lên máy chủ, sẽ tự thử lại.");
  return {
    async head() {
      const { data, error } = await c.from("saves")
        .select("rev,savedAt:data->lastSaved,epoch:data->epoch,name:data->character->>name,rank:data->progress->rank,stage:data->progress->stage,stones:data->progress->nguyenThach")
        .eq("user_id", user).maybeSingle();
      if (error) throw fail(error);
      if (!data) return null;
      const { rev, ...b } = data as unknown as { rev: number } & NonNullable<Head["brief"]>;
      return { rev, brief: b.name == null ? null : { ...b, savedAt: b.savedAt ?? 0, epoch: b.epoch ?? 0 } };
    },
    async read() {
      const { data, error } = await c.from("saves").select("rev,data").eq("user_id", user).maybeSingle();
      if (error) throw fail(error);
      return data && { rev: data.rev as number, raw: data.data ? JSON.stringify(data.data) : null };
    },
    async write(rev, raw) {
      const data = raw && JSON.parse(raw);
      const { data: rows, error } = rev === 0
        ? await c.from("saves").insert({ user_id: user, data }).select("rev")
        : await c.from("saves").update({ data }).eq("user_id", user).eq("rev", rev).select("rev");
      if (error?.code === "23505") return null; // đã có dòng: máy khác tạo trước
      if (error) throw fail(error);
      return (rows?.[0]?.rev as number | undefined) ?? null;
    },
  };
}

type Sync = ReturnType<typeof makeSync>;
let sync: Sync | null = null;
let nextAt = 0, fails = 0;

function load(raw: string | null) {
  const old = readRaw();
  if (raw) writeRaw(raw); else clearSave();
  if (reloadSave() || !raw) return true;
  if (old) { writeRaw(old); reloadSave(); }
  return false;
}

let gifts: (() => Promise<GiftRow[]>) | null = null;
let askPid: (() => Promise<number>) | null = null, pid: number | null = null;
/** ID là của tài khoản: nhân vật mới tạo hay ván lấy từ tài khoản khác thì ghi lại cho đúng. true = vừa ghi */
async function setPid(): Promise<boolean> {
  pid ??= (await askPid?.().catch(() => null)) ?? null;
  const c = game.get().character;
  if (!pid || !c || c.pid === pid) return false;
  game.set((s) => (s.character ? { ...s, character: { ...s.character, pid: pid! } } : s));
  persist();
  return true;
}

/** Nhận ID và thư quà của admin; true = ván vừa đổi, cần gửi lại. Không hỏi được thì thôi, lần sau hỏi lại */
async function receive(): Promise<boolean> {
  if (!game.get().character || cloud.get().ask) return false;
  const named = await setPid();
  return (await takeMail()) || named;
}

async function takeMail(): Promise<boolean> {
  if (!gifts) return false;
  const rows = await gifts().catch(() => []);
  const { character: c, progress: p } = game.get();
  if (!c || !p) return false;
  const r = takeGifts(c, p, rows);
  if (!r.got.length) return false;
  game.set((s) => ({ ...s, character: r.c, progress: r.p }));
  persist();
  for (const g of r.got) pushToast(g.note || "Quản trị gửi thư cho bạn", "info", giftLines(g.gift));
  return true;
}

/** Mỗi lúc chỉ một việc với máy chủ; lỗi thì ghi lại và hẹn thử sau */
let chain: Promise<unknown> = Promise.resolve();
function run(job: (s: Sync) => Promise<void>): Promise<void> {
  const next = chain.then(async () => {
    const s = sync;
    if (!s) return;
    patch({ busy: true });
    try {
      await job(s);
      if (await receive()) await s.push();
      fails = 0; nextAt = Date.now() + PUSH_MIN * MIN;
      patch({ err: null, synced: true, okAt: Date.now() });
    } catch (e) {
      nextAt = Date.now() + Math.min(2 ** fails++, RETRY_MAX_MIN) * MIN;
      patch({ err: e instanceof Error && e.message ? e.message : "Chưa lưu được lên máy chủ, sẽ tự thử lại." });
    } finally { patch({ busy: false }); }
  });
  chain = next;
  return next;
}

async function enter(c: SupabaseClient, u: User) {
  sync = makeSync(portOf(c, u.id), { user: u.id, epoch: SAVE_EPOCH, raw: readRaw, load, backup: backupRaw, mark: readMark, setMark: writeMark, ask: (ask) => patch({ ask }) });
  pid = null;
  askPid = async () => {
    const { data, error } = await c.rpc("my_pid");
    if (error) throw error;
    return data as number;
  };
  gifts = async () => {
    const { data, error } = await c.from("gifts").select("id,gift,note,created_at").eq("user_id", u.id).order("id", { ascending: false }).limit(50);
    if (error) throw error;
    return data as GiftRow[];
  };
  patch({ synced: false, user: { id: u.id, name: u.user_metadata.ten ?? u.user_metadata.full_name ?? u.email?.split("@")[0] ?? "" } });
  await run((s) => s.sync());
  patch({ phase: "vao" });
}

async function connect() {
  const q = query(), code = q.get("code"), denied = q.has("error");
  if (code || denied) {
    const url = new URL(location.href);
    for (const k of ["code", "error", "error_code", "error_description"]) url.searchParams.delete(k);
    if (url.hash.startsWith("#error")) url.hash = "";
    history.replaceState(null, "", url);
  }
  try {
    const c = await sb();
    if (code) {
      const { error } = await c.auth.exchangeCodeForSession(code);
      if (error) patch({ err: "Đăng nhập chưa xong, hãy thử lại." });
    } else if (denied) patch({ err: "Đăng nhập đã bị huỷ hoặc chưa xong. Ván trên máy không đổi." });
    const { data } = await c.auth.getSession();
    if (data.session) await enter(c, data.session.user);
    else if (hasSession()) throw new Error(); // phiên còn đó nhưng chưa làm mới được: đang mất mạng
    else patch({ phase: "khach" });
  } catch {
    nextAt = Date.now() + Math.min(2 ** fails++, RETRY_MAX_MIN) * MIN;
    patch({ err: "Chưa kết nối được máy chủ, sẽ tự thử lại." });
  }
}

let started = false;
/** Gọi một lần khi mở game. Trạng thái `kiem-tra` giữ màn chờ để không chơi trên ván cũ rồi mới biết máy chủ có ván mới hơn */
export function startCloud() {
  if (started || !SUPABASE_ENABLED || DEV_SKIP) return;
  started = true;
  if (cloud.get().phase === "kiem-tra") {
    const signedIn = () => !!cloud.get().user || hasSession();
    const open = () => { if (cloud.get().phase === "kiem-tra") patch({ phase: signedIn() ? "vao" : "khach" }); };
    void connect().then(open);
    setTimeout(() => { if (signedIn()) open(); }, BOOT_WAIT_MS);
  }
  const push = () => { if (cloud.get().ask) return; persist(); void run((s) => (cloud.get().synced ? s.push() : s.sync())); };
  setInterval(() => {
    if (cloud.get().phase !== "vao" || cloud.get().busy || Date.now() < nextAt) return;
    if (sync) push();
    else if (hasSession()) void connect();
  }, TICK_MS);
  document.addEventListener("visibilitychange", () => {
    if (!sync || cloud.get().phase !== "vao" || cloud.get().ask) return;
    hiding = document.hidden;
    if (hiding) push();
    else void run((s) => s.sync(false)); // quay lại: chỉ hỏi máy chủ có bản mới hơn không
  });
  // vừa tạo nhân vật: gửi luôn
  let had = !!game.get().character;
  game.subscribe(() => {
    const has = !!game.get().character;
    if (has && !had && sync && cloud.get().phase === "vao" && readRaw() === null) setTimeout(push, 0);
    had = has;
  });
}

/** Lỗi của máy chủ đổi thành câu cho người chơi */
function why(e: { code?: string; status?: number }) {
  if (e.code === "weak_password") return "Mật khẩu này quá yếu, hãy đổi mật khẩu khác.";
  if (e.status === 429) return "Thử quá nhiều lần. Đợi vài phút rồi thử lại.";
  if (e.code === "signup_disabled" || e.code === "email_provider_disabled") return "Máy chủ chưa mở đăng ký.";
  return "Chưa kết nối được máy chủ, hãy thử lại.";
}

async function welcome(c: SupabaseClient, u: User) {
  persist();
  patch({ err: null });
  await enter(c, u);
  return "xong";
}

/** "xong"; "khong-khop": sai mật khẩu hoặc tên chưa đăng ký (máy chủ cố ý không nói rõ); còn lại là câu báo lỗi */
export async function login(name: string, password: string): Promise<string> {
  try {
    const c = await sb(), { data, error } = await c.auth.signInWithPassword({ email: emailOf(name), password });
    if (error) return error.code === "invalid_credentials" ? "khong-khop" : why(error);
    return await welcome(c, data.user);
  } catch { return why({}); }
}

export async function register(name: string, password: string): Promise<string> {
  try {
    const c = await sb(), { data, error } = await c.auth.signUp({ email: emailOf(name), password, options: { data: { ten: loginOf(name) } } });
    if (error) return error.code === "user_already_exists" || error.code === "email_exists" ? "Tên này đã có người dùng. Nếu là của bạn thì mật khẩu chưa đúng." : why(error);
    if (!data.session || !data.user) return "Máy chủ chưa mở đăng ký.";
    return await welcome(c, data.user);
  } catch { return why({}); }
}

export type Provider = "google" | "discord";
/** Rời sang trang Google / Discord; đăng nhập xong được đưa về lại game kèm ?code= (connect() xử lý). Trả câu báo lỗi nếu không mở được */
export async function loginWith(provider: Provider): Promise<string | null> {
  persist();
  try {
    const { error } = await (await sb()).auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
    return error ? why(error) : null;
  } catch { return why({}); }
}

/** Đăng xuất: gửi nốt rồi thoát. Ván vẫn ở lại trên máy (người chơi chốt 2026-12-27) */
export async function signOut() {
  if (!cloud.get().ask) { persist(); await run((s) => s.push()); }
  sync = null;
  patch({ phase: "khach", user: null, synced: false, ask: null, err: null, okAt: null });
  await (await sb()).auth.signOut({ scope: "local" }).catch(() => {});
}

export const saveNow = () => { persist(); return sync ? run((s) => (cloud.get().synced ? s.push() : s.sync())) : connect(); };
export const chooseSave = (which: "may" | "may-chu") => { persist(); return run((s) => s.choose(which)); };

/** Xoá nhân vật ở máy này; đang đăng nhập thì báo máy chủ xoá theo. Đã đăng xuất thì chỉ xoá trên máy, ván máy chủ còn nguyên */
export function wipeGame() {
  if (DEV_SKIP) return resetGame();
  const m = readMark(), id = cloud.get().user?.id;
  resetGame();
  writeMark(m && hasSession() && (!id || id === m.user) ? { ...m, deleted: true } : null);
  if (sync) void run((s) => s.push());
}

