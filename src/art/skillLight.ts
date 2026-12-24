/**
 * Chiêu ánh sáng của sân bàn cờ: dòng nắng chảy thật (dải hình fx/light.webp trôi theo đường cong), cầu nắng, lũ sáng, sông sao.
 * Bôn Quang Lưu, Nhật Hạ Trường Hà (ch. 397): cầu nắng tụ trên trời nổ thành dòng nước ánh sáng, giọt nào cũng như mảnh mặt trời, trút xuống trắng cả chiến trường.
 * Cực Quang (ch. 405): hào quang thời thái cổ, xuyên qua mọi thứ. Cỡ, nhịp và hình cụ thể TỰ CHẾ.
 */
import type { MotifCast, MotifStage } from "./skillMotif";
import META from "../assets/art/fx/light.json";
import src from "../assets/art/fx/light.webp";

interface P { x: number; y: number }
type Pic = keyof typeof META;
const sheet = Object.assign(new Image(), { src }), { sin, cos, PI, min, max, atan2, hypot, floor } = Math, TAU = PI * 2, clamp = (v: number) => min(1, max(0, v)), out3 = (k: number) => 1 - (1 - clamp(k)) ** 3, smooth = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c); };
const rnd = (n: number) => { const v = sin(n * 61.7 + 2.9) * 43758.5453; return v - floor(v); };
/** Vẽ một hình, điểm neo ở gốc toạ độ, cao `tall` */
function pic(g: CanvasRenderingContext2D, k: Pic, tall: number, a: number, wide = 1) { if (!sheet.complete || !sheet.naturalWidth || a <= 0.01) return; const [x, y, w, h, ax, ay] = META[k], z = tall / h, old = g.globalAlpha; g.globalAlpha = old * min(1, a); g.drawImage(sheet, x, y, w, h, -ax * z * wide, -ay * z, w * z * wide, h * z); g.globalAlpha = old; }
interface Flow { path: (u: number) => P; len: number; wide: (u: number) => number; tex: Pic; speed: number; from: number; to: number; t: number; a: number; seed?: number; flip?: boolean; straight?: boolean }
const STRETCH = 0.5; // kéo dài vân theo dòng cho mượt như nước
const HEAD = 0.16, TAIL = 0.2; // đầu và đuôi dòng thon lại trong phần này của chiều dài
/** Dải hình nhân đôi, để lấy mẫu vắt qua chỗ nối mà không đứt */
const strips = new Map<Pic, HTMLCanvasElement>();
function strip(k: Pic) { let el = strips.get(k); if (!el) { const [x, y, w, h] = META[k]; el = document.createElement("canvas"); el.width = w * 2; el.height = h; const g = el.getContext("2d")!; g.drawImage(sheet, x, y, w, h, 0, 0, w, h); g.drawImage(sheet, x, y, w, h, w, 0, w, h); strips.set(k, el); } return el; }
/** Trải dải hình dọc theo đường cong từ `from` tới `to` (0..1), hình trôi về phía trước theo thời gian nên nhìn như đang chảy */
function river(g: CanvasRenderingContext2D, f: Flow, steps: number) {
  if (!sheet.complete || !sheet.naturalWidth || f.to - f.from < 0.004 || f.a <= 0.01) return; const el = strip(f.tex), [, , sw, sh] = META[f.tex], n = max(2, Math.ceil(steps * (f.to - f.from))), old = g.globalAlpha;
  for (let i = 0; i < n; i++) {
    const u0 = f.from + ((f.to - f.from) * i) / n, u1 = f.from + ((f.to - f.from) * (i + 1)) / n, p = f.path(u0), q = f.path(u1), L = hypot(q.x - p.x, q.y - p.y), mid = (u0 + u1) / 2, head = clamp((f.to - mid) / HEAD), tail = clamp((mid - f.from) / TAIL), w = f.wide(mid) * (0.12 + 0.88 * Math.sqrt(1 - (1 - head) ** 2)) * (0.2 + 0.8 * Math.sqrt(1 - (1 - tail) ** 2)), z = (sh / max(8, f.wide(mid))) * STRETCH, take = min(sw, L * z), at = ((((u0 * f.len - f.t * f.speed) * z + (f.seed ?? 0) * sw) % sw) + sw) % sw; // hai đầu dòng thon tròn rồi loãng dần
    g.save(); g.translate(p.x, p.y); g.rotate(atan2(q.y - p.y, q.x - p.x)); if (f.flip) g.scale(1, -1); g.globalAlpha = old * f.a * min(1, head * 2.2) * min(1, tail * 1.6); g.drawImage(el, at, 0, take, sh, -0.35, -w / 2, L + (f.straight ? 0.35 : 1.1), w); g.restore();
  }
  g.globalAlpha = old;
}

export function castLight(q: MotifCast, S: MotifStage) {
  const { hand, to, big, lite, unit: U, squash: SQ, form: F } = q, name = (q.name ?? "").replace(/ Cổ$/, ""), s = F?.s ?? 1.4, gx = to.x - q.from.x, gy = (to.y - q.from.y) / SQ, D = max(1, hypot(gx, gy)), d = D < 4 ? { x: 1, y: 0 } : { x: gx / D, y: gy / D }, side = d.x < -0.01 ? -1 : 1, body = { x: to.x, y: to.y - 24 }, GOLD = "255, 214, 120", steps = lite ? 18 : 36;
  const sun = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, t: number) => { S.glow(g, x, y, r * 2.6, "255, 186, 70", 0.75 * a); g.save(); g.translate(x, y); g.rotate(t / 900); pic(g, "caunang", r * 3, a); g.rotate(-t / 420); g.globalAlpha *= 0.6; pic(g, "caunang", r * 2.4, a); g.restore(); S.glow(g, x, y, r * 1.1, "255, 252, 232", a); };
  /** Giọt nắng văng ra, giọt nào cũng như mảnh mặt trời */
  const drops = (p: P, wait: number, many: number, sp: number, up = 1) => S.at(wait, () => { for (let i = 0; i < (lite ? many / 2 : many); i++) S.bit({ x: p.x + (Math.random() - 0.5) * U, y: p.y - Math.random() * 10, vx: (Math.random() - 0.5) * sp + d.x * sp * 0.3, vy: -sp * up * (0.3 + Math.random() * 0.8), g: 760, life: 0.6 + Math.random() * 0.6, r: 2 + Math.random() * 4.4, rgb: i % 3 ? "255, 226, 140" : "255, 252, 230" }); });
  const land = (p: P, wait: number, size: number, life: number) => {
    S.add(wait, life, (g, k) => { g.save(); g.translate(p.x, p.y + 3); pic(g, "vongsang", size * 1.05 * (0.45 + 0.75 * out3(k * 1.5)), (1 - k) ** 0.7); g.restore(); }, -1);
    S.add(wait, life * 0.8, (g, k) => { const pulse = 1 + 0.07 * sin(k * 46); g.save(); g.translate(p.x, p.y + 8); for (const m of [1, -1]) { g.save(); g.scale(m * (m > 0 ? 1 : 0.82), 1); pic(g, "toesang", size * (0.35 + 0.75 * out3(k * 4)) * (m > 0 ? pulse : 2 - pulse), (m > 0 ? 1 : 0.6) * (1 - clamp((k - 0.55) / 0.45))); g.restore(); } g.restore(); S.glow(g, p.x, p.y - 10, size * 0.7, "255, 250, 226", 0.9 * (1 - k)); }, p.y + 3);
  };
  if (F?.f === "cau") { // Tụ Quang: gom nắng thành cầu trong tay rồi ném
    const r = U * (0.32 + 0.14 * s) * (big ? 1.3 : 1), t0 = 190, fly = q.near ? 110 : 240; S.dusk(0.5, 900); S.add(0, t0 + fly, (g, k) => { const t = k * (t0 + fly), u = clamp((t - t0) / fly) ** 1.3, x = hand.x + (body.x - hand.x) * u, y = hand.y - 14 * (1 - u) + (body.y - hand.y) * u - sin(PI * u) * 26; for (let i = lite ? 0 : 3; i > 0; i--) { const w = max(0, u - i * 0.06); S.glow(g, hand.x + (body.x - hand.x) * w, hand.y + (body.y - hand.y) * w - sin(PI * w) * 26, r * (1.5 - i * 0.25), GOLD, 0.35); } sun(g, x, y, r * out3(t / t0), 1, t + 300); });
    const h = t0 + fly; S.hit(body, h, true); S.flash("255, 250, 226", big ? 0.6 : 0.38, h, 260); S.quake(to, h, U * (1.4 + s * 0.4)); land(to, h, U * (1.5 + s * 0.55), 900); drops(to, h, 30, 460); return;
  }
  if (name === "Nhật Hạ Trường Hà" || name === "Bôn Quang Lưu") {
    const W = U * (big ? 2.9 : 1.9), t0 = big ? 430 : 260, fall = big ? 210 : 170, hold = big ? 1250 : 820, top = { x: to.x - side * U * (big ? 3.6 : 2.6), y: max(34, to.y - U * (big ? 6.6 : 5.2)) }, bend = { x: to.x - side * U * 0.5, y: top.y + (to.y - top.y) * 0.45 }, h = t0 + fall, run = U * (big ? 4.6 : 2.8), all = fall + hold;
    const sky = (u: number): P => { const a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u; return { x: top.x * a + bend.x * b + to.x * c, y: top.y * a + bend.y * b + (to.y - 6) * c }; }, ground = (a: number): P => ({ x: to.x + d.x * a, y: to.y + d.y * a * SQ + 2 }), drop = hypot(to.x - top.x, to.y - top.y) * 1.08;
    S.dusk(big ? 0.74 : 0.58, h + hold); if (big) S.add(0, h + hold * 0.75, (g, k) => { const t = k * (h + hold * 0.75), o = out3(t / 260), a = 1 - clamp((k - 0.8) / 0.2); g.save(); g.translate(top.x, top.y - 8); pic(g, "nuttroi", U * 3.2 * (0.25 + 0.75 * o), a, 1.5 * (0.6 + 0.4 * o)); g.restore(); }); // trời rách ra, nắng rọi xuống
    S.add(0, t0 + 180, (g, k) => { const t = k * (t0 + 180), u = clamp(t / t0), burst = clamp((t - t0) / 180), r = U * (big ? 1.05 : 0.72) * (out3(u) + burst * 1.5); g.save(); g.lineCap = "round"; for (let i = 0; i < (lite ? 12 : 30) && !burst; i++) { const w = (u * 1.7 + rnd(i)) % 1, b = rnd(i + 5) * TAU, z = r * 0.6 + U * 3.6 * (1 - w) ** 1.5; g.strokeStyle = `rgba(255, 226, 150, ${sin(PI * w) * 0.9})`; g.lineWidth = 1 + 2 * w; g.beginPath(); g.moveTo(top.x + cos(b) * z, top.y + sin(b) * z * 0.8); g.lineTo(top.x + cos(b) * (z + U * 0.55 * (1 - w)), top.y + sin(b) * (z + U * 0.55 * (1 - w)) * 0.8); g.stroke(); } sun(g, top.x, top.y, r, 1 - burst, t); g.restore(); }); // nắng bốn phía bị gom về cầu
    S.at(t0, () => { for (let i = 0; i < (lite ? 14 : 34); i++) { const b = Math.random() * TAU, z = 160 + Math.random() * 420; S.bit({ x: top.x, y: top.y, vx: cos(b) * z, vy: sin(b) * z * 0.7 + 80, g: 420, life: 0.9, r: 3 + Math.random() * 3, rgb: "255, 236, 170" }); } });
    S.add(t0, all, (g, k) => { // thác nắng từ trời: ba lớp trôi khác tốc độ, đầu lao xuống, cuối cùng đuôi rút theo
      const t = k * all, head = clamp(t / fall) ** 1.5, tail = smooth((t - fall - hold * 0.55) / (hold * 0.45)), a = 1 - clamp((k - 0.9) / 0.1), breathe = 1 + 0.05 * sin(t / 60), wide = (z: number) => (u: number) => W * z * breathe * (0.42 + 0.58 * u ** 0.7); for (const [z, al, sp, sd, fl] of lite ? [[1, 1, 1.5, 0, false] as const] : [[1.3, 0.5, 1.05, 0.4, true] as const, [1, 0.95, 1.5, 0, false] as const, [0.62, 0.9, 2.1, 0.7, true] as const]) river(g, { path: sky, len: drop, wide: wide(z), tex: "thacsang", speed: sp, from: tail, to: head, t, a: al * a, seed: sd, flip: fl }, steps);
      if (head < 1) { const p = sky(head); S.glow(g, p.x, p.y, W * 0.7, "255, 252, 230", 1); }
    }, to.y + 1);
    S.add(h, hold * 0.95, (g, k) => { const t = k * hold * 0.95, head = out3(k * 1.7), tail = smooth((k - 0.45) / 0.55), a = 1 - clamp((k - 0.75) / 0.25); river(g, { path: (u) => ground(u * run), len: run, wide: (u) => W * SQ * (0.85 + 0.5 * u) * (0.9 + 0.06 * sin(t / 70 + u * 9)), tex: "thacsang", speed: 0.75, from: tail, to: head, t, a: 0.95 * a, straight: true }, lite ? 12 : 22); }, -1); // nước nắng tràn trên đất theo hướng đánh
    S.add(h, hold * 0.9, (g, k) => { const e = out3(k * 1.7), p = ground(run * e), rise = min(1, k * 7), a = 1 - clamp((k - 0.55) / 0.45), z = U * (big ? 2.7 : 1.8) * (0.6 + 0.4 * rise) * (1 - 0.35 * k), rows = Math.abs(d.y) > 0.6 ? [-1, 0, 1] : [0]; for (const o of rows) { g.save(); g.translate(p.x + (d.y ? o * z * 0.75 : 0), p.y + 10); g.scale(side, 1); g.rotate(0.03 * sin(k * 30 + o)); pic(g, "luquang", z * (o ? 0.8 : 1), a * rise); g.restore(); } }, ground(run * 0.6).y + 6); // ngọn lũ sáng
    S.hit(body, h, true); land(to, h, U * (big ? 4 : 2.7), hold); S.flash("255, 253, 240", big ? 0.92 : 0.6, h, big ? 520 : 340); S.quake(to, h, U * (big ? 4 : 2.6)); for (let i = 0; i < (big ? 6 : 4); i++) { drops(to, h + i * 130, 22, big ? 560 : 430); if (i) S.hit(body, h + i * 150, false); } for (let i = 1; i < 4; i++) drops(ground((run * i) / 3.4), h + 90 + i * 80, 9, 300);
    S.add(h, 760, (g, k) => { g.save(); g.translate(to.x, to.y - 40 - U * 1.4 * out3(k * 1.5) + U * 1.9 * k * k); pic(g, "giotsang", U * (big ? 4.4 : 3) * (0.35 + 0.9 * out3(k * 1.8)), 1 - k ** 2, side); g.restore(); }); return;
  }
  const star = name === "Tinh Hà", W = U * (0.75 + 0.55 * s) * (big ? 1.3 : 1), L = max(D, U * 1.4) + U * (star ? 3.6 : 5.5), life = star ? 1500 : 1000, reach = 0.2, a0 = hand, ang = atan2(body.y - hand.y, body.x - hand.x), n = { x: -sin(ang), y: cos(ang) }; // Cực Quang, Quang Mang, Tinh Hà: dòng sáng xuyên qua đích rồi đi tiếp
  const path = (sway: number) => (u: number): P => { const w = sway * sin(u * 6.6 - 0.4) * min(1, u * 3); return { x: a0.x + cos(ang) * L * u + n.x * w, y: a0.y + sin(ang) * L * u + n.y * w }; }, tex: Pic = star ? "songsao" : "haoquang", h = 30 + (life * reach * max(D, U)) / L;
  S.dusk(star ? 0.72 : 0.5, life); if (!star) S.add(0, 420, (g, k) => sun(g, hand.x, hand.y, U * (0.2 + 0.13 * s) * sin(PI * min(1, k * 1.15)), 1, k * 420));
  S.add(20, life, (g, k) => { const t = k * life, head = smooth(k / reach), tail = smooth((k - 0.58) / 0.42), a = 1 - clamp((k - 0.88) / 0.12), wide = (z: number) => (u: number) => W * z * (0.35 + 0.65 * min(1, u * 5)) * (1 + 0.06 * sin(u * 14 - t / 60)); S.glow(g, hand.x, hand.y, W * 0.8, star ? "150, 170, 255" : "255, 244, 206", 0.7 * (1 - tail)); for (const [z, al, sp, sd, fl, sw] of lite ? [[1, 1, 1.1, 0, false, 1] as const] : [[1.55, 0.45, 0.7, 0.5, true, 1.3] as const, [1, 1, 1.1, 0, false, 1] as const, [0.55, 0.85, 1.7, 0.3, true, 0.8] as const]) river(g, { path: path(star ? U * 0.3 * sw : 0), len: L, wide: wide(z), tex, speed: sp, from: tail, to: head, t, a: al * a, seed: sd, flip: fl }, steps); });
  S.hit(body, h, true); S.hit(body, h + 260, false); S.flash(star ? "196, 206, 255" : "255, 251, 234", star ? 0.25 : 0.55, h, 280); if (big || s > 1.2) S.quake(to, h, U * 1.7);
  if (!star) land(to, h, U * (1.1 + 0.5 * s), 800); S.at(h, () => { for (let i = 0; i < (lite ? 18 : 46); i++) { const u = Math.random(), p = path(0)(u), z = (Math.random() - 0.5) * W; S.bit({ x: p.x + n.x * z, y: p.y + n.y * z, vx: cos(ang) * 150 * Math.random(), vy: sin(ang) * 150 * Math.random() - 30, life: 0.5 + Math.random() * 0.8, r: 1.6 + Math.random() * 3, rgb: star ? (i % 3 ? "255, 255, 255" : "170, 190, 255") : i % 2 ? "255, 250, 226" : "255, 220, 140" }); } });
}
