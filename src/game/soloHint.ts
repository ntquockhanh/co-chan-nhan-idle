/**
 * Sự kiện "Cổ Sư qua đường" trên bản đồ riêng (tự chế, người chơi chốt 2026-12-22): chọn chỗ để chỉ và thông tin hiện tại chỗ đó.
 * Hàm thuần. Chỗ đang được chỉ nằm ở Progress.soloHint; vòng tan sương ở worldTravel (activeHint, soloClear).
 */
import { ENEMIES } from "../combat/battle";
import { ZONE_BY_ID } from "../data/exploreZones";
import { GU_GAME } from "../data/guGame";
import { TERRAIN } from "../data/hexTerrain";
import type { RegionId } from "../data/regions";
import { hexAt, hexCost, hexGrid, hexRoute } from "./hexMap";
import { spawnAnchors } from "./spawns";
import { currentScene } from "./mainQuest";
import { questReady } from "./questBoard";
import type { Character, PendingEvent, Progress } from "./types";
import { activeHint, hexHere, reachableNodes, roadGraph, soloClear, walkMult } from "./worldTravel";

/** Đồ hợp tu vi hay gặp ở các địa điểm (vật phẩm chỉ tự sinh khi tới gần nên không biết trước có món gì) */
const findsAt = (p: Progress, ids: string[]) => ({
  mats: [...new Set(ids.flatMap((id) => Object.keys(ZONE_BY_ID[id].gather)))],
  gu: [...new Set(ids.flatMap((id) => ZONE_BY_ID[id].wildGu))].filter((g) => (GU_GAME[g]?.rank ?? 1) <= p.rank),
});

/** Bốc một chỗ chưa tới, còn trong sương, hay có đồ hợp tu vi và có đường đi tới (null = không có, hoặc chỗ được chỉ lần trước chưa tới) */
export function pickHint(c: Character, p: Progress, rand: () => number): NonNullable<PendingEvent["hint"]> | null {
  const g = hexGrid(c.regionId);
  if (!g || activeHint(c, p)) return null;
  const { nodes } = roadGraph(c), reach = reachableNodes(c, p), from = hexHere(c, p);
  const list = spawnAnchors(c.regionId as RegionId).filter((id) => {
    if (!reach.has(id) || p.visitedZones.includes(id) || soloClear(c, p, nodes.get(id)!.at)) return false;
    const f = findsAt(p, [id]);
    return f.mats.length + f.gu.length > 0;
  });
  while (list.length) {
    const [id] = list.splice(Math.floor(rand() * list.length), 1), { at } = nodes.get(id)!;
    if (hexRoute(g, from, hexAt(g, at, true))) return { id, at };
  }
  return null;
}

export interface SpotInfo { terrain: string; cells: number; cost: number; mats: string[]; gu: string[]; beasts: { id: string; name: string }[] }
/** Thông tin một chỗ trên bản đồ riêng: địa hình, quãng đường, đồ và loài thú hay gặp của các địa điểm `ids` */
export function spotInfo(c: Character, p: Progress, { at, ids }: { at: [number, number]; ids: string[] }): SpotInfo | null {
  const g = hexGrid(c.regionId);
  if (!g) return null;
  const to = hexAt(g, at, true), route = hexRoute(g, hexHere(c, p), to);
  if (!route) return null;
  return {
    terrain: TERRAIN[g.terrain[to]].name, cells: route.length, cost: route.reduce((a, m) => a + hexCost(g, m, walkMult(p)), 0), ...findsAt(p, ids),
    beasts: ENEMIES.filter((e) => e.rank <= p.rank + 1 && ids.some((id) => ZONE_BY_ID[id].beasts[e.id])).map(({ id, name }) => ({ id, name })),
  };
}

/** Lời đồn về một nơi chưa tới: ở đó có gì, vì sao nên tới. Cố ý mơ hồ, không lộ tên (người chơi chốt 2026-12-22), nhưng luôn dựa vào thứ hay gặp thật ở đó */
export function rumor(p: Progress, ids: string[], info: SpotInfo): { what: string[]; why: string } {
  const at = currentScene(p)?.at;
  const what = [info.gu.length > 0 && "Tiếng Cổ trùng rả rích đâu đó", info.mats.length > 0 && "Có thứ gì lấp ló trong sương", info.beasts.length > 0 && "Tiếng gầm gừ vọng lại"].filter((x) => x !== false);
  const task = (at && ids.includes(at)) || p.quests.board.some((q) => q.accepted && !questReady(p, q)
    && (q.kind === "san-thu" ? info.beasts.some((b) => b.id === q.target) : q.kind === "giao" && info.mats.includes(q.target)));
  const fresh = info.gu.some((d) => !p.gu.some((g) => g.defId === d)) || info.mats.some((m) => !(m in p.materials || m in p.items || m in p.home.materials || m in p.home.items));
  return {
    what: what.length ? what : ["Lặng ngắt, không nghe thấy gì"],
    why: task ? "Việc mình đang lo dở, hình như có manh mối ở đây" : fresh ? "Có thứ mình chưa từng cầm trong tay" : "Phải qua nơi này, sương phía trước mới chịu tan",
  };
}
