// Truyền thừa / bí cảnh: sinh truyền thừa, vào ải, phá ải, phần thưởng; đợt truyền thừa chung theo lịch + đối thủ máy.
// Hàm thuần (đột biến bản sao), tham số `rand` để kiểm thử. Số liệu: src/data/inheritance.ts
import type { Character, DoorKind, InhStage, Inheritance, Progress } from "./types";
import {
  CLUE_CHANCE, CLUE_OVERFLOW_STONES, DEMONIC_CHANCE, DEMONIC_REWARD_MULT, ENTER_STAMINA, FINAL_SPECIAL, GUARDS_FINAL, GUARDS_MID,
  GUARD_SCALE_PER_RANK, MAX_CLUES, MID_BOOK_CHANCE, MID_GU_CHANCE, PRIVATE_COOLDOWN_MS, RIVALS, RIVAL_GIVE_UP, RIVAL_STAGE_MIN,
  SHARED_LATE_RATIO, SHARED_OPEN_MS, SHARED_SLOTS_UTC, SHARED_STAGES, SHARED_TIERS, STAGE_NAME, STONES_PER_STAGE, TRAP_DEATH,
  TRAP_HURT, TRAP_POISON, biPhapFor, stageCount, strengthNeed, type SharedTier,
} from "../data/inheritance";
import { GU_GAME, ITEMS, PERMA_STRENGTH } from "../data/guGame";
import { PATHS, type PathId } from "../data/paths";
import { ENEMIES, playerFighter, type BattleResult, type EnemyDef } from "../combat/battle";
import { beastStats, applyPetHp } from "./noDao";
import { GATHER_LOOT, LOOT_BY_ID } from "../data/exploreLoot";
import { KILLER_MOVES, bookId } from "../data/killerMoves";
import { applyWear, cloneGuState, newGu } from "./guSystem";
import { applyMoveUses } from "./killerMoves";
import { applyPathXp } from "./paths";
import { applyBattleHp, dieAndRevive, maxHpOf } from "./vitality";

// ── Ngẫu nhiên có hạt giống (đợt chung: mọi người thấy cùng một truyền thừa) ──
export function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = <T,>(arr: T[], rand: () => number) => arr[Math.floor(rand() * arr.length)];
const randInt = (a: number, b: number, rand: () => number) => a + Math.floor(rand() * (b - a + 1));
const shuffle = <T,>(arr: T[], rand: () => number) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ── Cổ thưởng / chìa khóa ──
const guPool = (path: string, ownerRank: number) =>
  Object.values(GU_GAME).filter((g) => g.path === path && g.rank <= ownerRank);
/** Lưu phái có Cổ để thưởng (để truyền thừa thiên về lưu phái đó mà phần thưởng vẫn khớp) */
const inheritPaths = (ownerRank: number) => (Object.keys(PATHS) as PathId[]).filter((x) => guPool(x, ownerRank).length > 0);
const bestGu = (path: string, ownerRank: number, rand: () => number) => {
  const pool = guPool(path, ownerRank);
  const top = Math.max(...pool.map((g) => g.rank));
  return pick(pool.filter((g) => g.rank === top), rand).id;
};
/** Cổ tăng sức (bị động atk) — nguyên tác: Bạch Thỉ Cổ để đẩy tảng đá */
const strengthGu = (ownerRank: number) => Object.values(GU_GAME).filter((g) => ((g.passive?.atk ?? 0) > 0 || PERMA_STRENGTH[g.id]) && g.rank <= ownerRank).map((g) => g.id);

// ── Thủ vệ ──
const guardPool = (ownerRank: number) => {
  const wild = ENEMIES.filter((e) => !e.unique);
  const r = Math.min(ownerRank, Math.max(...wild.map((e) => e.rank)));
  return wild.filter((e) => e.rank === r).map((e) => e.id);
};
/** Chỉ số thủ vệ: dã thú chuyển sẵn có; chủ nhân chuyển cao hơn thì nhân chỉ số, nâng chuyển lên bằng chủ nhân */
export function guardEnemy(id: string, ownerRank: number, king = false): EnemyDef {
  const base = ENEMIES.find((e) => e.id === id) ?? ENEMIES[0];
  const gap = Math.max(0, ownerRank - base.rank);
  const m = Math.pow(GUARD_SCALE_PER_RANK, gap);
  const e: EnemyDef = gap ? { ...base, rank: ownerRank, hp: Math.round(base.hp * m), atk: Math.round(base.atk * m), def: Math.round(base.def * m) } : base;
  return beastStats(e, king);
}

// ── Sinh truyền thừa ──
function makeStages(n: number, ownerRank: number, path: string, demonic: boolean, rand: () => number): InhStage[] {
  const doors = (death: boolean): DoorKind[] => shuffle(["safe", death ? "death" : "hurt", death ? "hurt" : "poison"] as DoorKind[], rand);
  const kinds: InhStage["kind"][] = [];
  for (let i = 0; i < n - 1; i++) kinds.push(i === 0 ? pick(["chien", "bay", "suc"], rand) : pick(["chien", "bay", "suc", "khoa"], rand));
  const st: InhStage[] = kinds.map((k) => ({ kind: k }));
  const gp = guardPool(ownerRank);
  st.forEach((s, i) => {
    if (s.kind === "chien") s.guards = Array.from({ length: GUARDS_MID }, () => pick(gp, rand));
    if (s.kind === "bay") s.doors = doors(false);
    if (s.kind === "suc" && i > 0) { const sg = strengthGu(ownerRank); if (sg.length) st[i - 1].giveGu = pick(sg, rand); }
    if (s.kind === "khoa") { const g = st[i - 1].giveGu ?? bestGu(path, ownerRank, rand); st[i - 1].giveGu = g; s.keyGu = g; }
  });
  if (demonic) {
    const traps = st.map((s, i) => (s.kind === "bay" ? i : -1)).filter((i) => i >= 0);
    const i = traps.length ? pick(traps, rand) : Math.floor(rand() * st.length);
    st[i] = { ...st[i], kind: "bay", doors: doors(true), guards: undefined, keyGu: undefined };
  }
  st.push({ kind: "chien", guards: Array.from({ length: GUARDS_FINAL }, () => pick(gp, rand)), king: true, giveGu: bestGu(path, ownerRank, rand) });
  return st;
}

export function newInheritance(p: Progress, rand: () => number = Math.random, now = Date.now()): Inheritance {
  const ownerRank = p.rank + (rand() < 0.5 ? 0 : 1);
  const path = pick(inheritPaths(ownerRank), rand);
  const demonic = rand() < DEMONIC_CHANCE;
  return {
    id: `inh-${now.toString(36)}-${Math.floor(rand() * 1e6).toString(36)}`,
    ownerRank, path, demonic, stages: makeStages(stageCount(ownerRank), ownerRank, path, demonic, rand), cleared: 0, nextAt: 0,
  };
}

/** Thám hiểm: thử gặp manh mối (đột biến p). Trả thông báo hoặc null */
export function rollClue(p: Progress, danger: 1 | 2 | 3, rand: () => number = Math.random): string | null {
  if (rand() >= CLUE_CHANCE[danger]) return null;
  p.inherit = { ...p.inherit, list: [...p.inherit.list] };
  if (p.inherit.list.length >= MAX_CLUES) {
    const n = CLUE_OVERFLOW_STONES * p.rank;
    p.nguyenThach += n;
    return `Gặp manh mối truyền thừa nhưng đã giữ quá ${MAX_CLUES} nơi — bán tin được ${n} nguyên thạch.`;
  }
  const inh = newInheritance(p, rand);
  p.inherit.list.push(inh);
  return `Phát hiện manh mối truyền thừa của một Cổ Sư ${inh.ownerRank} chuyển đã chết (${PATHS[inh.path as PathId].name})!`;
}

// ── Vào ải ──
export const rankOk = (p: Progress, ownerRank: number, min = ownerRank - 1, max = ownerRank) => p.rank >= min && p.rank <= max;
export function enterBlock(p: Progress, inh: Inheritance, now = Date.now(), shared?: SharedTier): string | null {
  if (p.activity === "tham-hiem") return "Đang thám hiểm — dừng lại trước đã.";
  if (p.travel) return "Đang đi đường — tới nơi hoặc dừng chân trước đã.";
  if (p.resumeExplore) return "Đang lên đường thám hiểm — dừng đi trước đã.";
  if (p.pendingEvent) return "Đang có sự kiện thám hiểm chờ xử lý.";
  if (shared ? !rankOk(p, 0, shared.minRank, shared.maxRank) : !rankOk(p, inh.ownerRank)) return "Cảnh giới không hợp để vào.";
  if (p.stamina < ENTER_STAMINA) return `Cần ${ENTER_STAMINA} thể lực.`;
  if (p.injured) return "Đang bị thương.";
  if (!shared && inh.nextAt > now) return `Còn ${Math.ceil((inh.nextAt - now) / 60000)} phút nữa mới vào lại được.`;
  if (inh.cleared >= inh.stages.length) return "Truyền thừa đã bị phá hết.";
  return null;
}

/** Bản sao đủ sâu cho mọi thay đổi trong bí cảnh */
const clone = (p: Progress): Progress => {
  const q = cloneGuState({ ...p, items: { ...p.items }, materials: { ...p.materials }, log: [...p.log] });
  q.inherit = { ...p.inherit, list: p.inherit.list.map((x) => ({ ...x })), shared: p.inherit.shared ? { ...p.inherit.shared } : undefined };
  return q;
};
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };
const findInh = (p: Progress, id: string) => p.inherit.list.find((x) => x.id === id);

/** Trả tiền vào ải (thể lực) và khóa vào lại (truyền thừa riêng). Gọi khi bắt đầu một ải */
export function payEntry(p0: Progress, id: string, now = Date.now()): Progress {
  const p = clone(p0);
  p.stamina = Math.max(0, p.stamina - ENTER_STAMINA);
  const inh = findInh(p, id);
  if (inh) { inh.nextAt = now + PRIVATE_COOLDOWN_MS; inh.revealed = true; }
  return p;
}

export interface StageOutcome { progress: Progress; passed: boolean; died?: boolean; message: string }

// ── Phần thưởng ──
function addGu(p: Progress, defId: string) { p.gu.push(newGu(defId, "hoang", p.rank)); return `${GU_GAME[defId].name} (chưa luyện hóa)`; }
function addBook(p: Progress, path: string, ownerRank: number, rand: () => number) {
  const pool = KILLER_MOVES.filter((m) => m.bookPrice && m.minRank <= ownerRank && GU_GAME[m.core]?.path === path);
  const all = pool.length ? pool : KILLER_MOVES.filter((m) => m.bookPrice && m.minRank <= ownerRank);
  if (!all.length) return null;
  const id = bookId(pick(all, rand).id);
  p.items[id] = (p.items[id] ?? 0) + 1;
  return ITEMS[id]?.name ?? "Chiêu thư";
}
export function stageReward(p: Progress, inh: Inheritance, idx: number, rand: () => number, full = true): string[] {
  const got: string[] = [];
  const mult = inh.demonic ? DEMONIC_REWARD_MULT : 1;
  let stones = Math.round(randInt(STONES_PER_STAGE[0], STONES_PER_STAGE[1], rand) * inh.ownerRank * mult);
  if (!full) stones = Math.round(stones * SHARED_LATE_RATIO);
  p.nguyenThach += stones; got.push(`${stones} nguyên thạch`);
  if (!full) return got;
  const mat = pick(GATHER_LOOT, rand);
  const n = randInt(1, 3, rand);
  p.materials[mat.id] = (p.materials[mat.id] ?? 0) + n; got.push(`${LOOT_BY_ID[mat.id]?.name ?? mat.name} ×${n}`);
  const st = inh.stages[idx];
  const last = idx === inh.stages.length - 1;
  if (st.giveGu) got.push(addGu(p, st.giveGu));
  else if (rand() < MID_GU_CHANCE * mult) got.push(addGu(p, bestGu(inh.path, inh.ownerRank, rand)));
  if (!last && rand() < MID_BOOK_CHANCE * mult) { const b = addBook(p, inh.path, inh.ownerRank, rand); if (b) got.push(b); }
  if (last) {
    const r = rand();
    const bp = biPhapFor(inh.ownerRank);
    let special: string | null = null;
    if (bp && r < FINAL_SPECIAL.biPhap * mult) special = bp;
    else if (r < (FINAL_SPECIAL.biPhap + FINAL_SPECIAL.mongCanh) * mult) special = `mong-canh-${inh.path}`;
    else if (r < (FINAL_SPECIAL.biPhap + FINAL_SPECIAL.mongCanh + FINAL_SPECIAL.chanTruyen) * mult) special = `chan-truyen-${inh.path}`;
    if (special && ITEMS[special]) { p.items[special] = (p.items[special] ?? 0) + 1; got.push(`★ ${ITEMS[special].name}`); }
    else { const b = addBook(p, inh.path, inh.ownerRank, rand); if (b) got.push(b); }
  }
  return got;
}

/** Qua ải: thưởng + tiến độ. `full=false`: đợt chung, ải đã có người phá trước */
function pass(p: Progress, inh: Inheritance, idx: number, rand: () => number, full: boolean, shared: boolean): string {
  const got = stageReward(p, inh, idx, rand, full);
  const last = idx === inh.stages.length - 1;
  if (shared) p.inherit.shared = { runId: inh.id, cleared: idx + 1 };
  else {
    const mine = findInh(p, inh.id)!;
    mine.cleared = idx + 1;
    if (last) p.inherit.list = p.inherit.list.filter((x) => x.id !== inh.id);
  }
  const msg = `Phá ${STAGE_NAME[inh.stages[idx].kind]} ${idx + 1}/${inh.stages.length}${full ? "" : " (đã có người phá trước)"}. Thu: ${got.join(", ")}.${last ? " Truyền thừa đã phá hết — nơi này đóng lại." : ""}`;
  log(p, msg);
  return msg;
}

/** Kiểm tra ải sức / ải chìa khóa: null = qua được, chuỗi = lý do chưa qua */
export function staticCheck(c: Character, p: Progress, inh: Inheritance, idx: number): string | null {
  const st = inh.stages[idx];
  if (st.kind === "suc") {
    const str = playerFighter(c, p).atk, need = strengthNeed(inh.ownerRank);
    return str < need ? `Tảng đá không nhúc nhích (sức ${str}/${need}). Cần thêm sức lực (tập sức bằng Thỉ Cổ) rồi quay lại.` : null;
  }
  if (st.kind === "khoa") return p.gu.some((g) => g.defId === st.keyGu && g.refined) ? null : `Cửa đá cần ${GU_GAME[st.keyGu!].name} đã luyện hóa mới mở.`;
  return "Ải này không phải ải sức / chìa khóa.";
}
export const stageIndex = (p: Progress, inh: Inheritance, shared?: boolean) =>
  shared ? (p.inherit.shared?.runId === inh.id ? p.inherit.shared.cleared : 0) : inh.cleared;

/** Ải sức / ải chìa khóa (không đánh) */
export function tryStatic(c: Character, p0: Progress, inh: Inheritance, rand: () => number = Math.random, opt: { full?: boolean; shared?: boolean } = {}): StageOutcome {
  const idx = stageIndex(p0, inh, opt.shared);
  const p = clone(p0);
  const why = staticCheck(c, p, inh, idx);
  if (why) return { progress: p, passed: false, message: why };
  return { progress: p, passed: true, message: pass(p, inh, idx, rand, opt.full ?? true, !!opt.shared) };
}

/** Ải bẫy: chọn cửa 0..2 */
export function chooseDoor(p0: Progress, inh: Inheritance, door: number, rand: () => number = Math.random, opt: { full?: boolean; shared?: boolean } = {}): StageOutcome {
  const idx = stageIndex(p0, inh, opt.shared);
  const kind = inh.stages[idx].doors![door];
  let p = clone(p0);
  const max = maxHpOf(p);
  if (kind === "safe") return { progress: p, passed: true, message: "Cửa an toàn. " + pass(p, inh, idx, rand, opt.full ?? true, !!opt.shared) };
  const ratio = kind === "hurt" ? TRAP_HURT : kind === "poison" ? TRAP_POISON : TRAP_DEATH[0] + rand() * (TRAP_DEATH[1] - TRAP_DEATH[0]);
  p.hp = Math.max(0, p.hp - max * ratio);
  if (kind === "poison") p.injured = true;
  if (p.hp <= 0) {
    p = dieAndRevive(p, "chết trong bẫy truyền thừa ma đạo", rand, true);
    return { progress: p, passed: false, died: true, message: "Cửa tử! Truyền thừa này là cạm bẫy ma đạo — chết trong bí cảnh, mất sạch đồ mang theo." };
  }
  const text = kind === "hurt" ? `Trúng bẫy, mất ${Math.round(ratio * 100)}% khí huyết` : kind === "poison" ? "Trúng độc, bị thương" : `Cửa tử của truyền thừa ma đạo! Mất ${Math.round(ratio * 100)}% khí huyết, may còn sống`;
  log(p, `Truyền thừa: ${text}. Phải lui ra.`);
  return { progress: p, passed: false, message: `${text}. Phải lui ra, lần sau chọn cửa khác.` };
}

/** Kẻ thủ vệ của ải hiện tại (theo thứ tự đánh) */
export function stageGuards(inh: Inheritance, idx: number): EnemyDef[] {
  const st = inh.stages[idx];
  const out = (st.guards ?? []).map((id) => guardEnemy(id, inh.ownerRank));
  if (st.king && st.guards?.length) out.push(guardEnemy(st.guards[0], inh.ownerRank, true));
  return out;
}

/** Áp một trận đánh thủ vệ (như trận thám hiểm). Trả outcome của trận */
export function applyGuardFight(p0: Progress, enemy: EnemyDef, r: BattleResult, rand: () => number = Math.random): { progress: Progress; outcome: BattleResult["outcome"] } {
  let p = clone(p0);
  p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
  applyPetHp(p, r.petHp, ENEMIES, r.tamUsed);
  p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
  if (r.outcome === "death") return { progress: dieAndRevive(p, `bị ${enemy.name} canh giữ truyền thừa giết`, rand, true), outcome: r.outcome };
  applyBattleHp(p, r.hpAfter);
  return { progress: p, outcome: r.outcome };
}
/** Đã hạ hết thủ vệ: qua ải */
export function clearGuardStage(p0: Progress, inh: Inheritance, rand: () => number = Math.random, opt: { full?: boolean; shared?: boolean } = {}): StageOutcome {
  const p = clone(p0);
  const idx = stageIndex(p, inh, opt.shared);
  return { progress: p, passed: true, message: pass(p, inh, idx, rand, opt.full ?? true, !!opt.shared) };
}

// ── Đợt truyền thừa chung ──
export interface SharedRun { inh: Inheritance; tier: SharedTier; openAt: number; closeAt: number }
/** Chế độ thử: luôn có đợt mở (mỗi 2 giờ một đợt) — bật bằng ?bicanh=mo trên địa chỉ trang hoặc nút trong thẻ Bí cảnh */
export const TEST_KEY = "ccn-bicanh-thu";
export const testMode = () => {
  try { return new URLSearchParams(globalThis.location?.search ?? "").get("bicanh") === "mo" || localStorage.getItem(TEST_KEY) === "1"; } catch { return false; }
};
export const setTestMode = (on: boolean) => { try { if (on) localStorage.setItem(TEST_KEY, "1"); else localStorage.removeItem(TEST_KEY); } catch { /* bỏ qua */ } };

/** Đợt đang mở (hoặc sắp mở) của một bậc */
export function sharedRun(tier: SharedTier, now = Date.now(), test = testMode()): SharedRun {
  let openAt: number;
  if (test) openAt = Math.floor(now / SHARED_OPEN_MS) * SHARED_OPEN_MS;
  else {
    const day = Math.floor(now / 86400_000) * 86400_000;
    const slots = [-1, 0, 1].flatMap((d) => SHARED_SLOTS_UTC.map((h) => day + d * 86400_000 + h * 3600_000)).sort((a, b) => a - b);
    openAt = slots.find((s) => now < s + SHARED_OPEN_MS) ?? slots[slots.length - 1];
  }
  const id = `run-${tier.id}-${openAt}`;
  // đợt cố định theo hạt giống: dựng một lần rồi nhớ (bảng Hoạt động / bản đồ gọi mỗi lần vẽ, dựng lại mỗi lần gây giật)
  let base = RUN_CACHE.get(id);
  if (!base) {
    const rand = seeded(id);
    const path = pick(inheritPaths(tier.ownerRank), rand);
    const demonic = rand() < DEMONIC_CHANCE;
    base = { id, ownerRank: tier.ownerRank, path, demonic, stages: makeStages(SHARED_STAGES, tier.ownerRank, path, demonic, rand), cleared: 0, nextAt: 0 };
    if (RUN_CACHE.size >= RUN_CACHE_MAX) RUN_CACHE.delete(RUN_CACHE.keys().next().value!);
    RUN_CACHE.set(id, base);
  }
  // bản sao nông: nơi gọi có sửa đợt cũng không làm bẩn bản nhớ
  const inh: Inheritance = { ...base, stages: base.stages.map((s) => ({ ...s })) };
  return { inh, tier, openAt, closeAt: openAt + SHARED_OPEN_MS };
}
/** Bộ nhớ đợt bí cảnh chung theo id (ít đợt, giữ vài cái gần nhất) */
const RUN_CACHE = new Map<string, Inheritance>();
const RUN_CACHE_MAX = 16;
export const sharedTiers = () => SHARED_TIERS;

export interface Claim { stage: number; who: string; at: number; rival?: boolean }
/** Đối thủ máy: mốc phá từng ải (cố định theo hạt giống của đợt) */
export function rivalClaims(run: SharedRun): Claim[] {
  const out: Claim[] = [];
  RIVALS.forEach((name, i) => {
    const rand = seeded(`${run.inh.id}-${i}`);
    let t = run.openAt;
    for (let s = 0; s < run.inh.stages.length; s++) {
      if (rand() < RIVAL_GIVE_UP) break;
      t += randInt(RIVAL_STAGE_MIN[0], RIVAL_STAGE_MIN[1], rand) * 60_000;
      if (t > run.closeAt) break;
      out.push({ stage: s, who: name, at: t, rival: true });
    }
  });
  return out;
}
/** Người phá trước mỗi ải tới thời điểm `now` (đối thủ máy + người chơi thật) */
export function firstClaims(run: SharedRun, real: Claim[], now = Date.now()): Record<number, Claim> {
  const all = [...rivalClaims(run).filter((c) => c.at <= now), ...real].sort((a, b) => a.at - b.at);
  const first: Record<number, Claim> = {};
  for (const c of all) if (!first[c.stage]) first[c.stage] = c;
  return first;
}
/** Đợt đã đóng chưa: hết giờ, hoặc ải cuối đã có người phá */
export const runClosed = (run: SharedRun, first: Record<number, Claim>, now = Date.now()) =>
  now < run.openAt || now >= run.closeAt || !!first[run.inh.stages.length - 1];
/** Tiến độ của người chơi trong đợt này */
export const sharedCleared = (p: Progress, run: SharedRun) => (p.inherit.shared?.runId === run.inh.id ? p.inherit.shared.cleared : 0);
