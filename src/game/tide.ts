// Thú triều (lang triều): lịch, đợt sói công làng, tổ máy, Lôi Quan Lang, công trạng, bảng tài nguyên, hậu quả.
// Phần đồng bộ nhiều người chơi đi qua WorldStore; phần trong save là hàm thuần (đột biến bản sao). Số liệu: src/data/tide.ts
import type { Character, Hire, Progress } from "./types";
import { LEADER_BREAK_ATK, LEADER_FLEE } from "../data/packs";
import { BOSS_WILD_GU, LEADER_WILD_GU } from "../data/wildGuHost";
import { rollWildGu } from "./wildGuHost";
import {
  BOSS_ATK_MULT, BOSS_DEF_MULT, BOSS_FIGHT_HP, BOSS_ID, BOSS_POOL_MULT, BOSS_RANK, EXCHANGE, EYE_BOLD_ITEM, EYE_ITEM, HIRE_DEATH_PER_WAVE, HIRE_MERIT_CUT,
  HIRE_POWER, MERIT_BOSS_PER_100, MERIT_EYE, MERIT_EYE_BOLD, MERIT_LEAF, NPC_MERIT_PER_KILL, NPC_ROSTER, PENALTY_FIXED, PENALTY_MS,
  PENALTY_RANDOM, PENALTY_RANDOM_PICK, PENALTY_TEST_MS, SIGNATURE_GU, TIDE_ANCHOR, TIDE_REAL, TIDE_TEST, WAVE_BOLD_CHANCE, WAVE_PACK, WAVE_PACK_ATK, WAVE_PACK_HP,
  WAVE_FAIL_HOME_LOSS, WAVE_THRESHOLD_MULT, type ExchangeDef, type PenaltyId, type TideTiming,
} from "../data/tide";
import { ENEMIES, type BattleEvent, type BattleResult, type EnemyDef } from "../combat/battle";
import { GU_GAME, ITEMS } from "../data/guGame";
import { applyPetHp } from "./noDao";
import { applyWear, cloneGuState, newGu } from "./guSystem";
import { dropLoot } from "./loot";
import { applyMoveUses } from "./killerMoves";
import { applyPathXp } from "./paths";
import { applyBattleHp, dieAndRevive } from "./vitality";
import { seeded } from "./inheritance";
import { SECRET_ROOM_CAPACITY, fenceLevel, fenceLossMult, hasFeature, storedCount } from "./home";
import { newTideLocal } from "./tidePenalty";
import type { Doc, WorldStore } from "./worldStore";

// ── Chế độ thử ──
export const TIDE_TEST_KEY = "ccn-thutrieu-thu";
export const tideTest = () => { try { return localStorage.getItem(TIDE_TEST_KEY) === "1"; } catch { return false; } };
export const setTideTest = (on: boolean) => { try { if (on) localStorage.setItem(TIDE_TEST_KEY, "1"); else localStorage.removeItem(TIDE_TEST_KEY); } catch { /* bỏ qua */ } };
export const timing = (test = tideTest()): TideTiming => (test ? TIDE_TEST : TIDE_REAL);

// ── Lịch ──
export type TidePhase = "binh" | "bao-dong" | "trieu";
export interface TideClock {
  cycleId: string; village: string; t: TideTiming;
  start: number; tideStart: number; tideEnd: number; bossStart: number; nextStart: number;
  phase: TidePhase; waves: number; wave: number | null; waveStart: number; waveEnd: number; boss: boolean;
}
export function tideClock(village: string, now = Date.now(), test = tideTest()): TideClock {
  const t = timing(test);
  const anchor = test ? 0 : TIDE_ANCHOR; // chế độ thử: chu kỳ 3 giờ tính từ mốc 0 (mọi máy cùng lịch)
  const k = Math.floor((now - anchor) / t.cycle);
  const start = anchor + k * t.cycle;
  const tideStart = start + t.alarm, tideEnd = tideStart + t.tide, bossStart = tideEnd - t.boss;
  const phase: TidePhase = now < anchor ? "binh" : now < tideStart ? "bao-dong" : now < tideEnd ? "trieu" : "binh";
  const waves = Math.floor((t.tide - t.boss) / t.wave);
  const wi = phase === "trieu" && now < bossStart ? Math.floor((now - tideStart) / t.wave) : null;
  const wave = wi != null && wi < waves ? wi : null;
  const waveStart = tideStart + (wave ?? 0) * t.wave;
  return {
    cycleId: `${village}-${test ? "thu-" : ""}${start}`, village, t, start, tideStart, tideEnd, bossStart, nextStart: start + t.cycle,
    phase, waves, wave, waveStart, waveEnd: waveStart + t.wave, boss: phase === "trieu" && now >= bossStart,
  };
}
export const waveKey = (cl: TideClock, w: number) => `${cl.cycleId}-w${w}`;

// ── Tổ máy ──
const CLANS: Record<string, string[]> = { "thanh-mao": ["Cổ Nguyệt", "Bạch", "Hùng"] };
export interface NpcGroup { id: string; name: string; rank: number; killsPerWave: number; dieChance: number; bossDmg: number }
export function npcGroups(cl: TideClock, villageName: string): NpcGroup[] {
  const clans = CLANS[cl.village] ?? [villageName];
  const out: NpcGroup[] = [];
  let n = 0;
  for (const r of NPC_ROSTER) for (let i = 0; i < r.groups; i++) {
    n++;
    out.push({ id: `npc${n}`, name: `Tổ ${clans[n % clans.length]} ${n}${r.rank >= 4 ? " (trưởng lão)" : ""}`, rank: r.rank, killsPerWave: r.killsPerWave, dieChance: r.dieChance, bossDmg: r.bossDmg });
  }
  return out;
}
export interface NpcWave { kills: number; alive: Set<string>; expected: number; perGroup: Record<string, number> }
/** Tổ máy qua các đợt sói (cố định theo hạt giống của đợt thú triều) */
export function npcWaves(cl: TideClock, groups: NpcGroup[]): NpcWave[] {
  const rand = seeded(cl.cycleId);
  let alive = new Set(groups.map((g) => g.id));
  const out: NpcWave[] = [];
  for (let w = 0; w < cl.waves; w++) {
    let kills = 0, expected = 0;
    const perGroup: Record<string, number> = {};
    const next = new Set<string>();
    for (const g of groups) {
      const r1 = rand(), r2 = rand();
      if (!alive.has(g.id)) continue;
      expected += g.killsPerWave;
      const k = Math.round(g.killsPerWave * (0.6 + r1 * 0.8));
      kills += k; perGroup[g.id] = k;
      if (r2 >= g.dieChance) next.add(g.id);
    }
    out.push({ kills, alive, expected, perGroup });
    alive = next;
  }
  return out;
}
export const waveThreshold = (nw: NpcWave) => Math.round(nw.expected * WAVE_THRESHOLD_MULT);

// ── Lôi Quan Lang ──
export function bossPool(groups: NpcGroup[], waves: NpcWave[]) {
  const alive = waves.length ? waves[waves.length - 1].alive : new Set(groups.map((g) => g.id));
  const npcTotal = groups.filter((g) => alive.has(g.id)).reduce((a, g) => a + g.bossDmg, 0);
  return { pool: Math.round(npcTotal * BOSS_POOL_MULT), npcTotal };
}
/** Sát thương tổ máy đã gây tới lúc `now` (đều theo thời gian của khung boss) */
export const npcBossDmg = (cl: TideClock, npcTotal: number, now = Date.now()) =>
  Math.round(npcTotal * Math.max(0, Math.min(1, (now - cl.bossStart) / (cl.tideEnd - cl.bossStart))));
/** Vạn thú vương; dã Cổ ký sinh cố định theo chu kỳ (mọi người chơi cùng làng gặp cùng một con) */
export function bossEnemy(cycleId = "chung"): EnemyDef {
  const b = ENEMIES.find((e) => e.id === BOSS_ID)!;
  return {
    ...b, name: "Lôi Quan Lang (vạn thú vương)", king: true, rank: BOSS_RANK, hp: BOSS_FIGHT_HP, atk: Math.round(b.atk * BOSS_ATK_MULT), def: Math.round(b.def * BOSS_DEF_MULT), reward: [0, 0],
    wildGu: rollWildGu(BOSS_ID, BOSS_RANK, BOSS_WILD_GU, seeded(`boss-wild:${cycleId}`)),
  };
}
/** Sát thương ta (và thú) gây ra trong một trận */
export function damageDealt(r: BattleResult) {
  let hp = r.enemy.hp;
  for (const ev of r.events as BattleEvent[]) {
    if (ev.type === "attack" && ev.actor !== "enemy" && !ev.toAlly && !ev.dodged) hp = Math.min(hp, ev.targetHp);
    if (ev.type === "status" && ev.target === "enemy" && ev.hp != null) hp = Math.min(hp, ev.hp);
  }
  return Math.max(0, Math.round(r.enemy.hp - hp));
}

// ── Save: đổi đợt, trận, nộp, đổi thưởng ──
const clone = (p: Progress): Progress => {
  const q = cloneGuState({ ...p, items: { ...p.items }, materials: { ...p.materials }, log: [...p.log] });
  q.tide = { ...(p.tide ?? newTideLocal()), fights: { ...(p.tide?.fights ?? {}) }, hiredWave: [...(p.tide?.hiredWave ?? [])], applied: [...(p.tide?.applied ?? [])], bought: { ...(p.tide?.bought ?? {}) } };
  q.party = { ...p.party, hires: p.party.hires.map((h) => ({ ...h })) };
  q.home = { ...p.home, items: { ...p.home.items }, materials: { ...p.home.materials }, garden: p.home.garden ? [...p.home.garden] : undefined };
  return q;
};
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

/** Sang đợt thú triều mới: xóa công trạng đợt cũ trên bảng (điểm đang có vẫn giữ) */
export function syncCycle(p0: Progress, cl: TideClock): Progress {
  if (p0.tide?.cycle === cl.cycleId) return p0;
  const p = clone(p0);
  p.tide.cycle = cl.cycleId; p.tide.earned = 0; p.tide.fights = {}; p.tide.hiredWave = []; p.tide.bossDmg = 0;
  p.tide.applied = p.tide.applied.slice(-20);
  return p;
}

/** Một đàn sói trong đợt công làng (3 con; đôi khi do Dũng Điện Lang dẫn) */
export function waveEnemy(rand: () => number = Math.random): EnemyDef {
  const bold = rand() < WAVE_BOLD_CHANCE;
  const base = ENEMIES.find((e) => e.id === "dien-lang") ?? ENEMIES[0];
  const lead = bold ? ENEMIES.find((e) => e.id === "dung-dien-lang") ?? base : base;
  return {
    ...base, id: bold ? "dan-dung-dien-lang" : "dan-dien-lang", name: bold ? "Đàn sói do Dũng Điện Lang dẫn" : `Đàn Điện Lang (${WAVE_PACK} con)`,
    rank: lead.rank, hp: Math.round((lead.hp + base.hp * (WAVE_PACK - 1)) * WAVE_PACK_HP / WAVE_PACK), atk: Math.round(lead.atk * WAVE_PACK_ATK),
    def: lead.def, speed: lead.speed, art: lead.art, king: bold,
    wildGu: bold ? rollWildGu(lead.id, lead.rank, LEADER_WILD_GU, rand) : undefined, // thủ lĩnh mang dã Cổ
    // đàn có Dũng Điện Lang dẫn: hạ được thủ lĩnh thì đàn rối loạn (data/packs.ts)
    pack: bold ? { leaderName: lead.name, packHp: Math.round(base.hp * (WAVE_PACK - 1) * WAVE_PACK_HP / WAVE_PACK), brokenAtk: Math.round(base.atk * WAVE_PACK_ATK * (1 - LEADER_BREAK_ATK) * (1 - LEADER_FLEE)), flee: LEADER_FLEE, size: WAVE_PACK - 1 } : undefined,
  };
}

/** Áp một trận thủ làng. Giết được thì nhặt mắt sói. Chết trong làng: không mất đồ mang theo như khi thám hiểm */
/** `loot` false: đánh cùng tổ — mắt sói vào kho tổ, tổ trưởng chia */
export function applyWaveFight(p0: Progress, wk: string, enemy: EnemyDef, r: BattleResult, rand: () => number = Math.random, loot = true): { progress: Progress; kill: boolean; msg: string } {
  let p = clone(p0);
  p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
  applyPetHp(p, r.petHp, ENEMIES, r.tamUsed);
  p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
  p.tide.fights[wk] = (p.tide.fights[wk] ?? 0) + 1;
  if (r.outcome === "death") return { progress: dieAndRevive(p, `ngã xuống khi thủ làng trước ${enemy.name}`, rand, false), kill: false, msg: `Ngã xuống trước ${enemy.name}.` };
  applyBattleHp(p, r.hpAfter);
  if (r.outcome !== "win") return { progress: p, kill: false, msg: `Không hạ nổi ${enemy.name}, lui về sau tường làng.` };
  if (!loot) return { progress: p, kill: true, msg: `Cả tổ diệt ${enemy.name}; mắt sói vào kho tổ.` };
  const bold = enemy.id === "dan-dung-dien-lang";
  // mắt sói rơi ra chờ người chơi chọn lấy (game/loot.ts)
  dropLoot(p, `Diệt ${enemy.name}`, { items: { [EYE_ITEM]: bold ? WAVE_PACK - 1 : WAVE_PACK, ...(bold ? { [EYE_BOLD_ITEM]: 1 } : {}) } });
  return { progress: p, kill: true, msg: `Diệt ${enemy.name}, rơi ${bold ? `${WAVE_PACK - 1} ${ITEMS[EYE_ITEM].name} và 1 ${ITEMS[EYE_BOLD_ITEM].name}` : `${WAVE_PACK} ${ITEMS[EYE_ITEM].name}`} — chọn món muốn lấy.` };
}

/** Tổ máy thuê theo vào đợt sói (một lần mỗi đợt): diệt sói, 70% công trạng về người thuê; có thể tử trận */
export function hiresJoinWave(p0: Progress, wk: string, rand: () => number = Math.random, now = Date.now()): { progress: Progress; kills: number; msg: string } {
  const live = p0.party.hires.filter((h) => h.until > now);
  if (!live.length || p0.tide.hiredWave.includes(wk)) return { progress: p0, kills: 0, msg: "" };
  const p = clone(p0);
  p.tide.hiredWave.push(wk);
  let kills = 0;
  const lines: string[] = [];
  const dead: string[] = [];
  for (const h of live) {
    const base = NPC_ROSTER.find((r) => r.rank === h.rank)?.killsPerWave ?? 2;
    const k = Math.max(0, Math.round(Math.max(2, base) * HIRE_POWER * (0.6 + rand() * 0.8)));
    kills += k;
    const merit = Math.round(k * MERIT_EYE * (1 - HIRE_MERIT_CUT));
    p.tide.merit += merit; p.tide.earned += merit;
    lines.push(`${h.name} diệt ${k} sói (+${merit} công trạng)`);
    if (rand() < HIRE_DEATH_PER_WAVE) dead.push(h.id);
  }
  if (dead.length) {
    p.party.hires = p.party.hires.filter((h) => !dead.includes(h.id));
    lines.push(`tử trận: ${live.filter((h) => dead.includes(h.id)).map((h) => h.name).join(", ")}`);
  }
  const msg = `Tổ viên thuê: ${lines.join("; ")}.`;
  log(p, msg);
  return { progress: p, kills, msg };
}

/** Đánh Lôi Quan Lang: ghi sát thương, công trạng theo sát thương */
/** `dealt`: sát thương của riêng ta khi đánh cùng tổ (không truyền thì tính từ nhật ký trận) */
export function applyBossFight(p0: Progress, r: BattleResult, rand: () => number = Math.random, dealt?: number): { progress: Progress; dmg: number; msg: string } {
  let p = clone(p0);
  p = applyPathXp(applyMoveUses(applyWear(p, r.guWear), r.moveUses, r.itemsUsed), r.pathXp);
  applyPetHp(p, r.petHp, ENEMIES, r.tamUsed);
  p.chanNguyen = Math.max(0, p.chanNguyen - r.essenceUsed);
  const dmg = dealt ?? damageDealt(r);
  const merit = Math.floor(dmg / 100) * MERIT_BOSS_PER_100;
  p.tide.bossDmg += dmg; p.tide.merit += merit; p.tide.earned += merit;
  if (r.outcome === "death") return { progress: dieAndRevive(p, "bị Lôi Quan Lang giết", rand, false), dmg, msg: `Gây ${dmg} sát thương rồi ngã xuống dưới móng Lôi Quan Lang.` };
  applyBattleHp(p, r.hpAfter);
  return { progress: p, dmg, msg: `Gây ${dmg} sát thương cho Lôi Quan Lang (+${merit} công trạng).` };
}

/** Nộp mắt sói, lá sinh cơ (hậu cần) lấy công trạng */
export function turnIn(p0: Progress, what: "mat" | "la"): { progress: Progress; msg: string } {
  const p = clone(p0);
  let merit = 0; const got: string[] = [];
  if (what === "mat") {
    for (const [id, v] of [[EYE_ITEM, MERIT_EYE], [EYE_BOLD_ITEM, MERIT_EYE_BOLD]] as const) {
      const n = p.items[id] ?? 0;
      if (n > 0) { merit += n * v; p.items[id] = 0; got.push(`${ITEMS[id].name} ×${n}`); }
    }
  } else {
    const n = p.items["sinh-co-diep"] ?? 0;
    if (n > 0) { merit += n * MERIT_LEAF; p.items["sinh-co-diep"] = 0; got.push(`Lá sinh cơ ×${n}`); }
  }
  if (!merit) return { progress: p0, msg: "Không có gì để nộp." };
  p.tide.merit += merit; p.tide.earned += merit;
  const msg = `Nộp ${got.join(", ")}: +${merit} công trạng.`;
  log(p, msg);
  return { progress: p, msg };
}

export const exchangeName = (e: ExchangeDef) => (e.kind === "stones" ? "Nguyên thạch" : e.kind === "gu" ? GU_GAME[e.ref]?.name ?? e.ref : ITEMS[e.ref]?.name ?? e.ref);
export const exchangeLeft = (p: Progress, e: ExchangeDef) => (e.limit == null ? Infinity : e.limit - (p.tide.bought[e.id] ?? 0));
export function exchange(p0: Progress, id: string, times = 1): Progress {
  const e = EXCHANGE.find((x) => x.id === id);
  if (!e || SIGNATURE_GU.includes(e.ref) || p0.tide.merit < e.cost * times || exchangeLeft(p0, e) < times) return p0;
  const p = clone(p0);
  p.tide.merit -= e.cost * times;
  if (e.limit != null) p.tide.bought[e.id] = (p.tide.bought[e.id] ?? 0) + times;
  for (let i = 0; i < times; i++) {
    if (e.kind === "stones") p.nguyenThach += e.qty;
    else if (e.kind === "item") p.items[e.ref] = (p.items[e.ref] ?? 0) + e.qty;
    else p.gu.push(newGu(e.ref, "mua", p.rank));
  }
  log(p, `Đổi ${exchangeName(e)}${e.qty * times > 1 ? ` ×${e.qty * times}` : ""}: −${e.cost * times} công trạng.`);
  return p;
}

// ── Hậu quả ──
/** Thủ làng thất bại: mất 20% đồ cất ngoài mật thất (hàng rào giảm tổn thất); nhà không rào thì mất vườn */
export function applyWaveFail(p0: Progress, wk: string, rand: () => number = Math.random): Progress {
  const key = `fail:${wk}`;
  if (p0.tide.applied.includes(key)) return p0;
  const p = clone(p0);
  p.tide.applied.push(key);
  const stored = storedCount(p);
  const safe = hasFeature(p, "mat-that") ? SECRET_ROOM_CAPACITY : 0;
  const share = stored > 0 ? Math.max(0, stored - safe) / stored : 0;
  let lost = 0;
  for (const box of [p.home.items, p.home.materials]) for (const id of Object.keys(box)) {
    const n = box[id] ?? 0;
    const k = Math.floor(n * WAVE_FAIL_HOME_LOSS * fenceLossMult(p) * share + rand());
    if (k > 0) { box[id] = n - Math.min(n, k); lost += Math.min(n, k); }
  }
  const stones = Math.floor(p.home.stones * WAVE_FAIL_HOME_LOSS * fenceLossMult(p) * share);
  p.home.stones -= stones;
  const garden = !fenceLevel(p) && (p.home.garden?.length ?? 0) > 0;
  if (garden) p.home.garden = [];
  log(p, `Sói tràn qua tường làng! Nhà bị cướp phá: mất ${lost} món, ${stones} nguyên thạch cất ở nhà${garden ? ", vườn bị phá" : ""}${safe ? " (đồ trong mật thất an toàn)" : ""}${fenceLevel(p) ? " — hàng rào chắn bớt được" : ""}.`);
  return p;
}
/** Lôi Quan Lang tràn vào làng: 3 hình phạt cố định + 2 ngẫu nhiên (mọi người cùng làng bốc giống nhau) */
export function breachPenalties(cl: TideClock): PenaltyId[] {
  const rand = seeded(`${cl.cycleId}-pha-lang`);
  const pool = [...PENALTY_RANDOM];
  const picked: PenaltyId[] = [];
  for (let i = 0; i < PENALTY_RANDOM_PICK && pool.length; i++) picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return [...PENALTY_FIXED, ...picked];
}
export function applyBreach(p0: Progress, cl: TideClock): Progress {
  const key = `breach:${cl.cycleId}`;
  if (p0.tide.applied.includes(key)) return p0;
  const p = clone(p0);
  p.tide.applied.push(key);
  const ids = breachPenalties(cl);
  p.tide.penalty = { until: cl.tideEnd + (cl.t === TIDE_TEST ? PENALTY_TEST_MS : PENALTY_MS), ids };
  if (ids.includes("mat-vuon") && !fenceLevel(p) && (p.home.garden?.length ?? 0) > 0) p.home.garden = [];
  log(p, "Lôi Quan Lang tràn vào làng! Làng bị tàn phá nặng nề.");
  return p;
}

// ── Kho chung ──
export interface WaveTally { players: number; hires: number; byTag: Record<string, { name: string; kills: number }> }
export async function loadWave(store: WorldStore, wk: string): Promise<WaveTally> {
  const docs = await store.query("tidewave", "wave", "==", wk);
  const t: WaveTally = { players: 0, hires: 0, byTag: {} };
  for (const d of docs) { const k = Number(d.kills) || 0, h = Number(d.hires) || 0; t.players += k; t.hires += h; t.byTag[String(d.tag)] = { name: String(d.name), kills: k + h }; }
  return t;
}
export const addWaveKills = (store: WorldStore, wk: string, tag: string, name: string, kills: number, hires: number) =>
  store.mutate("tidewave", `${wk}_${tag}`, (prev) => ({ cycle: wk.slice(0, wk.lastIndexOf("-w")), wave: wk, tag, name, kills: (Number(prev?.kills) || 0) + kills, hires: (Number(prev?.hires) || 0) + hires }));
export async function loadBoss(store: WorldStore, cycleId: string) {
  const docs = await store.query("tideboss", "cycle", "==", cycleId);
  return docs.reduce((a, d) => a + (Number(d.dmg) || 0), 0);
}
export const setBossDmg = (store: WorldStore, cycleId: string, tag: string, dmg: number) =>
  store.mutate("tideboss", `${cycleId}_${tag}`, () => ({ cycle: cycleId, tag, dmg }));
export const setMerit = (store: WorldStore, cycleId: string, tag: string, name: string, party: string | null, partyName: string, earned: number) =>
  store.mutate("tidemerit", `${cycleId}_${tag}`, () => ({ cycle: cycleId, tag, name, party: party ?? "", partyName, earned }));

export interface BoardRow { key: string; name: string; earned: number; npc?: boolean; mine?: boolean; members: number }
/** Bảng chiến công: cộng theo tổ (người chơi lẻ tính một tổ), cùng tổ máy */
export function board(cl: TideClock, docs: Doc[], groups: NpcGroup[], waves: NpcWave[], myParty: string | null, myTag: string, now = Date.now()): BoardRow[] {
  const rows: Record<string, BoardRow> = {};
  for (const d of docs) {
    const key = String(d.party || d.tag);
    const r = rows[key] ??= { key, name: String(d.party ? d.partyName || "Tổ" : d.name), earned: 0, members: 0 };
    r.earned += Number(d.earned) || 0; r.members += 1;
    if ((myParty && key === myParty) || d.tag === myTag) r.mine = true;
  }
  const doneWaves = waves.filter((_, w) => cl.tideStart + (w + 1) * cl.t.wave <= now);
  const { npcTotal } = bossPool(groups, waves);
  const bossFrac = cl.phase === "trieu" && cl.boss ? npcBossDmg(cl, npcTotal, now) / Math.max(1, npcTotal) : now >= cl.tideEnd ? 1 : 0;
  for (const g of groups) {
    let e = 0;
    for (const w of doneWaves) e += (w.perGroup[g.id] ?? 0) * NPC_MERIT_PER_KILL;
    const alive = waves.length ? waves[waves.length - 1].alive.has(g.id) : true;
    if (alive) e += Math.floor((g.bossDmg * bossFrac) / 100) * MERIT_BOSS_PER_100;
    if (e > 0) rows[g.id] = { key: g.id, name: g.name, earned: e, npc: true, members: 3 };
  }
  return Object.values(rows).sort((a, b) => b.earned - a.earned);
}

export type { Hire, Character };
