/**
 * Bước từng ô trên bản đồ riêng (người chơi chốt 2026-12-22, thay cho đi thẳng rồi chờ): mỗi bước tới ngay, trừ thể lực theo địa hình,
 * rồi thú quanh đó bước một ô. Mình đứng yên thì thú đứng yên. Hàm thuần; lưới ô ở hexMap.ts, đường đi xem trước ở worldTravel.planTravel.
 * Chỗ thú đã bước tới là riêng của từng người chơi (Progress.soloBeasts); ổ gốc vẫn theo hạt giống chung.
 */
import { ZONE_BY_ID, areaKeyOf, defaultZoneId } from "../data/exploreZones";
import { SOLO_SIGHT } from "../data/worldMap";
import { ROAD_EVENT_CHANCE } from "../data/zoneLinks";
import { currentZone, log } from "./explore";
import { hexAt, hexCost, hexGrid, type HexGrid } from "./hexMap";
import { roadEvent } from "./journey";
import { resourceWeights } from "./progression";
import { pickHint } from "./soloHint";
import { HUNTERS, meetBeast, spawnName, type Spawn } from "./spawns";
import type { Character, Progress } from "./types";
import { activeHint, busyBlock, hexHere, reachableNodes, roadGraph, soloDone, soloView, trod, walkMult } from "./worldTravel";

/** Game (tự đặt, chờ chốt): thú dữ (HUNTERS) đuổi theo người, thú nhát bỏ chạy; loài khác đứng yên */
const PREY = new Set(["tho-nui", "huou-nui", "tho-ma"]);
/** Game (tự đặt, chờ chốt): thú dữ thấy người trong ngần này ô; người ở trong rừng thì chỉ thấy khi kề bên */
export const HUNT_SIGHT = 3, HUNT_SIGHT_WOODS = 1;
/** Game (tự đặt, chờ chốt): thú nhát thấy người trong ngần này ô thì mỗi bước chạy với phần này */
export const PREY_SIGHT = 2, PREY_FLEE = 0.55;
/** Thú cách mình quá ngần này px tranh thì thôi nhớ chỗ, quay lại thấy nó ở ổ cũ */
const BEAST_FORGET = 200;
/** Game (tự đặt, chờ chốt): một chuyến đi thẳng cũ dài chừng ngần này ô, nên biến cố mỗi ô bằng ROAD_EVENT_CHANCE chia ra */
export const EVENT_CELLS = 3;

/** Khoảng cách theo số ô (đường chim bay) */
function cells(g: HexGrid, a: number, b: number) {
  const cube = (n: number) => { const r = Math.floor(n / g.cols), q = (n % g.cols) - (r - (r % 2)) / 2; return [q, r, -q - r]; };
  const [x, y] = [cube(a), cube(b)];
  return Math.max(...x.map((v, i) => Math.abs(v - y[i])));
}
const beastsNear = (c: Character, p: Progress, now: number) => soloView(c, p, now).filter((s) => s.kind === "thu");
/** Ô kề gần / xa người nhất (`far`), hoà thì lấy ô rẻ hơn; không vào thành */
function toward(g: HexGrid, from: number, me: number, far = false): number | null {
  const d = (n: number) => (far ? -1 : 1) * Math.hypot(g.at[n][0] - g.at[me][0], g.at[n][1] - g.at[me][1]);
  return g.next[from].filter((n) => g.terrain[n] !== "thanh").sort((a, b) => d(a) - d(b) || hexCost(g, a) - hexCost(g, b))[0] ?? null;
}

/** Thú dữ đang nhắm mình và ô nó sẽ bước tới sau bước kế của mình (hiện trước trên bản đồ để tránh) */
export function beastThreats(c: Character, p: Progress, now = Date.now()): { beast: Spawn; from: number; to: number }[] {
  const g = hexGrid(c.regionId);
  if (!g) return [];
  const me = hexHere(c, p), sight = g.terrain[me] === "rung" ? HUNT_SIGHT_WOODS : HUNT_SIGHT;
  if (g.terrain[me] === "thanh") return [];
  return beastsNear(c, p, now).filter((b) => HUNTERS.has(b.def)).flatMap((beast) => {
    const from = hexAt(g, beast.at), to = from !== me && cells(g, from, me) <= sight ? toward(g, from, me) : null;
    return to === null ? [] : [{ beast, from, to }];
  });
}

const ownCache = new Map<string, Map<number, string[]>>();
/** Các địa điểm nằm trong từng ô */
function zonesByCell(c: Character, g: HexGrid) {
  const key = `${c.regionId}/${c.factionId}`;
  let own = ownCache.get(key);
  if (!own) {
    own = new Map();
    for (const n of roadGraph(c).nodes.values()) if (n.region === c.regionId) { const h = hexAt(g, n.at, true); own.set(h, [...(own.get(h) ?? []), n.id]); }
    ownCache.set(key, own);
  }
  return own;
}

/** Đứng vào ô (bất biến): ô có địa điểm thì là đã tới nơi đó (ưu tiên đích đang đi, rồi cổng nhà); ô trống thì tính vào chỗ gần nhất, trừ cổng nhà */
function enter(c: Character, p0: Progress, g: HexGrid, to: number, goal?: string): Progress {
  const { nodes } = roadGraph(c), reach = reachableNodes(c, p0), gate = defaultZoneId(areaKeyOf(c)), at = g.at[to];
  const d = (id: string) => Math.hypot(nodes.get(id)!.at[0] - at[0], nodes.get(id)!.at[1] - at[1]);
  const inside = (zonesByCell(c, g).get(to) ?? []).filter((id) => reach.has(id));
  const id = goal && inside.includes(goal) ? goal : inside.includes(gate) ? gate
    : (inside.length ? inside : [...reach].filter((x) => x !== gate)).reduce((a, b) => (d(b) < d(a) ? b : a));
  const p: Progress = { ...p0, soloAt: at, soloSeen: trod(c, p0), log: [...p0.log], visitedZones: [...new Set([...p0.visitedZones, ...inside])] };
  p.visitedZones = soloDone(c, p, at, SOLO_SIGHT.here.r).visitedZones; // vào tầm nhìn (tan sương) là xong nơi đó, khỏi giẫm trúng ô
  if (!activeHint(c, p)) p.soloHint = null; // tới chỗ Cổ Sư chỉ rồi
  if (id !== p0.exploreZone) Object.assign(p, { areaKey: nodes.get(id)!.area, exploreZone: id, exploreTimer: 0, zoneTurns: 0, zoneFrom: p0.exploreZone });
  if (inside.includes(id) && !p0.visitedZones.includes(id)) log(p, `Đi tới ${ZONE_BY_ID[id].name}.`);
  return p;
}

/** Đích nằm ngay trong ô đang đứng (hai địa điểm chung một ô): đổi sang địa điểm đó, không tốn gì */
export const hexSettle = (c: Character, p: Progress, goal: string): Progress => enter(c, p, hexGrid(c.regionId)!, hexHere(c, p), goal);

export interface StepResult { progress: Progress; /** không bước được, hoặc bước xong thì phải dừng: lý do để báo */ stop?: string; moved: boolean }
/** Bước sang ô kề (bất biến) */
export function hexStep(c: Character, p0: Progress, to: number, { goal, now = Date.now(), rand = Math.random }: { goal?: string; now?: number; rand?: () => number } = {}): StepResult {
  const g = hexGrid(c.regionId)!, no = (stop: string) => ({ progress: p0, stop, moved: false }), busy = busyBlock(p0);
  if (busy) return no(busy);
  if (!g.next[hexHere(c, p0)].includes(to)) return no("Không bước thẳng sang đó được.");
  const cost = hexCost(g, to, walkMult(p0));
  if (p0.stamina < cost) return no(`Hết sức: bước này cần ${cost} thể lực.`);
  const before = beastsNear(c, p0, now), plan = new Map(beastThreats(c, p0, now).map((t) => [t.beast.id, t.to]));
  const p = enter(c, { ...p0, stamina: p0.stamina - cost }, g, to, goal);
  // thú bước sau mình; bước vào ô thú đang đứng, hoặc thú dữ bước vào đúng ô mình thì chạm trán
  const cell = new Map(before.map((b) => [b.id, hexAt(g, b.at)])), taken = new Set(cell.values()), seen = new Map([...p0.soloBeasts, ...before].map((b) => [b.id, b]));
  let met = before.find((b) => cell.get(b.id) === to);
  for (const b of before) {
    if (met) break;
    const from = cell.get(b.id)!;
    const n = plan.get(b.id) ?? (PREY.has(b.def) && cells(g, from, to) <= PREY_SIGHT && rand() < PREY_FLEE ? toward(g, from, to, true) : null);
    if (n === null) continue;
    if (n === to) { met = b; break; }
    if (taken.has(n)) continue;
    taken.delete(from); taken.add(n);
    seen.set(b.id, { ...b, at: g.at[n] });
  }
  // nhớ mọi con đang thấy quanh mình (kể cả con đứng yên) để đi vài bước không con nào tự biến mất; xa quá hoặc hết lượt thì quên
  p.soloBeasts = [...seen.values()].filter((b) => b.until! > now && Math.hypot(b.at[0] - p.soloAt![0], b.at[1] - p.soloAt![1]) <= BEAST_FORGET);
  if (met) return { progress: meetBeast(p, met, now), stop: `Chạm trán ${spawnName(met)}!`, moved: true };
  if (g.terrain[to] !== "thanh" && rand() < ROAD_EVENT_CHANCE[currentZone(p).danger - 1] / EVENT_CELLS) {
    const q = structuredClone(p);
    roadEvent(c, q, resourceWeights(c), rand, true, pickHint(c, q, rand));
    return { progress: q, stop: "Có chuyện trên đường.", moved: true };
  }
  return { progress: p, moved: true };
}
