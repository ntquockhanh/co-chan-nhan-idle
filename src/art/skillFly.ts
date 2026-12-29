/**
 * Vật bay của chiêu thức: kiếm, đao, giáo xương, tên, phi tiêu, cầu… hiện quanh người lúc tụ lực rồi lao đi từng món, cắm vào địch hoặc vỡ tung.
 * Theo truyện: bóng kiếm xoè như công xoè đuôi, Trùng Ảnh chồng tới khi còn một thanh đen đặc · Thủy Toản là mũi khoan nước xoắn trên nắm tay (ch. 125) · Loa Toàn Thủy Tiễn bắn từ ngón tay (ch. 429) ·
 * Minh Thương tụ ánh sáng thành ngọn thương dài 1,8 m rồi nổ thành hố · Kim Hồng Nhất Kích chính người hoá sao băng vàng có cánh én (ch. 482, 525) · Kim Xích Giáp trăm mảnh giáp ráp lại rồi bắn tên điện (ch. 2129) ·
 * khoai sấm chôn dưới đất rồi nổ dây chuyền · cầu dung nham bay vòng cung (ch. 207). Số lượng, cỡ, nhịp, đường bay TỰ CHẾ.
 */
import type { FightPose } from "../data/fightArt";
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import { boltPath } from "./inkVfx";
import { art } from "./motifSheet";
import { piece, type Dye, type PieceId } from "./pieceSheet";
import { TAU, axis, clamp, hump, mix, put, rnd, soft, spindle, spring, sprayer, type G, type P } from "./skillKit";
import type { MotifCast, MotifStage } from "./skillMotif";

const { sin, cos, PI, min, max, atan2, hypot, abs, round } = Math;
/** quat: xoè quạt sau lưng · vong: xoay quanh người · tay: thành hình ở đầu tay · dam: cả đám lơ lửng trên đầu */
type Wait = "quat" | "vong" | "tay" | "dam";
/** thang: bay thẳng · cong: lượn cong · nem: ném vòng cung · roi: từ trời rơi xuống */
type Way = "thang" | "cong" | "nem" | "roi";
/** cam: cắm lại rồi tan · vo: vỡ vụn · no: nổ · xuyen: xuyên qua luôn */
type End = "cam" | "vo" | "no" | "xuyen";
/** `id` ngoài tên mảnh: "sang" ngọn thương ánh sáng, "set" ngọn thương sét, "lua" cầu lửa · long: dài mấy ô · slim: bóp bề ngang · roll: xoáy quanh trục dọc, turn: quay phẳng (vòng mỗi giây) */
interface Shot { id: PieceId | "sang" | "set" | "lua"; n: number; long: number; wait: Wait; way: Way; end: End; c?: string; how?: Dye; slim?: number; roll?: number; turn?: number; dust?: "tuyet" | "bang" | "nuoc" | "mau" | "sao" | "da" }
type Scene = "khoan" | "hong" | "nhin" | "chong" | "giap" | "chon" | "tieu";
const STEEL = "#cfd6de";

/** Chiêu này là vật gì bay ra. null: không thuộc nhóm này */
export function shotOf(F: SkillForm | undefined, path: PathId | null): Shot | Scene | null {
  if (!F) return null; const v = (F.v ?? "").split(" "), is = (w: string) => v.includes(w), n = F.n ?? 1, s = F.s ?? 1.6, bone = F.c === "#f3ead2";
  switch (F.f) {
    case "khoan": return is("bay") ? { id: "khoan", n: 3, long: 1.9, wait: "tay", way: "thang", end: "vo", slim: 0.72, roll: 2.4, dust: "nuoc" } : "khoan";
    case "giao":
      if (is("kiem")) return "chong"; if (is("kich")) return { id: "kich", n: 1, long: 2.9, wait: "tay", way: "thang", end: "cam" }; if (is("tua")) return { id: "thuong", n: 1, long: 2.8, wait: "tay", way: "thang", end: "cam" };
      if (is("canh")) return "hong"; if (path === "hon") return "nhin"; if (path === "loi") return { id: "set", n, long: 2.4, wait: "tay", way: "thang", end: "no", c: "#a9b8ff" };
      if (path === "cot" || bone) return { id: is("xoan") ? "cot-xoan" : "cot", n, long: min(3.4, 1.2 + s * 0.62), wait: n > 1 ? "quat" : "tay", way: "thang", end: n > 1 ? "cam" : "xuyen", slim: 1.35, roll: is("xoan") ? 3.4 : 0.8 };
      if (path === "tinh" && is("xoan")) return { id: "cot-xoan", n: 1, long: 3.3, wait: "tay", way: "thang", end: "no", c: F.c, how: "hon", roll: 3.6, dust: "sao" };
      return { id: is("sang") ? "sang" : "thuong", n, long: is("to") ? 3.3 : 2.5, wait: "tay", way: "thang", end: is("sang") ? "no" : "cam", c: is("sang") ? F.c : F.c === STEEL ? undefined : F.c };
    case "tien":
      if (is("kiem")) return { id: "kiem", n, long: n > 8 ? 1.35 : 1.6, wait: "quat", way: "cong", end: "cam", ...(F.c === STEEL ? {} : { c: F.c, how: "hon" as const }) };
      if (is("dao")) return { id: "dao", n, long: 1.65, wait: "quat", way: "cong", end: "xuyen", turn: 2.2, ...(F.c === STEEL ? {} : { c: F.c, how: "hon" as const }) };
      if (is("giap")) return "giap"; if (is("sao")) return "tieu";
      if (is("kim")) return { id: "tru-bang", n: min(16, n), long: 0.95, slim: 0.42, wait: "dam", way: "thang", end: "cam", c: F.c, how: "doi" };
      if (path === "tinh") return { id: "ten-bang", n: min(16, n), long: n > 8 ? 1.05 : 1.3, wait: n > 8 ? "dam" : "quat", way: n > 8 ? "roi" : "cong", end: "cam", c: F.c, how: "hon", dust: "sao" };
      if (path === "bang") return { id: is("ca") ? "tru-bang" : "ten-bang", n, long: is("ca") ? 0.9 : 1.45, wait: n > 3 ? "quat" : "tay", way: is("ca") ? "cong" : "thang", end: is("ca") ? "vo" : "cam", dust: "bang" };
      return { id: path === "tri" ? "tru-bang" : "ten-bang", n, long: 1.15, slim: path === "tri" ? 0.6 : 1, wait: n > 2 ? "quat" : "tay", way: "thang", end: "cam", c: F.c, how: "hon" };
    case "dan":
      if (is("bung") || is("nghi")) return null; if (is("tuyet")) return { id: "tuyet", n, long: 0.62, wait: "vong", way: "nem", end: "vo", turn: 1.4, dust: "tuyet" };
      if (is("dungnham")) return { id: "dung-nham", n: 1, long: 1.15, wait: "tay", way: "nem", end: "no", turn: 0.9, dust: "da" }; if (is("sao")) return { id: "dung-nham", n: max(1, n), long: 0.95, wait: "dam", way: "roi", end: "no", turn: 1.2, c: F.c2 ?? F.c, how: "hon", dust: "sao" };
      return path === "huyet" ? { id: "dung-nham", n: 3, long: 0.6, wait: "vong", way: "nem", end: "vo", turn: 1, c: F.c, how: "doi", dust: "mau" } : { id: "lua", n: 3, long: 1.25, wait: "vong", way: "thang", end: "no", c: F.c };
    case "trao": return path === "binh" ? { id: "cau", n: 2, long: 2.1, wait: "quat", way: "cong", end: "xuyen", turn: 1.6 } : null;
    case "no": return is("dat") ? "chon" : null;
    case "lao": return is("kiem") ? { id: "kiem", n: 9, long: 1.7, wait: "dam", way: "roi", end: "cam" } : null;
    default: return null;
  }
}

const TIME = { gather: 900, fly: 380, far: 62, stay: 620, after: 620 }; // mili giây (số tự đặt): tụ, bay (thêm `far` mỗi ô), cắm lại, tan hết
const gapOf = (n: number) => (n > 8 ? 46 : n > 4 ? 85 : 150), flight = (cells: number) => TIME.fly + TIME.far * min(6, cells);
/** Ra mấy món, món sau cách món trước bao nhiêu mili giây */
export function flyBeat(F: SkillForm | undefined, path: PathId | null) { const s = shotOf(F, path); if (s === "tieu") { const { n, gap } = dartPlan(F!); return { n, gap }; } return s && typeof s !== "string" ? { n: s.n, gap: gapOf(s.n) } : { n: 1, gap: 0 }; }
/** Bao lâu cho từng đoạn, như serpentTime */
export function flyTime(F: SkillForm | undefined, path: PathId | null) {
  const s = shotOf(F, path); if (!s) return null; const f = flight(3); if (s === "tieu") { const d = dartPlan(F!); return { gather: 850, land: d.fly(3), hold: d.fly(3) + (d.n - 1) * d.gap + 900 }; }
  if (typeof s === "string") return { khoan: { gather: 1000, land: 340, hold: 1500 }, hong: { gather: 1000, land: 420, hold: 1450 }, nhin: { gather: 700, land: 180, hold: 900 }, chong: { gather: 1200, land: 420, hold: 1250 }, giap: { gather: 1250, land: 460, hold: 1650 }, chon: { gather: 700, land: 1000, hold: 1900 } }[s];
  return { gather: s.n > 4 ? 1050 : TIME.gather, land: f, hold: f + (s.n - 1) * gapOf(s.n) + TIME.stay + 200 };
}

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");
/** Vẽ một món tại (x, y), mũi chỉ theo `ang`. `t` mili giây, để xoáy và lập loè */
function draw(g: G, S: MotifStage, s: Shot, x: number, y: number, ang: number, U: number, t: number, a: number, grow = 1) {
  if (a <= 0.01) return; const L = s.long * U * grow;
  if (s.id === "sang") { // ngọn thương ánh sáng: thân thon, mũi hình thoi có ngạnh, lõi trắng, dải sáng xoắn quanh thân
    const c = rgbOf(s.c!), h = L * 0.05; g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha *= a; g.lineJoin = "round";
    const shape = (w: number) => { g.beginPath(); g.moveTo(-L * 0.52, 0); g.quadraticCurveTo(-L * 0.2, -h * 0.75 * w, L * 0.14, -h * 0.6 * w); g.lineTo(L * 0.08, -h * 1.75 * w); g.quadraticCurveTo(L * 0.3, -h * 1.05 * w, L * 0.52, 0); g.quadraticCurveTo(L * 0.3, h * 1.05 * w, L * 0.08, h * 1.75 * w); g.lineTo(L * 0.14, h * 0.6 * w); g.quadraticCurveTo(-L * 0.2, h * 0.75 * w, -L * 0.52, 0); g.closePath(); };
    const q = g.createLinearGradient(-L * 0.52, 0, L * 0.52, 0); q.addColorStop(0, `rgba(${c}, 0)`); q.addColorStop(0.3, `rgb(${c})`); q.addColorStop(1, "#ffffff"); shape(1.25); g.strokeStyle = "rgba(122, 82, 20, .55)"; g.lineWidth = 2.4; g.stroke(); g.fillStyle = q; g.fill(); g.fillStyle = "rgba(255, 255, 255, .95)"; shape(0.62); g.fill();
    g.strokeStyle = `rgb(${c})`; g.lineCap = "round"; for (const w of [0, PI]) { g.lineWidth = 2; g.beginPath(); for (let j = 0; j <= 22; j++) { const u = j / 22, z = sin(u * 15 - t / 45 + w); if (cos(u * 15 - t / 45 + w) < -0.1) { g.stroke(); g.beginPath(); continue; } g.lineTo(mix(-L * 0.4, L * 0.1, u), z * h * (0.7 + 0.8 * u)); } g.stroke(); } g.restore();
    for (const u of [0.05, 0.3]) S.glow(g, x + cos(ang) * L * u, y + sin(ang) * L * u, L * 0.3, c, 0.5 * a); return;
  }
  if (s.id === "set" || s.id === "lua") { const el = art(s.id === "set" ? "loithuong" : "hoacau", s.c!); if (!el) return; const k = L / el.width; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(ang); g.scale(k, k * (cos(ang) < 0 ? -1 : 1) * (s.id === "set" && round(t / 60) % 2 ? -1 : 1) * (1 + 0.06 * sin(t / 30))); g.drawImage(el, -el.width / 2, -el.height / 2); g.restore(); S.glow(g, x + cos(ang) * L * 0.25, y + sin(ang) * L * 0.25, L * 0.4, s.id === "set" ? "190, 196, 255" : "255, 150, 50", 0.5 * a); return; }
  const m = piece(s.id, s.c ?? "", s.how ?? "doi"); if (!m) return; const k = L / m.w, thick = (s.slim ?? 1) * k, face = s.roll ? cos((t / 1000) * TAU * s.roll) : cos(ang) < -0.01 ? -1 : 1, ky = thick * (s.roll ? (face < 0 ? -1 : 1) * (0.62 + 0.38 * abs(face)) : face), rest = m.j.length >= 4 ? atan2(m.j[3] - m.j[1], m.j[2] - m.j[0]) : 0;
  put(g, s.id, x, y, ang + (s.turn ? (t / 1000) * TAU * s.turn * (cos(ang) < 0 ? -1 : 1) : -rest * (ky < 0 ? -1 : 1)), k, ky, a, s.c, s.how ?? "doi");
}
interface Seat extends P { ang: number }
/** Món thứ `i` chờ ở đâu lúc tụ lực. `u`: 0 mới hiện, 1 sắp phóng; `t` để nhấp nhô */
function seat(q: MotifCast, s: Shot, i: number, n: number, u: number, t: number): Seat {
  const U = q.unit, me = { x: q.from.x, y: q.from.y - 46 }, aim = atan2(q.to.y - 24 - me.y, q.to.x - me.x), side = cos(aim) < -0.05 ? -1 : 1, lock = soft((u - 0.7) / 0.28), bob = sin(t / 190 + i * 1.3) * 3;
  if (s.wait === "quat") { const f = n > 1 ? i / (n - 1) - 0.5 : 0, wide = min(2.5, 0.5 + n * 0.24), out = -PI / 2 - side * 0.28 + f * wide, R = U * (0.95 + s.long * 0.2) * (0.6 + 0.4 * spring(u * 2.2)); return { x: me.x - side * 10 + cos(out) * R, y: me.y + sin(out) * R + bob, ang: turn(out, aim, lock) }; }
  if (s.wait === "vong") { const a = (i / n) * TAU + t / 420, R = U * 0.95; return { x: me.x + cos(a) * R, y: me.y + 8 + sin(a) * R * 0.36, ang: turn(a + PI / 2, aim, lock) }; }
  if (s.wait === "dam") { const col = (i % 5) - 2, row = i / 5 | 0; return { x: me.x - side * U * 0.2 + col * U * 0.42 + (row % 2) * 10, y: me.y - U * (0.95 + row * 0.36) + bob, ang: aim }; }
  return { x: q.hand.x + side * U * (n > 1 ? 0.45 : 0.12 * (1 - u)), y: q.hand.y + (i - (n - 1) / 2) * U * 0.36, ang: aim };
}
const turn = (a: number, b: number, k: number) => a + (((b - a + PI * 3) % TAU) - PI) * k;
let held: { stop: boolean } | null = null;
const BITS = { tuyet: { rgb: "240, 248, 255", shape: "khoi" }, bang: { rgb: "206, 238, 255", shape: "manh" }, nuoc: { rgb: "96, 190, 240", shape: "dom" }, mau: { rgb: "190, 18, 30", shape: "dom" }, sao: { rgb: "200, 220, 255", shape: "dom" }, da: { rgb: "120, 70, 46", shape: "manh" } } as const;

export function gatherFly(q: MotifCast, S: MotifStage, ms: number, path: PathId | null) {
  if (held) held.stop = true; const me = (held = { stop: false }), s = shotOf(q.form, path)!, hold = 260, life = ms + hold, U = q.unit;
  if (typeof s === "string") return gatherScene(s, q, S, ms, me);
  const n = q.lite ? min(8, s.n) : s.n, ring = s.wait === "vong"; S.pose(0, life, s.wait === "tay" ? "thu" : s.wait === "dam" ? "troi" : "an"); if (s.wait === "tay") q = { ...q, hand: fistOf(q, S).fist };
  for (const back of ring ? [true, false] : [false]) S.add(0, life, (g, k) => {
    if (me.stop) return; const t = k * life, u = clamp(t / ms), out = clamp((life - t) / 90);
    for (let i = 0; i < n; i++) { const born = (i / n) * 0.5, z = clamp((u - born) / 0.3); if (z <= 0) continue; const p = seat(q, s, i, n, u, t); if (ring && back !== p.y < q.from.y - 38) continue; S.glow(g, p.x, p.y, U * 0.5 * s.long * (0.5 + 0.5 * z), q.rgb, (0.55 - 0.3 * z) * out); draw(g, S, s, p.x, p.y, p.ang, U, t + i * 97, soft(z * 1.4) * out, 0.55 + 0.45 * spring(z)); }
    if (!q.lite && s.dust && Math.random() < 0.5) { const p = seat(q, s, (Math.random() * n) | 0, n, u, t); S.bit({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 30, vy: 12, life: 0.5, r: s.dust === "tuyet" ? 8 : 2.6, ...BITS[s.dust] }); }
  }, back ? q.from.y - 1 : undefined);
}

export function castFly(q: MotifCast, S: MotifStage, path: PathId | null) {
  const cold = !held; if (held) held.stop = true; held = null; const s = shotOf(q.form, path)!; if (typeof s === "string") return castScene(s, q, S);
  const U = q.unit, n = q.lite ? min(8, s.n) : s.n, gap = gapOf(n), body = { x: q.to.x, y: q.to.y - 24 }, far = hypot(q.to.x - q.from.x, (q.to.y - q.from.y) / q.squash) / U, F = flight(far), spray = sprayer(q, S), aim = atan2(body.y - q.hand.y, body.x - q.hand.x), side = cos(aim) < -0.05 ? -1 : 1, spots = q.cells.length ? q.cells : null, cage = q.form?.f === "lao";
  if (q.big) S.dusk(0.42, F + n * gap + TIME.stay); const point: FightPose = s.wait === "tay" || s.way === "nem" ? "nem" : s.way === "roi" ? "troi" : "thuong"; S.pose(0, 340 + n * gap, point); q = { ...q, hand: S.stand(point).tip }; // vật trên tay thì vung ném; cả đàn kiếm, tên thì chỉ tay ra lệnh
  for (let i = 0; i < n; i++) {
    const wait = i * gap, last = i === n - 1, seed = i * 5.3, h = seat(q, s, i, n, 1, (cold ? 0 : TIME.gather) + wait), spot = spots && i % 2 ? spots[(i >> 1) % spots.length] : null;
    const ringed = cage ? { x: q.to.x + cos((i / n) * TAU) * U * 0.78, y: q.to.y + sin((i / n) * TAU) * U * 0.78 * q.squash } : null, goal: P = ringed ?? (spot ? { x: spot.x, y: spot.y - 16 } : { x: body.x + (n > 1 && !last ? (rnd(seed) - 0.5) * 34 : 0), y: body.y + (n > 1 && !last ? (rnd(seed + 1) - 0.5) * 30 : 0) });
    const from: P = s.way === "roi" ? { x: goal.x - side * (cage ? 26 : 150), y: goal.y - 330 } : h, bend = s.way === "cong" ? (i % 2 ? 1 : -1) * U * (0.35 + 0.5 * rnd(seed + 2)) : 0, lift = s.way === "nem" ? U * (1 + far * 0.28) : 0, over = s.end === "xuyen" ? U * 1.5 : 0, dir = atan2(goal.y - from.y, goal.x - from.x);
    const at = (u: number): P => { const e = u ** (s.way === "roi" ? 1.7 : 1.25); return { x: mix(from.x, goal.x, e) - sin(dir) * bend * sin(PI * e), y: mix(from.y, goal.y, e) + cos(dir) * bend * sin(PI * e) - lift * 4 * e * (1 - e) }; };
    const face = (u: number) => { const a = at(max(0, u - 0.03)), b = at(min(1, u + 0.03)); return atan2(b.y - a.y, b.x - a.x); }, tip = s.end === "cam" ? 0.3 * s.long * U : 0; // cắm: mũi ngập vào trong, thân còn thò ra
    S.add(wait, F + (s.end === "cam" ? TIME.stay : s.end === "xuyen" ? 260 : 20), (g, k) => {
      const t = k * (F + (s.end === "cam" ? TIME.stay : s.end === "xuyen" ? 260 : 20)), u = clamp(t / F), rest = t - F, p = at(u), a = face(min(0.97, u)), show = cold ? clamp(t / 140) : 1;
      if (rest <= 0) { const m = 3, from0 = s.wait === "tay" ? 0 : clamp(u * 4); for (let j = q.lite || n > 9 ? 0 : m; j > 0; j--) { const w = u - j * 0.045; if (w > 0) { const o = at(w); draw(g, S, s, o.x, o.y, face(w), U, t - j * 20 + seed * 30, 0.2 * (1 - j / (m + 1)) * from0); } }
        const lead = turn(h.ang, a, s.way === "roi" ? 1 : clamp(u * 7)); streak(g, q, at, u, U * 0.05 * min(1.6, s.long)); draw(g, S, s, p.x - cos(a) * tip * u, p.y - sin(a) * tip * u, lead, U, t + seed * 30, show); S.glow(g, p.x, p.y, U * 0.34 * s.long, q.rgb, 0.4); return; }
      if (s.end === "cam") { const fade = 1 - soft((rest - TIME.stay * 0.45) / (TIME.stay * 0.5)), shake = Math.exp(-rest / 60) * sin(rest / 9) * 0.09; draw(g, S, s, goal.x - cos(a) * tip, goal.y - sin(a) * tip, a + shake, U, t, fade); }
      else if (s.end === "xuyen") { const z = rest / 260; draw(g, S, s, goal.x + cos(a) * over * z, goal.y + sin(a) * over * z, a, U, t + seed * 30, 1 - z); }
    }, s.end === "cam" && cage ? goal.y + 1 : undefined);
    // chạm đích
    const hit = wait + F; if (last || !i || (n > 3 && i % 4 === 2)) S.hit(goal, hit, last); if (s.dust) spray(goal, hit, last ? 16 : 8, { ...BITS[s.dust], g: s.dust === "tuyet" ? -20 : 620, life: 0.7, r: s.dust === "tuyet" ? 15 : 5 }, s.dust === "tuyet" ? 130 : 280, 0.6); else spray(goal, hit, last ? 12 : 5, { rgb: q.rgb, shape: "tia", life: 0.32, r: 2.8 }, 420, 0.1);
    if (s.end === "vo" && s.dust === "tuyet") spray(goal, hit, 9, { rgb: "206, 238, 255", shape: "manh", g: 620, life: 0.6, r: 5 }, 260, 0.7);
    if (s.end === "no") {
      if (s.id === "lua") S.more("bienlua", hit, last ? 1 : 0.55, { x: goal.x, y: goal.y + 22 }); else if (s.id === "dung-nham" && !s.c) { S.more("bienlua", hit, 1.15); S.more("datroi", hit, 0.8); spray(goal, hit, 18, { rgb: "255, 120, 30", shape: "dom", g: 700, life: 0.9, r: 5 }, 380, 0.9); }
      else { blast(q, S, goal, hit, s.long * 0.62, s.c ? rgbOf(s.c) : q.rgb); if (s.id === "set") spray(goal, hit, 14, { rgb: "255, 255, 255", shape: "tia", life: 0.25, r: 2.2 }, 560, 0); }
    }
    if (last) S.quake(q.to, hit, U * (s.end === "no" ? 1.9 : 1.1));
  }
}
/** Vệt gió nhọn đuôi kéo theo sau */
function streak(g: G, q: MotifCast, at: (u: number) => P, u: number, w: number) {
  if (q.lite || u < 0.04) return; const N = 8, L: P[] = [], R: P[] = []; for (let i = 0; i <= N; i++) { const v = max(0, u - (0.26 * i) / N), p = at(v), o = at(max(0, v - 0.02)), a = atan2(p.y - o.y, p.x - o.x), h = w * (1 - i / N) * min(1, u * 5); L.push({ x: p.x - sin(a) * h, y: p.y + cos(a) * h }); R.unshift({ x: p.x + sin(a) * h, y: p.y - cos(a) * h }); }
  g.beginPath(); [...L, ...R].forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.fillStyle = `rgba(${q.rgb}, .38)`; g.fill();
}
/** Nổ sáng: quầng, tia nhọn, vành loang */
function blast(q: MotifCast, S: MotifStage, p: P, wait: number, size: number, rgb: string) {
  const R = q.unit * size; S.add(wait, 640, (g, k) => { const o = 1 - (1 - k) ** 3, f = 1 - k; S.glow(g, p.x, p.y, R * (0.9 + o), rgb, 0.9 * f); S.glow(g, p.x, p.y, R * 0.6, "255, 255, 255", f * f); g.save(); g.translate(p.x, p.y); g.globalAlpha *= f; for (let i = 0; i < 11; i++) { g.save(); g.rotate((i / 11) * TAU + 0.3); g.fillStyle = i % 2 ? "#fffdf0" : `rgb(${rgb})`; spindle(g, R * 0.25 * o, R * (0.8 + 0.8 * rnd(i + 2)) * (0.3 + o), 5 * f + 0.8, 0.3); g.restore(); } g.strokeStyle = `rgb(${rgb})`; g.lineWidth = 7 * f; g.beginPath(); g.ellipse(0, 0, R * 1.5 * o, R * 1.2 * o, 0, 0, TAU); g.stroke(); g.restore(); });
}

// ── Cảnh riêng ──
const PLATES = 16;
// Phi tiêu sao: thép thật, cỡ vừa kẹp ngón tay, vung tay là bay gần như thẳng, xoay tít quanh trục rồi cắm phập vào địch. Theo truyện Tinh Phiêu Cổ hay lẫn trong hoá thạch hình phi tiêu; số phi tiêu, tốc độ, cỡ TỰ ĐẶT
const DART = { r: 0.24, spin: 7.5, tilt: 0.46, fly: 210, far: 46, stay: 760 }; // bán kính (ô) · vòng quay mỗi giây · đĩa nhìn nghiêng dẹt còn mấy phần · bay (mili giây, thêm `far` mỗi ô) · cắm lại bao lâu
/** mua: phi tiêu từ trên cao đổ xuống như mưa */
const dartPlan = (F: SkillForm) => { const mua = !!F.v?.includes("mua"), n = mua ? 16 : F.n ?? 3; return { mua, n, gap: mua ? 52 : n > 4 ? 105 : 170, fly: (cells: number) => (mua ? 430 : DART.fly + DART.far * min(6, cells)) }; };
/** Một chiếc phi tiêu. `ang`: đang bay về đâu · tilt: mặt phẳng nghiêng (1 là nhìn thẳng mặt) · spin: đã quay bao nhiêu (rad) · blur: quay nhanh tới mức nhoè thành đĩa · stuck: đã cắm, giấu phần lưỡi ngập bên trong */
function dart(g: G, x: number, y: number, r: number, ang: number, tilt: number, spin: number, blur: number, a: number, c: string, stuck = false) {
  const m = piece("phi-tieu", c, c ? "doi" : "bong"); if (!m || a <= 0.01) return; const k = (r * 2) / m.w, old = g.globalAlpha, one = (turn: number, al: number) => { g.save(); g.rotate(turn); g.scale(k, k); g.globalAlpha = old * a * al; g.drawImage(m.el, -m.j[0], -m.j[1]); g.restore(); };
  g.save(); g.translate(x, y); g.rotate(ang); if (stuck) { g.beginPath(); g.rect(-r * 1.4, -r * 1.4, r * 2.02, r * 2.8); g.clip(); } g.scale(1, tilt);
  g.save(); g.translate(0, (r * 0.16) / tilt); g.rotate(spin); g.scale(k, k); g.globalAlpha = old * a * 0.55 * (1 - blur * 0.5); g.filter = "none"; const edge = piece("phi-tieu", "#1c2430", "doi"); if (edge) g.drawImage(edge.el, -edge.j[0], -edge.j[1]); g.restore(); // bề dày của lưỡi thép
  if (blur > 0.05) { const d = g.createRadialGradient(0, 0, r * 0.15, 0, 0, r); d.addColorStop(0, `rgba(226, 238, 252, ${0.1 * blur * a})`); d.addColorStop(0.72, `rgba(196, 214, 238, ${0.42 * blur * a})`); d.addColorStop(1, "rgba(150, 176, 214, 0)"); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); for (let j = 4; j > 0; j--) one(spin - j * 0.2 * blur, 0.2 * blur); }
  one(spin, 1 - 0.3 * blur); if (blur > 0.05) { g.globalAlpha = old; g.lineCap = "round"; g.strokeStyle = `rgba(255, 255, 255, ${0.85 * blur * a})`; g.lineWidth = 1.3; for (const o of [-2.2, 0.95]) { g.beginPath(); g.arc(0, 0, r * 0.82, o, o + 0.7); g.stroke(); } } // vệt sáng thép đứng yên trên đĩa đang quay
  g.restore();
}
/** Ánh thép loé hình chữ thập */
function gleam(g: G, x: number, y: number, r: number, a: number) { if (a <= 0.02) return; g.save(); g.translate(x, y); g.globalAlpha *= a; g.fillStyle = "#ffffff"; for (const z of [0, PI / 2]) { g.save(); g.rotate(z + 0.2); spindle(g, -r, r, r * 0.09, 0.5); g.restore(); } g.restore(); }
/** Phi tiêu thứ `i` lúc còn trên tay hoặc quanh người. fist: nắm tay trước mặt ở thế thủ */
function dartSeat(q: MotifCast, d: ReturnType<typeof dartPlan>, i: number, t: number, fist: P, side: number) {
  const U = q.unit; if (d.mua) { const col = (i % 4) - 1.5, row = (i / 4) | 0; return { x: q.from.x - side * U * 0.1 + col * U * 0.5 + (row % 2) * 12, y: q.from.y - U * (2 + row * 0.34) + sin(t / 170 + i) * 3, ang: PI / 2 - side * 0.4 }; }
  if (d.n > 4) { const a = -PI * 0.95 + (i / (d.n - 1)) * PI * 0.9, R = U * (0.86 + 0.12 * (i % 2)); return { x: q.from.x + cos(a) * R, y: q.from.y - 44 + sin(a) * R * 0.92 + sin(t / 190 + i) * 2, ang: a }; }
  const f = i - (d.n - 1) / 2; return { x: fist.x + side * (5 - abs(f) * 2), y: fist.y - 3 + f * U * 0.15, ang: side < 0 ? PI + f * -0.42 : f * 0.42 }; // kẹp giữa các ngón tay, xoè ra như quạt
}
/** Nắm tay trước mặt ở thế thủ, đo trên mười bộ dáng (xem BODY ở skillPunch.ts) */
const fistOf = (q: MotifCast, S: Pick<MotifStage, "stand">) => { const { face, back } = S.stand("dam"), px = 96 / 439; return { face, fist: { x: q.from.x + face * (back ? 88 : 70) * px, y: q.from.y + 5 - (back ? 345 : 296) * px } }; };
function gatherDart(q: MotifCast, S: MotifStage, ms: number, me: { stop: boolean }) {
  const d = dartPlan(q.form!), U = q.unit, c = q.form?.c === "#f3ead2" ? "#e9dfc4" : "", life = ms + 260, n = q.lite ? min(8, d.n) : d.n, inHand = !d.mua && d.n <= 4, { face, fist } = fistOf(q, S); S.pose(0, life, d.mua ? "troi" : "thu"); if (inHand) S.body(ms * 0.5, ms * 0.5 + 240, (k) => me.stop ? {} : ({ x: -face * 5 * soft(k * 2) * (1 - soft((k - 0.85) / 0.15)), turn: -0.06 * soft(k * 2) * (1 - soft((k - 0.85) / 0.15)) * face }));
  S.add(0, life, (g, k) => { if (me.stop) return; const t = k * life, u = clamp(t / ms), out = clamp((life - t) / 90), pull = inHand ? -face * 5 * soft((u - 0.5) * 4) : 0; for (let i = 0; i < n; i++) { const z = clamp((u - (i / n) * 0.42) / 0.26); if (z <= 0) continue; const p = dartSeat(q, d, i, t, fist, face), fast = inHand ? 0 : soft((u - 0.45) / 0.45), pop = spring(z), x = p.x + pull; S.glow(g, x, p.y, U * 0.42 * (1.5 - z), q.rgb, 0.7 * (1 - z * 0.75) * out); dart(g, x, p.y, U * DART.r * (0.4 + 0.6 * pop), p.ang, inHand ? 0.9 : mix(0.85, DART.tilt, fast), inHand ? (1 - soft(z)) * 5 + 0.4 : (t / 1000) * TAU * DART.spin * fast * 0.6 + i, fast * 0.8, soft(z * 1.5) * out, c); if (i % 3 === 0) gleam(g, x + U * 0.08, p.y - U * 0.08, U * 0.24, hump(u, 0.62 + i * 0.03, 0.78 + i * 0.03) * out); } });
}
function castDart(q: MotifCast, S: MotifStage) {
  const d = dartPlan(q.form!), U = q.unit, c = q.form?.c === "#f3ead2" ? "#e9dfc4" : "", n = q.lite ? min(8, d.n) : d.n, body = { x: q.to.x, y: q.to.y - 24 }, far = hypot(q.to.x - q.from.x, (q.to.y - q.from.y) / q.squash) / U, F = d.fly(far), { face: side, fist } = fistOf(q, S), toss = S.stand("nem").tip, inHand = !d.mua && d.n <= 4, r = U * DART.r, spray = sprayer(q, S); if (q.big) S.dusk(0.4, F + n * d.gap + 500);
  const throws = Array.from({ length: n }, (_, i) => i * d.gap), swing = (t: number) => { let e = 0; for (const w of throws) { const h = t - w, v = h < -70 ? 0 : h < 0 ? -0.6 * soft((h + 70) / 70) : h < 45 ? mix(-0.6, 1, (h / 45) ** 0.7) : 1 - soft((h - 45) / 130); if (abs(v) > abs(e)) e = v; } return e; }; // ngả tay ra sau rồi vụt tới
  S.pose(0, n * d.gap + 760, d.mua ? "troi" : "thu"); if (d.mua) S.pose(60, n * d.gap + 200, "nem"); else if (inHand) for (const w of throws) S.pose(w, 120, "nem"); else S.pose(20, n * d.gap + 160, "thuong"); if (!d.mua) S.body(0, n * d.gap + 260, (k) => { const e = swing(k * (n * d.gap + 260)); return { x: side * 6 * e, turn: side * 0.08 * e }; });
  for (let i = 0; i < n; i++) {
    const wait = i * d.gap, last = i === n - 1, h = inHand ? { ...toss, ang: 0 } : dartSeat(q, d, i, 850 + wait, fist, side), ground = d.mua && !last && i % 3 !== 0, spot = d.mua && q.cells.length ? q.cells[i % q.cells.length] : null, goal: P = ground ? { x: (spot?.x ?? q.to.x) + (rnd(i) - 0.5) * U * 1.1, y: (spot?.y ?? q.to.y) + (rnd(i + 5) - 0.5) * U * 0.7 } : { x: body.x + (last ? 0 : (rnd(i * 5) - 0.5) * 28), y: body.y + (last ? -4 : (rnd(i * 5 + 1) - 0.5) * 26) };
    const from: P = d.mua ? { x: goal.x - side * U * 1.7, y: goal.y - U * 6 } : h, dir = atan2(goal.y - from.y, goal.x - from.x), bend = d.mua ? 0 : (d.n > 4 ? U * (0.3 + 0.35 * rnd(i + 2)) : U * 0.1) * (i % 2 ? 1 : -1), at = (u: number): P => { const e = u ** 1.08; return { x: mix(from.x, goal.x, e) - sin(dir) * bend * sin(PI * e), y: mix(from.y, goal.y, e) + cos(dir) * bend * sin(PI * e) - (d.mua ? 0 : U * 0.1 * sin(PI * e)) }; }, face = (u: number) => { const a = at(max(0, u - 0.03)), b = at(min(1, u + 0.03)); return atan2(b.y - a.y, b.x - a.x); };
    const end = face(0.98), lean = ground ? PI / 2 - side * 0.5 : end, life = F + DART.stay, whirl = (t: number) => (t / 1000) * TAU * DART.spin * (side < 0 ? -1 : 1) + i, still = whirl(F) - (whirl(F) % (PI / 2)) + PI / 4 + 0.07;
    if (!d.mua && wait > 0) S.add(0, wait, (g, k) => { const t = k * wait, p = dartSeat(q, d, i, 850 + t, fist, side), e = inHand ? swing(t) : 0; if (inHand && e > 0.3) return; dart(g, p.x + side * 6 * e, p.y, r, p.ang, d.n > 4 ? DART.tilt : 0.9, d.n > 4 ? whirl(t) * 0.6 : 0.4, d.n > 4 ? 0.8 : 0, 1, c); }); // chưa tới lượt thì còn nằm trên tay
    S.add(wait, life, (g, k) => {
      const t = k * life, u = clamp(t / F), rest = t - F; if (rest <= 0) {
        const p = at(u), N = 9, L: P[] = [], R: P[] = []; for (let j = 0; j <= N; j++) { const v = max(0, u - ((d.mua ? 0.2 : 0.34) * j) / N), o = at(v), b = at(max(0, v - 0.02)), an = atan2(o.y - b.y, o.x - b.x), w = r * 0.24 * (1 - j / N) ** 1.3 * min(1, u * 6); L.push({ x: o.x - sin(an) * w, y: o.y + cos(an) * w }); R.unshift({ x: o.x + sin(an) * w, y: o.y - cos(an) * w }); }
        const back = L[N], c0 = g.createLinearGradient(back.x, back.y, p.x, p.y); c0.addColorStop(0, `rgba(${q.rgb}, 0)`); c0.addColorStop(0.6, `rgba(${q.rgb}, .5)`); c0.addColorStop(1, "rgba(255, 255, 255, .95)"); g.fillStyle = c0; g.beginPath(); [...L, ...R].forEach((z, j) => (j ? g.lineTo(z.x, z.y) : g.moveTo(z.x, z.y))); g.closePath(); g.fill(); // vệt gió mảnh, đuôi nhọn
        dart(g, p.x, p.y, r, face(u), DART.tilt, whirl(t), 1, 1, c); if (i % 2 === 0) gleam(g, p.x, p.y, r * 1.25, 0.75 * hump(u, 0.3, 0.55)); return; }
      const fade = 1 - soft((rest - DART.stay * 0.62) / (DART.stay * 0.36)), quiver = Math.exp(-rest / 85) * sin(rest / 7.5) * 0.17, sink = r * 0.62; dart(g, goal.x - cos(lean) * sink, goal.y - sin(lean) * sink, r, lean + quiver, mix(DART.tilt, 0.78, soft(rest / 60)), still, 0, fade, c, true); gleam(g, goal.x - cos(lean) * r, goal.y - sin(lean) * r - 2, r * 1.3, 0.9 * (1 - soft(rest / 130)));
    }, ground ? goal.y : undefined);
    const hit = wait + F; if (last || !d.mua || i % 4 === 0) S.hit(ground ? { x: goal.x, y: goal.y - 6 } : goal, hit, last); if (!ground) S.shove(q.to, dir, last ? 9 : 4, hit, 18);
    spray(goal, hit, last ? 12 : 7, { rgb: i % 2 ? "255, 255, 255" : "206, 226, 255", shape: "tia", g: 360, life: 0.3, r: 1.9 }, 330, 0.35); if (ground) S.at(hit, () => { for (let j = 0; j < 2; j++) S.bit({ x: goal.x, y: goal.y, vx: (Math.random() - 0.5) * 60, vy: -24, g: 20, life: 0.45, r: 5, rgb: "198, 182, 150", shape: "khoi" }); }); else spray(goal, hit, 4, { rgb: q.rgb, shape: "dom", life: 0.5, r: 2.4 }, 120, 0.4);
    if (last) { S.quake(q.to, hit, U * 0.9); S.add(hit, 260, (g, k) => gleam(g, goal.x, goal.y, U * (0.6 + 0.9 * k), 1 - k)); }
  }
}
function gatherScene(id: Scene, q: MotifCast, S: MotifStage, ms: number, me: { stop: boolean }) {
  if (id === "tieu") return gatherDart(q, S, ms, me);
  const U = q.unit, hold = 260, life = ms + hold, aim = atan2(q.to.y - 24 - q.hand.y, q.to.x - q.hand.x), side = cos(aim) < -0.05 ? -1 : 1, body = { x: q.from.x, y: q.from.y - 46 }, on = (f: (g: G, t: number, u: number, a: number) => void, y?: number) => S.add(0, life, (g, k) => { if (!me.stop) f(g, k * life, clamp((k * life) / ms), clamp((life - k * life) / 90)); }, y);
  if (id === "khoan") { S.pose(0, life, "thu"); q = { ...q, hand: fistOf(q, S).fist }; } // mũi khoan mọc trên nắm tay
  if (id === "khoan") return on((g, t, u, a) => { drill(g, S, q, q.hand, aim, U * (0.25 + 1.05 * soft(u * 1.2)), t, a * soft(u * 3)); if (Math.random() < 0.6) S.bit({ x: q.hand.x + (Math.random() - 0.5) * 60 * (1 - u), y: q.hand.y + (Math.random() - 0.5) * 60, vx: 0, vy: 40, g: 300, life: 0.4, r: 3, rgb: "96, 190, 240", shape: "dom" }); });
  if (id === "hong") return on((g, t, u, a) => { S.glow(g, body.x, body.y, U * 1.6 * u, "255, 206, 80", 0.7 * a); wings(g, body, U * 1.5 * (0.3 + 0.7 * soft(u * 1.6)), 0.25 + 0.4 * soft(u * 1.6) + 0.16 * sin(t / 120), a * soft(u * 2.5)); }, q.from.y - 1);
  if (id === "nhin") return on((g, t, u, a) => { const e = { x: q.from.x + side * 7, y: q.from.y - 80 }; for (const x of [-4, 5]) { S.glow(g, e.x + x, e.y, 6 + 16 * u, q.rgb, a * (0.5 + 0.4 * sin(t / 50))); S.glow(g, e.x + x, e.y, 4 + 3 * u, "255, 255, 255", a * u); } });
  if (id === "chong") return on((g, t, u, a) => { const s: Shot = { id: "kiem", n: 7, long: 1.7, wait: "quat", way: "cong", end: "cam", c: "#4a4660", how: "hon" }, join = soft((u - 0.55) / 0.4), top = { x: body.x - side * U * 0.35, y: body.y - U * 1.25 }; for (let i = 0; i < s.n; i++) { const z = clamp((u - i * 0.05) / 0.2), p = seat(q, s, i, s.n, min(u, 0.6), t); draw(g, S, s, mix(p.x, top.x, join), mix(p.y, top.y, join), turn(p.ang, -PI / 2 - side * 0.5, join), U, t, a * z * mix(0.75, i ? 0.35 : 1, join), 1 + 0.75 * join); } S.glow(g, top.x, top.y, U * 1.2 * join, "120, 110, 170", 0.5 * a * join); });
  if (id === "giap") { for (const back of [true, false]) on((g, t, u, a) => { for (let i = 0; i < PLATES; i++) { const lock = soft((u - 0.25 - (i / PLATES) * 0.4) / 0.28), an = i * 2.4 + t / 380, R = U * (1.6 - 0.5 * rnd(i)), far = sin(an) < 0; if (lock < 0.98 && far !== back) continue; if (lock >= 0.98 && back) continue; const x = mix(body.x + cos(an) * R, body.x + (rnd(i + 3) - 0.5) * 30, lock), y = mix(body.y + sin(an) * R * 0.5 - U * 0.3 * (rnd(i + 5) - 0.5), q.from.y - 14 - rnd(i + 7) * 62, lock); put(g, "vay-giap", x, y, an * (1 - lock) + lock * PI / 2, 0.26 - 0.1 * lock, undefined, a * soft(u * 4)); } if (!back) S.glow(g, body.x, body.y, U * hump(u, 0.8, 1.02), "255, 214, 120", 0.9); }, q.from.y + (back ? -1 : 1)); return; }
  return on((g, t, u, a) => { for (let i = 0; i < 4; i++) { const an = (i / 4) * TAU + t / 360; put(g, "khoai", body.x + cos(an) * U * 0.8, body.y + 14 + sin(an) * U * 0.3, an, 0.36 * spring(clamp(u * 3 - i * 0.3)), undefined, a * clamp(u * 3 - i * 0.3)); } }); // chon
}
/** Mũi khoan nước: thân vẽ tay, bên trên là các rãnh xoắn chạy liên tục nên trông như đang xoay */
function drill(g: G, S: MotifStage, q: MotifCast, at: P, ang: number, L: number, t: number, a: number) {
  const m = piece("khoan"); if (!m || a <= 0.01) return; const k = L / (m.w * 0.94), H = m.h * k * 0.42; g.save(); g.globalAlpha *= a; g.translate(at.x, at.y); g.rotate(ang); g.scale(1, cos(ang) < 0 ? -1 : 1); g.save(); g.scale(k, k * (1 + 0.05 * sin(t / 22))); g.drawImage(m.el, -m.w * 0.08, -m.j[1]); g.restore();
  g.lineCap = "round"; for (let i = 0; i < 6; i++) { const u = (t / 260 + i / 6) % 1, x = L * (0.02 + 0.86 * u), h = H * (1 - u) ** 0.85, o = sin(PI * u); g.strokeStyle = `rgba(255, 255, 255, ${0.9 * o})`; g.lineWidth = 0.8 + 2.6 * (1 - u); g.beginPath(); g.moveTo(x - h * 0.5, -h); g.quadraticCurveTo(x + h * 0.55, 0, x + h * 0.25, h); g.stroke(); g.strokeStyle = `rgba(24, 92, 150, ${0.5 * o})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - h * 0.5 - 4, -h); g.quadraticCurveTo(x + h * 0.55 - 4, 0, x + h * 0.25 - 4, h); g.stroke(); } g.restore(); S.glow(g, at.x + cos(ang) * L * 0.4, at.y + sin(ang) * L * 0.4, L * 0.5, q.rgb, 0.4 * a);
}
/** Đôi cánh én xoè hai bên sau lưng. `open`: vểnh lên bao nhiêu (rad) */
function wings(g: G, at: P, size: number, open: number, a: number) { const w = axis("canh-en"), k = size / max(60, w.len); for (const d of [-1, 1]) { g.save(); g.translate(at.x + d * 5, at.y - 14); g.scale(d, 1); put(g, "canh-en", 0, 0, -open, k, k, a); g.restore(); } }
function castScene(id: Scene, q: MotifCast, S: MotifStage) {
  if (id === "tieu") return castDart(q, S); if (id === "khoan") { S.pose(0, 1300, "dam"); q = { ...q, hand: S.stand("dam").tip }; }
  const U = q.unit, body = { x: q.to.x, y: q.to.y - 24 }, spray = sprayer(q, S), aim = atan2(body.y - q.hand.y, body.x - q.hand.x), side = cos(aim) < -0.05 ? -1 : 1, D = hypot(body.x - q.hand.x, body.y - q.hand.y), T = flyTime(q.form, null)!; if (q.big) S.dusk(0.42, T.hold);
  if (id === "khoan") { // thúc mũi khoan tới, khoan xoáy một lúc rồi rút
    const land = 340, grind = 700, life = land + grind + 260; S.add(0, life, (g, k) => { const t = k * life, u = soft(t / land), out = 1 - soft((t - land - grind) / 260), jab = t > land ? sin(t / 34) * 3 : 0, L = mix(U * 1.3, max(U * 1.35, D + U * 0.55), u); drill(g, S, q, { x: q.hand.x + cos(aim) * jab, y: q.hand.y + sin(aim) * jab }, aim, L, t * 1.5, out); });
    for (let i = 0; i < 4; i++) { const w = land + i * (grind / 4); S.hit(body, w, i === 3); spray(body, w, i === 3 ? 26 : 13, { rgb: i % 2 ? "200, 236, 255" : "96, 190, 240", shape: "dom", g: 760, life: 0.7, r: 5 }, 360, 0.8); } spray(body, land, 10, { rgb: "214, 240, 255", shape: "khoi", life: 0.7, r: 16 }, 150, 0.3); S.quake(q.to, land + 40, U * (q.big ? 2 : 1.2)); return;
  }
  if (id === "hong") { // hoá sao băng vàng có cánh, vút qua người địch rồi bay lên
    const fly = 420, past = 520, a = { x: q.from.x, y: q.from.y - 46 }, end = { x: body.x + side * U * 3.4, y: body.y - U * 2.6 }, pos = (t: number): P => { if (t < fly) { const e = (t / fly) ** 1.5; return { x: mix(a.x, body.x, e), y: mix(a.y, body.y, e) - U * 0.9 * sin(PI * e) }; } const e = soft((t - fly) / past); return { x: mix(body.x, end.x, (t - fly) / past), y: mix(body.y, end.y, e) }; };
    S.body(0, fly + past + 260, (k) => ({ a: k < 0.1 ? 1 - k * 10 : soft((k - 0.8) / 0.2) })); // chính người ra chiêu bay đi
    S.add(0, fly + past, (g, k) => { const t = k * (fly + past), p = pos(t), o = pos(max(0, t - 16)), an = atan2(p.y - o.y, p.x - o.x) || aim, f = 1 - soft((t - fly - past * 0.5) / (past * 0.5)); for (let i = 16; i > 0; i--) { const z = pos(max(0, t - i * 11)); S.glow(g, z.x, z.y, U * 0.6 * (1 - i / 18), i % 3 ? "255, 200, 70" : "255, 250, 214", 0.5 * f * (1 - i / 17)); } g.save(); g.translate(p.x, p.y); g.rotate(an); g.globalAlpha *= f; for (const y of [-1, 1]) { const w = axis("canh-en"); g.save(); g.scale(1, y); put(g, "canh-en", -4, -4, PI + 0.5 + 0.1 * sin(t / 40), (U * 1.25) / max(60, w.len), -(U * 1.25) / max(60, w.len)); g.restore(); } g.fillStyle = "rgba(90, 56, 8, .45)"; spindle(g, -U * 1.25, U * 0.78, 15); g.fillStyle = "#ffc93c"; spindle(g, -U * 1.15, U * 0.74, 12); g.fillStyle = "#fffbe4"; spindle(g, -U * 0.7, U * 0.7, 6.5); g.restore(); });
    S.hit(body, fly, true); S.quake(q.to, fly, U * 1.5); blast(q, S, body, fly, 1.15, "255, 206, 80"); spray(body, fly, 20, { rgb: "255, 226, 130", shape: "tia", life: 0.45, r: 3.4 }, 560, 0.2); return;
  }
  if (id === "nhin") { const e = { x: q.from.x + side * 7, y: q.from.y - 80 }, an = atan2(body.y - e.y, body.x - e.x), L = hypot(body.x - e.x, body.y - e.y); S.add(0, 620, (g, k) => { const t = k * 620, u = clamp(t / 180), f = 1 - soft((t - 330) / 290); g.save(); g.translate(e.x, e.y); g.rotate(an); g.globalAlpha *= f; for (const y of [-3.5, 3.5]) for (const [w, c] of [[7, "rgba(20, 44, 38, .35)"], [4.4, `rgb(${q.rgb})`], [1.6, "#ffffff"]] as const) { g.strokeStyle = c; g.lineWidth = w * (0.8 + 0.2 * sin(t / 14)); g.lineCap = "round"; g.beginPath(); g.moveTo(0, y); g.lineTo(L * u, y * 0.4); g.stroke(); } g.restore(); }); S.hit(body, 180, true); blast(q, S, body, 180, 0.6, q.rgb); return; }
  if (id === "chong") { // một thanh đen đặc giáng từ trên xuống
    const s: Shot = { id: "kiem", n: 1, long: 3, wait: "quat", way: "cong", end: "cam", c: "#2c2840", how: "doi" }, hilt = { x: body.x - side * U * 1.35, y: body.y - U * 0.55 }, land = 420, life = land + 760; S.add(0, life, (g, k) => { const t = k * life, u = (t / land) ** 2.4, f = 1 - soft((t - land - 300) / 460), a0 = -PI / 2 - side * 0.5, a1 = side > 0 ? 0.32 : PI - 0.32, an = t < land ? mix(a0, side > 0 ? a1 : a1 - TAU, min(1, u)) : (side > 0 ? a1 : a1 - TAU) + sin(t / 11) * 0.03 * Math.exp(-(t - land) / 90), x = mix(q.from.x - side * U * 0.35, hilt.x, soft(t / land)), y = mix(q.from.y - 46 - U * 1.25, hilt.y, soft(t / land)); if (t < land + 120) for (let j = 6; j > 0; j--) { const w = max(0, (t - j * 14) / land) ** 2.4, b = mix(a0, side > 0 ? a1 : a1 - TAU, min(1, w)); draw(g, S, s, x + cos(b) * U * 1.2, y + sin(b) * U * 1.2, b, U, t, 0.13 * f); } draw(g, S, s, x + cos(an) * U * 1.2, y + sin(an) * U * 1.2, an, U, t, f); }); S.hit(body, land, true); S.quake(q.to, land, U * 2); spray(body, land, 22, { rgb: "255, 236, 190", shape: "tia", life: 0.4, r: 3 }, 560, 0.3); spray(q.to, land, 12, { rgb: "196, 178, 144", shape: "khoi", life: 0.8, r: 18 }, 200, 0.2); return;
  }
  if (id === "giap") { // áo giáp đã ráp xong, bắn tên điện từ lòng bàn tay
    const at = { x: q.from.x, y: q.from.y - 46 }; S.add(0, T.hold, (g, k) => { const a = 1 - soft((k - 0.8) / 0.2); for (let i = 0; i < PLATES; i++) put(g, "vay-giap", at.x + (rnd(i + 3) - 0.5) * 30, q.from.y - 14 - rnd(i + 7) * 62, PI / 2, 0.16, undefined, a); S.glow(g, at.x, at.y, U, "255, 190, 90", 0.3 * a); }, q.from.y + 1);
    const s: Shot = { id: "set", n: 5, long: 1.7, wait: "tay", way: "thang", end: "no", c: "#ffd27a" }; for (let i = 0; i < 5; i++) { const w = i * 170, F = 460, goal = i < 4 && q.cells.length ? { x: q.cells[i % q.cells.length].x, y: q.cells[i % q.cells.length].y - 18 } : body, an = atan2(goal.y - q.hand.y, goal.x - q.hand.x); S.add(w, F, (g, k) => { const e = k ** 1.4; draw(g, S, s, mix(q.hand.x, goal.x, e), mix(q.hand.y, goal.y, e), an, U, k * F + i * 40, min(1, k * 8)); }); S.hit(goal, w + F, i === 4); blast(q, S, goal, w + F, 0.62, "255, 214, 120"); } S.quake(q.to, 4 * 170 + 460, U * 1.7); return;
  }
  // chon: ném xuống, vùi vào đất, đất nứt sáng rồi nổ dây chuyền
  const spots = [q.to, ...q.cells].slice(0, q.lite ? 3 : 5); spots.forEach((p, i) => { const w = i * 70, F = 420, boom = 1000 + i * 150; S.add(w, F, (g, k) => put(g, "khoai", mix(q.hand.x, p.x, k), mix(q.hand.y, p.y, k) - U * 5 * k * (1 - k) * 0.9, k * 9, 0.4)); spray(p, w + F, 7, { rgb: "120, 96, 70", shape: "manh", g: 800, life: 0.5, r: 5 }, 160, 0.9);
    S.add(w + F, boom - w - F, (g, k) => { g.save(); g.translate(p.x, p.y); g.scale(1, q.squash); g.lineCap = "round"; for (let j = 0; j < 6; j++) { const b = boltPath(60), an = (j / 6) * TAU + i; g.save(); g.rotate(an); g.strokeStyle = `rgba(170, 190, 255, ${0.25 + 0.75 * k * (0.6 + 0.4 * sin(k * 60 + j))})`; g.lineWidth = 1 + 2 * k; g.beginPath(); for (let z = 0; z < 60 * soft(k * 1.4); z += 6) g.lineTo(b[z], b[z + 1] * 0.7); g.stroke(); g.restore(); } g.restore(); S.glow(g, p.x, p.y, U * 0.7 * k, "150, 180, 255", 0.7 * k); }, p.y - 1);
    S.more("setgiang", boom, i ? 0.7 : 1, p); S.hit({ x: p.x, y: p.y - 14 }, boom, !i); spray(p, boom, 16, { rgb: "110, 88, 64", shape: "manh", g: 900, life: 0.8, r: 8 }, 340, 1); spray(p, boom, 8, { rgb: "90, 84, 96", shape: "khoi", life: 0.9, r: 20 }, 130, 0.5); }); S.quake(q.to, 1000, U * 2);
}
