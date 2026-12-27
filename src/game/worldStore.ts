// Kho dữ liệu chung giữa người chơi (truyền thừa chung, tổ đội, thú triều).
// - Bản demo đăng trên Claude: dùng kho chung của trang (mọi người mở trang thấy cùng dữ liệu).
// - Chạy trên máy (Vite): chưa có máy chủ → giả lập bằng localStorage (các nhân vật trên cùng trình duyệt dùng chung).
// Sau này có máy chủ thật chỉ cần thêm một bản WorldStore mới cùng giao diện.

export type Doc = Record<string, unknown>;
export interface WorldStore {
  kind: "chung" | "may";
  get(col: string, id: string): Promise<Doc | null>;
  /** Đọc → sửa → ghi một tài liệu (có khóa ngắn để hai người không ghi đè nhau). `fn` trả null = không ghi */
  mutate(col: string, id: string, fn: (prev: Doc | null) => Doc | null): Promise<Doc | null>;
  /** Lọc một bộ sưu tập theo một trường */
  query(col: string, field: string, op: "==" | "array-contains", value: unknown): Promise<Doc[]>;
  /** Theo dõi một tài liệu theo thời gian thực; trả hàm hủy */
  watch(col: string, id: string, cb: (d: Doc | null) => void): () => void;
}
/** Kho chung không nhận giá trị undefined: bỏ hết trước khi ghi */
const clean = (d: Doc): Doc => JSON.parse(JSON.stringify(d));
/** Theo dõi bằng cách đọc lại định kỳ (khi kho không có kênh thời gian thực) */
const POLL_MS = 700;
function pollWatch(get: () => Promise<Doc | null>, cb: (d: Doc | null) => void) {
  let last = "\u0000", live = true;
  const tick = async () => {
    if (!live) return;
    const d = await get().catch(() => undefined);
    if (d !== undefined) { const k = JSON.stringify(d); if (k !== last) { last = k; cb(d); } }
    if (live) setTimeout(tick, POLL_MS);
  };
  void tick();
  return () => { live = false; };
}

const safeId = (s: string) => s.replace(/[^A-Za-z0-9_.~:@+-]/g, "-").slice(0, 190);

// ── Giả lập trên máy ──
const LOCAL_KEY = "ccn-world-v2";
type LocalData = Record<string, Record<string, Doc>>;
const readLocal = (): LocalData => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "{}"); } catch { return {}; } };
const writeLocal = (d: LocalData) => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(d)); } catch { /* đầy bộ nhớ */ } };
const match = (d: Doc, field: string, op: string, value: unknown) =>
  op === "==" ? d[field] === value : Array.isArray(d[field]) && (d[field] as unknown[]).includes(value);
export const localStore: WorldStore = {
  kind: "may",
  async get(col, id) { return readLocal()[col]?.[safeId(id)] ?? null; },
  async mutate(col, id, fn) {
    const d = readLocal();
    const next = fn(d[col]?.[safeId(id)] ?? null);
    if (next == null) return d[col]?.[safeId(id)] ?? null;
    d[col] = { ...(d[col] ?? {}), [safeId(id)]: next };
    writeLocal(d);
    return next;
  },
  async query(col, field, op, value) { return Object.values(readLocal()[col] ?? {}).filter((x) => match(x, field, op, value)); },
  watch(col, id, cb) { return pollWatch(() => localStore.get(col, id), cb); },
};

/* eslint-disable @typescript-eslint/no-explicit-any */
// ── Kho chung của trang Claude (capability db) ──
const HOLDER = Math.random().toString(36).slice(2); // một tab = một người giữ khóa
const LEASE_MS = 1000;
function claudeStore(): Promise<WorldStore | null> {
  const cl = (globalThis as any).claude;
  if (!cl?.use) return Promise.resolve(null);
  return Promise.race([cl.use("db") as Promise<any>, new Promise((r) => setTimeout(() => r(null), 10_000))])
    .then((db: any) => {
      if (!db) return null;
      const store: WorldStore = {
        kind: "chung",
        async get(col, id) { const s = await db.collection(col).doc(safeId(id)).get(); return s.exists ? (s.data() as Doc) : null; },
        async mutate(col, id, fn) {
          const ref = db.collection(col).doc(safeId(id));
          // khóa ngắn (tối thiểu 1 giây, không có lệnh nhả — tự hết hạn); cùng một tab giữ cùng holder nên tự gia hạn được
          for (let i = 0; i < 10; i++) {
            const lease = await ref.acquire({ holder: HOLDER, ttlMs: LEASE_MS });
            if (!lease.acquired) { await new Promise((r) => setTimeout(r, 250 + Math.random() * 400)); continue; }
            const s = await ref.get();
            const prev = s.exists ? (s.data() as Doc) : null;
            const next = fn(prev ? JSON.parse(JSON.stringify(prev)) : null);
            if (next == null) return prev;
            const out = clean(next);
            await ref.set(out);
            return out;
          }
          throw new Error("Kho chung đang bận, thử lại sau.");
        },
        async query(col, field, op, value) {
          const s = await db.collection(col).where(field, op, value).limit(1000).get();
          return s.docs.map((d: any) => d.data() as Doc).filter(Boolean);
        },
        watch(col, id, cb) {
          const ref = db.collection(col).doc(safeId(id));
          if (typeof ref.onSnapshot !== "function") return pollWatch(() => store.get(col, id), cb);
          const off = ref.onSnapshot((s: any) => cb(s.exists ? (s.data() as Doc) : null), () => { /* mất kết nối: giữ bản cũ */ });
          return typeof off === "function" ? off : () => {};
        },
      };
      return store;
    })
    .catch(() => null);
}

let shared: Promise<WorldStore | null> | null = null;
/** Kho dùng cho phiên này: kho chung nếu trang có, không thì giả lập trên máy */
export async function worldStore(): Promise<WorldStore> {
  shared ??= claudeStore();
  return (await shared) ?? localStore;
}

/** Mã người chơi trên máy này (phân biệt nhân vật trùng tên trong kho chung) */
export function playerTag(c: { name: string; firstName?: string }) {
  let id = "";
  try { id = localStorage.getItem("ccn-device") ?? ""; if (!id) { id = Math.random().toString(36).slice(2, 8); localStorage.setItem("ccn-device", id); } } catch { /* không có localStorage */ }
  return `${c.firstName ?? c.name}#${id}`;
}
export const showWho = (w: string) => String(w).split("#")[0];
