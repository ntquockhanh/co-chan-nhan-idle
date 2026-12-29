/**
 * Bàn cờ lục giác của trận bàn cờ, một sân liền 18×9, hai bên đi khắp sân (người chơi chốt 2026-12-23): ô, tầm nhìn, đường đi và cách giải một lượt.
 * Hàm thuần, dữ liệu vào ra đều chép được thành JSON. Chỉ biết vị trí và nhịp; sát thương, chân nguyên do `hooks` lo (combat/board.ts),
 * nhờ vậy cùng một hàm vừa giải trận thật, vừa vẽ bóng mờ xem trước, vừa cho bot thử kế hoạch.
 */
import { SHAPES, type Shape } from "../data/guShape";
import type { Terrain } from "../data/hexTerrain";

export const SIZE = 9, COLS = SIZE * 2, CELLS = COLS * SIZE; // SIZE hàng, COLS cột
export const BEATS = 5;                  // số nhịp một lượt (người chơi chốt 2026-12-27, trước là 10)
// ── Con số game tự đặt, chờ chốt ──
export const SPEED_GAP = 5;              // nhanh hơn địch từng này thì một nhịp đi được 2 ô
export const SWAMP_COST = 2;             // vào ô đầm tốn gấp chừng này nhịp
export const SLOW_COST = 2;              // bị trói chân / đóng băng: đi tốn gấp chừng này nhịp
export const HILL_RANGE = 1;             // đứng trên núi: đòn bắn xa thêm chừng này ô tầm
export const FOE_KEEP = 3;               // thú bắn xa giữ khoảng cách này
export const PET_LEAP = 3;               // thú nô dịch lao vào cắn được khi cách địch từng này ô

/** Ô kề (đỉnh ở trên, hàng lẻ lệch nửa ô: cùng kiểu với bản đồ lớn, game/hexMap.ts) */
export const NEXT: number[][] = Array.from({ length: CELLS }, (_, n) => {
  const j = Math.floor(n / COLS), i = n % COLS, o = j % 2;
  return [[i - 1, j], [i + 1, j], [i - 1 + o, j - 1], [i + o, j - 1], [i - 1 + o, j + 1], [i + o, j + 1]]
    .filter(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < SIZE).map(([x, y]) => y * COLS + x);
});
const cube = (n: number): [number, number] => { const j = Math.floor(n / COLS); return [(n % COLS) - (j - (j % 2)) / 2, j]; };
export function hexDist(a: number, b: number) {
  const [q, r] = cube(a), [s, t] = cube(b), x = q - s, z = r - t;
  return Math.max(Math.abs(x), Math.abs(z), Math.abs(x + z));
}
export const isEdge = (n: number) => NEXT[n].length < 6;
/** Ô thứ i trên đường thẳng từ a qua b (i = khoảng cách thì đúng b, lớn hơn thì đi tiếp quá b). −1 = ra ngoài sân */
function rayCell(a: number, b: number, i: number) {
  const n = hexDist(a, b), [q, r] = cube(a), [s, t] = cube(b);
  const x = q + ((s - q) * i) / n + 1e-6, z = r + ((t - r) * i) / n + 2e-6, y = -x - z;
  let rx = Math.round(x), rz = Math.round(z); const ry = Math.round(y);
  const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dz >= dy) rz = -rx - ry;
  const col = rx + (rz - (rz & 1)) / 2;
  return rz >= 0 && rz < SIZE && col >= 0 && col < COLS ? rz * COLS + col : -1;
}
/** Đường bắn: rừng nằm giữa hai ô thì chặn (ô đứng và ô nhắm không tính) */
export function clearShot(terrain: Terrain[], a: number, b: number) {
  for (let i = 1, n = hexDist(a, b); i < n; i++) if (terrain[rayCell(a, b, i)] === "rung") return false;
  return true;
}
/** Chiêu phóng theo hướng: không nhắm vào chính ô đang đứng được. Chiêu nổ, giăng thì nổ quanh mình được */
export const isAimed = (shape: Shape = "don") => shape === "don" || shape === "xuyen" || shape === "quat";
/** Các ô một chiêu trùm tới, kèm phần sát thương so với tâm. `range` đã tính thêm tầm trên núi */
export function areaOf(terrain: Terrain[], from: number, cell: number, range: number, shape: Shape): Map<number, number> {
  const out = new Map<number, number>(), { r, mid, rim } = SHAPES[shape];
  if (shape === "don" || (from === cell && isAimed(shape))) return out.set(cell, 1);
  if (shape === "xuyen") { // rừng chặn phần phía sau nó
    for (let i = 1; i <= range; i++) { const n = rayCell(from, cell, i); if (n < 0) break; out.set(n, 1); if (terrain[n] === "rung") break; }
    return out;
  }
  const at = (n: number) => { const y = Math.floor(n / COLS); return [(n % COLS) + (y % 2) / 2, (y * Math.sqrt(3)) / 2]; };
  const [x0, y0] = at(from), [x1, y1] = at(cell), a = Math.atan2(y1 - y0, x1 - x0);
  for (let n = 0; n < CELLS; n++) {
    if (shape === "quat") {
      if (n === from || hexDist(n, from) > range || !clearShot(terrain, from, n)) continue;
      const [x, y] = at(n), d = Math.abs(Math.atan2(y - y0, x - x0) - a);
      if (Math.min(d, 2 * Math.PI - d) <= CONE_HALF) out.set(n, 1);
    } else { const d = hexDist(n, cell); if (d <= r) out.set(n, d ? rim / mid : 1); }
  }
  return out;
}
const CONE_HALF = Math.PI / 6 + 1e-6; // quạt mở 60°
const weight = (terrain: Terrain[], n: number, slow: boolean) => (terrain[n] === "dam" ? SWAMP_COST : 1) * (slow ? SLOW_COST : 1);
/** Đường ít nhịp nhất từ a tới một ô thoả `goal` (không kể ô a), tránh vực và ô có người. null = không có đường. `goal` nhận cả giá đường đi tới ô đó */
export function pathTo(terrain: Terrain[], a: number, goal: (n: number, cost: number) => boolean, taken: number[] = []): number[] | null {
  const cost = new Map([[a, 0]]), prev = new Map<number, number>(), bins: number[][] = [[a]], done = new Set<number>();
  for (let v = 0; v < bins.length; v++) for (const n of bins[v] ?? []) {
    if (done.has(n)) continue;
    done.add(n);
    if (goal(n, cost.get(n)!)) { const out: number[] = []; for (let q = n; q !== a; q = prev.get(q)!) out.unshift(q); return out; }
    for (const m of NEXT[n]) {
      if (terrain[m] === "vuc" || taken.includes(m)) continue;
      const d = cost.get(n)! + weight(terrain, m, false);
      if (d < (cost.get(m) ?? Infinity)) { cost.set(m, d); prev.set(m, n); (bins[d] ??= []).push(m); }
    }
  }
  return null;
}

/** Các ô đi bộ tới được từ `from` trong `beats` nhịp */
export function walkable(f: Field, from: number, beats: number): number[] {
  const out: number[] = [];
  pathTo(f.terrain, from, (n, cost) => { if (n !== from && Math.ceil((cost * (f.hero.slow ? SLOW_COST : 1)) / f.hero.rate) <= beats) out.push(n); return false; }, stood(f));
  return out;
}

/** Đường tới chỗ gần `to` nhất (không gần hơn `want` ô, và thoả `ok`). Rỗng = đang đứng chỗ tốt nhất */
export function toward(terrain: Terrain[], from: number, to: number, want: number, taken: number[] = [], ok: (n: number) => boolean = () => true): number[] {
  const far = (n: number) => Math.max(want, hexDist(n, to)), fit = (n: number) => terrain[n] !== "vuc" && ok(n) && (n === from || !taken.includes(n));
  const spots = terrain.map((_, n) => n).filter(fit), dists = [...new Set(spots.map(far))].sort((a, b) => a - b);
  for (const d of dists) { const way = pathTo(terrain, from, (n) => fit(n) && far(n) === d, taken); if (way) return way; }
  return [];
}

// ── Kế hoạch ──
/** Việc trong dòng nhịp. `ref` để bên gọi biết là Cổ / sát chiêu nào */
export type Act =
  | { k: "di"; path: number[] }                 // đi
  | { k: "luot"; path: number[]; ref: string }  // Cổ di chuyển: 1 nhịp, tới 2 ô, không kể địa hình (trừ vực)
  /** range 0: tác dụng lên mình · cell: ô nhắm (null = ô địch đang đứng lúc ra đòn, chỉ dùng khi xem trước) */
  | { k: "danh"; beats: number; range: number; cell: number | null; ref: string; kind: "gu" | "move" | "item" | "fist"; est: number; breaks: boolean; /** phạm vi trúng, bỏ trống = đơn */ shape?: Shape }
  | { k: "ho"; ref: string | null }             // bật Cổ phòng ngự (null = tắt)
  | { k: "an"; ref: string }
  | { k: "cho" }                                // đứng chờ một nhịp, để canh lúc né
  | { k: "thoat" };                             // rời trận ở ô mép
export const TOOL_BEATS = 1, ESCAPE_BEATS = 2, DASH_CELLS = 2;

/** Một đòn của thú: ra ở nhịp `at`, đứng thu mình / ngắm `lock` nhịp trước đó (kể cả nhịp ra đòn). Mục tiêu còn cách quá `reach` ô thì phải áp sát thêm, đòn trễ lại. Đòn vồ trùm mọi ô cách chỗ đã nhắm `leap` ô, xong thì đứng lại ngay đó */
export interface Strike { at: number; lock: number; reach: number; leap: number; far: boolean; mult: number }
export interface FoePlan { intent: "thuong" | "nang" | "thu"; strikes: Strike[] }

export interface Field {
  terrain: Terrain[];
  hero: { cell: number; speed: number; slow: boolean; rate: number };
  foe: { cell: number; speed: number; slow: boolean; rate: number; king: boolean };
  pets: { cell: number; bites: number }[];      // bites: số lần cắn trong lượt này; ô −1 = đã ngã
  target: number;                               // thú nhắm: −1 = chủ, còn lại là số thứ tự thú nô dịch
  seen: number;                                 // ô thú thấy người chơi lần cuối
  hide: number;                                 // số nhịp ẩn thân còn lại
  guard: string | null;                         // Cổ phòng ngự đang bật
  carry: { act: Act; left: number } | null;     // sát chiêu vận dở từ lượt trước
  herd?: number[];                              // bầy: khí huyết từng con, [0] là đầu đàn; 0 = đã ngã, −1 = bỏ chạy. Thú đi lẻ thì không có
}
export const HIDE_BEATS = 8;                    // ẩn thân giữ chừng này nhịp (tự đặt)

export const actBeats = (f: Field, a: Act): number => {
  if (a.k === "danh") return a.beats;
  if (a.k === "thoat") return ESCAPE_BEATS;
  if (a.k !== "di") return TOOL_BEATS;
  return Math.ceil(a.path.reduce((x, n) => x + weight(f.terrain, n, f.hero.slow), 0) / f.hero.rate);
};
export const rateOf = (mine: number, other: number) => (mine >= other + SPEED_GAP ? 2 : 1);
/** Vì sao chưa đánh tới được ô này (null = tới được) */
export function reachWhy(f: Field, from: number, cell: number, range: number): string | null {
  if (range <= 0) return null;
  if (hexDist(from, cell) > reachOf(f, from, range)) return "Ngoài tầm";
  return range > 1 && !clearShot(f.terrain, from, cell) ? "Rừng che" : null;
}
/** Tầm thật: đứng trên núi thì đòn bắn xa thêm HILL_RANGE */
const reachOf = (f: Field, from: number, range: number) => range + (range > 1 && f.terrain[from] === "nui" ? HILL_RANGE : 0);

/** Một con trúng đòn: con thứ `i` trong bầy (thú đi lẻ: 0), `part`: phần sát thương so với ở tâm */
export interface Hit { i: number; part: number }
/** Chỗ đứng của `n` con theo: các ô gần con dẫn đầu, ưu tiên phía sau lưng, chừa các ô `avoid` đã có người */
export function packCells(terrain: Terrain[], foe: number, n: number, avoid: number[] = []): number[] {
  const front = (m: number) => (m % COLS < foe % COLS ? 1 : 0);
  return terrain.map((_, m) => m).filter((m) => m !== foe && !avoid.includes(m) && terrain[m] !== "vuc" && hexDist(m, foe) <= 3)
    .sort((a, b) => hexDist(a, foe) + front(a) - hexDist(b, foe) - front(b) || a - b).slice(0, Math.max(0, n));
}
/** Ô của từng con trong bầy (−1 = không còn). Con còn sống đầu tiên dẫn bầy, đứng ở `foe`; con khác giữ chỗ của mình */
export function herdCells(terrain: Terrain[], foe: number, herd: number[] = [1], avoid: number[] = []): number[] {
  const slots = packCells(terrain, foe, herd.length - 1, avoid), lead = herd.findIndex((hp) => hp > 0);
  return herd.map((hp, i) => (hp <= 0 ? -1 : i === lead ? foe : slots[i - 1] ?? -1));
}
/** Ô của từng con thú lúc này, chừa chỗ người chơi và thú nô dịch đang đứng */
export const beastsOf = (f: Field) => herdCells(f.terrain, f.foe.cell, f.herd, [f.hero.cell, ...f.pets.map((q) => q.cell)]);
/** Các ô người chơi không bước vào được vì đang có thú (của ta và của địch) */
export const stood = (f: Field) => [...f.pets.map((q) => q.cell), ...beastsOf(f)].filter((n) => n >= 0);
/** Chưa chọn ô: nhắm con dẫn bầy, nó ngoài tầm thì nhắm con khác tới được */
const autoAim = (f: Field, range: number) => beastsOf(f).filter((n) => n >= 0).sort((a, b) => Number(b === f.foe.cell) - Number(a === f.foe.cell)).find((n) => !reachWhy(f, f.hero.cell, n, range)) ?? f.foe.cell;

export type BeatEvent = { beat: number } & (
  | { type: "step"; who: "hero" | "foe" | "pet"; i?: number; from: number; to: number; leap?: boolean }
  | { type: "act"; act: Act; hit: boolean; why?: string; cell: number; area: number[]; hits: Hit[] }   // cell: ô đòn nhắm tới · area: các ô trùm tới
  | { type: "aim"; zone: number[]; at: number }                           // thú bắt đầu thu mình / ngắm: vùng nguy hiểm
  | { type: "strike"; hit: boolean; zone: number[]; target: number; cell: number; far: boolean }
  | { type: "cut"; who: "hero" | "foe" } | { type: "bite"; i: number; hit: boolean } | { type: "escape" }
  | { type: "hp"; me: number; foe: number; essence: number; herd?: number[] });            // cuối mỗi nhịp, để màn hình diễn theo

/** Trả về của hook: đòn vừa rồi có làm bên kia đứt chiêu / chậm chân không, và trận đã xong chưa */
export interface Hooks {
  /** `hits`: các con trúng đòn, kèm phần sát thương so với ở tâm */
  act?(a: Act, hits: Hit[]): { ok?: boolean; cut?: boolean; slow?: boolean; over?: boolean } | void;
  strike?(s: Strike, hit: boolean, target: number, last: boolean): { cut?: boolean; slow?: boolean; over?: boolean; down?: boolean } | void;
  bite?(i: number, hit: boolean): { over?: boolean } | void;
  broken?(a: Act): { over?: boolean } | void;
  beat?(f: Field): { guardOff?: boolean } | void;
  foeCut?(): void;
  herd?(): number[] | undefined;
  hp?(): { me: number; foe: number; essence: number; herd?: number[] };
}
export interface BeatResult { field: Field; events: BeatEvent[]; over: boolean; escaped: boolean; cut: boolean }

/**
 * Giải một lượt: hai dòng nhịp chạy song song, cùng nhịp thì bên tốc độ cao trước (bằng nhau: người chơi trước).
 * Không sửa `f0`. Kết quả chỉ phụ thuộc đầu vào và câu trả lời của `hooks`.
 */
export function runBeats(f0: Field, acts: Act[], plan: FoePlan | null, hooks: Hooks = {}): BeatResult {
  const f: Field = { ...f0, hero: { ...f0.hero }, foe: { ...f0.foe }, pets: f0.pets.map((p) => ({ ...p })) };
  const events: BeatEvent[] = [], queue = acts.map((a) => ({ act: a.k === "di" ? { ...a, path: [...a.path] } : a, left: actBeats(f, a) }));
  if (f.carry) { queue.unshift({ act: f.carry.act, left: f.carry.left }); f.carry = null; }
  const strikes = (plan?.strikes ?? []).map((s) => ({ ...s }));
  let over = false, escaped = false, wasCut = false, budget = 0, foeBudget = 0, aim: { cell: number; zone: number[] } | null = null, beat = 1;
  const bites = f.pets.map((p) => p.bites);
  const taken = (skip: "hero" | "foe" | number) => [...(skip === "hero" ? [] : [f.hero.cell]), ...(skip === "foe" ? [] : beastsOf(f)), ...f.pets.filter((p, i) => i !== skip && p.cell >= 0).map((p) => p.cell)];
  const targetCell = () => (f.target >= 0 ? f.pets[f.target].cell : f.hide > 0 ? f.seen : f.hero.cell);
  const realCell = () => (f.target >= 0 ? f.pets[f.target].cell : f.hero.cell);
  const canStep = (a: number, b: number) => NEXT[a].includes(b);
  const see = () => { if (f.hide <= 0) f.seen = f.hero.cell; };

  const heroBeat = () => {
    const cur = queue[0];
    if (!cur) return;
    const a = cur.act;
    if (a.k === "di") { // từng ô một, đủ sức mới bước
      budget += f.hero.rate;
      while (a.path.length) {
        const to = a.path[0], w = weight(f.terrain, to, f.hero.slow);
        if (taken("hero").includes(to) || !canStep(f.hero.cell, to)) { queue.shift(); budget = 0; return; } // bị chặn đường (hoặc chặng trước đã bị chặn): thôi đi tiếp
        if (w > budget) return;
        budget -= w; events.push({ beat, type: "step", who: "hero", from: f.hero.cell, to }); f.hero.cell = to; see();
        a.path.shift();
      }
      queue.shift(); budget = 0; return;
    }
    budget = 0;
    if (--cur.left > 0) return;
    queue.shift();
    if (a.k === "luot") {
      if (hooks.act?.(a, [])?.ok === false) return;
      for (const to of a.path.slice(0, DASH_CELLS)) { if (taken("hero").includes(to) || f.terrain[to] === "vuc" || !canStep(f.hero.cell, to)) break; events.push({ beat, type: "step", who: "hero", from: f.hero.cell, to, leap: true }); f.hero.cell = to; see(); }
      return;
    }
    if (a.k === "cho") return;
    if (a.k === "thoat") { if (isEdge(f.hero.cell)) { escaped = over = true; events.push({ beat, type: "escape" }); } return; }
    if (a.k === "ho") { if (hooks.act?.(a, [])?.ok !== false) f.guard = a.ref; return; }
    if (a.k === "an") { if (hooks.act?.(a, [])?.ok !== false) { f.seen = f.hero.cell; f.hide = HIDE_BEATS + 1; } return; }
    const cell = a.range === 0 ? f.hero.cell : a.cell ?? autoAim(f, a.range);
    const why = reachWhy(f, f.hero.cell, cell, a.range), area = a.range > 0 && !why ? areaOf(f.terrain, f.hero.cell, cell, reachOf(f, f.hero.cell, a.range), a.shape ?? "don") : new Map([[cell, 1]]);
    const hits: Hit[] = a.range === 0 || why ? [] : beastsOf(f).flatMap((n, i) => (area.has(n) ? [{ i, part: area.get(n)! }] : [])), hit = a.range === 0 || hits.length > 0;
    const r = hooks.act?.(a, hits) ?? {};
    if (hooks.herd) f.herd = hooks.herd();
    if (r.ok === false) return;
    events.push({ beat, type: "act", act: a, hit, why: why ?? undefined, cell, area: a.range > 0 && !why ? [...area.keys()] : [], hits });
    if (a.range > 0) { f.hide = 0; see(); } // ra đòn thì lộ
    if (r.slow) f.foe.slow = true;
    if ((r.cut ?? (a.breaks && hit)) && aim && plan?.intent === "nang") {
      if (f.foe.king) strikes[0].mult /= HEAVY_KING; else { strikes.shift(); aim = null; }
      wasCut = true; events.push({ beat, type: "cut", who: "foe" }); hooks.foeCut?.();
    }
    if (r.over) over = true;
  };

  const canStart = (s: Strike) => { const t = targetCell(); return hexDist(f.foe.cell, t) <= s.reach && (!s.far || clearShot(f.terrain, f.foe.cell, t)); };
  /** Vồ xong thì đứng lại: ngay ô đã nhắm nếu nó trống, không thì ô kề đó gần thú nhất. Nhờ vậy người chỉ đánh được ô kề đánh trả được ngay */
  const land = (cell: number) => {
    const busy = taken("foe"), from = f.foe.cell, free = [cell, ...NEXT[cell]].filter((n) => f.terrain[n] !== "vuc" && !busy.includes(n));
    const to = free.includes(cell) ? cell : free.sort((a, b) => hexDist(a, from) - hexDist(b, from))[0] ?? from;
    if (to !== from) { events.push({ beat, type: "step", who: "foe", from, to, leap: true }); f.foe.cell = to; }
  };
  const foeBeat = () => {
    const s = strikes[0];
    if (s && !aim && beat >= s.at - s.lock + 1) {
      if (beat + s.lock - 1 > BEATS) strikes.shift(); // hết lượt, không kịp ra đòn này
      else if (canStart(s)) {
        s.at = beat + s.lock - 1; // chưa vào tầm, chưa có đường bắn thì đòn trễ theo
        const t = targetCell();
        aim = { cell: t, zone: s.far ? [t] : Array.from({ length: CELLS }, (_, n) => n).filter((n) => hexDist(n, t) <= s.leap && f.terrain[n] !== "vuc") };
        events.push({ beat, type: "aim", zone: aim.zone, at: s.at });
      }
    }
    if (aim && strikes[0]) {
      foeBudget = 0;
      if (beat < strikes[0].at) return;
      const st = strikes.shift()!, t = realCell(), hit = aim.zone.includes(t), zone = aim.zone;
      events.push({ beat, type: "strike", hit, zone, target: f.target, cell: aim.cell, far: st.far });
      if (!st.far) land(aim.cell);
      aim = null;
      const r = hooks.strike?.(st, hit, f.target, !strikes.length) ?? {};
      if (hit && f.target < 0 && queue[0]?.act.k === "thoat") queue[0].left = ESCAPE_BEATS; // trúng đòn lúc đang rời trận: làm lại
      if (r.slow) f.hero.slow = true;
      if (r.cut) { const q = queue[0]; if (q?.act.k === "danh" && q.act.kind === "move") { queue.shift(); events.push({ beat, type: "cut", who: "hero" }); if (hooks.broken?.(q.act)?.over) over = true; } }
      if (r.down && f.target >= 0) { f.pets[f.target].cell = -1; f.target = -1; }
      if (r.over) over = true;
      return;
    }
    // áp sát mục tiêu; thú bắn xa thì giữ khoảng cách và tìm chỗ có đường bắn
    const t = targetCell(), way = plan ? toward(f.terrain, f.foe.cell, t, s?.far ? FOE_KEEP : 1, taken("foe"), s?.far ? (n) => clearShot(f.terrain, n, t) : undefined) : [];
    if (!way.length) { foeBudget = 0; return; }
    foeBudget += f.foe.rate;
    for (const to of way) {
      const w = weight(f.terrain, to, f.foe.slow);
      if (w > foeBudget) break;
      foeBudget -= w; events.push({ beat, type: "step", who: "foe", from: f.foe.cell, to }); f.foe.cell = to;
    }
  };
  const petBeat = (i: number) => {
    const p = f.pets[i];
    if (p.cell < 0) return;
    if (hexDist(p.cell, f.foe.cell) > 1) {
      const to = toward(f.terrain, p.cell, f.foe.cell, 1, taken(i))[0];
      if (to != null && !(f.terrain[to] === "dam" && beat % 2)) { events.push({ beat, type: "step", who: "pet", i, from: p.cell, to }); p.cell = to; }
    }
    // cắn vào các nhịp chia đều trong lượt; chưa tới gần thì để dành
    const due = Math.floor((beat * p.bites) / BEATS) - (p.bites - bites[i]);
    if (due > 0 && bites[i] > 0 && hexDist(p.cell, f.foe.cell) <= PET_LEAP) { bites[i]--; events.push({ beat, type: "bite", i, hit: true }); if (hooks.bite?.(i, true)?.over) over = true; if (hooks.herd) f.herd = hooks.herd(); }
  };

  for (; beat <= BEATS && !over; beat++) {
    const first = f.hero.speed >= f.foe.speed ? [heroBeat, foeBeat] : [foeBeat, heroBeat];
    for (const go of first) if (!over) go();
    for (let i = 0; i < f.pets.length && !over; i++) petBeat(i);
    if (f.hide > 0) f.hide--;
    if (!over && f.guard && hooks.beat?.(f)?.guardOff) f.guard = null;
    if (hooks.hp) events.push({ beat, type: "hp", ...hooks.hp() });
  }
  const rest = queue[0];
  if (!over && rest?.act.k === "danh" && rest.act.kind === "move" && rest.left < rest.act.beats) f.carry = { act: rest.act, left: rest.left }; // sát chiêu vận dở: nối sang lượt sau
  return { field: f, events, over, escaped, cut: wasCut };
}
/** Cảnh trên sân ngay sau nhịp `beat` (0 = đầu lượt): ai đứng đâu, vùng đỏ nào đang hiện, khí huyết ra sao */
export function frameAt(f: Field, events: BeatEvent[], beat: number) {
  let hero = f.hero.cell, foe = f.foe.cell, zones: { zone: number[]; at: number }[] = [], hp: { me: number; foe: number; essence: number; herd?: number[] } | null = null;
  const pets = f.pets.map((p) => p.cell);
  for (const e of events) {
    if (e.beat > beat) break;
    if (e.type === "step") { if (e.who === "hero") hero = e.to; else if (e.who === "foe") foe = e.to; else pets[e.i!] = e.to; }
    else if (e.type === "aim") zones = [{ zone: e.zone, at: e.at }];
    else if (e.type === "strike" && e.beat < beat || e.type === "cut" && e.who === "foe" && !f.foe.king) zones = [];
    else if (e.type === "hp") hp = e;
  }
  return { hero, foe, pets, zones, hp, herd: hp?.herd ?? f.herd };
}
/** Thú vương bị ngắt đòn nặng: không mất đòn, chỉ còn đau bằng đòn thường */
export const HEAVY_KING = 2;
