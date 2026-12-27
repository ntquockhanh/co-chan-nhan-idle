/**
 * Đếm tiến độ sự kiện cho nhiệm vụ chính tuyến (đột biến p). Tách riêng, không import guSystem / battle
 * để các nơi phát sự kiện (cho Cổ ăn, thám hiểm, săn thú, trả nhiệm vụ gia tộc) gọi được mà không vòng phụ thuộc.
 */
import { MAIN_STEPS, type MainObjective } from "../data/mainQuest";
import { zonesOf } from "../data/exploreZones";
import { dailyEvent } from "./daily";
import type { Progress } from "./types";

export type MainEvent =
  | { type: "explore"; danger: number }
  | { type: "kill"; enemyId: string; rank: number }
  | { type: "feed" }
  | { type: "family" };

/** Khu vực có loài nào trong danh sách không — không có thì mục tiêu tính theo `minRank` */
export function killListUsable(p: Progress, enemies: string[]) {
  return zonesOf(p.areaKey).some((z) => enemies.some((e) => z.beasts[e]));
}

function matches(p: Progress, o: MainObjective, ev: MainEvent) {
  if (o.type !== ev.type) return false;
  if (o.type === "explore" && ev.type === "explore") return ev.danger >= (o.minDanger ?? 1);
  if (o.type === "kill" && ev.type === "kill") {
    if (o.enemies && killListUsable(p, o.enemies)) return o.enemies.includes(ev.enemyId);
    return ev.rank >= (o.minRank ?? 1);
  }
  return true;
}

export function mainQuestEvent(p: Progress, ev: MainEvent) {
  dailyEvent(p, { type: ev.type }); // cùng sự kiện đếm cho nhiệm vụ hằng ngày
  const mq = p.mainQuest;
  if (!mq) return;
  const step = MAIN_STEPS[mq.step];
  if (!step) return;
  let counts: number[] | null = null;
  step.objectives.forEach((o, i) => {
    if (!("n" in o) || !matches(p, o, ev)) return;
    if ((mq.counts[i] ?? 0) < o.n) { counts ??= [...mq.counts]; counts[i] = (counts[i] ?? 0) + 1; }
  });
  if (counts) p.mainQuest = { ...mq, counts };
}
