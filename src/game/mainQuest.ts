/**
 * Nhiệm vụ chính tuyến: kiểm tra mục tiêu, nhận thưởng, bỏ qua bước cho save cũ.
 * Dữ liệu các bước ở data/mainQuest.ts; đếm sự kiện ở game/mainQuestEvents.ts.
 */
import { grantVitalMove } from "./killerMoves";
import { MOVE_BY_ID, VITAL_MOVE } from "../data/killerMoves";
import { MAIN_STEPS, levelOf, type MainObjective, type MainStep } from "../data/mainQuest";
import { MAIN_SCENES, type MainScene } from "../data/mainScenes";
import { zonesOf } from "../data/exploreZones";
import { ITEMS, RECIPES, VITAL_UPGRADE } from "../data/guGame";
import { lootName } from "../data/exploreLoot";
import { defOf, hasVital, recipeReady } from "./guSystem";
import { killListUsable } from "./mainQuestEvents";
import { addContrib } from "./contrib";
import type { Character, MainQuestState, Progress } from "./types";
import { atVillage } from "./home";

export const playerLevel = (p: Progress) => levelOf(p.rank, p.stage);
export const currentStep = (p: Progress): MainStep | undefined => MAIN_STEPS[p.mainQuest?.step ?? 0];

/** Bỏ qua các bước mà cảnh giới hiện tại đã vượt (save cũ / nhân vật mạnh sẵn) */
export function skipPassed(p: Progress, mq: MainQuestState): MainQuestState {
  let step = mq.step;
  while (MAIN_STEPS[step]?.skipAt !== undefined && playerLevel(p) >= MAIN_STEPS[step].skipAt!) step++;
  return step === mq.step ? mq : { step, counts: [] };
}
export const newMainQuest = (p: Progress): MainQuestState => skipPassed(p, { step: 0, counts: [] });

const vital = (p: Progress) => (p.gu ?? []).find((g) => g.vital);

/** Tiến độ một mục tiêu: có / cần */
export function objectiveProgress(p: Progress, o: MainObjective, i: number): { have: number; need: number } {
  const count = p.mainQuest?.counts[i] ?? 0;
  switch (o.type) {
    case "hasVital": return { have: hasVital(p) ? 1 : 0, need: 1 };
    case "vitalRefined": return { have: vital(p)?.refined ? 1 : 0, need: 1 };
    case "level": return { have: playerLevel(p) >= levelOf(o.rank, o.stage) ? 1 : 0, need: 1 };
    case "refinedGu": return { have: Math.min(o.n, (p.gu ?? []).filter((g) => g.refined).length), need: o.n };
    case "vitalRank": { const v = vital(p); return { have: v && defOf(v).rank >= o.n ? 1 : 0, need: 1 }; }
    case "vitalRecipeReady": {
      const v = vital(p); if (!v) return { have: 0, need: 1 };
      if (defOf(v).rank >= 2) return { have: 1, need: 1 };          // đã thăng luyện rồi
      const r = RECIPES.find((x) => x.id === VITAL_UPGRADE[v.defId]);
      const st = r && recipeReady(p, r);
      return { have: st && st.known && st.parts && st.items ? 1 : 0, need: 1 };
    }
    case "items": {
      const tot = Object.values(o.items).reduce((a, b) => a + b, 0);
      const have = Object.entries(o.items).reduce((a, [k, n]) => a + Math.min(n, p.items[k] ?? 0), 0);
      return { have, need: tot };
    }
    default: return { have: Math.min(count, o.n), need: o.n };
  }
}

export const objectiveLabel = (p: Progress, o: MainObjective) =>
  o.type === "kill" && o.enemies && o.altLabel && !killListUsable(p, o.enemies) ? o.altLabel : o.label;

export function stepReady(p: Progress) {
  const s = currentStep(p);
  return !!s && s.objectives.every((o, i) => { const x = objectiveProgress(p, o, i); return x.have >= x.need; });
}

export function rewardText(p: Progress, s: MainStep) {
  const r = s.reward; const out: string[] = [];
  if (r.stones) out.push(`${r.stones} ◆`);
  if (r.vitalFood) { const v = vital(p); if (v) out.push(`${ITEMS[defOf(v).food.item]?.name} ×${r.vitalFood}`); }
  for (const [k, n] of Object.entries(r.items ?? {})) out.push(`${ITEMS[k]?.name ?? k} ×${n}`);
  for (const [k, n] of Object.entries(r.mats ?? {})) out.push(`${lootName(k)} ×${n}`);
  if (r.vitalMove) { const v = vital(p); const id = v && VITAL_MOVE[v.defId]; if (id) out.push(`sát chiêu ${MOVE_BY_ID[id].name}`); }
  if (r.contrib) out.push(`${r.contrib} cống hiến`);
  if (r.tokens) out.push(`lệnh bài đặc cách ×${r.tokens}`);
  return out;
}

/** Nhận thưởng bước hiện tại và sang bước sau (bất biến) */
export function claimMainStep(p: Progress, c?: Pick<Character, "regionId" | "factionId">): Progress {
  if (c && !atVillage(c, p)) return p;
  const s = currentStep(p);
  if (!s || !stepReady(p)) return p;
  const next: Progress = { ...p, items: { ...p.items }, materials: { ...p.materials }, log: [...p.log] };
  const r = s.reward;
  next.nguyenThach += r.stones ?? 0;
  if (r.vitalFood) { const v = vital(p); if (v) { const f = defOf(v).food.item; next.items[f] = (next.items[f] ?? 0) + r.vitalFood; } }
  for (const [k, n] of Object.entries(r.items ?? {})) next.items[k] = (next.items[k] ?? 0) + n;
  for (const [k, n] of Object.entries(r.mats ?? {})) next.materials[k] = (next.materials[k] ?? 0) + n;
  addContrib(next, r.contrib ?? 0);
  if (r.tokens) next.clan = { ...next.clan, tokens: next.clan.tokens + r.tokens };
  next.mainQuest = { step: (p.mainQuest?.step ?? 0) + 1, counts: [] };
  const done = r.vitalMove ? grantVitalMove(next, false) : next;
  done.log = [...done.log];
  done.log.unshift(`Chính tuyến — hoàn thành "${s.title}": nhận ${rewardText(p, s).join(", ")}.`);
  done.log = done.log.slice(0, 40);
  return done;
}

export const mainQuestDone = (p: Progress) => (p.mainQuest?.step ?? 0) >= MAIN_STEPS.length;

/** Cảnh của bước hiện tại (nếu bước đó có cảnh) */
export function currentScene(p: Progress): MainScene | undefined {
  const s = currentStep(p);
  return s && MAIN_SCENES[s.id];
}

/** Vùng đặt dấu chính tuyến trên bản đồ khu đang ở: chỗ diễn cảnh, khu khác thì vùng đầu của khu */
export function questZone(p: Progress): string {
  const at = currentScene(p)?.at;
  const zones = zonesOf(p.areaKey);
  return at && zones.some((z) => z.id === at) ? at : zones[0].id;
}

/** Đánh dấu đã xem cảnh của bước hiện tại (bất biến) */
export function markSceneSeen(p: Progress): Progress {
  return p.mainQuest.seen ? p : { ...p, mainQuest: { ...p.mainQuest, seen: true } };
}
