/**
 * Chỗ đứng của NPC trên bản đồ riêng (data/npcs.ts): toạ độ tranh, có thấy không (luật sương 2026-12-22), đứng đủ gần để nói chuyện chưa.
 */
import { NPCS, NPC_BY_ID, NPC_GAP, NPC_NEAR, type NpcDef } from "../data/npcs";
import { SOLO_MAP } from "../data/worldMap";
import { npcToday, npcZone } from "./npcs";
import type { Character, Progress } from "./types";
import { herePos, reachableNodes, roadGraph, soloClear } from "./worldTravel";

type Who = Pick<Character, "regionId" | "factionId">;

export interface NpcSpot {
  def: NpcDef;
  zone: string;
  at: [number, number];
  /** Đã tan sương chỗ đó: thấy người. Chưa tan thì chỉ hiện dấu việc đang nhận */
  seen: boolean;
}

/** NPC đang có mặt ở các chỗ mình đi tới được trên bản đồ riêng. Nhiều người chung một chỗ thì đứng lệch nhau NPC_GAP */
export function npcSpots(c: Who, p: Progress, now: number): NpcSpot[] {
  if (!SOLO_MAP[c.regionId]) return [];
  const { nodes } = roadGraph(c), reach = reachableNodes(c, p), count: Record<string, number> = {}, out: NpcSpot[] = [];
  for (const def of NPCS) {
    const zone = npcZone(def, now);
    const node = zone && reach.has(zone) ? nodes.get(zone) : undefined;
    if (!zone || !node) continue;
    const k = (count[zone] = (count[zone] ?? 0) + 1) - 1;
    const at: [number, number] = [node.at[0] + (k % 2 ? 1 : -1) * NPC_GAP * (k ? 1 : 0.5), node.at[1] - NPC_GAP * 0.6];
    out.push({ def, zone, at, seen: soloClear(c, p, at) });
  }
  return out;
}

/** Đứng đủ gần NPC này để nói chuyện chưa */
export function npcNear(c: Who, p: Progress, id: string, now: number): boolean {
  const s = npcSpots(c, p, now).find((x) => x.def.id === id);
  if (!s) return false;
  const me = herePos(c, p);
  return Math.hypot(me[0] - s.at[0], me[1] - s.at[1]) <= NPC_NEAR;
}

/** Có việc đang nhận với NPC này (để hiện dấu trên sương) */
export const npcHasJob = (p: Progress, id: string, now: number) => !!npcToday(p, now).jobs[id] && !!NPC_BY_ID[id];
