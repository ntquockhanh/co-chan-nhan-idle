/**
 * Các chiêu cầu máu của Huyết đạo. Truyện chỉ tả Huyết Cuồng: cầu huyết tinh bám vào vật khác làm vật đó hỏng (ch. 183, 185).
 * Năm con Cổ còn lại không có trong truyện nên hình dựng theo nghĩa của tên, TỰ CHẾ:
 * Huyết Trái (nợ máu) bàn tay máu vươn tới chộp địch, giật về một búng máu · Nghịch Huyết (máu chảy ngược) máu địch chảy ngược lên trời, treo lại rồi đổ ập xuống
 * Huyết Ngưng (máu đông) máu trùm kín rồi đông thành vảy đá, nứt vỡ · Huyết Phệ (máu cắn nuốt) vũng máu trườn tới, mọc ra những cái đầu cắn xé
 * Phấn Chiến (hăng máu mà đánh) máu sôi khắp người, lao tới đấm dồn.
 * Máu là chất lỏng thật, vẽ ở water.ts. Cỡ và nhịp TỰ ĐẶT.
 */
import type { SkillForm } from "../data/skillForms";
import type { FightPose } from "../data/fightArt";
import { TAU, clamp, hump, mix, rnd, soft, spring, sprayer, track, type G, type P } from "./skillKit";
import type { Guise, MotifCast, MotifStage } from "./skillMotif";
import { puff } from "./smoke";
import { spurt } from "./skillStream";
import { BLOOD, drop, pour, type Hue } from "./water";

const { sin, cos, PI, min, max, abs, atan2, hypot, exp, sqrt, floor } = Math;
export type Blood = "trai" | "nghich" | "ngung" | "phe" | "chien" | "cuong";
/** mili giây. trai: tay máu đòi nợ · nghich: máu chảy ngược · ngung: máu đông · phe: đầu máu cắn xé · chien: máu sôi, đấm dồn · cuong: cầu máu bám dính */
export const BLOOD_TIME: Record<Blood, { gather: number; land: number; hold: number }> = {
  trai: { gather: 900, land: 420, hold: 2050 }, nghich: { gather: 900, land: 1200, hold: 2350 }, ngung: { gather: 900, land: 480, hold: 2350 }, phe: { gather: 950, land: 780, hold: 2250 }, chien: { gather: 950, land: 430, hold: 1950 }, cuong: { gather: 950, land: 520, hold: 2250 },
};
/** Chiêu này là kiểu nào trong nhóm. null: không thuộc nhóm này */
export const bloodOf = (F: SkillForm | undefined): Blood | null => (F?.f === "mau" ? ((F.v ?? "cuong") as Blood) : null);
export const bloodTime = (F: SkillForm | undefined) => BLOOD_TIME[bloodOf(F)!];

let held: { stop: boolean } | null = null;
/** Cảnh lúc tụ lực; ra đòn thì dừng ngay. `u`: đã tụ được bao nhiêu phần, `a`: mờ dần ở cuối */
function begin(S: MotifStage, ms: number) { if (held) held.stop = true; const me = (held = { stop: false }), life = ms + 260; return { life, on: (f: (g: G, t: number, u: number, a: number) => void, y?: number) => S.add(0, life, (g, k) => { if (!me.stop) f(g, k * life, clamp((k * life) / ms), clamp((life - k * life) / 90)); }, y) }; }
const strike = () => { if (held) held.stop = true; held = null; };
const fineOf = (q: MotifCast) => (q.lite ? 0.5 : 0.85), sideOf = (q: MotifCast) => (q.to.x < q.from.x - 4 ? -1 : 1), RED = "214, 24, 40", STEAM = "214, 92, 84";
/** Hướng đánh, tính trên màn hình */
const wayOf = (a: P, b: P) => { const x = b.x - a.x, y = b.y - a.y, d = hypot(x, y) || 1; return { x: x / d, y: y / d, d, ang: atan2(y, x) }; };
/** Từ đầu tới `hold`: vẽ một lớp. `y`: chân hình ở đâu để xếp trước sau */
const layer = (S: MotifStage, hold: number, y: number | undefined, f: (g: G, t: number) => void, from = 0) => S.add(from, hold - from, (g, k) => f(g, from + k * (hold - from)), y);

// ── Chất máu ──
/** Khối máu tròn mặt lượn sóng. wild: gồ ghề tới đâu · flat: dẹt theo chiều cao */
function blob(c: P, R: number, t: number, wild = 0.1, seed = 0, flat = 1) {
  if (R < 1.5) return; drop(c.x, c.y, R * 0.96, 1.7, 0, 0.36);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + (t / (520 + 90 * (i % 3))) * (i % 2 ? 1 : -1) + seed, z = R * (0.56 + wild * sin(t / 85 + i * 2.1 + seed)); drop(c.x + cos(a) * z, c.y + sin(a) * z * flat, R * (0.4 + 0.16 * rnd(i + seed)), 0.8, 0, 0.3 + 0.45 * rnd(i + 3)); }
}
/** Đốm loá trên mặt khối máu: có nó thì mới ra chất lỏng ướt */
function gleam(g: G, c: P, R: number, a: number) { if (a <= 0.02 || R < 3) return; g.save(); g.globalAlpha *= min(1, a); g.translate(c.x - R * 0.34, c.y - R * 0.42); g.rotate(-0.7); const q = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.34); q.addColorStop(0, "rgba(255, 236, 230, .95)"); q.addColorStop(0.5, "rgba(255, 196, 188, .5)"); q.addColorStop(1, "rgba(255, 170, 164, 0)"); g.fillStyle = q; g.scale(1, 0.55); g.beginPath(); g.arc(0, 0, R * 0.34, 0, TAU); g.fill(); g.restore(); }
/** Vũng máu trên đất, rộng R */
function pool(c: P, R: number, t: number, squash: number, seed = 0, much = 0.5) { if (R < 3) return; for (let i = 0; i < 16; i++) { const a = i * 2.4 + seed, d = R * 0.68 * sqrt((i + 0.3) / 16); drop(c.x + cos(a) * d, c.y + sin(a) * d * squash, R * (0.3 + 0.1 * rnd(i + seed)) * (1 + 0.05 * sin(t / 160 + i)), much, 0, 0.4 + 0.3 * rnd(i), -1.5 / squash); } }
/** Vũng máu loang trên đất: phẳng, bờ sẫm, mặt ướt phản sáng. Còn `pool` là khối máu đang trườn, có lưng gồ lên */
function puddle(g: G, c: P, R: number, squash: number, t: number, a: number, seed = 0) {
  if (R < 3 || a <= 0.02) return; const n = 22, q = Array.from({ length: n }, (_, i) => { const f = (i / n) * TAU, r = R * (0.76 + 0.2 * rnd(i + seed) + 0.1 * sin(f * 2 + seed * 1.7) + 0.07 * sin(f * 5 + seed) + 0.01 * sin(t / 170 + i * 2)); return { x: cos(f) * r, y: sin(f) * r }; });
  const fill = (k: number, dy: number, style: string | CanvasGradient) => { g.fillStyle = style; g.beginPath(); g.moveTo(((q[n - 1].x + q[0].x) / 2) * k, ((q[n - 1].y + q[0].y) / 2) * k + dy); q.forEach((v, i) => { const w = q[(i + 1) % n]; g.quadraticCurveTo(v.x * k, v.y * k + dy, ((v.x + w.x) / 2) * k, ((v.y + w.y) / 2) * k + dy); }); g.fill(); };
  const wet = g.createRadialGradient(-R * 0.1, -R * 0.15, R * 0.1, 0, 0, R); wet.addColorStop(0, "rgba(52, 3, 12, .97)"); wet.addColorStop(0.6, "rgba(98, 8, 20, .95)"); wet.addColorStop(1, "rgba(158, 24, 36, .86)");
  g.save(); g.globalAlpha *= a; g.translate(c.x, c.y); g.scale(1, squash); fill(1.03, 1.4, "rgba(30, 0, 5, .42)"); fill(1, 0, wet);
  for (let i = 0; i < 7; i++) { const f = rnd(i + seed + 20) * TAU, d = R * (1.04 + 0.34 * rnd(i + seed + 30)), r = R * (0.03 + 0.07 * rnd(i + seed + 40)); g.fillStyle = "rgba(128, 14, 28, .9)"; g.beginPath(); g.ellipse(cos(f) * d, sin(f) * d, r * 1.4, r, f, 0, TAU); g.fill(); } // giọt lẻ quanh vũng
  for (let i = 0; i < 4; i++) { const x = (rnd(i + seed + 3) - 0.62) * R, y = (rnd(i + seed + 6) - 0.6) * R * 0.9, l = R * (0.1 + 0.16 * rnd(i + seed + 9)); g.fillStyle = `rgba(255, 178, 168, ${0.2 + 0.14 * rnd(i + seed)})`; g.beginPath(); g.ellipse(x, y, l, l * 0.17, 0.1, 0, TAU); g.fill(); }
  g.restore();
}
/** Sợi máu nối hai điểm, phình ở hai đầu, thắt ở giữa. thin: 0 còn dày, 1 đứt */
function strand(a: P, b: P, r: number, thin: number, t: number, sag = 0) { const n = max(5, floor(hypot(b.x - a.x, b.y - a.y) / 3.2)); for (let i = 0; i <= n; i++) { const s = i / n, m = sin(PI * s), z = r * (1 - m * (0.35 + 0.75 * thin)); if (z < 0.7) continue; drop(mix(a.x, b.x, s) + sin(s * 9 + t / 80) * m * 2, mix(a.y, b.y, s) + m * sag + cos(s * 7 + t / 95) * m * 2, z, 0.62, 0, 0.45, 2.3, atan2(b.y - a.y, b.x - a.x)); } }
/** Màng máu ôm lấy thân rộng w, cao h: giọt mỏng rải đều, chồng lên nhau nên liền một mảng */
interface Film { x: number; y: number; r: number; a: number; back: boolean }
const film = (q: MotifCast, w: number, h: number, seed: number): Film[] => { const n = q.lite ? 30 : 58; return Array.from({ length: n }, (_, i) => { const d = sqrt((i + 0.5) / n), a = i * 2.39996 + seed; return { x: cos(a) * d * w * 0.5, y: sin(a) * d * h * 0.5, r: q.unit * (0.19 + 0.09 * rnd(i + seed)), a, back: i % 4 === 0 }; }); };
/** Giọt nhỏ xuống từ điểm c, đều đặn */
function drip(c: P, t: number, fall: number, many: number, r: number, seed = 0) { for (let i = 0; i < many; i++) { const w = (t / 520 + rnd(i + seed)) % 1; drop(c.x + (rnd(i + seed + 5) - 0.5) * r * 5, c.y + fall * w * w, r * (0.7 + 0.5 * rnd(i + 2)), 0.9, 0, 0.5, 1 + 1.4 * w, PI / 2); } }
/** Hơi máu bốc lên quanh điểm c */
const steam = (q: MotifCast, g: G, c: P, t: number, wide: number, tall: number, a: number, seed = 0) => { const n = q.lite ? 5 : 11; for (let i = 0; i < n; i++) { const w = (t / 900 + rnd(i + seed)) % 1; puff(g, c.x + (rnd(i + seed + 3) - 0.5) * wide + 6 * sin(w * 5 + i), c.y - tall * w, q.unit * (0.13 + 0.24 * w), STEAM, a * sin(PI * w) * 0.7, i, 0.3 + 0.6 * w, w + i); } };

// ── Huyết Trái: nợ máu thì trả bằng máu ──
/** Bàn tay máu nhìn từ lưng bàn tay. c: giữa lòng tay · ang: ngón chĩa về đâu · R: cỡ lòng tay · grip: 0 xoè, 1 nắm */
function claw(c: P, ang: number, R: number, grip: number, t: number, up: 1 | -1) {
  const at = (u: number, v: number): P => ({ x: c.x + cos(ang) * u * R - sin(ang) * v * R * up, y: c.y + sin(ang) * u * R + cos(ang) * v * R * up });
  for (const [u, v, r] of [[0, 0, 0.66], [-0.3, -0.22, 0.46], [-0.32, 0.22, 0.44], [0.26, -0.34, 0.36], [0.3, 0, 0.38], [0.24, 0.32, 0.34]]) { const p = at(u, v); drop(p.x, p.y, R * r, 1.05, 0, 0.42); }
  /** một ngón: từ khớp gốc (u, v), chĩa lệch `lean`, dài `long`; nắm lại thì cong vào giữa */
  const finger = (u: number, v: number, lean: number, long: number, thick: number, i: number) => { let a = lean * (1 - 0.55 * grip), x = u, y = v; const n = 9, step = (long * (1 - 0.42 * grip)) / n; for (let j = 0; j <= n; j++) { const s = j / n, p = at(x, y); drop(p.x, p.y, R * thick * (1 - 0.5 * s ** 1.6) * (1 + 0.1 * sin(j * 2 + 1)), 1, 0, 0.46 + 0.2 * s, j > n - 2 ? 1.6 : 1.15, ang + a * up); x += cos(a) * step; y += sin(a) * step; a -= (lean * 1.9 * grip) / n + 0.02 * sin(t / 70 + i + j); } };
  [[0.42, -0.4, -0.36, 1.18], [0.5, -0.14, -0.1, 1.42], [0.5, 0.13, 0.12, 1.34], [0.4, 0.38, 0.38, 1.02]].forEach(([u, v, lean, long], i) => finger(u, v, lean, long, 0.19, i)); finger(-0.18, 0.5, 1.12, 0.98, 0.21, 7);
}
function gatherDebt(q: MotifCast, S: MotifStage, ms: number) {
  const { on } = begin(S, ms), U = q.unit, side = sideOf(q), om = S.stand("om"), h = om.tip, c = { x: h.x + side * U * (om.back ? 0.42 : -0.16), y: h.y - U * 0.62 }; // quay lưng thì dời sang bên cho khỏi che đầu
 
  on((g, t, u, a) => { const rise = soft(u / 0.6), grow = soft((u - 0.22) / 0.6), p = { x: c.x, y: mix(h.y, c.y, rise) + 3 * sin(t / 170) }; strand(h, p, U * 0.1 * rise, 0.2, t); for (let i = 0; i < 16; i++) { const w = (t / 620 + rnd(i)) % 1, b = rnd(i + 4) * TAU + w * 2, d = U * 0.75 * (1 - w); drop(p.x + cos(b) * d, p.y + sin(b) * d * 0.7, U * 0.05 * (0.6 + w) * soft(u * 5), 0.9, 0, 0.55, 1.6, b); } if (grow < 0.5) blob(p, U * 0.22 * rise, t, 0.16); if (grow > 0.1) claw(p, -PI / 2 + side * mix(0, 0.5, soft((u - 0.7) / 0.3)), U * 0.34 * grow, 0.25 + 0.2 * sin(t / 130), t, side as 1 | -1); drip(p, t, U * 0.7, 4, U * 0.03 * rise, 3); pour(g, BLOOD, { a, clear: 0.05, fine: fineOf(q) }); S.glow(g, p.x, p.y, U * 0.9, RED, 0.28 * grow * a); });
}
function castDebt(q: MotifCast, S: MotifStage) {
  strike(); const { land, hold } = BLOOD_TIME.trai, U = q.unit, side = sideOf(q), palm = S.stand("chieu").tip, fist = S.stand("keo").tip, body = { x: q.to.x, y: q.to.y - 26 }, way = wayOf(palm, body), tear = land + 330, home = land + 800, crush = land + 1060, stop = { x: body.x - way.x * U * 0.24, y: body.y - way.y * U * 0.24 }, near = { x: fist.x + way.x * U * 0.42, y: fist.y + way.y * U * 0.42 }, R = U * 0.36, up = side as 1 | -1;
  /** cổ tay máu lúc `t`: phóng tới, giữ chặt, giật về */
  const at = (t: number): P => { const go = track(t, [0, 0.06], [land * 0.45, 0.42], [land, 1]), back = soft((t - tear) / (home - tear)); return { x: mix(mix(palm.x, stop.x, go), near.x, back), y: mix(mix(palm.y, stop.y, go), near.y, back) - U * 0.25 * sin(PI * back) }; };
  const shut = (t: number) => track(t, [0, 0.35], [land - 120, 0], [land + 70, 0.72], [tear, 0.8], [home, 1]);
  layer(S, crush + 40, undefined, (g, t) => {
    const p = at(t), h = S.palm(), len = hypot(p.x - h.x, p.y - h.y), n = max(6, floor(len / 3)), gone = soft((t - crush + 90) / 130), loot = soft((t - tear) / 160) * (1 - gone);
    for (let i = 0; i <= n; i++) { const s = i / n, m = sin(PI * s), gulp = t > tear ? 0.6 * exp(-(((s - 1 + (((t - tear) / 260) % 1.2)) / 0.1) ** 2)) : 0; drop(mix(h.x, p.x, s) - way.y * m * sin(s * 7 - t / 60) * 5, mix(h.y, p.y, s) + way.x * m * sin(s * 7 - t / 60) * 5 + m * U * 0.1, U * (0.1 + 0.05 * s + 0.07 * gulp) * (1 - 0.3 * m) * (1 - gone), 0.6, 0, 0.42, 2.4, way.ang); } // cánh tay máu: lúc giật về có búng máu chạy ngược trong lòng
    if (loot > 0) for (let i = 0; i < 5; i++) { const cut = clamp((t - tear - i * 45) / 330); if (cut < 1) strand({ x: body.x + (i - 2) * 5, y: body.y + (rnd(i) - 0.5) * 30 }, p, U * 0.085, cut, t, 6 + 12 * cut); } // máu bị giật ra còn dính thành sợi
    if (gone < 1) claw(p, way.ang, R * (1 - 0.4 * gone), shut(t), t, up); if (loot > 0) blob({ x: p.x + way.x * R * 0.5, y: p.y + way.y * R * 0.5 }, U * 0.27 * loot, t, 0.14, 2); drip(p, t, U * 0.8, 6, U * 0.035 * (1 - gone), 1);
    pour(g, BLOOD, { clear: 0.04, fine: fineOf(q) }); if (loot > 0) gleam(g, { x: p.x + way.x * R * 0.5, y: p.y + way.y * R * 0.5 }, U * 0.27 * loot, 0.8 * loot);
  });
  const back = atan2(-(q.to.y - q.from.y) / q.squash, -(q.to.x - q.from.x));
  spurt(q, S, BLOOD, q.to, land, 26, { z: 34, dir: back + PI, open: 1.1, sp: [0.8, 2.6], up: [0.6, 3], r: [0.03, 0.08], seed: 5 }); spurt(q, S, BLOOD, q.to, tear, 70, { z: 34, dir: back, open: 0.5, sp: [1.4, 4.6], up: [1.2, 3.6], r: [0.035, 0.12], over: 150, seed: 11 });
  spurt(q, S, BLOOD, { x: near.x, y: q.from.y + 2 }, crush, 44, { z: q.from.y - near.y, dir: 0, open: PI, sp: [0.5, 2.2], up: [0.2, 2.8], r: [0.03, 0.08], seed: 23 }); // bóp nát trong tay: nợ đã trả
  S.dusk(0.2, hold - 300); S.hit(body, land, true); S.hit(body, tear, true); S.flash("150, 0, 14", 0.16, tear, 240); S.shove(q.to, atan2(-way.y, -way.x), 13, tear, 40);
  S.foe(q.to, land, tear - land, (k): Guise => ({ kx: 1 - 0.1 * soft(k * 6), ky: 1 + 0.05 * soft(k * 6), x: sin(k * 60) * 2.4, y: -5 * soft(k * 3), turn: 0.05 * side * sin(k * 9) }));
}

// ── Nghịch Huyết: máu chảy ngược ──
/** Mưa ngược: giọt bật khỏi mặt đất rồi càng lên càng nhanh, dồn về điểm `goal` */
function rainUp(c: P, goal: P, wide: number, t: number, from: number, to: number, many: number, U: number, squash: number, seed = 0) { for (let i = 0; i < many; i++) { const born = from + (i / many) * (to - from) + rnd(i + seed) * 90, w = (t - born) / 460; if (w <= 0 || w >= 1) continue; const a = rnd(i + seed + 2) * TAU, d = wide * sqrt(rnd(i + seed + 7)), x0 = c.x + cos(a) * d, y0 = c.y + sin(a) * d * squash, e = w * w; drop(mix(x0, goal.x + (x0 - goal.x) * 0.18, e), mix(y0, goal.y, e), U * (0.04 + 0.05 * rnd(i + seed + 1)) * min(1, w * 7), 0.95, 0, 0.5, 1.2 + 2.6 * w, PI / 2); } }
function gatherReverse(q: MotifCast, S: MotifStage, ms: number) {
  const { on, life } = begin(S, ms), U = q.unit, me = q.from, top = { x: me.x, y: me.y - U * 2.35 };
  on((g, t, u, a) => { puddle(g, { x: me.x, y: me.y + 3 }, U * 0.8 * soft(u * 2.4), q.squash, t, a, 2); rainUp({ x: me.x, y: me.y + 2 }, top, U * 0.78, t, 60, life, q.lite ? 26 : 60, U, q.squash); pour(g, BLOOD, { a, clear: 0.12, fine: fineOf(q) }); }, me.y - 2);
  on((g, t, u, a) => { const R = U * 0.3 * soft((u - 0.2) / 0.8); blob(top, R, t, 0.16); pour(g, BLOOD, { a, clear: 0.04, fine: fineOf(q) }); gleam(g, top, R, a); S.glow(g, top.x, top.y, U * 0.8, RED, 0.25 * u * a); });
}
function castReverse(q: MotifCast, S: MotifStage) {
  strike(); const { land, hold } = BLOOD_TIME.nghich, U = q.unit, to = q.to, { w, h } = S.bulk(to), body = { x: to.x, y: to.y - 26 }, hang = land - 150, high = max(U * 1.7, h + U * 0.75), top = { x: to.x, y: to.y - high }, side = sideOf(q);
  const seat = (t: number): P => { const k = clamp((t - hang) / (land - hang)); return { x: top.x, y: mix(top.y + 3 * sin(t / 60), to.y - 14, k * k) }; }, fat = (t: number) => U * track(t, [180, 0], [hang - 150, 0.5], [hang, 0.56]);
  layer(S, hold, to.y - 3, (g, t) => { const grow = soft(t / 260) * (t < land ? 1 - 0.35 * soft((t - 500) / 500) : 1.25), dry = 1 - soft((t - land - 560) / 560); puddle(g, { x: to.x, y: to.y + 3 }, U * 0.98 * grow, q.squash, t, dry, 1); });
  for (const back of [true, false]) layer(S, land, to.y + (back ? -1 : 2), (g, t) => { // máu bò ngược từ chân lên đầu, thành dòng, rồi rời khỏi người bay lên
    for (let i = back ? 0 : 1; i < 8; i += 2) { const x0 = to.x + ((i + 0.5) / 8 - 0.5) * w * 0.92, head = clamp((t - 90 - i * 38) / 420), n = 24; for (let j = 0; j < n; j++) { const s = head - j * 0.032; if (s <= 0) break; const y = to.y - high * s, pull = soft((s - 0.45) / 0.5); drop(mix(x0 + 5 * sin(s * 11 + i), top.x + (x0 - top.x) * 0.1, pull), y, U * 0.068 * (1 - 0.6 * (j / n)) * (0.8 + 0.4 * sin(j * 1.7 + t / 55)), 0.95, 0, 0.5, 1.8, PI / 2); } }
    rainUp({ x: to.x, y: to.y + 3 }, top, U * 0.85, t, 60, hang - 260, q.lite ? 26 : 64, U, q.squash, back ? 0 : 31); pour(g, BLOOD, { clear: 0.08, fine: fineOf(q) });
  });
  layer(S, land + 30, undefined, (g, t) => { const c = seat(t), R = fat(t), k = clamp((t - hang) / (land - hang)); blob(c, R, t, 0.16, 1, 1 + 0.5 * k); if (k > 0) for (let i = 0; i < 14; i++) { const s = i / 14; drop(c.x + (rnd(i) - 0.5) * R * 0.9, mix(c.y, top.y, s * k), R * 0.42 * (1 - 0.7 * s), 0.9, 0, 0.42, 1.8, PI / 2); } for (let i = 0; i < 6; i++) { const w2 = (t / 480 + rnd(i)) % 1; drop(c.x + (rnd(i + 3) - 0.5) * R * 1.3, c.y - R * (0.7 + 0.6 * w2), R * 0.12 * (1 - w2), 0.8, 0, 0.5, 1.5, PI / 2); } pour(g, BLOOD, { clear: 0.03, fine: fineOf(q) }); gleam(g, c, R, 1 - k); }, 170); // khối máu treo trên đầu, giọt vẫn nhỏ ngược lên; rồi đổ ập xuống thành cột
  for (const back of [true, false]) S.add(land, 620, (g, k) => { const n = q.lite ? 14 : 26, wide = U * (0.3 + 1.05 * (1 - (1 - k) ** 2.4)); for (let i = 0; i < n; i++) { const f = ((i + 0.5 * rnd(i)) / n) * TAU; if (sin(f) < 0 !== back) continue; const tall = U * 1.25 * sin(PI * min(1, k * 1.12) ** 0.7) * (0.62 + 0.6 * rnd(i + 4)); for (let j = 0; j < 8; j++) { const s = j / 7; drop(to.x + cos(f) * wide * (1 + 0.22 * s), to.y + 3 + sin(f) * wide * q.squash * (1 + 0.22 * s) - tall * s, U * (0.13 - 0.085 * s) * (1 - 0.5 * k), 0.75, 0, 0.42 + 0.3 * s, 1.5, PI / 2); } } pour(g, BLOOD, { a: 1 - soft((k - 0.8) / 0.2), clear: 0.06, fine: fineOf(q) }); }, to.y + (back ? -2 : 3)); // vành máu dựng lên quanh chỗ đổ
  spurt(q, S, BLOOD, to, land, q.big ? 150 : 110, { z: 12, dir: 0, open: PI, sp: [1.4, 4.6], up: [1.6, 6.4], r: [0.035, 0.13], seed: 3 }); spurt(q, S, BLOOD, to, land + 40, 40, { z: 40, dir: 0, open: PI, sp: [0.4, 1.8], up: [2.5, 5], r: [0.04, 0.1], over: 120, seed: 41 });
  S.dusk(0.26, hold - 500); S.hit(body, land * 0.4, false); S.hit(body, land * 0.68, false); S.hit(body, land, true); S.quake(to, land, U * 1.7); S.warp({ x: to.x, y: to.y - 8 }, land, 420, { from: U * 0.3, to: U * 2, much: 0.05 }); S.flash("150, 0, 14", 0.2, land, 260);
  S.foe(to, 120, land - 120, (k): Guise => ({ y: -13 * soft(k * 2.2) + 1.5 * sin(k * 60), x: 1.8 * sin(k * 90) * soft(k * 3), ky: 1 + 0.06 * soft(k * 2), kx: 1 - 0.03 * soft(k * 2), turn: -0.07 * side * soft(k * 1.6) })); S.foe(to, land, 460, (k): Guise => ({ ky: 1 - 0.26 * (1 - soft(k * 1.3)), kx: 1 + 0.12 * (1 - soft(k * 1.3)) }));
}

// ── Huyết Ngưng: máu đông ──
/** Từ máu tươi tới vảy khô, năm nấc */
const DRYING: Hue[] = [0, 1, 2, 3, 4].map((i) => { const k = i / 4, m = (a: readonly number[], b: readonly number[]) => a.map((v, j) => mix(v, b[j], k)) as [number, number, number]; return { deep: m(BLOOD.deep, [18, 0, 4]), mid: m(BLOOD.mid, [62, 6, 12]), pale: m(BLOOD.pale, [134, 34, 32]), foam: m(BLOOD.foam, [170, 70, 62]) }; });
/** Một mũi vảy máu đông, trong như đá thạch lựu: ba mặt sáng tối khác nhau. Gốc ở (x, y), chĩa về `ang` */
function garnet(g: G, x: number, y: number, ang: number, long: number, wide: number, a: number, light = 0) {
  if (long < 2 || a <= 0.02) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(ang); g.lineJoin = "round"; const m = long * 0.3, lit = cos(ang + 2.2) > 0 ? -1 : 1, face = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  face("#2c0208", -3, -wide * 0.7, m, -wide, long, 0, m, wide, -3, wide * 0.7); face("#6e0d18", -3, lit * wide * 0.7, m, lit * wide, long, 0, m * 0.9, -lit * wide * 0.12, -3, 0); face("#b32a30", m * 0.2, lit * wide * 0.72, m, lit * wide * 0.92, long * 0.94, 0, m * 1.15, lit * wide * 0.36);
  g.strokeStyle = "rgba(20, 0, 4, .75)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-3, -wide * 0.7); g.lineTo(m, -wide); g.lineTo(long, 0); g.lineTo(m, wide); g.lineTo(-3, wide * 0.7); g.stroke(); g.strokeStyle = `rgba(255, 186, 176, ${0.5 + 0.5 * light})`; g.lineWidth = 0.9 + light; g.beginPath(); g.moveTo(m * 0.5, lit * wide * 0.6); g.lineTo(long * 0.8, lit * wide * 0.1); g.stroke(); g.restore();
}
function gatherClot(q: MotifCast, S: MotifStage, ms: number) {
  const { on } = begin(S, ms), U = q.unit, h = S.stand("om").tip, c = { x: h.x, y: h.y - U * 0.12 };
  on((g, t, u, a) => { const R = U * 0.36 * spring(u * 1.4), crust = soft((u - 0.45) / 0.5); for (let i = 0; i < 18; i++) { const w = (t / 560 + rnd(i)) % 1, b = rnd(i + 4) * TAU + 1.6 * w, d = U * 1.05 * (1 - w); drop(c.x + cos(b) * d, c.y + sin(b) * d * 0.75, U * 0.05 * (0.5 + w) * soft(u * 5) * (1 - crust), 0.9, 0, 0.5, 1.7, b); } blob(c, R, t * (1 - 0.6 * crust), 0.1 * (1 - crust)); pour(g, DRYING[floor(crust * 2.9)], { a, clear: 0.03, fine: fineOf(q) }); gleam(g, c, R, 0.9 * a * (1 - 0.5 * crust)); for (let i = 0; i < 9; i++) { const b = i * 0.7 + t / 1400, k = soft((crust - i * 0.07) / 0.35); garnet(g, c.x + cos(b) * R * 0.78, c.y + sin(b) * R * 0.78, b, U * 0.17 * k, U * 0.055, a * k); } S.glow(g, c.x, c.y, U * 0.85, RED, 0.2 * u * a); });
}
function castClot(q: MotifCast, S: MotifStage) {
  strike(); const { land, hold } = BLOOD_TIME.ngung, U = q.unit, to = q.to, { w, h } = S.bulk(to), body = { x: to.x, y: to.y - h * 0.48 }, tip = S.stand("chieu").tip, side = sideOf(q), burst = land + 1180, W = w * 0.5, fine = fineOf(q);
  const fly = (u: number): P => ({ x: mix(tip.x, body.x, u), y: mix(tip.y, body.y, u) - U * 0.5 * sin(PI * u) });
  layer(S, land, undefined, (g, t) => { const u = (t / land) ** 1.15; for (let j = 7; j >= 0; j--) { const p = fly(max(0, u - j * 0.035)); drop(p.x, p.y + j * 1.2, U * 0.2 * (1 - j / 9), 0.8, 0, 0.45, 1.5, 0); } const p = fly(u); blob(p, U * 0.34, t, 0.16); pour(g, BLOOD, { clear: 0.03, fine }); gleam(g, p, U * 0.34, 0.9); });
  /** gần điểm trúng thì máu trùm tới trước, khô trước */
  const wave = (x: number) => clamp((side * x + W) / (2 * W)), coat = film(q, w * 1.04, h * 1.04, 2), n = q.lite ? 16 : 30, span = sqrt((PI * w * h) / 4 / n);
  /** vỏ máu khô: từng mảnh nhiều cạnh ghép sát nhau */
  const plates = Array.from({ length: n }, (_, i) => { const d = sqrt((i + 0.4) / n), f = i * 2.39996 + 1, x = cos(f) * d * W * 0.94, y = sin(f) * d * h * 0.47, big = 0.82 + 0.5 * rnd(i + 90), pts = Array.from({ length: 5 + (i % 3) }, (_v, j) => { const e = (j / (5 + (i % 3))) * TAU + 0.85 * rnd(i * 7 + j), r = span * big * (0.5 + 0.38 * rnd(i * 7 + j + 50)); return { x: cos(e) * r, y: sin(e) * r }; }); return { x, y, pts, at: land + 250 + 300 * wave(x) + 90 * rnd(i), lit: clamp(0.42 - 0.36 * (x / W) - 0.46 * (y / (h * 0.5)) + 0.34 * (rnd(i + 70) - 0.5)) }; });
  /** bốn cụm vảy nhọn đâm ra khỏi vỏ, mỗi cụm một mũi lớn và mấy mũi nhỏ nghiêng theo */
  const spikes = [-2.75, -2.05, -1.25, -0.45].flatMap((f, c) => [0, -0.42, 0.38, 0.8].slice(0, q.lite ? 2 : 4).map((lean, j) => { const e = f + lean * 0.4, x = cos(e) * W * 0.8, y = sin(e) * h * 0.42; return { x, y, ang: f + lean, long: U * (j ? 0.24 + 0.14 * rnd(c * 4 + j) : 0.46 + 0.16 * rnd(c)), wide: U * (j ? 0.07 : 0.115), at: land + 480 + 260 * wave(x) + j * 45 }; }));
  const dry = (t: number) => clamp((t - land - 160) / 480), place = (p: P): P => ({ x: to.x + p.x, y: body.y + p.y });
  const shard = (g: G, o: (typeof plates)[number], x: number, y: number, z: number, turn: number, a: number, shine: number) => { if (z <= 0.02 || a <= 0.02) return; const c = (m: number) => `rgb(${floor(mix(34, 158, o.lit * m))}, ${floor(mix(2, 34, o.lit * m))}, ${floor(mix(8, 40, o.lit * m))})`; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(turn); g.scale(z, z); g.lineJoin = "round"; const f = g.createLinearGradient(-span * 0.6, -span * 0.6, span * 0.6, span * 0.6); f.addColorStop(0, c(1.15)); f.addColorStop(1, c(0.45)); g.fillStyle = f; g.beginPath(); o.pts.forEach((v) => g.lineTo(v.x, v.y)); g.closePath(); g.fill(); g.strokeStyle = "rgba(16, 0, 4, .8)"; g.lineWidth = 1.3; g.stroke(); g.strokeStyle = `rgba(255, 168, 156, ${0.06 + 0.34 * o.lit + 0.45 * shine})`; g.lineWidth = 0.9; g.beginPath(); for (const v of o.pts) if (v.x + v.y < span * 0.12) g.lineTo(v.x * 0.84, v.y * 0.84); g.stroke(); g.restore(); };
  for (const back of [true, false]) layer(S, burst, to.y + (back ? -1 : 2), (g, t) => {
    const k = dry(t), shine = hump(t, land + 760, land + 1060), jolt = t > burst - 170 ? sin(t * 1.3) * 1.7 : 0; for (const c of coat) if (c.back === back) { const z = soft((t - land - 200 * wave(c.x)) / 130); if (z > 0) drop(to.x + c.x + jolt, body.y + c.y + (1 - k) * 3 * sin(t / 120 + c.a), c.r * z, 0.5, 0, 0.42); } pour(g, DRYING[min(4, floor(k * 4.99))], { clear: 0.05, fine });
    if (back) return; for (const c of spikes) { const z = spring((t - c.at) / 190); if (t > c.at) { const p = place(c); garnet(g, p.x + jolt, p.y, c.ang, c.long * z, c.wide * min(1, z), 1, shine); } }
    for (const o of plates) { const p = place(o); shard(g, o, p.x + jolt, p.y, spring((t - o.at) / 170) * (t > o.at ? 1 : 0), 0, 1, shine * hump((o.x / W + 1) / 2 + 0.25, 0, 1.5)); }
    if (t > burst - 260) { const c = clamp((t - burst + 260) / 240); g.strokeStyle = `rgba(255, 160, 138, ${0.95 * c})`; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { let x = to.x + (rnd(i) - 0.5) * W * 0.4, y = body.y + (rnd(i + 2) - 0.5) * h * 0.3, f = rnd(i + 4) * TAU; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6 * c; j++) { f += (rnd(i * 7 + j) - 0.5) * 1.5; x += cos(f) * U * 0.13; y += sin(f) * U * 0.1; g.lineTo(x, y); } g.stroke(); } } // vết nứt loang trước khi vỡ
  });
  /** mảnh vỡ văng ra: bay cong, chạm đất thì nằm lại rồi tan */
  const toss = (o: P, seed: number, dt: number) => { const f = atan2(o.y - h * 0.1, o.x || 0.1), v = U * (1.3 + 2.6 * rnd(seed)), up = U * (1.4 + 2.6 * rnd(seed + 1)), floorY = to.y - body.y + (rnd(seed + 2) - 0.3) * U * 0.5, y = o.y + (sin(f) * v * 0.5 - up) * dt + 5.5 * U * dt * dt, down = y > floorY; return { x: o.x + cos(f) * v * min(dt, 0.72), y: min(y, floorY), turn: (rnd(seed + 3) - 0.5) * 15 * (down ? 0.55 : dt), a: 1 - soft((dt - 0.62 - 0.22 * rnd(seed + 4)) / 0.3) }; };
  layer(S, hold, to.y + 3, (g, t) => { const dt = (t - burst) / 1000; plates.forEach((o, i) => { const z = toss(o, i * 5, dt), p = place(z); shard(g, o, p.x, p.y, 0.86, z.turn, z.a, 0); }); spikes.forEach((c, i) => { const z = toss(c, i * 5 + 300, dt), p = place(z); garnet(g, p.x, p.y, c.ang + z.turn, c.long * 0.8, c.wide, z.a); }); }, burst);
  sprayer(q, S)(body, burst, 18, { rgb: "120, 16, 24", shape: "khoi", life: 0.7, r: 12 }, 190, 0.3); spurt(q, S, BLOOD, to, land, 50, { z: h * 0.5, dir: side > 0 ? 0 : PI, open: 1.3, sp: [0.9, 3.4], up: [0.6, 3.4], r: [0.03, 0.1], seed: 7 });
  S.dusk(0.2, hold - 500); S.hit(body, land, true); S.shove(to, side > 0 ? 0 : PI, 10, land, 50); S.hit(body, burst, true); S.quake(to, burst, U * 1.2); S.flash("190, 30, 40", 0.18, burst, 220);
  S.foe(to, land + 330, burst - land - 330, (k): Guise => ({ kx: 0.98, x: k > 0.82 ? sin(k * 260) * 1.8 : 0 }));
}

// ── Huyết Phệ: máu biết cắn ──
interface Fang { x: number; y: number; ang: number; long: number }
/** Một cái đầu máu: cổ uốn chữ S mọc từ `root`, đầu ở `head` chĩa về `ang`, miệng há `open` (rad), to gấp `z`. gulp: búng máu đang nuốt nằm đâu trên cổ (1 sát đầu, 0 ở gốc). Trả về răng để vẽ sau khi dựng xong máu */
function biter(root: P, head: P, ang: number, open: number, U: number, t: number, gulp: number, seed: number, z = 1): Fang[] {
  const u = U * z, dx = cos(ang), dy = sin(ang), nape = { x: head.x - dx * u * 0.24, y: head.y - dy * u * 0.24 }, out = head.x >= root.x ? 1 : -1, sway = U * 0.1 * sin(t / 170 + seed * 2), n = 40;
  const way = [root, root, { x: root.x - out * U * 0.08 - sway, y: mix(root.y, nape.y, 0.36) }, { x: mix(root.x, nape.x, 0.45) + out * U * 0.3 + sway, y: mix(root.y, nape.y, 0.72) }, { x: nape.x + out * U * 0.27, y: nape.y - U * 0.17 }, nape, head]; // lượn vào, ra, rồi vòng tròn qua đỉnh, như rắn ngóc đầu
  const along = (s: number, k: "x" | "y") => { const w = min(3.999, s * 4), i = floor(w), f = w - i, [p, q, r, e] = [way[i][k], way[i + 1][k], way[i + 2][k], way[i + 3][k]]; return 0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - e) * f * f + (3 * q - p - 3 * r + e) * f ** 3); };
  for (let i = 0; i < 7; i++) drop(root.x + (i - 3) * u * 0.11, root.y + 2, u * (0.23 - 0.045 * abs(i - 3)), 0.6, 0, 0.42, -1.4); // chân cổ dính vào vũng máu
  for (let i = 0; i <= n; i++) { const s = i / n, x = along(s, "x"), y = along(s, "y"); drop(x, y, u * (0.215 - 0.09 * s + 0.1 * exp(-(((s - gulp) / 0.09) ** 2))), 0.55, 0, 0.36 + 0.2 * rnd(i + seed), 1.5, atan2(along(min(1, s + 0.03), "y") - y, along(min(1, s + 0.03), "x") - x || 0.01)); }
  for (const [v, r] of [[-0.2, 0.165], [-0.09, 0.225], [0.05, 0.215]]) drop(head.x + dx * v * u, head.y + dy * v * u, u * r, 0.85, 0, 0.44, 1.2, ang); // sọ, phình ra ở má
  const over = sin(ang - 0.6) < sin(ang + 0.6) ? -1 : 1, fangs: Fang[] = []; // hàm nào nằm trên
  for (const d of [over, -over]) { const top = d === over; for (let j = 0; j <= 8; j++) { const f = ang + d * open * (top ? 0.44 : 0.6), l = u * (0.05 + (top ? 0.047 : 0.04) * j), x = head.x + cos(f) * l - sin(f) * d * u * 0.07, y = head.y + sin(f) * l + cos(f) * d * u * 0.07, r = u * (top ? 0.185 - 0.0135 * j : 0.135 - 0.01 * j); drop(x, y, r, 0.9, 0, 0.5, 1.15, f); if (open > 0.1 && (top ? j === 3 || j === 6 || j === 8 : j === 4 || j === 7)) fangs.push({ x: x + sin(f) * d * r * 0.42, y: y - cos(f) * d * r * 0.42, ang: f - (d * PI) / 2 + d * 0.16, long: u * (top && j === 8 ? 0.21 : 0.135) }); } }
  return fangs;
}
function teeth(g: G, all: Fang[]) { for (const f of all) { const w = f.long * 0.3; g.save(); g.translate(f.x, f.y); g.rotate(f.ang); g.fillStyle = "#f7e2d4"; g.strokeStyle = "rgba(66, 2, 10, .7)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(f.long * 0.6, -w * 0.7, f.long, 0); g.quadraticCurveTo(f.long * 0.5, w * 0.5, 0, w); g.closePath(); g.fill(); g.stroke(); g.restore(); } }
function gatherBite(q: MotifCast, S: MotifStage, ms: number) {
  const { on } = begin(S, ms), U = q.unit, side = sideOf(q), h = S.stand("dat").tip, spot = { x: q.from.x + side * U * 0.55, y: q.from.y + 6 };
  on((g, t, u, a) => { const grow = soft((u - 0.12) / 0.7); puddle(g, spot, U * 0.85 * grow, q.squash, t, a, 4); for (let i = 0; i < 8; i++) { const w = (t / 430 + rnd(i)) % 1, z = sin(PI * w); drop(spot.x + (rnd(i + 2) - 0.5) * U * 1.2 * grow, spot.y + (rnd(i + 5) - 0.5) * U * 0.5 * grow, U * 0.12 * z * grow, 1.1, 0, 0.6); } pour(g, BLOOD, { a, clear: 0.06, fine: fineOf(q) }); }, q.from.y - 2);
  on((g, t, u, a) => { strand(h, { x: mix(h.x, spot.x, 0.6), y: spot.y }, U * 0.07 * soft(u * 3) * (1 - soft((u - 0.8) / 0.2)), 0.15, t); let bite: Fang[] = []; if (u > 0.5) { const z = soft((u - 0.5) / 0.35); bite = biter({ x: spot.x + side * U * 0.16, y: spot.y + 2 }, { x: spot.x + side * U * 0.42 + 4 * sin(t / 130), y: spot.y - U * 0.95 * z }, side > 0 ? -0.2 : PI + 0.2, 0.35 + 0.35 * sin(t / 95), U, t, -1, 3, 0.4 + 0.6 * z); } pour(g, BLOOD, { a, clear: 0.04, fine: fineOf(q) }); if (a > 0.5) teeth(g, bite); }, q.from.y + 6);
}
function castBite(q: MotifCast, S: MotifStage) {
  strike(); const { land, hold } = BLOOD_TIME.phe, U = q.unit, to = q.to, { w, h } = S.bulk(to), side = sideOf(q), body = { x: to.x, y: to.y - h * 0.5 }, start = { x: q.from.x + side * U * 0.55, y: q.from.y + 6 }, reach = 470, leave = land + 860, fine = fineOf(q), many = q.lite ? 3 : 4;
  const crawl = (t: number): P => { const k = track(t, [0, 0], [reach * 0.4, 0.3], [reach, 1]); return { x: mix(start.x, to.x, k), y: mix(start.y, to.y + 4, k) }; };
  layer(S, hold, min(q.from.y, to.y) - 4, (g, t) => { const c = crawl(t), dry = 1 - soft((t - leave - 340) / (hold - leave - 380)); if (t < reach + 260) for (let i = 1; i < 14; i++) { const p = crawl(max(0, t - i * 34)), z = 1 - i / 14; drop(p.x, p.y + sin(i * 2 + t / 60) * 4, U * 0.34 * z, 0.55 * z, 0, 0.45, -1.6 / q.squash); } puddle(g, { x: to.x, y: to.y + 4 }, U * 1.08 * soft((t - reach + 130) / 300), q.squash, t, dry, 1); if (t < reach + 160) pool(c, U * 0.6 * (1 - soft((t - reach) / 160)), t, q.squash, 1, 0.7); for (let i = 0; i < 9; i++) { const v = (t / 380 + rnd(i)) % 1; drop(c.x + (rnd(i + 2) - 0.5) * U * 1.5, c.y + (rnd(i + 5) - 0.5) * U * 0.7, U * 0.1 * sin(PI * v) * dry, 1, 0, 0.6); } if (t < reach + 60) { const k = 1 - soft((t - reach + 60) / 120); for (let i = 0; i < 5; i++) drop(c.x + (i - 2) * U * 0.13, c.y - U * 0.14 * k * (1 - abs(i - 2) * 0.12), U * 0.24 * k, 1.1, 0, 0.5); } pour(g, BLOOD, { a: 0.35 + 0.65 * dry, clear: 0.05, fine }); }); // vũng máu trườn sát đất, lưng gồ lên như có con gì bơi bên dưới
  /** từng cái đầu: gốc ở vành vũng máu, cắn vào đâu, cắn lúc nào */
  const heads = Array.from({ length: many }, (_, i) => { const f = [0.42, 2.72, -0.6, 3.75][i], root = { x: to.x + cos(f) * U * 0.78, y: to.y + 4 + sin(f) * U * 0.66 * q.squash }, d = cos(f) >= 0 ? 1 : -1; return { root, d, goal: { x: to.x + d * w * [0.3, 0.32, 0.2, 0.18][i], y: to.y - h * [0.45, 0.56, 0.88, 0.84][i] }, bite: land + i * 105, back: sin(f) < -0.1, high: { x: root.x + d * U * [0.2, 0.12, 0.05, 0.1][i], y: to.y - h * [0.7, 0.9, 1, 1.02][i] - U * [0.36, 0.3, 0.5, 0.42][i] } }; });
  for (const back of [true, false]) layer(S, leave + 420, to.y + (back ? -1 : 3), (g, t) => {
    const all: Fang[] = []; heads.forEach((o, i) => { if (o.back !== back) return; const up = soft((t - o.bite + 380) / 260), hit = clamp((t - o.bite + 90) / 90) ** 2, off = soft((t - leave - i * 45) / 280); if (up <= 0 || off >= 1) return;
      const rear = 14 * hump(t, o.bite - 190, o.bite - 40), wait = { x: mix(o.root.x, o.high.x, up) + o.d * rear, y: mix(o.root.y - U * 0.2, o.high.y, up) - rear * 0.5 }, tug = t > o.bite ? sin(t / 46 + i * 2) * 3.4 : 0, head = { x: mix(mix(wait.x, o.goal.x, hit), o.root.x + o.d * U * 0.3, off) + tug * o.d, y: mix(mix(wait.y, o.goal.y, hit), o.root.y - U * 0.1, off) - 22 * sin(PI * off) }, aim = atan2(to.y - h * 0.5 - head.y, to.x - head.x || -o.d), chew = t > o.bite ? 0.16 + 0.24 * max(0, sin((t - o.bite) / 62)) : 1.05 * up;
      all.push(...biter(o.root, head, off > 0 ? mix(aim, -PI / 2, off * 0.6) : aim, off > 0 ? 0.6 : chew, U, t, t > o.bite + 90 && off === 0 ? 1 - (((t - o.bite) / 300) % 1.25) : -1, i + 1, 1.06 * (0.45 + 0.55 * up) * (1 - 0.7 * off))); }); // lùi lấy đà rồi lao vào cắn, vừa giằng vừa nuốt
    pour(g, BLOOD, { clear: 0.04, fine }); teeth(g, all);
  });
  heads.forEach((o, i) => { S.hit(o.goal, o.bite, i === 0 || i === many - 1); spurt(q, S, BLOOD, { x: o.goal.x, y: to.y + (o.back ? -2 : 3) }, o.bite, 16, { z: to.y - o.goal.y, dir: o.d > 0 ? 0 : PI, open: 0.9, sp: [0.6, 2.4], up: [0.8, 3], r: [0.03, 0.075], seed: i * 13 + 3 }); }); S.hit(body, land + 560, false);
  S.dusk(0.24, hold - 400); S.quake(to, reach, U * 0.8); S.foe(to, land, leave - land, (k): Guise => ({ x: 4.2 * sin(k * 52) * (1 - 0.4 * k), y: -4 * hump(k, 0, 1), turn: 0.07 * sin(k * 27), kx: 1 - 0.05 * soft(k * 4) }));
}

// ── Phấn Chiến: máu sôi, xông vào đấm dồn ──
/** Máu sôi trên người: giọt đỏ bật khỏi da rồi bay lên */
function boil(c: P, t: number, U: number, a: number, many: number, seed = 0) { for (let i = 0; i < many; i++) { const w = (t / 640 + rnd(i + seed)) % 1; drop(c.x + (rnd(i + seed + 2) - 0.5) * U * 0.85 * (1 + 0.3 * w), c.y - U * 0.15 - U * 1.1 * rnd(i + seed + 4) - U * 0.7 * w * w, U * (0.03 + 0.045 * rnd(i + seed + 6)) * sin(PI * w) * a, 1, 0, 0.6, 1 + w, PI / 2); } }
function gatherFury(q: MotifCast, S: MotifStage, ms: number) {
  const { on } = begin(S, ms), U = q.unit, me = q.from, chest = { x: me.x, y: me.y - 48 }, beats = [0.16, 0.4, 0.6, 0.76, 0.9];
  on((g, t, u, a) => puddle(g, { x: me.x, y: me.y + 3 }, U * 0.72 * soft(u * 1.6), q.squash, t, a * 0.85, 6), me.y - 2);
  on((g, t, u, a) => { const thump = max(...beats.map((b) => (u < b ? 0 : exp(-(u - b) * 22)))); S.me(g, { tint: "#c4142a", a: (0.16 + 0.3 * u + 0.34 * thump) * a, kx: 1 + 0.035 * thump, ky: 1 + 0.025 * thump }); S.glow(g, chest.x, chest.y, U * (0.5 + 0.7 * thump), RED, (0.25 + 0.5 * thump) * a); for (const b of beats) { const k = (u - b) / 0.22; if (k > 0 && k < 1) { g.strokeStyle = `rgba(${RED}, ${0.7 * (1 - k) * a})`; g.lineWidth = 5 * (1 - k) + 0.6; g.beginPath(); g.ellipse(chest.x, chest.y, U * (0.25 + 1.1 * k), U * (0.25 + 1.1 * k), 0, 0, TAU); g.stroke(); } } boil(me, t, U, soft(u * 1.8) * (0.8 + 0.5 * thump), q.lite ? 16 : 40); pour(g, BLOOD, { a, clear: 0.05, fine: fineOf(q) }); steam(q, g, { x: me.x, y: me.y - U * 0.7 }, t, U * 0.9, U * 1.3, 0.75 * u * a); }, me.y + 2); // tim đập dồn, mỗi nhịp dội ra một vòng
}
function castFury(q: MotifCast, S: MotifStage) {
  strike(); const { land } = BLOOD_TIME.chien, U = q.unit, to = q.to, me = q.from, body = { x: to.x, y: to.y - 28 }, way = wayOf(me, to), far = max(0, way.d - U * 0.98), v = { x: way.x * far, y: way.y * far }, face = sideOf(q), leave = land + 860, back = leave + 330;
  const blows: { at: number; pose: FightPose; big?: boolean }[] = [{ at: land, pose: "dam" }, { at: land + 170, pose: "moc" }, { at: land + 340, pose: "dam" }, { at: land + 620, pose: "bo", big: true }];
  const run = (t: number) => track(t, [0, 0], [100, -0.05], [land - 60, 1], [leave, 1], [back, 0]), jab = (t: number) => blows.reduce((s, b) => s + (b.big ? 11 : 7) * hump(t, b.at - 70, b.at + 130), 0), off = (t: number): P => ({ x: v.x * run(t) + way.x * jab(t), y: v.y * run(t) + way.y * jab(t) * 0.6 - 9 * hump(t, 60, land - 40) - 9 * hump(t, leave, back) - 16 * hump(t, land + 400, land + 620) });
  S.body(0, back + 20, (k): Guise => { const o = off(k * (back + 20)); return { x: o.x, y: o.y }; }); S.pose(0, land - 70, "chay"); blows.forEach((b, i) => S.pose(b.at - 70, (blows[i + 1]?.at ?? leave) - b.at, b.pose)); S.pose(leave - 60, back - leave + 60, "thu");
  layer(S, back, undefined, (g, t) => { const o = off(t); if (!q.lite) for (let j = 4; j > 0; j--) { const p = off(max(0, t - j * 34)); if (hypot(p.x - o.x, p.y - o.y) > 5) S.me(g, { x: p.x, y: p.y, tint: "#a80d20", a: 0.34 - 0.06 * j }); } const heat = 1 - soft((t - leave) / 300); S.me(g, { x: o.x, y: o.y, tint: "#c4142a", a: 0.36 * heat }); });
  layer(S, back, undefined, (g, t) => { const o = off(t), now = blows.filter((b) => t >= b.at - 90 && t < b.at + 110).pop(), c = { x: me.x + o.x, y: me.y + o.y }, heat = 1 - soft((t - leave) / 300); boil(c, t, U, heat, q.lite ? 12 : 26, 5);
    if (now) { const h = S.palm(), k = clamp((t - now.at + 90) / 90), z = U * (now.big ? 0.3 : 0.21) * hump(t, now.at - 110, now.at + 120); blob(h, z, t, 0.2, now.at); for (let j = 1; j < 9; j++) drop(h.x - face * j * U * 0.085 * k, h.y - (now.big ? j * U * 0.12 * k : sin(j) * 3), z * (0.8 - j * 0.08), 0.9, 0, 0.5, 2, now.big ? PI / 2 : 0); } pour(g, BLOOD, { clear: 0.05, fine: fineOf(q) }); if (heat > 0) steam(q, g, { x: c.x, y: c.y - U * 0.6 }, t, U * 0.9, U * 1.1, 0.6 * heat); });
  const dir = atan2((to.y - me.y) / q.squash, to.x - me.x); blows.forEach((b, i) => { S.hit({ x: body.x - way.x * 8, y: body.y - (i % 2 ? 10 : 0) }, b.at, !!b.big || !i); spurt(q, S, BLOOD, to, b.at, b.big ? 90 : 34, { z: 32, dir, open: b.big ? 1.5 : 0.7, sp: b.big ? [1.4, 4.8] : [1.2, 4], up: b.big ? [1.2, 5] : [0.4, 2.6], r: [0.03, b.big ? 0.13 : 0.09], seed: i * 17 + 2 }); S.shove(to, atan2(way.y, way.x), b.big ? 30 : 7, b.at, b.big ? 90 : 30); S.warp(body, b.at, 260, { from: U * 0.2, to: U * (b.big ? 1.7 : 0.9), much: b.big ? 0.06 : 0.035 }); });
  S.dusk(0.18, leave); S.quake(to, blows[3].at, U * 1.6); S.flash("190, 10, 26", 0.2, blows[3].at, 240);
}

// ── Huyết Cuồng: cầu máu bám dính (ch. 183, 185) ──
/** Vòi máu quờ quạng mọc ra từ khối cầu */
function lash(c: P, R: number, t: number, many: number, long: number, seed = 0) { for (let i = 0; i < many; i++) { const a0 = (i / many) * TAU + t / 900 + seed, l = long * (0.7 + 0.5 * sin(t / 130 + i * 1.9)); for (let j = 0; j < 8; j++) { const s = j / 8, a = a0 + 0.9 * s * sin(t / 150 + i * 2.3); drop(c.x + cos(a) * (R * 0.75 + l * s), c.y + sin(a) * (R * 0.75 + l * s), R * 0.24 * (1 - 0.72 * s), 0.95, 0, 0.45 + 0.3 * s, 1.35, a); } } }
function gatherFrenzy(q: MotifCast, S: MotifStage, ms: number) {
  const { on } = begin(S, ms), U = q.unit, h = S.stand("nang").tip, c = { x: q.from.x, y: h.y - U * 0.42 };
  on((g, t, u, a) => { const R = U * 0.42 * soft(u * 1.15); for (let i = 0; i < 26; i++) { const w = (t / 700 + rnd(i)) % 1, b = rnd(i + 4) * TAU + 3 * w, d = U * 1.35 * (1 - w) + R * 0.6; drop(c.x + cos(b) * d, c.y + sin(b) * d * 0.72, U * 0.055 * (0.5 + w) * soft(u * 5), 0.9, 0, 0.5, 2, b + PI / 2); } blob(c, R, t, 0.18); lash(c, R, t, 6, U * 0.34 * soft((u - 0.4) / 0.5)); drip({ x: c.x, y: c.y + R * 0.8 }, t, U * 0.7, 5, U * 0.035 * u); pour(g, BLOOD, { a, clear: 0.03, fine: fineOf(q) }); gleam(g, c, R, 0.9 * a); S.glow(g, c.x, c.y, U * 1.2, RED, 0.28 * u * a); });
}
function castFrenzy(q: MotifCast, S: MotifStage) {
  strike(); const { land, hold } = BLOOD_TIME.cuong, U = q.unit, z = clamp((q.form?.s ?? 1) / 1.1), to = q.to, { w, h } = S.bulk(to), body = { x: to.x, y: to.y - h * 0.5 }, tip = S.stand("nem").tip, side = sideOf(q), fine = fineOf(q), fade = hold - 520, R = U * 0.42 * z;
  const fly = (u: number): P => ({ x: mix(tip.x, body.x, u), y: mix(tip.y - U * 0.3, body.y, u) - U * 0.95 * sin(PI * u) });
  layer(S, land, undefined, (g, t) => { const u = (t / land) ** 1.15, p = fly(u); for (let j = 9; j > 0; j--) { const o = fly(max(0, u - j * 0.032)); drop(o.x + (rnd(j) - 0.5) * 8, o.y + j * 1.6, R * 0.42 * (1 - j / 11), 0.85, 0, 0.45, 1.4, 0); } blob(p, R, t, 0.2); lash(p, R, t * 1.6, 6, U * 0.3); drip({ x: p.x, y: p.y + R * 0.7 }, t, U * 0.9, 5, U * 0.04); pour(g, BLOOD, { clear: 0.03, fine }); gleam(g, p, R, 0.9); });
  /** mảng máu bám khắp thân, bò quanh, không chịu rời */
  const grip = film(q, w * 1.02, h * 1.02, 5);
  for (const back of [true, false]) layer(S, hold, to.y + (back ? -1 : 2), (g, t) => {
    const open = spring((t - land) / 230), off = soft((t - fade) / (hold - fade)), pulse = 1 + 0.07 * sin(t / 85); for (const o of grip) if (o.back === back) { const slide = 5 * sin(t / 210 + o.a * 2); drop(to.x + (o.x + slide) * open * pulse, body.y + (o.y + slide * 0.6) * open * pulse + 22 * off, o.r * open * (1 - off) * (1 + 0.16 * sin(t / 80 + o.a * 3)), 0.5, 0, 0.42); }
    if (!back) { lash(body, w * 0.3, t, 7, U * 0.46 * open * (1 - off), 1); drip({ x: to.x, y: to.y - h * 0.2 }, t, h * 0.3, 8, U * 0.045 * (1 - off), 2); for (let i = 0; i < 6; i++) { const v = (t / 330 + rnd(i)) % 1; drop(to.x + (rnd(i + 2) - 0.5) * w * 0.7, body.y + (rnd(i + 5) - 0.5) * h * 0.6, U * 0.13 * sin(PI * v) * (1 - off), 1.15, 0, 0.7); } } pour(g, BLOOD, { clear: 0.14, fine });
  }, land);
  const rim = q.cells.filter((c) => hypot(c.x - to.x, c.y - to.y) > 4).slice(0, q.lite ? 3 : 6); if (rim.length) { layer(S, land + 900, undefined, (g, t) => { rim.forEach((c, i) => { const k = (t - land - i * 18) / 280; if (k <= 0 || k >= 1) return; for (let j = 0; j < 6; j++) { const u = clamp(k - j * 0.05); drop(mix(body.x, c.x, u), mix(body.y, c.y, u) - U * 1.1 * sin(PI * u), U * 0.13 * (1 - j / 7), 0.95, 0, 0.45, 1.6, atan2(c.y - body.y, c.x - body.x)); } }); pour(g, BLOOD, { clear: 0.05, fine }); }, land); layer(S, hold, min(to.y, ...rim.map((c) => c.y)) - 5, (g, t) => { rim.forEach((c, i) => { const k = t - land - 280 - i * 18, dry = 1 - soft((k - 700) / 560); if (k > 0 && dry > 0) { puddle(g, { x: c.x + (rnd(i + 8) - 0.5) * U * 0.3, y: c.y + 2 + (rnd(i + 5) - 0.5) * U * 0.2 }, U * (0.3 + 0.18 * rnd(i + 2)) * spring(k / 200), q.squash, t, dry, i * 3); for (let j = 0; j < 2; j++) { const v = (t / 420 + rnd(i * 3 + j)) % 1; drop(c.x + (rnd(i + j * 5) - 0.5) * U * 0.44, c.y + (rnd(i + j) - 0.5) * U * 0.2, U * 0.075 * sin(PI * v) * dry, 1, 0, 0.6); } } }); pour(g, BLOOD, { clear: 0.08, fine }); }, land); rim.forEach((c, i) => S.hit({ x: c.x, y: c.y - 16 }, land + 280 + i * 18, false)); } // máu văng sang các ô quanh, đọng thành vũng sôi
  layer(S, hold, to.y + 3, (g, t) => steam(q, g, { x: to.x, y: to.y - h * 0.4 }, t, w * 1.1, U * 1.1, 0.62 * soft((t - land) / 300) * (1 - soft((t - fade) / 460))), land); spurt(q, S, BLOOD, to, land, 70, { z: h * 0.5, dir: side > 0 ? 0 : PI, open: 1.7, sp: [0.9, 3.8], up: [0.8, 4], r: [0.03, 0.11], seed: 9 });
  S.dusk(0.22, hold - 500); S.hit(body, land, true); S.quake(to, land, U * 1.3); S.shove(to, side > 0 ? 0 : PI, 12, land, 60); for (let i = 1; i < 4; i++) S.hit(body, land + i * 290, i === 3);
  S.foe(to, land + 60, fade - land, (k): Guise => ({ x: 3 * sin(k * 74) * (1 - 0.5 * k), turn: 0.055 * sin(k * 31), ky: 1 - 0.05 * hump(k, 0, 1) }));
}

/** Hình đứng yên cho phòng tập, vẽ gọn trong ô vuông cạnh `size` tâm (x, y) */
export function stillBlood(g: G, F: SkillForm, x: number, y: number, size: number) {
  const act = bloodOf(F), at = (u: number, v: number): P => ({ x: x + u * size, y: y + v * size }); let bite: Fang[] = [], shiny: [P, number] | null = null;
  if (act === "trai") { strand(at(-0.44, 0.46), at(-0.14, 0.16), size * 0.1, 0.1, 0); claw(at(-0.08, 0.1), -0.78, size * 0.25, 0.08, 0, 1); }
  else if (act === "nghich") { blob(at(0, -0.24), size * 0.2, 0, 0.14); shiny = [at(0, -0.24), size * 0.2]; for (let i = 0; i < 15; i++) { const u = (i % 5) / 4 - 0.5, v = 0.44 - 0.17 * floor(i / 5) - 0.1 * rnd(i); const p = at(u * 0.62 * (0.6 + v), v); drop(p.x, p.y, size * (0.028 + 0.02 * rnd(i + 4)), 1, 0, 0.5, 2, PI / 2); } }
  else if (act === "ngung") blob(at(0, 0.28), size * 0.24, 0, 0.05, 0, 0.5);
  else if (act === "phe") bite = biter(at(-0.12, 0.74), at(-0.04, -0.1), 0.08, 1, size * 0.78, 0, -1, 2);
  else if (act === "chien") { const c = at(0.14, -0.04); blob(c, size * 0.24, 0, 0.2); shiny = [c, size * 0.24]; for (let j = 1; j < 9; j++) { const p = at(0.14 - j * 0.068, -0.04 + 0.035 * sin(j * 1.8)); drop(p.x, p.y, size * (0.17 - 0.016 * j), 0.8, 0, 0.5, 2, 0); } }
  else { blob(at(0, 0), size * 0.23, 0, 0.18); lash(at(0, 0), size * 0.23, 400, 7, size * 0.2); shiny = [at(0, 0), size * 0.23]; }
  pour(g, act === "ngung" ? DRYING[4] : BLOOD, { clear: 0.02, fine: 1.8 }); teeth(g, bite); if (shiny) gleam(g, ...shiny, 0.9);
  if (act === "ngung") for (const [u, f, l, w] of [[-0.2, -1.95, 0.46, 0.085], [0.2, -1.25, 0.42, 0.085], [-0.08, -1.72, 0.68, 0.11], [0.1, -1.42, 0.56, 0.1], [0.01, -1.55, 0.36, 0.09]]) { const p = at(u, 0.3); garnet(g, p.x, p.y, f, size * l, size * w, 1, 0.3); } // cụm tinh thể mọc đứng
}

const SCENE: Record<Blood, { gather: (q: MotifCast, S: MotifStage, ms: number) => void; cast: (q: MotifCast, S: MotifStage) => void }> = { trai: { gather: gatherDebt, cast: castDebt }, nghich: { gather: gatherReverse, cast: castReverse }, ngung: { gather: gatherClot, cast: castClot }, phe: { gather: gatherBite, cast: castBite }, chien: { gather: gatherFury, cast: castFury }, cuong: { gather: gatherFrenzy, cast: castFrenzy } };
export const gatherBlood = (q: MotifCast, S: MotifStage, ms: number) => SCENE[bloodOf(q.form)!].gather(q, S, ms);
export const castBlood = (q: MotifCast, S: MotifStage) => SCENE[bloodOf(q.form)!].cast(q, S);
