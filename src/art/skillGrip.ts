/**
 * Vuốt, miệng, thân người của chiêu thức: vuốt chộp lấy địch, tay áo thò tới giật đồ, hàm răng khép lại, cục thịt lăn. Nắm đấm, chưởng, nhiều tay ở skillPunch.ts.
 * Theo truyện: Hỏa Trảo, vuốt lửa khổng lồ như vuốt ưng (ch. 314) · U Quỷ Trảo, bóng vuốt xanh khổng lồ từ trên với xuống vơ lấy (ch. 446) · Cổn Nhục cuộn thành cục thịt lăn, Cổn Đao Nhục bọc thêm đao khí đen nhạt (ch. 300).
 * Bàn tay trộm, miệng nuốt suy từ tên Cổ. Cỡ, nhịp TỰ CHẾ.
 */
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import { piece, type Dye, type PieceId } from "./pieceSheet";
import { TAU, axis, clamp, hump, mix, put, rnd, soft, spindle, spring, sprayer, type G, type P } from "./skillKit";
import type { MotifCast, MotifStage } from "./skillMotif";
import { PUNCH_TIME, castPunch, gatherPunch, guise, impact, shoulderAt, sideOf, sleeve, standFor, type Punch } from "./skillPunch";

const { sin, cos, PI, min, max, atan2, abs } = Math;
/** dam, chuong, nui, tay: xem Punch · chop: vuốt bay tới rồi khép lại · vo: vuốt từ trên trời với xuống · trom: tay thò tới giật rồi thu về · nuot: hai hàm khép lại · lan: cục thịt lăn */
type Act = Punch["act"] | "chop" | "vo" | "trom" | "nuot" | "lan";
interface Grip { act: Act; c?: string; how?: Dye; open?: PieceId; shut?: PieceId; n?: number }
/** Chiêu này là loại tay gì. null: không thuộc nhóm này */
export function gripOf(F: SkillForm | undefined, path: PathId | null): Grip | null {
  if (!F) return null; const v = (F.v ?? "").split(" "), is = (w: string) => v.includes(w);
  if (F.f === "lan") return { act: "lan" };
  if (F.f === "quyen") { const n = v.find((w) => /^tay\d$/.test(w)); return n ? { act: "tay", c: F.c, n: Number(n[3]) } : is("troi") ? { act: "nui", c: F.c, how: "hon" } : path === "thau" ? { act: "trom" } : is("chuong") ? { act: "chuong", c: F.c, how: is("bay") ? "hon" : "doi" } : { act: "dam", c: F.c, how: is("bay") ? "hon" : "doi", n: F.n }; }
  if (F.f !== "trao") return null;
  return path === "thau" ? { act: "trom" } : path === "thuc" ? { act: "nuot" } : is("troi") ? { act: "vo", c: F.c, how: "hon", open: "ma-mo", shut: "ma-nam" } : is("lua") ? { act: "chop", open: "vuot-lua-mo", shut: "vuot-lua-nam" } : is("go") ? { act: "chop", c: "#7d8f3a", how: "doi", open: "ma-mo", shut: "ma-nam" } : null;
}
const TIME: Record<Act, { gather: number; land: number; hold: number }> = { // mili giây (số tự đặt)
  ...PUNCH_TIME, chop: { gather: 950, land: 560, hold: 1550 }, vo: { gather: 1100, land: 620, hold: 1750 },
  trom: { gather: 700, land: 480, hold: 1350 }, nuot: { gather: 850, land: 520, hold: 1500 }, lan: { gather: 900, land: 620, hold: 1500 },
};
export const gripTime = (F: SkillForm | undefined, path: PathId | null) => TIME[gripOf(F, path)!.act];

let held: { stop: boolean } | null = null;
const chest = (q: MotifCast): P => ({ x: q.from.x, y: q.from.y - 46 }), isPunch = (s: Grip): s is Grip & Punch => s.act === "dam" || s.act === "chuong" || s.act === "nui" || s.act === "tay";
const CLOTH = "#5b4680"; // tay áo của bàn tay trộm, cùng màu với cổ tay áo trong tranh
/** Bàn tay đặt theo hướng `ang`: khớp cổ tay ở (x, y), ngón chỉ theo `ang`; đánh sang trái thì lật lại cho khỏi lộn ngược */
function hand(g: G, id: PieceId, x: number, y: number, ang: number, L: number, a: number, s: Grip, squash = 1) { const m = axis(id), k = L / max(40, m.len), flip = cos(ang) < -0.01 ? -1 : 1; put(g, id, x, y, id === "chuong" ? ang : ang - m.ang * flip, k, k * flip * squash, a, s.c, s.how); } // chưởng thì ngón luôn chĩa lên, lòng bàn tay đẩy tới
export function gatherGrip(q: MotifCast, S: MotifStage, ms: number, path: PathId | null) {
  if (held) held.stop = true; const me = (held = { stop: false }), s = gripOf(q.form, path)!, U = q.unit, hold = 260, life = ms + hold, side = sideOf(q), b = chest(q), size = min(4.6, q.form?.s ?? 1.6), aim = atan2(q.to.y - 24 - b.y, q.to.x - b.x);
  const on = (f: (g: G, t: number, u: number, a: number) => void, y?: number) => S.add(0, life, (g, k) => { if (!me.stop) f(g, k * life, clamp((k * life) / ms), clamp((life - k * life) / 90)); }, y);
  if (isPunch(s)) return gatherPunch(q, S, ms, s, () => me.stop);
  if (s.act === "lan") return on((g, t, u, a) => { const z = spring(u * 1.3), r = U * 0.95 * z; ball(g, q, { x: b.x - side * U * 0.1, y: q.from.y - r * 0.86 }, r, side * (t / 700) * u * TAU * 0.6, t, a * soft(u * 2.5)); });
  S.pose(0, life, s.act === "nuot" ? "tu" : s.act === "vo" ? "troi" : "thu");
  if (s.act === "nuot") return on((g, t, u, a) => { S.glow(g, b.x, b.y - U * 0.6, U * 0.9 * u, "120, 20, 30", 0.6 * a); jaws(g, { x: b.x + side * U * 0.3, y: b.y - U * 0.55 }, U * (0.5 + 0.5 * spring(u)), 0.35 + 0.65 * soft(u) + 0.08 * sin(t / 90), a * soft(u * 2)); });
  if (s.act === "trom") { const st = standFor(q, S, 1.5); S.body(0, life, (k) => (me.stop ? {} : guise(st, 0, soft(((k * life) / ms) * 1.5)))); return on((g, _, u, a) => { const z = guise(st, 0, soft(u * 1.5)), o = shoulderAt(q, st, z, 0), f = { x: o.x + side * U * 0.3, y: o.y + U * 0.1 }, r = sleeve(g, o, f, U * 0.62, side, a * soft(u * 2), CLOTH); hand(g, "trom-nam", r.end.x, r.end.y, r.ang, U * 0.3, a * soft(u * 2), s); S.glow(g, f.x + side * 8, f.y, U * 0.5 * u, q.rgb, 0.45 * a); }, q.from.y + 1); }
  // vuốt: lửa, khí quỷ bọc lấy bàn tay đang giơ trước mặt rồi thành hình vuốt; vuốt từ trời thì tụ trên cao
  const L = U * (0.75 + size * 0.42), sky = s.act === "vo", tip = S.stand("vuot").tip, p0 = sky ? { x: b.x - side * U * 0.6, y: b.y - U * 1.35 } : { x: q.from.x + side * 12, y: q.from.y - 58 }, tilt = sky ? -PI / 2 + side * 0.5 : aim; void tip;
  on((g, t, u, a) => { const z = spring(clamp(u * 1.25)), l = L * (sky ? 1 : 0.62) * (0.55 + 0.45 * z), p = { x: p0.x, y: p0.y + 2 * sin(t / 200) }; S.glow(g, p.x + cos(tilt) * l * 0.4, p.y + sin(tilt) * l * 0.4, l * 0.75 * u, q.rgb, 0.45 * a); g.save(); g.lineCap = "round"; for (let i = 0; i < (q.lite ? 6 : 12); i++) { const w = (t / 620 + rnd(i)) % 1, an = rnd(i + 4) * TAU, r = l * (1.1 - w), x = p.x + cos(tilt) * l * 0.45, y = p.y + sin(tilt) * l * 0.45; g.strokeStyle = `rgba(${q.rgb}, ${0.6 * sin(PI * w) * a * (1 - u * 0.5)})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + cos(an) * r, y + sin(an) * r); g.lineTo(x + cos(an) * r * 0.72, y + sin(an) * r * 0.72); g.stroke(); } g.restore(); hand(g, s.open!, p.x, p.y, tilt, l, a * soft(u * 1.7) * (s.how === "hon" ? 0.9 : 1), s); }, sky ? q.from.y - 1 : q.from.y + 1);
}

export function castGrip(q: MotifCast, S: MotifStage, path: PathId | null) {
  const cold = !held; if (held) held.stop = true; held = null;
  const s = gripOf(q.form, path)!, T = TIME[s.act], U = q.unit, side = sideOf(q), b = chest(q), body = { x: q.to.x, y: q.to.y - 24 }, spray = sprayer(q, S), aim = atan2(body.y - b.y, body.x - b.x), size = min(4.6, q.form?.s ?? 1.6), land = T.land, life = T.hold + 200, seen = (t: number) => (cold ? clamp(t / 180) : 1);
  if (isPunch(s)) return castPunch(q, S, s, seen); if (q.big) S.dusk(0.42, life);
  if (s.act === "lan") { // lăn qua người địch, đá văng tung, cán đi cán lại
    S.body(0, life, (k) => ({ a: soft((k - 0.84) / 0.12) })); // người đang ở trong cục thịt
    const blade = !!q.form?.v?.includes("dao"), over = U * 1.5, pos = (t: number) => { const u = clamp(t / land), w = clamp((t - land) / 520); return mix(q.from.x, q.to.x, u ** 1.4) + side * over * sin(w * PI * 0.5) ; }, r = U * 0.95; S.add(0, life, (g, k) => { const t = k * life, x = pos(t), y = mix(q.from.y, q.to.y + 3, clamp(t / land)) - r * 0.86 - abs(sin(t / 95)) * 5, f = (1 - soft((t - T.hold + 260) / 300)) * seen(t); ball(g, q, { x, y }, r, ((x - q.from.x) / r) * 1.05, t, f); if (Math.random() < 0.8 && f > 0.4) S.bit({ x: x - side * r * 0.5, y: y + r * 0.85, vx: -side * (40 + Math.random() * 90), vy: -60 - Math.random() * 90, g: 700, life: 0.6, r: 4 + Math.random() * 4, rgb: Math.random() < 0.5 ? "146, 128, 104" : "206, 190, 158", shape: Math.random() < 0.5 ? "manh" : "khoi" }); }, max(q.from.y, q.to.y) + 3);
    S.hit(body, land, true); S.quake(q.to, land, U * 1.8); impact(q, S, body, land, 0.9, aim, true); spray(q.to, land, 20, { rgb: "130, 112, 90", shape: "manh", g: 860, life: 0.8, r: 8 }, 330, 0.9); if (blade) for (let i = 0; i < 4; i++) S.hit(body, land + 90 + i * 90, false); return;
  }
  if (s.act === "nuot") { S.pose(0, land - 90, "tu"); S.pose(land - 90, 760, "vuot"); // hai hàm ngoác quanh địch rồi sập lại hai lần
    const bite = [land, land + 420]; S.add(0, life, (g, k) => { const t = k * life, u = soft(t / (land * 0.7)), p = { x: mix(b.x + side * U * 0.3, body.x, u), y: mix(b.y - U * 0.55, body.y - 4, u) }, gape = t < land ? mix(1, 1.35, u) * (1 - soft((t - land + 90) / 90)) : max(0, hump(t, land + 60, bite[1])) , f = (1 - soft((t - bite[1] - 260) / 300)) * seen(t); jaws(g, p, U * mix(1, 1.5, u), gape, f); S.glow(g, p.x, p.y, U * 0.8, "150, 20, 30", 0.3 * f); }, q.to.y + 2);
    bite.forEach((w, i) => { S.hit(body, w, i === 1); spray(body, w, i ? 22 : 12, { rgb: "176, 20, 30", shape: "dom", g: 760, life: 0.7, r: 4.5 }, 340, 0.6); }); S.quake(q.to, bite[1], U * 1.4); return;
  }
  if (s.act === "trom") { // nhoài người thò tay tới, chộp lấy một đốm sáng trong người địch rồi giật về
    const st = standFor(q, S, 1.5), back = 560, end = land + back, out = (t: number) => (t < land ? soft((t - land * 0.35) / (land * 0.65)) : 1 - soft((t - land - 120) / (back - 200))), stay = (t: number) => 1 - soft((t - end + 120) / 200); S.pose(0, land * 0.5, "thu"); S.pose(land * 0.5, land * 0.5 + 200, "nem"); S.pose(land + 200, 500, "thu"); S.body(0, end + 90, (k) => guise(st, out(k * (end + 90)), stay(k * (end + 90))));
    S.add(0, end + 90, (g, k) => { const t = k * (end + 90), e = out(t), z = guise(st, e, stay(t)), o = shoulderAt(q, st, z, e), rest = { x: o.x + side * U * 0.3, y: o.y + U * 0.1 }, goal = { x: body.x - side * U * 0.3, y: st.hit.y + 6 }, f = { x: mix(rest.x, goal.x, e), y: mix(rest.y, goal.y, e) - sin(PI * e) * U * 0.05 }, a = (1 - soft((t - end + 60) / 150)) * seen(t), r = sleeve(g, o, f, max(U * 0.62, st.L * 1.04), side, a, CLOTH); hand(g, t < land - 20 ? "trom-mo" : "trom-nam", r.end.x, r.end.y, r.ang, U * (t < land - 20 ? 0.38 : 0.3), a, s); if (t > land - 20) { const p = { x: r.end.x + cos(r.ang) * U * 0.24, y: r.end.y + sin(r.ang) * U * 0.24 }; S.glow(g, p.x, p.y, U * 0.5, q.rgb, 0.8 * a); S.glow(g, p.x, p.y, U * 0.2, "255, 255, 255", a); } }, max(q.from.y, q.to.y) + 2);
    S.hit(body, land, true); S.shove(q.to, side > 0 ? PI : 0, 9, land, 40); spray(body, land, 12, { rgb: q.rgb, shape: "tia", life: 0.35, r: 2.6 }, 380, 0.1); spray(() => ({ x: q.from.x + side * 20, y: q.from.y - 52 }), end - 100, 10, { rgb: q.rgb, shape: "dom", g: -60, life: 0.7, r: 3 }, 90, 0.4); return;
  }
  if (s.act === "chop" || s.act === "vo") { S.pose(0, land * 0.55, s.act === "vo" ? "troi" : "thu"); S.pose(land * 0.55, land * 0.45 + 700, "vuot"); // vuốt mở bay tới, khép lại quanh địch, siết và nhấc lên
    const sky = s.act === "vo", L = U * (sky ? 2.9 : 0.75 + size * 0.42), from = sky ? { x: b.x - side * U * 0.6, y: b.y - U * 1.35 } : { x: q.from.x + side * 12, y: q.from.y - 58 }, dive = sky ? PI / 2 - side * 0.42 : aim, a0 = sky ? -PI / 2 + side * 0.5 : aim, squeeze = 640; S.add(0, life, (g, k) => {
      const t = k * life, u = clamp(t / land), e = sky ? soft(u) : u ** 1.35, an = sky ? a0 + (dive - a0 + (side < 0 ? 0 : 0)) * soft(u * 1.25) : aim, reach = L * (sky ? 0.8 : 0.7), goal = { x: body.x - cos(dive) * reach, y: body.y - sin(dive) * reach }, up = sky ? soft((t - land - 120) / squeeze) * U * 0.5 : 0, shake = t > land && t < land + squeeze ? sin(t / 13) * 1.8 : 0, x = mix(from.x, goal.x, e) + shake, y = mix(from.y, goal.y, e) - (sky ? sin(PI * u) * U * 1.1 : 0) - up, f = (1 - soft((t - land - squeeze) / 260)) * seen(t), shut = t > land - 50;
      if (!q.lite && u < 1) for (let j = 3; j > 0; j--) { const v = max(0, u - j * 0.05), z = sky ? soft(v) : v ** 1.35; hand(g, s.open!, mix(from.x, goal.x, z), mix(from.y, goal.y, z) - (sky ? sin(PI * v) * U * 1.1 : 0), sky ? a0 + (dive - a0) * soft(v * 1.25) : aim, L, 0.16 * f, s); } S.glow(g, x + cos(an) * L * 0.6, y + sin(an) * L * 0.6, L * 0.6, q.rgb, 0.4 * f); hand(g, shut ? s.shut! : s.open!, x, y, an, L * (shut ? 0.82 : 1), f, s);
      if (s.open === "vuot-lua-mo" && Math.random() < 0.8 && f > 0.4) S.bit({ x: x + cos(an) * L * Math.random(), y: y + sin(an) * L * Math.random(), vx: 0, vy: -50, g: -130, life: 0.5, r: 9, rgb: Math.random() < 0.5 ? "255, 128, 34" : "255, 206, 96", shape: "khoi" }); }, q.to.y + 2);
    S.hit(body, land, false); S.hit(body, land + 330, false); S.hit(body, land + squeeze, true); impact(q, S, body, land, 0.6, aim); impact(q, S, body, land + squeeze, 0.95, aim); S.quake(q.to, land + squeeze, U * 1.7); if (s.open === "vuot-lua-mo") { S.more("bienlua", land + 60, 0.7); spray(body, land + squeeze, 18, { rgb: "255, 170, 60", shape: "dom", g: 500, life: 0.8, r: 4 }, 360, 0.8); } if (sky) S.add(land, 900, (g, k) => { g.save(); g.translate(q.to.x, q.to.y); g.scale(1, q.squash); g.globalAlpha *= 1 - k; g.fillStyle = "rgba(12, 34, 18, .55)"; g.beginPath(); g.arc(0, 0, U * 1.1 * soft(k * 3), 0, TAU); g.fill(); g.restore(); }, q.to.y - 1); return;
  }
}
/** Hai hàm răng quanh `p`. `gape`: 0 khép, 1 ngoác hết cỡ */
function jaws(g: G, p: P, w: number, gape: number, a: number) { const m = piece("ham-tren"); if (!m) return; const k = (w * 1.5) / m.w, d = w * 0.62 * gape; put(g, "ham-tren", p.x, p.y - d - w * 0.12, 0, k, undefined, a); put(g, "ham-duoi", p.x, p.y + d * 0.8 + w * 0.12, 0, k, undefined, a); }
/** Cục thịt lăn; có đao khí thì bọc thêm các lưỡi đen nhạt quay theo */
function ball(g: G, q: MotifCast, p: P, r: number, turn: number, t: number, a: number) {
  const m = piece("cuc-thit"); if (!m) return; const k = (r * 2.06) / m.w; g.save(); g.globalAlpha *= a; g.translate(p.x, p.y);
  if (q.form?.v?.includes("dao")) for (let i = 0; i < 7; i++) { g.save(); g.rotate(turn * 1.3 + (i / 7) * TAU); g.translate(0, -r * (1.04 + 0.06 * sin(t / 40 + i))); g.fillStyle = "rgba(34, 36, 48, .82)"; spindle(g, -r * 0.75, r * 0.85, r * 0.2, 0.55); g.fillStyle = "rgba(196, 204, 222, .85)"; spindle(g, -r * 0.6, r * 0.8, r * 0.07, 0.55); g.restore(); }
  g.rotate(turn); g.scale(k, k); g.drawImage(m.el, -m.j[0], -m.j[1]); g.restore();
}
