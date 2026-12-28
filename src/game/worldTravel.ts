// Đi đường trên bản đồ lớn (hàm thuần): các địa danh nối nhau bằng đường mòn; bấm địa danh → xem trước tuyến → đi bộ (thể lực)
// hoặc bay bằng Cổ cánh (chân nguyên). Đi đường tốn thời gian thật (2026-12-16, xem journey.ts). Khoá theo chuyển và vực bích.
// Người chơi chốt hướng 2026-12-15 (đường mòn + xem trước tuyến; Cổ di chuyển thay "cước lực"; bỏ kiểu bấm đâu đi đó).
import { EXPLORE_ZONES, SITE_AREA, SITE_AT, SITE_REGION, ZONE_BY_ID, areaKeyOf, defaultZoneId, zonesOf } from "../data/exploreZones";
import { REGIONS, type RegionId } from "../data/regions";
import { REGION_GATE_RANK, SOLO_FRONTIER, SOLO_HINT, SOLO_MAP, SOLO_RING_FILL, SOLO_SIGHT, SOLO_TRAIL_GAP, areaBaseW, areaRegion, siteAt, zoneAt } from "../data/worldMap";
export { REGION_GATE_RANK };
import { MAP_ASPECT, ROAD_EVENT_CHANCE, TRAVEL_SEC_PER_STAMINA, WALK_STAMINA_PER, zoneLinks } from "../data/zoneLinks";
import { GU_GAME } from "../data/guGame";
import { currentZone } from "./explore";
import { detourWhy, hexAt, hexCost, hexGrid, hexRoute } from "./hexMap";
import { VILLAGE_NODE } from "./journey";
import { capacityOf, setActivity } from "./progression";
import { areaBox, villageLocalPos, villagePos, type RevealPt } from "./worldFog";
import { cutAtRoute, exitBlock, legStamina as walkLeg, walkBlock, workBlock, type WalkPlan } from "./zoneWalk";
import { BEAST_SLOT_MS, SPAWN_NEAR, claimed, ringBeasts, ringItems, spawnAnchors, type Spawn } from "./spawns";
import { demonHuntBlock } from "./pvp";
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
  for (const id of Object.keys(SITE_AT)) nodes.set(id, { id, area: SITE_AREA, at: siteAt(c.regionId, id), region: SITE_REGION[id] });
  for (const area of allAreas) {
    const reg = areaRegion(area, c.regionId) as RegionId;
    for (const z of zonesOf(area)) nodes.set(z.id, { id: z.id, area, at: zoneAt(c, area, z.id), region: reg });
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
    // vực mà địa danh thấp nhất vẫn đòi chuyển cao hơn cổng (vd. Nam Cương: thấp nhất tam chuyển): lấy mức thấp nhất đó, kẻo cổng chỉ nối ra nơi ngũ chuyển
    const gateRank = Math.max(ZONE_BY_ID[gate.id]?.minRank ?? 1, Math.min(...near.map((m) => ZONE_BY_ID[m.id]?.minRank ?? 1)));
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
  if (SOLO_MAP[c.regionId] && p.soloAt) return p.soloAt;
  return p.areaKey === SITE_AREA ? siteAt(c.regionId, p.exploreZone) : zoneAt(c, p.areaKey, currentZone(p).id);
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
/** Thể lực đi bộ còn chừng này phần (Cổ bộ pháp) */
export const walkMult = (p: Progress) => (runs(p) ? RUN_STAMINA_MULT : 1);

/** Thể lực đi bộ một đoạn đường */
export function legStamina(c: Who, p: Progress, a: string, b: string) {
  const { nodes } = roadGraph(c), na = nodes.get(a)!, nb = nodes.get(b)!;
  // hai vùng cùng khu: đo theo cỡ tranh khu thường, khu rải rộng trên bản đồ riêng không làm đường dài thêm
  const f = na.area === nb.area && na.area !== SITE_AREA ? areaBaseW(na.area, c.regionId) / areaBox(c, na.area).w : 1;
  const s = (dist(na, nb) * f / ROAD_PX_PER_STAMINA) * ROAD_DANGER_COST[Math.max(danger(a), danger(b)) - 1];
  return Math.max(1, Math.round(s * walkMult(p)));
}

/**
 * Tuyến đi bộ đỡ tốn thể lực nhất (Dijkstra). Không đi qua chặng còn khoá, không qua vực bích khi chưa đủ chuyển,
 * không đi xuyên đường farm của khu nhà (gặp thì dừng lại vượt, như đi trong khu). null = không có đường.
 */
export function roadPath(c: Who, p: Progress, to: string): string[] | null {
  const { nodes, adj } = roadGraph(c), from = hereId(p);
  if (!nodes.has(from) || !nodes.has(to)) return null;
  // bản đồ riêng không còn đường nối: đi thẳng một mạch tới chỗ đã thấy trong vực
  if (SOLO_MAP[c.regionId]) return soloNode(c, p.rank, nodes.get(to)!) ? [from, to] : null;
  const cost = new Map([[from, 0]]), prev = new Map<string, string>(), done = new Set<string>();
  for (;;) {
    let cur: string | undefined;
    for (const [id, d] of cost) if (!done.has(id) && (cur === undefined || d < cost.get(cur)!)) cur = id;
    if (cur === undefined) return null;
    if (cur === to) break;
    done.add(cur);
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
  // bản đồ riêng không còn thám hiểm theo lượt: đường farm đi xuyên qua như đường thường
  return SOLO_MAP[c.regionId] ? path : cutAtRoute(path);
}

/** Chỗ trong vực nhà, đủ chuyển (bản đồ riêng) */
const soloNode = (c: Who, rank: number, n: Node) => n.region === c.regionId && !nodeLock(c, rank, n);

/** Chỗ Cổ Sư qua đường chỉ cho mà mình chưa tới gần (null = không có) */
export function activeHint(c: Who, p: Progress): Progress["soloHint"] {
  if (!p.soloHint || !SOLO_MAP[c.regionId]) return null;
  const me = herePos(c, p), { at } = p.soloHint;
  return Math.hypot(at[0] - me[0], at[1] - me[1]) > SOLO_HINT.done ? p.soloHint : null;
}

/** Bản đồ riêng: nhớ chỗ đang đứng vào các điểm đã đi qua, gọi lúc rời đi (bất biến) */
export function trod(c: Who, p: Progress): Progress["soloSeen"] {
  const [x, y] = herePos(c, p);
  return !SOLO_MAP[c.regionId] || p.soloSeen.some((q) => Math.hypot(q[0] - x, q[1] - y) < SOLO_TRAIL_GAP) ? p.soloSeen : [...p.soloSeen, [Math.round(x), Math.round(y)]];
}
/** Save cũ chưa ghi điểm đã đi qua: lấy các địa điểm đã tới trong vực nhà */
export function soloSeenOf(c: Who, visited: string[]): Progress["soloSeen"] {
  if (!SOLO_MAP[c.regionId]) return [];
  return visited.flatMap((id): Progress["soloSeen"] => { const n = roadGraph(c).nodes.get(id); return n?.region === c.regionId ? [[Math.round(n.at[0]), Math.round(n.at[1])]] : []; });
}

/** Bản đồ riêng: tầm nhìn nhỏ. Quanh chỗ đang đứng, quanh sơn trại và quanh mọi chỗ đã đi qua tan sương, đi khỏi cũng không phủ lại
 *  (người chơi chốt 2026-12-22). Quanh chỗ đang đứng trong tầm (SOLO_SIGHT.visited.r) và SOLO_FRONTIER chỗ gần nhất chưa tới thì có dấu "?"
 *  trên sương (`near`), nên luôn biết lối đi tiếp tới khi mở hết vực.
 *  `seen`: các chỗ đi thẳng tới được: chỗ đã từng tới và chỗ có dấu "?" (thú / vật phẩm trong sương thì không hiện) */
export function soloSight(c: Who, p: Progress): { points: RevealPt[]; seen: Set<string>; near: string[] } {
  // chỗ hé ra để đi tiếp: chỉ chỗ có thú / vật phẩm (không phải cổng khu: sơn trại, cửa thành)
  const { nodes } = roadGraph(c), open = [...nodes.values()].filter((n) => soloNode(c, p.rank, n) && (n.area === SITE_AREA || zonesOf(n.area)[0]?.id !== n.id));
  const visited = new Set([...p.visitedZones, p.exploreZone].filter((id) => nodes.has(id)));
  const near = new Set<string>(), d = (a: [number, number], b: Node) => Math.hypot(a[0] - b.at[0], a[1] - b.at[1]);
  for (const from of [villagePos(c), herePos(c, p)]) {
    const left = open.filter((n) => !visited.has(n.id)).sort((a, b) => d(from, a) - d(from, b));
    left.forEach((n, i) => { if (i < SOLO_FRONTIER || d(from, n) <= SOLO_SIGHT.visited.r) near.add(n.id); });
  }
  const hint = activeHint(c, p);
  return {
    points: [{ at: villagePos(c), ...SOLO_SIGHT.village },
      // tầm nhìn đi theo người: quanh chỗ đang đứng (cả khi đứng ở hình thú / vật phẩm) tan sương
      { at: herePos(c, p), ...SOLO_SIGHT.here },
      ...p.soloSeen.map((at) => ({ at, ...SOLO_SIGHT.here })),
      ...(hint ? [{ at: hint.at, r: SOLO_HINT.r, a: SOLO_HINT.a }] : [])],
    seen: new Set([...visited, ...near]),
    near: [...near],
  };
}

/** Bản đồ riêng: chỗ gần nhất chưa tới (ngoài vùng đã tan sương), để đặt huy hiệu "?" trên sương. Chỗ sát nhau thì gộp làm một */
export function soloUnknown(c: Who, p: Progress): { at: [number, number]; ids: string[] }[] {
  const { nodes } = roadGraph(c), out: { at: [number, number]; ids: string[] }[] = [];
  for (const id of soloSight(c, p).near) {
    const { at } = nodes.get(id)!;
    if (soloClear(c, p, at)) continue;
    const same = out.find((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) <= SOLO_SIGHT.near.r);
    if (same) same.ids.push(id); else out.push({ at, ids: [id] });
  }
  return out;
}

/** Bản đồ riêng: xong với các nơi chưa tới trong vòng r quanh điểm này (tới gần, hoặc nhặt được đồ ở đó): tính là đã tới, dấu "?" không hiện lại (bất biến; người chơi chốt 2026-12-22) */
export function soloDone(c: Who, p: Progress, at: [number, number], r: number): Progress {
  if (!SOLO_MAP[c.regionId]) return p;
  const { nodes } = roadGraph(c), add = [...reachableNodes(c, p)].filter((id) => { const q = nodes.get(id)?.at; return !!q && !p.visitedZones.includes(id) && Math.hypot(q[0] - at[0], q[1] - at[1]) <= r; });
  return add.length ? { ...p, visitedZones: [...p.visitedZones, ...add] } : p;
}

/** Bản đồ riêng: thấy được chỗ / điểm này chưa: chỗ đã hé, chỗ đang đứng, hoặc điểm nằm trong tầm nhìn quanh mình */
export function soloSees(c: Who, p: Progress, id: string, at?: [number, number]): boolean {
  if (id === p.exploreZone || soloSight(c, p).seen.has(id)) return true;
  return !!at && soloClear(c, p, at);
}

/** Bản đồ riêng: điểm này nằm trong chỗ đang tan hẳn sương (quanh mình, quanh sơn trại, chỗ đã đi qua, chỗ Cổ Sư chỉ) */
export function soloClear(c: Who, p: Progress, at: [number, number]): boolean {
  const near = (q: [number, number], r: number) => Math.hypot(at[0] - q[0], at[1] - q[1]) <= r;
  const hint = activeHint(c, p);
  return near(herePos(c, p), SOLO_SIGHT.here.r) || near(villagePos(c), SOLO_SIGHT.village.r) || (!!hint && near(hint.at, SOLO_HINT.r)) || p.soloSeen.some((q) => near(q, SOLO_SIGHT.here.r));
}

/**
 * Bản đồ riêng: thú / vật phẩm đang hiện (người chơi chốt 2026-12-18).
 * Dã thú, dã Cổ và vật liệu đều tự sinh ngẫu nhiên trong vòng tầm nhìn quanh mình (ringBeasts, ringItems; vật phẩm từ 2026-12-22), đi khỏi thì không thấy nữa.
 */
export function soloView(c: Who, p: Progress, now: number): Spawn[] {
  // mỗi bước đi hỏi lại nhiều lần với cùng dữ liệu (đuổi, chạm trán, vẽ): nhớ vài kết quả gần nhất. Đủ mọi thứ `viewSolo` đọc tới
  const key: unknown[] = [c.regionId, c.factionId, p.rank, p.areaKey, p.exploreZone, p.soloAt, p.soloSeen, p.soloHint, p.soloBeasts, p.spawnClaims, Math.floor(now / BEAST_SLOT_MS)];
  const hit = views.find((v) => v.key.every((k, i) => k === key[i]));
  if (hit) return [...hit.list];
  const list = viewSolo(c, p, now);
  views.unshift({ key, list });
  views.length = Math.min(views.length, VIEWS_KEPT);
  return [...list];
}
const views: { key: unknown[]; list: Spawn[] }[] = [], VIEWS_KEPT = 4;
/** Tính thật cho `soloView` */
function viewSolo(c: Who, p: Progress, now: number): Spawn[] {
  const me = herePos(c, p), reach = reachableNodes(c, p), R = SOLO_SIGHT.here.r * SOLO_RING_FILL;
  const anchors = spawnAnchors(c.regionId as RegionId).filter((id) => reach.has(id)), shown = ringItems(c, p, now, me, R, anchors), items = shown.map((s) => s.at);
  let beasts = ringBeasts(c, p, now, me, R, anchors, items);
  // sát góc / mép tranh, vòng nhỏ không còn ổ nào để đi tới: tìm trong cả vòng tầm nhìn (vẫn trong chỗ tan sương)
  if (!beasts.some((b) => Math.hypot(b.at[0] - me[0], b.at[1] - me[1]) > SPAWN_NEAR)) beasts = ringBeasts(c, p, now, me, SOLO_SIGHT.here.r, anchors, items);
  const g = hexGrid(c.regionId);
  if (g) {
    // ổ sát rìa mà giữa ô lại lọt ra ngoài chỗ tan sương thì đứng ở ô kề phía trong
    const cellOf = (at: [number, number]) => { const n = hexAt(g, at, true); return soloClear(c, p, g.at[n]) ? n : g.next[n].find((m) => g.terrain[m] !== "thanh" && soloClear(c, p, g.at[m])) ?? n; };
    // mỗi con đứng giữa một ô; con đã gặp từ bước trước thì ở chỗ nó đang đứng (hexWalk.ts)
    const met = p.soloBeasts.filter((b) => b.until! > now && !claimed(p, b.id)), ids = new Set(p.soloBeasts.map((b) => b.id)), full = new Set(met.map((b) => hexAt(g, b.at)));
    const fresh = beasts.filter((b) => !ids.has(b.id)).map((b) => [b, cellOf(b.at)] as const).filter(([, n]) => !full.has(n)).map(([b, n]) => ({ ...b, at: g.at[n] }));
    beasts = [...met, ...fresh].filter((b) => soloClear(c, p, b.at));
  }
  shown.push(...beasts);
  return shown;
}

/** Các chặng đi tới được từ chỗ đang đứng (đủ chuyển, qua được vực bích; không xét thể lực) */
/** Game: chạm chỗ trống gần hơn ngần này (pixel tranh) thì coi như chạm vào chỗ đang đứng, không đi */
export const SPOT_MIN = 8;

/**
 * Bản đồ riêng: chạm chỗ trống trong vòng tầm nhìn để đi thẳng tới đó (người chơi chốt 2026-12-18: không bao giờ bí vì hết điểm để đi).
 * Trả chặng (chỗ đi tới được gần điểm nhất, dùng làm `to` khi lên kế hoạch) hoặc null nếu điểm nằm ngoài vòng / quá sát chỗ đứng.
 */
export function spotTarget(c: Who, p: Progress, at: [number, number]): string | null {
  if (!SOLO_MAP[c.regionId]) return null;
  const me = herePos(c, p), d = Math.hypot(at[0] - me[0], at[1] - me[1]);
  if (d > SOLO_SIGHT.here.r || d < SPOT_MIN) return null;
  const { nodes } = roadGraph(c);
  let best: string | null = null, bd = Infinity;
  for (const id of reachableNodes(c, p)) { const n = nodes.get(id); if (!n) continue; const k = Math.hypot(n.at[0] - at[0], n.at[1] - at[1]); if (k < bd) { bd = k; best = id; } }
  return best;
}

export function reachableNodes(c: Who, p: Progress): Set<string> {
  const { nodes, adj } = roadGraph(c), from = hereId(p), seen = new Set([from]), q = [from];
  if (SOLO_MAP[c.regionId]) return new Set([from, ...[...nodes.values()].filter((n) => soloNode(c, p.rank, n)).map((n) => n.id)]);
  while (q.length) {
    const cur = q.pop()!;
    for (const n of adj.get(cur) ?? []) {
      const nn = nodes.get(n)!;
      if (seen.has(n) || nodeLock(c, p.rank, nn) || (nn.region !== nodes.get(cur)!.region && p.rank < REGION_GATE_RANK)) continue;
      seen.add(n); q.push(n);
    }
  }
  return seen;
}

export interface TravelPlan {
  mode: "bo" | "bay";
  path: string[];   // từ chặng đang đứng tới đích (bay: chỉ hai đầu)
  stop: number;     // chỉ số chặng sẽ dừng: đích, chặng xa nhất còn đủ thể lực, hoặc chỗ gặp biến cố
  cost: number;     // thể lực (đi bộ) / chân nguyên (bay) tới path[stop]
  event: boolean;   // gặp biến cố trên đoạn tới path[stop]
  to?: [number, number]; // bản đồ riêng: điểm tới (hình thú / vật phẩm)
  cells?: number[]; // bản đồ riêng, đi bộ: các ô sẽ bước qua (game/hexMap.ts); rỗng = đích ở ngay ô đang đứng
  detour?: string | null; // bản đồ riêng: vì sao đường dài hơn hẳn quãng thẳng
  aim?: { id: string; at?: [number, number] }; // bản đồ riêng, thể lực không đủ: đích thật, chuyến này chỉ đi một đoạn về phía đó
}

/** Đang bận việc khác nên không đi bộ được: null = rảnh */
export function busyBlock(p: Progress): string | null {
  if (p.travel) return "Đang đi đường.";
  if (p.pendingEvent) return "Giải quyết sự kiện đang chờ trước đã.";
  if (p.activity === "tham-hiem" || p.resumeExplore) return "Đang lên đường thám hiểm — dừng đi trước đã.";
  const work = workBlock(p);
  if (work) return work;
  if (p.injured) return "Đang trọng thương.";
  return null;
}

/** Ô đang đứng (bản đồ riêng) */
export function hexHere(c: Who, p: Progress): number {
  const g = hexGrid(c.regionId)!;
  return p.soloAt ? hexAt(g, p.soloAt) : hexAt(g, herePos(c, p), true);
}

/** Lý do không đi được (không xét thể lực / chân nguyên): null = được */
export function travelBlock(c: Character, p: Progress, to: string, toAt?: [number, number], now = Date.now()): string | null {
  const n = roadGraph(c).nodes.get(to);
  if (!n) return "Không có đường tới nơi này.";
  if (p.travel) return "Đang đi đường."; // dừng chân trước đã
  if (to === hereId(p)) { // bản đồ riêng: cùng chỗ nhưng đang đứng ở hình khác điểm tới thì vẫn đi
    const at = toAt ?? n.at, me = herePos(c, p);
    if (Math.hypot(at[0] - me[0], at[1] - me[1]) < 3) return "Đang ở đây rồi.";
  }
  const busy = busyBlock(p);
  if (busy) return busy;
  const hunt = demonHuntBlock(p, n.area);
  if (hunt) return hunt;
  if (SOLO_MAP[c.regionId] && !nodeLock(c, p.rank, n) && !soloSees(c, p, to, toAt)
    && !(toAt && Object.values(soloView(c, p, now)).flat().some((g) => g.at[0] === toAt[0] && g.at[1] === toAt[1]))) return "Còn trong sương mù, chưa thấy đường tới.";
  return nodeLock(c, p.rank, n);
}

/** Chân nguyên bay thẳng tới chặng (null = không có Cổ cánh) */
export function flyCost(c: Character, p: Progress, to: string): number | null {
  const r = flyRank(p), { nodes } = roadGraph(c), from = hereId(p);
  if (!r || !nodes.has(to) || !nodes.has(from)) return null;
  return Math.ceil((dist(nodes.get(from)!, nodes.get(to)!) / FLY_RANGE_PX[Math.min(5, r)]) * capacityOf(c as Character, p));
}

/** Lên kế hoạch (thuần). Đi bộ: tung biến cố từng đoạn theo độ hiểm chặng đến; thiếu thể lực thì dừng ở chặng xa nhất còn tới được */
export function planTravel(c: Character, p: Progress, to: string, mode: TravelPlan["mode"], rand: () => number = Math.random, toAt?: [number, number], now = Date.now()): TravelPlan | { why: string } {
  const why = travelBlock(c, p, to, toAt, now);
  if (why) return { why };
  const here = hereId(p), { nodes } = roadGraph(c);
  const g = mode === "bo" ? hexGrid(c.regionId) : null;
  if (g) {
    // bản đồ riêng: đi từng ô theo đường đỡ tốn sức nhất, vòng qua ô có thú (trừ chính đích)
    const from = hexHere(c, p), goal = hexAt(g, toAt ?? nodes.get(to)!.at, true), mult = walkMult(p);
    if (goal === from && (toAt || to === here)) return { why: "Đang ở đây rồi." };
    const beasts = new Set(soloView(c, p, now).filter((s) => s.kind === "thu").map((s) => hexAt(g, s.at)));
    beasts.delete(goal);
    const route = hexRoute(g, from, goal, mult, beasts) ?? hexRoute(g, from, goal, mult);
    if (!route) return { why: "Không có đường tới nơi này." };
    let cost = 0, n = 0;
    while (n < route.length && cost + hexCost(g, route[n], mult) <= p.stamina) cost += hexCost(g, route[n++], mult);
    if (!n && route.length) return { why: `Cần ${hexCost(g, route[0], mult)} thể lực.` };
    return { mode, path: [here, to], stop: 1, cost, event: false, cells: route.slice(0, n), detour: detourWhy(g, from, goal, route.length), to: g.at[n ? route[n - 1] : from], ...(n < route.length ? { aim: { id: to, at: toAt } } : {}) };
  }
  if (mode === "bay") {
    const cost = flyCost(c, p, to);
    if (cost === null) return { why: "Chưa có Cổ cánh để bay." };
    if (nodes.get(to)!.region !== nodes.get(here)!.region && p.rank < REGION_GATE_RANK) return { why: `Vực bích chắn: cần đạt ${REGION_GATE_RANK} chuyển.` };
    if (p.chanNguyen < cost) return { why: `Cần ${cost} chân nguyên để bay.` };
    return { mode, path: [here, to], stop: 1, cost, event: false };
  }
  const path = roadPath(c, p, to);
  if (!path) return { why: "Không có đường tới nơi này." };
  const stuck = SOLO_MAP[c.regionId] ? null : exitBlock(p, path[1]);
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

/** Giây đi bộ một đoạn theo thể lực của đoạn */
const walkSec = (c: Character, p: Progress, a: string, b: string) => legStamina(c, p, a, b) * TRAVEL_SEC_PER_STAMINA;

/** Thời gian (giây) của một kế hoạch, để xem trước */
export function planSec(c: Character, p: Progress, plan: TravelPlan) {
  if (plan.mode === "bay") return flySec(c, p, plan.path[1]);
  let s = 0;
  for (let i = 1; i <= plan.stop; i++) s += walkSec(c, p, plan.path[i - 1], plan.path[i]);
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

/** Lên đường trên bản đồ lớn theo kế hoạch (bất biến; bản đồ riêng đi bộ thì theo ô, xem hexWalk.ts): trạng thái đã đổi giữa lúc xem trước và lúc đi thì huỷ */
export function startTravel(c: Character, p: Progress, plan: TravelPlan): Progress {
  if (hereId(p) !== plan.path[0] || travelBlock(c, p, plan.path[plan.stop])) return p;
  if (plan.mode === "bo" ? p.stamina < plan.cost : p.chanNguyen < plan.cost) return p;
  const { nodes } = roadGraph(c), path = plan.path.slice(0, plan.stop + 1);
  const legCost = plan.mode === "bay" ? [plan.cost] : path.slice(1).map((id, i) => legStamina(c, p, path[i], id));
  const legSec = plan.mode === "bay" ? [flySec(c, p, path[1])] : path.slice(1).map((id, i) => walkSec(c, p, path[i], id));
  return depart({ ...p, soloSeen: trod(c, p) }, {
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

/** Thể lực đi bộ đoạn Cổng trại ↔ Sơn trại (tính theo khoảng cách trên tranh khu, tối thiểu 1); bản đồ riêng: tới cửa trại là vào luôn (người chơi chốt 2026-12-18) */
export function villageLegCost(c: Who): number {
  if (SOLO_MAP[c.regionId]) return 0;
  const home = areaKeyOf(c), gate = ZONE_BY_ID[defaultZoneId(home)];
  if (!gate) return 1;
  const [vx, vy] = villageLocalPos(c), [gx, gy] = gate.pos;
  return Math.max(1, Math.round(Math.hypot((gx - vx) * MAP_ASPECT, gy - vy) * WALK_STAMINA_PER));
}

/** Lý do chưa đi bộ vào Sơn trại từ Cổng trại được (null = đi được) */
export function villageEnterBlock(c: Character, p: Progress): string | null {
  if ((p.align ?? "chinh") !== "chinh") return "Đã rời gia tộc, không còn vào sơn trại được.";
  const cost = villageLegCost(c);
  // trọng thương vẫn vào được để dưỡng thương (người chơi chốt 2026-12-22); vào trại không tốn đường đi thì việc trong trại (bế quan, luyện hóa…) cứ làm tiếp, không phải dừng
  const busy = busyBlock({ ...p, injured: false, activity: !cost && workBlock(p) ? "nghi" : p.activity });
  if (busy) return busy;
  if (p.stamina < cost) return `Cần ${cost} thể lực để vào sơn trại.`;
  return null;
}

/** Khởi hành về/vào Sơn trại (tốn thể lực & thời gian thật): đứng ở Cổng trại thì đi thẳng vào trại; ở xa thì đi tới Cổng trại rồi vào trại nếu đủ sức */
export function startVillageTrip(c: Character, p: Progress, plan?: TravelPlan): Progress {
  const home = areaKeyOf(c), gateId = defaultZoneId(home), vCost = villageLegCost(c);
  if (p.areaKey === home && p.exploreZone === gateId) {
    if (villageEnterBlock(c, p)) return p;
    // bản đồ riêng: đứng ở cổng trại thì vào trại ngay, không đếm thời gian (người chơi chốt 2026-12-18)
    if (!vCost) return { ...p, soloAt: null, villageArrived: true };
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
  const legSec = plan.mode === "bay" ? [flySec(c, p, path[1])] : path.slice(1).map((id, i) => walkSec(c, p, path[i], id));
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
