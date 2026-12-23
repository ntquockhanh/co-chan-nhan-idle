/**
 * Logic sát chiêu: ghép Cổ, chi phí, thất bại theo thuần thục, học (chiêu thư / chính tuyến) và tự suy diễn.
 * Hàm thuần, nhận `rand` để sau này máy chủ kiểm tra lại được.
 */
import { guUtil } from "./guUtil";
import {
  DEDUCE_BASE, DEDUCE_INSIGHT, DEDUCE_INSIGHT_MAX, DEDUCE_MAX, DEDUCE_MAX_SUPPORTS, DEDUCE_SECONDS, DEDUCE_SECONDS_PER_GU,
  DEDUCE_STONES_PER_RANK, KILLER_MOVES, MOVE_BY_ID, MOVE_FAIL_FREE_AT, MOVE_FAIL_MAX, MOVE_PROF_COST_CUT, MOVE_PROF_GAIN,
  MOVE_PROF_POWER, MOVE_SUPPORT_COST, MOVE_SUPPORT_WEAR, VITAL_MOVE, moveOfBook, moveSlots,
  type KillerMoveDef, type SupportReq, type Tactic,
} from "../data/killerMoves";
import { GU_GAME, RECIPES, VITAL_UPGRADE } from "../data/guGame";
import type { Character, GuInstance, MoveState, Progress } from "./types";
import { XP_DEDUCE_NEAR, XP_DEDUCE_OK, distinctPaths, isCounterPair } from "../data/pathTraits";
import { gainPathXp } from "./paths";
import { atHome, hasFeature } from "./home";
import type { PathId } from "../data/paths";

const LOG_MAX = 40;
const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, LOG_MAX); };

export const newMoveState = (): MoveState => ({ known: {}, equipped: [], tactic: "toan-luc", insight: {}, deduce: null, lastDeduce: null });
export const cloneMoves = (m: MoveState): MoveState => ({
  ...m, known: { ...m.known }, equipped: [...m.equipped], insight: { ...m.insight }, deduce: m.deduce ? { ...m.deduce, supports: [...m.deduce.supports] } : null,
});

// ── Ghép Cổ ──
export function supportOk(req: SupportReq, g: GuInstance) {
  const d = GU_GAME[g.defId];
  if (!d) return false;
  if (req.gu && g.defId !== req.gu) return false;
  if (req.anyOf && !req.anyOf.includes(g.defId)) return false;
  if (req.path && d.path !== req.path) return false;
  if (req.role && d.role !== req.role) return false;
  return true;
}

const usable = (g: GuInstance) => g.refined && g.durability > 0;

/**
 * Chọn Cổ cho một sát chiêu từ danh sách Cổ có sẵn: hạch tâm trước, rồi lần lượt từng Cổ phụ (mỗi con chỉ dùng một chỗ).
 * Điều kiện cụ thể (gu / anyOf) được xếp trước điều kiện mềm để không bị Cổ mềm "giành" mất.
 */
export function matchMove(def: KillerMoveDef, gus: GuInstance[], coreUid?: string): GuInstance[] | null {
  const pool = gus.filter(usable).sort((a, b) => b.durability - a.durability);
  const core = pool.find((g) => g.defId === def.core && (!coreUid || g.uid === coreUid));
  if (!core) return null;
  const used = new Set([core.uid]);
  const parts = [core];
  const order = def.supports.map((r, i) => ({ r, i })).sort((a, b) => spec(b.r) - spec(a.r));
  for (const { r } of order) {
    // điều kiện mềm: ưu tiên Cổ không lưu phái hoặc cùng lưu phái đã có, để khỏi phải trộn lưu phái
    const paths = new Set(parts.map((g) => GU_GAME[g.defId].path).filter(Boolean));
    const cand = pool.filter((x) => !used.has(x.uid) && supportOk(r, x));
    const g = cand.find((x) => !GU_GAME[x.defId].path || paths.has(GU_GAME[x.defId].path)) ?? cand[0];
    if (!g) return null;
    used.add(g.uid); parts.push(g);
  }
  return parts;
}

/** Số lưu phái bị trộn (đồng nguyên tính chung, Cổ không lưu phái không tính) và có cặp tương khắc không */
export function mixInfo(parts: GuInstance[]) {
  const paths = parts.map((g) => GU_GAME[g.defId]?.path).filter((x): x is PathId => !!x);
  let counter = false;
  for (let i = 0; i < paths.length; i++) for (let j = i + 1; j < paths.length; j++) if (isCounterPair(paths[i], paths[j])) counter = true;
  return { count: Math.max(1, distinctPaths(paths)), counter };
}
const spec = (r: SupportReq) => (r.gu ? 3 : r.anyOf ? 2 : r.path || r.role ? 1 : 0);

/** Trạng thái từng yêu cầu (cho giao diện): hạch tâm + từng Cổ phụ đã đủ chưa */
export function reqStatus(p: Progress, def: KillerMoveDef) {
  const pool = p.gu.filter(usable);
  const core = pool.find((g) => g.defId === def.core);
  const used = new Set(core ? [core.uid] : []);
  const supports = def.supports.map((r) => {
    const g = pool.find((x) => !used.has(x.uid) && supportOk(r, x));
    if (g) used.add(g.uid);
    return { req: r, ok: !!g };
  });
  const items = Object.entries(def.items ?? {}).map(([id, n]) => ({ id, n, ok: (p.items[id] ?? 0) >= n }));
  const parts = matchMove(def, p.gu);
  const mix = parts ? mixInfo(parts) : null;
  return { core: !!core, parts, supports, items, rankOk: p.rank >= def.minRank, mix, mixOk: !mix || mix.count <= (p.paths?.mix ?? 1) };
}
export const moveReady = (p: Progress, def: KillerMoveDef) => {
  const s = reqStatus(p, def);
  return s.core && s.rankOk && s.mixOk && s.supports.every((x) => x.ok) && s.items.every((x) => x.ok);
};

// ── Thuần thục ──
export const failChance = (prof: number) => MOVE_FAIL_MAX * Math.max(0, 1 - prof / MOVE_FAIL_FREE_AT);
export const profPower = (prof: number) => 1 + MOVE_PROF_POWER * (prof / 100);
export const profCost = (prof: number) => 1 - MOVE_PROF_COST_CUT * (prof / 100);
export const profGain = (prof: number, ok: boolean) => (ok ? MOVE_PROF_GAIN : MOVE_PROF_GAIN / 3) * (1 - prof / 125);

/** Tỉ lệ chân nguyên (theo dung lượng) một lần thi triển */
/** `rankMult`: hệ số chi phí theo chuyển của từng Cổ (phẩm chân nguyên — xem vitality.essenceCostMult) */
export function moveCostRatio(def: KillerMoveDef, parts: GuInstance[], prof: number, rankMult: (guRank: number) => number = () => 1) {
  const base = parts.reduce((s, g) => s + (GU_GAME[g.defId].combat?.costRatio ?? MOVE_SUPPORT_COST) * rankMult(GU_GAME[g.defId].rank), 0);
  return base * def.costMult * profCost(prof);
}
/** Độ bền mỗi Cổ mất trong một lần thi triển */
export const moveWear = (def: KillerMoveDef, g: GuInstance) =>
  (GU_GAME[g.defId].combat?.wear ?? MOVE_SUPPORT_WEAR) * (def.wearMult ?? 1);

// ── Học ──
export function learnMove(p: Progress, id: string, how: string, doLog = true): Progress {
  const def = MOVE_BY_ID[id];
  if (!def || p.moves.known[id] != null) return p;
  const next: Progress = { ...p, moves: cloneMoves(p.moves) };
  next.moves.known[id] = 0;
  delete next.moves.insight[id];
  if (!def.party && next.moves.equipped.length < moveSlots(p.rank)) next.moves.equipped.push(id);
  if (doLog) log(next, `${how}: học được sát chiêu ${def.name}.`);
  return next;
}

/** Đọc chiêu thư trong túi → học sát chiêu (mất cuốn chiêu thư) */
export function readBook(p: Progress, itemId: string): Progress {
  const def = moveOfBook(itemId);
  if (!def || (p.items[itemId] ?? 0) < 1 || p.moves.known[def.id] != null) return p;
  const next = learnMove(p, def.id, "Đọc chiêu thư");
  return { ...next, items: { ...next.items, [itemId]: next.items[itemId] - 1 } };
}

/** Bản mệnh Cổ hiện tại và các đời trước (để trao sát chiêu nhập môn cho save cũ) */
function vitalLine(p: Progress): string[] {
  const v = p.gu.find((g) => g.vital);
  if (!v) return [];
  const line = [v.defId];
  for (const [from, recipeId] of Object.entries(VITAL_UPGRADE)) {
    if (RECIPES.find((r) => r.id === recipeId)?.result === v.defId) line.unshift(from);
  }
  return line;
}

/** Học đường truyền sát chiêu ứng với bản mệnh Cổ hiện tại (thưởng chính tuyến) */
export function grantVitalMove(p: Progress, doLog = true): Progress {
  const v = p.gu.find((g) => g.vital);
  const id = v && VITAL_MOVE[v.defId];
  return id ? learnMove(p, id, "Học đường truyền thụ", doLog) : p;
}
/** Save cũ: trao mọi sát chiêu nhập môn của dòng bản mệnh mà người chơi đã đi qua (đột biến p) */
export function migrateVitalMoves(p: Progress, passedFirst: boolean, passedSecond: boolean) {
  const line = vitalLine(p);
  const ids: string[] = [];
  if (passedFirst && line[0]) ids.push(VITAL_MOVE[line[0]]);
  if (passedSecond && line.length > 1) ids.push(VITAL_MOVE[line[line.length - 1]]);
  for (const id of ids) if (id && p.moves.known[id] == null) {
    p.moves.known[id] = 0;
    if (p.moves.equipped.length < moveSlots(p.rank)) p.moves.equipped.push(id);
  }
}

// ── Chiến thuật (mọi sát chiêu đã học đều mang vào trận, không còn chọn mang theo) ──
export const setTactic = (p: Progress, t: Tactic): Progress => ({ ...p, moves: { ...cloneMoves(p.moves), tactic: t } });

/** Sau trận: cộng thuần thục, trừ vật phẩm tiêu hao */
export function applyMoveUses(p: Progress, uses: Record<string, { ok: number; fail: number }>, itemsUsed: Record<string, number>): Progress {
  if (!Object.keys(uses).length && !Object.keys(itemsUsed).length) return p;
  const next: Progress = { ...p, moves: cloneMoves(p.moves), items: { ...p.items } };
  for (const [id, u] of Object.entries(uses)) {
    let prof = next.moves.known[id] ?? 0;
    for (let i = 0; i < u.ok; i++) prof += profGain(prof, true);
    for (let i = 0; i < u.fail; i++) prof += profGain(prof, false);
    next.moves.known[id] = Math.min(100, prof);
  }
  for (const [k, n] of Object.entries(itemsUsed)) next.items[k] = Math.max(0, (next.items[k] ?? 0) - n);
  return next;
}

// ── Suy diễn ──
export const deduceStones = (p: Progress) => DEDUCE_STONES_PER_RANK * p.rank;
export const deduceSeconds = (supports: number) => DEDUCE_SECONDS + DEDUCE_SECONDS_PER_GU * supports;

/** Tỉ lệ thành công khi tổ hợp đã khớp sát chiêu `def` */
/** Tác dụng ngoài trận cộng dồn của các sát chiêu ngoài trận đã học và đủ Cổ thành phần (đã luyện hóa) */
export interface FieldBonus { forkPeek: number; scoutFind: number; refineSpeed: number; meltMult: number; fuseRate: number; deduce: number }
export function fieldBonus(p: Progress): FieldBonus {
  const b: FieldBonus = { forkPeek: 0, scoutFind: 0, refineSpeed: 0, meltMult: 1, fuseRate: 0, deduce: 0 };
  for (const d of KILLER_MOVES) {
    const f = d.field;
    if (!f || p.moves?.known?.[d.id] == null || p.rank < d.minRank || !matchMove(d, p.gu ?? [])) continue;
    b.forkPeek = Math.max(b.forkPeek, f.forkPeek ?? 0);
    b.scoutFind = Math.max(b.scoutFind, f.scoutFind ?? 0);
    b.refineSpeed = Math.max(b.refineSpeed, f.refineSpeed ?? 0);
    b.meltMult = Math.min(b.meltMult, f.meltMult ?? 1);
    b.fuseRate = Math.max(b.fuseRate, f.fuseRate ?? 0);
    b.deduce = Math.max(b.deduce, f.deduce ?? 0);
  }
  return b;
}

export function deduceChance(c: Character, p: Progress, def: KillerMoveDef, supportsChosen: number) {
  const exact = supportsChosen === def.supports.length ? 0.1 : 0;
  const r = (DEDUCE_BASE[def.minRank] ?? 0.05) + 0.1 * (p.rank - def.minRank) + 0.2 * (c.aptitude.percent / 100) + exact + (p.moves.insight[def.id] ?? 0)
    + (p.moves.deduce?.bonus ?? 0) + fieldBonus(p).deduce;
  return Math.max(0, Math.min(DEDUCE_MAX, r));
}

export function startDeduce(p: Progress, coreUid: string, supportUids: string[]): Progress {
  const core = p.gu.find((g) => g.uid === coreUid && g.refined);
  const sups = supportUids.filter((u) => u !== coreUid).slice(0, DEDUCE_MAX_SUPPORTS);
  if (!core || p.nguyenThach < deduceStones(p) || p.injured) return p;
  if (sups.some((u) => !p.gu.find((g) => g.uid === u && g.refined))) return p;
  const next: Progress = { ...p, moves: cloneMoves(p.moves), nguyenThach: p.nguyenThach - deduceStones(p), activity: "suy-dien", refiningUid: null, exploreTimer: 0, resumeExplore: false };
  // Cổ suy diễn (không phải Cổ đang đem suy diễn): nhanh hơn, dễ thành hơn; Linh Quang Nhất Hiện Cổ dùng xong thì mất
  const aid = guUtil(p).deduce;
  const useAid = aid && aid.uid !== coreUid && !sups.includes(aid.uid) ? aid : null;
  next.moves.deduce = { core: coreUid, supports: sups, elapsed: 0, need: deduceSeconds(sups.length) * (1 - (useAid?.speed ?? 0)), bonus: useAid?.chance };
  if (useAid?.oneUse) next.gu = p.gu.filter((g) => g.uid !== useAid.uid);
  log(next, `Bắt đầu suy diễn sát chiêu với ${GU_GAME[core.defId].name} làm hạch tâm (−${deduceStones(p)} nguyên thạch)${useAid ? `, nhờ ${GU_GAME[p.gu.find((g) => g.uid === useAid.uid)!.defId].name}` : ""}.`);
  return next;
}

export interface DeduceOutcome { learned?: string; hint: string }

/** Kết quả suy diễn với tổ hợp Cổ đã chọn (thuần, không đổi p) */
export function resolveDeduce(c: Character, p: Progress, coreUid: string, supportUids: string[], rand: () => number = Math.random): DeduceOutcome & { insightFor?: string } {
  const core = p.gu.find((g) => g.uid === coreUid);
  if (!core) return { hint: "Cổ hạch tâm không còn, suy diễn đứt đoạn." };
  const chosen = [core, ...supportUids.map((u) => p.gu.find((g) => g.uid === u)).filter((g): g is GuInstance => !!g)];
  const coreName = GU_GAME[core.defId].name;
  const unknown = KILLER_MOVES.filter((m) => m.core === core.defId && p.moves.known[m.id] == null);
  if (!unknown.length) {
    const any = KILLER_MOVES.some((m) => m.core === core.defId);
    return { hint: any ? `Những gì ${coreName} làm hạch tâm được, ngươi đều đã biết.` : `${coreName} khó làm hạch tâm cho sát chiêu nào.` };
  }
  const matchedAll = unknown.filter((m) => matchMove(m, chosen, coreUid));
  const mixBlocked = matchedAll.filter((m) => mixInfo(matchMove(m, chosen, coreUid)!).count > (p.paths?.mix ?? 1));
  const matched = matchedAll.filter((m) => !mixBlocked.includes(m));
  if (!matched.length && mixBlocked.length) {
    const n = Math.min(...mixBlocked.map((m) => mixInfo(matchMove(m, chosen, coreUid)!).count));
    return { hint: `Tổ hợp này trộn ${n} lưu phái — đạo ngân bài xích nhau, cần lĩnh ngộ bí pháp trộn ${n} lưu phái mới suy diễn được.` };
  }
  const inReach = matched.filter((m) => p.rank >= m.minRank);
  if (inReach.length) {
    const best = inReach.map((m) => ({ m, ch: deduceChance(c, p, m, chosen.length - 1) })).sort((a, b) => b.ch - a.ch)[0];
    if (rand() < best.ch) return { learned: best.m.id, hint: `Suy diễn thành công: ${best.m.name}!` };
    return { insightFor: best.m.id, hint: `Suy diễn thất bại, nhưng đã thấy được hình dáng một sát chiêu (+${Math.round(DEDUCE_INSIGHT * 100)}% cho lần sau với tổ hợp này).` };
  }
  if (matched.length) return { hint: `Tổ hợp này ẩn chứa một sát chiêu, nhưng cảnh giới chưa đủ để thấu hiểu (cần Chuyển ${Math.min(...matched.map((m) => m.minRank))}).` };
  // gợi ý: Cổ phụ đầu tiên còn thiếu của sát chiêu gần nhất (ít thiếu nhất)
  const near = unknown.map((m) => {
    const used = new Set([core.uid]);
    const missing = m.supports.filter((r) => {
      const g = chosen.find((x) => !used.has(x.uid) && supportOk(r, x));
      if (g) { used.add(g.uid); return false; }
      return true;
    });
    return { m, missing };
  }).sort((a, b) => a.missing.length - b.missing.length)[0];
  return { hint: `Linh cảm mơ hồ: ${coreName} còn thiếu ${near.missing[0]?.label ?? "một Cổ phụ"}.` };
}

/** Bước tick khi đang suy diễn (đột biến p) */
export function tickDeduce(c: Character, p: Progress, dt: number, doLog = true, rand: () => number = Math.random) {
  if (p.activity !== "suy-dien") return;
  const job = p.moves.deduce;
  if (!job) { p.activity = "nghi"; return; }
  p.moves = cloneMoves(p.moves);
  p.moves.deduce!.elapsed += dt;
  if (p.moves.deduce!.elapsed < job.need) return;
  const out = resolveDeduce(c, p, job.core, job.supports, rand);
  const corePath = GU_GAME[p.gu.find((g) => g.uid === job.core)?.defId ?? ""]?.path;
  if (out.learned) gainPathXp(p, corePath, XP_DEDUCE_OK * (MOVE_BY_ID[out.learned].deduceOnly ? 2 : 1), doLog); // B: sáng tạo sát chiêu
  else if (out.insightFor) gainPathXp(p, corePath, XP_DEDUCE_NEAR, doLog);
  p.moves.deduce = null;
  p.activity = "nghi";
  if (out.learned) {
    p.moves.known[out.learned] = 0;
    delete p.moves.insight[out.learned];
    if (p.moves.equipped.length < moveSlots(p.rank)) p.moves.equipped.push(out.learned);
  } else if (out.insightFor) {
    p.moves.insight[out.insightFor] = Math.min(DEDUCE_INSIGHT_MAX, (p.moves.insight[out.insightFor] ?? 0) + DEDUCE_INSIGHT);
  }
  p.moves.lastDeduce = { hint: out.hint, learned: out.learned };
  if (doLog) log(p, out.hint);
}

/** Đã xem hộp kết quả suy diễn */
export const dismissDeduce = (p: Progress): Progress => ({ ...p, moves: { ...p.moves, lastDeduce: null } });

/**
 * Tỉ lệ thành nếu tổ hợp đúng một sát chiêu (không lộ tổ hợp nào đúng): từ sát chiêu đúng chuyển mình (khó nhất) tới nhất chuyển (dễ nhất).
 * Chưa tính linh cảm từ lần trước và Cổ trợ suy diễn.
 */
export function deduceChanceRange(c: Character, p: Progress, supportsChosen: number): [number, number] {
  const at = (minRank: number) => deduceChance(c, p, { id: "", minRank, supports: Array(supportsChosen) } as unknown as KillerMoveDef, supportsChosen);
  return [at(Math.max(1, p.rank)), at(1)];
}

export function cancelDeduce(p: Progress): Progress {
  if (!p.moves.deduce) return p;
  const next: Progress = { ...p, moves: { ...cloneMoves(p.moves), deduce: null }, activity: p.activity === "suy-dien" ? "nghi" : p.activity };
  log(next, "Dừng suy diễn (nguyên thạch đã tốn không hoàn lại).");
  return next;
}

// ── Hình nộm (có sẵn từ đầu): luyện sát chiêu ở nhà. Game: hình nộm gỗ đơn giản, tự chế (người chơi chốt 2026-12-14).
//    Tốn chân nguyên như thi triển thật, thuần thục tăng bằng một nửa đánh thật, không hao độ bền. Số liệu game. ──
export const PRACTICE_GAIN_MULT = 0.5;
/** `cost`: chân nguyên một lần luyện (nơi gọi tính bằng moveCostRatio × dung lượng chân nguyên) */
export function practiceMove(p: Progress, id: string, cost: number, rand: () => number = Math.random): Progress {
  const def = MOVE_BY_ID[id];
  if (!def || !atHome(p) || !hasFeature(p, "bu-nhin")) return p;
  if (p.moves.known[id] == null || !matchMove(def, p.gu) || p.chanNguyen < cost || p.rank < def.minRank) return p;
  const next: Progress = { ...p, moves: cloneMoves(p.moves), chanNguyen: p.chanNguyen - cost, log: [...p.log] };
  const prof = next.moves.known[id];
  const ok = rand() >= failChance(prof);
  next.moves.known[id] = Math.min(100, prof + profGain(prof, ok) * PRACTICE_GAIN_MULT);
  const core = matchMove(def, p.gu)![0];
  gainPathXp(next, GU_GAME[core.defId].path, (ok ? XP_DEDUCE_NEAR / 10 : 1));
  return next;
}
