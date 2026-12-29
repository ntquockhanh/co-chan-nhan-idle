/**
 * Bầy đàn của chiêu thức: dơi, ong, kiến, chuột. Mỗi con bay một đường riêng, vỗ cánh lệch nhịp, tụ quanh người rồi ập vào địch.
 * Theo truyện: Đao Sí Huyết Bức, dơi máu tai dài, hai đôi cánh, mép cánh sắc như thép (ch. 183) · Cuồng Châm Phong, ong kim đi cả bầy, xuyên được hộ thể (ch. 208) ·
 * Thực Kim Phi Nghĩ, hơn trăm con kiến bay bám nhau thành cầu vàng trắng (ch. 353) · Thử Ôn, đàn chuột tự nổ rồi bốc khói độc vàng. Số con, đường bay, nhịp TỰ CHẾ.
 */
import type { SkillForm } from "../data/skillForms";
import { piece, type PieceId } from "./pieceSheet";
import { TAU, clamp, mix, put, rnd, soft, spindle, sprayer, type G, type P } from "./skillKit";
import type { MotifCast, MotifStage } from "./skillMotif";

const { sin, cos, PI, min, max, atan2, hypot, floor } = Math;
type Kind = "doi" | "ong" | "kien" | "chuot";
/** n: mấy con · size: thân dài mấy ô · beat: nhịp vỗ hoặc nhịp chân mỗi giây */
const FLOCK: Record<Kind, { n: number; size: number; beat: number; gather: number; land: number; hold: number }> = {
  doi: { n: 7, size: 0.62, beat: 4.2, gather: 950, land: 560, hold: 1750 }, ong: { n: 18, size: 0.52, beat: 19, gather: 850, land: 560, hold: 1700 },
  kien: { n: 26, size: 0.42, beat: 21, gather: 950, land: 640, hold: 1800 }, chuot: { n: 22, size: 0.62, beat: 7, gather: 900, land: 760, hold: 2100 },
};
export function flockOf(F: SkillForm | undefined): Kind | null { if (!F) return null; const v = (F.v ?? "").split(" "); return F.f === "thu" && [F.beast ?? []].flat()[0] === "doi" ? "doi" : v.includes("ong") ? "ong" : v.includes("nghi") ? "kien" : v.includes("chuot") ? "chuot" : null; }
export const swarmTime = (F: SkillForm | undefined) => { const { gather, land, hold } = FLOCK[flockOf(F)!]; return { gather, land, hold }; };

/** Một con dơi: thân nhỏ, hai đôi cánh, đôi dưới trễ nhịp hơn */
function bat(g: G, x: number, y: number, side: number, k: number, ph: number, tilt: number, a: number) {
  const b = piece("doi-than"); if (!b) return; g.save(); g.globalAlpha *= a; g.translate(x, y - sin(ph) * 6 * k * 3); g.rotate(tilt * side); g.scale(side * k, k);
  const wing = (id: "doi-canh" | "doi-canh2", far: boolean, off: number, dy: number) => { const w = piece(id, "", "doi", far); if (!w) return; const th = -0.35 + 0.95 * sin(ph - off), sx = cos(th) * (far ? 0.72 : 0.9); g.save(); g.translate(far ? 6 : 0, dy); g.transform(-0.55 * sx, -sin(th + 0.35) * 0.95 - 0.15, -0.72, 0.34, 0, 0); g.drawImage(w.el, -w.j[0], -w.j[1]); g.restore(); };
  wing("doi-canh", true, 0.15, -6); wing("doi-canh2", true, 0.7, 14); g.drawImage(b.el, -b.j[0], -b.j[1]); wing("doi-canh2", false, 0.55, 16); wing("doi-canh", false, 0, -4); g.restore();
}
/** Côn trùng, chuột: hai hình đổi nhau theo nhịp */
function bug(g: G, up: PieceId, down: PieceId, x: number, y: number, side: number, L: number, ph: number, tilt: number, a: number) { const id = sin(ph) > 0 ? up : down, p = piece(id); if (!p) return; const k = L / p.w; g.save(); g.translate(x, y); g.rotate(tilt * side); g.scale(side, 1); put(g, id, 0, 0, 0, k, k, a); g.restore(); }

let held: { stop: boolean } | null = null;
const around = (q: MotifCast, i: number, t: number): P & { z: number } => { const a = rnd(i) * TAU + (t / 1000) * (1.6 + rnd(i + 9)) * (i % 2 ? 1 : -1) * 0.9 + i, r = q.unit * (0.65 + 0.75 * rnd(i + 3)); return { x: q.from.x + cos(a) * r, y: q.from.y - 46 - 50 * (rnd(i + 5) - 0.35) + sin(a) * r * 0.36 + 5 * sin(t / 130 + i), z: sin(a) }; };

export function gatherSwarm(q: MotifCast, S: MotifStage, ms: number) {
  if (held) held.stop = true; const me = (held = { stop: false }), kind = flockOf(q.form)!, B = FLOCK[kind], U = q.unit, n = q.lite ? floor(B.n * 0.55) : B.n, hold = 260, life = ms + hold, face = q.to.x < q.from.x - 6 ? -1 : 1;
  for (const back of [true, false]) S.add(0, life, (g, k) => {
    if (me.stop) return; const t = k * life, u = clamp(t / ms), out = clamp((life - t) / 90); if (!back) S.glow(g, q.from.x, q.from.y - 46, U * 1.1 * u, q.rgb, 0.3 * out);
    for (let i = 0; i < n; i++) { const born = (i / n) * 0.55, z = soft((u - born) / 0.25); if (z <= 0) continue; const one = spot(kind, q, i, t, u); if (one.z < 0 !== back) continue; const o = spot(kind, q, i, t - 30, u), side = kind === "chuot" || kind === "kien" ? face : one.x < o.x - 0.05 ? -1 : 1; draw(g, kind, one.x, one.y, side, U, (t / 1000) * TAU * B.beat + i * 1.9, clamp((one.y - o.y) / 14) * 0.5 - 0.1, z * out); }
  }, q.from.y + (back ? -1 : 1));
}
/** Chỗ con thứ `i` lúc tụ: dơi, ong lượn quanh người; kiến bu lại thành cầu trên tay; chuột chui lên từ đất */
function spot(kind: Kind, q: MotifCast, i: number, t: number, u: number): P & { z: number } {
  const U = q.unit, side = q.to.x < q.from.x - 6 ? -1 : 1; if (kind === "kien") { const c = { x: q.from.x + side * U * 0.55, y: q.from.y - 78 }, a = rnd(i) * TAU + t / 260, e = soft((u - 0.35) / 0.5), r = mix(U * 1.2, U * 0.46 * Math.sqrt(rnd(i + 4)), e); return { x: c.x + cos(a) * r, y: c.y + sin(a) * r * 0.9, z: 1 }; }
  if (kind === "chuot") { const a = rnd(i) * TAU, r = U * (0.45 + 0.75 * rnd(i + 3)); return { x: q.from.x + cos(a) * r + 2 * sin(t / 60 + i), y: q.from.y + sin(a) * r * q.squash * 0.8, z: sin(a) }; }
  return around(q, i, t);
}
function draw(g: G, kind: Kind, x: number, y: number, side: number, U: number, ph: number, tilt: number, a: number) { const L = U * FLOCK[kind].size; if (kind === "doi") bat(g, x, y, side, L / 175, ph, tilt, a); else if (kind === "ong") bug(g, "ong-len", "ong-xuong", x, y, side, L, ph, tilt - 0.15, a); else if (kind === "kien") bug(g, "kien-len", "kien-xuong", x, y, side, L, ph, tilt, a); else bug(g, "chuot-duoi", "chuot-co", x, y - 7, side, L, ph, 0, a); }

export function castSwarm(q: MotifCast, S: MotifStage) {
  const cold = !held; if (held) held.stop = true; held = null; const kind = flockOf(q.form)!, B = FLOCK[kind], U = q.unit, n = q.lite ? floor(B.n * 0.55) : B.n, body = { x: q.to.x, y: q.to.y - 24 }, side = q.to.x < q.from.x - 6 ? -1 : 1, spray = sprayer(q, S), life = B.hold, spots = q.cells.length ? [q.to, ...q.cells] : [q.to]; if (q.big) S.dusk(0.42, life);
  const home = (i: number) => spot(kind, q, i, 900, 1), wait = (i: number) => (kind === "chuot" ? (i / n) * 260 : (i / n) * 300);
  for (let i = 0; i < n; i++) {
    const w0 = wait(i), fly = B.land * (0.85 + 0.3 * rnd(i + 2)), h = home(i), bend = (rnd(i + 7) - 0.5) * U * 1.6, aim = spots[i % 3 ? 0 : i % spots.length], goal = kind === "chuot" ? { x: aim.x + (rnd(i) - 0.5) * U * 1.1, y: aim.y + (rnd(i + 4) - 0.5) * U * 0.7 * q.squash } : { x: aim.x + (rnd(i) - 0.5) * 34, y: aim.y - 24 + (rnd(i + 4) - 0.5) * 30 }, d = atan2(goal.y - h.y, goal.x - h.x);
    /** Chạm đích rồi thì lượn quanh cắn tiếp, sau đó tản đi */
    const at = (t: number): P => { const u = clamp((t - w0) / fly), e = u ** 1.3; if (u < 1) return { x: mix(h.x, goal.x, e) - sin(d) * bend * sin(PI * e), y: mix(h.y, goal.y, e) + cos(d) * bend * sin(PI * e) - (kind === "chuot" ? 5 * Math.abs(sin(t / 45 + i)) : 0) }; const z = t - w0 - fly; if (kind === "chuot") return { x: goal.x + sin(z / 40 + i) * 3, y: goal.y }; const a = z / (kind === "doi" ? 190 : 110) + i * 2.1, r = U * (kind === "doi" ? 1 : 0.42) * (0.4 + 0.6 * rnd(i + 6)) * min(1, z / 160); return { x: goal.x + cos(a) * r, y: goal.y + sin(a) * r * 0.62 }; };
    const end = kind === "chuot" ? B.land + 260 + (i / n) * 320 : life - 60; S.add(0, end, (g, k) => { const t = k * end, p = at(t), o = at(max(0, t - 24)), f = kind === "chuot" ? 1 : 1 - soft((t - end + 300) / 300), mv = p.x - o.x; draw(g, kind, p.x, p.y, Math.abs(mv) > 0.4 ? (mv < 0 ? -1 : 1) : side, U, (t / 1000) * TAU * B.beat + i * 1.9, clamp((p.y - o.y) / 12) * 0.5 - 0.1, f * (cold ? clamp(t / 160) : 1)); }, kind === "chuot" ? goal.y + 0.5 : i % 3 === 0 ? q.to.y - 1 : undefined);
  }
  if (kind === "doi") for (let i = 0; i < 6; i++) { const w = B.land + 60 + i * 130, a = rnd(i + 11) * PI - PI / 2, p = { x: body.x + (rnd(i) - 0.5) * 30, y: body.y + (rnd(i + 2) - 0.5) * 26 }; S.add(w, 240, (g, k) => { g.save(); g.translate(p.x, p.y); g.rotate(a); g.globalAlpha *= 1 - k; g.fillStyle = "rgba(60, 4, 10, .7)"; spindle(g, -U * 0.75, U * (0.75 * k * 1.6), 5, 0.5); g.fillStyle = "#ffe4e0"; spindle(g, -U * 0.7, U * (0.7 * k * 1.6), 2.2, 0.5); g.restore(); }); S.hit(p, w, i === 5); spray(p, w, 6, { rgb: "190, 18, 30", shape: "dom", g: 700, life: 0.6, r: 3.6 }, 260, 0.4); } // mép cánh thép lướt qua, mỗi con một vệt
  else if (kind === "chuot") { for (let i = 0; i < 7; i++) { const w = B.land + 260 + i * 60, p = i ? { x: q.to.x + (rnd(i) - 0.5) * U * 1.2, y: q.to.y + (rnd(i + 4) - 0.5) * U * 0.8 * q.squash } : q.to; S.hit({ x: p.x, y: p.y - 12 }, w, i === 6); spray(p, w, 10, { rgb: "120, 98, 70", shape: "manh", g: 860, life: 0.6, r: 6 }, 280, 0.9); spray({ x: p.x, y: p.y - 14 }, w, 6, { rgb: "214, 196, 44", shape: "khoi", g: -30, life: 1.3, r: 26 }, 120, 0.25); } S.quake(q.to, B.land + 300, U * 1.7); S.more("docvu", B.land + 420, 1.1); }
  else { for (let i = 0; i < 5; i++) { const w = B.land + i * 190, p = { x: body.x + (rnd(i) - 0.5) * 26, y: body.y + (rnd(i + 3) - 0.5) * 22 }; S.hit(p, w, i === 4); spray(p, w, 6, { rgb: kind === "ong" ? "255, 214, 90" : "255, 246, 206", shape: "tia", life: 0.3, r: 2.2 }, 320, 0.1); } S.quake(q.to, B.land, U); }
  void hypot;
}
