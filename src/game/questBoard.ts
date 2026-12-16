/**
 * Bảng nhiệm vụ của gia tộc / môn phái — cách chính để kiếm nguyên thạch.
 *  - Bảng có BOARD_SIZE nhiệm vụ; nhận tối đa MAX_ACCEPTED cùng lúc.
 *  - Giao vật phẩm: nộp đủ số lượng (trừ khỏi túi) khi trả nhiệm vụ.
 *  - Thám hiểm / săn thú: đếm từ lúc nhận.
 *  - Nhiệm vụ chưa nhận tự làm mới mỗi REFRESH_MS; làm mới tay tốn REROLL_COST nguyên thạch.
 * Số liệu là game tự đặt.
 */
import { mainQuestEvent } from "./mainQuestEvents";
import { addContrib } from "./contrib";
import { QUEST_CONTRIB_RATIO } from "../data/clanVault";
import { BEAST_LOOT, LOOT_BY_ID } from "../data/exploreLoot";
import { zonesOf } from "../data/exploreZones";
import { ITEMS } from "../data/guGame";
import { ENEMIES } from "../combat/battle";
import { randInt, weightedPick } from "./rng";
import type { Character, Progress, Quest, QuestKind, QuestState } from "./types";
import { atVillage } from "./home";

export const BOARD_SIZE = 4;
export const MAX_ACCEPTED = 2;
export const REFRESH_MS = 30 * 60 * 1000;
export const REROLL_COST = 3;
const LOG_MAX = 40;

/** Đồ ăn có thể được yêu cầu giao (giá chợ làm giá trị) */
const FOOD_TARGETS = ["nguyet-lan", "thit-thu", "tre-ten", "nuoc-suoi", "sua"];

const uid = () => `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** Mục tiêu nhiệm vụ lấy từ các vùng thám hiểm người chơi tới được (không đòi thứ không kiếm nổi) */
export function questPool(areaKey: string, rank: number) {
  const zones = zonesOf(areaKey).filter((z) => z.minRank <= rank);
  const mats: Record<string, number> = {};
  const enemies = new Set<string>();
  const foods = new Set<string>();
  for (const z of zones) {
    for (const [id, w] of Object.entries(z.gather)) mats[id] = (mats[id] ?? 0) + w;
    for (const id of Object.keys(z.beasts)) if ((ENEMIES.find((e) => e.id === id)?.rank ?? 99) <= rank) enemies.add(id);
    for (const id of Object.keys(z.forage)) if (ITEMS[id] && ITEMS[id].price <= 3) foods.add(id);
  }
  return { mats: Object.entries(mats), enemies: [...enemies], foods: [...foods] };
}

export function newQuest(rank: number, rand: () => number = Math.random, areaKey = "thanh-mao-son"): Quest {
  const pool = questPool(areaKey, rank);
  const kind = weightedPick<QuestKind>(["giao", "tham-hiem", "san-thu"], (k) => (k === "giao" ? 5 : k === "tham-hiem" ? 3 : 2), rand);
  if (kind === "tham-hiem") {
    const n = [5, 10, 15][Math.floor(rand() * 3)];
    return { uid: uid(), kind, target: "", n, reward: Math.round(n * 1.2 * rank), accepted: false, progress: 0 };
  }
  if (kind === "san-thu") {
    const list = pool.enemies.length ? ENEMIES.filter((e) => pool.enemies.includes(e.id)) : ENEMIES.filter((e) => e.rank <= rank && !e.unique);
    const e = list[Math.floor(rand() * list.length)];
    const n = randInt(1, 3, rand);
    return { uid: uid(), kind, target: e.id, n, reward: Math.round(n * (e.reward[0] + e.reward[1]) / 2 * 1.2), accepted: false, progress: 0 };
  }
  // giao: vật liệu nhặt được, vật liệu thú hoặc đồ ăn
  const r = rand();
  if (r < 0.55) {
    const [id] = weightedPick(pool.mats, (x) => x[1], rand);
    const l = LOOT_BY_ID[id];
    const n = l.value >= 6 ? 1 : randInt(2, l.value >= 3 ? 3 : 5, rand);
    return { uid: uid(), kind, target: l.id, n, reward: Math.max(2, Math.round(n * l.value * 2)) * rank, accepted: false, progress: 0 };
  }
  if (r < 0.75) {
    const drops = pool.enemies.flatMap((id) => BEAST_LOOT[id] ?? []);
    const l = drops[Math.floor(rand() * drops.length)];
    const n = randInt(1, 2, rand);
    return { uid: uid(), kind, target: l.id, n, reward: Math.max(3, Math.round(n * l.value * 2.5)) * rank, accepted: false, progress: 0 };
  }
  const foods = pool.foods.length ? pool.foods : FOOD_TARGETS;
  const item = foods[Math.floor(rand() * foods.length)];
  const n = randInt(3, 6, rand);
  return { uid: uid(), kind, target: item, n, reward: Math.max(2, Math.round(n * ITEMS[item].price * 1.5)) * rank, accepted: false, progress: 0 };
}

/** Nhiệm vụ mới không trùng (cùng loại + mục tiêu) với các nhiệm vụ đang có trên bảng */
export function freshQuest(rank: number, others: Quest[], areaKey?: string): Quest {
  let q = newQuest(rank, Math.random, areaKey);
  for (let i = 0; i < 12 && others.some((o) => o.kind === q.kind && o.target === q.target); i++) q = newQuest(rank, Math.random, areaKey);
  return q;
}

/** Thay các nhiệm vụ thỏa `replace` bằng nhiệm vụ mới, giữ đa dạng */
function refill(board: Quest[], rank: number, replace: (q: Quest) => boolean, areaKey?: string): Quest[] {
  const out: Quest[] = board.filter((q) => !replace(q));
  const slots = board.map((q) => (replace(q) ? null : q));
  return slots.map((q) => {
    if (q) return q;
    const nq = freshQuest(rank, out, areaKey);
    out.push(nq);
    return nq;
  });
}

export function newQuestState(rank: number, areaKey?: string, now = Date.now()): QuestState {
  const board: Quest[] = [];
  for (let i = 0; i < BOARD_SIZE; i++) board.push(freshQuest(rank, board, areaKey));
  return { board, refreshAt: now + REFRESH_MS, done: 0 };
}

export const questTargetName = (q: Quest) =>
  q.kind === "san-thu" ? ENEMIES.find((e) => e.id === q.target)?.name ?? q.target
    : LOOT_BY_ID[q.target]?.name ?? ITEMS[q.target]?.name ?? q.target;

export function questTitle(q: Quest) {
  if (q.kind === "tham-hiem") return `Tuần tra: thám hiểm ${q.n} lượt`;
  if (q.kind === "san-thu") return `Săn ${q.n} ${questTargetName(q)}`;
  return `Giao ${q.n} ${questTargetName(q)}`;
}

/** Số đã có / đã làm cho nhiệm vụ */
export const questHave = (p: Progress, q: Quest) =>
  q.kind === "giao" ? (p.materials[q.target] ?? 0) + (p.items[q.target] ?? 0) : q.progress;

export const questReady = (p: Progress, q: Quest) => q.accepted && questHave(p, q) >= q.n;

const cloneQ = (p: Progress): Progress => ({
  ...p, log: [...p.log], materials: { ...p.materials }, items: { ...p.items },
  quests: { ...p.quests, board: p.quests.board.map((q) => ({ ...q })) },
});
const log = (p: Progress, msg: string) => { p.log.unshift(msg); if (p.log.length > LOG_MAX) p.log.length = LOG_MAX; };

export function acceptQuest(p: Progress, id: string, c?: Pick<Character, "regionId" | "factionId">): Progress {
  if (c && !atVillage(c, p)) return p;
  const active = p.quests.board.filter((q) => q.accepted).length;
  const q = p.quests.board.find((x) => x.uid === id);
  if (!q || q.accepted || active >= MAX_ACCEPTED) return p;
  const next = cloneQ(p);
  const nq = next.quests.board.find((x) => x.uid === id)!;
  nq.accepted = true;
  nq.progress = 0;
  log(next, `Nhận nhiệm vụ: ${questTitle(nq)}.`);
  return next;
}

export function abandonQuest(p: Progress, id: string): Progress {
  const next = cloneQ(p);
  const q = next.quests.board.find((x) => x.uid === id);
  if (!q?.accepted) return p;
  q.accepted = false;
  q.progress = 0;
  return next;
}

/** Cống hiến thưởng thêm của một nhiệm vụ gia tộc */
export const questContrib = (q: Quest) => Math.round(q.reward * QUEST_CONTRIB_RATIO);

export function turnInQuest(p: Progress, id: string, c?: Pick<Character, "regionId" | "factionId">): Progress {
  if (c && !atVillage(c, p)) return p;
  const q = p.quests.board.find((x) => x.uid === id);
  if (!q || !questReady(p, q)) return p;
  const next = cloneQ(p);
  if (q.kind === "giao") {
    // trừ vật liệu trước, thiếu thì trừ đồ ăn
    let left = q.n;
    const fromMat = Math.min(left, next.materials[q.target] ?? 0);
    if (fromMat) { next.materials[q.target] -= fromMat; left -= fromMat; }
    if (left) next.items[q.target] -= left;
  }
  next.nguyenThach += q.reward;
  const contrib = questContrib(q);
  addContrib(next, contrib);
  next.quests.done += 1;
  mainQuestEvent(next, { type: "family" });
  next.quests.board = refill(next.quests.board, next.rank, (x) => x.uid === id, next.areaKey);
  log(next, `Hoàn thành "${questTitle(q)}": +${q.reward} nguyên thạch, +${contrib} cống hiến.`);
  return next;
}

/** Làm mới các nhiệm vụ chưa nhận (tay: tốn nguyên thạch) */
export function rerollBoard(p: Progress, paid = true, now = Date.now(), c?: Pick<Character, "regionId" | "factionId">): Progress {
  if (c && !atVillage(c, p)) return p;
  if (paid && p.nguyenThach < REROLL_COST) return p;
  const next = cloneQ(p);
  if (paid) next.nguyenThach -= REROLL_COST;
  next.quests.board = refill(next.quests.board, next.rank, (q) => !q.accepted, next.areaKey);
  next.quests.refreshAt = now + REFRESH_MS;
  return next;
}

// ── Móc tiến độ (đột biến p, gọi trong vòng mô phỏng) ──
export function questOnExplore(p: Progress) {
  for (const q of p.quests.board) if (q.accepted && q.kind === "tham-hiem" && q.progress < q.n) q.progress += 1;
}
export function questOnKill(p: Progress, enemyId: string) {
  for (const q of p.quests.board) if (q.accepted && q.kind === "san-thu" && q.target === enemyId && q.progress < q.n) q.progress += 1;
}
/** Tự làm mới bảng theo thời gian thực */
export function questTick(p: Progress, now = Date.now()) {
  if (now < p.quests.refreshAt) return;
  p.quests.board = refill(p.quests.board, p.rank, (q) => !q.accepted, p.areaKey);
  p.quests.refreshAt = now + REFRESH_MS;
}
