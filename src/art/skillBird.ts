/**
 * Hạc và chim của chiêu thức: gốc cánh đập trước, đầu cánh trễ theo nên cánh uốn như thật; thân nhấp nhô ngược nhịp cánh; cổ hạc vươn dài, cuộn được; chân duỗi ra sau khi bay, buông xuống khi đứng lơ lửng.
 * Theo truyện: Hạc Giao Cảnh, cổ hạc quấn cổ địch như dây xích rồi mổ (ch. 864); Lam Điểu Băng Quan, chim băng nhỏ bám theo đích, chạm vào là hóa quan tài băng (ch. 136, 141);
 * Lôi Điểu, chim sét khổng lồ ghì chặt con mồi (ch. 480); Cực Quang Điểu, chim cỡ chim sẻ lao cực nhanh, chạm đích tan thành cực quang trùm lấy địch (ch. 1409, 1533). Cỡ, nhịp, đường bay TỰ CHẾ. Hình rời ở rigSheet.ts.
 */
import { Pen, part, type PartId } from "./rigSheet";
import type { SkillForm } from "../data/skillForms";
import type { MotifCast, MotifStage } from "./skillMotif";
import { track, type Dot, type Track } from "./skillSerpent";

type Kind = "hac" | "bang" | "loi" | "quang";
interface P { x: number; y: number }
const { sin, cos, PI, min, max, atan2, hypot, abs } = Math, TAU = PI * 2;
const clamp = (v: number) => min(1, max(0, v)), soft = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (n: number) => { const v = sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// ── Con số TỰ ĐẶT ──
/** size: thân dài mấy ô · wing: cánh to bằng mấy phần tỉ lệ của thân · flap: số nhịp vỗ mỗi giây */
const BIRD: Record<Kind, { body: PartId; size: number; wing: number; flap: number }> = {
  hac: { body: "hac-minh", size: 2.25, wing: 1, flap: 1.5 }, bang: { body: "chim-minh", size: 1.05, wing: 0.62, flap: 4.2 }, loi: { body: "chim-minh", size: 2.45, wing: 0.92, flap: 1.6 }, quang: { body: "chim-minh", size: 1.25, wing: 0.6, flap: 5 },
};
/** Mili giây từng chặng. hac: bay tới, vươn cổ quấn, mỗi nhát mổ, thu cổ, bay đi · bang, quang: bay tới, cảnh sau khi chạm · loi: bổ xuống, ghì, tan */
const TIME = { gather: 1000, hac: { fly: 850, shoot: 480, peck: 260, pecks: 3, back: 340, leave: 900 }, bang: { fly: 750, stay: 1500 }, quang: { fly: 520, stay: 1200 }, loi: { fly: 850, hold: 1050, fade: 450 } };
const JOINTS = 18, LAG = 0.95;                       // cánh chia mấy khúc; đầu cánh trễ hơn gốc bao nhiêu (rad)
const NECK = { base: [98, 4] as const, fixed: 80, thin: 1.4 }; // cổ gắn vào vai ở đâu, khúc gốc cổ không bị kéo dài (điểm ảnh trong tranh)

/** Tư thế ở một lúc. pitch: hướng thân · side: −1 là quay mặt sang trái · mean, amp: cánh đập quanh góc nào, rộng bao nhiêu · fold: 1 là cụp hẳn ra sau · legs: 1 là buông thõng · rear: 1 là cổ rụt cong chữ S */
interface Air extends P { pitch: number; side: 1 | -1; k: number; phase: number; mean: number; amp: number; fold: number; legs: number; rear: number; a: number }

/** Khung xương một cánh, tính từ vai: mỗi khúc nối tiếp khúc trước, góc trễ dần ra đầu cánh. Cánh gần chĩa về phía người xem nên lúc nằm ngang vẫn thấy hơi rủ xuống */
function bones(s: Air, near: boolean, long: number) {
  const X = [0], Y = [0], seg = long / JOINTS;
  for (let i = 1; i <= JOINTS; i++) {
    const r = i / JOINTS, beat = s.phase - r * LAG, warp = beat + 0.32 * sin(beat), up = max(0, -sin(warp)), th = s.mean + s.amp * cos(warp) * (0.72 + 0.4 * r), len = seg * (1 - 0.22 * up * r) * (1 - 0.25 * s.fold * r); // đập xuống nhanh hơn nhấc lên; nhấc lên thì đầu cánh khép bớt
    const vx = near ? -0.12 - 0.36 * sin(th) : 0.02 + 0.24 * sin(th), vy = near ? -sin(th) + 0.42 * cos(th) : -sin(th) - 0.26 * cos(th);
    X.push(X[i - 1] + mix(vx, -0.96, s.fold * (0.35 + 0.65 * r)) * len); Y.push(Y[i - 1] + mix(vy, near ? 0.16 : -0.06, s.fold * (0.35 + 0.65 * r)) * len);
  }
  return { X, Y };
}
/** Hướng lông rủ của cánh: lúc dang thì xuôi ra sau, lúc cụp thì rủ xuống */
const chord = (s: Air, near: boolean): [number, number] => { const x = mix(-1, -0.45, s.fold), y = mix(near ? 0.16 : 0.08, near ? 0.8 : 0.66, s.fold), l = hypot(x, y); return [x / l, y / l]; };
const world = (s: Air, x: number, y: number): P => ({ x: s.x + (cos(s.pitch) * x - sin(s.pitch) * y * s.side) * s.k, y: s.y + (sin(s.pitch) * x + cos(s.pitch) * y * s.side) * s.k });

function drawWing(B: Pen, s: Air, near: boolean, ratio: number, c: string, c2: string) {
  const w = part("hac-canh", c, c2, !near); if (!w) return; const { X, Y } = bones(s, near, (w.w - w.px) * ratio), [cx, cy] = chord(s, near), seg = (w.w - w.px) / JOINTS, ox = near ? 0 : 12, oy = near ? 0 : -6;
  for (let i = JOINTS - 1; i >= 0; i--) { const a = (X[i + 1] - X[i]) / seg, b = (Y[i + 1] - Y[i]) / seg, x0 = i ? w.px + i * seg : 0, back = i ? 0 : w.px; B.frame(a, b, cx * ratio, cy * ratio, X[i] + ox, Y[i] + oy); B.g.drawImage(w.el, x0, 0, seg + back + 1.2, w.h, -back, -w.py, seg + back + 1.2, w.h); }
}
/** Cổ lúc bình thường: duỗi thẳng tới trước khi bay, cong chữ S khi đứng lơ lửng */
function neckAtRest(s: Air, n: number) {
  const [x0, y0] = NECK.base, q = (a: number, b: number) => mix(a, b, s.rear), P1 = [q(165, 168), q(-12, -22)], P2 = [q(235, 142), q(-20, -96)], P3 = [q(302, 188), q(-22, -146)], X: number[] = [], Y: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, f = (a: number, b: number, c: number, d: number) => a * v ** 3 + 3 * b * v * v * u + 3 * c * v * u * u + d * u ** 3, p = world(s, f(x0, P1[0], P2[0], P3[0]), f(y0, P1[1], P2[1], P3[1])); X.push(p.x); Y.push(p.y); }
  return { X, Y };
}
/** Vẽ một con chim. `neck`: cổ hạc đã tính sẵn (toạ độ sân) */
function drawBird(pen: Pen, kind: Kind, s: Air, c: string, c2: string, neck?: () => void) {
  const K = BIRD[kind], body = part(K.body, c, c2); if (!body || s.a <= 0.01) return; const bob = cos(s.phase) * 5 * s.amp, B = pen.child(s.x, s.y + bob * s.k, s.pitch, s.k, s.k * s.side), crane = kind === "hac", leg = crane ? part("hac-chan", c, c2) : null, legFar = crane ? part("hac-chan", c, c2, true) : null;
  pen.alpha(s.a); drawWing(B, s, false, K.wing, c, c2);
  if (legFar) { B.at(-66, 50, 0.1 - 1.15 * s.legs + 0.08 * sin(s.phase), 0.78); B.put(legFar); }
  B.at(0, 0, crane ? 0.28 : 0.46, 1); B.put(body); if (kind === "loi") fierce(B.g, s.phase); // tranh vẽ thân hơi ngóc, xoay lại cho nằm theo hướng bay
  if (leg) { B.at(-80, 54, 0.04 - 1.0 * s.legs - 0.08 * sin(s.phase), 0.78); B.put(leg); }
  neck?.(); pen.alpha(s.a); drawWing(B, s, true, K.wing, c, c2); pen.done();
}

/** Chim sét: mỏ khoằm, mày xếch, mắt rực, mào là mấy tia điện. Toạ độ theo tranh `chim-minh`, gốc ở vai */
function fierce(g: CanvasRenderingContext2D, phase: number) {
  g.lineJoin = g.lineCap = "round"; g.fillStyle = "#2b2550"; g.strokeStyle = "#e9e4ff"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(74, -61); g.quadraticCurveTo(98, -64, 104, -40); g.quadraticCurveTo(97, -47, 80, -45); g.closePath(); g.fill(); g.stroke();
  for (let i = 0; i < 4; i++) { const l = 46 - i * 7, a = -2.72 - i * 0.16 + 0.07 * sin(phase * 3 + i), x = 60 - i * 6, y = -71 + i * 3.5, ex = x + cos(a) * l, ey = y + sin(a) * l; for (const [w, c] of [[4, "rgba(132, 108, 255, .7)"], [0, i % 2 ? "#d9d0ff" : "#ffffff"]] as const) { g.beginPath(); g.moveTo(x + 4, y - 3); g.quadraticCurveTo(x - l * 0.3, y - l * 0.52, ex, ey); g.quadraticCurveTo(x - l * 0.28, y - l * 0.16, x - 3, y + 4); g.closePath(); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } else { g.fillStyle = c; g.fill(); } } } // mào điện vuốt ngược ra sau
  g.fillStyle = "rgba(190, 176, 255, .75)"; g.beginPath(); g.arc(66, -58, 8, 0, TAU); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(67, -56, 6, 3.6, 0.3, 0, TAU); g.fill(); g.strokeStyle = "#2b2550"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(54, -68); g.lineTo(77, -61); g.stroke();
}

/** Đường bay và các mốc của một lần ra đòn. Mốc tính theo ô: `a` dọc hướng đánh, `b` ngang, `h` độ cao */
export function planBird(q: MotifCast, kind: Kind) {
  const U = q.unit, SQ = q.squash, dx = q.to.x - q.from.x, dy = (q.to.y - q.from.y) / SQ, far = hypot(dx, dy), ux = far < 1 ? 1 : dx / far, uy = far < 1 ? 0 : dy / far, D = max(0.9, far / U), sd: 1 | -1 = kind === "hac" && abs(ux) < 0.35 ? (q.to.x > U * 2.6 ? 1 : -1) : ux < -0.15 ? -1 : 1; // hạc đậu bên cạnh địch, không đậu trước mặt che mất nó
  const dot = (a: number, b: number, h: number, z = 1, w: 0 | 2 = 0): Dot => ({ x: q.from.x + (ux * a - uy * b * sd) * U, y: q.from.y + (uy * a + ux * b * sd) * U * SQ - h * U, z, w });
  /** Mốc tính từ chân địch (k = 1) hay chân người (k = 0): `a` là ngang màn hình theo hướng hạc quay mặt */
  const near = (a: number, b: number, h: number, k = 1): Dot => ({ x: mix(q.from.x, q.to.x, k) + sd * a * U, y: mix(q.from.y, q.to.y, k) + b * U * SQ - h * U, z: 1, w: 0 });
  const home = mix(-1.5, -0.55, clamp(abs(ux) * 1.4)); // chỗ hạc hiện ra: sau vai người; địch đứng thẳng phía trên thì dạt sang bên để bay thẳng tới
  const way = track(kind === "hac" ? [near(home, -0.2, 2, 0), near(mix(home, -1.55, 0.3), -0.4, 3, 0.35), near(mix(home, -1.55, 0.7), -0.4, 2.75, 0.75), near(-1.55, -0.2, 1.95)]
    : kind === "loi" ? [dot(-0.3, -0.2, 2.7), dot(0.35 * D, -0.3, 4.3), dot(0.8 * D, 0, 3.5), dot(D, 0, 1.25)]
    : kind === "bang" ? [dot(0.45, 0.12, 1.3), dot(0.4 * D + 0.2, -0.75, 2.1), dot(0.8 * D, 0.35, 1.7), dot(D, 0, 0.5)] : [dot(0.45, 0.1, 1.2), dot(0.55 * D, 0.05, 1), dot(D, 0, 0.5)], kind === "quang" ? 4 : U * 0.3);
  return { way, dot, near, sd, home };
}
type Plan = ReturnType<typeof planBird>;
/** Đang ở quãng `p` trên đường bay: chỗ đứng và hướng thân (chúc hay ngóc đều có hạn, chim không bay dựng ngược) */
function heading(pl: Plan, way: Track, p: number, limit = 0.75) { const d = way.at(p), e = way.at(p + 10), f = way.at(max(0, p - 10)), vx = e.x - f.x, vy = e.y - f.y, side: 1 | -1 = abs(vx) < 3 ? pl.sd : vx < 0 ? -1 : 1, up = max(-limit, min(limit, atan2(-vy, abs(vx) + 0.01))); return { x: d.x, y: d.y, side, up }; }
const angle = (side: 1 | -1, up: number) => (side > 0 ? -up : PI + up);

const kindOf = (q: Pick<MotifCast, "form">): Kind => { const v = q.form?.v ?? ""; return v.includes("quan") ? "bang" : v.includes("set") ? "loi" : v.includes("sang") ? "quang" : "hac"; };
/** Bao lâu cho từng đoạn, như serpentTime */
export const birdTime = (q: Pick<MotifCast, "form">) => { const k = kindOf(q), H = TIME.hac, land = k === "hac" ? H.fly + H.shoot - 40 : TIME[k].fly; return { gather: TIME.gather, land, hold: k === "hac" ? H.fly + H.shoot + H.peck * H.pecks + H.back + H.leave * 0.35 : k === "loi" ? land + TIME.loi.hold : land + TIME[k].stay * 0.75 }; };
const scaleOf = (q: MotifCast, kind: Kind) => (BIRD[kind].size * q.unit) / (kind === "hac" ? 391 : 267);

/** Tư thế theo thời gian, `t` âm là đang tụ lực (từ -ms tới 0) */
function pose(q: MotifCast, kind: Kind, pl: Plan, t: number, ms: number): Air {
  const K = BIRD[kind], k = scaleOf(q, kind), phase = (t / 1000) * TAU * K.flap, base = { k, phase, mean: 0.42, amp: 0.95, fold: 0, legs: 0, rear: 0, a: 1 };
  if (t < 0) { // hiện hình: cánh từ cụp mở bung ra, vỗ nhẹ tại chỗ
    const u = clamp(1 + t / max(1, ms)), d = pl.way.at(0), show = soft(u * 2.2); return { ...base, x: d.x, y: d.y - 4 * sin(t / 160), side: pl.sd, pitch: angle(pl.sd, 0.12), k: k * mix(0.55, 1, show), fold: 0.85 * (1 - soft(u * 1.7)), mean: mix(0.9, 0.55, u), amp: 0.7, legs: 0.8 * (1 - 0.4 * u), rear: 1 - 0.3 * u, a: show };
  }
  if (kind === "hac") {
    const T = TIME.hac, u = clamp(t / T.fly), h = heading(pl, pl.way, pl.way.len * (u * u * (3 - 2 * u))), brake = soft((t - T.fly * 0.62) / (T.fly * 0.38)), gone = T.fly + T.shoot + T.peck * T.pecks + T.back, v = clamp((t - gone) / T.leave), end = pl.near(0.9, -0.3, 7.4);
    if (t < gone) return { ...base, x: h.x, y: h.y + (t > T.fly ? 3 * sin((t - T.fly) / 90) : 0), side: pl.sd, pitch: angle(pl.sd, mix(h.up, 0.32, brake)), mean: mix(0.42, 0.78, brake), amp: mix(1.05, 0.6, brake), fold: 0.3 * sin(PI * u), legs: 0.85 * brake, rear: 0.35 * brake };
    const e = v * v; return { ...base, x: mix(h.x, end.x, e), y: mix(h.y, end.y, e), side: pl.sd, pitch: angle(pl.sd, mix(0.32, 0.8, soft(v * 2))), mean: 0.5, amp: 1.05, legs: 0.85 * (1 - soft(v * 2)), rear: 0.35 * (1 - soft(v * 3)), a: 1 - soft((v - 0.45) / 0.55) };
  }
  if (kind === "loi") {
    const T = TIME.loi, u = clamp(t / T.fly), h = heading(pl, pl.way, pl.way.len * u ** 1.25, 1.15), hold = soft((t - T.fly + 80) / 180), v = t - T.fly - T.hold;
    return { ...base, x: h.x, y: h.y + (hold > 0.9 ? 2 * sin(t / 26) : 0), side: pl.sd, pitch: angle(pl.sd, mix(h.up, 0.2, hold)), fold: 0.8 * soft((u - 0.4) / 0.3) * (1 - hold), mean: mix(0.45, 0.72, hold), amp: mix(1, 0.62, hold), a: 1 - clamp(v / T.fade) };
  }
  const T = TIME[kind], u = clamp(t / T.fly), h = heading(pl, pl.way, pl.way.len * (kind === "quang" ? u ** 1.6 : u ** 1.2)); return { ...base, ...h, k: k * mix(0.95, kind === "bang" ? 1.25 : 1.05, u), pitch: angle(h.side, h.up), fold: kind === "quang" ? 0.6 : 0.15 * u, a: t > T.fly ? 0 : 1 };
}

/** Một con đứng yên, cánh dang, để làm ảnh nhỏ trong phòng tập. `size`: thân dài mấy điểm ảnh */
export function stillBird(g: CanvasRenderingContext2D, form: SkillForm | undefined, x: number, y: number, size: number) {
  const kind = kindOf({ form }), crane = kind === "hac", c = form?.c ?? "#ffffff", c2 = crane ? c : form?.c2 ?? c, pen = new Pen(g), s: Air = { x, y, pitch: -0.35, side: 1, k: size / (crane ? 391 : 267), phase: 2.7, mean: 0.6, amp: 0.8, fold: 0, legs: crane ? 0.5 : 0, rear: 0.7, a: 1 };
  drawBird(pen, kind, s, c, c2, crane ? () => drawNeck(pen, s, neckAtRest(s, 12), 0) : undefined);
}

let held: { stop: boolean } | null = null;
const tint = (q: MotifCast) => [q.color, q.form?.c2 && kindOf(q) !== "hac" ? q.form.c2 : q.color] as const;
/** Lông rơi lả tả */
const moult = (S: MotifStage, at: () => P, wait: number, many: number, rgb: string, sp: number) => S.at(wait, () => { const p = at(); for (let i = 0; i < many; i++) { const a = Math.random() * TAU, z = sp * (0.3 + Math.random() * 0.7); S.bit({ x: p.x, y: p.y, vx: cos(a) * z, vy: sin(a) * z * 0.7 - 30, g: 70, life: 0.9 + Math.random() * 0.6, r: 4 + Math.random() * 3, rgb, shape: "la" }); } });

/** Lúc tụ lực: chim hiện ra, cánh mở bung, vỗ nhẹ chờ. Hạc và chim sét đậu trên không sau vai người, chim nhỏ thì ngay trước tay */
export function gatherBird(q: MotifCast, S: MotifStage, ms: number) {
  if (held) held.stop = true; const me = (held = { stop: false }), kind = kindOf(q), pl = planBird(q, kind), [c, c2] = tint(q), hold = 260, life = ms + hold;
  S.add(0, life, (g, k) => {
    if (me.stop) return; const t = k * life - ms, s = pose(q, kind, pl, min(-0.01, t), ms), pen = new Pen(g); s.a *= clamp((hold - max(0, t)) / 90); S.glow(g, s.x, s.y, q.unit * (kind === "hac" || kind === "loi" ? 2 : 0.9), q.rgb, 0.45 * s.a);
    drawBird(pen, kind, s, c, c2, kind === "hac" ? () => drawNeck(pen, s, neckAtRest(s, 12), 0) : undefined);
  });
  if (kind === "hac") moult(S, () => pl.near(pl.home, -0.2, 2.2, 0), ms * 0.35, q.lite ? 4 : 9, "255, 255, 255", 120);
}

/** Cổ và đầu hạc theo đường (X, Y). `hid`: khúc nào khuất sau địch, `pass` 2 thì chỉ vẽ khúc đó */
function drawNeck(pen: Pen, s: Air, n: { X: number[]; Y: number[]; hid?: boolean[]; roll?: number[] }, pass: 0 | 2, c = "#ffffff") {
  const strip = part("hac-co", c), head = part("hac-dau", c), N = n.X.length - 1; if (!strip || !head) return; const run = [0]; for (let i = 1; i <= N; i++) run.push(run[i - 1] + hypot(n.X[i] - n.X[i - 1], n.Y[i] - n.Y[i - 1]));
  const L = run[N], fixed = min(L * 0.5, NECK.fixed * s.k), V = run.map((r) => (r < fixed ? (r / fixed) * NECK.fixed : NECK.fixed + ((r - fixed) / max(1, L - fixed)) * (strip.px - NECK.fixed))), k = s.k * NECK.thin, seen = (i: number) => ((n.hid?.[i] ? 2 : 0) === pass ? s.a : 0), flip = (i: number) => n.roll?.[i] ?? (s.side < 0 ? 1 : 0);
  pen.strip(strip, n.X, n.Y, V, k, 24 * k, (i) => (flip(i) < 0.98 ? seen(i) : 0)); pen.strip(strip, n.X, n.Y, V, -k, 24 * k, (i) => (flip(i) > 0.02 ? seen(i) * flip(i) : 0));
  if (seen(N)) { const b = max(0, N - 2), r = flip(N); pen.alpha(s.a); pen.at(n.X[N], n.Y[N], atan2(n.Y[N] - n.Y[b], n.X[N] - n.X[b]), k * 1.02, k * 1.02 * (r < 0.5 ? 1 : -1) * (0.6 + 0.4 * abs(1 - 2 * r))); pen.put(head); }
  pen.done();
}

export function castBird(q: MotifCast, S: MotifStage) {
  const cold = !held; if (held) held.stop = true; held = null; // cold: chưa kịp hiện hình lúc tụ lực thì hiện dần trong lúc bay đi
  const kind = kindOf(q), pl = planBird(q, kind), [c, c2] = tint(q), U = q.unit, body = { x: q.to.x, y: q.to.y - 24 }, white = "255, 255, 255";
  const spray = (wait: number, many: number, o: Partial<Parameters<MotifStage["bit"]>[0]>, sp: number, up: number) => S.at(wait, () => { for (let i = 0; i < (q.lite ? many / 2 : many); i++) { const a = Math.random() * TAU, z = sp * (0.35 + Math.random() * 0.65); S.bit({ vx: cos(a) * z, vy: sin(a) * z * 0.7 - sp * up, ...o, x: body.x, y: body.y }); } });
  /** Vệt gió ở hai đầu cánh */
  const streaks = (g: CanvasRenderingContext2D, t: number, much: number) => {
    if (q.lite) return; const w = part("hac-canh", c, c2); if (!w) return; g.save(); g.lineCap = "round"; g.globalCompositeOperation = "lighter";
    for (const near of [false, true]) { let old: P | null = null; for (let i = 0; i < 7; i++) { const s = pose(q, kind, pl, max(0, t - i * 11), 1), b = bones(s, near, (w.w - w.px) * BIRD[kind].wing), p = world(s, b.X[JOINTS], b.Y[JOINTS]); if (old && hypot(p.x - old.x, p.y - old.y) < U) { g.strokeStyle = `rgba(${kind === "hac" ? white : q.rgb}, ${much * s.a * (1 - i / 7) * min(1, t / 260)})`; g.lineWidth = 2.6 * (1 - i / 7) + 0.3; g.beginPath(); g.moveTo(old.x, old.y); g.lineTo(p.x, p.y); g.stroke(); } old = p; } } g.restore();
  };

  if (kind === "hac") {
    const T = TIME.hac, coiled = T.fly + T.shoot, done = coiled + T.peck * T.pecks, life = done + T.back + T.leave, R = 0.62; // bán kính vòng cổ (ô): cổ vắt đúng một vòng rồi ngóc đầu lên mổ
    const from = pose(q, kind, pl, T.fly, 1), root = world(from, NECK.base[0], NECK.base[1]), lead = world(from, 190, -30), ring = Array.from({ length: 9 }, (_, j): Dot => { const u = j / 8, f = PI / 2 - pl.sd * TAU * (0.02 + 0.8 * u); return { x: q.to.x + cos(f) * R * U, y: q.to.y + sin(f) * R * U * q.squash - mix(0.5, 0.95, u) * U, z: sin(f) + 0.1, w: 2 }; });
    const line = track([{ ...root, z: 1, w: 0 }, { ...lead, z: 1, w: 0 }, pl.near(-0.5, 0.55, 1.15), ...ring, pl.near(-0.5, 0.15, 1.75), pl.near(-0.1, 0.1, 2.05), pl.near(0.12, 0.05, 1.4)], 15), rest = 205 * from.k;
    /** Cổ đã vươn ra bao nhiêu: phóng tới, giữ chặt trong lúc mổ, rồi thu về */
    const reach = (t: number) => { if (t < coiled) return mix(rest, line.len, soft((t - T.fly) / T.shoot)); if (t < done) { const u = ((t - coiled) / T.peck) % 1; return line.len - 0.75 * U * sin(PI * u ** 1.7); } return mix(line.len, rest, soft((t - done) / T.back)); };
    const neck = (s: Air, t: number) => {
      const N = q.lite ? 38 : 52, still = neckAtRest(s, N), on = soft((t - T.fly) / 170) * (1 - soft((t - done - T.back + 130) / 130)); if (on <= 0) return still; const p = reach(t), X: number[] = [], Y: number[] = [], hid: boolean[] = [], roll: number[] = [], now = world(s, NECK.base[0], NECK.base[1]), hug = t > coiled && t < done ? 0.1 + 0.05 * sin(t / 30) : 0;
      for (let i = 0; i <= N; i++) { const at = (p * i) / N, d = line.at(at), near = clamp(1 - at / (U * 0.8)); let x = d.x + (now.x - root.x) * near, y = d.y + (now.y - root.y) * near; if (d.w === 2) x = q.to.x + (x - q.to.x) * (1 - hug); X.push(mix(still.X[i], x, on)); Y.push(mix(still.Y[i], y, on)); hid.push(on > 0.5 && d.z < 0 && d.w === 2); roll.push(on > 0.5 ? d.roll : s.side < 0 ? 1 : 0); }
      return { X, Y, hid, roll };
    };
    if (q.big) S.dusk(0.42, life);
    S.add(T.fly, T.shoot + T.peck * T.pecks + T.back, (g, k) => { const t = T.fly + k * (T.shoot + T.peck * T.pecks + T.back), s = pose(q, kind, pl, t, 1); drawNeck(new Pen(g), s, neck(s, t), 2); }, q.to.y - 1); // khúc cổ vòng ra sau lưng địch
    S.add(0, life, (g, k) => { const t = k * life, s = pose(q, kind, pl, t, 1), pen = new Pen(g); if (cold) s.a *= clamp(t / 260); S.glow(g, s.x, s.y, U * 1.9, q.rgb, 0.4 * s.a); streaks(g, t, 0.3); drawBird(pen, kind, s, c, c2, () => drawNeck(pen, s, neck(s, t), 0)); });
    S.hit(body, coiled - 40, false); spray(coiled - 40, 8, { rgb: white, shape: "tia", life: 0.3, r: 2.4 }, 300, 0.1);
    for (let i = 1; i <= T.pecks; i++) { const t = coiled + i * T.peck - 12, last = i === T.pecks; S.hit(body, t, last); spray(t, last ? 18 : 9, { rgb: i % 2 ? "255, 232, 200" : white, shape: "tia", life: 0.32, r: last ? 3.4 : 2.4 }, last ? 480 : 340, 0.25); moult(S, () => body, t, last ? 7 : 2, white, 150); if (last) S.quake(q.to, t, U * 1.7); }
    moult(S, () => pose(q, kind, pl, done + T.back, 1), done + T.back + 60, q.lite ? 5 : 12, white, 170); return;
  }

  const T = TIME[kind], hitAt = T.fly, life = kind === "loi" ? T.fly + TIME.loi.hold + TIME.loi.fade : T.fly;
  if (kind === "loi") S.dusk(0.55, life);
  S.add(0, life + 20, (g, k) => {
    const t = k * (life + 20), s = pose(q, kind, pl, t, 1), pen = new Pen(g); if (cold) s.a *= clamp(t / 200); if (s.a <= 0) return;
    if (kind === "quang") for (let i = 14; i > 0; i--) { const d = pl.way.at(max(0, pl.way.len * clamp((t - i * 7) / T.fly) ** 1.6)); S.glow(g, d.x, d.y + 5 * sin(i + t / 30), U * 0.42 * (1 - i / 16), i % 2 ? "127, 240, 208" : "255, 154, 240", 0.55 * (1 - i / 15)); } // vệt cực quang kéo dài sau đuôi
    S.glow(g, s.x, s.y, U * (kind === "loi" ? 2.4 : 0.8), q.rgb, 0.5 * s.a); streaks(g, t, 0.4); drawBird(pen, kind, s, c, c2);
    if (kind === "loi" && Math.random() < 0.7) S.bit({ x: s.x + (Math.random() - 0.5) * U * 3, y: s.y - Math.random() * U * 1.6, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, life: 0.2, r: 2.4, rgb: white, shape: "tia" });
    if (kind === "bang") S.bit({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 60, vy: 20, g: 40, life: 0.6, r: 9, rgb: "214, 240, 255", shape: "khoi" });
  });
  S.hit(body, hitAt, kind !== "loi"); S.quake(q.to, hitAt, U * (kind === "loi" ? 2.6 : 1.4));
  if (kind === "bang") { iceCoffin(q, S, hitAt, TIME.bang.stay); spray(hitAt, 16, { rgb: "226, 246, 255", shape: "manh", g: 560, life: 0.6, r: 5 }, 260, 0.6); }
  else if (kind === "quang") { S.dusk(0.5, hitAt + TIME.quang.stay); aurora(q, S, hitAt, TIME.quang.stay); spray(hitAt, 18, { rgb: "160, 255, 226", shape: "tia", life: 0.4, r: 3 }, 420, 0.1); S.hit(body, hitAt + 560, false); }
  else { const side = q.cells.slice(0, 3); for (let i = 0; i < 3; i++) S.more("setgiang", hitAt + 260 + i * 260, 0.9, i % 2 ? side[i % max(1, side.length)] ?? q.to : q.to); S.hit(body, hitAt + TIME.loi.hold - 40, true); spray(hitAt, 16, { rgb: "206, 190, 158", shape: "khoi", life: 0.7, r: 18 }, 220, 0.2); }
}

/** Quan tài băng: khối băng sáu mặt đông cứng quanh địch, trong suốt một phần, cuối cùng vỡ tan */
function iceCoffin(q: MotifCast, S: MotifStage, wait: number, life: number) {
  const U = q.unit, W = U * 0.7, H = U * 1.85, { x, y } = q.to, crack = 0.86;
  S.add(wait, life, (g, k) => {
    const up = 1 - (1 - clamp(k / 0.13)) ** 3, a = 1 - clamp((k - crack) / (1 - crack)), h = H * up, shake = k > crack - 0.08 && k < crack ? sin(k * 900) * 1.6 : 0, top = y + 12 - h; g.save(); g.translate(x + shake, 0); g.globalAlpha *= a;
    const face = (pts: [number, number][], fill: string | CanvasGradient) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fillStyle = fill; g.fill(); };
    const q1 = g.createLinearGradient(-W, 0, W, 0); q1.addColorStop(0, "rgba(120, 190, 232, .62)"); q1.addColorStop(0.4, "rgba(226, 246, 255, .42)"); q1.addColorStop(1, "rgba(96, 160, 214, .66)");
    face([[-W * 0.62, y + 14], [-W, top + h * 0.34], [-W * 0.55, top], [W * 0.55, top], [W, top + h * 0.34], [W * 0.62, y + 14]], q1); // dáng quan tài: vai rộng, chân thuôn
    face([[-W * 0.55, top], [W * 0.55, top], [W * 0.36, top + h * 0.12], [-W * 0.36, top + h * 0.12]], "rgba(240, 252, 255, .6)"); face([[-W, top + h * 0.34], [-W * 0.55, top], [-W * 0.36, top + h * 0.12], [-W * 0.58, top + h * 0.4]], "rgba(255, 255, 255, .26)");
    g.strokeStyle = "rgba(244, 252, 255, .92)"; g.lineWidth = 1.8; g.lineJoin = "round"; g.beginPath(); for (const p of [[[-W * 0.62, y + 14], [-W, top + h * 0.34], [-W * 0.55, top], [W * 0.55, top], [W, top + h * 0.34], [W * 0.62, y + 14], [-W * 0.62, y + 14]], [[-W * 0.36, top + h * 0.12], [W * 0.36, top + h * 0.12], [W * 0.58, top + h * 0.4], [W * 0.36, y + 8]], [[-W * 0.36, top + h * 0.12], [-W * 0.58, top + h * 0.4], [-W * 0.36, y + 8]], [[-W * 0.55, top], [-W * 0.36, top + h * 0.12]], [[W * 0.55, top], [W * 0.36, top + h * 0.12]]] as [number, number][][]) p.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
    const s = (k * 2.2) % 1; g.globalCompositeOperation = "lighter"; g.strokeStyle = `rgba(255, 255, 255, ${0.5 * sin(PI * s)})`; g.lineWidth = 7; g.beginPath(); g.moveTo(-W * 0.8 + W * 1.6 * s, top + h * 0.1); g.lineTo(-W * 1.1 + W * 1.6 * s, y); g.stroke(); // vệt sáng lướt trên mặt băng
    if (k > crack - 0.1) { g.globalCompositeOperation = "source-over"; g.strokeStyle = "rgba(255, 255, 255, .95)"; g.lineWidth = 1.4; for (let i = 0; i < 5; i++) { g.beginPath(); let px = 0, py = top + h * 0.45; g.moveTo(px, py); for (let j = 0; j < 4; j++) { const r = i * 1.26 + (rnd(i * 5 + j) - 0.5) * 1.1; px += cos(r) * W * 0.3; py += sin(r) * W * 0.36; g.lineTo(px, py); } g.stroke(); } }
    g.restore();
  }, y + 2);
  for (const side of [-1, 1]) S.more("bangmoc", wait + 40, -0.8, { x: x + side * W * 0.95, y: y + 9 }); // cụm băng nhỏ mọc hai bên chân
  S.hit({ x, y: y - 24 }, wait + life * crack, false);
  S.at(wait + life * crack, () => { for (let i = 0; i < (q.lite ? 12 : 26); i++) { const a = Math.random() * TAU, z = 120 + Math.random() * 260; S.bit({ x: x + (Math.random() - 0.5) * W, y: y - Math.random() * H * 0.8, vx: cos(a) * z, vy: sin(a) * z * 0.6 - 120, g: 760, life: 0.7, r: 7, rgb: "206, 238, 255", shape: "manh" }); } });
}
/** Cực quang trùm lấy địch: các dải sáng xanh ngả hồng đung đưa quanh người rồi tan dần lên */
function aurora(q: MotifCast, S: MotifStage, wait: number, life: number) {
  const U = q.unit, N = q.lite ? 7 : 12, { x, y } = q.to;
  for (const back of [true, false]) S.add(wait, life, (g, k) => {
    const a = min(1, k * 9) * (1 - soft((k - 0.55) / 0.45)), t = k * life; g.save();
    for (let i = 0; i < N; i++) { const f = (i / N) * TAU + t / 520, z = sin(f); if (z < 0 !== back) continue; const cx = x + cos(f) * U * 0.72, cy = y + z * U * 0.72 * q.squash, h = U * (1.7 + 0.5 * sin(t / 160 + i * 1.7)) * min(1, k * 6), w = U * 0.17, lean = sin(t / 210 + i) * U * 0.28, p = g.createLinearGradient(0, cy, 0, cy - h); p.addColorStop(0, "rgba(127, 240, 208, 0)"); p.addColorStop(0.16, `rgba(96, 232, 196, ${0.72 * a})`); p.addColorStop(0.55, `rgba(140, 160, 255, ${0.5 * a})`); p.addColorStop(1, "rgba(255, 154, 240, 0)"); g.fillStyle = p; g.beginPath(); g.moveTo(cx - w, cy); g.bezierCurveTo(cx - w + lean, cy - h * 0.35, cx - w - lean, cy - h * 0.7, cx - w + lean, cy - h); g.lineTo(cx + w + lean, cy - h); g.bezierCurveTo(cx + w - lean, cy - h * 0.7, cx + w + lean, cy - h * 0.35, cx + w, cy); g.fill(); }
    g.restore();
  }, back ? y - 1 : y + 2);
}
