/**
 * Hiệu ứng đòn đánh, sát chiêu của trận tự né đòn, vẽ bằng code trên canvas. Chỉ để nhìn, không đụng luật trận.
 * Mỗi lưu phái thuộc một kiểu (nguyệt nhận, sao, nước, lửa, sét…): cùng kiểu thì cùng hình đạn, cùng hiệu ứng trúng (bộ Vân Đài, inkVfx.ts).
 * Mọi hiệu ứng đi theo đường đánh: `launch` lúc rời tay (từ đầu ngón tay của tư thế, dodgePose.ts) → đạn bay → `burst` văng tiếp theo cùng hướng.
 * Sát chiêu: trận đồ dưới chân + tên chiêu + đạn lớn có đuôi + nổ lớn; hộ thể, hồi phục, chiêu hỏng có hình riêng.
 */
import type { Actor, Cue, Shot } from "../combat/dodge";
import type { Stance } from "./dodgePose";
import { beastTrait } from "../data/beastTraits";
import { createBeastFx } from "./beastFx";
import { createRich } from "./dodgeRich";
import { puff } from "./smoke";
import type { MoveIcon } from "./moveIcons";
import type { FxLevel } from "../game/fxLevel";
import { PATHS, type PathId } from "../data/paths";
import { BLADE_TILT, boltPath, drawCircle, drawGlitch, drawMotif, drawSpell, type Spell, type SpellKind } from "./inkVfx";

export type Look = "trang" | "sao" | "nuoc" | "bang" | "lua" | "set" | "la" | "thuong" | "quyen" | "gio" | "khoi" | "nut";
const LOOK: Partial<Record<PathId, Look>> = {
  nguyet: "trang", kim: "trang", kiem: "trang", dao: "trang", binh: "thuong", cot: "thuong", tinh: "sao", quang: "sao", tin: "sao", vandao: "sao",
  thuy: "nuoc", bang: "bang", viem: "lua", luyen: "lua", loi: "set", moc: "la", doc: "la", bien: "la", thuc: "la",
  huyet: "nut", hon: "nut", anh: "nut", am: "nut",
  luc: "quyen", tho: "quyen", nhan: "quyen", phong: "gio", van: "gio", khi: "gio",
}; // còn lại (mộng, nô, trí, trụ, vũ, thâu): trận đồ
export const lookOf = (p: PathId | null): Look => (p ? LOOK[p] ?? "khoi" : "quyen");
/** Màu sáng của lưu phái: màu gốc trong PATHS là màu mực, trên sân cần rực hơn */
const GLOW: Record<Look, string> = { trang: "168, 190, 255", sao: "255, 226, 130", nuoc: "120, 200, 255", bang: "190, 240, 255", lua: "255, 140, 50", set: "176, 196, 255", la: "150, 226, 96", thuong: "240, 226, 190", quyen: "255, 190, 110", gio: "170, 240, 220", khoi: "196, 130, 240", nut: "190, 110, 255" };
const RGB: Partial<Record<PathId, string>> = { nguyet: "110, 250, 245", huyet: "255, 60, 60", loi: "176, 130, 255", kim: "255, 214, 110", doc: "170, 220, 60", dao: "255, 150, 120" };
export const glowOf = (p: PathId | null) => (p && RGB[p]) || GLOW[lookOf(p)];
const inkOf = (p: PathId | null) => (p ? PATHS[p].color : "#6b4a2c");

/** Hiệu ứng trúng đòn: [đòn thường, sát chiêu] */
const SPELL: Record<Look, [SpellKind, SpellKind]> = { trang: ["chem", "chem"], gio: ["chem", "chem"], nuoc: ["chem", "chem"], bang: ["chan", "chan"], thuong: ["chan", "chan"], quyen: ["chan", "chan"], sao: ["cot", "cot"], lua: ["lua", "no"], set: ["set", "set"], la: ["sen", "sen"], khoi: ["tran", "tran"], nut: ["nut", "nut"] };
/** Họa tiết vốn đúng màu lưu phái thì giữ màu gốc, còn lại nhuộm */
const NATIVE = new Set<PathId>(["nguyet", "luc", "viem", "luyen", "loi", "moc", "quang", "huyet"]);
const tintOf = (p: PathId | null) => (!p || NATIVE.has(p) ? null : glowOf(p));
export interface Bit { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; r: number; rgb: string; shape: "dom" | "tia" | "la" | "manh" | "khoi"; a: number }
export interface Ring { x: number; y: number; t: number; life: number; r: number; w: number; rgb: string; flat: number; a?: number }
/**
 * Hiệu ứng chạy dọc đường đánh, từ (x, y) theo hướng `a`, dài `len`: tia · xich (sét nối) · song (sóng nước) · xoan (gió, lá xoắn) · an (chuỗi ấn) ·
 * ngoam (hai hàm răng khép lại) · xuyen (vệt xuyên qua mục tiêu) · quyen (kình lực loe ra) · vung (vệt tay quét) · gai (gai mọc dọc đất) · nut (đất nứt, vẽ dưới chân)
 */
export type JetKind = "ngoam" | "tia" | "xich" | "song" | "xoan" | "an" | "xuyen" | "quyen" | "vung" | "gai" | "nut";
interface Jet { kind: JetKind; x: number; y: number; a: number; len: number; t: number; life: number; rgb: string; m: number; bolt?: Float32Array }
interface Slash { x: number; y: number; t: number; a: number; len: number; rgb: string; claw: boolean }
interface Seal { t: number; rgb: string; name: string; fail: boolean; ink: string; tint: string | null }
/** Đòn bay bằng chính họa tiết: lưỡi nguyệt nhận, cầu lửa, sen, trận đồ */
const FLY: Partial<Record<Look, SpellKind>> = { trang: "chem", gio: "chem", nuoc: "chem", lua: "no", la: "sen", khoi: "tran" };
const JET_SPEED = 1300;   // đầu hiệu ứng chạy dọc đường đánh, nhanh hơn đạn một chút
const GLITCH_R = 130;     // vết nứt, trận đồ lớn cỡ này thì xé màn hình
const MAX_BITS = 320;
const SEAL_LIFE = 1.15;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

/** Đốm sáng vẽ sẵn theo màu: rẻ hơn nhiều so với shadowBlur hay tạo gradient mỗi khung hình */
const glows: Record<string, HTMLCanvasElement> = {};
export function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) {
  let el = glows[rgb];
  if (!el) {
    el = glows[rgb] = document.createElement("canvas"); el.width = el.height = 64;
    const c = el.getContext("2d")!, q = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, `rgba(${rgb}, 1)`); q.addColorStop(0.35, `rgba(${rgb}, .45)`); q.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = q; c.fillRect(0, 0, 64, 64);
  }
  if (a <= 0.01) return;
  const old = g.globalAlpha; g.globalAlpha = old * Math.min(1, a); g.drawImage(el, x - r, y - r, r * 2, r * 2); g.globalAlpha = old;
}

/** Lưỡi liềm thon hai đầu, tâm ở gốc, từ góc `a0` tới `a1`, dày nhất `w` ở giữa */
export function crescent(g: CanvasRenderingContext2D, r: number, a0: number, a1: number, w: number) {
  g.beginPath();
  for (let i = 0; i <= 16; i++) { const a = a0 + ((a1 - a0) * i) / 16; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let i = 16; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / 16, q = r - w * Math.sin((Math.PI * i) / 16); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  g.fill();
}
/** Bộ đồ nghề chung, để hiệu ứng dã thú (beastFx.ts) dùng cùng kho hạt, vòng, vệt */
export interface FxTools {
  bit: (b: Partial<Bit> & { x: number; y: number }) => void;
  cone: (x: number, y: number, ang: number, open: number, n: number, sp: number, o: Partial<Bit>) => void;
  jet: (kind: JetKind, x: number, y: number, a: number, len: number, life: number, rgb: string, m?: number, t?: number) => void;
  jolt: (power: number, stop: number) => void;
  glow: (g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) => void;
  rings: Ring[];
}
/** Vẽ một hiệu ứng dọc đường đánh. Gai, đất nứt vẽ theo toạ độ sân (gai luôn chĩa lên), còn lại vẽ trong hệ đã xoay theo hướng đánh */
function drawJet(g: CanvasRenderingContext2D, j: Jet) {
  if (j.t <= 0) return;
  const { sin, cos } = Math, k = j.t / j.life, fade = Math.min(1, (1 - k) * 2.6), head = Math.min(j.len, j.t * JET_SPEED), m = j.m;
  const col = (a: number) => `rgba(${j.rgb}, ${a * fade})`, white = (a: number) => `rgba(255, 255, 248, ${a * fade})`;
  const noise = (i: number) => { const v = sin(i * 127.1 + j.x) * 43758.5; return v - Math.floor(v); };
  g.save(); g.translate(j.x, j.y); g.lineCap = g.lineJoin = "round";
  if (j.kind === "gai") {
    const step = 30 * m;
    for (let s = step, i = 0; s <= head; s += step, i++) for (const side of [-1, 1]) {
      const age = ease((j.t - s / JET_SPEED) * 7), o = side * (8 + 14 * noise(i + side)) * m, h = (34 + 40 * noise(i * 3 + side) + 26 * (s / j.len)) * m * age * (0.4 + 0.6 * fade), wd = h * 0.2;
      const x = cos(j.a) * s - sin(j.a) * o, y = sin(j.a) * s + cos(j.a) * o, tx = x + cos(j.a) * h * 0.55, ty = y - h * 0.85 + sin(j.a) * h * 0.25;
      g.fillStyle = col(0.9); g.beginPath(); g.moveTo(x - wd, y); g.lineTo(tx, ty); g.lineTo(x + wd, y + 3); g.fill();
      g.fillStyle = white(0.85); g.beginPath(); g.moveTo(x - wd, y); g.lineTo(tx, ty); g.lineTo(x - wd * 0.1, y + 2); g.fill();
      g.strokeStyle = `rgba(30, 34, 48, ${0.6 * fade})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - wd, y); g.lineTo(tx, ty); g.lineTo(x + wd, y + 3); g.stroke();
    }
    g.restore(); return;
  }
  g.rotate(j.a);
  if (j.kind === "nut") {
    const crack = (w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); for (let s = 24, i = 0; s <= head; s += 24, i++) { const y = (noise(i) - 0.5) * 34 * m; g.lineTo(s, y); if (i % 2) { const b = (noise(i + 9) - 0.5) * 120 * m; g.lineTo(s + 26, y + b); g.moveTo(s, y); } } g.stroke(); };
    crack(15 * m, `rgba(24, 16, 16, ${0.6 * fade})`); crack(7 * m, col(0.9)); crack(2.4 * m, white(0.9)); g.restore(); return;
  }
  const line = (w: number, c: string) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  g.globalCompositeOperation = j.kind === "xich" ? "lighter" : "source-over"; // cộng sáng trên sân nhạt thì bạc hết màu
  if (j.kind === "tia") {
    for (const [w, c] of [[26, col(0.35)], [13, col(0.8)], [5, white(1)]] as const) { const q = w * m * fade; g.fillStyle = c; g.beginPath(); g.moveTo(0, -q * 0.25); g.lineTo(head, -q); g.quadraticCurveTo(head + q * 1.6, 0, head, q); g.lineTo(0, q * 0.25); g.fill(); }
    for (let i = 0; i < 7; i++) { const s = ((noise(i) + j.t * 2.4) % 1) * head, y = (noise(i + 20) - 0.5) * 60 * m; g.beginPath(); g.moveTo(s, y); g.lineTo(s + 34, y); line(2, col(0.8)); }
  } else if (j.kind === "xich") {
    const p = j.bolt!, z = head / j.len;
    for (const s of [0, 1]) { g.beginPath(); for (let i = 0; i < 130; i += 2) if (p[i] <= j.len * z) g.lineTo(p[i], p[i + 1] + sin(i * 3 + j.t * 60) * 4 + s * sin(i * 0.19 + j.x) * 20); line((s ? 5 : 11) * m, col(0.8)); line((s ? 1.5 : 3.5) * m, white(0.95)); }
  } else if (j.kind === "song") {
    for (let i = 0; i < 4; i++) {
      const x = head - i * 44 * m, h = (58 - i * 8) * m; if (x < 0) continue;
      g.beginPath(); g.moveTo(x - 34 * m, -h); g.quadraticCurveTo(x + 44 * m, 0, x - 34 * m, h); g.quadraticCurveTo(x + 8 * m, 0, x - 34 * m, -h); g.fillStyle = col(0.7 - i * 0.14); g.fill(); line(i ? 2 : 4, white(0.95 - i * 0.2));
      for (let q = 0; q < 6 && !i; q++) { g.beginPath(); g.arc(x - 10 + noise(q) * 30, (noise(q + 5) - 0.5) * h * 2, 3 + noise(q + 9) * 4, 0, 7); g.fillStyle = white(0.9); g.fill(); }
    }
  } else if (j.kind === "xoan") {
    for (const s of [0, 2.1, 4.2]) { g.beginPath(); for (let x = Math.max(0, head - 330 * m); x <= head; x += 10) g.lineTo(x, sin(x * 0.034 - j.t * 24 + s) * (8 + 26 * m * Math.min(1, x / 90))); line(6 * m, col(0.4)); line(2.2 * m, white(0.8)); }
  } else if (j.kind === "an") {
    for (let s = 46 * m, i = 0; s <= head; s += 74 * m, i++) { g.save(); g.translate(s, 0); g.scale(0.5, 1); drawCircle(g, 30 * m * ease((j.t - s / JET_SPEED) * 6) + 6, j.rgb, fade, j.t * (i % 2 ? 4 : -4)); g.restore(); } // vòng ấn dựng đứng, vuông góc với đường đánh
  } else if (j.kind === "xuyen") {
    for (let i = 0; i < 9; i++) { const o = (noise(i) - 0.5) * 74 * m, x = -j.len * 0.35 + ease(k * 2) * j.len * (0.7 + noise(i + 3) * 0.6), l = (60 + 90 * noise(i + 7)) * m * fade; g.beginPath(); g.moveTo(x - l, o); g.lineTo(x, o * 0.8 - 3 * m); g.lineTo(x + 12 * m, o * 0.8); g.lineTo(x, o * 0.8 + 3 * m); g.fillStyle = i % 2 ? white(0.95) : col(0.95); g.fill(); }
  } else if (j.kind === "quyen") {
    // kình lực: ba lớp khí nén lao thẳng tới, lớp sau nhỏ hơn lớp trước
    for (let i = 0; i < 3; i++) { const q = ease(k * 2.2 - i * 0.16), rr = (62 - i * 15) * m * (0.45 + 0.55 * q); if (q <= 0) continue; g.save(); g.translate(j.len * q * (1 - i * 0.24) - rr * 0.7, 0); g.fillStyle = col(0.9 - i * 0.2); crescent(g, rr, -1.25, 1.25, 15 * m * fade); g.fillStyle = white(0.9); crescent(g, rr, -1, 1, 5 * m * fade); g.restore(); }
  } else if (j.kind === "ngoam") {
    // hai hàm răng khép vào nhau ở giữa rồi tan
    const open = (1 - ease(k * 3)) * j.len * 0.7;
    for (const s of [-1, 1]) {
      g.save(); g.scale(1, s); g.translate(0, open); g.beginPath(); g.moveTo(-j.len * 0.6, j.len * 0.12);
      for (let i = 0; i < 6; i++) { const x = -j.len * 0.6 + (i + 0.5) * j.len * 0.2; g.lineTo(x, -j.len * (i % 5 ? 0.1 : 0.3)); g.lineTo(x + j.len * 0.1, j.len * 0.12); }
      g.quadraticCurveTo(0, j.len * 0.5, -j.len * 0.6, j.len * 0.12); g.fillStyle = white(0.95); g.fill(); line(3.5, col(1)); g.restore();
    }
  } else {
    // vung: vệt tay quét ngang trước mặt, tâm là vai
    const end = -1.35 + 2.7 * ease(k * 3.4), r = j.len;
    g.fillStyle = col(0.85); crescent(g, r, -1.35, end, r * 0.34 * m * fade); g.fillStyle = white(0.95); crescent(g, r, -1.2, end, r * 0.12 * m * fade);
  }
  g.restore();
}

export function createFx(calm: boolean, level: FxLevel = "tat") {
  const bits: Bit[] = [], rings: Ring[] = [], slashes: Slash[] = [], spells: Spell[] = [], jets: Jet[] = [], scars: { x: number; y: number; r: number; t: number; rgb: string }[] = [];
  let seal: Seal | null = null, shake = 0, freeze = 0, flash = 0, flashRgb = "255, 255, 255", foeFlash = 0, heal = 0, knock = 0, knockA = 0;
  const bit = (b: Partial<Bit> & { x: number; y: number }) => { if (bits.length < MAX_BITS) bits.push({ vx: 0, vy: 0, g: 0, t: 0, life: 0.5, r: 4, rgb: "255, 255, 255", shape: "dom", a: rnd(0, 7), ...b }); };
  const spray = (x: number, y: number, n: number, sp: number, o: Partial<Bit>) => { for (let i = 0; i < n; i++) { const a = rnd(0, 7), v = sp * rnd(0.3, 1); bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ...o, life: (o.life ?? 0.5) * rnd(0.6, 1.2), r: (o.r ?? 4) * rnd(0.6, 1.3) }); } };
  /** Hạt văng thành chùm quanh hướng `ang`, loe `open` rad mỗi bên */
  const cone = (x: number, y: number, ang: number, open: number, n: number, sp: number, o: Partial<Bit>) => { for (let i = 0; i < n; i++) { const a = ang + rnd(-open, open), v = sp * rnd(0.35, 1); bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, ...o, life: (o.life ?? 0.5) * rnd(0.6, 1.2), r: (o.r ?? 4) * rnd(0.6, 1.3) }); } };
  const jet = (kind: JetKind, x: number, y: number, a: number, len: number, life: number, rgb: string, m = 1, t = 0) => { jets.push({ kind, x, y, a, len, life, rgb, m, t, bolt: kind === "xich" ? boltPath(len) : undefined }); };
  const jolt = (power: number, stop: number) => { if (calm) return; shake = Math.max(shake, power); freeze = Math.max(freeze, stop); };
  const beast = createBeastFx({ bit, cone, jet, jolt, glow, rings });
  const rich = createRich({ bit, cone, jet, jolt, glow, rings }, level !== "tat", level === "day-du" && !calm);
  const cast = (kind: SpellKind, x: number, y: number, r: number, dur: number, rgb: string | null, angle = 0, t = 0) => { spells.push({ kind, x, y, r, angle, rgb, t, dur, bolt: kind === "set" ? boltPath(r) : undefined }); };
  /** Sét giáng từ trên xuống điểm (x, y) */
  const strike = (x: number, y: number, len: number, rgb: string | null, t = 0) => { const a = Math.PI / 2 + rnd(-0.35, 0.35); cast("set", x - Math.cos(a) * len, y - Math.sin(a) * len, len, 0.32, rgb, a, t); };

  /** Lúc chiêu rời tay: hiệu ứng nằm ở đầu ngón tay (`tip`) và chạy dọc đường tới con thú */
  const launch = (st: Stance, foe: Actor, path: PathId | null, big: boolean) => {
    const look = lookOf(path), rgb = glowOf(path), { x, y } = st.tip, dx = st.to.x - x, dy = st.to.y - y, a = Math.atan2(dy, dx), d = Math.max(60, Math.hypot(dx, dy)), m = big ? 1.5 : 0.8;
    const gx = st.x, gy = st.y - 6, ga = Math.atan2(foe.y + 20 - gy, foe.x - gx), gd = Math.max(60, Math.hypot(foe.x - gx, foe.y + 20 - gy)); // đường chạy trên mặt đất
    const run = (kind: JetKind, k = m, t = 0) => jet(kind, x, y, a, d, d / JET_SPEED + (big ? 0.5 : 0.26), rgb, k, t);
    const ground = (kind: "gai" | "nut") => jet(kind, gx + Math.cos(ga) * 34, gy + Math.sin(ga) * 34, ga, gd, gd / JET_SPEED + 0.8, rgb, big ? 1.25 : 0.8);
    bit({ x, y, life: 0.14, r: 26 * m, rgb }); rings.push({ x, y, t: 0, life: 0.26, r: 44 * m, w: 7, rgb, flat: 0.34, a: a + Math.PI / 2 }); // vòng khí bật ngược, vuông góc với hướng đánh
    cone(x, y, a, 0.45, big ? 16 : 7, 420, { rgb, shape: "tia", life: 0.28, r: 3 });
    const swing = () => { if (look === "nut") for (const q of [0.72, 1.28]) jet("vung", st.x, st.y - 62, a, (big ? 112 : 80) * q, big ? 0.42 : 0.3, rgb, 0.45); jet("vung", st.x, st.y - 62, a, big ? 112 : 80, big ? 0.42 : 0.3, rgb, look === "nut" ? 0.45 : 1); }; // Huyết, Hồn, Ảnh: ba vệt vuốt
    if (look === "trang") { swing(); if (big) jet("vung", st.x, st.y - 62, a + 0.5, 140, 0.5, rgb, 1, -0.08); }
    else if (look === "gio") { swing(); run("xoan"); }
    else if (look === "nuoc") { if (big) run("song", 1.5); else swing(); cone(x, y, a, 0.5, 8, 300, { rgb, g: 500, r: 5 }); }
    else if (look === "bang") { if (big) ground("gai"); cone(x, y, a, 0.35, 7, 460, { rgb: "226, 248, 255", shape: "manh", r: 6 }); }
    else if (look === "thuong") { if (big) { run("tia", 0.7); ground("gai"); } }
    else if (look === "quyen") { jet("quyen", x, y, a, big ? 170 : 86, big ? 0.5 : 0.32, rgb, m); if (big) ground("nut"); }
    else if (look === "sao") { if (big) for (const o of [-0.09, 0, 0.09]) jet("tia", x, y, a + o, d, 0.7, rgb, o ? 0.45 : 1); else run("tia", 0.3); }
    else if (look === "lua") {
      cone(x, y, a, 0.4, big ? 34 : 12, big ? 720 : 420, { rgb: "255, 120, 30", shape: "khoi", life: 0.5, r: big ? 26 : 15 }); cone(x, y, a, 0.3, 10, 520, { rgb: "255, 226, 130", r: 5 });
      if (big) for (let s = 90, i = 0; s < gd - 40; s += 86, i++) cast("lua", gx + Math.cos(ga) * s, gy + Math.sin(ga) * s, 46 + i * 5, 0.62, tintOf(path), 0, -s / JET_SPEED); // lửa bén dọc đường
    }
    else if (look === "set") { jet("xich", x, y, -Math.PI / 2, 300, 0.3, rgb, m); if (big) { jet("xich", x, y, -Math.PI / 2 - 0.3, 340, 0.34, rgb, 1, -0.06); run("xich", 1); } } // dẫn sét từ đầu ngón tay lên trời
    else if (look === "la") { run("xoan", m * 0.8); cone(x, y, a, 0.5, big ? 22 : 9, 480, { rgb, shape: "la", life: 0.7, r: 8 }); }
    else if (look === "khoi") run("an");
    else { swing(); if (big) ground("nut"); cone(x, y, a, 0.5, 10, 320, { rgb, shape: "khoi", life: 0.45, r: 17 }); }
  };

  /** Trúng đòn theo lưu phái, mọi thứ văng tiếp theo hướng đánh `ang`: đòn thường nhỏ và nhanh, sát chiêu lớn */
  const burst = (x: number, y: number, path: PathId | null, big: boolean, m: number, ang: number) => {
    const look = lookOf(path), kind = SPELL[look][big ? 1 : 0], tint = tintOf(path), rgb = glowOf(path), r = (big ? 165 : 84) * m, dur = big ? 0.8 : 0.45;
    if (kind === "set") { strike(x, y, big ? 460 : 250, tint); if (big) { strike(x - 60, y + 20, 380, tint, -0.07); strike(x + 64, y + 10, 400, tint, -0.13); } }
    else if (kind === "chem") for (const [o, t] of big ? [[-0.45, 0], [0.45, -0.1]] : [[0, 0]]) cast("chem", x, y, r, dur, tint, ang + o, t); // sát chiêu: hai nhát bắt chéo quanh đường đánh
    else cast(kind, x, y + (kind === "lua" || kind === "sen" || kind === "cot" ? r * 0.45 : 0), r, dur, tint);
    bit({ x, y, life: 0.12, r: 30 * m * (big ? 1.8 : 1) });
    cone(x, y, ang, 0.6, big ? 20 : 9, big ? 620 : 430, { rgb, shape: "tia", life: 0.34, r: 4 });
    const bx = x - Math.cos(ang) * 40, by = y - Math.sin(ang) * 40;
    if (look === "thuong" || look === "sao" || look === "bang") jet("xuyen", x, y, ang, big ? 300 : 170, big ? 0.55 : 0.36, rgb, big ? 1.3 : 0.8);
    if (look === "quyen") jet("quyen", bx, by, ang, big ? 220 : 120, big ? 0.55 : 0.36, rgb, big ? 1.7 : 1);
    if (look === "bang") { jet("gai", bx, y + 34, ang, big ? 150 : 80, 0.7, rgb, big ? 1.3 : 0.8); cone(x, y, ang, 0.8, big ? 18 : 8, 420, { rgb: "226, 248, 255", shape: "manh", g: 500, r: 8 }); }
    if (look === "nuoc") cone(x, y, ang, 0.9, big ? 26 : 12, 460, { rgb, g: 720, life: 0.6, r: 6 });
    if (look === "gio") jet("xoan", bx, by, ang, big ? 320 : 190, big ? 0.5 : 0.34, rgb, big ? 1.4 : 0.8);
    if (look === "lua") cone(x, y, ang, 0.7, big ? 24 : 10, 420, { rgb: "255, 130, 40", shape: "khoi", life: 0.55, r: big ? 30 : 18 });
    if (look === "la") cone(x, y, ang, 1, big ? 22 : 9, 330, { rgb, shape: "la", life: 0.8, r: 8 });
    if (look === "nut") slashes.push({ x, y, t: 0, a: ang + 0.35, len: big ? 150 : 84, rgb, claw: true });
    if (look === "set") for (let i = 0; i < (big ? 5 : 2); i++) jet("xich", x, y, ang + rnd(-0.9, 0.9), rnd(90, 160), 0.26, rgb, 0.6, -0.03 * i); // điện giật lan tiếp ra sau lưng con thú
    if (big && (kind === "set" || kind === "cot")) cast("chan", x, y + 30, r * 0.8, 0.6, rgb, 0, -0.06); // đất vỡ dưới chân tia giáng
    if (big) { rings.push({ x, y: y + 34, t: -0.05, life: 0.55, r: 270, w: 10, rgb, flat: 0.38 }); }
  };

  /** `foes`: cả bầy trên sân; `parts`: các Cổ thành phần của sát chiêu đang tung */
  const onCue = (c: Cue, st: Stance, foe: Actor, foes: Actor[] = [], parts: MoveIcon[] = []) => {
    const foePath = beastTrait(foe.id).path;
    const hero = st;
    if (c.type === "hit") c = { ...c, x: st.to.x, y: st.to.y, ang: Math.atan2(st.to.y - st.tip.y, st.to.x - st.tip.x) }; // trúng giữa thân, đúng đường vừa bay
    if (c.type === "shoot") { if (!c.ally) launch(st, foe, c.path, c.big); return; }
    if (c.type === "cast") {
      const rgb = glowOf(c.path);
      seal = { t: 0, rgb: c.fail ? "255, 80, 60" : rgb, name: c.name, fail: c.fail, ink: inkOf(c.path), tint: glowOf(c.path) };
      if (c.fail) { jolt(9, 0.06); cast("nut", hero.x, hero.y - 40, 130, 0.85, null); return; }
      rich.cast(parts, rgb);
      if (c.attack) jolt(3, 0.1);
      flash = 0.16; flashRgb = rgb;
      for (let i = 0; i < 22; i++) { const a = rnd(0, 7), d = rnd(90, 150); bit({ x: hero.x + Math.cos(a) * d, y: hero.y - 40 + Math.sin(a) * d, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 3, life: 0.32, r: 5, rgb }); } // linh quang tụ vào người
      if (c.guard || c.heal) { cast("sen", hero.x, hero.y, 60, 1.1, c.heal ? null : tintOf(c.path)); for (let i = 0; i < 3; i++) rings.push({ x: hero.x, y: hero.y - 8, t: -i * 0.12, life: 0.6, r: 110, w: 7, rgb, flat: 0.4 }); }
      if (c.heal) heal = 1.3;
    } else if (c.type === "hit") {
      if (c.miss) { cone(c.x, c.y, c.ang, 0.4, 7, 420, { rgb: "230, 225, 210", shape: "tia", life: 0.3, r: 2 }); return; }
      foeFlash = 0.1; knock = c.big ? 0.26 : c.crit ? 0.17 : 0.09; knockA = c.ang;
      if (c.ally) { slashes.push({ x: c.x, y: c.y, t: 0, a: c.ang + 0.35, len: 70, rgb: "255, 226, 190", claw: true }); cone(c.x, c.y, c.ang, 0.6, 6, 340, { rgb: "255, 226, 190", shape: "tia", life: 0.3, r: 3 }); return; }
      burst(c.x, c.y, c.path, c.big, c.crit ? 1.2 : 1, c.ang);
      rich.hit(lookOf(c.path), c.path, c.x, c.y, c.big, foe, foes, glowOf(c.path));
      if (c.big) { jolt(11, 0.07); scars.push({ x: c.x, y: c.y + 46, r: 74, t: 0, rgb: glowOf(c.path) }); } else if (c.crit) jolt(7, 0.05); else jolt(2.5, 0.02);
    } else if (c.type === "hurt") {
      jolt(13, 0.08); flash = 0.3; flashRgb = "170, 24, 20";
      slashes.push({ x: c.x, y: c.y, t: 0, a: c.ang + 0.35, len: 104, rgb: "255, 92, 72", claw: true }); beast.bite(foe, c.x, c.y, c.ang);
      cone(c.x, c.y, c.ang, 0.7, 16, 420, { rgb: "190, 36, 30", g: 620, life: 0.55, r: 5 }); jet("xuyen", c.x, c.y, c.ang, 170, 0.34, "255, 120, 96", 0.8); // máu và vệt gió văng theo đường thú lao
      if (foePath && lookOf(foePath) !== "quyen") burst(c.x, c.y, foePath, false, 0.9, c.ang); // lưu phái của thú bung lên người trúng đòn
    } else if (c.type === "blocked") {
      const bx = c.x - Math.cos(c.ang) * 35, by = c.y - Math.sin(c.ang) * 35; // chỗ đòn chạm màn hộ thể
      jolt(5, 0.04); rings.push({ x: bx, y: by, t: 0, life: 0.35, r: 84, w: 10, rgb: "150, 240, 214", flat: 0.36, a: c.ang + Math.PI / 2 }); cone(bx, by, c.ang + Math.PI, 0.9, 14, 380, { rgb: "170, 250, 226", shape: "manh", life: 0.5, r: 7 });
    } else if (c.type === "blast") {
      jolt(6, 0.02); scars.push({ x: c.x, y: c.y, r: c.r, t: 0, rgb: foePath === "loi" ? GLOW.set : "210, 180, 130" });
      rings.push({ x: c.x, y: c.y, t: 0, life: 0.45, r: c.r * 1.35, w: 12, rgb: foePath === "loi" ? GLOW.set : "236, 214, 170", flat: 0.6 });
      if (foePath === "loi") strike(c.x, c.y, 420, null);
      else { cast("chan", c.x, c.y, c.r * 1.25, 0.55, null); cone(c.x, c.y, -Math.PI / 2, 1.1, 14, 420, { rgb: "125, 115, 100", shape: "manh", g: 900, life: 0.6, r: 10 }); } // đá vỡ tung
    } else if (c.type === "cut") { // đòn bị ngắt: vòng sáng nổ quanh thân thú
      jolt(5, 0.06); for (let i = 0; i < 2; i++) rings.push({ x: c.x, y: c.y - 30, t: -i * 0.08, life: 0.4, r: 120, w: 9, rgb: "150, 240, 214", flat: 0.7 });
      spray(c.x, c.y - 30, 14, 360, { rgb: "170, 250, 226", shape: "manh", life: 0.45, r: 6 });
    } else { jolt(10, 0.05); spray(c.x, c.y, 16, 280, { rgb: "206, 184, 146", shape: "khoi", life: 0.7, r: 28 }); spray(c.x, c.y, 10, 340, { rgb: "92, 76, 56", shape: "manh", g: 700, life: 0.6, r: 8 }); }
  };

  return {
    onCue, beast, frost: rich.frost, jolt, bit,
    /** Vết cháy trên đất */
    scar: (x: number, y: number, r: number, rgb: string) => { scars.push({ x, y, r, t: 0, rgb }); },
    /** Ánh đạn hắt xuống đất, vẽ trước nhân vật và thú */
    light: (g: CanvasRenderingContext2D, shots: Shot[]) => rich.under(g, shots, glowOf, lookOf),
    /** Con thú gục */
    fall(x: number, y: number) {
      jolt(9, 0); rings.push({ x, y, t: 0, life: 0.6, r: 170, w: 12, rgb: "255, 240, 206", flat: 0.6 });
      for (let i = 0; i < 16; i++) spray(x + rnd(-34, 34), y + rnd(-22, 14), 1, 170, { rgb: "44, 36, 40", shape: "khoi", g: -70, life: 0.9, r: 26 }); // rải chỗ khởi đầu, khỏi dồn thành một chấm đen spray(x, y, 18, 300, { rgb: "255, 224, 150", g: -120, life: 0.9, r: 5 });
    },
    /** Khựng hình: còn > 0 thì tạm chưa bước mô phỏng */
    frozen: () => freeze > 0,
    foeFlash: () => foeFlash > 0,
    /** Con thú trúng đòn: ngả người (rad) theo hướng đánh, chân giữ nguyên chỗ để không lệch vùng chạm */
    knock: () => Math.cos(knockA) * knock,
    squash: () => knock,
    shake: () => (shake > 0.3 ? ([rnd(-shake, shake), rnd(-shake, shake)] as const) : null),
    tick(dt: number, hero: { x: number; y: number }) {
      freeze = Math.max(0, freeze - dt); shake *= Math.exp(-dt * 11); knock *= Math.exp(-dt * 9); flash = Math.max(0, flash - dt); foeFlash = Math.max(0, foeFlash - dt);
      if (heal > 0) { heal -= dt; if (Math.random() < 0.6) bit({ x: hero.x + rnd(-46, 46), y: hero.y + rnd(-10, 14), vy: -rnd(70, 150), life: 0.9, r: rnd(4, 9), rgb: "140, 236, 130", shape: Math.random() < 0.4 ? "la" : "dom" }); }
      for (const b of bits) { b.t += dt; b.vy += b.g * dt; const drag = Math.exp(-dt * (b.shape === "khoi" ? 3 : 1.6)); b.vx *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 6; }
      const keep = <T extends { t: number }>(l: T[], life: (v: T) => number) => { let n = 0; for (const v of l) if (v.t < life(v)) l[n++] = v; l.length = n; };
      for (const l of [rings, slashes, spells, scars, jets] as { t: number }[][]) for (const v of l) v.t += dt;
      keep(bits, (b) => b.life); keep(rings, (r) => r.life); keep(slashes, () => 0.34); keep(spells, (q) => q.dur); keep(jets, (j) => j.life); keep(scars, () => 2.4);
      if (seal && (seal.t += dt) > SEAL_LIFE) seal = null;
      rich.tick(dt, hero);
    },
    /** Bụi hất ngược hướng chạy `go`; thú lao thì thêm vệt gió */
    dust(x: number, y: number, big: boolean, go: number) { if (big && Math.random() < 0.5) bit({ x: x + rnd(-30, 30), y: y - rnd(0, 60), vx: Math.cos(go) * 420, vy: Math.sin(go) * 420, life: 0.25, r: 3, rgb: "255, 240, 214", shape: "tia" }); if (Math.random() < (big ? 0.7 : 0.25)) bit({ x: x + rnd(-14, 14), y: y + rnd(-4, 8), vx: -Math.cos(go) * (big ? 130 : 70) + rnd(-20, 20), vy: -Math.sin(go) * (big ? 80 : 45) - rnd(10, 40), life: big ? 0.55 : 0.4, r: big ? rnd(16, 30) : rnd(7, 12), rgb: "214, 196, 160", shape: "khoi" }); },

    /** Dưới chân nhân vật: vết cháy, trận đồ */
    under(g: CanvasRenderingContext2D, hero: { x: number; y: number }, f: { w: number; h: number }) {
      // tung sát chiêu: cả sân tối xuống cho linh quang nổi bật
      if (seal && !seal.fail) { g.fillStyle = `rgba(12, 9, 22, ${0.56 * Math.min(1, seal.t * 9) * Math.min(1, (1 - seal.t / SEAL_LIFE) * 3)})`; g.fillRect(-40, -40, f.w + 80, f.h + 80); }
      for (const s of scars) {
        const k = 1 - s.t / 2.4;
        g.save(); g.translate(s.x, s.y); g.scale(1, 0.55);
        g.fillStyle = `rgba(30, 22, 20, ${0.42 * k})`; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, r = s.r * (0.72 + 0.26 * Math.abs(Math.sin(i * 2.7))); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
        g.strokeStyle = `rgba(${s.rgb}, ${0.6 * Math.max(0, 1 - s.t * 1.4)})`; g.lineWidth = 3;
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + s.x; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * s.r * 0.5, Math.sin(a + 0.25) * s.r * 0.5); g.lineTo(Math.cos(a - 0.1) * s.r * 1.05, Math.sin(a) * s.r * 1.05); g.stroke(); }
        g.restore();
      }
      for (const j of jets) if (j.kind === "nut") drawJet(g, j);
      beast.under(g);
      if (!seal) return;
      const k = seal.t / SEAL_LIFE, r = 124 * ease(k * 3.2), a = Math.min(1, (1 - k) * 2.4);
      if (seal.fail) return;
      const tint = seal.tint;
      g.save(); g.translate(hero.x, hero.y + 8); g.scale(1, 0.46);
      g.globalCompositeOperation = "lighter"; glow(g, 0, 0, r * 1.6, seal.rgb, 0.45 * a); g.globalCompositeOperation = "source-over";
      drawCircle(g, r * 1.28, seal.rgb, a, -seal.t * 1.9);
      g.rotate(seal.t * 2.4); drawMotif(g, "tran", tint, r * 2.15, r * 2.15, a);
      g.restore();
    },
    /** Hộ thể còn thì có màn sáng quanh người */
    dome(g: CanvasRenderingContext2D, hero: { x: number; y: number }, time: number) {
      const x = hero.x, y = hero.y - 28, rgb = "140, 236, 210";
      g.save(); g.globalCompositeOperation = "lighter"; glow(g, x, y, 63, rgb, 0.22 + 0.06 * Math.sin(time * 5));
      g.strokeStyle = `rgba(${rgb}, .75)`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 40, 49, 0, 0, 7); g.stroke();
      g.lineWidth = 1.5; g.globalAlpha = 0.55;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, y, Math.abs(40 * Math.cos(time * 1.3 + i * 1.05)), 49, 0, 0, 7); g.stroke(); }
      g.restore();
    },

    /** Đạn bay từ đầu ngón tay (`tip`) tới con thú: chỗ vẽ lệch khỏi chỗ tính luật lúc mới rời tay rồi nhập dần vào; `ty` giữa thân thú, `simY` điểm đích của luật */
    shot(g: CanvasRenderingContext2D, s: Shot, tip: { x: number; y: number }, tx: number, ty: number, simY: number, time: number) {
      const far = Math.hypot(tx - s.x, simY - s.y), off = s.ally ? 0 : far / (far + Math.hypot(s.x - s.ox, s.y - s.oy) || 1), b = { ...s, x: s.x + (tip.x - s.ox) * off, y: s.y + (tip.y - s.oy) * off + (ty - simY) * (1 - off) };
      const rgb = b.ally ? "255, 226, 190" : glowOf(b.path), look = lookOf(b.path), m = (b.big ? 1.6 : 1) * (look === "set" && !b.ally ? 0.6 : 1), a = Math.atan2(ty - b.y, tx - b.x);
      if (Math.random() < 0.8) bit({ x: b.x + rnd(-5, 5), y: b.y + rnd(-5, 5), vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 90, life: 0.3, r: 4 * m, rgb, shape: look === "la" ? "la" : look === "lua" || look === "khoi" ? "khoi" : "dom" });
      if (look === "trang" && !b.ally) rich.trail(b.x, b.y, a, m, tintOf(b.path));
      g.save(); g.translate(b.x, b.y); g.rotate(a); g.scale(m, m);
      g.globalCompositeOperation = "lighter";
      glow(g, 0, 0, 52, rgb, 0.7);
      const tail = g.createLinearGradient(-96, 0, 0, 0); tail.addColorStop(0, `rgba(${rgb}, 0)`); tail.addColorStop(1, `rgba(${rgb}, .75)`);
      g.fillStyle = tail; g.beginPath(); g.moveTo(-96, 0); g.quadraticCurveTo(-30, -15, 4, -13); g.lineTo(4, 13); g.quadraticCurveTo(-30, 15, -96, 0); g.fill();
      g.globalCompositeOperation = "source-over";
      const kind = b.ally ? undefined : FLY[look];
      if (kind) {
        if (kind === "chem") { g.rotate(-BLADE_TILT); drawMotif(g, kind, tintOf(b.path), 104, 100); }
        else { g.rotate(kind === "tran" ? time * 9 : -a); drawMotif(g, kind, tintOf(b.path), 72, 68); }
        g.restore(); return;
      }
      if (look === "nut" && !b.ally) { // ba vuốt máu bay song song
        for (const o of [-24, 0, 24]) { g.save(); g.translate(-34 - Math.abs(o) * 0.5, o); g.fillStyle = `rgb(${rgb})`; crescent(g, 40, -0.8, 0.8, 16); g.fillStyle = "#fff4ee"; crescent(g, 40, -0.6, 0.6, 6); g.restore(); }
        g.restore(); return;
      }
      g.fillStyle = "#fffef6"; g.strokeStyle = `rgb(${rgb})`; g.lineWidth = 3;
      g.beginPath();
      if (look === "sao") { g.rotate(time * 14); for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2, r = i % 2 ? 7 : 19; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); }
      else if (look === "bang" || look === "thuong") { g.moveTo(34, 0); g.lineTo(2, -8); g.lineTo(-30, 0); g.lineTo(2, 8); g.closePath(); }
      else if (look === "set") { g.moveTo(-40, 5); g.lineTo(-14, -11); g.lineTo(-7, 4); g.lineTo(30, -4); g.lineTo(4, 13); g.lineTo(-7, -1); g.closePath(); }
      else g.arc(0, 0, look === "quyen" ? 15 : 13, 0, 7);
      g.fill(); g.stroke(); g.restore();
    },

    /** Trên mọi thứ: vết chém, tia, khói, sét, chớp màn hình, tên sát chiêu */
    over(g: CanvasRenderingContext2D, f: { w: number; h: number; top: number }) {
      for (const b of bits) if (b.shape === "khoi") { const k = b.t / b.life, tiny = Math.min(1, Math.max(0, (15 - b.r) / 9)); puff(g, b.x, b.y, b.r * (1 + 0.55 * tiny) * (0.75 + 1.05 * (1 - (1 - k) ** 2)), b.rgb, 0.66 * (1 - 0.22 * tiny) * Math.min(1, k * 8 + 0.35) * (1 - k) ** 0.8, b.r * 7.3, 0.3 + 0.32 * tiny + k * (0.7 - 0.32 * tiny), // hạt bụi nhỏ thì tơi sẵn, không lổn nhổn như bỏng ngô
        (b.r * 5.1) % 1 - 0.5 + k * ((b.r * 3.7) % 1.6 - 0.8)); }
      for (const r of rings) if (r.t > 0) {
        const k = r.t / r.life;
        for (const [w, c] of [[r.w * (1 - k) + 2, `rgba(${r.rgb}, ${0.95 * (1 - k)})`], [r.w * 0.3 * (1 - k), `rgba(255, 255, 250, ${0.9 * (1 - k)})`]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(r.x, r.y, r.r * ease(k), r.r * r.flat * ease(k), r.a ?? 0, 0, 7); g.stroke(); }
      }
      g.save(); g.globalCompositeOperation = "lighter";
      for (const b of bits) {
        const k = b.t / b.life;
        if (b.shape === "dom") glow(g, b.x, b.y, b.r * 2.4 * (1 - k * 0.5), b.rgb, 1 - k);
        if (b.shape === "tia") { g.strokeStyle = `rgba(${b.rgb}, ${1 - k})`; g.lineWidth = b.r * (1 - k) + 0.5; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.07, b.y - b.vy * 0.07); g.stroke(); }
      }
      for (const s of slashes) if (s.t > 0) {
        const k = s.t / 0.34, l = s.len * ease(k * 3), wd = 15 * (1 - k) * (s.len / 92);
        glow(g, s.x, s.y, s.len * 0.7, s.rgb, 0.55 * (1 - k));
        for (const o of s.claw ? [-22, 0, 22] : [0]) {
          g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.translate(0, o);
          for (const [q, c] of [[1, `rgba(${s.rgb}, ${1 - k})`], [0.45, `rgba(255, 255, 250, ${1 - k})`]] as const) { const w = wd * q * (s.claw ? 0.6 : 1); g.fillStyle = c; g.beginPath(); g.moveTo(-l, 9); g.quadraticCurveTo(0, -w - 8, l, 9); g.quadraticCurveTo(0, w - 8, -l, 9); g.fill(); }
          g.restore();
        }
      }
      g.restore();
      for (const b of bits) if (b.shape === "manh" || b.shape === "la") {
        const k = b.t / b.life; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = 1 - k; g.fillStyle = `rgb(${b.rgb})`; g.beginPath();
        if (b.shape === "la") { g.moveTo(-b.r * 1.3, 0); g.quadraticCurveTo(0, -b.r * 0.8, b.r * 1.3, 0); g.quadraticCurveTo(0, b.r * 0.8, -b.r * 1.3, 0); } else { g.moveTo(b.r, 0); g.lineTo(-b.r * 0.5, b.r * 0.5); g.lineTo(-b.r * 0.4, -b.r * 0.6); }
        g.fill(); g.restore();
      }
      for (const j of jets) if (j.kind !== "nut") drawJet(g, j);
      rich.trails(g);
      for (const q of spells) drawSpell(g, q, (x, y, r, rgb, a) => glow(g, x, y, r, rgb, a));
      for (const q of spells) if ((q.kind === "lua" || q.kind === "no") && q.t > 0) rich.haze(g, q.x, q.y, q.r * 1.15, q.t, Math.sin(Math.PI * Math.min(1, q.t / q.dur)));
      rich.over(g);
      if (!calm) {
        let pulse = 0;
        for (const q of spells) if (q.r >= GLITCH_R && q.t > 0 && (q.kind === "nut" || q.kind === "tran")) pulse = Math.max(pulse, q.kind === "nut" ? 1 - q.t / 0.15 : 0.5 * Math.sin((Math.PI * q.t) / q.dur));
        if (pulse > 0) drawGlitch(g, pulse);
      }
      if (flash > 0 && !calm) { g.fillStyle = `rgba(${flashRgb}, ${flash * 0.9})`; g.fillRect(0, 0, f.w, f.h); }
      if (seal && !seal.fail) {
        // tên sát chiêu quét ngang như một nét bút
        const k = seal.t / SEAL_LIFE, inn = ease(k * 4), out = Math.max(0, (k - 0.72) / 0.28), y = f.top - 66, size = Math.min(56, (f.w - 70) / Math.max(6, seal.name.length) * 1.75);
        g.save(); g.globalAlpha = 1 - out; g.translate(f.w / 2 + (1 - inn) * -160 + out * 90, y);
        g.font = `700 ${size}px "Be Vietnam Pro", system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        const half = g.measureText(seal.name).width / 2 + 130;
        const q = g.createLinearGradient(-half, 0, half, 0); q.addColorStop(0, "rgba(18, 14, 16, 0)"); q.addColorStop(0.2, "rgba(18, 14, 16, .86)"); q.addColorStop(0.8, "rgba(18, 14, 16, .86)"); q.addColorStop(1, "rgba(18, 14, 16, 0)");
        g.fillStyle = q; g.beginPath(); g.moveTo(-half * inn, 6); g.quadraticCurveTo(0, -size * 1.7, half * inn, -8); g.quadraticCurveTo(0, size * 1.7, -half * inn, 6); g.fill();
        g.lineWidth = 8; g.lineJoin = "round"; g.strokeStyle = seal.ink; g.strokeText(seal.name, 0, 0); g.fillStyle = "#fffaf0"; g.fillText(seal.name, 0, 0); g.restore();
      }
    },
  };
}
export type DodgeFx = ReturnType<typeof createFx>;
