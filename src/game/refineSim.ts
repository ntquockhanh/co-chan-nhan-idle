// Luyện hóa chủ động — logic thuần (nguyên tác và số liệu: data/refineSim.ts).
// Trạng thái RfState chạy theo nhịp RF_TICK; rfAct / rfTick trả bản mới; ngẫu nhiên lấy từ seed trong trạng thái.
// Luyện hóa tự động (tickGu) vẫn giữ nguyên; phiên chủ động tạm dừng nó và khôi phục khi kết thúc.
import type { Progress } from "./types";
import {
  RF_ATK_GAP_DOWN, RF_ATK_GAP_UP, RF_ATK_INTERVAL, RF_ATK_WARN, RF_CONSOLIDATE_T, RF_POUR_MULT, RF_PUSH_OUT, RF_REFILL_FRAC, RF_TICK,
} from "../data/refineSim";
import { XP_REFINE } from "../data/pathTraits";
import { canRefine, cloneGuState, defOf } from "./guSystem";
import { gainPathXp } from "./paths";
import { STONE_ESSENCE } from "./progression";

const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, 40); };
function nextRand(a: number): [number, number] {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

export type RfStatus = "run" | "done" | "stop";
export interface RfState {
  uid: string;
  t: number;
  rng: number;
  locked: number;          // ý chí còn lại đã chốt (phần đã củng cố không mất)
  tentative: number;       // phần vừa chiếm được, chưa củng cố
  willMax: number;
  pour: number;            // chân nguyên rót mỗi giây khi giữ nút
  pouring: boolean;
  consolidUntil: number | null;
  essence: number;         // chân nguyên trong không khiếu (bắt đầu = hiện có)
  cap: number;
  used: number;            // chân nguyên đã dùng (kể cả bị đẩy ra)
  refilled: number;        // chân nguyên nạp từ nguyên thạch
  stonesUsed: number;
  stonesLeft: number;
  refillStones: number;    // số viên mỗi lần hút
  atkGap: number;          // hệ số khoảng cách phản kích
  nextAtk: number;
  hits: number;
  status: RfStatus;
  resume: boolean;         // trước đó đang luyện hóa tự động Cổ này
  events: string[];
}

const say = (s: RfState, m: string) => { s.events = [m, ...s.events].slice(0, 3); };
function roll(s: RfState) { const [v, n] = nextRand(s.rng); s.rng = n; return v; }
const copy = (s: RfState): RfState => ({ ...s, events: [...s.events] });
function scheduleAtk(s: RfState) {
  const [lo, hi] = RF_ATK_INTERVAL;
  s.nextAtk = s.t + (lo + (hi - lo) * roll(s)) * s.atkGap;
}

/** Có luyện hóa chủ động được không (cùng điều kiện với luyện hóa tự động) */
export function rfCan(p: Progress, uid: string) {
  const g = p.gu.find((x) => x.uid === uid);
  return !!g && !g.refined && canRefine(defOf(g), p.rank);
}

/** Bắt đầu phiên. `cap` = dung lượng không khiếu, `nurtureMax` = ôn dưỡng tối đa mỗi giây (nurtureMaxOf). */
export function rfStart(p: Progress, uid: string, cap: number, nurtureMax: number, seed: number): RfState {
  const g = p.gu.find((x) => x.uid === uid)!;
  const gap = defOf(g).rank - p.rank;
  const s: RfState = {
    uid, t: 0, rng: seed | 0,
    locked: g.will, tentative: 0, willMax: g.willMax,
    pour: nurtureMax * RF_POUR_MULT, pouring: false, consolidUntil: null,
    essence: p.chanNguyen, cap, used: 0, refilled: 0,
    stonesUsed: 0, stonesLeft: p.nguyenThach, refillStones: Math.max(1, Math.ceil((cap * RF_REFILL_FRAC) / STONE_ESSENCE)),
    atkGap: gap >= 0 ? RF_ATK_GAP_UP ** gap : RF_ATK_GAP_DOWN ** -gap,
    nextAtk: 0, hits: 0, status: "run",
    resume: p.activity === "luyen-hoa" && p.refiningUid === uid,
    events: [],
  };
  scheduleAtk(s);
  return s;
}

/** Tạm dừng luyện hóa tự động của Cổ này trong lúc chơi chủ động (tránh hao hai lần) */
export function rfBegin(p: Progress, uid: string): Progress {
  if (p.activity !== "luyen-hoa" || p.refiningUid !== uid) return p;
  return { ...p, activity: "nghi", refiningUid: null };
}

export type RfAction = { k: "rot"; on: boolean } | { k: "cung" } | { k: "hut" } | { k: "dung" };

export function rfAct(s0: RfState, a: RfAction): RfState {
  if (s0.status !== "run") return s0;
  const s = copy(s0);
  if (a.k === "rot") s.pouring = a.on;
  else if (a.k === "cung") {
    if (s.consolidUntil != null || s.tentative <= 0) return s0;
    s.consolidUntil = s.t + RF_CONSOLIDATE_T;
  } else if (a.k === "hut") {
    if (s.stonesLeft < s.refillStones || s.essence >= s.cap) return s0;
    const add = Math.min(s.cap - s.essence, s.refillStones * STONE_ESSENCE);
    s.stonesLeft -= s.refillStones; s.stonesUsed += s.refillStones;
    s.essence += add; s.refilled += add;
  } else if (a.k === "dung") {
    s.status = "stop";
    if (s.tentative > 0) say(s, "Dừng tay — phần chưa củng cố tan mất.");
  }
  return s;
}

export const rfWill = (s: RfState) => Math.max(0, s.locked - s.tentative);
export const rfWarning = (s: RfState) => s.status === "run" && s.nextAtk - s.t <= RF_ATK_WARN;

export function rfTick(s0: RfState, dt = RF_TICK): RfState {
  if (s0.status !== "run") return s0;
  const s = copy(s0);
  s.t += dt;
  // củng cố xong
  if (s.consolidUntil != null && s.t >= s.consolidUntil) {
    s.locked = rfWill(s); s.tentative = 0; s.consolidUntil = null;
    if (s.locked <= 0) { s.locked = 0; s.status = "done"; say(s, "Ý chí Cổ tan hết — luyện hóa thành công!"); return s; }
  }
  // rót chân nguyên (không rót được khi đang củng cố)
  if (s.pouring && s.consolidUntil == null) {
    const use = Math.min(s.pour * dt, s.essence, rfWill(s));
    s.essence -= use; s.used += use; s.tentative += use;
    if (s.essence <= 0) say(s, "Chân nguyên cạn — hút nguyên thạch để bổ sung.");
    if (rfWill(s) <= 0) { s.locked = 0; s.tentative = 0; s.status = "done"; say(s, "Ý chí Cổ tan hết — luyện hóa thành công!"); return s; }
  }
  // Cổ phản kích
  if (s.t >= s.nextAtk) {
    s.hits++;
    const lost = s.tentative;
    s.tentative = 0; s.consolidUntil = null;
    if (s.pouring) {
      const push = Math.min(s.essence, s.pour * RF_PUSH_OUT);
      s.essence -= push; s.used += push;
      say(s, `Cổ phản kích đúng lúc đang rót — mất ${Math.round(lost)} tiến độ chưa củng cố, ${Math.round(push)} chân nguyên bị đẩy ra.`);
    } else say(s, lost > 0 ? `Cổ phản kích — mất ${Math.round(lost)} tiến độ chưa củng cố.` : "Cổ phản kích — không mất gì.");
    scheduleAtk(s);
  }
  return s;
}

/** Áp kết quả vào Progress (bất biến). Phần chưa củng cố không được tính. */
export function settleRefine(p: Progress, s: RfState, cap: number): Progress {
  const next = cloneGuState(p);
  const g = next.gu.find((x) => x.uid === s.uid);
  next.chanNguyen = Math.max(0, Math.min(cap, next.chanNguyen + s.refilled - s.used));
  next.nguyenThach = Math.max(0, next.nguyenThach - s.stonesUsed);
  if (!g || g.refined) return next;
  g.will = s.status === "done" ? 0 : Math.min(g.willMax, Math.max(0, s.locked));
  if (g.will <= 0) {
    g.will = 0; g.refined = true; g.satiety = 100; g.durability = 100;
    gainPathXp(next, defOf(g).path, XP_REFINE);
    if (next.refiningUid === g.uid) { next.refiningUid = null; next.activity = "nghi"; }
    log(next, `Luyện hóa thành công ${defOf(g).name}${g.vital ? " — bản mệnh Cổ đã kết nối sinh mệnh" : ""}.`);
  } else {
    log(next, `Luyện hóa chủ động ${defOf(g).name}: ý chí còn ${Math.ceil(g.will).toLocaleString("vi-VN")}/${g.willMax.toLocaleString("vi-VN")}.`);
    if (s.resume) { next.activity = "luyen-hoa"; next.refiningUid = g.uid; }
  }
  return next;
}

