/**
 * Khí, khói độc của chiêu thức: vẽ bằng nét và mảnh rời, chuyển động liên tục. Lốc và vòng xoáy ở skillVortex, âm thanh ở skillSound.
 * Theo truyện: Thôn Thế Khí, khí đặc như tường ập từ bốn phía · Khí Phong Tỏa, cả vùng đông cứng thành khối trong suốt ·
 * Nguyệt Độc, lưỡi trăng tím đang bay hoá thành cục khí độc chui vào mũi (ch. 150) · Hôi Mông Nhãn, khói trắng làm tro bám kín mắt · Lục Cửu Đại Phong Xa, ôm địch xoay như chong chóng rồi cắm xuống (ch. 864).
 */
import { BODY_AT } from "../data/fightArt";
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import { TAU, clamp, hump, mix, put, rnd, soft, spring, sprayer, type G, type P } from "./skillKit";
import type { MotifCast, MotifStage } from "./skillMotif";
import { plume, puff } from "./smoke";
import { inSmoke } from "./skillGhost";
import { GRAND_TIME, castMill, gatherMill } from "./skillGrand";
import { SOUND_TIME, castSound, gatherSound, soundOf } from "./skillSound";
import { WHIRL_TIME, castWhirl, gatherWhirl, whirlOf } from "./skillVortex";

const { sin, cos, PI, min, atan2 } = Math;
/** loc: vòi rồng · tuong: khí ép bốn phía · hop: khối khí đông cứng · mieng: xoáy mây ngoác miệng · lun: xoáy dưới đất · cau: hắc cầu lớn dần · khoi: khói lan · trang: lưỡi trăng hoá khói · mat: khói mù mắt · may: mây vây · am, gam, no: tiếng động, xem skillSound · chong: chong chóng */
type Act = "loc" | "tuong" | "hop" | "mieng" | "lun" | "cau" | "khoi" | "trang" | "mat" | "may" | "am" | "gam" | "no" | "chong";
export function airOf(F: SkillForm | undefined, path: PathId | null): Act | null {
  if (!F) return null; const v = (F.v ?? "").split(" "), is = (w: string) => v.includes(w);
  switch (F.f) {
    case "loc": return path === "luc" ? "chong" : "loc";
    case "xoay": return path === "van" ? "mieng" : "lun";
    case "ep": return is("khoa") ? "hop" : "tuong";
    case "cau": return is("nem") ? null : "cau";
    case "doc": return is("trang") ? "trang" : path === "tho" ? "mat" : path === "van" ? "may" : "khoi";
    case "am": return is("quy") ? null : F.beast ? "gam" : "am";
    case "no": return is("am") && path !== "hon" ? "no" : null;
    default: return null;
  }
}
const TIME: Record<Exclude<Act, "loc" | "mieng" | "lun" | "cau" | "am" | "gam" | "no">, { gather: number; land: number; hold: number }> = { // mili giây (số tự đặt)
  tuong: { gather: 800, land: 640, hold: 1650 }, hop: { gather: 900, land: 620, hold: 1900 },
  khoi: { gather: 750, land: 520, hold: 1800 }, trang: { gather: 750, land: 620, hold: 1750 }, mat: { gather: 750, land: 480, hold: 1500 }, may: { gather: 750, land: 520, hold: 1750 }, chong: GRAND_TIME.chong,
};
export const airTime = (F: SkillForm | undefined, path: PathId | null) => { const act = airOf(F, path)!, w = whirlOf(act, F), snd = soundOf(F, path); return snd ? SOUND_TIME[snd] : w ? WHIRL_TIME[w] : TIME[act as keyof typeof TIME]; };

/** Đám khói quanh `p`, rộng `R`, nở theo `k` (0..1) */
function puffs(g: G, p: P, R: number, n: number, k: number, rgb: string, a: number, seed: number) { for (let i = 0; i < n; i++) { const f = rnd(i + seed) * TAU, d = R * 0.62 * rnd(i + seed + 5) * soft(k * 2.4), r = R * (0.5 + 0.42 * rnd(i + seed + 9)) * soft(k * 3 + 0.12); puff(g, p.x + cos(f + k * 0.8) * d, p.y + sin(f + k * 0.8) * d * 0.6 - k * 16, r * 1.15, rgb, 0.85 * a, i + seed, 0.1 + k * 0.6, (rnd(i + seed + 2) - 0.5) * 0.8 + k * 0.5); } }
/** Bóng mờ của đám khói in xuống đất */
function gloom(g: G, p: P, r: number, squash: number, a: number) { if (a <= 0.01 || r < 2) return; g.save(); g.translate(p.x, p.y); g.scale(1, squash * 0.62); const c = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); c.addColorStop(0, `rgba(24, 24, 20, ${0.34 * a})`); c.addColorStop(1, "rgba(24, 24, 20, 0)"); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
let held: { stop: boolean } | null = null;

export function gatherAir(q: MotifCast, S: MotifStage, ms: number, path: PathId | null) {
  const act = airOf(q.form, path)!, w = whirlOf(act, q.form), snd = soundOf(q.form, path); if (snd) return gatherSound(snd, q, S, ms); if (w) return gatherWhirl(w, q, S, ms); if (act === "chong") return gatherMill(q, S, ms);
  if (held) held.stop = true; const me = (held = { stop: false }), U = q.unit, life = ms + 260, side = q.to.x < q.from.x - 6 ? -1 : 1, chest = { x: q.from.x, y: q.from.y - 46 }, on = (f: (g: G, t: number, u: number, a: number) => void, y?: number) => S.add(0, life, (g, k) => { if (!me.stop) f(g, k * life, clamp((k * life) / ms), clamp((life - k * life) / 90)); }, y);
  if (act === "mat" || (act === "khoi" && path === "thuc")) { S.pose(0, ms * 0.4, "tu"); S.pose(ms * 0.4, life, "thoi"); const lips = S.stand("thoi").tip; return on((g, t, u, a) => plume(g, { x: lips.x + side * 3, y: lips.y, t, n: q.lite ? 14 : 26, born: ms, life: 620, r: U * (0.14 + 0.1 * u), spread: U * 0.24, rise: U * 0.5, wind: { x: side * U * 0.2, y: 0 }, swirl: 0.35, rgb: q.rgb, a: 0.92 * a * soft((u - 0.4) / 0.25), seed: 3 }), q.from.y + 2); } // hít một hơi rồi khói phun ra từ miệng
  if (act === "khoi" || act === "may") { // hai tay xoè ngửa, khói rỉ ra từ hai lòng bàn tay rồi cuộn lên
    S.pose(0, life, "tu"); const px = 96 / 439, [x, y] = BODY_AT.tu.palmR, ends = [-1, 1].map((d) => ({ x: q.from.x + d * x * px, y: q.from.y + 5 - y * px })); return ends.forEach((p, i) => on((g, t, u, a) => plume(g, { x: p.x, y: p.y - 3, t, n: q.lite ? 9 : 17, born: ms, life: 640, r: U * (0.16 + 0.12 * u), spread: U * 0.2, rise: U * 0.75, wind: { x: (i ? -1 : 1) * U * 0.25, y: 0 }, swirl: i ? 0.3 : -0.3, rgb: q.rgb, a: 0.92 * a, seed: 3 + i * 4 }), q.from.y + 1));
  }
  if (act === "trang") { S.pose(0, life, "lay"); const p = S.stand("lay").tip; return on((g, t, u, a) => { g.save(); g.translate(p.x, p.y + 1.5 * sin(t / 160)); g.rotate(-0.4 * side); g.scale(side, 1); crescent(g, U * 0.42 * spring(u), "#c9a4ff", a); g.restore(); S.glow(g, p.x, p.y, U * 0.7 * u, q.rgb, 0.45 * a); }); } // lưỡi trăng tụ trên bàn tay đang ngả ra sau lấy đà
  on((g, t, u, a) => { g.save(); g.lineCap = "round"; g.translate(chest.x, chest.y); for (let i = 0; i < (q.lite ? 8 : 16); i++) { const w = (t / 480 + rnd(i)) % 1, f = rnd(i + 3) * TAU + w * 1.6, r = U * (1.6 - 1.35 * w); g.strokeStyle = `rgba(${q.rgb}, ${0.8 * sin(PI * w) * a * u})`; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 0, r, r * 0.62, 0, f, f + 0.55); g.stroke(); } g.restore(); S.glow(g, chest.x, chest.y, U * (0.5 + 0.6 * u), q.rgb, 0.45 * a * u); });
}
function crescent(g: G, r: number, c: string, a: number) { g.save(); g.globalAlpha *= a; for (const [z, col] of [[1.14, "rgba(48, 22, 74, .6)"], [1, c], [0.66, "#fbf4ff"]] as const) { g.fillStyle = col; g.beginPath(); g.moveTo(0, -r * z); g.quadraticCurveTo(r * 1.25 * z, 0, 0, r * z); g.quadraticCurveTo(r * 0.55 * z, 0, 0, -r * z); g.fill(); } g.restore(); }

export function castAir(q: MotifCast, S: MotifStage, path: PathId | null) {
  const act = airOf(q.form, path)!, w = whirlOf(act, q.form), snd = soundOf(q.form, path); if (snd) return castSound(snd, q, S); if (w) return castWhirl(w, q, S); if (act === "chong") return castMill(q, S);
  const cold = !held; if (held) held.stop = true; held = null; const T = TIME[act as keyof typeof TIME], U = q.unit, land = T.land, life = T.hold + 150, body = { x: q.to.x, y: q.to.y - 24 }, side = q.to.x < q.from.x - 6 ? -1 : 1, spray = sprayer(q, S), size = min(4.4, q.form?.s ?? 2), front = q.to.y + 2, back = q.to.y - 1, fade = (t: number) => (1 - soft((t - life + 320) / 320)) * (cold ? clamp(t / 180) : 1); if (q.big) S.dusk(0.45, life);
  const beats = (n: number, from: number, to: number, f?: (w: number, last: boolean, i: number) => void) => { for (let i = 0; i < n; i++) { const w = mix(from, to, n > 1 ? i / (n - 1) : 1), last = i === n - 1; S.hit(body, w, last); f?.(w, last, i); } };

  if (act === "tuong" || act === "hop") { // bốn vách khí áp lại; hoặc cả vùng đông thành khối trong
    const box = act === "hop", wall = (g: G, d: number, dist: number, a: number, t: number) => { const h = U * 2, w = U * 1.5, x = q.to.x + d * dist, bow = d * U * 0.4; const c = g.createLinearGradient(x - bow, 0, x + bow, 0); c.addColorStop(0, `rgba(255, 255, 255, ${0.12 * a})`); c.addColorStop(0.5, `rgba(${q.rgb}, ${0.6 * a})`); c.addColorStop(1, `rgba(255, 255, 255, ${0.85 * a})`); g.fillStyle = c; g.beginPath(); g.moveTo(x, q.to.y + w * 0.32); g.quadraticCurveTo(x + bow, q.to.y - h * 0.3, x, q.to.y - h); g.lineTo(x - d * U * 0.3, q.to.y - h * 1.05); g.quadraticCurveTo(x + bow * 0.2, q.to.y - h * 0.3, x - d * U * 0.3, q.to.y + w * 0.36); g.closePath(); g.fill(); g.strokeStyle = `rgba(40, 60, 62, ${0.45 * a})`; g.lineWidth = 2; g.stroke(); g.strokeStyle = `rgba(255, 255, 255, ${0.8 * a})`; g.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const y = q.to.y - h * (0.2 + 0.27 * i) + 4 * sin(t / 90 + i); g.beginPath(); g.moveTo(x + d * 6, y - 14); g.quadraticCurveTo(x + bow * 0.7, y, x + d * 6, y + 14); g.stroke(); } };
    S.add(0, life, (g, k) => { const t = k * life, u = clamp(t / land) ** 1.5, a = fade(t), D = mix(U * 3.2, U * (box ? 1.25 : 0.72), u) - (box ? 0 : 6 * hump(t, land, land + 200)); if (!box || t < land + 260) for (const d of [-1, 1]) wall(g, d, D, a * soft(t / 160) * (box ? 1 - soft((t - land) / 260) : 1), t); if (box && t > land - 60) { const z = spring((t - land + 60) / 300), R = U * 1.4 * z, top = q.to.y - U * 1.9 * z, hexa = (y: number, up: boolean) => { g.beginPath(); for (let i = 0; i <= 6; i++) { const f = (i / 6) * TAU; g.lineTo(q.to.x + cos(f) * R, y + sin(f) * R * 0.42); } if (up) g.closePath(); }; g.save(); g.globalAlpha *= a; g.fillStyle = `rgba(${q.rgb}, .2)`; g.beginPath(); g.moveTo(q.to.x - R, top); for (let i = 3; i >= 0; i--) { const f = (i / 6) * TAU; g.lineTo(q.to.x + cos(f) * R, q.to.y + sin(f) * R * 0.42); } g.lineTo(q.to.x + R, top); for (let i = 6; i >= 3; i--) { const f = (i / 6) * TAU; g.lineTo(q.to.x + cos(f) * R, top + sin(f) * R * 0.42); } g.fill(); for (const [w, c] of [[4, "rgba(36, 60, 66, .35)"], [2, "rgba(255, 255, 255, .95)"]] as const) { g.strokeStyle = c; g.lineWidth = w; hexa(top, true); g.stroke(); hexa(q.to.y, true); g.stroke(); for (let i = 0; i < 6; i++) { const f = (i / 6) * TAU; g.beginPath(); g.moveTo(q.to.x + cos(f) * R, q.to.y + sin(f) * R * 0.42); g.lineTo(q.to.x + cos(f) * R, top + sin(f) * R * 0.42); g.stroke(); } } g.fillStyle = "rgba(255, 255, 255, .28)"; hexa(top, true); g.fill(); g.restore(); } }, front);
    beats(3, land, land + 640, (w, last) => { spray(body, w, last ? 14 : 8, { rgb: "255, 255, 255", shape: "tia", life: 0.35, r: 2.6 }, 380, 0.1); S.quake(q.to, w, U * (last ? 1.8 : 1)); }); if (!box) for (let i = 0; i < 14; i++) S.at(i * 36, () => { const f = Math.random() * TAU; S.bit({ x: q.to.x + cos(f) * U * 2.4, y: body.y + sin(f) * U * 1.4, vx: -cos(f) * 330, vy: -sin(f) * 190, life: 0.5, r: 16, rgb: "236, 242, 240", shape: "khoi" }); }); return;
  }
  if (act === "khoi" || act === "may" || act === "mat" || act === "trang") {
    const out = act === "trang" ? "nem" : act === "mat" || path === "thuc" ? "thoi" : "chieu", tip = S.stand(act === "trang" ? "lay" : out).tip, a0 = { x: tip.x + side * 2, y: tip.y }, busy = act === "trang" ? 420 : act === "mat" ? 640 : 1000; S.pose(0, busy, out); S.pose(busy, life, "thu"); // đẩy hai chưởng cho khói phun ra, thổi từ miệng, hoặc vung tay ném
    const spots = [q.to, ...q.cells.slice(0, q.lite ? 2 : 4)], head = { x: q.to.x - side * 8, y: q.to.y - 38 };
    if (act === "trang") { // lưỡi trăng tím bay, nửa đường tan thành cục khí, chui vào mũi địch rồi độc phát ra
      S.add(0, land, (g, k) => { const e = k ** 1.2, p = { x: mix(a0.x, head.x, e), y: mix(a0.y, head.y, e) - sin(PI * e) * U * 0.35 }, melt = soft((k - 0.42) / 0.3), suck = soft((k - 0.82) / 0.18); if (melt < 1) { g.save(); g.translate(p.x, p.y); g.rotate(atan2(head.y - a0.y, head.x - a0.x)); crescent(g, U * 0.46, "#c9a4ff", 1 - melt); g.restore(); } if (melt > 0) puffs(g, p, U * 0.6 * (1 - 0.75 * suck), 7, 0.5, "150, 98, 214", melt, 5); S.glow(g, p.x, p.y, U * 0.6, "190, 140, 255", 0.5); }); }
    if (act === "mat") { // hất một nắm tro vào mặt: tro bay thành luồng, bám kín mắt
      S.add(0, life, (g, k) => plume(g, { x: head.x, y: head.y, t: k * life, n: q.lite ? 14 : 30, born: 260, life: 1050, r: U * 0.36, spread: U * 0.5, rise: U * 0.3, from: a0, fly: land * 0.85, rgb: "236, 233, 226", a: 0.95, seed: 7 }), front);
      S.add(land, life - land, (g, k) => { const t = k * (life - land), a = 1 - soft((t - life + land + 300) / 300), on = soft(t / 110); for (let i = 0; i < 7; i++) puff(g, head.x + (i - 3) * 4.6 + sin(t / 210 + i) * 0.8, head.y + 1 + (rnd(i) - 0.5) * 6, 8.5 + 3 * rnd(i + 3), i % 3 ? "246, 244, 238" : "206, 202, 194", 0.95 * a * on, i, 0.05, (rnd(i + 6) - 0.5) * 1.2); if (Math.random() < 0.5 && a > 0.5) S.bit({ x: head.x + (Math.random() - 0.5) * 22, y: head.y, vx: (Math.random() - 0.5) * 16, vy: 14, g: 60, life: 0.7, r: 2 + Math.random() * 2, rgb: "226, 222, 212", shape: "khoi" }); }, front); beats(2, land, land + 480, (w) => spray(head, w, 6, { rgb: "236, 233, 226", shape: "khoi", life: 0.8, r: 11 }, 120, 0.3)); return; }
    const thick = act === "may" ? 0.8 : 1, wide = act === "trang" ? 1 : 0.86 + size * 0.1, tint = act === "trang" ? "150, 98, 214" : q.rgb, blow = act !== "trang", t0 = blow ? 0 : land - 60;
    spots.forEach((s, i) => { const z = i ? 0.66 : 1; S.add(t0 + i * 70, life - t0 - i * 70, (g, k) => gloom(g, s, U * 1.25 * wide * z * soft((k * life - (blow ? land * 0.6 : 0)) / 320), q.squash, (1 - soft((k - 0.7) / 0.3)) * thick), back);
      S.add(t0 + i * 70, life - t0 - i * 70, (g, k) => plume(g, { x: s.x, y: s.y - U * 0.2, t: k * (life - t0 - i * 70), n: q.lite ? (i ? 9 : 20) : i ? 18 : 44, born: blow ? 760 : 420, life: blow ? 980 : 1150, r: U * 0.52 * wide * z, spread: U * 0.95 * wide * z, rise: U * 0.62, swirl: 0.12, rgb: tint, a: 0.94 * thick, seed: 13 + i * 5, ...(blow ? { from: a0, fly: land * 0.86 } : {}) }), s.y + 2); }); // khói phun từ tay tới, cuộn lên trên người địch rồi tan
    if (path === "hon") S.add(land * 0.7, life - land * 0.7 - 200, (g, k) => inSmoke(g, q.to, U * 1.1 * wide, k * (life - land * 0.7), hump(k, 0, 1) ** 0.5, q.lite), front); // khói ma: mặt người chết lờ mờ hiện ra
    if (act === "may") for (const rear of [true, false]) S.add(land, life - land, (g, k) => { const t = k * (life - land), a = 1 - soft((k - 0.78) / 0.22); for (let i = 0; i < 3; i++) { const z = spring((t - i * 90) / 300), y = q.to.y - 8 - i * 24, w = U * (1.05 - 0.12 * i) * mix(1.7, 1, clamp(z)); g.save(); g.beginPath(); g.rect(q.to.x - U * 3, rear ? y - U : y, U * 6, U); g.clip(); put(g, "vong-may", q.to.x + 4 * sin(t / 180 + i), y, 0.06 * sin(t / 250 + i), (w * 2) / 150 * (i % 2 ? -1 : 1), (w * 2) / 185, 0.5 * a * clamp(z)); g.restore(); } }, rear ? back : front);
    else if (path === "doc") for (let i = 0; i < (q.lite ? 8 : 18); i++) S.at(land * 0.8 + i * 62, () => S.bit({ x: q.to.x + (Math.random() - 0.5) * U * 1.7, y: q.to.y - Math.random() * U * 0.7, vx: (Math.random() - 0.5) * 18, vy: -16 - Math.random() * 26, g: -14, life: 1, r: 1.6 + Math.random() * 1.6, rgb: "206, 244, 120", shape: "dom" })); // hạt độc lơ lửng trong khói
    beats(3, land + 40, land + 900, (w) => spray(body, w, 4, { rgb: tint, shape: "khoi", g: -40, life: 0.9, r: 13 }, 90, 0.4)); return;
  }
}
