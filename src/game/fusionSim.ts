// Hợp luyện mô phỏng — logic thuần (nguyên tác và số liệu: data/fusionSim.ts).
// Trạng thái FsState chạy theo nhịp FS_TICK; fsAct / fsTick trả bản mới (không đột biến), ngẫu nhiên lấy từ seed trong trạng thái
// → cùng seed + cùng chuỗi thao tác cho cùng kết quả (sau này máy chủ kiểm lại được). settleFusion áp kết quả vào Progress.
import type { Progress } from "./types";
import { GU_GAME, ITEMS, type RecipeDef } from "../data/guGame";
import { lootName } from "../data/exploreLoot";
import { XP_FUSION_FAIL, XP_FUSION_OK } from "../data/pathTraits";
import {
  FS_ABORT_BACKLASH, FS_BACKLASH_HP, FS_DRIFT, FS_ESSENCE_DRAIN, FS_JOLT, FS_JOLT_CHANCE, FS_LATE_JOLT, FS_LIGHT_BAND, FS_LIGHT_DECAY,
  FS_LIGHT_START, FS_MIN_THREADS, FS_OVERLIGHT, FS_OVERLIGHT_BURN, FS_PROGRESS_RATE, FS_QUALITY_POW, FS_RANK_GAP, FS_REINFORCE,
  FS_REMNANT_HIDE, FS_SENSE_REALM, FS_SENSE_REFUND, FS_SKILL_DRIFT, FS_SOUL_HEAL_PER_HOUR, FS_SOUL_WOUND, FS_SOUL_WOUND_MAX,
  FS_STEPS, FS_STEP_WINDOW, FS_STONE_LIGHT, FS_TARGET, FS_THREAD_MAX, FS_THREAD_START, FS_THROWS_EXPECTED, FS_TICK,
  FS_WRONG_FIRE_LOSS, FS_WEAK_THREAD, FS_WEAK_LOSS, FS_DROP_GRACE, FS_FIRE_SWITCH, FS_MELT_TIME, FS_OFFBAND_LOSS, FS_WRONG_MAT_LOSS,
  FS_PROC_SPEED, FS_PROC_HALF_WIDTH, FS_PROC_REALM_WIDEN, FS_PROC_CENTER, FS_PURITY_STEP, FS_PURITY_NOTCH, FS_PURITY_OVER_MULT,
  FS_PURITY_RAW, FS_PURITY_BURNT, type FireMode,
} from "../data/fusionSim";
import { cloneGuState, defOf, newGu, recipeParts } from "./guSystem";
import { fieldBonus } from "./killerMoves";
import { gainPathXp } from "./paths";
import { maxHpOf } from "./vitality";

const FIRES: FireMode[] = ["lua", "khoi", "bang"];
const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, 40); };

/** Băm chuỗi → số (FNV-1a) và bộ sinh ngẫu nhiên mulberry32 */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
function nextRand(a: number): [number, number] {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

export interface FsStep { mat: string | null; label: string; fire: FireMode; at: number }

const resultRank = (r: RecipeDef) => GU_GAME[r.result]?.rank ?? 1;
const matLabel = (k: string) => ITEMS[k]?.name ?? lootName(k);

/** Trình tự bước của cổ phương: cố định theo id (mọi người chơi giống nhau — cổ phương là tri thức truyền tay) */
export function recipeSteps(r: RecipeDef): FsStep[] {
  const rank = resultRank(r);
  let a = hash("steps:" + r.id);
  const rnd = () => { const [v, n] = nextRand(a); a = n; return v; };
  const [lo, hi] = FS_STEPS[rank] ?? FS_STEPS[5];
  const n = lo + Math.floor(rnd() * (hi - lo + 1));
  const mats = [...Object.keys(r.items), ...Object.keys(r.mats ?? {})];
  return Array.from({ length: n }, (_, i) => {
    const mat = i < mats.length ? mats[i] : null;
    return { mat, label: mat ? `Cho ${matLabel(mat)} vào` : "Điều hỏa hầu", fire: FIRES[Math.floor(rnd() * 3)], at: ((i + 1) * 100) / (n + 1) };
  });
}

/** Sợi ý niệm: mỗi Cổ thành phần một sợi; thiếu thì bao thêm vật liệu chính */
export function threadLabels(r: RecipeDef): string[] {
  const rank = resultRank(r);
  const labels = r.gu.map((id) => GU_GAME[id]?.name ?? id);
  const mats = [...Object.keys(r.mats ?? {}), ...Object.keys(r.items)];
  for (let i = 0; labels.length < (FS_MIN_THREADS[rank] ?? 1); i++) labels.push(mats[i] ? matLabel(mats[i]) : `Luồng ${labels.length + 1}`);
  return labels;
}

/** Bước bị ẩn của cổ phương tàn (thưởng Tín Vương) */
export function remnantGaps(r: RecipeDef, rand: () => number = Math.random): number[] {
  const n = recipeSteps(r).length;
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, Math.ceil(n * FS_REMNANT_HIDE)).sort((x, y) => x - y);
}

/** Hồn thương hiện tại (tự lành theo giờ) */
export function soulWoundNow(p: Progress, now = Date.now()) {
  const w = p.soulWound;
  if (!w) return 0;
  return Math.max(0, w.v - (FS_SOUL_HEAL_PER_HOUR * (now - w.at)) / 3_600_000);
}

const luyenRealm = (p: Progress) => Math.min(3, Math.max(0, p.paths?.realm?.luyen ?? 0));

/** Tỉ lệ mục tiêu theo chuyển Cổ kết quả và bậc Luyện đạo (bậc 1 nội suy giữa không chuyên và đại sư) */
export function fsTarget(rank: number, realm: number) {
  const [a, b, c] = FS_TARGET[rank] ?? FS_TARGET[5];
  return realm >= 3 ? c : realm >= 2 ? b : realm >= 1 ? (a + b) / 2 : a;
}

export const throwCost = (r: RecipeDef) => Math.max(1, Math.ceil(r.stones / (FS_THROWS_EXPECTED[resultRank(r)] ?? 75)));

export type FsStatus = "run" | "done" | "fail" | "abort";
export interface FsState {
  recipeId: string;
  /** sát chiêu ngoài trận: hệ số thời gian tan vật liệu, cộng tỉ lệ thành công */
  meltMult?: number;
  rateAdd?: number;
  rank: number;
  realm: number;
  drift: number;          // tốc độ tụt ý niệm mỗi giây (đã nhân bậc, chênh chuyển, hồn thương)
  drain: number;          // chân nguyên hao mỗi giây
  t: number;
  rng: number;
  labels: string[];
  threads: number[];
  light: number;
  essence: number;
  essenceUsed: number;
  progress: number;
  steps: FsStep[];
  hidden: number[];       // chỉ số bước ẩn (cổ phương tàn)
  stepIdx: number;        // bước kế tiếp
  waitSince: number | null;
  loss: number;           // tổng phần bước bị hỏng (0…số bước)
  stepLoss: number;       // khuyết điểm của bước đang làm (tối đa 1)
  fire: FireMode;         // hỏa hầu đang đặt (công tắc)
  fireSince: number;      // lúc đổi hỏa hầu (ổn định sau FS_FIRE_SWITCH)
  tray: string[];         // vật liệu chưa bỏ vào lò
  pushing: string | null; // vật liệu đang giữ đẩy vào
  meltMat: string | null;
  melt: number;           // số giây đã tan của bước hiện tại
  purity: Record<string, number>; // phẩm vật liệu sau xử lý (nhân vào tỉ lệ)
  sure?: boolean;         // dùng Bách Chiến Bất Bại Cổ: dung hợp xong là chắc thành
  zeroT: number;          // số giây có sợi ý niệm chạm 0
  thrown: number;
  stonesLeft: number;     // số lần còn ném được
  status: FsStatus;
  reason: string;
  events: string[];       // thông báo gần nhất (UI)
}

/** Bắt đầu: kiểm tra đủ điều kiện trước bằng recipeReady. `cap` = dung lượng không khiếu (capacityOf). */
export function fsStart(p: Progress, r: RecipeDef, cap: number, seed: number, now = Date.now(), purity: Record<string, number> = {}): FsState {
  const rank = resultRank(r);
  const realm = luyenRealm(p);
  const gap = FS_RANK_GAP ** Math.max(0, rank - p.rank);
  return {
    recipeId: r.id, rank, realm,
    drift: (FS_DRIFT[rank] ?? FS_DRIFT[5]) * (1 - FS_SKILL_DRIFT * realm) * gap * (1 + soulWoundNow(p, now)),
    drain: cap * (FS_ESSENCE_DRAIN[rank] ?? FS_ESSENCE_DRAIN[5]) * gap,
    t: 0, rng: seed | 0,
    labels: threadLabels(r),
    threads: threadLabels(r).map(() => FS_THREAD_START),
    light: FS_LIGHT_START,
    essence: p.chanNguyen, essenceUsed: 0,
    progress: 0,
    steps: recipeSteps(r),
    hidden: [...(p.recipeGaps?.[r.id] ?? [])],
    stepIdx: 0, waitSince: null, loss: 0, stepLoss: 0, zeroT: 0,
    fire: "lua", fireSince: -FS_FIRE_SWITCH,
    tray: recipeSteps(r).flatMap((st) => (st.mat ? [st.mat] : [])), pushing: null, meltMat: null, melt: 0,
    purity: Object.fromEntries(recipeSteps(r).flatMap((st) => (st.mat ? [[st.mat, purity[st.mat] ?? FS_PURITY_RAW]] : []))),
    thrown: 0, stonesLeft: Math.floor(p.nguyenThach / throwCost(r)),
    status: "run", reason: "", events: [],
    // sát chiêu ngoài trận: Toàn Kim Chung (tan nhanh), Tiểu Như Ý Thủ (+ tỉ lệ)
    meltMult: fieldBonus(p).meltMult, rateAdd: fieldBonus(p).fuseRate,
  };
}

export const fsWindow = (s: FsState) => FS_STEP_WINDOW[s.realm] ?? FS_STEP_WINDOW[0];
export const fsQuality = (s: FsState) => Math.max(0, 1 - s.loss / Math.max(1, s.steps.length));
/** Tích phẩm vật liệu (mỗi vật liệu nhân thẳng vào tỉ lệ) */
export const fsPurity = (s: FsState) => Object.values(s.purity).reduce((a, b) => a * b, 1);
/** Tỉ lệ thành công nếu dung hợp xong với độ hoàn thiện hiện tại */
export const fsRate = (s: FsState) => (s.sure ? 1 : Math.min(1, fsTarget(s.rank, s.realm) * fsQuality(s) ** FS_QUALITY_POW * fsPurity(s) + (s.rateAdd ?? 0)));
export const fsMeltTime = (s: FsState) => (FS_MELT_TIME[s.rank] ?? 2) * (s.meltMult ?? 1);
export const fsFireStable = (s: FsState) => s.t - s.fireSince >= FS_FIRE_SWITCH;

const say = (s: FsState, m: string) => { s.events = [m, ...s.events].slice(0, 4); };
function roll(s: FsState) { const [v, n] = nextRand(s.rng); s.rng = n; return v; }
const copy = (s: FsState): FsState => ({ ...s, threads: [...s.threads], events: [...s.events] });

function endStep(s: FsState) {
  s.loss += Math.min(1, s.stepLoss);
  s.stepLoss = 0; s.stepIdx++; s.waitSince = null; s.pushing = null; s.meltMat = null; s.melt = 0;
}

function fail(s: FsState, reason: string) { s.status = "fail"; s.reason = reason; say(s, reason); }

export type FsAction = { k: "cung"; i: number } | { k: "nem" } | { k: "hoa"; fire: FireMode } | { k: "day"; mat: string; on: boolean } | { k: "dung" };

/** Thao tác của người chơi (tức thì) */
export function fsAct(s0: FsState, a: FsAction): FsState {
  if (s0.status !== "run") return s0;
  const s = copy(s0);
  if (a.k === "cung") {
    if (s.threads[a.i] == null) return s0;
    s.threads[a.i] = Math.min(FS_THREAD_MAX, s.threads[a.i] + FS_REINFORCE);
  } else if (a.k === "nem") {
    if (s.stonesLeft <= 0) { say(s, "Hết nguyên thạch để ném!"); return s; }
    s.stonesLeft--; s.thrown++;
    s.light = Math.min(100, s.light + FS_STONE_LIGHT * (0.8 + 0.4 * roll(s)));
  } else if (a.k === "hoa") {
    if (s.fire === a.fire) return s0;
    s.fire = a.fire; s.fireSince = s.t;
  } else if (a.k === "day") {
    if (!a.on) { if (s.pushing !== a.mat) return s0; s.pushing = null; }
    else { if (s.waitSince == null || !s.tray.includes(a.mat)) return s0; s.pushing = a.mat; }
  } else if (a.k === "dung") {
    s.status = "abort"; s.reason = "Dừng hợp luyện giữa chừng.";
  }
  return s;
}

/** Một nhịp mô phỏng */
export function fsTick(s0: FsState, dt = FS_TICK): FsState {
  if (s0.status !== "run") return s0;
  const s = copy(s0);
  s.t += dt;
  // ý niệm: Cổ kháng cự, tụt ngẫu nhiên; thỉnh thoảng giãy mạnh; quá sáng thì bị thiêu
  for (let i = 0; i < s.threads.length; i++) s.threads[i] -= s.drift * (0.5 + roll(s)) * dt;
  if (roll(s) < (FS_JOLT_CHANCE[s.rank] ?? 0.1) * dt) {
    const i = Math.floor(roll(s) * s.threads.length);
    s.threads[i] -= FS_JOLT;
    say(s, `${s.labels[i]} giãy mạnh!`);
  }
  if (s.light > FS_OVERLIGHT) for (let i = 0; i < s.threads.length; i++) s.threads[i] -= FS_OVERLIGHT_BURN * dt;
  // luồng sáng, chân nguyên
  s.light -= (FS_LIGHT_DECAY[s.rank] ?? 8) * dt;
  const use = Math.min(s.essence, s.drain * dt);
  s.essence -= use; s.essenceUsed += use;

  if (s.threads.some((v) => v < FS_WEAK_THREAD)) s.loss = Math.min(s.steps.length, s.loss + FS_WEAK_LOSS * dt);
  const dead = s.threads.findIndex((v) => v <= 0);
  if (dead >= 0) {
    for (let i = 0; i < s.threads.length; i++) s.threads[i] = Math.max(0, s.threads[i]);
    s.zeroT += dt;
    if (s.zeroT > FS_DROP_GRACE) { fail(s, `Ý niệm buông khỏi ${s.labels[dead]} — ánh sáng tắt, Cổ văng ra.`); return s; }
  } else s.zeroT = 0;
  if (s.light <= 0) { s.light = 0; fail(s, "Luồng sáng tắt — Cổ tản ra."); return s; }
  if (s.essence <= 0) { fail(s, "Chân nguyên cạn, không bao nổi các Cổ."); return s; }

  // bước cổ phương
  if (s.waitSince != null) {
    const st = s.steps[s.stepIdx];
    // vật liệu tan dần khi giữ đẩy (bước điều hỏa: khi hỏa hầu ổn định)
    // bước điều hỏa chỉ chạy khi đã đặt đúng hỏa hầu và lửa ổn định (sai thì đứng chờ tới khi đổi đúng hoặc lỡ bước)
    const active = st.mat ? s.pushing : (fsFireStable(s) && s.fire === st.fire ? "" : null);
    if (active != null) {
      if (active !== s.meltMat) { s.meltMat = active; s.melt = 0; }
      const f = dt / fsMeltTime(s);
      s.melt += dt;
      if (!fsFireStable(s) || s.fire !== st.fire) s.stepLoss += FS_WRONG_FIRE_LOSS * f;
      if (s.light < FS_LIGHT_BAND[0] || s.light > FS_LIGHT_BAND[1]) s.stepLoss += FS_OFFBAND_LOSS * f;
      if (s.melt >= fsMeltTime(s)) {
        if (st.mat && active !== st.mat) { s.stepLoss += FS_WRONG_MAT_LOSS; say(s, `Bỏ nhầm ${matLabel(active)} — bước "${st.label}" hỏng.`); }
        else if (s.stepLoss > 0.05) say(s, `${st.label}: có khuyết điểm (${Math.round(Math.min(1, s.stepLoss) * 100)}%).`);
        else say(s, `${st.label}: vừa khớp.`);
        if (active) s.tray = s.tray.filter((m) => m !== active);
        endStep(s);
      }
    }
    if (s.waitSince != null && s.t - s.waitSince > fsWindow(s)) {
      s.stepLoss = 1;
      for (let i = 0; i < s.threads.length; i++) s.threads[i] -= FS_LATE_JOLT;
      if (st.mat) s.tray = s.tray.filter((m) => m !== st.mat); // vật liệu lỡ thời thành phế
      say(s, `Lỡ bước "${st.label}" — các Cổ chấn động.`);
      endStep(s);
    }
    return s;
  }
  // dung hợp chỉ tiến khi luồng sáng trong vùng vừa đủ
  if (s.light >= FS_LIGHT_BAND[0] && s.light <= FS_LIGHT_BAND[1]) s.progress = Math.min(100, s.progress + (FS_PROGRESS_RATE[s.rank] ?? 1) * dt);
  const next = s.steps[s.stepIdx];
  if (next && s.progress >= next.at) { s.progress = next.at; s.waitSince = s.t; }
  else if (!next && s.progress >= 100) { s.status = "done"; s.reason = "Dung hợp hoàn tất."; }
  return s;
}

// ── Xử lý vật liệu (trước khi đặt lò) ──
export interface ProcMat { id: string; fire: FireMode; center: number; half: number }
export interface ProcState { mats: ProcMat[]; idx: number; heat: number; holding: boolean; speed: number; purity: Record<string, number> }

/** Mỗi vật liệu của cổ phương một lượt xử lý; vùng vừa độ ngẫu nhiên theo seed, rộng theo chuyển và bậc Luyện đạo */
export function procStart(r: RecipeDef, realm: number, seed: number): ProcState {
  const rank = resultRank(r);
  let a = seed | 0;
  const rnd = () => { const [v, n] = nextRand(a); a = n; return v; };
  const half = (FS_PROC_HALF_WIDTH[rank] ?? 5) * (1 + FS_PROC_REALM_WIDEN * realm);
  const [lo, hi] = FS_PROC_CENTER;
  return {
    mats: recipeSteps(r).flatMap((st) => (st.mat ? [{ id: st.mat, fire: st.fire, center: lo + (hi - lo) * rnd(), half }] : [])),
    idx: 0, heat: 0, holding: false, speed: FS_PROC_SPEED[rank] ?? 40, purity: {},
  };
}

/** Phẩm vật liệu theo nhiệt lúc thả tay (bước 2%) */
export function purityAt(heat: number, m: Pick<ProcMat, "center" | "half">) {
  const d = heat - m.center;
  const notch = m.half * FS_PURITY_NOTCH;
  const steps = Math.floor((Math.abs(d) * (d > 0 ? FS_PURITY_OVER_MULT : 1)) / notch + 1e-9);
  return Math.max(d > 0 ? FS_PURITY_BURNT : FS_PURITY_RAW, Math.round((1 - FS_PURITY_STEP * steps) * 100) / 100);
}

export const procDone = (s: ProcState) => s.idx >= s.mats.length;
function procFinish(s: ProcState, v: number) {
  s.purity = { ...s.purity, [s.mats[s.idx].id]: v };
  s.idx++; s.heat = 0; s.holding = false;
}
export type ProcAction = { k: "nung"; on: boolean } | { k: "bo" };
export function procAct(s0: ProcState, a: ProcAction): ProcState {
  if (procDone(s0)) return s0;
  const s = { ...s0 };
  if (a.k === "bo") procFinish(s, FS_PURITY_RAW);
  else if (a.on) s.holding = true;
  else if (s.holding) procFinish(s, s.heat > 0 ? purityAt(s.heat, s.mats[s.idx]) : FS_PURITY_RAW);
  return s;
}
export function procTick(s0: ProcState, dt = FS_TICK): ProcState {
  if (procDone(s0) || !s0.holding) return s0;
  const s = { ...s0, heat: s0.heat + s0.speed * dt };
  if (s.heat >= 100) procFinish(s, purityAt(100, s.mats[s.idx])); // cháy
  return s;
}

/** Bậc chuẩn tông sư cảm được thất bại sắp tới */
export const fsCanSense = (s: FsState) => s.realm >= FS_SENSE_REALM;
/** Đại sư trở lên thấy trước bước kế tiếp */
export const fsShowsNext = (s: FsState) => s.realm >= 2;

export const SURE_GU = "undefeated-hundred-battles-gu";
/** Có Bách Chiến Bất Bại Cổ (đã luyện hóa) để dùng không */
export const hasSureGu = (p: Progress) => p.gu.some((g) => g.defId === SURE_GU && g.refined);

/** Đặt lò: vật liệu bỏ vào ngay khi bắt đầu (đóng trang giữa chừng cũng mất, như dừng tay).
 *  `sure`: dùng Bách Chiến Bất Bại Cổ (Cổ tiêu hao, mất ngay khi dùng). */
export function fusionCommit(p: Progress, r: RecipeDef, sure = false): Progress {
  const next = { ...p, items: { ...p.items }, materials: { ...p.materials } };
  if (sure) {
    const g = p.gu.find((x) => x.defId === SURE_GU && x.refined);
    if (g) next.gu = p.gu.filter((x) => x.uid !== g.uid);
  }
  for (const [k, n] of Object.entries(r.items)) next.items[k] = (next.items[k] ?? 0) - n;
  for (const [k, n] of Object.entries(r.mats ?? {})) next.materials[k] = (next.materials[k] ?? 0) - n;
  return next;
}

export interface FsSettle { progress: Progress; success: boolean; message: string; rate: number }

/** Áp kết quả vào Progress (bất biến; vật liệu đã trừ lúc fusionCommit). `rand` cho lần quyết định cuối và số phận Cổ thành phần. */
export function settleFusion(p: Progress, r: RecipeDef, s: FsState, rand: () => number = Math.random, now = Date.now()): FsSettle {
  const parts = recipeParts(p, r);
  const rate = s.status === "done" ? fsRate(s) : 0;
  const next = cloneGuState(p);
  next.materials = { ...next.materials };
  next.nguyenThach = Math.max(0, next.nguyenThach - s.thrown * throwCost(r));
  next.chanNguyen = Math.max(0, next.chanNguyen - s.essenceUsed);
  // vật liệu: mất hết dù thành hay bại; chuẩn tông sư dừng kịp thì lấy lại một nửa
  const keep = s.status === "abort" && s.realm >= FS_SENSE_REALM ? FS_SENSE_REFUND : 0;
  for (const [k, n] of Object.entries(r.items)) next.items[k] = (next.items[k] ?? 0) + Math.floor(n * keep);
  for (const [k, n] of Object.entries(r.mats ?? {})) next.materials[k] = (next.materials[k] ?? 0) + Math.floor(n * keep);
  // cổ phương tàn: lộ các bước đã đi tới
  const gaps = next.recipeGaps?.[r.id];
  if (gaps?.length) {
    const left = gaps.filter((i) => i >= s.stepIdx);
    const rg = { ...next.recipeGaps };
    if (left.length) rg[r.id] = left; else delete rg[r.id];
    next.recipeGaps = rg;
  }
  const path = GU_GAME[r.result].path;
  if (!parts) return { progress: next, success: false, message: "Thiếu Cổ nguyên liệu.", rate };
  const partUids = new Set(parts.map((g) => g.uid));
  const vital = parts.some((g) => g.vital);

  if (s.status === "done" && rand() < rate) {
    next.gu = next.gu.filter((g) => !partUids.has(g.uid));
    next.gu.push(newGu(r.result, "hop-luyen", next.rank, vital));
    gainPathXp(next, path, XP_FUSION_OK);
    const msg = `Hợp luyện thành công ${GU_GAME[r.result].name}!${vital ? " Bản mệnh Cổ đã thăng cấp." : ""}`;
    log(next, msg);
    return { progress: next, success: true, message: msg, rate };
  }

  gainPathXp(next, path, XP_FUSION_FAIL);
  const parts2 = next.gu.filter((x) => partUids.has(x.uid));
  const lost: string[] = [], hurt: string[] = [];
  let backlash = 1;
  if (s.status === "abort") {
    backlash = s.realm >= FS_SENSE_REALM ? 0 : FS_ABORT_BACKLASH; // dừng chủ động: Cổ không hề hấn
  } else {
    // thất bại: Cổ thường 50% chết, còn lại bị thương; bản mệnh chỉ bị thương (nguyên tác ch. 494)
    for (const g of parts2) {
      if (!g.vital && rand() < 0.5) { next.gu = next.gu.filter((x) => x.uid !== g.uid); lost.push(defOf(g).name); }
      else { g.durability = Math.max(1, g.durability - (g.vital ? 40 : 50)); hurt.push(defOf(g).name); }
    }
  }
  // phản phệ: thân thể; từ tam chuyển thêm hồn thương
  const hpLoss = Math.round(maxHpOf(next) * (FS_BACKLASH_HP[s.rank] ?? 0.5) * backlash);
  if (hpLoss > 0) next.hp = Math.max(1, next.hp - hpLoss);
  const soul = (FS_SOUL_WOUND[s.rank] ?? 0) * backlash;
  if (soul > 0) next.soulWound = { v: Math.min(FS_SOUL_WOUND_MAX, soulWoundNow(next, now) + soul), at: now };

  const head = s.status === "abort" ? (keep ? "Cảm thấy thất bại sắp tới, kịp dừng tay — giữ lại một nửa vật liệu." : "Dừng hợp luyện giữa chừng.")
    : s.status === "done" ? "Dung hợp xong nhưng Cổ không thành hình — hợp luyện thất bại." : `Hợp luyện thất bại: ${s.reason}`;
  const msg = [head,
    lost.length ? `Mất ${lost.join(", ")}.` : "", hurt.length ? `Bị thương: ${hurt.join(", ")}.` : "",
    hpLoss > 0 ? `Phản phệ: −${hpLoss} khí huyết${soul > 0 ? ", hồn bị thương" : ""}.` : ""].filter(Boolean).join(" ");
  log(next, msg);
  return { progress: next, success: false, message: msg, rate };
}

