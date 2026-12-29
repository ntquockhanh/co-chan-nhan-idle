/**
 * Hiệu ứng chiêu vẽ tay của sân bàn cờ (tờ fx/spells2.webp, cắt bằng tools/cat-hieu-ung.py từ HU-TO-1, 2, 3): chọn hình theo loại chiêu (data/skillForms) và cho mỗi hình một cách chuyển động.
 * Chỉ để nhìn. Hình cụ thể, nhịp và cỡ TỰ CHẾ; màu lấy theo bảng chiêu.
 */
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import type { Bit } from "./dodgeFx";
import { boltPath } from "./inkVfx";
import type { Cue } from "../combat/skillScores";
import type { FightPose } from "../data/fightArt";
import { art, META, PAD, type Drawn } from "./motifSheet";
import { RIGGED, beastTime, castBeast, gatherBeast } from "./skillBeast";
import { airOf, airTime, castAir, gatherAir } from "./skillAir";
import { bindOf, bindTime, castBind, gatherBind } from "./skillBind";
import { bloodOf, bloodTime, castBlood, gatherBlood } from "./skillBlood";
import { birdTime, castBird, gatherBird } from "./skillBird";
import { castClaw, castEdge } from "./skillEdge";
import { PLAIN_LAND, getReady, goStrike, movesFor } from "./skillPose";
import { castFly, flyBeat, flyTime, gatherFly, shotOf } from "./skillFly";
import { castGhost, gatherGhost, ghostOf, ghostTime } from "./skillGhost";
import { castGrip, gatherGrip, gripOf, gripTime } from "./skillGrip";
import { GAP } from "./skillPunch";
import { castLight } from "./skillLight";
import { castSerpent, gatherSerpent, serpentTime } from "./skillSerpent";
import { castSwarm, flockOf, gatherSwarm, swarmTime } from "./skillSwarm";
import { castStream, gatherStream, streamOf, streamTime } from "./skillStream";
import { castTide } from "./skillTide";

/** Ngoài tờ hình còn: khidan viên khí búng tay · chem, nguyet, vuot ở skillEdge · anhsang ở skillLight · rong, ran (gồm cả rết) ở skillSerpent · chim ở skillBird · thu (thú ảnh) ở skillBeast · bay (kiếm, giáo, tên, cầu…) ở skillFly · tay (đấm, vuốt, miệng, cục thịt) ở skillGrip · dan (dơi, ong, kiến, chuột) ở skillSwarm · troi (dây, lồng, gai) ở skillBind · khi (gió, mây, khói, âm) ở skillAir · mau (cầu máu) ở skillBlood */
export type Motif = Drawn | "khidan" | "chem" | "nguyet" | "vuot" | "anhsang" | "rong" | "ran" | "chim" | "thu" | "bay" | "tay" | "dan" | "troi" | "khi" | "nuoc" | "mau";
/** Cách diễn: bay tới · mọc từ đất · xoáy tại chỗ · giáng từ trời · lan toả · rơi · hai nửa chập lại · cháy lan · sóng âm · nuốt · trói */
type Act = "bay" | "moc" | "xoay" | "giang" | "lan" | "roi" | "chap" | "chay" | "am" | "nuot" | "troi";
/** Chém, vuốt, nguyệt nhận diễn ở skillEdge; nước ở skillTide; con vật ở skillSerpent, skillBird */
const ACT: Partial<Record<Drawn, Act>> = { bangtien: "bay", loithuong: "bay", cotthuong: "bay", quyen: "bay", bangmoc: "moc", daygai: "moc", baotuyet: "xoay", locgio: "xoay", setgiang: "giang", docvu: "lan", muasao: "roi", songvan: "chap", hoacau: "bay", bienlua: "chay", datroi: "moc", songam: "am", haccau: "nuot", xich: "troi" };
/** Bề dài hình so với cỡ chiêu */
const LONG: Record<Drawn, number> = { bangtien: 1.25, loithuong: 1.7, cotthuong: 1.35, quyen: 1.2, bangmoc: 1.35, daygai: 1.3, baotuyet: 1.45, locgio: 1.45, setgiang: 1, docvu: 1.65, song: 1.45, muasao: 1.7, quy: 1.2, songvan: 1.7, hoacau: 1.6, bienlua: 1.75, datroi: 1.6, songam: 1.5, haccau: 1.35, xich: 1.35 };
export const FLIGHT = 230;
const SIZE = { base: 1.55, per: 0.5, big: 1.3, max: 5.6 }; // cỡ chiêu tính bằng ô: base + per × s, sát chiêu to hơn
const { sin, cos, PI, min, max, atan2, floor } = Math, TAU = PI * 2, clamp = (v: number) => min(1, max(0, v)), out3 = (k: number) => 1 - (1 - clamp(k)) ** 3, back = (k: number) => { const c = clamp(k) - 1; return 1 + 2.4 * c ** 3 + 1.4 * c ** 2; };
const rnd = (n: number) => { const v = sin(n * 91.7 + 3.1) * 43758.5453; return v - floor(v); };

/** Hình của chiêu; null: loại này chưa có hình vẽ, dùng hiệu ứng lưu phái */
export function motifOf(form: SkillForm | undefined, path: PathId | null): Motif | null {
  if (!form) return path === "loi" ? "setgiang" : null;
  if (flockOf(form)) return "dan";
  if (shotOf(form, path)) return "bay";
  if (gripOf(form, path)) return "tay";
  if (bindOf(form, path)) return "troi";
  if (airOf(form, path)) return "khi";
  if (streamOf(form)) return "nuoc";
  const v = (form.v ?? "").split(" "), is = (w: string) => v.includes(w), ice = form.c === "#c9f1ff" || is("bang") || is("tuyet") || path === "bang", zap = path === "loi" || is("set");
  switch (form.f) {
    case "nguyet": return "nguyet";
    case "dao": return "chem";
    case "tien": return form.c === "#8fb8ff" || is("sao") ? "muasao" : is("dao") ? "chem" : form.c === "#f3ead2" ? "cotthuong" : "bangtien";
    case "giao": return zap ? "loithuong" : is("sang") ? "bangtien" : "cotthuong";
    case "khoan": return "bangtien";
    case "dong": return is("lua") ? "bienlua" : is("sang") ? "anhsang" : "song";
    case "giam": return "song";
    case "loc": return ice ? "baotuyet" : "locgio";
    case "xoay": case "ep": return "locgio";
    case "lao": return is("luoi") ? "setgiang" : form.c === "#6fbf4a" || form.c === "#5c7a34" ? "daygai" : "bangmoc";
    case "day": return is("xich") || ice || form.c === "#cfd6de" || form.c === "#fff0b0" ? "xich" : "daygai";
    case "may": return "songvan";
    case "doc": return "docvu";
    case "quyen": case "lan": return "quyen";
    case "trao": return "vuot";
    case "bui": return "muasao";
    case "niem": return "muasao";
    case "mat": return "quy";
    case "am": return is("quy") ? "quy" : zap ? "setgiang" : "songam";
    case "rong": return is("ret") || (!is("vuot") && !is("sung") && is("lua")) ? "ran" : "rong"; // rắn lửa mọc vuốt mới thành rồng (ch. 314)
    case "lua": return "bienlua";
    case "dat": return "datroi";
    case "cau": return is("nem") ? (path === "quang" || form.c === "#fff0b0" ? "anhsang" : "hoacau") : "haccau";
    case "no": return zap ? "setgiang" : ice ? "bangmoc" : path === "hon" ? "quy" : is("lua") ? "bienlua" : "songam";
    case "dan": return is("bung") ? "khidan" : is("tuyet") ? "bangtien" : is("sao") ? "muasao" : "hoacau";
    case "chim": return "chim";
    case "mau": return "mau";
    case "thu": return [form.beast ?? []].flat().some(RIGGED) ? "thu" : null; // Vạn Ngã (bóng người) diễn ở BoardStage
    default: return zap ? "setgiang" : ice ? "bangmoc" : null; // thú ảnh dùng tranh thú (BoardStage), đòn tay thường: chưa có hình riêng
  }
}

/** Nhuộm sẵn hình lúc đang tụ lực, khỏi khựng khi ra đòn */
export function warmMotif(m: Motif, color: string) { if (m in META) art(m as Drawn, color); if (m === "hoacau" || m === "rong" || m === "ran") art("bienlua", color); if (m === "songvan") art("setgiang", "#a9b8ff"); }

interface P { x: number; y: number }
/** kx, ky: ngang, cao gấp mấy · turn: nghiêng (rad) · a: đậm nhạt */
/** dip: chìm xuống đất mấy điểm ảnh, phần chìm bị che (chỉ cho kẻ trúng chiêu) */
export interface Guise { x?: number; y?: number; kx?: number; ky?: number; turn?: number; a?: number; dip?: number }
export interface MotifCast { m: Motif; form: SkillForm | undefined; color: string; rgb: string; hand: P; from: P; to: P; cells: P[]; name?: string; near: boolean; big: boolean; line: boolean; lite: boolean; unit: number; squash: number; path?: PathId | null; /** diễn nhanh gấp mấy (nút tốc độ của trận), chỉ áp cho cảnh dài (SCENES) */ rate?: number }
/** Sân cho mượn. `y`: chân hình nằm ở đâu, để xếp trước sau với người và thú; bỏ trống thì vẽ trên cùng */
export interface MotifStage {
  add: (wait: number, ms: number, draw: (g: CanvasRenderingContext2D, k: number) => void, y?: number) => void;
  hit: (at: P, wait: number, strong: boolean) => void; glow: (g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) => void; bit: (b: Partial<Bit> & P) => void; at: (wait: number, run: () => void) => void;
  /** xẻ cảnh làm đôi theo đường nghiêng `ang` qua `p`, hai nửa lệch nhau `far` */
  slice: (p: P, ang: number, wait: number, far: number) => void;
  /** đổi dáng chính người ra chiêu trong `ms`: dời, phồng, xoay, mờ đi. `k` từ 0 tới 1 */
  body: (wait: number, ms: number, f: (k: number) => Guise) => void;
  /** vẽ thêm một bóng của người ra chiêu, lệch (x, y) so với chỗ đang đứng */
  me: (g: CanvasRenderingContext2D, o: Guise & { tint?: string }) => void;
  /** vẽ hồn của kẻ đứng ở `at` (null: của người ra chiêu, có thể ở thế `pose` khác với thân), lệch (x, y) so với xác */
  soul: (g: CanvasRenderingContext2D, at: P | null, o: Guise & { rgb: string; pose?: FightPose }) => void;
  /** kẻ đứng ở `at` ăn trọn cú đánh: khựng và bẹp lại `hold` mili giây, rồi văng lùi `far` điểm ảnh theo hướng `dir` và từ từ về chỗ; máy quay giật theo */
  shove: (at: P, dir: number, far: number, wait: number, hold?: number) => void;
  /** kẻ đứng ở `at` bị nhấc, xoay (quanh chân), bẹp trong `ms`. `k` từ 0 tới 1 */
  foe: (at: P, wait: number, ms: number, f: (k: number) => Guise) => void;
  /** kẻ đứng ở `at` to chừng nào trên sân */
  bulk: (at: P) => { w: number; h: number };
  /** cả sân đang hiện rộng, cao bao nhiêu (gốc ở góc trên trái) */
  room: () => { w: number; h: number };
  /** tranh dáng người ra chiêu đang mang, hoặc của thế `pose`. null: chưa tải xong */
  look: (pose?: FightPose) => HTMLImageElement | null;
  /** vẽ trong khung tranh dáng của người ra chiêu (gốc ở góc trên trái, `w` × `h` như bodyOf), đã theo chỗ đứng và cử động lúc này. Chỉ vẽ bằng `g` mà `draw` nhận. `tight`: lớp phủ ôm khít người, tay chân đi tới đâu thì uốn theo tới đó (phần vẽ ra ngoài hình người bị cắt) */
  onBody: (g: CanvasRenderingContext2D, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, tight?: boolean) => void;
  /** người ra chiêu đổi sang thế `pose` trong `ms` mili giây, để động tác tay ăn khớp với hiệu ứng (đổi nhanh, không đổ người theo nhịp đòn thường nữa) */
  pose: (wait: number, ms: number, pose: FightPose) => void;
  /** ở thế `pose` thì đầu tay nằm đâu. Đọc x, y trong lúc vẽ thì được chỗ tay đang đi tới, nên vật cầm trên tay cứ đặt theo đây; đọc lúc xếp lịch thì được chỗ đã vào hẳn thế (`rear`: tay kia, chỉ có ở thế hai tay cách nhau như cầm kích; không có thì như `tip`), quay mặt bên nào, có phải đang quay lưng (đánh lên phía trên) */
  stand: (pose: FightPose) => { tip: P; rear: P; face: 1 | -1; back: boolean };
  /** đầu tay ra chiêu của thế đang đứng lúc này ở đâu: theo tay đang vung, theo cả lúc người nhoài tới (`body`) */
  palm: () => P;
  /** cánh tay trước của người vươn cho bàn tay chạm điểm `to`, được `much` phần (0..1). `k` từ 0 tới 1 */
  reach: (wait: number, ms: number, f: (k: number) => { to: P; much: number }) => void;
  /** giấu cánh tay trước của người trong khoảng ấy: tay của chiêu (tay sắt…) mọc đúng vai ấy, để hiện cả hai thì thành hai tay chồng nhau */
  bare: (wait: number, ms: number) => void;
  /** cảnh sau vành khí bị ép méo đi: vành nở từ bán kính `from` tới `to` trong `ms`. dir, open: chỉ một cung loe quanh hướng ấy (rad); bỏ trống là cả vòng. much: méo mạnh tới đâu */
  warp: (at: P, wait: number, ms: number, o: { from: number; to: number; dir?: number; open?: number; much?: number }) => void;
  dusk: (a: number, ms: number) => void; flash: (rgb: string, a: number, wait: number, ms: number) => void; quake: (p: P, wait: number, r: number) => void;
  /** nối thêm một hình trong tờ vào đích, hoặc vào chỗ `at` */
  more: (m: Drawn, wait: number, size: number, at?: P) => void;
}
const later = (S: MotifStage, wait: number): MotifStage => ({ ...S, add: (w, ms, d, y) => S.add(w + wait, ms, d, y), hit: (p, w, b) => S.hit(p, w + wait, b), at: (w, r) => S.at(w + wait, r), slice: (p, a, w, f) => S.slice(p, a, w + wait, f), flash: (c, a, w, ms) => S.flash(c, a, w + wait, ms), quake: (p, w, r) => S.quake(p, w + wait, r), warp: (p, w, ms, o) => S.warp(p, w + wait, ms, o), shove: (p, d, f, w, h) => S.shove(p, d, f, w + wait, h), pose: (w, ms, z) => S.pose(w + wait, ms, z), foe: (p, w, ms, f) => S.foe(p, w + wait, ms, f) });

/** Viên khí nén bằng đầu ngón cái, tâm ở (x, y) */
export function pellet(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); q.addColorStop(0, "rgba(255, 255, 255, 1)"); q.addColorStop(0.55, "rgba(226, 242, 240, .92)"); q.addColorStop(0.86, "rgba(126, 160, 166, .85)"); q.addColorStop(1, "rgba(52, 78, 88, .7)");
  g.save(); g.globalAlpha *= clamp(a); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
}
/** Thần Đạn Chỉ (nguyên tác ch. 1040): búng viên khí bằng ngón cái, nhanh không né kịp; rồi vô số viên khí bắn theo. Tốc độ, số viên TỰ CHẾ */
const FLICK = { ms: 65, life: 300, pellet: 6.5, first: 40, volley: 260, gap: 38, many: 14, lite: 7 };
function flick(q: MotifCast, S: MotifStage) {
  const { hand, to, lite, rgb } = q, body = { x: to.x, y: to.y - 24 }, ink = "46, 70, 80", N = lite ? FLICK.lite : FLICK.many, side = q.cells.filter((c) => Math.hypot(c.x - to.x, c.y - to.y) < q.unit * 1.3); // chỉ rải sang ô sát đích
  const shot = (wait: number, goal: P, z: number) => {
    const a = atan2(goal.y - hand.y, goal.x - hand.x), L = Math.hypot(goal.x - hand.x, goal.y - hand.y), arrive = FLICK.ms / FLICK.life;
    S.add(wait, FLICK.life, (g, k) => {
      const u = clamp(k / arrive), old = clamp((k - arrive) / (1 - arrive)), head = L * u, tail = L * clamp(u * 1.15 - 0.62 + old * 1.4), fade = 1 - old; g.save(); g.translate(hand.x, hand.y); g.rotate(a);
      // vệt khí bị xé: nhọn ở đuôi, dày nhất ở sát viên khí; viền mực cho nổi trên sân nhạt
      if (head > tail) for (const [w, c, o] of [[5.4, ink, 0.4], [3.4, "214, 234, 232", 0.95], [1.3, "255, 255, 255", 1]] as const) { const h = w * z * (0.35 + 0.65 * fade); g.fillStyle = `rgba(${c}, ${o * fade})`; g.beginPath(); g.moveTo(tail, 0); g.quadraticCurveTo((tail + head) / 2, -h * 0.5, head, -h); g.lineTo(head, h); g.quadraticCurveTo((tail + head) / 2, h * 0.5, tail, 0); g.fill(); }
      // vành khí nén bật ra vuông góc với đường bay, mỗi vành nở từ lúc viên khí đi qua
      for (const at of z > 1 ? [0.16, 0.42, 0.7] : [0.35]) { const t = (k - arrive * at) / 0.62; if (t <= 0 || t >= 1) continue; const r = (6 + 24 * out3(t)) * z; for (const [w, c, o] of [[3, ink, 0.32], [1.5, "255, 255, 255", 0.9]] as const) { g.strokeStyle = `rgba(${c}, ${o * (1 - t)})`; g.lineWidth = w; g.beginPath(); g.ellipse(L * at, 0, r * 0.3, r, 0, 0, TAU); g.stroke(); } }
      if (u < 1) pellet(g, head, 0, FLICK.pellet * z, 1);
      else { // trúng: khí xuyên ra sau lưng thành chùm nhọn, một vành nổ gọn
        const t = out3(old); g.translate(L, 0); for (let i = 0; i < (z > 1 ? 9 : 4); i++) { const b = (rnd(i + wait) - 0.5) * 1.3, far = (26 + 46 * rnd(i + 3)) * z * t, near = far * (0.2 + 0.7 * old), w = 2.6 * z * fade; g.save(); g.rotate(b); g.fillStyle = `rgba(${i % 3 ? "255, 255, 255" : ink}, ${0.9 * fade})`; g.beginPath(); g.moveTo(near, -w); g.lineTo(far, 0); g.lineTo(near, w); g.fill(); g.restore(); }
        for (const [w, c, o] of [[4, ink, 0.35], [2, "255, 255, 255", 0.95]] as const) { g.strokeStyle = `rgba(${c}, ${o * fade})`; g.lineWidth = w * fade; g.beginPath(); g.arc(0, 0, (5 + 26 * t) * z, 0, TAU); g.stroke(); }
      }
      g.restore();
    });
    S.at(wait, () => { for (let i = 0; i < (z > 1 ? 7 : 2); i++) S.bit({ x: hand.x, y: hand.y, vx: -cos(a) * 60 + (Math.random() - 0.5) * 120, vy: -sin(a) * 60 + (Math.random() - 0.5) * 120, life: 0.3, r: 7 * z, rgb: "222, 236, 234", shape: "khoi" }); }); // khí dội ngược ở đầu ngón tay
  };
  shot(FLICK.first, body, 1.25); S.hit(body, FLICK.first + FLICK.ms, true);
  for (let i = 0; i < N; i++) { const t = FLICK.volley + i * FLICK.gap, spot = side.length && i % 3 === 2 ? side[i % side.length] : null, goal = spot ? { x: spot.x, y: spot.y - 16 } : { x: body.x + (rnd(i) - 0.5) * 46, y: body.y + (rnd(i + 20) - 0.5) * 40 }; shot(t, goal, 0.8); if (i === (N >> 1) || i === N - 1) S.hit(goal, t + FLICK.ms, false); }
  S.at(FLICK.first + FLICK.ms, () => { for (let i = 0; i < 12; i++) { const b = Math.random() * TAU; S.bit({ x: body.x, y: body.y, vx: cos(b) * 300, vy: sin(b) * 220, life: 0.3, r: 2.4, rgb, shape: "tia" }); } });
}

/** Bao lâu cho từng đoạn (mili giây): tụ lực, tới lúc chạm đích, tới lúc đã xem đủ */
export interface Stage { gather: number; land: number; hold: number }
interface Scene { time: (form: SkillForm | undefined, path: PathId | null, m: Motif) => Stage; gather: (q: MotifCast, S: MotifStage, ms: number) => void; cast: (q: MotifCast, S: MotifStage) => void }
const serpent: Scene = { time: (form, _, m) => serpentTime({ m, form }), gather: gatherSerpent, cast: castSerpent };
/** Cảnh diễn dài, có lúc hiện hình riêng; trận đấu chờ tới lúc chạm đích mới tính máu */
const SCENES: Partial<Record<Motif, Scene>> = {
  rong: serpent, ran: serpent, chim: { time: (form) => birdTime({ form }), gather: gatherBird, cast: castBird }, thu: { time: (form) => beastTime({ form }), gather: gatherBeast, cast: castBeast },
  bay: { time: (form, path) => flyTime(form, path)!, gather: (q, S, ms) => gatherFly(q, S, ms, q.path ?? null), cast: (q, S) => castFly(q, S, q.path ?? null) },
  tay: { time: gripTime, gather: (q, S, ms) => gatherGrip(q, S, ms, q.path ?? null), cast: (q, S) => castGrip(q, S, q.path ?? null) },
  quy: { time: ghostTime, gather: gatherGhost, cast: castGhost }, nuoc: { time: streamTime, gather: gatherStream, cast: castStream }, mau: { time: bloodTime, gather: gatherBlood, cast: castBlood },
  dan: { time: swarmTime, gather: gatherSwarm, cast: castSwarm }, khi: { time: airTime, gather: (q, S, ms) => gatherAir(q, S, ms, q.path ?? null), cast: (q, S) => castAir(q, S, q.path ?? null) }, troi: { time: bindTime, gather: (q, S, ms) => gatherBind(q, S, ms, q.path ?? null), cast: (q, S) => castBind(q, S, q.path ?? null) },
};
/** null: chiêu thường, diễn trong một nhịp */
export function stageOf(form: SkillForm | undefined, path: PathId | null): Stage | null { const m = motifOf(form, path); return (m && SCENES[m]?.time(form, path, m)) ?? null; }
/** Để phối tiếng: con vật, vật bay, động tác nào · chạm đích lúc giây thứ mấy (đích cách chừng ba ô) · mấy lần chạm, cách nhau bao lâu. null: chiêu thường */
export function cueOf(form: SkillForm | undefined, path: PathId | null): Cue | null {
  const m = motifOf(form, path), st = stageOf(form, path); if (!m || !st) return null; const herd = [form?.beast ?? []].flat().length, shot = m === "bay" ? shotOf(form, path)! : null, grip = m === "tay" ? gripOf(form, path)! : null;
  const act = shot ? (typeof shot === "string" ? shot : shot.id) : grip ? grip.act : m === "khi" ? airOf(form, path)! : m === "troi" ? bindOf(form, path)!.act : m === "dan" ? flockOf(form)! : m === "quy" ? ghostOf(form, path) : m === "nuoc" ? streamOf(form)! : m === "mau" ? bloodOf(form)! : "", [n, gap] = shot ? Object.values(flyBeat(form, path)) : grip?.act === "tay" ? [8, 130] : grip?.act === "dam" ? [max(1, min(3, grip.n ?? 1)), GAP] : m === "thu" ? [max(1, herd), herd > 3 ? 110 : 230] : [1, 0];
  return { act, land: st.land / 1000, n, gap: gap / 1000 };
}
const hasten = <T extends Omit<MotifStage, "more">>(S: T, r = 1): T => (r === 1 ? S : { ...S, add: (w, ms, d, y) => S.add(w / r, ms / r, d, y), hit: (p, w, b) => S.hit(p, w / r, b), at: (w, f) => S.at(w / r, f), body: (w, ms, f) => S.body(w / r, ms / r, f), quake: (p, w, z) => S.quake(p, w / r, z), warp: (p, w, ms, o) => S.warp(p, w / r, ms / r, o), shove: (p, d, f, w, h) => S.shove(p, d, f, w / r, (h ?? 0) / r), pose: (w, ms, z) => S.pose(w / r, ms / r, z), reach: (w, ms, f) => S.reach(w / r, ms / r, f), bare: (w, ms) => S.bare(w / r, ms / r), foe: (p, w, ms, f) => S.foe(p, w / r, ms / r, f), dusk: (a, ms) => S.dusk(a, ms / r) });
const BOLT = { color: "#a9b8ff", rgb: "190, 196, 255" }; // sét luôn ánh tím
/** Lúc đang tụ lực, còn `ms` mili giây nữa mới ra đòn: con vật hiện hình quanh người. false: chiêu này không có cảnh riêng */
export function gatherMotif(q: MotifCast, S: Omit<MotifStage, "more">, ms: number): boolean {
  if (q.form) { const { ready, strike } = movesFor(q.m, q.form, cueOf(q.form, q.path ?? null)?.act ?? "", q.name); getReady(S, ms, ready, strike[0]?.[0]); q = { ...q, hand: S.stand(ready[ready.length - 1]).tip }; }
  const act = SCENES[q.m]?.gather; act?.(q, hasten({ ...S, more: () => {} }, q.rate), ms * (q.rate ?? 1)); return !!act;
}
/** `part`: chỉ là hình nối thêm của một chiêu khác, không đổi tư thế người */
export function castMotif(q0: MotifCast, S0: Omit<MotifStage, "more">, part = false) {
  if (q0.form && !part) { const { strike } = movesFor(q0.m, q0.form, cueOf(q0.form, q0.path ?? null)?.act ?? "", q0.name), T = stageOf(q0.form, q0.path ?? null), r = T ? q0.rate ?? 1 : 1; goStrike(hasten(S0, r), T?.land ?? PLAIN_LAND, T?.hold ?? 1100, strike); q0 = { ...q0, hand: S0.stand(strike[0]?.[0] ?? "thu").tip }; } // tư thế hợp với chiêu, hình rời đúng bàn tay của tư thế ấy
  // đứng sát thì đầu ngón tay đã quá thân địch, lấy từ ngực người ra để hướng đánh không bị ngược
  const q = q0.near ? { ...q0, hand: { x: q0.from.x + (q0.to.x - q0.from.x) * 0.2, y: q0.from.y - 24 + (q0.to.y - q0.from.y) * 0.2 } } : q0;
  const S: MotifStage = { ...S0, more: (o, wait, size, at = q.to) => castMotif({ ...q, m: o, to: at, near: true, cells: [], big: false, form: { f: "no", c: q.color, s: size * 2 }, ...(o === "setgiang" ? BOLT : {}) }, later(S, wait), true) }, m = q.m;
  if (m === "khidan") return flick(q, S);
  if (m === "vuot") return castClaw(q, S);
  if (m === "song") return castTide(q, S);
  if (m === "anhsang") return castLight(q, S);
  if (m === "chem" || m === "nguyet") return castEdge(q, S);
  const scene = SCENES[m]; if (scene) { const r = q.rate ?? 1; return scene.cast(q, { ...hasten(S, r), more: (o: Drawn, w: number, z: number, at?: P) => S.more(o, w / r, z, at) }); }
  const D = m as Drawn, { form: F, color, rgb, hand, to, big, lite, unit: U } = q, [, , w, h, ax, ay] = META[D], s = F?.s ?? 1.6, size = U * min(SIZE.max, (SIZE.base + SIZE.per * s) * (big ? SIZE.big : 1)), k0 = (size * LONG[D]) / max(w, h), n = max(1, F?.n ?? 1), v = (F?.v ?? "").split(" ");
  const body = { x: to.x, y: to.y - 24 }, flight = q.near ? 90 : FLIGHT;
  /** Vẽ hình với điểm neo ở gốc toạ độ. `cut`: chỉ vẽ phần [x0, y0, x1, y1] của hình (0..1) */
  const put = (g: CanvasRenderingContext2D, a: number, kx = k0, ky = kx, cut?: [number, number, number, number]) => {
    const el = art(D, color); if (!el || a <= 0.01) return; const [x0, y0, x1, y1] = cut ?? [0, 0, 1, 1], W = el.width, H = el.height, cw = (x1 - x0) * W, ch = (y1 - y0) * H; if (cw < 1 || ch < 1) return;
    const old = g.globalAlpha; g.globalAlpha = old * min(1, a); g.drawImage(el, x0 * W, y0 * H, cw, ch, (x0 * W - PAD - ax) * kx, (y0 * H - PAD - ay) * ky, cw * kx, ch * ky); g.globalAlpha = old;
  };
  /** Vẽ thành từng lát ngang, lát nào cũng lắc: lốc, hồn, khói như đang chuyển động */
  const wavy = (g: CanvasRenderingContext2D, a: number, kx: number, ky: number, sway: (y: number) => number, y0 = 0, N = lite ? 14 : 22) => { for (let i = 0; i < N; i++) { const p = i / N; if (p + 1 / N < y0) continue; g.save(); g.translate(sway(p), 0); put(g, a, kx, ky, [0, p, 1, min(1, p + 1 / N + 0.004)]); g.restore(); } };
  const spray = (at: P, wait: number, many: number, o: Partial<Bit>, sp = 260, up = 0.5) => S.at(wait, () => { for (let i = 0; i < (lite ? many / 2 : many); i++) { const a = Math.random() * TAU, z = sp * (0.35 + Math.random() * 0.65); S.bit({ x: at.x, y: at.y, vx: cos(a) * z, vy: sin(a) * z * 0.7 - sp * up, ...o, r: (o.r ?? 4) * (0.6 + Math.random() * 0.8), life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.7) }); } });
  const line = (at: P, dx: number, dy: number) => { const a = atan2(dy, dx); return { a, flip: cos(a) < -0.001 ? -1 : 1, at }; }; // đánh sang trái thì lật để hình không lộn ngược

  const grow = (at: P, wait: number, scale: number, life: number, lean = 0) => S.add(wait, life, (g, k) => {
    const up = back(k * (life / 190)), end = clamp((k - 0.8) / 0.2), kk = k0 * scale; g.save(); g.translate(at.x, at.y + 5); g.rotate(lean); S.glow(g, 0, -4, 60 * scale, rgb, 0.4 * (1 - end));
    put(g, 1 - end, kk * (0.6 + 0.4 * min(1, up)), kk * max(0.02, up), [0, 0, 1, 1]);
    if (m === "bangmoc" && !lite) for (let i = 0; i < 5; i++) { const t = (k * 3 + rnd(i)) % 1, gx = (rnd(i + 9) - 0.5) * w * kk * 0.55, gy = -rnd(i + 4) * h * kk * 0.7; S.glow(g, gx, gy, 9 * sin(PI * t), "255, 255, 255", sin(PI * t) * (1 - end)); } // ánh lấp lánh trên mặt băng
    g.restore();
  }, at.y + 1);
  const strike = (at: P, wait: number, scale: number, mirror: 1 | -1) => { // sét thật: loé, tắt, loé lại vài lần trên cùng một đường, nhánh nhỏ đổi mỗi lần
    const forks = Array.from({ length: 4 }, () => boltPath(70 + Math.random() * 60)), tall = 560, life = 460, beats = [0, 0.16, 0.34, 0.5];
    S.add(wait, life, (g, k) => {
      const lit = max(...beats.map((b, i) => (k < b ? 0 : Math.exp(-(k - b) * 13) * [1, 0.75, 0.95, 0.5][i]))), kk = (tall / h) * 0.9; g.save(); g.translate(at.x, at.y + 2);
      put(g, lit * 1.25, kk * 0.62 * mirror * scale, kk); g.globalCompositeOperation = "lighter"; put(g, lit * 0.7, kk * 0.62 * mirror * scale, kk); S.glow(g, 0, -4, 90 * scale, rgb, lit); S.glow(g, 0, -4, 36 * scale, "255, 255, 255", lit);
      const beat = beats.filter((b) => k >= b).length; g.scale(1, q.squash); g.lineCap = g.lineJoin = "round";
      for (let i = 0; i < 4; i++) { const p = forks[(i + beat) % 4]; g.save(); g.rotate(i * 1.57 + beat * 0.8); for (const [lw, c, a] of [[5, rgb, 0.35], [1.6, "255, 255, 255", 0.95]] as const) { g.strokeStyle = `rgba(${c}, ${a * lit})`; g.lineWidth = lw; g.beginPath(); for (let j = 0; j < 130; j += 6) g.lineTo(p[j], p[j + 1]); g.stroke(); } g.restore(); } // điện chạy lan trên mặt đất
      g.restore();
    });
  };
  const fly = (wait: number, ang: number, flip: number, off: number, scale: number, goal: P) => S.add(wait, flight + 130, (g, k) => {
    const t = (k * (flight + 130)) / flight, u = clamp(t) ** 1.25, gone = clamp((t - 1) / (130 / flight)), x = hand.x + (goal.x - hand.x) * u, y = hand.y + (goal.y - hand.y) * u, arc = sin(PI * u) * off, kk = k0 * scale * (0.55 + 0.45 * out3(t * 2)), thin = min(1, (Math.hypot(x - hand.x, y - hand.y) + 16) / (ax * kk)); // đuôi không thò ra sau tay: vật dài dần ra khi rời tay
    for (let j = lite ? 0 : 3; j >= 0; j--) { const b = j * 15 * (1 - gone); g.save(); g.translate(x - cos(ang) * b - sin(ang) * arc, y - sin(ang) * b + cos(ang) * arc); g.rotate(ang); g.scale(1, flip); if (m === "cotthuong" || m === "loithuong") g.translate(0, sin(k * 60 + j) * 1.2); put(g, (1 - gone) * (j ? 0.16 : 1), kk * thin * (1 + gone * 0.35), kk * (1 - gone * 0.4)); g.restore(); }
    S.glow(g, x, y, 34 * scale, rgb, 0.5 * (1 - gone));
  });

  const aim = line(to, body.x - hand.x, body.y - hand.y), extra = q.cells.slice(0, lite ? 2 : 5);
  switch (ACT[D]) {
    case "bay": {
      const gap = n > 8 ? 34 : 80, N = min(n, lite ? 6 : 12); for (let i = 0; i < N; i++) { const far = N > 2 && extra.length ? extra[i % extra.length] : null, goal = far && i % 2 ? { x: far.x, y: far.y - 18 } : { x: body.x, y: body.y }, l = line(goal, goal.x - hand.x, goal.y - hand.y); fly(i * gap, l.a, l.flip, N > 1 ? (i % 2 ? 1 : -1) * (8 + (i % 3) * 7) : 0, N > 4 ? 0.62 : N > 2 ? 0.78 : 1, goal); if (i < 4 || i === N - 1) S.hit(goal, i * gap + flight, i === N - 1); }
      const t = (N - 1) * gap + flight; if (m === "bangtien") spray(body, t, 16, { rgb: "226, 246, 255", shape: "manh", g: 620, life: 0.6, r: 5 }); else if (m === "cotthuong") spray(body, t, 10, { rgb, shape: "manh", g: 620, life: 0.5, r: 5 }); else spray(body, t, 16, { rgb, shape: "tia", life: 0.35, r: 3 }, 460, 0.1);
      if (m === "bangtien" && F?.c === "#c9f1ff" && big) M("bangmoc", t); if (m === "hoacau") { S.quake(to, t, size * 0.8); S.more("bienlua", t - 20, 0.5 + s * 0.35); spray(body, t, 22, { rgb: "255, 190, 80", g: 500, life: 0.7, r: 3.4 }, 420, 0.8); spray(body, t, 8, { rgb: "70, 52, 48", shape: "khoi", g: -70, life: 1, r: 18 }, 120, 0.5); } if (m === "loithuong") for (let i = 0; i < 2; i++) S.at(t + i * 90, () => spray(body, 0, 6, { rgb: "255, 255, 255", shape: "tia", life: 0.25, r: 2 }, 520, 0)); break; }
    case "moc": {
      const life = big ? 1350 : 950, t = q.near ? 60 : 150; if (!q.near) for (let i = 1; i < 4; i++) { const p = { x: q.from.x + (to.x - q.from.x) * (i / 4), y: q.from.y + (to.y - q.from.y) * (i / 4) }; grow(p, i * 38, 0.24 + i * 0.05, 420, 0); } // mọc lan từ chân người tới đích
      grow(to, t, 1, life); extra.forEach((p, i) => grow(p, t + 70 + i * 45, 0.5 + rnd(i) * 0.2, life - 80, (rnd(i + 3) - 0.5) * 0.2)); S.hit(to, t + 60, true);
      if (m === "bangmoc") { spray({ x: to.x, y: to.y - 20 }, t + 40, 14, { rgb: "230, 246, 255", shape: "khoi", life: 0.9, r: 20 }, 110, 0.2); spray({ x: to.x, y: to.y - 40 }, t + life * 0.8, big ? 34 : 20, { rgb: "206, 238, 255", shape: "manh", g: 760, life: 0.7, r: 7 }, 300, 0.7); } else if (m === "datroi") { S.quake(to, t + 40, size * 1.1); spray({ x: to.x, y: to.y - 20 }, t + 40, big ? 36 : 22, { rgb: "122, 104, 84", shape: "manh", g: 900, life: 0.9, r: 9 }, 380, 1); spray(to, t + 40, 14, { rgb: "196, 178, 144", shape: "khoi", life: 1, r: 24 }, 190, 0.3); } else spray(to, t + 60, 12, { rgb, shape: "la", life: 0.9, r: 7 }, 220, 0.6); break; }
    case "xoay": {
      const life = big ? 1500 : 1050, start = q.near ? 0 : 0.35; S.add(60, life, (g, k) => { const u = start ? out3(k * 2.2) : 1, x = q.from.x + (to.x - q.from.x) * (start + (1 - start) * u), y = q.from.y + (to.y - q.from.y) * (start + (1 - start) * u), up = out3(k * 5), a = up * (1 - clamp((k - 0.8) / 0.2)), t = k * life; g.save(); g.translate(x, y + 4);
        for (const z of lite ? [1] : [-0.86, 1]) wavy(g, a * (z < 0 ? 0.55 : 1), k0 * z * (0.94 + 0.08 * sin(t / 46)), k0 * up, (p) => sin(t / 74 - p * 7) * 9 * (1 - p) + sin(t / 41 + p * 11) * 2.5, 1 - up); g.restore(); }, to.y + 1); // hai lớp ngược chiều chồng lên nhau, nhìn như đang xoay
      for (let i = 0; i < 4; i++) { S.hit(to, 260 + i * life * 0.18, i === 3); spray(to, 260 + i * life * 0.18, 8, { rgb: m === "baotuyet" ? "236, 248, 255" : rgb, shape: m === "baotuyet" ? "manh" : "tia", life: 0.7, r: 4 }, 300, 0.8); } break; }
    case "giang": {
      const N = big ? (lite ? 4 : 7) : v.includes("luoi") ? 3 : max(1, min(3, n)), spots = [to, ...extra]; for (let i = 0; i < N; i++) { const p = i === N - 1 ? to : spots[i % spots.length], t = 60 + i * 105; strike(p, t, i === N - 1 ? 1 : 0.7, i % 2 ? -1 : 1); S.hit(p, t, i === N - 1); spray(p, t, 10, { rgb: "255, 244, 214", shape: "tia", g: 500, life: 0.4, r: 2.4 }, 380, 0.5); }
      spray(to, 60 + N * 105, 8, { rgb: "150, 146, 158", shape: "khoi", g: -60, life: 1, r: 13 }, 70, 0.4); break; }
    case "lan": {
      const life = big ? 1700 : 1250, N = lite ? 2 : 3; for (let i = 0; i < N; i++) { const a = i * 2.4, r = i ? size * 0.42 : 0; S.add((q.near ? 40 : 140) + i * 90, life, (g, k) => { const o = out3(k * 2), z = 0.45 + 0.6 * o + k * 0.12, x = q.from.x + (to.x - q.from.x) * min(1, 0.4 + o * 0.6), y = q.from.y + (to.y - q.from.y) * min(1, 0.4 + o * 0.6); g.save(); g.translate(x + cos(a + k * 0.7) * r * o, y - 24 + sin(a + k * 0.7) * r * 0.5 * o - k * 12); g.rotate((i % 2 ? -1 : 1) * k * 0.16); wavy(g, min(1, k * 7) * (1 - clamp((k - 0.55) / 0.45)) * (i ? 0.6 : 1), k0 * z * (i % 2 ? -1 : 1), k0 * z, (p) => sin(k * 6 + p * 4 + i) * 3.5); g.restore(); }, to.y + (i % 2 ? 2 : -2)); }
      S.hit(to, 220, true); S.hit(to, 620, false); break; }
    case "roi": {
      const N = big ? (lite ? 4 : 8) : max(1, min(3, Math.ceil(n / 3))), spots = [to, ...extra]; for (let i = 0; i < N; i++) { const last = i === N - 1, p = last ? to : { x: spots[i % spots.length].x + (rnd(i) - 0.5) * 30, y: spots[i % spots.length].y + (rnd(i + 5) - 0.5) * 20 }, t = 40 + i * (big ? 110 : 120), z = last ? 1 : 0.62 + rnd(i + 2) * 0.25; S.add(t, 430, (g, k) => { const u = clamp(k / 0.52), e = u * u, a = min(1, k * 8) * (1 - clamp((k - 0.52) / 0.48)); g.save(); g.translate(p.x - aim.flip * (1 - e) * 190, p.y - 14 - (1 - e) * 200); g.scale(aim.flip, 1); put(g, a, k0 * z); g.restore(); if (u >= 1) { const f = clamp((k - 0.52) / 0.48); S.glow(g, p.x, p.y - 14, 60 * z * (0.6 + f), "255, 255, 255", 0.8 * (1 - f)); } }); S.hit(p, t + 220, last); spray({ x: p.x, y: p.y - 12 }, t + 220, 8, { rgb: "226, 236, 255", life: 0.6, r: 3 }, 260, 0.5); } break; }
    case "chay": {
      const life = big ? 1500 : 1150, spots = [to, ...extra], t0 = q.near ? 30 : 60; if (!q.near && F?.f !== "no") for (let i = 1; i < 5; i++) { const u = i / 5; blaze({ x: q.from.x + (to.x - q.from.x) * u, y: q.from.y + (to.y - q.from.y) * u }, t0 + i * 45, 0.26 + 0.1 * u, 520, i); } // lửa bén dọc đường tới đích
      const t = q.near ? t0 : t0 + 230; spots.forEach((p, i) => blaze(p, t + i * 70, i ? 0.62 + 0.2 * rnd(i) : 1, life, i)); S.hit(to, t + 50, true); S.hit(to, t + 420, false); S.quake(to, t + 40, size * 0.9); for (let i = 0; i < 10; i++) S.at(t + i * life * 0.075, () => { const p = spots[i % spots.length]; spray({ x: p.x + (Math.random() - 0.5) * size * 0.8, y: p.y - 14 }, 0, 5, { rgb: i % 2 ? rgb : "255, 214, 110", g: -130, life: 1, r: 2.8 }, 70, 1); }); spray({ x: to.x, y: to.y - 50 }, t + life * 0.55, 8, { rgb: "64, 52, 50", shape: "khoi", g: -60, life: 1.2, r: 22 }, 60, 0.6); break; }
    case "am": { // sóng âm loe dần từ người ra, mỗi lớp đi xa hơn lớp trước
      const burst = F?.f === "no", L = Math.hypot(body.x - hand.x, body.y - hand.y) + U * (big ? 2.4 : 1.5), N = big ? 5 : 3; if (burst) { for (let i = 0; i < 3; i++) S.quake(to, 40 + i * 110, size * (0.7 + i * 0.25)); S.add(30, 520, (g, k) => { const z = out3(k), f = 1 - k; g.save(); g.translate(body.x, body.y); for (let i = 0; i < 3; i++) { const u = clamp(z * 1.2 - i * 0.16), rr = size * 0.62 * u; g.strokeStyle = `rgba(24, 24, 32, ${0.35 * f})`; g.lineWidth = 9 * f + 1; g.beginPath(); g.arc(0, 0, rr + 2, 0, TAU); g.stroke(); g.strokeStyle = `rgba(255, 255, 255, ${0.95 * f})`; g.lineWidth = 4.5 * f + 0.5; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); } S.glow(g, 0, 0, size * 0.6, rgb, 0.8 * f); g.restore(); }); S.hit(body, 60, true); spray(body, 60, 26, { rgb: "255, 255, 255", shape: "tia", life: 0.35, r: 3 }, 560, 0); break; } // khí nổ: vành nén bung tròn tại chỗ
      for (let i = 0; i < N; i++) S.add(20 + i * 120, 460, (g, k) => { const u = out3(k * 1.15), z = (L / w) * (0.18 + 0.95 * u), f = min(1, k * 9) * (1 - clamp((k - 0.5) / 0.5)); g.save(); g.translate(hand.x, hand.y); g.rotate(aim.a); g.scale(1, aim.flip); put(g, f, z, z * (0.75 + 0.3 * u)); g.restore(); }); for (let i = 0; i < N; i++) { S.hit(body, 150 + i * 120, i === N - 1); spray(to, 150 + i * 120, 6, { rgb: "206, 190, 158", shape: "khoi", life: 0.6, r: 15 }, 170, 0.1); } if (big) S.quake(to, 160, size); break; }
    case "nuot": { // hắc cầu lớn dần, hút mọi thứ quanh nó, rồi co sập lại
      const life = big ? 1700 : 1200, c = { x: to.x, y: to.y - 18 - size * 0.42 }, R = size * 0.62, fall = 1 - 170 / life; S.dusk(big ? 0.68 : 0.45, life); S.add(0, life, (g, k) => { const up = back(k * 4.2), down = clamp((k - fall) / (1 - fall)), z = k0 * up * (1 - down ** 2) * (1 + 0.025 * sin(k * 60)); g.save(); g.translate(c.x, c.y); g.lineCap = "round";
        for (let i = 0; i < (lite ? 12 : 30); i++) { const u = (k * 3.4 + rnd(i)) % 1, b = rnd(i + 7) * TAU + u * 1.7, r0 = R * (2.05 - 1.35 * u * u); g.strokeStyle = i % 3 ? `rgba(${rgb}, ${sin(PI * u) * 0.9})` : `rgba(255, 255, 255, ${sin(PI * u) * 0.8})`; g.lineWidth = 0.8 + 2.4 * u; g.beginPath(); for (let j = 0; j < 9; j++) { const c1 = b - j * 0.075, r1 = r0 + j * R * 0.05 * (1.2 - u); g.lineTo(cos(c1) * r1, sin(c1) * r1 * 0.88); } g.stroke(); } S.glow(g, 0, 0, R * 2.1, rgb, 0.45 * up * (1 - down)); for (const sp of lite ? [1] : [0.6, -1]) { g.save(); g.rotate(k * 7 * sp); put(g, sp < 0 ? 1 : 0.6, z * (sp < 0 ? 1 : 1.12)); g.restore(); } g.restore(); }, to.y + 2);
      for (let i = 1; i < 4; i++) S.hit(to, life * 0.2 * i, false); S.hit(to, life * 0.94, true); S.quake(to, life * 0.94, size * 1.4); S.flash(rgb, 0.35, life * 0.94, 260); spray(c, life * 0.95, 30, { rgb, shape: "tia", life: 0.4, r: 3.4 }, 640, 0); break; }
    case "troi": { // xích từ ngoài siết vào, khoá cứng rồi rung
      const life = big ? 1700 : 1250, snap = 190, c = { x: to.x, y: to.y - 26 }; S.add(q.near ? 0 : 90, life, (g, k) => { const t = k * life, u = clamp(t / snap) ** 2, z = k0 * (2.5 - 1.5 * u), shake = Math.exp(-((t - snap) % 380) / 70) * (t > snap ? 3 : 0), f = min(1, t / 90) * (1 - clamp((k - 0.82) / 0.18)); g.save(); g.translate(c.x + sin(t) * shake, c.y); g.rotate((1 - u) * 0.8 * aim.flip); put(g, f, z); if (u < 1) put(g, f * 0.35, z * 1.25); S.glow(g, 0, 0, size * 0.55, rgb, 0.3 * f); g.restore(); }, to.y + 2);
      const t = (q.near ? 0 : 90) + snap; S.hit(c, t, true); S.hit(c, t + 380, false); S.quake(to, t, size * 0.7); spray(c, t, 22, { rgb: "255, 236, 190", shape: "tia", g: 300, life: 0.4, r: 2.6 }, 460, 0.2); break; }
    case "chap": {
      const meet = 380, life = 1250, top = { x: to.x, y: to.y - 92 }; S.add(0, life, (g, k) => { const t = k * life, u = out3(t / meet), gap = (1 - u) * size * 0.9, jolt = t > meet && t < meet + 260 ? sin(t) * 2 : 0, a = min(1, k * 6) * (1 - clamp((k - 0.8) / 0.2)); g.save(); g.translate(top.x + jolt, top.y + sin(k * 9) * 3); g.save(); g.translate(-gap, 0); put(g, a, k0, k0, [0, 0, 0.5, 1]); g.restore(); g.translate(gap, 0); put(g, a, k0, k0, [0.5, 0, 1, 1]); g.restore(); }); // mây đen bên trái, mây trắng bên phải kéo lại
      for (let i = 0; i < (big ? 5 : 3); i++) M("setgiang", meet + 20 + i * 130, i ? extra[i % max(1, extra.length)] ?? to : to); break; }
  }
  /** Một đám lửa: lát ngang lắc lư, càng lên cao càng liếm mạnh */
  function blaze(p: P, wait: number, scale: number, life: number, seed: number) { // seed 0 là đám chính, vẽ hai lớp
    S.add(wait, life, (g, k) => { const up = back(k * (life / 210)), f = 1 - clamp((k - 0.72) / 0.28), t = k * life; g.save(); g.translate(p.x, p.y + 5); S.glow(g, 0, -20 * scale, size * 0.7 * scale, rgb, 0.45 * f); for (const z of lite || seed ? [1] : [-0.9, 1]) wavy(g, f * (z < 0 ? 0.6 : 1), k0 * scale * z * (0.85 + 0.15 * up), k0 * scale * up * (1 + 0.07 * sin(t / 52 + seed)) * (0.55 + 0.45 * f), (y) => (1 - y) ** 1.5 * (13 * sin(t / 66 + y * 8 + seed * 2) + 5 * sin(t / 31 - y * 13)), 0, lite ? 9 : 14); g.restore(); }, p.y + 1); }
  /** Gọi thêm một hình khác nối vào chiêu này */
  function M(other: Drawn, wait: number, at = to) { castMotif({ ...q, m: other, to: at, cells: [], big: false, form: { ...(F ?? { f: "no", c: color }), n: 1 }, near: true, color: other === "setgiang" ? "#a9b8ff" : color, rgb: other === "setgiang" ? "190, 196, 255" : rgb }, later(S, wait)); }
}
