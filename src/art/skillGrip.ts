/**
 * Vuốt, miệng, thân người của chiêu thức: vuốt chộp lấy địch, tay áo thò tới giật đồ, hàm răng khép lại, cục thịt lăn. Nắm đấm, chưởng, nhiều tay ở skillPunch.ts.
 * Theo truyện: Hỏa Trảo, vuốt lửa khổng lồ như vuốt ưng (ch. 314) · U Quỷ Trảo, bóng vuốt xanh khổng lồ từ trên với xuống vơ lấy (ch. 446) · Cổn Nhục cuộn thành cục thịt lăn, Cổn Đao Nhục bọc thêm đao khí đen nhạt (ch. 300).
 * Bàn tay trộm, miệng nuốt suy từ tên Cổ. Cỡ, nhịp TỰ CHẾ.
 */
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import { piece, type Dye, type PieceId } from "./pieceSheet";
import { TAU, axis, clamp, mix, put, rnd, soft, spindle, spring, sprayer, type G, type P } from "./skillKit";
import { GRAND_TIME, castClawDown, gatherClaw } from "./skillGrand";
import { MAW_TIME, castMaw, gatherMaw, isMaw, type Maw } from "./skillMaw";
import type { MotifCast, MotifStage } from "./skillMotif";
import { PUNCH_TIME, castPunch, gatherPunch, guise, impact, sideOf, standFor, type Punch } from "./skillPunch";
import { RIVER_TIME, castRiver, gatherRiver, isRiver, type River } from "./skillRiver";

const { sin, cos, PI, min, max, atan2, abs } = Math;
/** dam, chuong, nui, tay: xem Punch · chop: vuốt bay tới rồi khép lại · vo: vuốt từ trên trời với xuống · trom: tay thò tới giật rồi thu về · lan: cục thịt lăn · nuot, gam, doat: skillMaw · latsong, damcan: skillRiver */
type Act = Punch["act"] | "chop" | "vo" | "trom" | "lan" | Maw | River;
interface Grip { act: Act; c?: string; how?: Dye; open?: PieceId; shut?: PieceId; n?: number }
/** Chiêu này là loại tay gì. null: không thuộc nhóm này */
export function gripOf(F: SkillForm | undefined, path: PathId | null): Grip | null {
  if (!F) return null; const v = (F.v ?? "").split(" "), is = (w: string) => v.includes(w);
  if (F.f === "lan") return { act: "lan" };
  if (F.f === "quyen") { const n = v.find((w) => /^tay\d$/.test(w)); return n ? { act: "tay", c: F.c, n: Number(n[3]) } : is("troi") ? { act: "nui", c: F.c, how: "hon" } : path === "thau" ? { act: "trom" } : is("chuong") ? { act: "chuong", c: F.c, how: is("bay") ? "hon" : "doi" } : { act: "dam", c: F.c, how: is("bay") ? "hon" : "doi", n: F.n }; }
  if (F.f === "dong") return is("lat") ? { act: "latsong" } : is("can") ? { act: "damcan" } : null;
  if (F.f !== "trao") return null;
  return path === "thau" ? { act: is("doat") ? "doat" : "trom" } : path === "thuc" ? { act: is("gam") ? "gam" : "nuot" } : is("troi") ? { act: "vo", c: F.c, how: "hon", open: "ma-mo", shut: "ma-nam" } : is("lua") ? { act: "chop", open: "vuot-lua-mo", shut: "vuot-lua-nam" } : is("go") ? { act: "chop", c: "#7d8f3a", how: "doi", open: "ma-mo", shut: "ma-nam" } : null;
}
const TIME: Record<Act, { gather: number; land: number; hold: number }> = { // mili giây (số tự đặt)
  ...PUNCH_TIME, ...MAW_TIME, ...RIVER_TIME, chop: { gather: 950, land: 560, hold: 1550 }, vo: GRAND_TIME.vo,
  trom: { gather: 700, land: 480, hold: 1350 }, lan: { gather: 900, land: 620, hold: 1500 },
};
export const gripTime = (F: SkillForm | undefined, path: PathId | null) => TIME[gripOf(F, path)!.act];

let held: { stop: boolean } | null = null;
const chest = (q: MotifCast): P => ({ x: q.from.x, y: q.from.y - 46 }), isPunch = (s: Grip): s is Grip & Punch => s.act === "dam" || s.act === "chuong" || s.act === "nui" || s.act === "tay";
/** Bàn tay đặt theo hướng `ang`: khớp cổ tay ở (x, y), ngón chỉ theo `ang`; đánh sang trái thì lật lại cho khỏi lộn ngược */
function hand(g: G, id: PieceId, x: number, y: number, ang: number, L: number, a: number, s: Grip, squash = 1) { const m = axis(id), k = L / max(40, m.len), flip = cos(ang) < -0.01 ? -1 : 1; put(g, id, x, y, id === "chuong" ? ang : ang - m.ang * flip, k, k * flip * squash, a, s.c, s.how); } // chưởng thì ngón luôn chĩa lên, lòng bàn tay đẩy tới
export function gatherGrip(q: MotifCast, S: MotifStage, ms: number, path: PathId | null) {
  if (held) held.stop = true; const me = (held = { stop: false }), s = gripOf(q.form, path)!, U = q.unit, hold = 260, life = ms + hold, side = sideOf(q), b = chest(q), size = min(4.6, q.form?.s ?? 1.6), aim = atan2(q.to.y - 24 - b.y, q.to.x - b.x);
  const on = (f: (g: G, t: number, u: number, a: number) => void, y?: number) => S.add(0, life, (g, k) => { if (!me.stop) f(g, k * life, clamp((k * life) / ms), clamp((life - k * life) / 90)); }, y);
  if (isPunch(s)) return gatherPunch(q, S, ms, s, () => me.stop);
  if (s.act === "vo") return gatherClaw(q, S, ms); if (isMaw(s.act)) return gatherMaw(s.act, q, S, ms); if (isRiver(s.act)) return gatherRiver(s.act, q, S, ms);
  if (s.act === "lan") return on((g, t, u, a) => { const z = spring(u * 1.3), r = U * 0.95 * z; ball(g, q, { x: b.x - side * U * 0.1, y: q.from.y - r * 0.86 }, r, side * (t / 700) * u * TAU * 0.6, t, a * soft(u * 2.5)); });
  S.pose(0, life, "thu");
  if (s.act === "trom") { const st = standFor(q, S, 1.5); S.pose(0, life, "vuot"); S.body(0, life, (k) => (me.stop ? {} : guise(st, 0, soft(((k * life) / ms) * 1.5)))); return on((g, _, u, a) => { const p = S.palm(); S.glow(g, p.x, p.y, U * 0.5 * u, q.rgb, 0.5 * a); }, q.from.y + 1); } // rình sẵn, bàn tay để hờ
  // vuốt: lửa, dây gai bọc lấy bàn tay đang giơ trước mặt rồi thành hình vuốt
  S.pose(ms * 0.4, life, "vuot"); S.bare(ms * 0.36, life); // vuốt mọc thay cánh tay trước
  const L = U * (0.75 + size * 0.42), p0 = { x: q.from.x + side * 12, y: q.from.y - 58 }, tilt = aim;
  on((g, t, u, a) => { const z = spring(clamp(u * 1.25)), l = L * 0.62 * (0.55 + 0.45 * z), p = { x: p0.x, y: p0.y + 2 * sin(t / 200) }; S.glow(g, p.x + cos(tilt) * l * 0.4, p.y + sin(tilt) * l * 0.4, l * 0.75 * u, q.rgb, 0.45 * a); g.save(); g.lineCap = "round"; for (let i = 0; i < (q.lite ? 6 : 12); i++) { const w = (t / 620 + rnd(i)) % 1, an = rnd(i + 4) * TAU, r = l * (1.1 - w), x = p.x + cos(tilt) * l * 0.45, y = p.y + sin(tilt) * l * 0.45; g.strokeStyle = `rgba(${q.rgb}, ${0.6 * sin(PI * w) * a * (1 - u * 0.5)})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + cos(an) * r, y + sin(an) * r); g.lineTo(x + cos(an) * r * 0.72, y + sin(an) * r * 0.72); g.stroke(); } g.restore(); hand(g, s.open!, p.x, p.y, tilt, l, a * soft(u * 1.7) * (s.how === "hon" ? 0.9 : 1), s); }, q.from.y + 1);
}

export function castGrip(q: MotifCast, S: MotifStage, path: PathId | null) {
  const cold = !held; if (held) held.stop = true; held = null;
  const s = gripOf(q.form, path)!, T = TIME[s.act], U = q.unit, side = sideOf(q), b = chest(q), body = { x: q.to.x, y: q.to.y - 24 }, spray = sprayer(q, S), aim = atan2(body.y - b.y, body.x - b.x), size = min(4.6, q.form?.s ?? 1.6), land = T.land, life = T.hold + 200, seen = (t: number) => (cold ? clamp(t / 180) : 1);
  if (s.act === "vo") return castClawDown(q, S); if (isMaw(s.act)) return castMaw(s.act, q, S); if (isRiver(s.act)) return castRiver(s.act, q, S);
  if (isPunch(s)) return castPunch(q, S, s, seen); if (q.big) S.dusk(0.42, life);
  if (s.act === "lan") { // lăn qua người địch, đá văng tung, cán đi cán lại
    S.body(0, life, (k) => ({ a: soft((k - 0.84) / 0.12) })); // người đang ở trong cục thịt
    const blade = !!q.form?.v?.includes("dao"), over = U * 1.5, pos = (t: number) => { const u = clamp(t / land), w = clamp((t - land) / 520); return mix(q.from.x, q.to.x, u ** 1.4) + side * over * sin(w * PI * 0.5) ; }, r = U * 0.95; S.add(0, life, (g, k) => { const t = k * life, x = pos(t), y = mix(q.from.y, q.to.y + 3, clamp(t / land)) - r * 0.86 - abs(sin(t / 95)) * 5, f = (1 - soft((t - T.hold + 260) / 300)) * seen(t); ball(g, q, { x, y }, r, ((x - q.from.x) / r) * 1.05, t, f); if (Math.random() < 0.8 && f > 0.4) S.bit({ x: x - side * r * 0.5, y: y + r * 0.85, vx: -side * (40 + Math.random() * 90), vy: -60 - Math.random() * 90, g: 700, life: 0.6, r: 4 + Math.random() * 4, rgb: Math.random() < 0.5 ? "146, 128, 104" : "206, 190, 158", shape: Math.random() < 0.5 ? "manh" : "khoi" }); }, max(q.from.y, q.to.y) + 3);
    S.hit(body, land, true); S.quake(q.to, land, U * 1.8); impact(q, S, body, land, 0.9, aim, true); spray(q.to, land, 20, { rgb: "130, 112, 90", shape: "manh", g: 860, life: 0.8, r: 8 }, 330, 0.9); if (blade) for (let i = 0; i < 4; i++) S.hit(body, land + 90 + i * 90, false); return;
  }
  if (s.act === "trom") { // nhoài người thò tay tới, chộp lấy một đốm sáng trong người địch rồi giật về
    const st = standFor(q, S, 1.5), back = 560, end = land + back, out = (t: number) => (t < land ? soft((t - land * 0.35) / (land * 0.65)) : 1 - soft((t - land - 120) / (back - 200))), stay = (t: number) => 1 - soft((t - end + 120) / 200), goal = { x: body.x - side * U * 0.15, y: st.hit.y + 6 }; S.pose(0, land * 0.4, "vuot"); S.pose(land * 0.4, land * 0.6 + 140, "nem"); S.pose(land + 140, back - 180, "keo"); S.pose(end - 40, 500, "thu"); S.body(0, end + 90, (k) => guise(st, out(k * (end + 90)), stay(k * (end + 90))));
    S.reach(land * 0.3, land * 0.7 + 340, (k) => ({ to: goal, much: out(land * 0.3 + k * (land * 0.7 + 340)) })); // tay thật vươn tới tận người địch
    S.add(land - 20, end + 110 - land, (g, k) => { const p = S.palm(), a = 1 - soft((k - 0.86) / 0.14); S.glow(g, p.x, p.y, U * 0.5, q.rgb, 0.8 * a); S.glow(g, p.x, p.y, U * 0.2, "255, 255, 255", a); }, max(q.from.y, q.to.y) + 2);
    S.hit(body, land, true); S.shove(q.to, side > 0 ? PI : 0, 9, land, 40); spray(body, land, 12, { rgb: q.rgb, shape: "tia", life: 0.35, r: 2.6 }, 380, 0.1); spray(() => S.palm(), end - 100, 10, { rgb: q.rgb, shape: "dom", g: -60, life: 0.7, r: 3 }, 90, 0.4); return;
  }
  // vuốt mở bay tới, khép lại quanh địch rồi siết
  S.pose(0, land * 0.5, "vuot"); S.bare(0, land * 0.5 - 60); S.pose(land * 0.5, land * 0.5 + 60, "nem"); S.pose(land + 60, 580, "keo"); /* phóng vuốt đi rồi nắm tay siết lại */ const L = U * (0.75 + size * 0.42), from = { x: q.from.x + side * 12, y: q.from.y - 58 }, goal = { x: body.x - cos(aim) * L * 0.7, y: body.y - sin(aim) * L * 0.7 }, squeeze = 640, fiery = s.open === "vuot-lua-mo"; S.add(0, life, (g, k) => {
    const t = k * life, u = clamp(t / land), e = u ** 1.35, shake = t > land && t < land + squeeze ? sin(t / 13) * 1.8 : 0, x = mix(from.x, goal.x, e) + shake, y = mix(from.y, goal.y, e), f = (1 - soft((t - land - squeeze) / 260)) * seen(t), shut = t > land - 50;
    if (!q.lite && u < 1) for (let j = 3; j > 0; j--) { const z = max(0, u - j * 0.05) ** 1.35; hand(g, s.open!, mix(from.x, goal.x, z), mix(from.y, goal.y, z), aim, L, 0.16 * f, s); } S.glow(g, x + cos(aim) * L * 0.6, y + sin(aim) * L * 0.6, L * 0.6, q.rgb, 0.4 * f); hand(g, shut ? s.shut! : s.open!, x, y, aim, L * (shut ? 0.82 : 1), f, s);
    if (fiery && Math.random() < 0.8 && f > 0.4) S.bit({ x: x + cos(aim) * L * Math.random(), y: y + sin(aim) * L * Math.random(), vx: 0, vy: -50, g: -130, life: 0.5, r: 9, rgb: Math.random() < 0.5 ? "255, 128, 34" : "255, 206, 96", shape: "khoi" }); }, q.to.y + 2);
  S.hit(body, land, false); S.hit(body, land + 330, false); S.hit(body, land + squeeze, true); impact(q, S, body, land, 0.6, aim); impact(q, S, body, land + squeeze, 0.95, aim); S.quake(q.to, land + squeeze, U * 1.7); if (fiery) { S.more("bienlua", land + 60, 0.7); spray(body, land + squeeze, 18, { rgb: "255, 170, 60", shape: "dom", g: 500, life: 0.8, r: 4 }, 360, 0.8); }
}
/** Cục thịt lăn; có đao khí thì bọc thêm các lưỡi đen nhạt quay theo */
function ball(g: G, q: MotifCast, p: P, r: number, turn: number, t: number, a: number) {
  const m = piece("cuc-thit"); if (!m) return; const k = (r * 2.06) / m.w; g.save(); g.globalAlpha *= a; g.translate(p.x, p.y);
  if (q.form?.v?.includes("dao")) for (let i = 0; i < 7; i++) { g.save(); g.rotate(turn * 1.3 + (i / 7) * TAU); g.translate(0, -r * (1.04 + 0.06 * sin(t / 40 + i))); g.fillStyle = "rgba(34, 36, 48, .82)"; spindle(g, -r * 0.75, r * 0.85, r * 0.2, 0.55); g.fillStyle = "rgba(196, 204, 222, .85)"; spindle(g, -r * 0.6, r * 0.8, r * 0.07, 0.55); g.restore(); }
  g.rotate(turn); g.scale(k, k); g.drawImage(m.el, -m.j[0], -m.j[1]); g.restore();
}
