/**
 * Chín hiệu ứng chiêu của bộ "Vân Đài" (gói van-dai của người chơi, src/ink-vfx.ts): họa tiết tĩnh trong fx/spells.webp,
 * tia, quỹ đạo, hạt và trận pháp chuyển động quanh nó. Khác bản gốc: nền đen đã tách thành trong suốt (không bạc màu trên
 * sân sáng), nhuộm được theo màu lưu phái, vẽ thẳng vào canvas của trận thay vì có vòng lặp riêng.
 */
import atlasSrc from "../assets/art/fx/spells.webp";

export type SpellKind = "chem" | "chan" | "lua" | "no" | "sen" | "cot" | "set" | "tran" | "nut";
/** `r`: bán kính theo đơn vị sân (sét: chiều dài tia); `rgb` null: màu gốc của họa tiết */
export interface Spell { kind: SpellKind; x: number; y: number; r: number; angle: number; rgb: string | null; t: number; dur: number; bolt?: Float32Array }

// vùng của từng họa tiết trên tranh 1254 × 1254
const CROPS: Record<SpellKind, [number, number, number, number]> = {
  chem: [0, 0, 410, 391], chan: [416, 0, 421, 391], lua: [840, 0, 414, 397],
  no: [0, 400, 410, 383], sen: [416, 400, 421, 383], cot: [840, 401, 414, 386],
  set: [0, 789, 410, 428], tran: [416, 788, 421, 418], nut: [840, 789, 414, 420],
};
const HUE: Record<SpellKind, string> = { chem: "110, 250, 245", chan: "255, 212, 117", lua: "255, 99, 32", no: "255, 123, 20", sen: "72, 255, 189", cot: "255, 212, 117", set: "186, 130, 255", tran: "67, 237, 183", nut: "255, 39, 50" };
const GOLD = "255, 212, 117";
/** Lưỡi chém trong tranh cong về phía dưới phải chừng này: xoay ngược lại để mũi cong quay đúng hướng đánh */
export const BLADE_TILT = 0.7;
const { sin, cos, PI } = Math, TAU = 2 * PI, clamp = (n: number) => Math.min(1, Math.max(0, n));
const N = Float32Array.from({ length: 512 }, (_, i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }); // bảng số cố định: hạt giữ nguyên quỹ đạo giữa các khung

const atlas = Object.assign(new Image(), { src: atlasSrc });
const tinted = new Map<string, HTMLCanvasElement>();
/** Họa tiết đã cắt (và nhuộm màu): giữ sáng tối, thay sắc; làm một lần cho mỗi màu */
function motif(kind: SpellKind, rgb: string | null) {
  if (!atlas.complete || !atlas.naturalWidth) return null;
  const key = kind + rgb;
  let el = tinted.get(key);
  if (!el) {
    const [x, y, w, h] = CROPS[kind];
    el = document.createElement("canvas"); el.width = w; el.height = h;
    const g = el.getContext("2d")!, put = () => g.drawImage(atlas, x, y, w, h, 0, 0, w, h);
    put();
    if (rgb) { g.globalCompositeOperation = "color"; g.fillStyle = `rgba(${rgb}, .9)`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "destination-in"; put(); }
    tinted.set(key, el);
  }
  return el;
}
/** Vẽ riêng họa tiết, tâm ở gốc toạ độ hiện tại */
export function drawMotif(g: CanvasRenderingContext2D, kind: SpellKind, rgb: string | null, w: number, h: number, a = 1) {
  const el = motif(kind, rgb);
  if (!el || a <= 0) return;
  const old = g.globalAlpha; g.globalAlpha = old * clamp(a); g.drawImage(el, -w / 2, -h / 2, w, h); g.globalAlpha = old;
}

/** Tia sét gãy khúc: chia đôi đoạn sáu lần, mỗi lần lệch theo pháp tuyến */
export function boltPath(length: number) {
  const p = new Float32Array(130); p[128] = length;
  for (let step = 128; step >= 4; step /= 2) for (let i = 0; i < 128; i += step) {
    const j = i + step, m = i + step / 2, off = (Math.random() - 0.5) * 0.42;
    p[m] = (p[i] + p[j]) / 2 - (p[j + 1] - p[i + 1]) * off; p[m + 1] = (p[i + 1] + p[j + 1]) / 2 + (p[j] - p[i]) * off;
  }
  return p;
}

/** Vòng trận pháp: ba vòng, vạch chia, hạt thoi vàng */
export function drawCircle(g: CanvasRenderingContext2D, r: number, rgb: string, a: number, rot: number) {
  if (a <= 0) return;
  g.save(); g.rotate(rot); g.globalAlpha *= clamp(a);
  for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(0, 0, Math.max(0, r - j * 5), 0, TAU); g.lineWidth = j ? 1.2 : 2.6; g.strokeStyle = `rgba(${rgb}, ${j === 1 ? 0.45 : 1})`; g.stroke(); }
  for (const gold of [false, true]) {
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const q = (i / 48) * TAU, c = cos(q), s = sin(q);
      if (!gold) { const l = i % 4 ? 16 : 25; g.moveTo(c * (r - 12), s * (r - 12)); g.lineTo(c * (r - l), s * (r - l)); }
      else if (i % 4 === 0) { g.moveTo(c * (r + 9), s * (r + 9)); g.lineTo(c * r - s * 5, s * r + c * 5); g.lineTo(c * (r - 9), s * (r - 9)); g.lineTo(c * r + s * 5, s * r - c * 5); g.closePath(); }
    }
    g.lineWidth = 1.7; g.strokeStyle = `rgb(${gold ? GOLD : rgb})`; g.stroke();
  }
  g.restore();
}

export function drawSpell(g: CanvasRenderingContext2D, s: Spell, glow: (x: number, y: number, r: number, rgb: string, a: number) => void) {
  const u = s.t / s.dur, k = s.kind;
  if (u < 0 || u >= 1) return;
  const f = clamp(u * 9) * clamp((1 - u) * 3.4), v = 1 - (1 - u) ** 4, hue = s.rgb ?? HUE[k];
  const sigil = (w: number, h: number, x: number, y: number, a: number, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); drawMotif(g, k, s.rgb, w, h, a); g.restore(); };
  const stroke = (w: number, rgb: string, a: number) => { g.lineWidth = w; g.strokeStyle = `rgba(${rgb}, ${clamp(a)})`; g.stroke(); };
  const line = (x: number, y: number, X: number, Y: number, w: number, rgb: string, a: number) => { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); stroke(w, rgb, a); };
  const ring = (r: number, y: number, tilt: number, rgb: string, a: number, rot: number) => { g.save(); g.translate(0, y); g.scale(1, tilt); drawCircle(g, r, rgb, a, rot); g.restore(); };
  const spark = (x: number, y: number, r: number, rgb: string, a: number) => {
    g.fillStyle = `rgba(${rgb}, ${clamp(a)})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (r > 1.85) { line(x - r * 3, y, x + r * 3, y, 0.9, rgb, a); line(x, y - r * 4, x, y + r * 4, 0.9, rgb, a); }
  };
  const shine = (x: number, y: number, r: number, a: number) => { g.globalCompositeOperation = "lighter"; glow(x, y, r, hue, a); g.globalCompositeOperation = "source-over"; };
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle); g.lineJoin = g.lineCap = "round";

  if (k === "set") {
    const p = s.bolt!, r = s.r;
    sigil(r * 0.7, r, r / 2, 0, f * 0.9, -PI / 2);
    g.beginPath(); for (let i = 0; i < 130; i += 2) g.lineTo(p[i], p[i + 1] + sin(i * 2 + u * 38) * i * (128 - i) * 0.001);
    stroke(10, hue, f * 0.75); stroke(3, "255, 250, 255", f);
    shine(r, 0, 110, f);
    for (let i = 0; i < 30; i++) { const a = i * 2.4, d = (15 + 115 * N[i]) * v; line(r + d * cos(a), d * sin(a), r + d * 1.2 * cos(a), d * 1.2 * sin(a), 1.8, hue, f); }
    g.restore(); return;
  }
  g.scale(s.r / 160, s.r / 160);
  if (k === "chem") {
    // vệt chém lướt tới theo chiều dương trục x (hướng đánh), kéo ba bóng mờ, tia sáng văng theo lưỡi
    const x = 190 * (u - 0.43), y = 14 - 28 * u, rot = (u - 0.46) * 0.87 - BLADE_TILT;
    shine(x, y, 150, f * 0.35);
    for (let j = 3; j >= 0; j--) sigil(334, 321, x - j * 18, y + j * 6, j ? (f * 0.24) / j : f, rot - j * 0.04);
    for (let i = 0; i < 50; i++) { const a = N[i] * 2.6 - 1.3, r = 149 + N[i + 81] * 49; spark(x + cos(a + rot + 0.65) * r - 110 * u * N[i + 8], y + sin(a + rot + 0.65) * r * 0.78, 2.8 * N[i + 41], i % 3 ? hue : "235, 255, 250", f); }
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x - 12 * i, y, 188 - i * 5, 136 - i * 6, rot - 0.56, 0.46 + u * 0.7, 2.42 + u * 0.35); stroke(i ? 1.2 : 3, i % 2 ? GOLD : hue, f * 0.7); }
  } else if (k === "lua" || k === "sen" || k === "cot") {
    // mọc lên từ trận pháp dưới đất
    ring(154 * v, 0, 0.32, hue, f * 0.84, u * 1.5);
    if (k !== "lua") ring(123 * v, 0, 0.32, GOLD, f, -u * 1.7);
    shine(0, -70, 170, f * 0.4);
    if (k === "lua") {
      for (let i = 0; i < 22; i++) {
        const l = (N[i] + u * 2) % 1, x = (N[i + 100] - 0.5) * 145 * (1 - l), y = -l * 268;
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 45, y - 26, x + 44, y - 53, x + 32 * sin(i + u * 12), y - 95); stroke(1 + 10 * (1 - l), i % 3 ? hue : GOLD, f * sin(l * PI) * 0.6);
      }
      sigil(285, 293, 0, -136, f);
    } else if (k === "sen") {
      sigil(307, 281, 0, -96 - 27 * v + 7 * sin(u * TAU), f);
      for (let i = 0; i < 8; i++) { const a = TAU * u + (i * PI) / 4; g.save(); g.translate(168 * cos(a), -99 + 52 * sin(a)); g.rotate(a + 0.5); g.beginPath(); g.moveTo(0, -21); g.quadraticCurveTo(16, 0, 0, 21); g.quadraticCurveTo(-16, 0, 0, -21); stroke(2, hue, f); g.restore(); }
    } else {
      for (let i = 0; i < 30; i++) { const x = (N[i] - 0.5) * 120; line(x, 0, x, -700, N[i + 42] * 2.4, hue, f * N[i + 11] * 0.5); }
      sigil(325, 465, 0, -211, f);
    }
    for (let i = 0; i < 60; i++) { const l = (N[i] + u * (k === "lua" ? 1.8 : 1)) % 1; spark((N[i + 25] - 0.5) * 326 + 20 * sin(7 * l + i), -l * (k === "sen" ? 276 : 365), N[i + 145] * 3, i % 2 ? GOLD : hue, sin(l * PI) * f); }
  } else if (k === "tran") {
    ring(182, 0, 1, GOLD, f, -u * PI); sigil(338, 338, 0, 0, f, u * PI);
    for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12 - u * 2.1; line(192 * cos(a), 192 * sin(a), 211 * cos(a), 211 * sin(a), 3, hue, f); shine(192 * cos(a), 192 * sin(a), 24, f); }
  } else {
    // chấn động, vụ nổ, vết nứt: bung từ tâm, mảnh và tia văng
    const chan = k === "chan";
    shine(0, 0, 170, f * (1 - v * 0.6));
    if (k !== "nut") ring(225 * v, chan ? 27 : 0, chan ? 0.28 : 0.58, hue, f * 0.65, u);
    if (k === "nut") { g.save(); g.beginPath(); g.arc(0, 0, v * 254, 0, TAU); g.clip(); sigil(415, 413, 0, 0, f); g.restore(); }
    else if (chan) sigil(399, 343, 0, 0, f); else sigil(340, 318, 0, -16 * v, f, u * 0.17);
    for (let i = 0; i < 70; i++) {
      const a = i * 2.4, r = v * (54 + N[i] * 202), x = cos(a) * r, y = sin(a) * r * (chan ? 0.42 : 0.9) + (chan ? u * (u - 0.86) * 341 * N[i + 55] : u * u * 45);
      if (i % 4 === 0) { g.save(); g.translate(x, y); g.rotate(a + u * 3); g.fillStyle = `rgba(${hue}, ${f})`; g.beginPath(); g.moveTo(0, -10); g.lineTo(4, 2); g.lineTo(-1, 9); g.fill(); g.restore(); }
      else line(x, y, x + cos(a) * 20 * (1 - u), y + sin(a) * 15 * (1 - u), 1.2 + N[i] * 1.5, i % 3 ? hue : GOLD, f);
    }
  }
  g.restore();
}

/** Nhiễu loạn: cả màn hình xé ngang thành từng dải (trận đồ thời gian, vết nứt lớn) */
export function drawGlitch(g: CanvasRenderingContext2D, pulse: number) {
  const { width: w, height: h } = g.canvas, d = w / 1000;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 12; i++) {
    const dh = Math.ceil((3 + N[i + 20] * 12) * d), y = Math.floor(N[i] * (h - dh)), dx = Math.round(sin(i * 7 + pulse * 15) * 22 * d * pulse);
    g.drawImage(g.canvas, 0, y, w, dh, dx, y, w, dh);
    g.fillStyle = i % 2 ? `rgba(0, 234, 255, ${pulse * 0.26})` : `rgba(255, 48, 46, ${pulse * 0.26})`; g.fillRect(w / 2 + dx * 4, y, dx * 5, dh);
  }
  g.restore();
}
