#!/usr/bin/env node
/**
 * Tạo spritesheet pixel art theo bảng màu thủy mặc — không cần thư viện ngoài.
 *   node tools/gen-sprites.mjs
 * Xuất ra src/assets/sprites/*.png
 *
 * Cách vẽ: ghép các khối (elip, đa giác, nét dày) không khử răng cưa → tự đổ bóng
 * (sáng mép trái/trên, tối mép phải/dưới) → tự viền mực bao quanh.
 * Màu dải lưng / trâm cài vẽ bằng màu giữ chỗ #ff00ff / #aa00aa, game sẽ đổi sang màu lưu phái.
 *
 * Muốn chỉnh dáng: sửa các toạ độ trong POSES / drawCultivator / drawWolf rồi chạy lại.
 * Muốn vẽ tay bằng Aseprite/Pixelorama: mở PNG xuất ra, sửa, lưu đè — giữ nguyên kích thước khung.
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "assets", "sprites");

/* ───────── bảng màu mực ───────── */
const PAL = {
  K: "#17150f", // viền mực
  H: "#26231f", // tóc
  D: "#34302a", // áo tối
  M: "#4d4840", // áo
  L: "#6e675b", // áo sáng
  F: "#ecdcc0", // da
  f: "#c9b597", // da tối
  S: "#ff00ff", // dải lưng (đổi theo lưu phái)
  s: "#aa00aa", // dải lưng tối
  W: "#f3ecdb", // giấy (cổ áo)
  R: "#ad4336", // chu sa
  G: "#4a453e", // lông thú
  g: "#2e2b27", // lông tối
  h: "#6b655b", // lông sáng
  B: "#2f3340", // lông Lôi Quan Lang
  b: "#20232c",
  n: "#454a5c",
  T: "#5b5fc7", // sét / nguyệt quang
  t: "#a9adf0",
  r: "#7e2a20", // chu sa tối
};
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/* ───────── khung vẽ ───────── */
class Frame {
  constructor(w, h) { this.w = w; this.h = h; this.c = Array(w * h).fill(null); this.r = Array(w * h).fill(null); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, col, reg = col) { x = Math.round(x); y = Math.round(y); if (this.in(x, y)) { this.c[y * this.w + x] = col; this.r[y * this.w + x] = reg; } }
  get(x, y) { return this.in(x, y) ? this.c[y * this.w + x] : null; }
  reg(x, y) { return this.in(x, y) ? this.r[y * this.w + x] : null; }
  poly(pts, col, reg = col) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= cy && y1 > cy) || (y1 <= cy && y0 > cy)) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) this.set(x, y, col, reg);
    }
  }
  ellipse(cx, cy, rx, ry, col, reg = col, test = () => true) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 && test(x, y)) this.set(x, y, col, reg);
  }
  /** nét dày từ (x0,y0) → (x1,y1), rộng w0 → w1 (dùng cho tay áo, chân thú) */
  stroke(x0, y0, x1, y1, w0, w1, col, reg = col) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    this.poly([[x0 + nx * w0 / 2, y0 + ny * w0 / 2], [x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [x0 - nx * w0 / 2, y0 - ny * w0 / 2]], col, reg);
  }
  /** đổ bóng theo vùng: mép trái/trên sáng, mép phải/dưới tối */
  shade(reg, light, dark, { top = false } = {}) {
    const copy = this.r.slice();
    const R = (x, y) => (this.in(x, y) ? copy[y * this.w + x] : null);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (R(x, y) !== reg) continue;
      if (dark && (R(x + 1, y) !== reg || R(x, y + 1) !== reg)) this.c[y * this.w + x] = dark;
      else if (light && (R(x - 1, y) !== reg || (top && R(x, y - 1) !== reg))) this.c[y * this.w + x] = light;
    }
  }
  /** viền mực bao ngoài hình */
  outline(col = "K") {
    const filled = this.c.map((v) => v !== null);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (filled[y * this.w + x]) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.in(x + a, y + b) && filled[(y + b) * this.w + x + a]);
      if (n) this.set(x, y, col, "outline");
    }
  }
}

/* ───────── Cổ Sư (32×48, nhìn sang phải) ───────── */
const CW = 32, CH = 48;
const POSES = {
  idle0:   { b: 0, dx: 0, hand: [20, 31], back: [12, 30] },
  idle1:   { b: 1, dx: 0, hand: [20, 32], back: [12, 31] },
  windup:  { b: 0, dx: -1, hand: [12, 23], back: [11, 29] },
  strike:  { b: 0, dx: 1, hand: [29, 19], back: [12, 30], trail: true },
  recover: { b: 0, dx: 0, hand: [24, 27], back: [12, 30] },
  cast0:   { b: 0, dx: 0, hand: [27, 14], back: [12, 30], glow: 1 },
  cast1:   { b: -1, dx: 1, hand: [28, 11], back: [12, 29], glow: 2 },
  hit:     { b: 1, dx: -2, hand: [17, 30], back: [10, 30] },
};
const CULT_FRAMES = ["idle0", "idle1", "windup", "strike", "recover", "cast0", "cast1", "hit"];

function drawCultivator(gender, pose) {
  const f = new Frame(CW, CH);
  const { b, dx } = pose;
  const u = (x) => x + dx; // phần thân trên nghiêng theo dx

  // tay sau (khuất sau thân)
  f.stroke(u(13), 17 + b, pose.back[0] + dx, pose.back[1], 4, 4, "D", "armB");
  // thân áo: vạt trước bên phải, vạt sau loe sang trái
  f.poly([[u(12), 15 + b], [u(20), 15 + b], [22, 40], [24, 46], [6, 46], [9, 40]], "M", "robe");
  // dải lưng
  for (let x = 10; x <= 21; x++) { f.set(x + (dx > 0 ? 1 : 0), 27 + b, "S", "sash"); f.set(x + (dx > 0 ? 1 : 0), 28 + b, "s", "sash"); }
  for (let y = 29 + b; y <= 34 + b; y++) f.set(10, y, y % 2 ? "S" : "s", "sash");
  // tóc dài (nữ) phủ sau lưng
  if (gender === "nu") f.poly([[u(11), 6 + b], [u(14), 6 + b], [u(13), 20 + b], [u(11), 29 + b], [u(9), 27 + b]], "H", "hair");
  // đầu
  f.ellipse(u(16.5), 9 + b, 4.6, 5.1, "F", "skin");
  f.ellipse(u(16.5), 9 + b, 4.6, 5.1, "H", "hair", (x, y) => y <= 6 + b || x <= u(14));
  if (gender === "nam") f.ellipse(u(15.5), 3 + b, 2.4, 1.9, "H", "hair");
  else { f.ellipse(u(14.5), 3.2 + b, 2.1, 1.8, "H", "hair"); f.ellipse(u(18), 3.6 + b, 1.6, 1.4, "H", "hair"); }
  f.set(u(19), 9 + b, "K", "eye");
  // tay trước + bàn tay
  const [hx, hy] = pose.hand;
  f.stroke(u(18), 17 + b, hx + dx * 0.5, hy, 4, 5, "M", "arm");
  f.set(hx + dx * 0.5 + 1, hy + 1, "F", "skin"); f.set(hx + dx * 0.5 + 2, hy + 1, "F", "skin");

  f.shade("robe", "L", "D");
  f.shade("arm", "L", "D", { top: true });
  f.shade("skin", null, "f");
  // cổ áo chữ V (giấy) + nếp áo
  [[14, 15], [15, 16], [16, 17], [17, 16], [18, 15]].forEach(([x, y]) => f.set(u(x), y + b, "W", "collar"));
  for (let y = 31; y <= 44; y++) { if (f.reg(15, y) === "robe") f.set(15, y, "D", "robe"); if (y > 33 && f.reg(19, y) === "robe") f.set(19, y, "L", "robe"); }
  // trâm cài: nam ngang, nữ chéo kèm hạt chu sa
  if (gender === "nam") for (let x = 12; x <= 19; x++) f.set(u(x), 3 + b, f.get(u(x), 3 + b) ? "S" : null, "pin");
  else { f.set(u(19), 2 + b, "S", "pin"); f.set(u(20), 1 + b, "S", "pin"); f.set(u(21), 1 + b, "R", "pin"); }

  f.outline();

  // hiệu ứng (vẽ sau viền, không có viền)
  if (pose.trail) [[22, 25], [24, 23], [26, 22], [21, 27], [23, 25]].forEach(([x, y], i) => f.set(x, y, i % 2 ? "t" : "W", "fx"));
  if (pose.glow) {
    const gx = hx + 1, gy = hy - 2, r = pose.glow + 1;
    for (let a = 0; a < 8; a++) f.set(gx + Math.round(Math.cos(a * 0.8) * r), gy + Math.round(Math.sin(a * 0.8) * r), a % 2 ? "t" : "T", "fx");
    if (pose.glow > 1) [[gx - 1, gy - 4], [gx, gy - 5], [gx + 1, gy - 5], [gx + 2, gy - 4]].forEach(([x, y]) => f.set(x, y, "t", "fx"));
  }
  return f;
}

/* ───────── Cổ Sư nhìn từ sau lưng, bước vào biển hoa (24×40, 4 khung đi bộ) ───────── */
const AW = 24, AH = 40;
// lean: thân lắc nhẹ, step: chân nào bước (-1 trái, 1 phải, 0 chụm), b: nhún
const WALK = [
  { step: -1, b: 0, sw: 2 },
  { step: 0, b: -1, sw: 0 },
  { step: 1, b: 0, sw: -2 },
  { step: 0, b: -1, sw: 0 },
];
function drawWalker(gender, w) {
  const f = new Frame(AW, AH);
  const { step, b, sw } = w;
  // chân: bàn chân lộ dưới vạt áo, chân bước thì lộ cao hơn (đang nhấc)
  // tay (sau thân)
  f.stroke(7, 14 + b, 4.5 + sw * 0.6, 27 + b, 3.5, 4, "M", "arm");
  f.stroke(17, 14 + b, 19.5 - sw * 0.6, 27 + b, 3.5, 4, "M", "arm");
  // thân áo, vạt áo lắc theo bước
  const hem = step * 0.8;
  f.poly([[8, 12 + b], [16, 12 + b], [18 + hem, 30], [19 + hem, 35], [5 + hem, 35], [6 + hem, 30]], "M", "robe");
  // tóc dài (nữ)
  if (gender === "nu") f.poly([[9, 8 + b], [15, 8 + b], [15.5, 20 + b], [12, 25 + b], [8.5, 20 + b]], "H", "hair");
  // đầu (nhìn từ sau: toàn tóc), gáy da
  f.ellipse(12, 7 + b, 4.3, 4.8, "H", "hair");
  if (gender === "nam") { f.ellipse(12, 1.8 + b, 2.2, 1.7, "H", "hair"); for (let x = 9; x <= 15; x++) f.set(x, 2 + b, "W", "pin"); }
  else { f.ellipse(12, 2.4 + b, 2.6, 1.8, "H", "hair"); f.set(15, 1 + b, "R", "pin"); f.set(16, 0 + b, "R", "pin"); }
  if (gender === "nam") { f.set(11, 12 + b, "f", "skin"); f.set(12, 12 + b, "f", "skin"); f.set(13, 12 + b, "f", "skin"); }
  // dải lưng chu sa
  for (let x = 6; x <= 18; x++) for (const y of [22 + b, 23 + b]) if (f.reg(x, y) === "robe") f.set(x, y, y === 22 + b ? "R" : "r", "sash");
  for (let y = 24 + b; y <= 29 + b; y++) f.set(y > 26 + b ? 12 + Math.sign(sw) : 12, y, y % 2 ? "R" : "r", "sash2");
  // bàn chân: chân trụ lộ dưới vạt áo, chân đang nhấc khuất bớt
  const foot = (x, lift) => { for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 2 - lift; dy++) f.set(x + dx, 36 + dy, "D", "foot"); };
  foot(8, step === -1 ? 1 : 0);
  foot(13, step === 1 ? 1 : 0);

  f.shade("robe", "L", "D");
  f.shade("arm", "L", "D", { top: true });
  // nếp áo dọc sống lưng
  for (let y = 14 + b; y <= 21 + b; y++) if (f.reg(12, y) === "robe") f.set(12, y, "D", "robe");
  for (let y = 30; y <= 35; y++) { const x = Math.round(9 + hem); if (f.reg(x, y) === "robe") f.set(x, y, "D", "robe"); }
  f.outline();
  return f;
}

/* ───────── yêu thú sói (48×32, nhìn sang trái) ───────── */
const WW = 48, WH = 32;
const WOLF_FRAMES = ["idle0", "idle1", "lunge", "hit"];

function drawWolf(kind, pose) {
  const thunder = kind === "thunder-wolf";
  const [C, c, l] = thunder ? ["B", "b", "n"] : ["G", "g", "h"];
  const f = new Frame(WW, WH);
  const b = pose === "idle1" ? 1 : 0;
  const dx = pose === "lunge" ? -3 : pose === "hit" ? 2 : 0;
  const headUp = pose === "hit" ? -2 : 0;

  // chân sau, chân trước (vẽ trước thân)
  const legs = pose === "lunge"
    ? [[33, 30, 36, 30], [36, 30, 40, 29], [17, 30, 11, 29], [20, 30, 15, 30]]
    : [[32, 30, 32, 30], [35, 30, 36, 30], [16, 30, 16, 30], [19, 30, 19, 30]];
  legs.forEach(([x0, , x1, y1], i) => f.stroke(x0 + dx, 19 + b, x1 + dx, y1, 2.6, 2, i % 2 ? c : C, "leg"));
  // đuôi
  f.poly([[37 + dx, 13 + b], [46 + dx, 7 + b], [44 + dx, 12 + b], [39 + dx, 17 + b]], C, "fur");
  // thân
  f.ellipse(27 + dx, 16 + b, 12.5, 6.2, C, "fur");
  // đầu (mõm quay trái), tai
  const hy = headUp;
  f.poly([[6 + dx, 16 + hy], [15 + dx, 10 + hy], [21 + dx, 12 + hy], [21 + dx, 19 + b], [13 + dx, 20 + hy], [5 + dx, 18 + hy]], C, "fur");
  f.poly([[14 + dx, 11 + hy], [17 + dx, 4 + hy], [19 + dx, 12 + hy]], C, "fur");
  if (pose === "lunge") f.poly([[5 + dx, 18], [12 + dx, 19], [7 + dx, 22]], c, "jaw"); // há miệng

  f.shade("fur", l, c, { top: true });
  f.shade("leg", null, c);
  f.set(11 + dx, 14 + hy, "R", "eye");
  f.set(7 + dx, 17 + hy, "W", "fang");
  f.outline();

  if (thunder) {
    // vương miện sét trên đầu + vằn sét trên lưng
    [[13, 6], [14, 5], [15, 7], [16, 4], [17, 6], [18, 3], [19, 5]].forEach(([x, y], i) => f.set(x + dx, y + hy, i % 2 ? "t" : "T", "fx"));
    [[24, 12], [25, 13], [24, 14], [25, 15], [31, 11], [32, 12], [31, 13], [32, 14]].forEach(([x, y]) => f.set(x + dx, y + b, "T", "fx"));
  }
  return f;
}

/* ───────── xuất PNG ───────── */
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
function sheet(frames, fw, fh) {
  const w = fw * frames.length, buf = Buffer.alloc(w * fh * 4);
  frames.forEach((fr, i) => {
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const k = fr.get(x, y); if (!k) continue;
      const [r, g, b] = rgb(PAL[k]); const o = (y * w + i * fw + x) * 4;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
  });
  return png(w, fh, buf);
}

mkdirSync(OUT, { recursive: true });
for (const g of ["nam", "nu"]) {
  writeFileSync(join(OUT, `cultivator-${g}.png`), sheet(CULT_FRAMES.map((p) => drawCultivator(g, POSES[p])), CW, CH));
}
for (const g of ["nam", "nu"]) {
  writeFileSync(join(OUT, `walker-${g}.png`), sheet(WALK.map((w) => drawWalker(g, w)), AW, AH));
}
for (const k of ["wolf", "thunder-wolf"]) {
  writeFileSync(join(OUT, `${k}.png`), sheet(WOLF_FRAMES.map((p) => drawWolf(k, p)), WW, WH));
}
console.log(`Đã tạo sprite trong ${OUT}`);
console.log(`Cổ Sư ${CW}×${CH}: ${CULT_FRAMES.join(", ")}`);
console.log(`Đi bộ (sau lưng) ${AW}×${AH}: 4 khung`);
console.log(`Sói ${WW}×${WH}: ${WOLF_FRAMES.join(", ")}`);
