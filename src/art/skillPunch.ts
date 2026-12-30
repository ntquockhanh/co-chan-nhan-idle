/**
 * Quyền, chưởng, nhiều tay: cánh tay của chiêu mọc đúng vai người ra đòn và đi theo thế của người ấy (thủ thế → thọc ra), khuỷu luôn nằm dưới, lực dồn vào một điểm rồi xuyên ra sau lưng địch.
 * Theo truyện: Thái Cổ Quang Quyền, nắm đấm ánh sáng to như quả núi · Tứ Tý Địa Vương, Phong Vương mọc thêm hai tay đồng (ch. 539, 548) · Tu La Biến, khổng lồ xanh thẫm sáu tay (ch. 526).
 * Cỡ tay, nhịp, độ văng, số cú đấm TỰ CHẾ. Va chạm và đất nứt ở đây cũng dùng cho vuốt, cục thịt lăn (skillGrip.ts).
 */
import type { FightPose } from "../data/fightArt";
import { piece, type Dye, type PieceId } from "./pieceSheet";
import { TAU, axis, clamp, hump, mix, put, rnd, soft, spindle, spring, sprayer, type G, type P } from "./skillKit";
import type { Guise, MotifCast, MotifStage } from "./skillMotif";
import { puff } from "./smoke";
import { fill } from "./vortex";

const { sin, cos, PI, min, max, atan2, hypot, abs, floor } = Math;
/** dam: nắm đấm · chuong: chưởng đẩy tới · nui: nắm đấm to như núi từ trời giáng xuống · tay: mọc thêm tay, tổng cộng `n` tay */
export interface Punch { act: "dam" | "chuong" | "nui" | "tay"; c?: string; how?: Dye; n?: number }
export const PUNCH_TIME = { dam: { gather: 850, land: 420, hold: 1250 }, chuong: { gather: 850, land: 460, hold: 1250 }, nui: { gather: 1150, land: 560, hold: 1500 }, tay: { gather: 1100, land: 260, hold: 1750 } }; // mili giây (số tự đặt)
export const GAP = 290; // hai cú đấm liền nhau cách nhau bao lâu
export const sideOf = (q: MotifCast) => (q.to.x < q.from.x - 6 ? -1 : 1);

// ── Khớp tay trên dáng người (điểm ảnh của tranh dáng, tính từ trục thân và đế giày, đo trên mười bộ) ──
const PX = 96 / 439;
/** vai tay trước ở thế đấm (cao ngang nắm đấm) · khi quay lưng thì vai lệch ra ngoài và thấp hơn nắm đấm `drop` · vai lúc chống tay xuống đất · nắm tay lúc thủ thế, nhìn nghiêng và quay lưng · vai tay sau */
const BODY = { shoulder: 35, away: 57, drop: 45, kneel: [33, 168], guard: [70, 296], guardAway: [88, 345], rear: [-26, 270] } as const;
interface Frame { side: 1 | -1; back: boolean; shoulder: P; kneel: P; rear: P; guard: P; tip: P }
function frameOf(q: MotifCast, S: Pick<MotifStage, "stand">): Frame {
  const { tip, face: side, back } = S.stand("dam"), at = ([x, y]: readonly [number, number]): P => ({ x: q.from.x + side * x * PX, y: q.from.y + 5 - y * PX });
  return { side, back, tip, shoulder: { x: q.from.x + side * (back ? BODY.away : BODY.shoulder) * PX, y: tip.y + (back ? BODY.drop * PX : 0) }, kneel: at(BODY.kneel), rear: at(BODY.rear), guard: at(back ? BODY.guardAway : BODY.guard) };
}
/** Một điểm trên người sau khi người dời chỗ, nghiêng theo `g` (đúng phép vẽ của sân: xoay quanh đế giày) */
const worn = (q: MotifCast, g: Guise, p: P): P => { const c = cos(g.turn ?? 0), s = sin(g.turn ?? 0), x = p.x - q.from.x, y = p.y - q.from.y - 5; return { x: q.from.x + (g.x ?? 0) + x * c - y * s, y: q.from.y + 5 + (g.y ?? 0) + x * s + y * c }; };

/** Cách đứng cho một cú đấm cận thân. L: tay dài · hit: chỗ nắm đấm chạm · on, back: người dời theo hướng địch bao nhiêu lúc chạm và lúc lấy đà · pose: thế lúc thọc (địch ở sát phía dưới thì chống người đấm xuống) */
export interface Stand { F: Frame; L: number; hit: P; on: number; back: number; vx: number; vy: number; pose: FightPose; dir: number }
export function standFor(q: MotifCast, S: Pick<MotifStage, "stand">, size: number): Stand {
  const F = frameOf(q, S), U = q.unit, dx = q.to.x - q.from.x, dy = q.to.y - q.from.y, d = hypot(dx, dy) || 1, vx = dx / d, vy = dy / d, hit = { x: q.to.x - vx * U * 0.2, y: q.to.y - 36 - vy * U * 0.1 }, steep = atan2(hit.y - F.shoulder.y, abs(hit.x - F.shoulder.x)) > 0.95, L = U * (0.64 + 0.13 * size), s: Stand = { F, L, hit, on: 22, back: 0, vx, vy, pose: steep ? "dat" : "dam", dir: atan2(dy * 0.8, dx) };
  const reach = () => { const o = shoulderAt(q, s, guise(s, 1, 1), 1); return hypot(hit.x - o.x, hit.y - o.y); }; while (s.on > -46 && reach() < L * 0.985) s.on -= 1; if (reach() > L) s.L = reach() / 0.985; s.back = s.on - 13; return s; // lùi vừa đủ để lúc chạm thì tay duỗi thẳng
}
/** Người đổ theo cú đấm. e: tay đang duỗi bao nhiêu · on: đã vào thế bao nhiêu (0 đứng tại chỗ) */
export function guise(s: Stand, e: number, on: number): Guise { const f = max(0, e), b = max(0, -e), far = on * (mix(s.back, s.on, f) - 26 * b); return { x: s.vx * far, y: s.vy * far * 0.8 + on * 2.5 * f, turn: s.F.side * on * (-0.05 + (s.pose === "dat" ? 0.05 : 0.18) * f - 0.22 * b) }; }
export const shoulderAt = (q: MotifCast, s: Stand, g: Guise, e: number): P => { const f = s.pose === "dat" ? soft(e * 1.6) : 0, a = s.F.shoulder, b = s.F.kneel; return worn(q, g, { x: mix(a.x, b.x, f), y: mix(a.y, b.y, f) }); };
/** Vệt gió theo nắm đấm đang vụt: một dải thon dần qua những chỗ nó vừa đi, thay cho mấy cánh tay mờ chồng nhau. `at`: nắm đấm ở đâu lúc bao nhiêu mili giây trước */
function streak(g: G, at: (ago: number) => P, span: number, w: number, rgb: string, a: number) {
  if (a <= 0.02) return; const N = 12, band = (part: number, wide: number, c: string) => { const A: P[] = [], B: P[] = []; for (let i = 0; i <= N; i++) { const ago = (i / N) * span * part, p = at(ago), z = at(ago + 5), d = hypot(p.x - z.x, p.y - z.y), h = d < 0.05 ? 0 : (w * wide * (1 - i / N) ** 0.85) / d; A.push({ x: p.x - (p.y - z.y) * h, y: p.y + (p.x - z.x) * h }); B.unshift({ x: p.x + (p.y - z.y) * h, y: p.y - (p.x - z.x) * h }); } g.fillStyle = c; fill(g, A, B); };
  for (const part of [1, 0.72, 0.46]) band(part, 1, `rgba(${rgb}, ${0.2 * a})`); band(0.6, 0.42, `rgba(255, 255, 255, ${0.5 * a})`);
}
/** Nắm đấm ở độ duỗi `e` nằm đâu: từ cạnh mặt (thủ thế) rụt lại rồi thọc thẳng tới chỗ chạm. o: vai */
const reachOf = (q: MotifCast, s: Stand, e: number, on: number) => { const z = guise(s, e, on), o = shoulderAt(q, s, z, e), up = worn(q, z, s.F.guard), back = { x: up.x - s.F.side * 9, y: up.y + 9 }, w = clamp(-e / 0.2), f = max(0, e); return { o, hand: { x: mix(mix(up.x, back.x, w), s.hit.x, f), y: mix(mix(up.y, back.y, w), s.hit.y, f) - sin(PI * f) * s.L * 0.06 } }; };
/** Vẽ tay ở độ duỗi `e` */
function strongArm(g: G, q: MotifCast, s: Stand, e: number, on: number, a: number, c: string, grow = 1, shake = 0) { const { o, hand } = reachOf(q, s, e, on), f = { x: hand.x + sin(shake) * 1.5, y: hand.y + cos(shake * 1.3) * 1.1 }; arm(g, o, f, s.L * grow, s.F.side, a, c, false); return { o, f }; }
/** Khí từ xung quanh bị hút xoáy vào `p` */
export function inrush(g: G, q: MotifCast, p: P, R: number, t: number, a: number) { if (a <= 0.02) return; g.save(); g.lineCap = "round"; for (let i = 0; i < (q.lite ? 6 : 13); i++) { const w = (t / 560 + rnd(i)) % 1, an = rnd(i + 4) * TAU + w * 1.5, r = R * (1 - w) ** 1.2 + 4, f = sin(PI * w) * a; g.strokeStyle = i % 3 ? `rgba(${q.rgb}, ${0.8 * f})` : `rgba(255, 255, 255, ${0.9 * f})`; g.lineWidth = 0.8 + 2 * w; g.beginPath(); for (let j = 0; j < 6; j++) { const b = an - j * 0.09, d = r + j * R * 0.045; g.lineTo(p.x + cos(b) * d, p.y + sin(b) * d * 0.86); } g.stroke(); } g.restore(); }
const melted = new Map<string, HTMLCanvasElement>();
/** Bàn tay khí, tay ánh sáng: cổ tay tan dần chứ không cụt. Trả về false khi tranh chưa tải xong */
function spirit(g: G, id: PieceId, x: number, y: number, ang: number, L: number, a: number, s: Punch, squash = 1) {
  const p = piece(id, s.c, s.how); if (!p || a <= 0.01) return; const key = `${id}|${s.c}|${s.how}`; let el = melted.get(key);
  if (!el) { if (melted.size > 12) melted.clear(); el = document.createElement("canvas"); el.width = p.w; el.height = p.h; const c = el.getContext("2d")!; c.drawImage(p.el, 0, 0); const [x0, y0, x1, y1] = p.j, m = c.createLinearGradient(x0, y0, mix(x0, x1, 0.55), mix(y0, y1, 0.55)); m.addColorStop(0, "rgba(0, 0, 0, 0)"); m.addColorStop(0.25, "rgba(0, 0, 0, .12)"); m.addColorStop(1, "#000"); c.globalCompositeOperation = "destination-in"; c.fillStyle = m; c.fillRect(0, 0, p.w, p.h); melted.set(key, el); }
  const m = axis(id), k = L / max(40, m.len), flip = cos(ang) < -0.01 ? -1 : 1, old = g.globalAlpha; g.save(); g.globalAlpha = old * min(1, a); g.translate(x, y); g.rotate(id === "chuong" ? ang : ang - m.ang * flip); g.scale(k, k * flip * squash); g.drawImage(el, -p.j[0], -p.j[1]); g.restore();
}
/** Cánh tay hai khúc từ vai `o` tới nắm đấm `f`, khuỷu gập về phía `bend` */
export function arm(g: G, o: P, f: P, reach: number, bend: number, a: number, c: string, far: boolean) {
  const u = axis("bap-tay"), w = axis("cang-tay"), k = reach / (u.len + w.len), A = u.len * k, B = w.len * k, d = min(A + B - 1, max(abs(A - B) + 1, hypot(f.x - o.x, f.y - o.y))), dir = atan2(f.y - o.y, f.x - o.x), in1 = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d))), e = { x: o.x + cos(dir + bend * in1) * A, y: o.y + sin(dir + bend * in1) * A }, a2 = atan2(o.y + sin(dir) * d - e.y, o.x + cos(dir) * d - e.x), a1 = dir + bend * in1, fl = (z: number) => (cos(z) < 0 ? -1 : 1);
  put(g, "bap-tay", o.x, o.y, a1 - u.ang * fl(a1), k, k * fl(a1), a, c, "doi", 0, far); put(g, "cang-tay", e.x, e.y, a2 - w.ang * fl(a2), k, k * fl(a2), a, c, "doi", 0, far);
}
/** Một cú đấm theo thời gian `h` tính từ lúc chạm: co lại lấy đà (âm), thọc thẳng nhanh dần, khựng ở điểm chạm rồi rụt về. 1 là duỗi thẳng */
export const PUNCH = { back: 250, thrust: 100, stick: 125, home: 240 }; // mili giây: lấy đà, thọc, khựng, rụt về
const punch = (h: number) => (h < -PUNCH.back ? 0 : h < -PUNCH.thrust ? -0.2 * soft((h + PUNCH.back) / (PUNCH.back - PUNCH.thrust)) : h < 0 ? mix(-0.2, 1, ((h + PUNCH.thrust) / PUNCH.thrust) ** 2.3) : h < PUNCH.stick ? 1 : 1 - soft((h - PUNCH.stick) / PUNCH.home));
/** Trong nhiều cú, cú nào đang ra thì lấy cú đó */
const punches = (t: number, at: number[]) => { let e = 0; for (const w of at) { const v = punch(t - w); if (abs(v) > abs(e)) e = v; } return e; };
/**
 * Vai của cánh tay mọc thêm thứ `i` và nắm đấm đang ở đâu. `e`: 0 thủ thế, 1 thẳng tay, âm là rụt lấy đà.
 * Hai tay trên giơ hai bên đầu, khuỷu chìa ra ngoài, đánh thì vung vòng qua đầu bổ xuống. Hai tay dưới thủ trước ngực, khuỷu trĩu xuống, đánh thì thọc thẳng.
 */
function limb(q: MotifCast, F: Frame, i: number, n: number, e: number, open: number, t: number) {
  const U = q.unit, { side } = F, far = i % 2 === 1, low = n > 2 && i >= 2, o = { x: (far ? F.shoulder : F.rear).x, y: (far ? F.shoulder : F.rear).y + (low ? 11 : -3) }, aim = { x: q.to.x - side * 9, y: q.to.y - 30 + (i - (n - 1) / 2) * 6 }, dist = hypot(aim.x - o.x, aim.y - o.y), L = max(U * 1.18, min(U * 2.3, dist * 1.02)), sway = sin(t / 260 + i * 1.9) * 0.06, w = clamp(-e / 0.2), f = max(0, e), reach = min(1, (L * 0.985) / max(1, dist));
  if (low) { const an = (far ? -0.2 : 0.3) + sway, up = { x: o.x + side * cos(an) * L * 0.46 * open - side * 9 * w, y: o.y + sin(an) * L * 0.46 * open + 5 * w }; return { o, far, L, bend: side, f: { x: mix(up.x, o.x + (aim.x - o.x) * reach, f), y: mix(up.y, o.y + (aim.y - o.y) * reach, f) } }; }
  const to = atan2(aim.y - o.y, (aim.x - o.x) * side), an = mix((far ? -0.95 : -2.2) + sway - 0.22 * w, to, f), r = mix(L * (0.66 + 0.1 * w) * open, dist * reach, f ** 0.7); return { o, far, L, bend: (far ? 1 : -1) * side, f: { x: o.x + side * cos(an) * r, y: o.y + sin(an) * r } };
}
/** Thân người to ra gấp `k` rồi trở lại */
export const swell = (S: Pick<MotifStage, "body">, wait: number, ms: number, k: number) => S.body(wait, ms, (u) => { const z = 1 + (k - 1) * soft(u * 5) * (1 - soft((u - 0.86) / 0.14)); return { kx: z, ky: z }; });
/** Mọc thêm bốn cánh tay, chỉ giơ ra chứ chưa đánh (chiêu vận lên mình) */
export function sproutArms(q: MotifCast, S: MotifStage, c: string, ms: number) { const L = q.unit * 1.2; S.add(0, ms, (g, k) => { const t = k * ms, a = clamp((1 - k) * 6); for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, row = i >> 1, open = spring(clamp((t - 160 - i * 70) / 420)); if (open <= 0.02) continue; const o = { x: q.from.x + d * 9, y: q.from.y - 60 + row * 11 }, an = (row ? -0.02 : -1) + 0.07 * sin(t / 230 + i), f = { x: o.x + d * cos(an) * L * 0.68 * open, y: o.y + sin(an) * L * 0.68 * open }; arm(g, o, f, L * (0.35 + 0.65 * open), d, a, c, !!row); } }, q.from.y - 1); }

/** Sỏi dưới chân bị kình lực nhấc lên lúc tụ lực */
const pebbles = (q: MotifCast, S: MotifStage, ms: number) => { for (let i = 0; i < (q.lite ? 5 : 13); i++) S.at(ms * 0.25 + i * ms * 0.052, () => S.bit({ x: q.from.x + (Math.random() - 0.5) * q.unit * 1.3, y: q.from.y + (Math.random() - 0.5) * 12, vx: 0, vy: -26 - Math.random() * 44, g: -20, life: 0.75, r: 1.6 + Math.random() * 2.6, rgb: Math.random() < 0.5 ? "134, 116, 92" : "168, 150, 122", shape: "manh" })); };
/** Địch đứng ngay cạnh thì dùng tay thật; xa hơn thì kình lực hoá hình nắm đấm bay tới */
const beside = (q: MotifCast) => hypot(q.to.x - q.from.x, (q.to.y - q.from.y) / q.squash) < q.unit * 1.45;
const shapeOf = (q: MotifCast, s: Punch): Punch => (s.act === "dam" && s.how === "doi" && !beside(q) ? { ...s, how: "hon" } : s);

export function gatherPunch(q: MotifCast, S: MotifStage, ms: number, s0: Punch, stop: () => boolean) {
  const s = shapeOf(q, s0), U = q.unit, hold = 260, life = ms + hold, size = min(4.6, q.form?.s ?? 1.6), on = (f: (g: G, t: number, u: number, a: number) => void, y?: number) => S.add(0, life, (g, k) => { if (!stop()) f(g, k * life, clamp((k * life) / ms), clamp((life - k * life) / 90)); }, y); pebbles(q, S, ms);
  if (s.act === "tay") {
    S.pose(0, life, "thu"); const F = frameOf(q, S), b = { x: q.from.x, y: q.from.y - 46 }; for (const far of [true, false]) on((g, t, u, a) => { const n = s.n! - 2, open = spring(clamp(u * 1.5 - 0.1)); for (let i = 0; i < n; i++) { const l = limb(q, F, i, n, 0, open, t); if (l.far === far) arm(g, l.o, l.f, l.L * (0.35 + 0.65 * open), l.bend, a * soft(u * 3), s.c!, far); } if (far) S.glow(g, b.x, b.y, U * (0.8 + 0.7 * u), q.rgb, 0.6 * a * u); }, far ? q.from.y - 1 : q.from.y + 1); return;
  }
  if (s.act === "dam" && s.how === "doi") { // tay to dần ra theo đúng thế thủ, người lùi nửa bước, gồng tới run
    S.pose(0, life, "thu"); S.bare(ms * 0.2, life); const st = standFor(q, S, size), step = (u: number) => soft(u * 1.5), hard = (u: number) => -0.2 * soft((u - 0.45) / 0.5); S.body(0, life, (k) => { const u = clamp((k * life) / ms); return stop() ? {} : guise(st, hard(u), step(u)); });
    on((g, t, u, a) => { const z = spring(clamp(u * 1.35)), r = strongArm(g, q, st, hard(u), step(u), a * soft(u * 2.6), s.c!, 0.55 + 0.45 * z, (t / 13) * soft((u - 0.55) / 0.3)); S.glow(g, r.f.x, r.f.y, U * (0.35 + 0.4 * u), q.rgb, 0.5 * a * u); inrush(g, q, r.f, U * 0.95, t, a * u); }, q.from.y + 1); return;
  }
  if (s.act === "nui") { // giơ tay gọi nắm đấm ánh sáng tụ trên trời
    S.pose(0, ms * 0.35, "an"); S.pose(ms * 0.35, life, "nang"); const F = frameOf(q, S), L = U * 3.5, p0 = { x: q.from.x - F.side * U * 1.7, y: q.from.y - 46 - U * 2.5 }, dir = atan2(q.to.y - 24 - p0.y, q.to.x - p0.x), top = S.stand("nang").tip; on((g, t, u, a) => { const z = spring(clamp(u * 1.2)), l = L * (0.35 + 0.45 * z), c = { x: p0.x + cos(dir) * l * 0.45, y: p0.y + sin(dir) * l * 0.45 }; inrush(g, q, c, l * 0.95, t, a * (0.5 + 0.5 * u)); S.glow(g, c.x, c.y, l * 0.8, q.rgb, 0.7 * a * u); S.glow(g, top.x, top.y, U * 0.5 * u, q.rgb, 0.8 * a); spirit(g, "dam", p0.x, p0.y + 3 * sin(t / 200), dir, l, a * soft(u * 1.7) * 0.92, s); }, q.from.y - 1); return;
  }
  const palm = s.act === "chuong"; S.pose(0, life, palm ? "an" : "thu"); const F = frameOf(q, S), L = U * (0.75 + size * 0.42), h = palm ? S.stand("an").tip : F.guard, aim = atan2(q.to.y - 24 - h.y, q.to.x - h.x), id: PieceId = palm ? "chuong" : "dam"; // khí tụ ở hai lòng bàn tay chắp, hoặc quanh nắm đấm trước mặt
  on((g, t, u, a) => { const z = spring(clamp(u * 1.2)), l = L * (0.3 + 0.32 * z), wob = sin(t / 13) * 1.2 * u; inrush(g, q, { x: h.x + F.side * l * 0.3, y: h.y }, U * 1.15, t, a * (0.4 + 0.6 * u)); S.glow(g, h.x + cos(aim) * l * 0.4, h.y, l * 1.1, q.rgb, 0.55 * a * u); spirit(g, id, h.x - cos(aim) * l * 0.35 + wob, h.y + (palm ? l * 0.2 : 0), palm ? (F.side < 0 ? PI : 0) : aim, l, a * soft(u * 1.8) * 0.9, s); }, q.from.y + 1);
}

export function castPunch(q: MotifCast, S: MotifStage, s0: Punch, seen: (t: number) => number) {
  const s = shapeOf(q, s0), T = PUNCH_TIME[s.act], U = q.unit, land = T.land, life = T.hold + 200, size = min(4.6, q.form?.s ?? 1.6), body = { x: q.to.x, y: q.to.y - 28 }, spray = sprayer(q, S), steel = s.c === "#cfd6de"; if (q.big) S.dusk(0.42, life);
  if (s.act === "tay") { // các cánh tay thay nhau bổ, đấm; cú cuối tất cả cùng đánh
    const F = frameOf(q, S), { side } = F, aim = atan2((q.to.y - q.from.y) * 0.8, q.to.x - q.from.x), n = s.n! - 2, beat = 130, count = q.lite ? 5 : 8, end = land + count * beat, mine = (i: number) => [...Array.from({ length: count }, (_, j) => j).filter((j) => j % n === i).map((j) => land + j * beat), end + (i % 2) * 24];
    S.pose(0, end - 60, "thu"); S.pose(end - 60, 330, "dam"); S.pose(end + 270, 400, "thu"); swell(S, 0, life, 1.08); S.body(0, life, (k) => { const e = punches(k * life, [land, end]); return { x: side * (e < 0 ? 26 * e : 7 * e), turn: side * (e < 0 ? 0.3 * e : 0.08 * e) }; });
    for (const far of [true, false]) S.add(0, life, (g, k) => { const t = k * life, a = (1 - soft((t - end - 360) / 300)) * seen(t); for (let i = 0; i < n; i++) { const e = punches(t, mine(i)), l = limb(q, F, i, n, e, 1, t); if (l.far !== far) continue; if (e > 0.12 && !q.lite) streak(g, (ago) => limb(q, F, i, n, punches(t - ago, mine(i)), 1, t - ago).f, 85, U * 0.17, "255, 214, 150", a * (far ? 0.6 : 1)); if (e > 0.6) S.glow(g, l.f.x, l.f.y, U * 0.42, q.rgb, 0.45 * e * a); arm(g, l.o, l.f, l.L, l.bend, a, s.c!, far); } }, far ? q.from.y - 1 : max(q.from.y, q.to.y) + 2);
    for (let j = 0; j < count; j++) { const p = { x: body.x + (rnd(j) - 0.5) * 30, y: body.y + (rnd(j + 5) - 0.5) * 30 }, fly = 150, w = land + j * beat; S.add(w - fly, fly, (g, k) => { const l = limb(q, F, j % n, n, 1, 1, w), an = atan2(p.y - l.f.y, p.x - l.f.x); if (hypot(p.x - l.f.x, p.y - l.f.y) < U * 0.5) return; for (let z = q.lite ? 0 : 2; z >= 0; z--) { const v = max(0, k - z * 0.14); spirit(g, "dam", mix(l.f.x, p.x, v) - cos(an) * U * 0.6, mix(l.f.y, p.y, v) - sin(an) * U * 0.6, an, U * 0.72, z ? 0.2 : 0.85, { ...s, how: "hon" }); } S.glow(g, mix(l.f.x, p.x, k), mix(l.f.y, p.y, k), U * 0.45, q.rgb, 0.6); }); // quyền ảnh rời nắm đấm bay tiếp tới địch
      if (j % 2 === 0) S.hit(p, w, false); impact(q, S, p, w, 0.5, aim); S.shove(q.to, aim, 6, w, 20); }
    S.hit(body, end, true); impact(q, S, body, end, 1.15, aim, true); force(q, S, body, end, 1.3, aim); stomp(q, S, end - PUNCH.thrust, side); S.quake(q.to, end, U * 1.9); return;
  }
  const times = max(1, min(3, s.n ?? 1));
  if (s.act === "dam" && s.how === "doi") { // đấm cận thân: thủ thế, rụt tay, đạp đất thọc thẳng, khựng ở điểm chạm rồi về thủ
    const st = standFor(q, S, size), at = Array.from({ length: times }, (_, z) => land + z * GAP), lastHit = at[times - 1], end = lastHit + PUNCH.stick + PUNCH.home, eOf = (t: number) => (t < land - PUNCH.back ? -0.2 : punches(t, at)), stay = (t: number) => 1 - soft((t - end) / 260); S.pose(0, life, "thu"); S.bare(0, end + 170); for (const w of at) S.pose(w - PUNCH.thrust * 0.8, PUNCH.thrust * 0.8 + PUNCH.stick + 70, st.pose); S.body(0, life, (k) => guise(st, eOf(k * life), stay(k * life)));
    S.add(0, life, (g, k) => {
      const t = k * life, h = t - at.reduce((m, w) => (abs(t - w) < abs(t - m) ? w : m), land), e = eOf(t), f = (1 - soft((t - end - 40) / 260)) * seen(t), stuck = h >= 0 && h < PUNCH.stick ? t / 4 : h < -PUNCH.thrust ? t / 13 : 0;
      if (!q.lite && h > -PUNCH.thrust && h < 60) streak(g, (ago) => reachOf(q, st, eOf(t - ago), stay(t - ago)).hand, 70, U * 0.15, "226, 236, 250", f * (1 - clamp(h / 60)));
      const r = strongArm(g, q, st, e, stay(t), f, s.c!, 1, stuck), an = atan2(r.f.y - r.o.y, r.f.x - r.o.x); if (e > 0.35 && h < 40) { const w = (e - 0.35) / 0.65, L = st.L * 1.35; g.save(); g.translate(r.f.x, r.f.y); g.rotate(an); g.fillStyle = `rgba(255, 255, 255, ${0.4 * w * f})`; spindle(g, -L * 0.8, L * 0.12, L * 0.13, 0.86); g.lineCap = "round"; for (const m of [0, 1]) { g.strokeStyle = `rgba(255, 255, 255, ${(0.8 - 0.3 * m) * w * f})`; g.lineWidth = 2.6 - m; g.beginPath(); g.ellipse(L * (0.12 + 0.08 * m), 0, L * 0.08, L * (0.2 + 0.08 * m), 0, -PI * 0.5, PI * 0.5); g.stroke(); } g.restore(); } // không khí bị dồn trước nắm đấm
    }, max(q.from.y, q.to.y) + 2);
    at.forEach((w, z) => { const last = z === times - 1, big = 0.62 + size * 0.2; S.hit(st.hit, w, last); if (z === 0) stomp(q, S, w - PUNCH.thrust, st.F.side); impact(q, S, st.hit, w, last ? big : big * 0.75, st.dir, last); force(q, S, st.hit, w, last ? big * 1.15 : big * 0.8, st.dir, last); S.quake(q.to, w, U * (0.9 + size * 0.3)); if (steel) spray(st.hit, w, 12, { rgb: "255, 214, 120", shape: "tia", g: 420, life: 0.4, r: 2.4 }, 460, 0.3); }); return;
  }
  // kình lực hoá hình bay đi: rời đúng nắm đấm, lòng bàn tay của người đánh
  const huge = s.act === "nui", palm = s.act === "chuong", F = frameOf(q, S), { side } = F, L = U * (huge ? 3.5 : 0.75 + size * 0.42), id: PieceId = palm ? "chuong" : "dam", tip = huge ? { x: q.from.x - side * U * 1.7, y: q.from.y - 46 - U * 2.5 } : S.stand(palm ? "chieu" : "dam").tip, go = huge ? 0.42 : 0.24, small = huge ? 0.8 : 0.62, dir = atan2(body.y - tip.y, body.x - tip.x), from = huge ? tip : palm ? { x: tip.x - side * L * small * 0.55, y: tip.y + L * small * 0.28 } : { x: tip.x - cos(dir) * L * small * 0.72, y: tip.y - sin(dir) * L * small * 0.72 }, goal = palm ? { x: body.x - side * L * 0.62, y: body.y + L * 0.3 } : { x: body.x - cos(dir) * L * 0.8, y: body.y - sin(dir) * L * 0.8 };
  S.pose(0, life, palm ? "an" : "thu"); if (huge) S.pose(0, land * go, "nang"); for (let z = 0; z < times; z++) S.pose(max(0, z * GAP + land * go - 55), 250 + (z === times - 1 ? 420 : 0), palm ? "chieu" : "dam"); S.body(0, life, (k) => { const e = punches(k * life, Array.from({ length: times }, (_, z) => z * GAP + land * go + 20)); return { x: side * (e < 0 ? 26 : 9) * e, turn: side * (e < 0 ? 0.3 : 0.07) * e }; });
  const e0 = (t: number) => { const u = clamp(t / land); return u < go ? (huge ? -0.07 * sin((u / go) * PI * 0.5) : 0) : mix(huge ? -0.07 : 0, 1, ((u - go) / (1 - go)) ** (huge ? 2.6 : 1.7)); }, lying = side < 0 && palm ? PI : palm ? 0 : dir;
  for (let z = 0; z < times; z++) { const w0 = z * GAP, off = (z % 2 ? 1 : -1) * z * U * 0.2; S.add(w0, land + 520, (g, k) => { // khí quyền bay: đuôi là gió xoáy, trước mặt là vành khí bị ép
      const t = k * (land + 520), e = e0(t), f = (1 - soft((t - land - (huge ? 260 : 60)) / (huge ? 260 : 200))) * seen(t), l = L * mix(small, 1, soft(e * 1.6)), x = mix(from.x, goal.x, e), y = mix(from.y, goal.y, e) + off, fast = clamp(e * 3) * (t < land ? 1 : 1 - clamp((t - land) / 140)), tail = l * (huge ? 1.1 : 1.5) * fast, cx = x + (palm ? side * l * 0.35 : cos(dir) * l * 0.35), cy = y + (palm ? -l * 0.3 : sin(dir) * l * 0.35);
      g.save(); g.translate(cx, cy); g.rotate(dir); if (tail > 4) { const c = g.createLinearGradient(-tail, 0, l * 0.3, 0); c.addColorStop(0, `rgba(${q.rgb}, 0)`); c.addColorStop(1, `rgba(${q.rgb}, ${0.5 * f})`); g.fillStyle = c; g.beginPath(); g.moveTo(-tail, 0); g.quadraticCurveTo(-tail * 0.4, -l * 0.3, l * 0.2, -l * 0.33); g.lineTo(l * 0.2, l * 0.33); g.quadraticCurveTo(-tail * 0.4, l * 0.3, -tail, 0); g.fill(); slipstream(g, q, l, tail, t, f * fast, huge ? 2 : 1); g.lineCap = "round"; for (const m of [0, 1]) { g.strokeStyle = `rgba(255, 255, 255, ${(0.8 - 0.3 * m) * fast * f})`; g.lineWidth = (3 - m) * (huge ? 1.8 : 1); g.beginPath(); g.ellipse(l * (0.52 + 0.08 * m), 0, l * 0.13, l * (0.36 + 0.1 * m), 0, -PI * 0.5, PI * 0.5); g.stroke(); } } g.restore();
      if (!palm && fast > 0.35 && t < land && Math.random() < (q.lite ? 0.3 : 0.7)) S.bit({ x: x + (Math.random() - 0.5) * l * 0.3, y: y + (Math.random() - 0.5) * l * 0.4, vx: cos(dir) * 60, vy: sin(dir) * 60 - 8, life: 0.4, r: (huge ? 13 : 5) + Math.random() * 6, rgb: huge ? "255, 244, 206" : "240, 236, 226", shape: "khoi" }); // hơi nước ngưng lại sau nắm đấm
      S.glow(g, cx, cy, l * 0.62, q.rgb, (huge ? 0.8 : 0.42) * f); if (!q.lite && fast > 0.3 && t < land) for (const j of [3, 2, 1]) { const v = max(0, e - j * 0.07); spirit(g, id, mix(from.x, goal.x, v), mix(from.y, goal.y, v) + off, lying, l, 0.13 * f, s); } spirit(g, id, x + (t > land && t < land + 90 ? sin(t / 4) * 2 : 0), y, lying, l, f, s, 1 - 0.12 * hump(t, land * 0.5, land) + 0.1 * hump(t, land, land + 160));
      if (palm && t > land) { const o = clamp((t - land) / 330); spirit(g, id, x - side * l * 0.3 * o, y + l * 0.22 * o, lying, l * (1 + 0.75 * o), 0.55 * (1 - o) * seen(t), s); } // chưởng ấn nở ra rồi tan
    }); S.hit(body, w0 + land, z === times - 1); impact(q, S, { x: body.x, y: body.y + off }, w0 + land, huge ? 2.1 : 0.6 + size * 0.22, dir, huge || (z === times - 1 && size > 1.7)); force(q, S, { x: body.x, y: body.y + off }, w0 + land, huge ? 2.2 : 0.62 + size * 0.22, dir, z === times - 1); if (z === 0 && !huge) stomp(q, S, land * go - 40, side); if (!huge) S.at(w0 + land, () => { for (let i = 0; i < (q.lite ? 4 : 9); i++) { const an = Math.random() * TAU, v = 90 + Math.random() * 120; S.bit({ x: body.x, y: body.y + off, vx: cos(an) * v + cos(dir) * 90, vy: sin(an) * v * 0.8, life: 0.5 + Math.random() * 0.3, r: 8 + Math.random() * 9, rgb: q.rgb, shape: "khoi" }); } }); }
  const w = (times - 1) * GAP + land; S.quake(q.to, w, U * (huge ? 3.2 : 1.2 + size * 0.2)); if (huge) { S.add(0, land, (g, k) => { g.save(); g.translate(q.to.x, q.to.y); g.scale(1, q.squash); g.fillStyle = `rgba(30, 24, 12, ${0.42 * k * k})`; g.beginPath(); g.arc(0, 0, U * (2 - 0.7 * k), 0, TAU); g.fill(); g.restore(); }, q.to.y - 2); S.flash("255, 246, 214", 0.5, w, 320); spray(body, w, 26, { rgb: "255, 244, 190", shape: "tia", life: 0.5, r: 4 }, 720, 0.1); S.at(w, () => { for (let i = 0; i < (q.lite ? 10 : 26); i++) { const an = (i / 26) * TAU, v = 260 + Math.random() * 160; S.bit({ x: q.to.x + cos(an) * U * 0.6, y: q.to.y + sin(an) * U * 0.4, vx: cos(an) * v, vy: sin(an) * v * q.squash * 0.8 - 14, g: -14, life: 0.9 + Math.random() * 0.5, r: 16 + Math.random() * 14, rgb: DUST, shape: "khoi" }); } }); }
}
/** Luồng gió bị nắm đấm kéo theo: những vệt thon trôi ngược về sau, chụm dần lại */
function slipstream(g: G, q: MotifCast, l: number, tail: number, t: number, a: number, fat: number) { for (let i = 0; i < (q.lite ? 5 : 12); i++) { const v = (t / (190 + 90 * rnd(i)) + rnd(i + 3)) % 1, x = l * 0.3 - (tail + l * 0.3) * v, y = (rnd(i + 7) - 0.5) * l * 0.72 * (1 - 0.6 * v), len = tail * (0.22 + 0.3 * rnd(i + 11)); g.fillStyle = i % 3 ? `rgba(255, 255, 255, ${0.8 * sin(PI * v) * a})` : `rgba(${q.rgb}, ${0.95 * sin(PI * v) * a})`; g.save(); g.translate(x, y); g.rotate(-y * 0.0035); spindle(g, -len, len * 0.35, (0.8 + 1.1 * rnd(i + 5)) * fat, 0.75); g.restore(); } }
const DUST = "198, 182, 150";
/** Cú va chạm: loé ở tâm, không khí bị ép thành vành bầu dục trôi theo hướng đánh `dir`, nét lực toé ra, bụi dưới chân bị thổi dạt; `heavy` thì đất nứt */
export function impact(q: MotifCast, S: MotifStage, p: P, wait: number, size: number, dir: number, heavy = false) {
  const R = q.unit * size, dx = cos(dir), dy = sin(dir), seed = size * 7 + wait * 0.01;
  S.add(wait, 130, (g, k) => { S.glow(g, p.x, p.y, R * (0.5 + 0.5 * k), "255, 248, 230", 0.95 * (1 - k)); S.glow(g, p.x, p.y, R * 0.9, q.rgb, 0.5 * (1 - k)); });
  for (let i = 0; i < (heavy ? 3 : 2); i++) S.add(wait + i * 60, 320, (g, k) => { const o = 1 - (1 - k) ** 3, f = (1 - k) ** 1.3, w = R * (0.3 + 0.75 * o) * (1 - i * 0.24); g.save(); g.translate(p.x + dx * R * (0.1 + 0.75 * o) , p.y + dy * R * (0.1 + 0.75 * o)); g.rotate(dir); for (const [lw, c] of [[7, `rgba(44, 30, 20, ${0.26 * f})`], [4.4, `rgba(${q.rgb}, ${0.5 * f})`], [1.8, `rgba(255, 255, 255, ${0.95 * f})`]] as const) { g.strokeStyle = c; g.lineWidth = lw * (0.4 + 0.6 * f); g.beginPath(); g.ellipse(0, 0, w * 0.3, w, 0, -PI * 0.62, PI * 0.62); g.stroke(); } g.restore(); });
  S.add(wait, 230, (g, k) => { const o = 1 - (1 - k) ** 2.4, n = q.lite ? 8 : 15; g.save(); g.translate(p.x, p.y); for (let i = 0; i < n; i++) { const wide = i % 4 === 3, a = dir + (rnd(i + seed) - 0.5) * (wide ? 5.2 : 1.7), r0 = R * (0.22 + (0.75 + 0.5 * rnd(i + seed + 4)) * o), len = R * (0.5 + 0.85 * rnd(i + seed + 9)) * (1 - k) * (wide ? 0.5 : 1), fat = (0.9 + 1.3 * rnd(i + seed + 2)) * (1 - k * 0.6); g.save(); g.rotate(a); g.fillStyle = `rgba(46, 28, 16, ${0.5 * (1 - k)})`; spindle(g, r0 - 2, r0 + len + 3, fat + 0.9, 0.3); g.fillStyle = i % 3 ? "#fffdf4" : `rgb(${q.rgb})`; spindle(g, r0, r0 + len, fat, 0.3); g.restore(); } g.restore(); });
  S.at(wait + 50, () => { for (let i = 0; i < (q.lite ? 3 : heavy ? 10 : 6); i++) { const v = 60 + Math.random() * 170 * size, a = (Math.random() - 0.5) * 1.5; S.bit({ x: q.to.x + dx * 14 + (Math.random() - 0.5) * 26, y: q.to.y + 3 + Math.random() * 6, vx: (dx * cos(a) - dy * sin(a) * 0.4) * v, vy: (sin(a) * 0.35 + dy * 0.2) * v - 12, g: -16, life: 0.55 + Math.random() * 0.45, r: 4 + Math.random() * 6 * size, rgb: DUST, shape: "khoi" }); } });
  if (heavy) crack(q, S, wait, R);
}
/** Đất nứt toé quanh chân địch, đá vụn bật lên */
export function crack(q: MotifCast, S: MotifStage, wait: number, R: number, at: P = q.to) {
  const seed = wait * 0.013, lines = Array.from({ length: 8 }, (_, i) => { let a = (i / 8) * TAU + (rnd(i + seed) - 0.5) * 0.7, x = 0, y = 0; const far = R * (0.7 + 0.75 * rnd(i + seed + 3)), pts = [{ x, y }]; for (let j = 0; j < 5; j++) { a += (rnd(i * 5 + j + seed) - 0.5) * 1.1; x += (cos(a) * far) / 5; y += (sin(a) * far) / 5; pts.push({ x, y }); } return pts; });
  S.add(wait, 1300, (g, k) => { const on = clamp((k * 1300) / 90), f = 1 - soft((k - 0.55) / 0.45); g.save(); g.translate(at.x, at.y + 1); g.scale(1, q.squash * 0.8); g.lineJoin = "round"; g.lineCap = "round"; for (const [dx, dy, c, w] of [[1, 1.6, `rgba(255, 246, 222, ${0.5 * f})`, 1], [0, 0, `rgba(48, 34, 22, ${0.85 * f})`, 1]] as const) for (const pts of lines) for (let j = 1; j < pts.length; j++) { if (on * 5 < j - 1) break; g.strokeStyle = c; g.lineWidth = w * 3.6 * (1 - (j - 1) / 5) + 0.5; g.beginPath(); g.moveTo(pts[j - 1].x + dx, pts[j - 1].y + dy); g.lineTo(pts[j].x + dx, pts[j].y + dy); g.stroke(); } g.restore(); }, at.y - 2);
  S.at(wait, () => { for (let i = 0; i < (q.lite ? 5 : 11); i++) S.bit({ x: at.x + (Math.random() - 0.5) * R, y: at.y, vx: (Math.random() - 0.5) * 210, vy: -130 - Math.random() * 190, g: 820, life: 0.7, r: 2.5 + Math.random() * 4.5, rgb: Math.random() < 0.5 ? "120, 102, 80" : "152, 134, 106", shape: "manh" }); });
}
/** Khung hình va chạm: tối quanh, nét sáng dồn vào một điểm, giữ `ms` mili giây. `R`: chừa trống quanh điểm chạm */
export function clash(q: MotifCast, S: MotifStage, p: P, wait: number, ms: number, R: number) {
  const U = q.unit, seed = floor(wait) % 97; if (q.lite) return; S.add(wait, ms, (g, k) => {
    const f = 1 - 0.55 * k, far = U * 20, z = floor(k * 3) * 31 + seed, d = g.createRadialGradient(p.x, p.y, U * 0.5, p.x, p.y, U * 3.4); d.addColorStop(0, "rgba(12, 9, 18, 0)"); d.addColorStop(1, `rgba(12, 9, 18, ${0.6 * f})`); g.fillStyle = d; g.fillRect(p.x - far * 2, p.y - far * 2, far * 4, far * 4); g.save(); g.translate(p.x, p.y);
    for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + rnd(i + z) * 0.12, r0 = R * (0.75 + 0.75 * rnd(i + z + 3)) + U * 0.35, w = 0.007 + 0.02 * rnd(i + z + 9); g.fillStyle = i % 4 ? `rgba(255, 253, 244, ${0.9 * f})` : `rgba(${q.rgb}, ${0.95 * f})`; g.beginPath(); g.moveTo(cos(a) * r0, sin(a) * r0 * 0.86); g.lineTo(cos(a - w) * far, sin(a - w) * far * 0.86); g.lineTo(cos(a + w) * far, sin(a + w) * far * 0.86); g.fill(); } g.restore();
  });
}
/** Lực của cú đánh (số TỰ ĐẶT): khựng bao nhiêu mili giây (cú cuối, cú thường), địch văng lùi bao nhiêu điểm ảnh, thêm bao nhiêu theo cỡ đòn */
const FORCE = { hold: 115, tap: 40, far: 16, more: 13, most: 46 };
/** Kình lực: màn hình khựng một nhịp với nét dồn về điểm chạm, luồng khí nén xuyên qua người ra sau lưng, đất bị cày thành rãnh, đá văng, địch bật lùi. `last`: cú kết liễu */
function force(q: MotifCast, S: MotifStage, p: P, wait: number, size: number, dir: number, last = true) {
  const U = q.unit, R = U * size, dx = cos(dir), hold = last ? FORCE.hold : FORCE.tap, go = wait + hold * 0.6, seed = floor(wait) % 97;
  S.shove(q.to, dir, last ? min(FORCE.most, FORCE.far + FORCE.more * size) : 6 + 3 * size, wait, hold);
  if (last) clash(q, S, p, wait, hold, R);
  S.add(go, last ? 520 : 260, (g, k) => { // luồng kình xuyên ra sau lưng: khí nén đẩy bụi đất thành hình quạt, đầu sóng cong đi trước
    const o = 1 - (1 - k) ** 2.8, f = (1 - k) ** 1.1, len = R * (0.35 + (last ? 2.5 : 1.2) * o), wide = 0.4; g.save(); g.translate(p.x, p.y); g.rotate(dir);
    for (const [w, c0, c1] of [[1, `rgba(92, 72, 48, ${0.42 * f})`, `rgba(120, 98, 68, ${0.3 * f})`], [0.5, `rgba(255, 255, 255, ${0.75 * f})`, `rgba(${q.rgb}, ${0.4 * f})`]] as const) { const c = g.createLinearGradient(0, 0, len, 0); c.addColorStop(0, c0); c.addColorStop(0.6, c1); c.addColorStop(1, "rgba(150, 130, 96, 0)"); g.fillStyle = c; g.beginPath(); g.moveTo(0, -R * 0.14 * w); g.lineTo(len * 0.9, -len * wide * w); g.quadraticCurveTo(len * 1.14, 0, len * 0.9, len * wide * w); g.lineTo(0, R * 0.14 * w); g.closePath(); g.fill(); }
    for (let i = 0; i < (q.lite ? 7 : last ? 20 : 8); i++) { const v = 0.22 + 0.78 * rnd(i + seed + 1), x = len * v, y = (rnd(i + seed + 6) - 0.5) * 1.7 * wide * x; puff(g, x, y, R * (0.13 + 0.3 * o * v) * (0.7 + 0.6 * rnd(i + seed + 8)), i % 3 ? DUST : "164, 144, 110", 0.8 * f * min(1, k * 9), i + seed, 0.1 + 0.8 * k, -dir * 0.5 + (rnd(i) - 0.5)); }
    for (let i = 0; i < (q.lite ? 6 : last ? 20 : 8); i++) { const a = (rnd(i + seed) - 0.5) * wide * 1.9, v = clamp(k * (1.2 + 0.9 * rnd(i + seed + 2))), x = len * (0.2 + 1.05 * v), l1 = R * (0.45 + 0.95 * rnd(i + seed + 5)) * (1 - v); g.save(); g.rotate(a); g.fillStyle = `rgba(40, 26, 18, ${0.62 * f})`; spindle(g, x - l1 - 2, x + 3, 2.9, 0.7); g.fillStyle = i % 3 ? "#ffffff" : `rgb(${q.rgb})`; g.globalAlpha = f; spindle(g, x - l1, x, 1.7, 0.7); g.restore(); }
    const hug = len * 0.62; for (const [lw, c1] of [[11, `rgba(46, 32, 22, ${0.34 * f})`], [6, `rgba(255, 255, 255, ${0.9 * f})`], [2.2, `rgba(${q.rgb}, ${0.9 * f})`]] as const) { g.strokeStyle = c1; g.lineCap = "round"; g.lineWidth = lw * (0.35 + 0.65 * f); g.beginPath(); g.ellipse(len - hug * 0.72, 0, hug * 0.8, hug, 0, -0.92, 0.92); g.stroke(); } // đầu sóng
    g.restore();
  });
  if (!last) return;
  const flat = atan2(q.to.y - q.from.y, q.to.x - q.from.x) || (dx < 0 ? PI : 0), gx = cos(flat), gy = sin(flat), L = R * 2, jag = Array.from({ length: 11 }, (_, i) => [(rnd(i + seed) - 0.5) * 5, 2.5 + 4.5 * rnd(i + seed + 20), 2.5 + 4.5 * rnd(i + seed + 40)]);
  S.add(go, 1350, (g, k) => { // đất bị cày thành rãnh dọc theo hướng đấm
    const on = 1 - (1 - clamp((k * 1350) / 150)) ** 2, f = 1 - soft((k - 0.6) / 0.4), n = 10, at = (i: number, w: number) => { const u = (i / n) * on, d = R * 0.25 + L * u, taper = (1 - (i / n) ** 1.6) * (0.9 + size * 0.75); return [q.to.x + gx * d - gy * w * taper, q.to.y + 1 + gy * d + gx * w * taper * 0.8] as const; }; g.save(); g.globalAlpha *= f;
    for (const [grow, c1, off] of [[1.55, "rgba(150, 128, 92, .75)", 0], [1, "#3a2a1c", 0], [0.5, "#1c130c", -0.6]] as const) { g.fillStyle = c1; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i, jag[i][0] - jag[i][1] * grow); if (i) g.lineTo(x, y + off); else g.moveTo(x, y + off); } for (let i = n; i >= 0; i--) { const [x, y] = at(i, jag[i][0] + jag[i][2] * grow); g.lineTo(x, y + off); } g.fill(); } g.restore();
  }, q.to.y - 2);
  for (let i = 0; i < (q.lite ? 4 : 8); i++) S.at(go + 14 + i * 20, () => { const d = R * 0.3 + (L * i) / 8; for (let j = 0; j < 2; j++) S.bit({ x: q.to.x + gx * d + (Math.random() - 0.5) * 12, y: q.to.y + gy * d + 3, vx: gx * (50 + Math.random() * 90) + (Math.random() - 0.5) * 50, vy: -26 - Math.random() * 54, g: 24, life: 0.6 + Math.random() * 0.45, r: 5 + Math.random() * 7 * size, rgb: DUST, shape: "khoi" }); });
  S.at(go, () => { for (let i = 0; i < (q.lite ? 6 : 15); i++) { const v = 150 + Math.random() * 330; S.bit({ x: q.to.x + (Math.random() - 0.5) * 18, y: q.to.y - 4, vx: dx * v + (Math.random() - 0.5) * 120, vy: -90 - Math.random() * 230, g: 900, life: 0.6 + Math.random() * 0.35, r: 2.5 + Math.random() * 4.5 * size, rgb: Math.random() < 0.5 ? "108, 90, 68" : "146, 126, 98", shape: "manh" }); } });
}
/** Người ra đòn đạp đất lấy đà: đất dưới chân rạn, bụi hất ngược ra sau */
function stomp(q: MotifCast, S: MotifStage, wait: number, side: number) { crack(q, S, wait, q.unit * 0.5, q.from); S.at(wait, () => { for (let i = 0; i < (q.lite ? 2 : 5); i++) S.bit({ x: q.from.x - side * 10, y: q.from.y + 2, vx: -side * (50 + Math.random() * 110), vy: -14 - Math.random() * 30, g: 20, life: 0.5 + Math.random() * 0.3, r: 5 + Math.random() * 6, rgb: DUST, shape: "khoi" }); }); }
