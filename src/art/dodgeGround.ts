/**
 * Sân đấu của trận tự né đòn và trận bàn cờ: phía xa là dải tranh vùng có sẵn (assets/art/strips), mặt đất vẽ bằng code cho khớp màu.
 * Nền vẽ một lần vào canvas riêng; sương, lá, đom đóm bay thì vẽ mỗi khung hình.
 */
import CANH from "../assets/art/board/canh.json";
import canhSrc from "../assets/art/board/canh.webp";
import type { Field } from "../combat/dodge";
import { ZONE_STRIP } from "../data/exploreArt";
import { beastTrait } from "../data/beastTraits";
import type { Terrain } from "../data/hexTerrain";
import { hexGrid } from "../game/hexMap";
import { hexHere } from "../game/worldTravel";
import type { Character, Progress } from "../game/types";

export type GroundId = "co" | "truc" | "nui" | "vach" | "hoang" | "hang";
interface Theme {
  strip: string;
  line: number;                         // chân đất nằm ở phần nào của chiều cao tranh
  far: string; near: string;            // màu đất phía xa / phía gần
  dark: string; light: string;          // vết tối, vết sáng (r, g, b)
  veil: string;                         // phủ lên cảnh xa cho hợp giờ
  grass: string; tufts: number; stones: number; pools: number; leaves: number;
  mote: "la" | "dom" | "bui";
  soil: [number, number];               // dải đất vẽ tay trong tranh (phần chiều cao), dùng làm chất liệu mặt sân
  frame: "canh" | "da";                 // viền khung: cành lá hay mỏm đá
}
const THEMES: Record<GroundId, Theme> = {
  co:    { strip: "tms-ven-trai", line: 0.8, far: "#a3a064", near: "#6e7444", dark: "52, 62, 30", light: "214, 208, 140", veil: "rgba(60, 54, 82, .22)", grass: "#4b5a2c", tufts: 110, stones: 14, pools: 0, leaves: 30, mote: "la", soil: [0.8, 0.9], frame: "canh" },
  truc:  { strip: "tms-rung-truc", line: 0.79, far: "#c4a566", near: "#84713f", dark: "74, 56, 24", light: "240, 214, 150", veil: "rgba(38, 60, 44, .3)", grass: "#5c6430", tufts: 34, stones: 8, pools: 0, leaves: 190, mote: "la", soil: [0.81, 0.97], frame: "canh" },
  nui:   { strip: "tms-dinh-nui", line: 0.8, far: "#aa9c80", near: "#776c58", dark: "56, 48, 38", light: "226, 214, 184", veil: "rgba(50, 62, 84, .24)", grass: "#6a6638", tufts: 40, stones: 42, pools: 0, leaves: 0, mote: "bui", soil: [0.84, 0.98], frame: "da" },
  vach:  { strip: "tms-vach-hau", line: 0.8, far: "#b59a72", near: "#7d694c", dark: "62, 48, 32", light: "236, 216, 174", veil: "rgba(44, 60, 66, .22)", grass: "#5b6636", tufts: 46, stones: 34, pools: 0, leaves: 24, mote: "la", soil: [0.8, 0.842], frame: "canh" },
  hoang: { strip: "tms-lang-coc", line: 0.86, far: "#a59779", near: "#635844", dark: "40, 32, 30", light: "222, 204, 166", veil: "rgba(0, 0, 0, 0)", grass: "#4d4a30", tufts: 90, stones: 20, pools: 5, leaves: 0, mote: "dom", soil: [0.875, 0.99], frame: "canh" },
  hang:  { strip: "tms-khe-da", line: 0.8, far: "#a08a68", near: "#5c5142", dark: "34, 30, 28", light: "240, 220, 178", veil: "rgba(0, 0, 0, 0)", grass: "#4c5140", tufts: 0, stones: 50, pools: 3, leaves: 0, mote: "bui", soil: [0.83, 0.95], frame: "da" },
};

/** Sân theo con thú (sói: gò hoang lúc chạng vạng, dơi: hang) rồi tới địa hình ô đang đứng */
export function groundOf(c: Character, p: Progress, enemyId: string): GroundId {
  const sp = beastTrait(enemyId).species;
  if (sp === "doi") return "hang";
  if (sp === "lang") return "hoang";
  const g = hexGrid(c.regionId), t = g?.terrain[hexHere(c, p)];
  if (t === "rung") return "truc";
  if (t === "nui") return "nui";
  if (t === "dam") return "hoang";
  return t === "dat" || t === "thanh" ? "co" : "vach";
}
export const stripOf = (id: GroundId) => ZONE_STRIP[THEMES[id].strip];

/** Dãy số cố định theo hạt giống: vẽ lại cùng một sân thì ra cùng một hình */
function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
/** Đốm mờ dần ra rìa */
function soft(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, a: number) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  q.addColorStop(0, `rgba(${rgb}, ${a})`); q.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
}
function stone(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: Theme, rand: () => number) {
  soft(g, x + r * 0.15, y + r * 0.42, r * 1.5, r * 0.55, t.dark, 0.5);
  const pts = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, k = r * (0.78 + rand() * 0.34); return [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.66 - r * 0.15] as const; });
  g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
  const q = g.createLinearGradient(x - r, y - r, x + r * 0.6, y + r);
  q.addColorStop(0, `rgb(${t.light})`); q.addColorStop(0.45, t.far); q.addColorStop(1, `rgb(${t.dark})`);
  g.fillStyle = q; g.fill(); g.strokeStyle = `rgba(${t.dark}, .85)`; g.lineWidth = Math.max(1.5, r * 0.09); g.stroke();
  g.beginPath(); g.moveTo(pts[5][0], pts[5][1]); g.lineTo(x + r * 0.1, y - r * 0.1); g.lineTo(pts[1][0], pts[1][1]); g.lineWidth = Math.max(1, r * 0.05); g.stroke();
}

/** Một ô bàn cờ nằm trên mặt đất: tâm, sáu góc, ô kề qua từng cạnh (-1: hết sân) */
export interface Plot { x: number; y: number; corner: Dot[]; side: number[]; land: Terrain }
type Dot = [number, number];
const cells = (plots: Plot[]) => { const way = new Path2D(); for (const p of plots) { p.corner.forEach(([x, y], i) => (i ? way.lineTo(x, y) : way.moveTo(x, y))); way.closePath(); } return way; };
/** Tô một mảng mép nhoè dần: vẽ hình ra ngoài khung, chỉ cho cái bóng rơi vào (Safari không có ctx.filter) */
function feather(g: CanvasRenderingContext2D, way: Path2D, color: string, blur: number) {
  const k = g.getTransform().a, far = g.canvas.width * 3;
  g.save(); g.shadowColor = color; g.shadowBlur = blur * k; g.shadowOffsetX = far; g.translate(-far / k, 0); g.fillStyle = "#000"; g.fill(way, "evenodd"); g.restore();
}

/** Nền tĩnh của sân; `strip`: ảnh dải tranh đã tải xong (null: chưa có, chỉ vẽ đất). `board`: các ô bàn cờ; đá, cỏ, vũng nước, cành lá chỉ nằm ngoài các ô ấy. `wood`: tờ cây đá (SCENERY), có thì đá lớn ở mép lấy hình trong đó */
export function paintGround(id: GroundId, f: Field, scale: number, strip: HTMLImageElement | null, board: Plot[] = [], wood: HTMLImageElement | null = null): HTMLCanvasElement {
  const el = document.createElement("canvas"), t = THEMES[id], rand = rng(id.charCodeAt(0) * 911 + id.length * 77);
  el.width = Math.round(f.w * scale); el.height = Math.round(f.h * scale);
  const g = el.getContext("2d")!;
  g.scale(scale, scale);
  const edge = f.top - 34; // chân cảnh xa
  const wide = Math.max(0, ...(board[0]?.corner.map(([x, y]) => Math.hypot(x - board[0].x, (y - board[0].y) * 1.5)) ?? [])), free = (x: number, y: number, r = 0) => !board.some((p) => Math.hypot(x - p.x, (y - p.y) * 1.5) < wide * 1.05 + r); // chỗ không có ô nào
  // ── mặt đất: xa sáng, gần tối; vệt đất loang ──
  const base = g.createLinearGradient(0, edge, 0, f.h);
  base.addColorStop(0, t.far); base.addColorStop(1, t.near);
  g.fillStyle = base; g.fillRect(0, 0, f.w, f.h);
  if (strip) {
    // trải đất trong tranh thành từng lượt, càng gần càng to, lượt nào cũng lệch và lật khác nhau
    const row = document.createElement("canvas"), q = row.getContext("2d")!, ih = strip.naturalHeight, sw = strip.naturalWidth - 120, sh = (t.soil[1] - t.soil[0]) * ih;
    for (let y = edge - 10, z = 1.5; y < f.h; z = Math.min(3.4, z * 1.13)) {
      const h = Math.max(70, sh * z), wd = sw * (h / sh) * 0.8;
      row.width = Math.ceil(f.w * scale); row.height = Math.ceil(h * scale); q.setTransform(scale, 0, 0, scale, 0, 0);
      for (let x = -rand() * wd, k = 0; x < f.w; x += wd, k++) { q.save(); q.translate(x + (k % 2 ? wd : 0), 0); q.scale(k % 2 ? -1 : 1, 1); q.drawImage(strip, 90, t.soil[0] * ih, sw, sh, 0, 0, wd, h); q.restore(); }
      q.globalCompositeOperation = "destination-in";
      const m = q.createLinearGradient(0, 0, 0, h); m.addColorStop(0, "rgba(0, 0, 0, 0)"); m.addColorStop(0.4, "#000"); m.addColorStop(0.65, "#000"); m.addColorStop(1, "rgba(0, 0, 0, 0)");
      q.fillStyle = m; q.fillRect(0, 0, f.w, h);
      g.globalAlpha = 0.72; g.drawImage(row, 0, y, f.w, h); g.globalAlpha = 1;
      y += h * 0.55;
    }
  }
  // lối mòn uốn từ chân cảnh xa về phía người chơi
  g.lineCap = "round";
  const bend = f.w * (0.12 + rand() * 0.1);
  for (let i = 0; i <= 60; i++) { const u = i / 60, y = edge + (f.h - edge) * u; soft(g, f.w / 2 + Math.sin(u * 4.2 + 0.6) * bend, y, f.w * (0.05 + u * 0.16), 34 + u * 40, t.light, 0.1); }
  soft(g, f.w / 2, (f.top + f.h - f.bottom) / 2, Math.max(f.w, f.h) * 0.5, (f.h - f.top) * 0.42, t.light, 0.24);
  for (let i = 0; i < 90; i++) { const r = 40 + rand() * 130; soft(g, rand() * f.w, edge + rand() * (f.h - edge), r, r * 0.4, rand() < 0.55 ? t.dark : t.light, 0.05 + rand() * 0.13); }
  // nét bút lông ngang theo thế đất
  g.lineCap = "round";
  for (let i = 0; i < 80; i++) {
    const x = rand() * f.w, y = f.top + rand() * (f.h - f.top), l = 30 + rand() * 120;
    g.strokeStyle = `rgba(${rand() < 0.7 ? t.dark : t.light}, ${0.1 + rand() * 0.16})`; g.lineWidth = 1 + rand() * 2.6;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5 + rand() * 12, x + l, y + rand() * 6); g.stroke();
  }
  // vũng nước phản trời
  for (let i = 0; i < (board.length ? 0 : t.pools); i++) { // trên bàn cờ, nước là địa hình thật nên không vẽ vũng trang trí
    const x = rand() * f.w, y = f.top + 60 + rand() * (f.h - f.top - 120), r = 46 + rand() * 70;
    soft(g, x, y, r * 1.5, r * 0.6, t.dark, 0.6);
    g.beginPath(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, q = r * (0.86 + 0.16 * Math.sin(a * 3 + i * 2) + 0.07 * Math.sin(a * 5 + i)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.32); }
    const w = g.createLinearGradient(0, y - r * 0.3, 0, y + r * 0.3); w.addColorStop(0, "rgba(54, 56, 66, .75)"); w.addColorStop(1, "rgba(132, 122, 122, .6)");
    g.fillStyle = w; g.fill();
    g.strokeStyle = "rgba(206, 178, 170, .5)"; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - r * (0.5 - k * 0.12), y - r * 0.12 + k * 7); g.lineTo(x + r * (0.1 + k * 0.14), y - r * 0.12 + k * 7); g.stroke(); }
  }
  // lá rụng
  for (let i = 0; i < t.leaves; i++) {
    g.save(); g.translate(rand() * f.w, f.top + rand() * (f.h - f.top)); g.rotate(rand() * 7);
    g.fillStyle = `rgba(${rand() < 0.5 ? t.dark : t.light}, ${0.3 + rand() * 0.35})`;
    g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -5, 13, 0); g.quadraticCurveTo(0, 5, -13, 0); g.fill(); g.restore();
  }
  // đá nhỏ rải, đá lớn dồn ra hai mép cho lòng sân thoáng
  for (let i = 0; i < t.stones; i++) {
    const rim = i % 3 === 0, y = f.top + rand() * (f.h - f.top), x = rim ? (rand() < 0.5 ? rand() * 34 : f.w - rand() * 34) : rand() * f.w;
    const r = rim ? 22 + rand() * 30 : 4 + rand() * 8; if (free(x, y, r)) { if (rim && wood) paintScenery(g, wood, id, "nui", i, x, y + r * 0.6); else stone(g, x, y, r, t, rand); }
  }
  let cx = 0, cy = 0;
  const tufts = Array.from({ length: t.tufts * 2 }, (_, i) => {
    if (i % 7 === 0) { const side = rand(); cx = side < 0.4 ? rand() * f.w * 0.2 : side < 0.8 ? f.w * (0.8 + rand() * 0.2) : rand() * f.w; cy = f.top + rand() * (f.h - f.top); }
    return [cx + (rand() - 0.5) * 130, Math.max(f.top + 4, cy + (rand() - 0.5) * 60)];
  }).sort((a, b) => a[1] - b[1]);
  for (const [x, y] of tufts) {
    if (!free(x, y)) continue;
    const h = (12 + rand() * 16) * (0.75 + 0.5 * (y / f.h));
    soft(g, x, y, h, h * 0.35, t.dark, 0.35);
    for (let k = -3; k <= 3; k++) {
      g.strokeStyle = k % 2 ? t.grass : `rgba(${t.light}, .55)`; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x + k * 1.8, y); g.quadraticCurveTo(x + k * 3, y - h * 0.6, x + k * 5.5 + 3, y - h * (1 - Math.abs(k) * 0.13)); g.stroke();
    }
  }
  // ── cảnh xa: dải tranh lặp ngang, chân đất trùng mép sân rồi tan vào nền ──
  if (strip) {
    const h = f.top / t.line, wd = (h * strip.naturalWidth) / strip.naturalHeight, far = document.createElement("canvas");
    far.width = el.width; far.height = Math.round(h * scale);
    const q = far.getContext("2d")!;
    q.scale(scale, scale);
    for (let x = (f.w - wd) / 2 - Math.ceil((f.w - wd) / 2 / wd) * wd; x < f.w; x += wd) q.drawImage(strip, x, 0, wd + 1, h);
    q.fillStyle = t.veil; q.fillRect(0, 0, f.w, h);
    q.globalCompositeOperation = "destination-in";
    const m = q.createLinearGradient(0, 0, 0, h);
    m.addColorStop(0, "#000"); m.addColorStop(t.line - 0.02, "#000"); m.addColorStop(1, "rgba(0, 0, 0, 0)");
    q.fillStyle = m; q.fillRect(0, 0, f.w, h);
    g.drawImage(far, 0, 0, f.w, h);
  }
  // ── viền khung: cành lá / mỏm đá tối ở sát mắt, cho sân có chiều sâu ──
  // vẽ cả viền ra lớp riêng rồi mới làm nhoè MỘT lần: đặt filter cho từng nét thì mất nửa giây
  const rim = document.createElement("canvas"), b = rim.getContext("2d")!;
  rim.width = el.width; rim.height = el.height; b.scale(scale, scale);
  if (!board.length || t.frame === "canh") for (const side of [0, 1]) for (const y0 of [f.top + (f.h - f.top) * 0.12, f.top + (f.h - f.top) * 0.55, f.h - 30]) { // quanh bàn cờ hẹp, không đủ chỗ cho mỏm đá
    b.save(); b.translate(side ? f.w : 0, y0 + rand() * 60); b.scale(side ? -1 : 1, 1);
    b.fillStyle = `rgba(${t.dark}, .9)`; b.strokeStyle = `rgba(${t.dark}, .9)`;
    if (t.frame === "da") { const q = b.createLinearGradient(0, 0, 96, -60); q.addColorStop(0, `rgba(${t.dark}, .95)`); q.addColorStop(1, t.near); b.fillStyle = q; b.beginPath(); b.moveTo(-10, -120 - rand() * 60); for (let i = 1; i < 6; i++) b.lineTo(14 + Math.sin((i / 6) * Math.PI) * (50 + rand() * 34), -120 + i * 40 + rand() * 14); b.lineTo(-10, 140); b.fill(); b.lineWidth = 3; b.stroke(); }
    else for (let n = 0; n < 4; n++) {
      const a = -0.75 + n * 0.42 + rand() * 0.2, l = 90 + rand() * 70;
      b.lineWidth = 4; b.beginPath(); b.moveTo(-10, 0); b.quadraticCurveTo(l * 0.5, Math.sin(a) * l * 0.3, Math.cos(a) * l, Math.sin(a) * l); b.stroke();
      for (let k = 2; k < 9; k++) { const u = k / 8; for (const d of [-1, 1]) { b.save(); b.translate(Math.cos(a) * l * u, Math.sin(a) * l * (0.6 * u * u + 0.4 * u)); b.rotate(a + d * (0.6 + rand() * 0.4)); b.beginPath(); b.moveTo(0, 0); b.quadraticCurveTo(18, -7, 38, 0); b.quadraticCurveTo(18, 7, 0, 0); b.fill(); b.restore(); } }
    }
    b.restore();
  }
  if (board.length) { b.globalCompositeOperation = "destination-out"; feather(b, cells(board), "#000", 26); feather(b, cells(board), "#000", 8); }
  g.save(); g.filter = "blur(1.5px)"; g.drawImage(rim, 0, 0, f.w, f.h); g.restore();
  if (id === "hang") { const q = g.createLinearGradient(0, edge - 40, 0, edge + 120); q.addColorStop(0, "rgba(34, 28, 30, 0)"); q.addColorStop(1, "rgba(34, 28, 30, .34)"); g.fillStyle = q; g.fillRect(0, edge - 40, f.w, f.h - edge + 40); } // tranh hang có vệt nắng gắt, dịu lại cho rõ nhân vật
  // ── tối dần bốn góc ──
  const v = g.createRadialGradient(f.w / 2, f.h * 0.52, Math.min(f.w, f.h) * 0.42, f.w / 2, f.h * 0.52, Math.hypot(f.w, f.h) * 0.56);
  v.addColorStop(0, "rgba(16, 13, 18, 0)"); v.addColorStop(1, `rgba(16, 13, 18, ${board.length ? 0.4 : 0.62})`);
  g.fillStyle = v; g.fillRect(0, 0, f.w, f.h);
  if (board.length) paintBoard(g, t, board);
  return el;
}

const hash = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
/** Bờ ngoài của các ô thoả `inside`, mỗi cụm một vòng khép kín */
function shores(board: Plot[], inside: (p: Plot) => boolean): Dot[][] {
  const edges = board.flatMap((p) => (inside(p) ? p.side.flatMap((m, i): [Dot, Dot][] => (m >= 0 && inside(board[m]) ? [] : [[p.corner[i], p.corner[(i + 1) % 6]]])) : [])), out: Dot[][] = [];
  while (edges.length) {
    const loop = [edges.pop()!];
    for (;;) { const [x, y] = loop[loop.length - 1][1], k = edges.findIndex(([a]) => Math.hypot(a[0] - x, a[1] - y) < 1); if (k < 0) break; loop.push(edges.splice(k, 1)[0]); }
    out.push(loop.map(([a]) => a));
  }
  return out;
}
const shake = ([x, y]: Dot, i: number, much: number): Dot => [x + (hash(i * 3 + x) - 0.5) * much, y + (hash(i * 5 + y) - 0.5) * much * 0.6];
/** Bờ tròn (đầm): nét cong đi qua giữa các cạnh */
function curl(loops: Dot[][], much: number) {
  const way = new Path2D(), half = (a: Dot, b: Dot): Dot => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (const loop of loops) { const q = loop.map((v, i) => shake(v, i, much)), n = q.length; way.moveTo(...half(q[n - 1], q[0])); q.forEach((v, i) => way.quadraticCurveTo(...v, ...half(v, q[(i + 1) % n]))); way.closePath(); }
  return way;
}
/** Bờ nham nhở (vực): mỗi cạnh gãy làm ba khúc */
function crag(loops: Dot[][], much: number) {
  const way = new Path2D();
  for (const loop of loops) { loop.flatMap(([x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return [0, 1, 2].map((k) => shake([x + ((u - x) * k) / 3, y + ((v - y) * k) / 3], i * 3 + k, much)); }).forEach((v, i) => (i ? way.lineTo(...v) : way.moveTo(...v))); way.closePath(); }
  return way;
}
/** Hình bàn cờ trên đất, số TỰ ĐẶT. clear: khoảng đất trống sáng lên bấy nhiêu, mép ngoài và mép trong · foot: chân cảnh xa đổ bóng xuống · ink, rim: nét mực kẻ ô và nét sáng viền dưới nó */
const BOARD = { clear: [0.2, 0.17], foot: 0.46, ink: 0.56, rim: 0.36, line: 1.2, pit: 15, water: ["#3f5c60", "#6d9296"] };
/** Bàn cờ nằm ngay trên mặt đất: khoảng đất trống hơi sáng, mép tan vào cảnh; ô kẻ bằng nét mực mảnh; đầm, vực là vũng nước và hố thật */
function paintBoard(g: CanvasRenderingContext2D, t: Theme, board: Plot[]) {
  const of = (land: Terrain) => board.filter((p) => p.land === land), all = cells(board), swamp = of("dam"), wet = "rgba(236, 246, 244, ";
  g.lineCap = g.lineJoin = "round";
  feather(g, all, `rgba(${t.light}, ${BOARD.clear[0]})`, 60); feather(g, all, `rgba(${t.light}, ${BOARD.clear[1]})`, 22);
  // chân cảnh xa đổ bóng xuống, cho đất và tranh không cắt nhau thành một vạch
  const top = Math.min(...board.map((p) => p.y)), foot = g.createLinearGradient(0, top - 34, 0, top + 46);
  foot.addColorStop(0, `rgba(${t.dark}, 0)`); foot.addColorStop(0.3, `rgba(${t.dark}, ${BOARD.foot})`); foot.addColorStop(1, `rgba(${t.dark}, 0)`);
  g.fillStyle = foot; g.fillRect(0, top - 34, g.canvas.width / g.getTransform().a, 80);
  feather(g, cells(of("rung")), `${t.grass}a6`, 16); feather(g, cells(of("nui")), `rgba(${t.dark}, .5)`, 16);
  // thớ đất
  board.forEach((p, n) => {
    for (let i = 0; i < 3; i++) {
      const x = p.x + (hash(n * 3 + i) - 0.7) * 50, y = p.y + (hash(n * 5 + i) - 0.5) * 30, l = 12 + hash(n + i * 7) * 26;
      g.strokeStyle = `rgba(${i ? t.dark : t.light}, ${0.07 + hash(n * 7 + i) * 0.13})`; g.lineWidth = 0.8 + hash(n + i) * 1.1;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.4, y - 0.9, x + l, y + 0.7); g.stroke();
    }
  });
  if (swamp.length) {
    // đầm: bờ ẩm tối, nước đục, bóng của bờ phía xa, gợn sáng, lau sậy
    const pool = curl(shores(board, (p) => p.land === "dam"), 7);
    feather(g, pool, `rgba(${t.dark}, .85)`, 16);
    g.save(); g.clip(pool, "evenodd");
    g.fillStyle = BOARD.water[0]; g.fill(pool, "evenodd"); g.translate(0, 5); g.fillStyle = BOARD.water[1]; g.fill(pool, "evenodd"); g.translate(0, -5);
    g.globalAlpha = 0.16; g.fillStyle = t.near; g.fill(pool, "evenodd"); g.globalAlpha = 1;
    for (const p of swamp) {
      soft(g, p.x + 4, p.y + 7, 30, 11, "214, 232, 228", 0.34); g.strokeStyle = `${wet}.5)`; g.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { const x = p.x - 16 + hash(p.x + i) * 16, y = p.y - 7 + i * 8, l = 9 + hash(p.y + i) * 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 2.4, x + l, y); g.stroke(); }
    }
    g.restore(); g.strokeStyle = `${wet}.26)`; g.lineWidth = 1; g.stroke(cells(swamp));
    for (const p of swamp) p.side.forEach((m, i) => {
      if ((m >= 0 && board[m].land === "dam") || hash(p.x * 3 + i) < 0.45) return;
      const [a, b] = [p.corner[i], p.corner[(i + 1) % 6]], x = (a[0] + b[0]) / 2 + (hash(p.x + i) - 0.5) * 16, y = (a[1] + b[1]) / 2 + 2, h = 9 + hash(p.y + i) * 8;
      for (let k = -1; k <= 1; k++) { g.strokeStyle = k ? t.grass : `rgba(${t.light}, .7)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + k * 2, y); g.quadraticCurveTo(x + k * 2.6, y - h * 0.6, x + k * 5 + 2, y - h * (k ? 0.85 : 1)); g.stroke(); }
    });
  }
  if (of("vuc").length) {
    // vực: nhìn chếch nên thấy vách phía xa tối dần, dưới là không đáy
    const pit = crag(shores(board, (p) => p.land === "vuc"), 7), deep = 5;
    feather(g, pit, `rgba(${t.dark}, .9)`, 14);
    g.save(); g.clip(pit, "evenodd"); g.fillStyle = t.near; g.fill(pit, "evenodd");
    for (let i = 1; i <= deep; i++) { g.translate(0, BOARD.pit / deep); g.fillStyle = `rgba(11, 8, 12, ${i < deep ? 0.34 : 1})`; g.fill(pit, "evenodd"); }
    g.restore(); g.strokeStyle = "rgba(20, 15, 14, .8)"; g.lineWidth = 1.6; g.stroke(pit);
  }
  const net = cells(board.filter((p) => p.land !== "vuc" && p.land !== "dam")); g.lineWidth = BOARD.line;
  g.save(); g.translate(0, 1.3); g.strokeStyle = `rgba(${t.light}, ${BOARD.rim})`; g.stroke(net); g.restore();
  g.strokeStyle = `rgba(${t.dark}, ${BOARD.ink})`; g.stroke(net);
}

/** Tờ cây và đá của sân bàn cờ: cắt từ chính các dải tranh nền bằng tools/cat-canh.py, mỗi sân một bộ */
export const SCENERY = canhSrc;
/** Cây, đá trên ô, theo đơn vị sân (số TỰ ĐẶT): khung vẽ rộng `w`, cao `up` trên tâm ô; chân thấp hơn tâm `foot`; mỗi ô to nhỏ khác nhau trong khoảng `size`, lệch ngang tới `drift`; mờ đi `fade` khi che ai đó */
export const WOOD = { w: 88, up: 62, foot: 7, size: [0.94, 1.08], drift: 3, fade: 0.55 };
/** Khóm cây (rừng) hay mỏm đá (núi) của ô thứ `n`, chân ở (x, y); hình, chiều quay, cỡ lấy theo số ô nên vẽ lại vẫn y nguyên */
export function paintScenery(g: CanvasRenderingContext2D, sheet: HTMLImageElement, id: GroundId, land: "rung" | "nui", n: number, x: number, y: number) {
  const set = CANH[id][land], [sx, sy, w, h] = set[Math.floor(hash(n * 7 + 3) * set.length)], [low, high] = WOOD.size, k = (low + hash(n * 11) * (high - low)) / CANH.PU;
  g.save(); g.translate(x + (hash(n * 13) * 2 - 1) * WOOD.drift, y); g.scale(hash(n * 17) < 0.5 ? -k : k, k); g.drawImage(sheet, sx, sy, w, h, -w / 2, -h, w, h); g.restore();
}

/** Lá bay, đom đóm, bụi: vị trí tính thẳng từ thời gian nên không phải giữ trạng thái */
export function drawMotes(g: CanvasRenderingContext2D, id: GroundId, f: Field, time: number) {
  const m = THEMES[id].mote, wrap = (v: number, n: number) => ((v % n) + n) % n;
  for (let i = 0; i < 20; i++) {
    const a = i * 137.5, sp = 14 + (i % 5) * 7;
    const x = wrap(a * 5.3 + time * sp * (m === "dom" ? 0.35 : 1.5) + Math.sin(time * 0.8 + a) * 24, f.w + 40) - 20;
    const y = wrap(a * 9.1 + time * sp * (m === "la" ? 1.6 : -0.3) + Math.cos(time * 0.6 + a) * 18, f.h + 40) - 20;
    if (m === "la") {
      g.save(); g.translate(x, y); g.rotate(time * 1.4 + a); g.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + a)));
      g.fillStyle = i % 3 ? "rgba(122, 138, 66, .75)" : "rgba(206, 150, 66, .8)";
      g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(0, -5, 10, 0); g.quadraticCurveTo(0, 5, -10, 0); g.fill(); g.restore();
    } else {
      const on = 0.35 + 0.65 * Math.max(0, Math.sin(time * 1.7 + a));
      g.fillStyle = m === "dom" ? `rgba(226, 240, 150, ${0.2 * on})` : "rgba(250, 240, 214, .1)"; g.beginPath(); g.arc(x, y, m === "dom" ? 11 : 7, 0, 7); g.fill();
      g.fillStyle = m === "dom" ? `rgba(246, 252, 200, ${on})` : "rgba(250, 240, 214, .5)"; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill();
    }
  }
}
