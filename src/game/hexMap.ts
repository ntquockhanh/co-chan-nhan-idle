/**
 * Lưới ô lục giác trên bản đồ riêng (hàm thuần, người chơi chốt 2026-12-22): ô nào địa hình gì, ô nào kề ô nào, đường rẻ nhất.
 * Mọi toạ độ là toạ độ bản đồ lớn. Ô đánh số `hàng × cols + cột`. Module nhẹ, chỉ đọc dữ liệu.
 */
import { HEX_TERRAIN, TERRAIN, type Terrain } from "../data/hexTerrain";
import { REGION_MAP_W } from "../data/regionMaps";
import type { RegionId } from "../data/regions";
import { SOLO_MAP } from "../data/worldMap";

type Pt = [number, number];
/** Cỡ ô (người chơi chốt 2026-12-22): bề ngang ô, cũng là khoảng cách tâm hai ô kề */
export const HEX = 32;
/** Bán kính ô (tâm tới đỉnh) và khoảng cách hai hàng: ô đứng, đỉnh ở trên */
export const HEX_R = HEX / Math.sqrt(3), HEX_ROW = HEX * Math.sqrt(3) / 2;
/** Tâm ô cách đường mòn dưới ngần này thì là ô đường */
const ROAD_NEAR = HEX * 0.4;
/** Bước qua sông được khi chỗ cắt sông cách cầu / bến dưới ngần này */
const BRIDGE_NEAR = HEX * 0.75;

export interface HexGrid {
  cols: number; rows: number;
  at: Pt[];          // tâm ô
  terrain: Terrain[];
  next: number[][];  // ô kề bước sang được (không vực, không cắt sông ngoài cầu)
  bridges: Pt[];
}

/** Điểm cắt của hai đoạn thẳng (null = không cắt) */
function crossing(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
  if (!den) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * rx, a[1] + t * ry] : null;
}
function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const pairs = (line: Pt[]) => line.slice(1).map((q, i) => [line[i], q] as const);

const cache = new Map<string, HexGrid | null>();
/** Lưới của một vực (null = vực này không đi theo ô). Tính một lần rồi giữ */
export function hexGrid(regionId: string): HexGrid | null {
  if (!cache.has(regionId)) cache.set(regionId, buildGrid(regionId as RegionId));
  return cache.get(regionId)!;
}
function buildGrid(region: RegionId): HexGrid | null {
  const solo = SOLO_MAP[region], T = HEX_TERRAIN[region];
  if (!solo || !T) return null;
  const { view } = solo, k = solo.art.w / REGION_MAP_W, W = ([x, y]: Pt): Pt => [view.x + x * k, view.y + y * k];
  const cols = Math.floor(view.w / HEX - 0.5), rows = Math.floor((view.h - 2 * HEX_R) / HEX_ROW) + 1;
  const roads = T.roads.flatMap((r) => pairs(r.map(W))), rivers = T.rivers.flatMap((r) => pairs(r.map(W))), bridges = T.bridges.map(W);
  const inOval = (p: Pt, list: [number, number, number, number][]) =>
    list.some(([x, y, a, b]) => { const c = W([x, y]); return ((p[0] - c[0]) / (a * k)) ** 2 + ((p[1] - c[1]) / (b * k)) ** 2 <= 1; });
  const at: Pt[] = [], terrain: Terrain[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p: Pt = [view.x + (i + 0.5 + (j % 2) / 2) * HEX, view.y + HEX_R + j * HEX_ROW];
    at.push(p);
    terrain.push(inOval(p, T.thanh) ? "thanh" : inOval(p, T.vuc) ? "vuc" : roads.some(([a, b]) => segDist(p, a, b) <= ROAD_NEAR) ? "duong"
      : inOval(p, T.nui) ? "nui" : inOval(p, T.rung) ? "rung" : inOval(p, T.dam) ? "dam" : "dat");
  }
  const open = (a: Pt, b: Pt) => rivers.every(([c, d]) => { const x = crossing(a, b, c, d); return !x || bridges.some((q) => Math.hypot(q[0] - x[0], q[1] - x[1]) <= BRIDGE_NEAR); });
  const next = at.map((p, n) => {
    const j = Math.floor(n / cols), i = n % cols, o = j % 2;
    return ([[i - 1, j], [i + 1, j], [i - 1 + o, j - 1], [i + o, j - 1], [i - 1 + o, j + 1], [i + o, j + 1]] as Pt[])
      .filter(([x, y]) => x >= 0 && x < cols && y >= 0 && y < rows).map(([x, y]) => y * cols + x)
      .filter((m) => terrain[m] !== "vuc" && open(p, at[m]));
  });
  return { cols, rows, at, terrain, next, bridges };
}

/** Ô chứa một điểm; `enter`: ô vực thì lấy ô vào được gần nhất */
export function hexAt(g: HexGrid, p: Pt, enter = false): number {
  let best = 0, bd = Infinity;
  const look = (n: number) => {
    const d = Math.hypot(g.at[n][0] - p[0], g.at[n][1] - p[1]);
    if (d < bd && !(enter && g.terrain[n] === "vuc")) { bd = d; best = n; }
  };
  // lưới đều: ô gần nhất chắc chắn nằm trong 3 hàng × 3 cột quanh điểm, khỏi quét cả nghìn ô
  const [x0, y0] = g.at[0], near = (v: number, max: number) => Math.min(max - 1, Math.max(0, Math.round(v)));
  const row = near((p[1] - y0) / HEX_ROW, g.rows);
  let gap = false;
  for (let j = Math.max(0, row - 1); j <= Math.min(g.rows - 1, row + 1); j++) {
    const col = near((p[0] - x0) / HEX - (j % 2) / 2, g.cols);
    for (let i = Math.max(0, col - 1); i <= Math.min(g.cols - 1, col + 1); i++) { gap ||= enter && g.terrain[j * g.cols + i] === "vuc"; look(j * g.cols + i); }
  }
  if (gap) { best = 0; bd = Infinity; g.at.forEach((_, n) => look(n)); } // sát vực: ô vào được gần nhất có thể ở xa hơn
  return best;
}

/** Thể lực bước vào ô; `mult`: Cổ bộ pháp giảm còn chừng này phần */
export const hexCost = (g: HexGrid, n: number, mult = 1) => Math.max(1, Math.round(TERRAIN[g.terrain[n]].cost * mult));

/** Đường đỡ tốn thể lực nhất từ ô a tới ô b (không kể ô a; bằng thể lực thì ít ô hơn), tránh các ô `avoid`. null = không có đường. Giá nguyên nhỏ nên xếp theo thùng giá */
export function hexRoute(g: HexGrid, a: number, b: number, mult = 1, avoid?: Set<number>): number[] | null {
  // mỗi bước cộng thêm 1/STEP để hoà thì chọn đường ít ô
  const STEP = 100, cost = new Map([[a, 0]]), prev = new Map<number, number>(), done = new Set<number>(), bins: number[][] = [[a]];
  for (let v = 0; v < bins.length; v++) for (const n of bins[v] ?? []) {
    if (done.has(n)) continue;
    if (n === b) { const out: number[] = []; for (let q = b; q !== a; q = prev.get(q)!) out.unshift(q); return out; }
    done.add(n);
    for (const m of g.next[n]) {
      if (avoid?.has(m)) continue;
      const d = cost.get(n)! + hexCost(g, m, mult) + 1 / STEP;
      if (d < (cost.get(m) ?? Infinity)) { cost.set(m, d); prev.set(m, n); (bins[Math.floor(d)] ??= []).push(m); }
    }
  }
  return null;
}

/** Vì sao phải đi vòng: đường dài hơn hẳn quãng thẳng thì nói thứ chắn giữa (null = không vòng bao nhiêu) */
const DETOUR = { times: 2, extra: 2 }; // dài hơn gấp chừng này lần cộng ngần này ô mới coi là đi vòng (tự đặt)
export function detourWhy(g: HexGrid, a: number, b: number, len: number): string | null {
  const [p, q] = [g.at[a], g.at[b]], far = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / HEX));
  if (len <= far * DETOUR.times + DETOUR.extra) return null;
  const line = Array.from({ length: far + 1 }, (_, i) => hexAt(g, [p[0] + (q[0] - p[0]) * i / far, p[1] + (q[1] - p[1]) * i / far]));
  if (line.some((n) => g.terrain[n] === "vuc")) return "Vực sâu chắn giữa, phải đi vòng";
  if (line.some((n, i) => i > 0 && n !== line[i - 1] && !g.next[line[i - 1]].includes(n))) return "Sông chắn giữa, phải vòng qua cầu";
  return "Có thú chắn lối, đi vòng để tránh";
}
