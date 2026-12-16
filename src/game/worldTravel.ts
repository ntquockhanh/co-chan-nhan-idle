// Đi đường trên bản đồ lớn (hàm thuần): các địa danh nối nhau bằng đường mòn; bấm địa danh → xem trước tuyến → đi bộ (thể lực)
// hoặc bay bằng Cổ cánh (chân nguyên). Đi đường tốn thời gian thật (2026-12-16, xem journey.ts). Khoá theo chuyển và vực bích.
// Người chơi chốt hướng 2026-12-15 (đường mòn + xem trước tuyến; Cổ di chuyển thay "cước lực"; bỏ kiểu bấm đâu đi đó).
import { EXPLORE_ZONES, SITE_AREA, SITE_AT, SITE_REGION, ZONE_BY_ID, areaKeyOf, defaultZoneId, zonesOf } from "../data/exploreZones";
import { REGIONS, type RegionId } from "../data/regions";
import { REGION_GATE_RANK, areaRegion, inRect } from "../data/worldMap";
export { REGION_GATE_RANK };
import { MAP_ASPECT, ROAD_EVENT_CHANCE, TRAVEL_SEC_PER_STAMINA, WALK_STAMINA_PER, zoneLinks } from "../data/zoneLinks";
import { GU_GAME } from "../data/guGame";
import { currentZone } from "./explore";
import { VILLAGE_NODE } from "./journey";
import { capacityOf, setActivity } from "./progression";
import { areaBox, villageLocalPos } from "./worldFog";
import { exitBlock, legStamina as walkLeg, walkBlock, type WalkPlan } from "./zoneWalk";
import type { Character, Journey, Progress } from "./types";

/** Số chuyển tối thiểu để qua vực bích (xem data/worldMap.ts) */

/** Game (tự đặt): mỗi địa danh nối với ROAD_K địa danh gần nhất cùng vực (thêm cây khung để vực nào cũng đi khắp được) */
export const ROAD_K = 3;
/** Game (tự đặt): hai vực có cặp địa danh gần nhau dưới mức này (pixel tranh Ngũ Vực) thì có một cửa ải nối qua vực bích */
export const GATE_MAX_PX = 200;
/** Game (tự đặt): đi bộ tốn 1 thể lực mỗi ROAD_PX_PER_STAMINA pixel đường; đường hiểm tốn hơn theo độ hiểm [1, 2, 3] */
export const ROAD_PX_PER_STAMINA = 8;
export const ROAD_DANGER_COST = [1, 1.25, 1.5] as const;

/**
 * Cổ di chuyển trong nguyên tác (Saga of Gu, loại "Movement"), đều từ tam chuyển:
 * Cổ cánh thì bay thẳng, tốn chân nguyên — một không khiếu đầy bay được FLY_RANGE_PX theo chuyển của Cổ (số tự đặt);
 * Cổ chạy (bộ pháp) thì đi bộ đỡ tốn thể lực, còn RUN_STAMINA_MULT (số tự đặt).
 */
export const FLY_GU = ["thunderwings-gu", "eagle-wings-gu", "arm-bone-wings-gu", "bone-wings-gu", "swallow-wings-gu", "eagle-rise-gu"] as const;
export const RUN_GU = ["blood-steps-gu", "rainbow-light-gu", "wolf-sprint-gu", "chasing-wind-gu"] as const;
export const FLY_RANGE_PX: Record<number, number> = { 3: 600, 4: 1000, 5: 1500 };
export const RUN_STAMINA_MULT = 0.5;
/** Game (người chơi chốt 2026-12-16): bay nhanh gấp mấy lần đi bộ, theo chuyển của Cổ cánh */
export const FLY_SPEED: Record<number, number> = { 3: 3, 4: 5, 5: 8 };

type Who = Pick<Character, "regionId" | "factionId">;
/** Một chặng trên mạng đường: địa danh, hoặc vùng của khu nhà */
export interface Node { id: string; area: string; at: [number, number]; region: RegionId }
interface Graph { nodes: Map<string, Node>; adj: Map<string, string[]>; edges: [string, string][] }

const dist = (a: Node, b: Node) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);
const danger = (id: string) => ZONE_BY_ID[id]?.danger ?? 1;

const graphCache = new Map<string, Graph>();
/** Mạng đường của một người chơi (khu nhà mỗi thế lực một chỗ). Tính một lần rồi giữ */
export function roadGraph(c: Who): Graph {
  const key = `${c.regionId}/${c.factionId}`;
  const hit = graphCache.get(key);
  if (hit) return hit;
  const home = areaKeyOf(c);
  const allAreas = [...new Set([home, ...Object.keys(EXPLORE_ZONES)])].filter((k) => k !== SITE_AREA);
  const nodes = new Map<string, Node>();
  for (const [id, at] of Object.entries(SITE_AT)) nodes.set(id, { id, area: SITE_AREA, at, region: SITE_REGION[id] });
  for (const area of allAreas) {
    const box = areaBox(c, area), reg = areaRegion(area, c.regionId) as RegionId;
    for (const z of zonesOf(area)) nodes.set(z.id, { id: z.id, area, at: inRect(box, z.pos), region: reg });
  }
  const set = new Set<string>();
  const add = (a: string, b: string) => { if (a !== b) set.add(a < b ? `${a}|${b}` : `${b}|${a}`); };
  const sites = [...nodes.values()].filter((n) => n.area === SITE_AREA);
  // trong vực: k láng giềng gần nhất + cây khung nhỏ nhất (Prim)
  for (const r of new Set(sites.map((n) => n.region))) {
    const rs = sites.filter((n) => n.region === r);
    for (const n of rs) rs.filter((m) => m !== n).sort((a, b) => dist(n, a) - dist(n, b)).slice(0, ROAD_K).forEach((m) => add(n.id, m.id));
    const inTree = new Set([rs[0].id]);
    while (inTree.size < rs.length) {
      let best: [number, string, string] = [Infinity, "", ""];
      for (const a of rs) if (inTree.has(a.id)) for (const b of rs) if (!inTree.has(b.id) && dist(a, b) < best[0]) best = [dist(a, b), a.id, b.id];
      add(best[1], best[2]); inTree.add(best[2]);
    }
  }
  // cửa ải qua vực bích: cặp địa danh gần nhất giữa hai vực kề nhau
  const regions = [...new Set(sites.map((n) => n.region))];
  for (let i = 0; i < regions.length; i++) for (let j = i + 1; j < regions.length; j++) {
    let best: [number, string, string] = [Infinity, "", ""];
    for (const a of sites) if (a.region === regions[i]) for (const b of sites) if (b.region === regions[j] && dist(a, b) < best[0]) best = [dist(a, b), a.id, b.id];
    if (best[0] <= GATE_MAX_PX) add(best[1], best[2]);
  }
  // mọi khu vực (khu nhà lẫn khu thương đội / vực khác): giữ đường nội khu và nối cổng khu ra địa danh gần nhất cùng vực
  for (const area of allAreas) {
    const zs = zonesOf(area);
    if (!zs.length) continue;
    for (const [a, b] of zoneLinks(area)) add(a, b);
    const gate = nodes.get(zs[0].id);
    if (!gate) continue;
    const near = sites.filter((n) => n.region === gate.region).sort((a, b) => dist(gate, a) - dist(gate, b));
    near.slice(0, ROAD_K).forEach((m) => add(gate.id, m.id));
    // thêm đường ra các địa danh gần nhất không đòi chuyển cao hơn cổng khu, để đủ chuyển vào khu là có đường tới
    const gateRank = ZONE_BY_ID[gate.id]?.minRank ?? 1;
    near.filter((m) => (ZONE_BY_ID[m.id]?.minRank ?? 1) <= gateRank).slice(0, ROAD_K).forEach((m) => add(gate.id, m.id));
  }
  const edges = [...set].map((s) => s.split("|") as [string, string]);
  const adj = new Map<string, string[]>();
  for (const [a, b] of edges) { adj.set(a, [...(adj.get(a) ?? []), b]); adj.set(b, [...(adj.get(b) ?? []), a]); }
  const g = { nodes, adj, edges };
  graphCache.set(key, g);
  return g;
}

/** Chặng đang đứng */
export const hereId = (p: Pick<Progress, "exploreZone">) => p.exploreZone;
/** Chỗ nhân vật đang đứng (toạ độ Ngũ Vực) */
export function herePos(c: Who, p: Progress): [number, number] {
  return p.areaKey === SITE_AREA ? SITE_AT[p.exploreZone] : inRect(areaBox(c, p.areaKey), currentZone(p).pos);
}

/** Khoá theo chuyển và vực bích (không xét đang bận): null = mở */
export function siteLock(c: Pick<Character, "regionId">, rank: number, id: string): string | null {
  const z = ZONE_BY_ID[id], region = SITE_REGION[id];
  if (!z || !region) return "Không có đường tới nơi này.";
  if (region !== c.regionId && rank < REGION_GATE_RANK) return `Vực bích ngăn đường sang ${REGIONS[region].name}: cần đạt ${REGION_GATE_RANK} chuyển.`;
  return rank < z.minRank ? `Cần đạt ${z.minRank} chuyển.` : null;
}
const nodeLock = (c: Who, rank: number, n: Node) =>
  n.area === SITE_AREA ? siteLock(c, rank, n.id) : rank < (ZONE_BY_ID[n.id]?.minRank ?? 1) ? `Cần đạt ${ZONE_BY_ID[n.id].minRank} chuyển.` : null;

/** Cổ di chuyển đã luyện hoá, chuyển cao nhất (0 = không có) */
const bestGu = (p: Progress, ids: readonly string[]) =>
  Math.max(0, ...(p.gu ?? []).filter((g) => g.refined && ids.includes(g.defId)).map((g) => GU_GAME[g.defId]?.rank ?? 0));
export const flyRank = (p: Progress) => bestGu(p, FLY_GU);
const runs = (p: Progress) => bestGu(p, RUN_GU) > 0;

/** Thể lực đi bộ một đoạn đường */
export function legStamina(c: Who, p: Progress, a: string, b: string) {
  const { nodes } = roadGraph(c), na = nodes.get(a)!, nb = nodes.get(b)!;
  const s = (dist(na, nb) / ROAD_PX_PER_STAMINA) * ROAD_DANGER_COST[Math.max(danger(a), danger(b)) - 1];
  return Math.max(1, Math.round(s * (runs(p) ? RUN_STAMINA_MULT : 1)));
}

/**
 * Tuyến đi bộ đỡ tốn thể lực nhất (Dijkstra). Không đi qua chặng còn khoá, không qua vực bích khi chưa đủ chuyển,
 * không đi xuyên đường farm của khu nhà (gặp thì dừng lại vượt, như đi trong khu). null = không có đường.
 */
export function roadPath(c: Who, p: Progress, to: string): string[] | null {
  const { nodes, adj } = roadGraph(c), from = hereId(p);
  if (!nodes.has(from) || !nodes.has(to)) return null;
  const cost = new Map([[from, 0]]), prev = new Map<string, string>(), done = new Set<string>();
  for (;;) {
    let cur: string | undefined;
    for (const [id, d] of cost) if (!done.has(id) && (cur === undefined || d < cost.get(cur)!)) cur = id;
    if (cur === undefined) return null;
    if (cur === to) break;
    done.add(cur);
    if (cur !== from && ZONE_BY_ID[cur]?.kind === "duong") continue; // đường farm: chỉ là điểm dừng
    for (const n of adj.get(cur) ?? []) {
      const nn = nodes.get(n)!;
      if (done.has(n) || nodeLock(c, p.rank, nn)) continue;
      if (nn.region !== nodes.get(cur)!.region && p.rank < REGION_GATE_RANK) continue;
      const d = cost.get(cur)! + legStamina(c, p, cur, n);
      if (d < (cost.get(n) ?? Infinity)) { cost.set(n, d); prev.set(n, cur); }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0])!);
  return path;
}

export interface TravelPlan {
  mode: "bo" | "bay";
  path: string[];   // từ chặng đang đứng tới đích (bay: chỉ hai đầu)
  stop: number;     // chỉ số chặng sẽ dừng: đích, chặng xa nhất còn đủ thể lực, hoặc chỗ gặp biến cố
  cost: number;     // thể lực (đi bộ) / chân nguyên (bay) tới path[stop]
  event: boolean;   // gặp biến cố trên đoạn tới path[stop]
}

/** Lý do không đi được (không xét thể lực / chân nguyên): null = được */
export function travelBlock(c: Character, p: Progress, to: string): string | null {
  const n = roadGraph(c).nodes.get(to);
  if (!n) return "Không có đường tới nơi này.";
  if (p.travel) return "Đang đi đường."; // dừng chân trước đã
  if (to === hereId(p)) return "Đang ở đây rồi.";
  if (p.pendingEvent) return "Giải quyết sự kiện đang chờ trước đã.";
  if (p.activity === "tham-hiem" || p.resumeExplore) return "Đang lên đường thám hiểm — dừng đi trước đã.";
  if (p.activity === "tu-luyen") return "Đang bế quan tu luyện — xuất quan trước đã.";
  if (p.activity === "luyen-hoa") return "Đang luyện hóa Cổ trùng — dừng lại trước đã.";
  if (p.activity === "suy-dien") return "Đang suy diễn sát chiêu — dừng lại trước đã.";
  if (p.injured) return "Đang trọng thương.";
  return nodeLock(c, p.rank, n);
}

/** Chân nguyên bay thẳng tới chặng (null = không có Cổ cánh) */
export function flyCost(c: Character, p: Progress, to: string): number | null {
  const r = flyRank(p), { nodes } = roadGraph(c), from = hereId(p);
  if (!r || !nodes.has(to) || !nodes.has(from)) return null;
  return Math.ceil((dist(nodes.get(from)!, nodes.get(to)!) / FLY_RANGE_PX[Math.min(5, r)]) * capacityOf(c as Character, p));
}

/** Lên kế hoạch (thuần). Đi bộ: tung biến cố từng đoạn theo độ hiểm chặng đến; thiếu thể lực thì dừng ở chặng xa nhất còn tới được */
export function planTravel(c: Character, p: Progress, to: string, mode: TravelPlan["mode"], rand: () => number = Math.random): TravelPlan | { why: string } {
  const why = travelBlock(c, p, to);
  if (why) return { why };
  const here = hereId(p), { nodes } = roadGraph(c);
  if (mode === "bay") {
    const cost = flyCost(c, p, to);
    if (cost === null) return { why: "Chưa có Cổ cánh để bay." };
    if (nodes.get(to)!.region !== nodes.get(here)!.region && p.rank < REGION_GATE_RANK) return { why: `Vực bích chắn: cần đạt ${REGION_GATE_RANK} chuyển.` };
    if (p.chanNguyen < cost) return { why: `Cần ${cost} chân nguyên để bay.` };
    return { mode, path: [here, to], stop: 1, cost, event: false };
  }
  const path = roadPath(c, p, to);
  if (!path) return { why: "Không có đường tới nơi này." };
  const stuck = exitBlock(p, path[1]);
  if (stuck) return { why: stuck };
  let cost = 0, stop = 0;
  for (let i = 1; i < path.length; i++) {
    const s = legStamina(c, p, path[i - 1], path[i]);
    if (cost + s > p.stamina) break;
    cost += s; stop = i;
    if (rand() < ROAD_EVENT_CHANCE[danger(path[i]) - 1]) return { mode, path, stop, cost, event: true };
  }
  if (!stop) return { why: `Cần ${legStamina(c, p, path[0], path[1])} thể lực cho chặng đầu.` };
  return { mode, path, stop, cost, event: false };
}

/** Giây bay một quãng thẳng: thời gian đi bộ cùng quãng (không tính độ hiểm) chia cho FLY_SPEED theo chuyển của Cổ cánh */
function flySec(c: Character, p: Progress, to: string) {
  const { nodes } = roadGraph(c), walkMin = dist(nodes.get(hereId(p))!, nodes.get(to)!) / ROAD_PX_PER_STAMINA;
  return Math.max(TRAVEL_SEC_PER_STAMINA, Math.round((walkMin * TRAVEL_SEC_PER_STAMINA) / FLY_SPEED[Math.min(5, flyRank(p))]));
}

/** Thời gian (giây) của một kế hoạch, để xem trước */
export function planSec(c: Character, p: Progress, plan: TravelPlan) {
  if (plan.mode === "bay") return flySec(c, p, plan.path[1]);
  let s = 0;
  for (let i = 1; i <= plan.stop; i++) s += legStamina(c, p, plan.path[i - 1], plan.path[i]) * TRAVEL_SEC_PER_STAMINA;
  return s;
}

/** Khởi hành (bất biến): trừ thể lực / chân nguyên, chuyển sang "Đi đường"; tới nơi do vòng tick lo (journey.ts) */
function depart(p: Progress, j: Omit<Journey, "t" | "back">): Progress {
  const cost = j.legCost.reduce((a, b) => a + b, 0);
  const next = setActivity(p, "di-duong");
  return {
    ...next, travel: { ...j, t: 0, back: p.activity },
    stamina: j.mode === "bo" ? next.stamina - cost : next.stamina,
    chanNguyen: j.mode === "bay" ? next.chanNguyen - cost : next.chanNguyen,
  };
}

/** Lên đường trên bản đồ lớn theo kế hoạch (bất biến): trạng thái đã đổi giữa lúc xem trước và lúc đi thì huỷ */
export function startTravel(c: Character, p: Progress, plan: TravelPlan): Progress {
  if (hereId(p) !== plan.path[0] || travelBlock(c, p, plan.path[plan.stop])) return p;
  if (plan.mode === "bo" ? p.stamina < plan.cost : p.chanNguyen < plan.cost) return p;
  const { nodes } = roadGraph(c), path = plan.path.slice(0, plan.stop + 1);
  const legCost = plan.mode === "bay" ? [plan.cost] : path.slice(1).map((id, i) => legStamina(c, p, path[i], id));
  const legSec = plan.mode === "bay" ? [flySec(c, p, path[1])] : legCost.map((s) => s * TRAVEL_SEC_PER_STAMINA);
  return depart(p, {
    mode: plan.mode, path, areas: path.map((id) => nodes.get(id)!.area), legSec, legCost,
    partial: plan.stop < plan.path.length - 1 && !plan.event, event: plan.event,
  });
}

/** Đi trong khu đang ở (bất biến), theo kế hoạch của zoneWalk */
export function startWalk(p: Progress, plan: WalkPlan): Progress {
  if (currentZone(p).id !== plan.path[0] || walkBlock(p, plan.path[plan.stop])) return p;
  const path = plan.path.slice(0, plan.stop + 1);
  const legCost = path.slice(1).map((id, i) => walkLeg(ZONE_BY_ID[path[i]], ZONE_BY_ID[id]));
  return depart(p, {
    mode: "bo", path, areas: path.map(() => p.areaKey), legSec: legCost.map((s) => s * TRAVEL_SEC_PER_STAMINA), legCost,
    partial: false, event: plan.event,
  });
}

/** Thể lực đi bộ đoạn Cổng trại ↔ Sơn trại (tính theo khoảng cách trên tranh khu, tối thiểu 1) */
export function villageLegCost(c: Who): number {
  const home = areaKeyOf(c), gate = ZONE_BY_ID[defaultZoneId(home)];
  if (!gate) return 1;
  const [vx, vy] = villageLocalPos(c), [gx, gy] = gate.pos;
  return Math.max(1, Math.round(Math.hypot((gx - vx) * MAP_ASPECT, gy - vy) * WALK_STAMINA_PER));
}

/** Lý do chưa đi bộ vào Sơn trại từ Cổng trại được (null = đi được) */
export function villageEnterBlock(c: Character, p: Progress): string | null {
  if (p.travel) return "Đang đi đường.";
  if (p.pendingEvent) return "Giải quyết sự kiện đang chờ trước đã.";
  if (p.activity === "tham-hiem" || p.resumeExplore) return "Đang lên đường thám hiểm — dừng đi trước đã.";
  if (p.activity === "tu-luyen") return "Đang bế quan tu luyện — xuất quan trước đã.";
  if (p.activity === "luyen-hoa") return "Đang luyện hóa Cổ trùng — dừng lại trước đã.";
  if (p.activity === "suy-dien") return "Đang suy diễn sát chiêu — dừng lại trước đã.";
  if (p.injured) return "Đang trọng thương.";
  const cost = villageLegCost(c);
  if (p.stamina < cost) return `Cần ${cost} thể lực để vào sơn trại.`;
  return null;
}

/** Khởi hành về/vào Sơn trại (tốn thể lực & thời gian thật): đứng ở Cổng trại thì đi thẳng vào trại; ở xa thì đi tới Cổng trại rồi vào trại nếu đủ sức */
export function startVillageTrip(c: Character, p: Progress, plan?: TravelPlan): Progress {
  const home = areaKeyOf(c), gateId = defaultZoneId(home), vCost = villageLegCost(c);
  if (p.areaKey === home && p.exploreZone === gateId) {
    if (villageEnterBlock(c, p)) return p;
    return depart(p, {
      mode: "bo", path: [gateId, VILLAGE_NODE], areas: [home, home],
      legSec: [vCost * TRAVEL_SEC_PER_STAMINA], legCost: [vCost],
      partial: false, event: false,
    });
  }
  if (!plan || hereId(p) !== plan.path[0] || travelBlock(c, p, plan.path[plan.stop])) return p;
  if (plan.mode === "bo" ? p.stamina < plan.cost : p.chanNguyen < plan.cost) return p;
  const { nodes } = roadGraph(c), path = plan.path.slice(0, plan.stop + 1);
  const areas = path.map((id) => nodes.get(id)!.area);
  const legCost = plan.mode === "bay" ? [plan.cost] : path.slice(1).map((id, i) => legStamina(c, p, path[i], id));
  const legSec = plan.mode === "bay" ? [flySec(c, p, path[1])] : legCost.map((s) => s * TRAVEL_SEC_PER_STAMINA);
  const reachesGate = plan.stop === plan.path.length - 1 && !plan.event && path[path.length - 1] === gateId;
  const canEnter = reachesGate && plan.mode === "bo" && p.stamina >= plan.cost + vCost;
  if (canEnter) {
    path.push(VILLAGE_NODE);
    areas.push(home);
    legCost.push(vCost);
    legSec.push(vCost * TRAVEL_SEC_PER_STAMINA);
  }
  return depart(p, {
    mode: plan.mode, path, areas, legSec, legCost,
    partial: !canEnter && (plan.stop < plan.path.length - 1 || (reachesGate && plan.mode === "bo")),
    event: plan.event,
  });
}
