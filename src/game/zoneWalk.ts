/**
 * Đi trên bản đồ khu vực: chạm vùng nào cũng được, nhân vật tự đi qua các vùng ở giữa theo đường ngắn nhất.
 * Hai bước để giao diện chạy hoạt ảnh trước:
 *  - `planWalk` (thuần): chọn đường đi và đoạn gặp biến cố (nếu có, dừng ở vùng cuối đoạn đó);
 *  - `commitWalk` (bất biến): khi hoạt ảnh tới nơi thì trừ thể lực, đổi vùng, ghi vùng đã tới, chạy biến cố.
 */
import { EXPLORE_EVENTS } from "../data/exploreEvents";
import { ZONE_BY_ID, zonesOf, type ExploreZone } from "../data/exploreZones";
import { MAP_ASPECT, ROAD_EVENT_CHANCE, WALK_MIN_SEC, WALK_SEC_PER, WALK_STAMINA_PER, zoneLinks } from "../data/zoneLinks";
import { currentZone, exploreTurn, log, zoneEventWeight } from "./explore";
import { clone, resourceWeights } from "./progression";
import { weightedPick } from "./rng";
import type { Character, Progress } from "./types";

/** Độ dài đường giữa hai vùng (đơn vị: chiều cao tranh khu vực) */
export const zoneDist = (a: ExploreZone, b: ExploreZone) => Math.hypot((a.pos[0] - b.pos[0]) * MAP_ASPECT, a.pos[1] - b.pos[1]);
/** Thể lực tốn cho một đoạn đường */
export const legStamina = (a: ExploreZone, b: ExploreZone) => Math.max(1, Math.round(zoneDist(a, b) * WALK_STAMINA_PER));
/** Số giây hoạt ảnh cho một đoạn đường */
export const legSeconds = (a: ExploreZone, b: ExploreZone) => Math.max(WALK_MIN_SEC, zoneDist(a, b) * WALK_SEC_PER);

/** Đường ngắn nhất (Dijkstra) từ `from` tới `to`, chỉ qua vùng đủ cảnh giới; null nếu không có đường */
export function zonePath(areaKey: string, from: string, to: string, rank: number): string[] | null {
  const byId = new Map(zonesOf(areaKey).map((z) => [z.id, z]));
  if (!byId.has(from) || !byId.has(to)) return null;
  const adj = new Map<string, string[]>();
  for (const [a, b] of zoneLinks(areaKey)) {
    if (!byId.has(a) || !byId.has(b)) continue;
    adj.set(a, [...(adj.get(a) ?? []), b]);
    adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  for (;;) {
    let cur: string | undefined;
    for (const [id, d] of dist) if (!done.has(id) && (cur === undefined || d < dist.get(cur)!)) cur = id;
    if (cur === undefined) return null;
    if (cur === to) break;
    done.add(cur);
    for (const n of adj.get(cur) ?? []) {
      if (done.has(n) || byId.get(n)!.minRank > rank) continue;
      const d = dist.get(cur)! + zoneDist(byId.get(cur)!, byId.get(n)!);
      if (d < (dist.get(n) ?? Infinity)) { dist.set(n, d); prev.set(n, cur); }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0])!);
  return path;
}

/** Tổng thể lực đi hết một đường */
export function pathStamina(path: string[]) {
  let s = 0;
  for (let i = 1; i < path.length; i++) s += legStamina(ZONE_BY_ID[path[i - 1]], ZONE_BY_ID[path[i]]);
  return s;
}

/** Lý do không đi được tới vùng `to` (null = đi được) */
export function walkBlock(p: Progress, to: string): string | null {
  const from = currentZone(p).id;
  if (to === from) return "Đang ở đây.";
  if (p.pendingEvent) return "Giải quyết sự kiện đang chờ trước đã.";
  if (p.injured) return "Đang trọng thương.";
  const z = ZONE_BY_ID[to];
  if (!z || !zonesOf(p.areaKey).includes(z)) return "Không có đường tới nơi này.";
  if (z.minRank > p.rank) return `Cần đạt ${z.minRank} chuyển.`;
  const path = zonePath(p.areaKey, from, to, p.rank);
  if (!path) return "Không có đường tới nơi này.";
  const cost = pathStamina(path);
  return p.stamina < cost ? `Cần ${cost} thể lực.` : null;
}

export interface WalkPlan {
  path: string[];   // từ vùng hiện tại tới đích
  stop: number;     // chỉ số vùng sẽ dừng (đích, hoặc chỗ gặp biến cố)
  event: boolean;   // gặp biến cố trên đoạn đường tới path[stop]
}

/** Lên kế hoạch đi (thuần): mỗi đoạn tung xác suất gặp biến cố theo độ hiểm vùng đến */
export function planWalk(p: Progress, to: string, rand: () => number = Math.random): WalkPlan | null {
  if (walkBlock(p, to)) return null;
  const path = zonePath(p.areaKey, currentZone(p).id, to, p.rank)!;
  for (let i = 1; i < path.length; i++) {
    if (rand() < ROAD_EVENT_CHANCE[ZONE_BY_ID[path[i]].danger - 1]) return { path, stop: i, event: true };
  }
  return { path, stop: path.length - 1, event: false };
}

/** Tới nơi (bất biến): trạng thái đã đổi trong lúc đi (sự kiện mới, thiếu thể lực…) thì huỷ chuyến */
export function commitWalk(c: Character, p: Progress, plan: WalkPlan, rand: () => number = Math.random): Progress {
  if (currentZone(p).id !== plan.path[0] || walkBlock(p, plan.path[plan.path.length - 1])) return p;
  const walked = plan.path.slice(0, plan.stop + 1);
  const next = clone(p);
  next.exploreZone = walked[walked.length - 1];
  next.exploreTimer = 0;
  next.stamina -= pathStamina(walked);
  next.visitedZones = [...new Set([...p.visitedZones, ...walked])];
  const zone = currentZone(next);
  if (!plan.event) { log(next, `Đi tới ${zone.name}.`); return next; }
  // biến cố dọc đường: một lượt thám hiểm ở vùng vừa tới, không tính thêm thể lực của lượt (trả trước khi lượt trừ)
  const ev = weightedPick(EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= next.rank && e.id !== "yen-binh"), (e) => zoneEventWeight(zone, e), rand);
  next.stamina += zone.stamina;
  exploreTurn(c, next, null, resourceWeights(c), true, ev.id);
  return next;
}
