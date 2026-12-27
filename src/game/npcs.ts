/**
 * Việc nhờ của NPC ngoài bản đồ (data/npcs.ts): việc mỗi ngày, nhận / trả, đếm tiến độ. Hàm thuần, nhận `now`.
 * Chỗ đứng và tầm nói chuyện nằm ở npcPlace.ts (cần bản đồ). Đếm săn thú: explore.ts gọi npcOnKill cạnh questOnKill.
 */
import { LIEN_MINH, NPC_BY_ID, NPC_FOOD_MULT, NPC_GIVE_MULT, NPC_KILL_MULT, NPC_ROAM_MS, THANH_MAO_CLANS, type NpcDef, type NpcJob } from "../data/npcs";
import { LOOT_BY_ID } from "../data/exploreLoot";
import { ITEMS } from "../data/guGame";
import { ENEMIES } from "../combat/battle";
import { addContrib } from "./contrib";
import { questContrib, questHave, questTitle } from "./questBoard";
import { seeded } from "./trade";
import type { Character, NpcState, Progress, Quest } from "./types";

type Who = Pick<Character, "factionId">;

export const npcDay = (now: number) => new Date(now).toDateString();
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

export const newNpcState = (now = Date.now()): NpcState => ({ day: npcDay(now), jobs: {}, done: [] });

/** Trạng thái hôm nay (qua ngày thì việc cũ bỏ, làm lại từ đầu) */
export function npcToday(p: Pick<Progress, "npc">, now: number): NpcState {
  const day = npcDay(now);
  return p.npc && p.npc.day === day ? p.npc : { day, jobs: {}, done: [] };
}

/** Tuần tra đứng ở Dốc Liên Minh hôm nay (ai cũng thấy như nhau) */
export const lienMinhDuty = (now: number) => LIEN_MINH.rotate[Math.floor(seeded(`lien-minh:${npcDay(now)}`)() * LIEN_MINH.rotate.length)];

/** Chỗ NPC đứng lúc này (null = vắng mặt) */
export function npcZone(n: NpcDef, now: number): string | null {
  if (LIEN_MINH.rotate.includes(n.id) && lienMinhDuty(now) === n.id) return LIEN_MINH.at;
  const w = Math.floor(now / NPC_ROAM_MS);
  if (n.roam) return n.roam[Math.floor(seeded(`npc-roam:${n.id}:${w}`)() * n.roam.length)];
  if (n.chance !== undefined && seeded(`npc-ghe:${n.id}:${w}`)() >= n.chance) return null;
  return n.at ?? null;
}

/** Việc NPC nhờ hôm nay (tuần tra đứng Dốc Liên Minh thì treo thưởng chung) */
export function npcJob(n: NpcDef, now: number): NpcJob {
  if (npcZone(n, now) === LIEN_MINH.at && LIEN_MINH.rotate.includes(n.id)) return LIEN_MINH.job;
  return n.jobs[Math.floor(seeded(`npc-viec:${n.id}:${npcDay(now)}`)() * n.jobs.length)];
}

/** Gia tộc được nhận việc (Dốc Liên Minh: cả ba nhà Thanh Mao sơn) */
export function npcFactions(n: NpcDef, now: number): string[] | undefined {
  return npcZone(n, now) === LIEN_MINH.at && LIEN_MINH.rotate.includes(n.id) ? THANH_MAO_CLANS : n.factions;
}

/** Người này nhận việc được không (NPC gia tộc: đúng gia tộc và còn ở gia tộc) */
export function npcServes(c: Who, p: Pick<Progress, "align">, n: NpcDef, now: number): boolean {
  const f = npcFactions(n, now);
  return !f || (f.includes(c.factionId) && (p.align ?? "chinh") === "chinh");
}

/** Câu NPC nói với người này */
export function npcLine(c: Who, p: Pick<Progress, "align">, n: NpcDef, now: number): string {
  if (npcZone(n, now) === LIEN_MINH.at && LIEN_MINH.rotate.includes(n.id)) return npcServes(c, p, n, now) ? LIEN_MINH.greet : n.other ?? n.greet;
  return npcServes(c, p, n, now) ? n.greet : n.other ?? n.greet;
}

/** Thưởng nguyên thạch của việc: như bảng nhiệm vụ gia tộc */
export function jobReward(job: NpcJob, rank: number): number {
  if (job.kind === "san-thu") {
    const e = ENEMIES.find((x) => x.id === job.target);
    return Math.round(job.n * ((e?.reward[0] ?? 2) + (e?.reward[1] ?? 2)) / 2 * NPC_KILL_MULT);
  }
  const l = LOOT_BY_ID[job.target];
  if (l) return Math.max(2, Math.round(job.n * l.value * NPC_GIVE_MULT)) * rank;
  return Math.max(2, Math.round(job.n * (ITEMS[job.target]?.price ?? 1) * NPC_FOOD_MULT)) * rank;
}

/** Việc hôm nay dưới dạng nhiệm vụ (chưa nhận) */
export const jobQuest = (n: NpcDef, p: Pick<Progress, "rank">, now: number): Quest => {
  const job = npcJob(n, now);
  return { uid: `npc:${n.id}:${npcDay(now)}`, kind: job.kind, target: job.target, n: job.n, reward: jobReward(job, p.rank), accepted: false, progress: 0 };
};

export type NpcStatus = "chao" | "moi" | "dang" | "xong-du" | "da-tra";
/** Tình trạng việc của NPC với người này hôm nay */
export function npcStatus(c: Who, p: Progress, id: string, now: number): NpcStatus {
  const n = NPC_BY_ID[id], s = npcToday(p, now);
  if (s.done.includes(id)) return "da-tra";
  const q = s.jobs[id];
  if (q) return questHave(p, q) >= q.n ? "xong-du" : "dang";
  return npcServes(c, p, n, now) ? "moi" : "chao";
}

/** Nhận việc. `near`: đang đứng cạnh NPC (npcPlace.npcNear) */
export function acceptNpcJob(c: Who, p: Progress, id: string, now: number, near: boolean): Progress {
  const n = NPC_BY_ID[id];
  if (!n || !near || npcZone(n, now) === null || npcStatus(c, p, id, now) !== "moi") return p;
  const s = npcToday(p, now), q = { ...jobQuest(n, p, now), accepted: true };
  const next: Progress = { ...p, npc: { ...s, jobs: { ...s.jobs, [id]: q } } };
  log(next, `${n.name} nhờ: ${questTitle(q)}.`);
  return next;
}

/** Trả việc: giao đồ (trừ túi) / săn đủ, nhận nguyên thạch; NPC gia tộc thêm cống hiến */
export function turnInNpcJob(c: Who, p: Progress, id: string, now: number, near: boolean): Progress {
  const n = NPC_BY_ID[id];
  if (!n || !near || npcZone(n, now) === null || npcStatus(c, p, id, now) !== "xong-du") return p;
  const s = npcToday(p, now), q = s.jobs[id];
  const next: Progress = { ...p, materials: { ...p.materials }, items: { ...p.items } };
  if (q.kind === "giao") {
    const fromMat = Math.min(q.n, next.materials[q.target] ?? 0);
    if (fromMat) next.materials[q.target] -= fromMat;
    if (q.n - fromMat) next.items[q.target] -= q.n - fromMat;
  }
  next.nguyenThach += q.reward;
  const jobs = { ...s.jobs };
  delete jobs[id];
  next.npc = { ...s, jobs, done: [...s.done, id] };
  const contrib = npcFactions(n, now) ? questContrib(q) : 0;
  if (contrib) addContrib(next, contrib);
  log(next, `Xong việc ${n.name} nhờ: +${q.reward} nguyên thạch${contrib ? `, +${contrib} cống hiến` : ""}.`);
  return next;
}

/** Đếm săn thú cho việc NPC đang nhận (đột biến p, gọi trong vòng mô phỏng như questOnKill) */
export function npcOnKill(p: Progress, enemyId: string, now = Date.now()) {
  const s = npcToday(p, now);
  if (!Object.values(s.jobs).some((q) => q.kind === "san-thu" && q.target === enemyId && q.progress < q.n)) return;
  p.npc = { ...s, jobs: Object.fromEntries(Object.entries(s.jobs).map(([k, q]) => [k, q.kind === "san-thu" && q.target === enemyId && q.progress < q.n ? { ...q, progress: q.progress + 1 } : q])) };
}
