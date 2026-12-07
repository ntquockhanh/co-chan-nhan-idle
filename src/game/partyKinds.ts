// Nơi mở trận tổ đội: sào huyệt, đợt sói, vạn thú vương (và trận thử khi debug).
// Mỗi loại nói: ai vào được (tự trả thể lực / lượt trong ngày), áp kết quả cho riêng mình,
// chiến lợi phẩm (chủ phòng tính một lần → kho tổ, tổ trưởng chia), trận kế tiếp nếu có.
import type { BattleResult, EnemyDef } from "../combat/battle";
import type { Character, LairRun, Progress } from "./types";
import type { Bundle } from "./party";
import type { Room } from "./partyRoom";
import type { WorldStore } from "./worldStore";
import { LAIR_BY_ID, LAIR_STAMINA } from "../data/lairs";
import { applyLairPartyFight, isKingStep, lairBlock, lairEnemy, lairPartyLoot, nextLairRun, stepName } from "./lair";
import { BOSS_MIN_RANK, BOSS_STAMINA, EYE_BOLD_ITEM, EYE_ITEM, WAVE_MAX_FIGHTS, WAVE_MIN_RANK, WAVE_PACK, WAVE_STAMINA, villageOf } from "../data/tide";
import { addWaveKills, applyBossFight, applyWaveFight, setBossDmg, syncCycle, tideClock, waveKey } from "./tide";

/** Phần chung của một trận đã xong mà người chơi cần để nhận kết quả */
export interface FightInfo { id: string; kind: string; ref: Record<string, unknown>; enemy: EnemyDef }
export interface PartyKind {
  /** Lý do không vào được; null = vào được */
  joinBlock(c: Character, p: Progress, f: FightInfo, now?: number): string | null;
  /** Vào trận: trả thể lực / lượt trong ngày */
  join(c: Character, p: Progress, f: FightInfo, now?: number): Progress;
  /** Áp kết quả của riêng mình */
  apply(c: Character, p: Progress, f: FightInfo, mine: BattleResult, dealt: number, rand?: () => number): { progress: Progress; msg: string };
  /** Chiến lợi phẩm (chủ phòng, một lần) */
  loot(room: Room, rand?: () => number): Bundle | null;
  /** Ghi lên kho chung sau khi cất chiến lợi phẩm (chủ phòng) */
  afterBank?(store: WorldStore, room: Room): Promise<unknown>;
  /** Ghi lên kho chung sau khi áp kết quả của mình */
  afterApply?(store: WorldStore, f: FightInfo, tag: string, p: Progress): Promise<unknown>;
  /** Trận kế tiếp trong cùng chuyến (thắng tầng thường của sào huyệt) */
  next?(room: Room): { enemy: EnemyDef; ref: Record<string, unknown>; title: string } | null;
}

const busy = (p: Progress) => (p.injured ? "Đang trọng thương." : p.activity === "tham-hiem" || p.pendingEvent ? "Đang thám hiểm — dừng lại trước đã." : null);
const win = (room: Room) => room.result?.outcome === "win";

// ── Sào huyệt ──
interface LairRef { lair: string; run: LairRun }
const lairRef = (f: FightInfo) => f.ref as unknown as LairRef;
export const lairTitle = (id: string, run: LairRun) => `${LAIR_BY_ID[id].name} · ${stepName(LAIR_BY_ID[id], run)}`;
const LAIR: PartyKind = {
  joinBlock(c, p, f, now = Date.now()) {
    const { lair, run } = lairRef(f);
    const l = LAIR_BY_ID[lair];
    if (!l) return "Sào huyệt không còn.";
    if (p.lair?.run?.seed === run.seed) return busy(p); // đã cùng tổ vào chuyến này: đi tiếp không tốn thêm
    return lairBlock(c, p, l, now);
  },
  join(_c, p, f, now = Date.now()) {
    const { lair, run } = lairRef(f);
    const lr = p.lair;
    const same = lr.run?.seed === run.seed;
    return {
      ...p, stamina: same ? p.stamina : p.stamina - LAIR_STAMINA,
      lair: { ...lr, done: same ? lr.done : { ...lr.done, [lair]: new Date(now).toDateString() }, run: { ...run, party: f.id } },
      log: same ? p.log : [`Cùng tổ tiến vào ${LAIR_BY_ID[lair].name}.`, ...p.log].slice(0, 40),
    };
  },
  apply(_c, p, f, mine, _dealt, rand = Math.random) {
    // chỉ áp khi save đang ở đúng bước này của chuyến (tránh áp nhầm khi đã rút / đi chuyến khác)
    const { run } = lairRef(f);
    const cur = p.lair?.run;
    if (!cur || cur.seed !== run.seed || cur.floor !== run.floor || cur.fight !== run.fight) return { progress: p, msg: "" };
    const o = applyLairPartyFight(p, f.enemy, mine, rand);
    return { progress: o.progress, msg: o.message };
  },
  loot(room, rand = Math.random) {
    if (!win(room)) return null;
    const { lair, run } = room.ref as unknown as LairRef;
    const l = LAIR_BY_ID[lair];
    const first = room.seats.filter((s) => room.result?.seats[s.tag]?.outcome === "win" && !s.p.lair?.cleared?.includes(lair)).map((s) => s.rank);
    return lairPartyLoot(l, run, room.enemy, isKingStep(l, run) ? first : [], rand);
  },
  next(room) {
    if (!win(room)) return null;
    const { lair, run } = room.ref as unknown as LairRef;
    const l = LAIR_BY_ID[lair];
    if (isKingStep(l, run)) return null;
    const n = nextLairRun(l, run);
    return { enemy: lairEnemy(l, n), ref: { lair, run: n }, title: lairTitle(lair, n) };
  },
};

// ── Đợt sói thủ làng ──
const waveBlock = (c: Character, p: Progress, wk: string, now = Date.now()) => {
  const cl = tideClock(villageOf(c.factionId), now);
  if (cl.wave == null || waveKey(cl, cl.wave) !== wk) return "Đợt sói này đã qua.";
  if (p.rank < WAVE_MIN_RANK) return `Cần ${WAVE_MIN_RANK} chuyển.`;
  if (p.stamina < WAVE_STAMINA) return `Cần ${WAVE_STAMINA} thể lực.`;
  if ((p.tide.fights[wk] ?? 0) >= WAVE_MAX_FIGHTS) return `Đã đánh đủ ${WAVE_MAX_FIGHTS} trận đợt này.`;
  return busy(p);
};
const WAVE: PartyKind = {
  joinBlock: (c, p, f, now) => waveBlock(c, p, String(f.ref.wk), now),
  join: (_c, p) => ({ ...p, stamina: p.stamina - WAVE_STAMINA }),
  apply(c, p, f, mine, _d, rand = Math.random) {
    const x = applyWaveFight(syncCycle(p, tideClock(villageOf(c.factionId))), String(f.ref.wk), f.enemy, mine, rand, false);
    return { progress: x.progress, msg: x.msg };
  },
  loot(room) {
    if (!win(room)) return null;
    const bold = room.enemy.id === "dan-dung-dien-lang";
    const items: Record<string, number> = bold ? { [EYE_ITEM]: WAVE_PACK - 1, [EYE_BOLD_ITEM]: 1 } : { [EYE_ITEM]: WAVE_PACK };
    return { items };
  },
  afterBank: (store, room) => (win(room) ? addWaveKills(store, String(room.ref.wk), room.host, room.seats.find((s) => s.tag === room.host)?.name ?? "", WAVE_PACK, 0) : Promise.resolve()),
};

// ── Lôi Quan Lang (vạn thú vương) ──
const BOSS: PartyKind = {
  joinBlock(c, p, f, now = Date.now()) {
    const cl = tideClock(villageOf(c.factionId), now);
    if (!cl.boss || cl.cycleId !== f.ref.cycleId) return "Lôi Quan Lang không còn ở đây.";
    if (p.rank < BOSS_MIN_RANK) return `Cần ${BOSS_MIN_RANK} chuyển.`;
    if (p.stamina < BOSS_STAMINA) return `Cần ${BOSS_STAMINA} thể lực.`;
    return busy(p);
  },
  join: (_c, p) => ({ ...p, stamina: p.stamina - BOSS_STAMINA }),
  apply(c, p, _f, mine, dealt, rand = Math.random) {
    const x = applyBossFight(syncCycle(p, tideClock(villageOf(c.factionId))), mine, rand, dealt);
    return { progress: x.progress, msg: x.msg };
  },
  loot: () => null, // công trạng theo sát thương từng người, không có đồ chung
  afterApply: (store, f, tag, p) => setBossDmg(store, String(f.ref.cycleId), tag, p.tide.bossDmg),
};

// ── Trận thử (debug): không tốn gì, không tính vào save; nguyên thạch vào kho tổ để thử chia ──
const THU: PartyKind = {
  joinBlock: () => null,
  join: (_c, p) => p,
  apply: (_c, p) => ({ progress: p, msg: "Trận thử: không tính vào save." }),
  loot: (room) => (win(room) && room.result!.reward > 0 ? { stones: room.result!.reward } : null),
};

export const PARTY_KINDS: Record<string, PartyKind> = { lair: LAIR, wave: WAVE, boss: BOSS, thu: THU };
