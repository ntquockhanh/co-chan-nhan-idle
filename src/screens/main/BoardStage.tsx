/**
 * Sân bàn cờ 2D vẽ trên canvas: nền tranh (art/dodgeGround), người chơi và thú là tranh thủy mặc, hiệu ứng chiêu dùng chung với trận tự né đòn (art/dodgeFx).
 * Chỉ vẽ: mọi luật và trạng thái do BoardBattle.tsx truyền vào. Bản 3D cũ cất ở luu-tru/3d.
 */
import { useEffect, useRef, type KeyboardEvent } from "react";
import { CELLS, COLS, NEXT, SIZE } from "../../combat/boardField";
import { playCharge, playStrike, warmBattleSfx } from "../../combat/skillSfx";
import { enterArena } from "../../combat/fightMusic";
import type { Actor as FoeActor, Shot } from "../../combat/dodge";
import { soulOf } from "../../art/bodyShell";
import { createFx, glow, glowOf } from "../../art/dodgeFx";
import { SCENERY, WOOD, groundOf, paintGround, paintScenery, stripOf, type GroundId, type Plot } from "../../art/dodgeGround";
import { FRAME_H, type Stance } from "../../art/dodgePose";
import { image, ready, warmFight } from "../../art/fightImages";
import { LIVE_H, PoseFlow, bonesOf, puppet, type Beat } from "../../art/poseFlow";
import { drawCircle } from "../../art/inkVfx";
import { warmFilm } from "../../art/vanNgaFilm";
import { castGuard } from "../../art/skillGuard";
import { warmPieces } from "../../art/pieceSheet";
import { cueOf, castMotif, gatherMotif, motifOf, stageOf, pellet, warmMotif, type Guise, type Motif, type MotifCast, type MotifStage } from "../../art/skillMotif";
import { track } from "../../art/skillKit";
import { rehearse, type Kit } from "../../art/skillWarm";
import { warmSmoke } from "../../art/smoke";
import { BEAST_ART } from "../../data/beastArt";
import { beastTrait } from "../../data/beastTraits";
import { FIGHT_BACK, fightArt, fightBones, fightRear, fightTip, filmArt, type FightPose, type FilmPose } from "../../data/fightArt";
import type { Shape } from "../../data/guShape";
import type { Terrain } from "../../data/hexTerrain";
import type { PathId } from "../../data/paths";
import { auraForm, type AuraForm, type Beast, type SkillForm } from "../../data/skillForms";
import { fxAuto, fxChoice, fxResolve } from "../../game/fxLevel";

/** Thế của người chơi trong trận. vannga: dang tay lơ lửng, dùng suốt chiêu Vạn Ngã */
export type HeroPose = "thu" | "chay" | "luot" | "dam" | "chuong" | "da" | "tu" | "chieu" | "xuyen" | "quat" | "no" | "giang" | "van" | "ne" | "do" | "trung" | "guc" | "thang" | "vannga";
export interface BoardUnit { key: string; src?: string; cell: number; w: number; h: number; flip: boolean; ghost?: boolean; faded?: boolean; dead?: boolean; crouch?: boolean; point?: boolean; foe?: boolean; hp?: number; hurt?: string; hero?: { pose: HeroPose; face: number; beat?: string } } // w, h: cỡ tranh thú tính theo ô · hero: người chơi, quay mặt về ô face; beat: nhịp đang diễn
export interface BoardShot { key: string; from: number; to: number; spit?: boolean; shape?: Shape; area?: number[]; name?: string; path?: PathId | null; form?: SkillForm; self?: boolean; heal?: boolean; big?: boolean; gather?: number; formed?: boolean } // self: vận lên mình · big: sát chiêu · gather: đang tụ lực / vận công mấy mili giây (không bắn ra) · formed: đại quân Vạn Ngã đứng sẵn khắp sân, chờ lao vào
export interface BoardPop { key: string; at: number; text: string; tone: string; old: boolean; lift: number }
/** Thanh máu treo trên đầu một người trên sân; `key` trùng với BoardUnit. essence: chân nguyên hiện có và tối đa */
export interface BoardBar { key: string; name: string; hp: number; max: number; shield?: number; essence?: [number, number] }
export interface BoardStageProps {
  w: number; h: number; tall?: boolean; stepMs: number; rate?: number; terrain: Terrain[]; ground: GroundId; foeId: string; marks: string[]; // rate: tốc độ diễn (1 hay 2) · marks: dấu của từng ô, cách nhau dấu cách: red (thú sắp đánh), blast (chiêu trùm), flash (vừa nổ), go (còn nhịp đi tới), can (nên tới), fit (trong tầm chiêu đang chọn), cur (đang rê chuột tới hoặc chọn bằng phím)
  units: BoardUnit[]; route: number[]; aims: { cell: number; on: boolean }[]; shots: BoardShot[]; pops: BoardPop[]; bars?: BoardBar[];
  label: string; onCell: (n: number) => void; onHover?: (n: number | null) => void; // onHover: có khi đang chọn ô, để hiện trước vùng trúng
  onKeyDown: (e: KeyboardEvent) => void;
  kit?: Kit[]; // chiêu người chơi mang theo: nhuộm màu sẵn lúc đầu trận (chỉ đọc một lần)
}
export { groundOf };

// ── Kích thước, theo đơn vị sân (cùng cỡ với trận tự né đòn để hiệu ứng vừa vặn) ──
const U = 58, R = U / Math.sqrt(3); // U: khoảng cách hai ô kề
const SIDE = 14, HEAD = 74, FOOT = 14; // HEAD: chừa phía trên cho người đứng hàng đầu và cảnh xa
const HERO_H = 96, PX = HERO_H / FRAME_H;
/** Kẻ bị đánh văng: bật lùi trong `out` mili giây, về lại chỗ lúc `back` · máy quay giật nhiều nhất `kick` điểm ảnh */
const SHOVE = { out: 85, back: 640, kick: 13 };
const FLY_MS = 240, HURT_MS = 320, BREATH_MS = 70, STRIKE_MS = 300;
export const POP_LIFT = 32;    // chữ nổi cách đỉnh đầu chừng này điểm ảnh, vừa trên thanh máu; lift âm (bầy) thì nằm ngang thân
const LUNGE = 13;             // nhoài người tới lúc ra đòn
const PACK_FIT = { lead: 1.45, mate: 1.2 }; // bầy: bề ngang tối đa của tranh, tính theo ô
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
type Rgba = [number, number, number, number];
const CLEAR: Rgba = [238, 226, 196, 0]; // ô không có dấu: để lộ nền đã vẽ sẵn
const MARK: [string, Rgba, number][] = [["go", [132, 214, 178, .38], 0.7], ["fit", [250, 180, 36, .74], 0.8], ["red", [205, 58, 40, .72], 0.9], ["blast", [72, 150, 196, .74], 0.9], ["can", [96, 224, 184, .8], 0.9]]; // dấu sau đè dấu trước: ô né được nằm trong vùng đỏ vẫn phải thấy xanh
const POSE: Record<HeroPose, FightPose> = { thu: "thu", chay: "chay", luot: "chay", dam: "dam", chuong: "chieu", da: "da", tu: "tu", chieu: "chieu", xuyen: "thuong", quat: "chem", no: "troi", giang: "dat", van: "an", ne: "chay", do: "do", trung: "trung", guc: "trung", thang: "thang", vannga: "tu" };
const STRIKES = new Set<HeroPose>(["dam", "chuong", "da", "chieu", "xuyen", "quat"]), HITS = new Set<HeroPose>([...STRIKES, "no", "giang"]);
/** Đang trúng đòn, đỡ, chạy, né thì thế ấy đè lên thế của cảnh chiêu */
const REACT = new Set<HeroPose>(["trung", "guc", "do", "chay", "luot", "ne", "thang"]);
/** Thế ra đòn: tay chân bật tới thật nhanh, cả người chồm theo `far` điểm ảnh trong `ms` rồi thu về (TỰ ĐẶT) */
const SWING = { poses: new Set<string>(["chem", "nem", "thuong", "chieu", "dam", "da", "bo", "gam", "huc", "dat"]), far: 8, turn: 0.055, ms: 300 };
/** Đổi sang thế này thì tay chân đi theo nhịp nào (art/poseFlow) */
const beatOf = (p: FightPose): Beat => { const q = p.replace("s-", ""); return SWING.poses.has(q) || q === "vuot" || q === "moc" || q === "nhay" ? "danh" : q === "thu" || q === "thang" ? "ve" : q === "trung" || q === "do" || q === "chay" ? "giat" : "lay"; };
const EARLY = 60; // cảnh chiêu hẹn ra đòn lúc nào thì tay khởi hành sớm chừng này, để tới giờ hẹn là đòn đã gần tới nơi
const SETTLE_MS = 350; // hết thế của cảnh chiêu thì còn chừng này để thu về thế thủ
/** Thú ảnh dùng tranh của loài gần nhất; voi, rùa chưa có tranh nên dùng hiệu ứng lưu phái */
export const SPIRIT: Partial<Record<Beast, string>> = { gau: "gau-nui", heo: "heo-rung", trau: "da-nguu", sau: "ca-sau", bao: "anh-bao", soi: "da-lang", coc: "coc-dam", khi: "thach-hau", doi: "doi-hang", ngua: "tho-ma", ran: "ran-rung" };
/** Vạn Ngã (nguyên tác ch. 649: đại quân bóng của chính mình). Số bóng, đội hình, nhịp TỰ CHẾ: mỗi tốp `team` bóng, tốp sau cách `gap`, lao tới `run`, lướt qua rồi tan `out` (mili giây) */
const SELVES = { full: 24, lite: 12, team: 5, gap: 200, run: 500, out: 380 };
/** Vạn Ngã trên sân, hình như trong phim (filmArt). Cỡ theo cạnh dài của hình, đơn vị sân; hover: lơ lửng cách đất; TỰ ĐẶT */
const FILM_SIZE: Record<FilmPose, number> = { "ban-the": 96, "lao-quyen": 118 }, HOVER = 14;
/** Bản thể từ từ bay lên: cao `h` (đơn vị sân), lên hết `ms`, hạ xuống `down` (mili giây); TỰ ĐẶT. Bay lên xong thì phim mới hiện */
export const RISE = { h: 40, ms: 900, down: 350 };
const riseOf = (up: number) => RISE.h * up * up * (3 - 2 * up);
/** Chiều cao vẽ của một hình phim; hình chưa tải xong thì trả null */
function filmSprite(pose: FilmPose, line: string) { const src = filmArt(pose), img = image(src), s = ready(img) ? sprite(src, line) : null; return s && { s, src, tall: (FILM_SIZE[pose] * s.h) / max(s.w, s.h) }; }
/** Dựng sẵn mọi hình của Vạn Ngã, trên sân lẫn trong phim, từ lúc vào trận */
export const warmArmy = () => void warmFilm().then(() => { filmSprite("ban-the", "#fff4dc"); filmSprite("ban-the", "#ffd77a"); filmSprite("lao-quyen", "#ffd77a"); });

// ── Ánh sáng và chiều sâu (số TỰ ĐẶT) ──
const SUN = { x: 0.62, y: 0.3, a: 0.3 };       // bóng nắng đổ sang phải, hơi lùi về sau
const LAMP = { reach: 4.4, ground: 0.6, body: 0.85, cast: 0.42 }; // đèn của chiêu: tầm sáng (ô), sáng trên đất, trên thân (đứng ngay giữa đèn thì chỉ ửng nhẹ cho còn thấy hình), bóng đổ ngược hướng đèn
const NIGHT = { gu: 0.5, move: 0.8 };          // trời tối lại lúc tung chiêu, nhân với mức tối của chiêu
const ZOOM = { gu: 0.02, move: 0.07, ms: 900 }; // máy quay nhích lại gần đích
const SLICE_MS = 230;                          // nhát chém xẻ cảnh: hai nửa lệch nhau bao lâu; mỗi lúc chỉ một nhát vì phải chép cả khung
const RIPPLE_MS = 420;                         // sóng xô méo hình quanh chỗ nổ (chỉ sát chiêu, mức Đầy đủ)

interface P { x: number; y: number }
/** Hình học sân. Màn ngang: 18 cột trải theo bề ngang. Màn dọc: cả sân dựng đứng, cột đầu (phía người chơi) nằm dưới cùng; luật vẫn tính theo số ô nên không đổi */
let TALL = false, SQUASH = 0.74, BOARD_W = 0, BOARD_H = 0, HOME: P[] = []; // SQUASH: sân nhìn chếch nên bẹp lại; màn dọc bẹp hơn để ô rộng hết bề ngang máy
function shape(tall: boolean) {
  TALL = tall; SQUASH = tall ? 0.62 : 0.74;
  BOARD_W = tall ? (SIZE * 1.5 + 0.5) * R : (COLS + 0.5) * U; BOARD_H = tall ? (COLS + 0.5) * U * SQUASH : (SIZE * 1.5 + 0.5) * R * SQUASH;
  HOME = Array.from({ length: CELLS }, (_, n) => { const j = Math.floor(n / COLS), i = (n % COLS) + (j % 2) / 2; return tall ? { x: (j * 1.5 + 1) * R, y: (COLS - i) * U * SQUASH } : { x: (i + 0.5) * U, y: (j * 1.5 + 1) * R * SQUASH }; });
}
shape(false);
const { sin, cos, PI, min, max, hypot, atan2 } = Math, clamp = (v: number) => min(1, max(0, v)), out3 = (k: number) => 1 - (1 - clamp(k)) ** 3;
const seeded = (n: number) => { const x = sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
function hex(g: CanvasRenderingContext2D, p: P, k = 0.95) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = (TALL ? 0 : PI / 6) + (i * PI) / 3; g.lineTo(p.x + cos(a) * R * k, p.y + sin(a) * R * SQUASH * k); } g.closePath(); }
const rgbOf = (hexColor: string) => [1, 3, 5].map((i) => parseInt(hexColor.slice(i, i + 2), 16)).join(", ");

/** Tranh đã viền sáng (và nhuộm nếu cần), làm một lần cho mỗi hình. `pad`: phần nới mép cho viền, tính bằng điểm ảnh */
interface Sprite { el: HTMLCanvasElement; pad: number; w: number; h: number }
const sprites = new Map<string, Sprite>();
function sprite(src: string, line: string, tint?: string): Sprite | null {
  const key = `${src}|${line}|${tint}`, had = sprites.get(key), img = image(src);
  if (had) return had;
  if (!ready(img)) return null;
  const k = min(1, 420 / max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), pad = Math.ceil(max(w, h) * 0.022) + 1;
  const plain = (color?: string, much = 1) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d")!; q.drawImage(img, 0, 0, w, h); if (color) { q.globalCompositeOperation = "source-atop"; q.globalAlpha = much; q.fillStyle = color; q.fillRect(0, 0, w, h); } return c; };
  const el = document.createElement("canvas"), g = el.getContext("2d")!, edge = plain(line); el.width = w + pad * 2; el.height = h + pad * 2;
  for (let i = 0; i < 14; i++) g.drawImage(edge, pad + cos(i * 0.449) * pad * 0.85, pad + sin(i * 0.449) * pad * 0.85);
  g.drawImage(plain(tint, 0.62), pad, pad);
  const s = { el, pad, w, h }; sprites.set(key, s); return s;
}
/** Bóng một màu của tranh; `side`: 1 chỉ sáng nửa phải, -1 nửa trái (mép hứng đèn), 0 cả hình */
const shades = new Map<string, HTMLCanvasElement>();
/** Tranh người đang cử động (`src` rỗng) đổi từng khung hình: mượn mấy tấm vẽ dùng lại, không giữ */
const loan = Array.from({ length: 5 }, () => document.createElement("canvas")); let nextLoan = 0;
const borrow = (s: Sprite) => { const el = loan[(nextLoan = (nextLoan + 1) % loan.length)], g = el.getContext("2d")!; if (el.width !== s.el.width || el.height !== s.el.height) { el.width = s.el.width; el.height = s.el.height; } g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.drawImage(s.el, 0, 0); return el; };
function shade(s: Sprite, src: string, color: string, side: -1 | 0 | 1) {
  const key = `${src}|${color}|${side}`; let el = src ? shades.get(key) : borrow(s);
  if (!el || !src) {
    if (!el) { el = document.createElement("canvas"); el.width = s.el.width; el.height = s.el.height; el.getContext("2d")!.drawImage(s.el, 0, 0); } const g = el.getContext("2d")!; g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, el.width, el.height);
    if (side) { const q = g.createLinearGradient(side > 0 ? 0 : el.width, 0, side > 0 ? el.width : 0, 0); q.addColorStop(0.25, "rgba(0, 0, 0, 0)"); q.addColorStop(0.95, "#000"); g.globalCompositeOperation = "destination-in"; g.fillStyle = q; g.fillRect(0, 0, el.width, el.height); }
    if (src) { if (shades.size > 160) shades.clear(); shades.set(key, el); }
  }
  return { ...s, el };
}
/** Nhuộm tranh người đang cử động, đậm như `sprite` nhuộm */
function dyed(s: Sprite, tint: string): Sprite { const el = borrow(s), g = el.getContext("2d")!; g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.62; g.fillStyle = tint; g.fillRect(0, 0, el.width, el.height); g.globalAlpha = 1; return { ...s, el }; }
/** Vẽ tranh cao `tall`, chân ở gốc toạ độ hiện tại, giữa bề ngang ở gốc */
/** Người, thú đang bị nhấc khỏi đất hay xoay ngược (quanh chân): bóng nằm ở đâu trên đất, nhạt đi bao nhiêu. `h`: cao bao nhiêu */
const floating = (z: Pick<Guise, "x" | "y" | "turn"> | null, h: number) => { const turn = z?.turn ?? 0, high = max(0, -(z?.y ?? 0) + ((cos(turn) - 1) * h) / 2); return { x: (z?.x ?? 0) + (sin(turn) * h) / 2, a: 1 / (1 + high / 55) }; };
function stamp(g: CanvasRenderingContext2D, s: Sprite, tall: number) { const k = tall / s.h; g.drawImage(s.el, (-s.w / 2 - s.pad) * k, -tall - s.pad * k, s.el.width * k, s.el.height * k); }

interface Actor { from: P; to: P; at: P; t0: number; ms: number; u: BoardUnit; fall: number; hitAt: number; face: 1 | -1; back: boolean; beatAt: number; ang: number; up: number; flow: PoseFlow; el?: HTMLCanvasElement; seat?: Seat; look?: Look; pose?: FightPose; turnAt: number } // flow: tay chân đang ở đâu · look: tranh đang vẽ · pose, turnAt: vào thế nào từ lúc nào
/** Người vẽ ở đâu, nghiêng, phồng ra sao trong khung hình này (gốc ở đế giày) */
interface Seat { x: number; y: number; turn: number; kx: number; ky: number }
interface Look { s: Sprite; src: string; tall: number } // src rỗng: tranh đang cử động, mỗi khung hình một khác
interface Fx { t0: number; ms: number; draw: (g: CanvasRenderingContext2D, k: number) => void; low?: boolean; y?: number } // low: vẽ dưới chân mọi người · y: xếp trước sau theo chỗ đứng
interface Ripple { x: number; y: number; t0: number; ms: number; wide: (k: number) => number; much: number; flat: number; dir?: number; open?: number } // vành méo cảnh: rộng dần, méo mạnh tới đâu, dẹt bao nhiêu, chỉ một cung hay cả vòng
interface Light { x: number; y: number; rgb: string; much: number; t0: number; ms: number }
interface Lit { x: number; y: number; rgb: string; a: number }
interface Self { a: P; hit: P; past: P; face: 1 | -1; wave: number; i: number }

class Stage {
  private g: CanvasRenderingContext2D; private fx: ReturnType<typeof createFx>; private lite: boolean; private plain: boolean; // plain: tắt hiệu ứng hoặc máy xin giảm chuyển động: bỏ đèn, tối trời, máy quay
 
  private q!: BoardStageProps; private actors = new Map<string, Actor>(); private list: Fx[] = []; private seen = new Set<string>(); private flying: { s: Shot; to: P; t0: number; ms: number }[] = []; private due: { at: number; run: () => void }[] = [];
  private tint: Rgba[]; private want: Rgba[]; private land: HTMLCanvasElement | null = null; private landKey = ""; private trees = new Map<number, HTMLCanvasElement>();
  private lights: Light[] = []; private lit: Lit[] = []; private night = { a: 0, t0: -1e9, ms: 1 }; private zoom = { x: 0, y: 0, much: 0, t0: -1e9 }; private slices: { x: number; y: number; ang: number; far: number; t0: number }[] = []; private flashes: { rgb: string; a: number; t0: number; ms: number }[] = []; private ripples: Ripple[] = []; private scratch: HTMLCanvasElement | null = null;
  private z = 1; private F = { w: 100, h: 100, top: 0, bottom: 0 }; private ox = 0; private oy = 0;
  private raf = 0; private rest = 0; private last = 0; private busyUntil = 0; private sealed = 0; private off = false; private sized = false;
  afterDraw: () => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private terrain: Terrain[], ground: GroundId, foeId: string) {
    this.g = canvas.getContext("2d")!;
    const level = fxResolve(fxChoice.get(), fxAuto.get()); this.fx = createFx(CALM, level); this.lite = level !== "day-du"; this.plain = CALM || level === "tat";
    this.tint = terrain.map(() => [...CLEAR]); this.want = terrain.map(() => [...CLEAR]);
    warmFight(stripOf(ground), foeId); warmBattleSfx(); warmPieces(); warmSmoke(); // mảnh thú, tay, binh khí và vân khói: có sẵn trước chiêu đầu tiên
  }
  spot = (n: number): P => ({ x: HOME[n].x + this.ox, y: HOME[n].y + this.oy });
  resize(w: number, h: number, tall: boolean) {
    if (w < 2 || h < 2) return; this.sized = true; const turn = tall !== TALL; if (turn) shape(tall);
    const dpr = min(2, window.devicePixelRatio || 1), z = min(w / (BOARD_W + SIDE * 2), h / (BOARD_H + HEAD + FOOT)), was = { x: this.ox, y: this.oy };
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.z = z;
    const W = w / z, H = h / z, spare = H - BOARD_H - HEAD - FOOT;
    this.ox = (W - BOARD_W) / 2; this.oy = HEAD + spare * 0.55; this.F = { w: W, h: H, top: this.oy + 14, bottom: 0 }; this.landKey = "";
    for (const a of this.actors.values()) if (turn) { a.from = a.to = this.spot(a.u.cell); a.at = { ...a.to }; } else for (const p of [a.from, a.to, a.at]) { p.x += this.ox - was.x; p.y += this.oy - was.y; }
    this.stir(100);
  }
  private stir(ms: number) { this.busyUntil = max(this.busyUntil, performance.now() + ms); this.wake(); }
  private wake() { if (!this.raf && !this.off) { clearTimeout(this.rest); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }
  /** Ô hoặc con thú nằm dưới điểm chạm (toạ độ trong khung vẽ) */
  pick(px: number, py: number): number | null {
    const x = px / this.z, y = py / this.z;
    for (const a of [...this.actors.values()].sort((p, q) => q.at.y - p.at.y)) if (a.u.foe && !a.u.dead && !a.u.ghost) { const s = this.beastSize(a); if (Math.abs(x - a.at.x) < s.w * 0.32 && y < a.at.y + 6 && y > a.at.y - s.h * 0.72) return a.u.cell; }
    let best = -1, top = 1; // ô chứa điểm chạm: gần tâm nhất, và không ra ngoài mép
    for (let n = 0; n < CELLS; n++) { const p = this.spot(n), d = hypot((x - p.x) / R, (y - p.y) / R / SQUASH); if (d < top) { top = d; best = n; } }
    return best < 0 ? null : best;
  }
  screen(n: number, up: number) { const p = this.spot(n); return [p.x * this.z, (p.y - up) * this.z] as const; }

  /** Đỉnh đầu của một người trên sân (điểm ảnh trong khung). Người chơi lấy chiều cao cố định, đổi thế thì thanh máu không nhảy */
  head(key: string) { const a = this.actors.get(key); return a && ([a.at.x * this.z, (a.at.y - (a.u.hero ? HERO_H + riseOf(a.up) : this.beastSize(a).h)) * this.z] as const); }

  // ── Nhận cảnh mới ──
  sync(q: BoardStageProps) {
    const now = performance.now(); this.q = q;
    q.marks.forEach((cls, n) => { const has = cls.split(" "), w: Rgba = [...CLEAR]; for (const [k, c, much] of MARK) if (has.includes(k)) for (let i = 0; i < 4; i++) w[i] += (c[i] - w[i]) * much; if (has.includes("flash") && this.want[n].join() !== w.join()) this.tint[n] = [240, 250, 255, .95]; this.want[n] = w; });
    const live = new Set(q.units.map((u) => u.key)); for (const k of this.actors.keys()) if (!live.has(k)) this.actors.delete(k);
    const blow = q.shots.find((s) => !s.gather && !s.spit && !s.self), show = blow && stageOf(blow.form, blow.path ?? null), land = !blow || !show ? FLY_MS * 0.8 : this.seen.has(blow.key) ? 0 : show.land / (q.rate ?? 1); // con thú giật mình đúng lúc chiêu chạm tới
    for (const u of q.units) this.place(u, now, q.stepMs, land);
    for (const s of q.shots) if (!this.seen.has(s.key)) { this.seen.add(s.key); this.cast(s, now); }
    if (!q.shots.length) this.seen.clear();
    this.stir(max(q.stepMs, 450));
  }
  private place(u: BoardUnit, now: number, ms: number, land: number) {
    const to = this.spot(u.cell); let a = this.actors.get(u.key);
    if (!a) { a = { from: to, to, at: { ...to }, t0: now, ms: 1, u, fall: u.dead ? 1 : 0, hitAt: -1e9, face: 1, back: false, beatAt: -1e9, ang: 0, up: 0, flow: new PoseFlow(), turnAt: -1e9 }; this.actors.set(u.key, a); }
    const old = a.u;
    if (a.to.x !== to.x || a.to.y !== to.y) { a.from = { ...a.at }; a.to = to; a.t0 = now; a.ms = max(1, ms); }
    if (u.hero) {
      const run = POSE[u.hero.pose] === "chay", aim = this.spot(u.hero.face), dx = run ? to.x - a.from.x : aim.x - to.x, dy = run ? to.y - a.from.y : aim.y - to.y;
      if (hypot(dx, dy) > 4) { if (Math.abs(dx) > 4 && a.face !== (dx > 0 ? 1 : -1)) { a.face = dx > 0 ? 1 : -1; a.flow.flip(now); } a.back = Math.abs(dx) < -dy * 0.7; a.ang = atan2(dy, dx); }
      if (u.hero.pose !== old.hero?.pose || u.hero.beat !== old.hero?.beat) {
        a.beatAt = now; if (HITS.has(u.hero.pose)) this.forced = []; // đòn mới: bỏ thế còn hẹn lại của cảnh chiêu trước
        if (u.hero.pose === "trung" || u.hero.pose === "do") { const c = { x: to.x, y: to.y - 44, ang: a.ang + PI }, zap = u.hero.pose === "trung" && !this.plain && beastTrait(this.q.foeId).path === "loi"; if (zap) this.motif("setgiang", undefined, "#a9b8ff", aim, to, to, [], false, now); this.fx.onCue({ type: u.hero.pose === "do" ? "blocked" : "hurt", ...c }, this.stance(a, aim), this.fake(zap ? "" : this.q.foeId, aim)); }
      }
    }
    if (u.hurt && u.hurt !== old.hurt) a.hitAt = now + land;
    if (u.dead && !old.dead) { const p = { ...to }; this.due.push({ at: now + (u.hurt && u.hurt !== old.hurt ? land + 170 : 0), run: () => this.fx.fall(p.x, p.y - 20) }); }
    a.u = u;
  }
  private fake = (id: string, p: P) => ({ id, x: p.x, y: p.y, phase: "di", attack: "vo" }) as unknown as FoeActor; // bộ hiệu ứng chỉ đọc tên loài và chỗ đứng
  /** Người đang đứng thế nào, đầu ngón tay ở đâu, nhắm vào đâu: để chiêu bay ra đúng chỗ */
  private stance(a: Actor | undefined, to: P, live = false): Stance { // live: tay đang đi tới đâu thì lấy chỗ ấy, không lấy chỗ lúc đã vào hẳn thế
    const x = a?.to.x ?? to.x, y = (a?.to.y ?? to.y) + 5, pose = a?.u.hero ? this.poseOf(a) : "thu", [tx, ty] = live && a?.pose === pose ? a.flow.carry(fightTip(pose), performance.now()) : fightTip(pose), face = a?.face ?? 1, tip = a?.u.hero?.pose === "vannga" ? { x, y: y - riseOf(a.up) - FILM_SIZE["ban-the"] / 2 } : { x: x + face * tx * PX, y: y - ty * PX }; // Vạn Ngã: khí tụ về giữa thân, theo người bay lên
    return { to: { x: to.x, y: to.y - 26 }, pose, face, lean: 0, x, y, ang: atan2(to.y - 26 - tip.y, to.x - tip.x), tip, k: 0 };
  }
  private reaches: { t0: number; ms: number; f: (k: number) => { to: P; much: number } }[] = []; // tay trước của người ra chiêu vươn tới đâu
  /** Đầu tay ra chiêu đang ở đâu trên sân, kể cả lúc người đang nhoài tới hay nghiêng đi */
  private palm(to: P): P { const a = this.actors.get("me"), z = a?.seat; if (!a?.pose || !z) return this.stance(a, to).tip; const [tx, ty] = a.flow.carry(fightTip(a.pose), performance.now()), x = a.face * z.kx * tx * PX, y = -z.ky * ty * PX, c = cos(z.turn), s = sin(z.turn); return { x: z.x + x * c - y * s, y: z.y + x * s + y * c }; }
  /** Điểm trên sân → điểm ảnh tranh dáng của người ra chiêu (phép ngược của lúc vẽ) */
  private onSelf(a: Actor, z: Seat, p: P): [number, number] { const x = p.x - z.x, y = p.y - z.y, c = cos(z.turn), s = sin(z.turn); return [(x * c + y * s) / (a.face * z.kx * PX), -(y * c - x * s) / (z.ky * PX)]; }
  private bares: { t0: number; ms: number }[] = []; // tay của chiêu đang thay chỗ cánh tay trước thì giấu tay thật
  private painting = false; // đang vẽ khung hình: lúc này chỗ tay lấy theo tay đang đi, còn lúc xếp lịch cảnh thì lấy chỗ đã vào hẳn thế
  private forced: { t0: number; ms: number; pose: FightPose; room: number }[] = []; // room: còn bao lâu để vào thế (đang tụ lực thì tính tới lúc ra đòn)
  /** Thế mà cảnh chiêu đang bắt người ra chiêu đứng, và còn bao lâu cho thế ấy (cái hẹn sau đè cái hẹn trước) */
  private posed(now = performance.now()): { room: number; pose: FightPose } | null { this.forced = this.forced.filter((f) => now < f.t0 + f.ms); let p = null; for (const f of this.forced) if (now >= f.t0) p = f; return p; }
  private owned(a: Actor, now?: number) { return a.u.ghost || REACT.has(a.u.hero!.pose) ? null : this.posed(now); }
  private poseOf(a: Actor): FightPose { const own = this.owned(a)?.pose; if (own) return (a.back && FIGHT_BACK[own]) || own; const h = a.u.hero!.pose, p = performance.now() < this.finger && !a.u.ghost && (h === "chieu" || h === "chuong" || h === "tu") ? "thuong" : POSE[h]; return (a.back && FIGHT_BACK[p]) || p; }
  private add(wait: number, ms: number, draw: Fx["draw"], low = false, y?: number) { this.list.push({ t0: performance.now() + wait, ms, draw, low, y }); this.busyUntil = max(this.busyUntil, performance.now() + wait + ms); }

  // ── Ra chiêu ──
  private cast(s: BoardShot, now: number) {
    const me = this.actors.get("me"), from = this.spot(s.from), to = this.spot(s.to), rgb = s.path ? glowOf(s.path) : s.form ? rgbOf(s.form.c) : glowOf(null), path = s.path ?? null, big = !!s.big;
    if (s.spit) { // thú phun
      const a = { x: from.x, y: from.y - 34 }, b = { x: to.x, y: to.y - 12 };
      this.add(0, FLY_MS, (g, k) => { for (let i = 0; i < 4; i++) { const u = max(0, k - i * 0.07); glow(g, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - sin(PI * u) * 22, 26 - i * 5, "255, 110, 60", 0.9 - i * 0.2); } });
      this.due.push({ at: now + FLY_MS, run: () => this.fx.onCue({ type: "blast", x: to.x, y: to.y, r: 34 }, this.stance(me, to), this.fake("", to)) }); this.stir(FLY_MS + 700); return;
    }
    const name = () => { if (big && s.name && now - this.sealed > 2600) { this.sealed = now; this.fx.onCue({ type: "cast", name: s.name, path, fail: false, guard: false, heal: false, attack: !s.self }, this.stance(me, to), this.fake("", to)); this.stir(1300); } };
    const spirits = [s.form?.beast ?? []].flat().flatMap((b) => (SPIRIT[b] ? [BEAST_ART[SPIRIT[b]!]] : [])), army = s.form?.f === "thu" && s.form.v?.includes("nguoi");
    const pan = (to.x / this.F.w) * 2 - 1;
    if (s.formed) { // phim vừa dứt: loá sáng tan ra, cả đại quân đã đứng trên sân
      const men = this.army(from, to), ms = s.gather!; if (!this.plain) this.flashes.push({ rgb: "255, 246, 214", a: 1, t0: now, ms: 450 });
      this.add(0, ms + 60, (g, k) => { for (const m of men) this.drawSelf(g, m, k * (ms + 60) - ms, 1); }); return;
    }
    if (s.gather) {
      playCharge({ name: s.name ?? "", form: s.form, motif: s.self ? null : motifOf(s.form, path), cue: s.self ? null : cueOf(s.form, path), path, big, near: false, self: s.self, heal: s.heal }, (from.x / this.F.w) * 2 - 1);
      name(); const ms = s.gather, mo = s.self ? null : motifOf(s.form, path); if (mo) warmMotif(mo, s.form?.c ?? "#a9b8ff"); if (mo === "khidan") return this.nip(me, from, to, ms);
      const own = !s.self && !!stageOf(s.form, path); this.light({ x: from.x, y: from.y - 20 }, rgb, own ? 0.3 : big ? 0.75 : 0.45, 0, ms + 260); // chiêu có cảnh riêng thì đèn và linh quang chung nhạt đi, để còn thấy rõ tư thế người
      if (mo) this.motif(mo, s.form, s.form?.c ?? "#a9b8ff", this.stance(me, to).tip, from, to, [], big, now, false, s.name, ms, path);
      if (s.self) { // vận lên mình: trận đồ dưới chân, rồi thứ khoác lên người (art/skillGuard)
        this.add(0, ms, (g, k) => { g.save(); g.translate(from.x, from.y); g.scale(1, 0.46); drawCircle(g, 62 * out3(k * 3), rgb, min(1, (1 - k) * 3), k * 3); g.restore(); }, true);
const look = auraForm(s.name ?? "", path); this.motif("tay", undefined, s.heal ? "#7fe07a" : look.c, this.stance(me, to).tip, from, { x: from.x + (me?.face ?? 1) * U, y: from.y }, [], big, now, false, s.name, 0, path, { form: look, heal: !!s.heal }); return;
      }
      // tụ lực: linh quang chảy vào lòng bàn tay; Vạn Ngã thì quầng nhạt để còn thấy rõ người đang bay lên
      const tip = () => this.stance(me, to, true).tip, n = own ? 9 : big ? 34 : 16;
      this.add(0, ms, (g, k) => { const p = tip(), on = min(1, (k * ms) / 140, ((1 - k) * ms) / 80); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const u = (seeded(i) + k * (1 + ms / 600)) % 1, an = seeded(i + 50) * 6.28 + u * 2.6, d = (big ? 92 : 58) * (0.5 + seeded(i + 90) * 0.5) * (1 - u); glow(g, p.x + cos(an) * d, p.y + sin(an) * d * 0.8, 6 + 5 * seeded(i + 20), rgb, sin(PI * u) * on); } glow(g, p.x, p.y, (own ? 20 : big ? 46 : 28) * (0.3 + 0.7 * k), rgb, (army || own ? 0.25 : 0.8) * on); g.restore(); });
      if (army) void warmFilm();
      else if (s.form?.f === "thu" && !mo) spirits.slice(0, 8).forEach((b, i, all) => this.spirit(b, from, to, i, all.length, rgb, s.form!.s ?? 2, 0, ms, null)); // thú ảnh hiện dần sau lưng
      return;
    }
    playStrike({ name: s.name ?? "", form: s.form, motif: motifOf(s.form, path), cue: cueOf(s.form, path), rate: this.q.rate, path, big, near: hypot(to.x - from.x, to.y - from.y) < U * 1.3 }, pan);
    name();
    this.dusk((big ? 0.5 : 0.3) * NIGHT[big ? "move" : "gu"], 900); this.zoom = { ...to, much: ZOOM[big ? "move" : "gu"], t0: now + 120 };
    const land = s.shape && s.shape !== "don" && s.shape !== "xuyen" && s.shape !== "quat", near = hypot(to.x - from.x, to.y - from.y) < U * 1.3, st = this.stance(me, to), foes = [...this.actors.values()].filter((a) => a.u.foe && !a.u.dead && !a.u.ghost).map((a) => this.fake("", a.at));
    const hit = (p: P, wait: number, strong: boolean) => { this.due.push({ at: now + wait, run: () => this.fx.onCue({ type: "hit", x: p.x, y: p.y, path, big: strong, crit: false, miss: false, ally: false, ang: 0 }, { ...st, to: { x: p.x, y: p.y - (land ? 8 : 26) } }, this.fake("", p), foes) }); this.light(p, rgb, strong ? 1 : 0.6, wait, strong ? 700 : 420); if (strong && big) this.ripple(p, wait); this.stir(wait + 1100); };
    if (army) {
      const men = this.army(from, to), W = max(...men.map((m) => m.wave)) + 1, life = 100 + (W - 1) * SELVES.gap + SELVES.run + SELVES.out;
      this.add(0, life, (g, k) => { for (const m of men) this.drawSelf(g, m, k * life, 1); });
      for (let w = 0; w < W; w++) hit(to, 80 + w * SELVES.gap + SELVES.run, w === W - 1); return;
    }
    if (s.form?.f === "thu" && spirits.length && !motifOf(s.form, path)) { // thú ảnh lao tới rồi mới nổ
      const N = min(8, spirits.length); spirits.slice(0, N).forEach((b, i) => this.spirit(b, from, to, i, N, rgb, s.form!.s ?? 2, i * 70, 520, to)); for (const i of N > 1 ? [0, N - 1] : [0]) hit(to, 330 + i * 70, big && i === N - 1); return;
    }
    const m = motifOf(s.form, path);
    if (m) { // chiêu có hình vẽ riêng
      if (m === "khidan") { this.finger = now + 850; st.tip = this.stance(me, to).tip; }
      const cells = s.shape && s.shape !== "don" ? (s.area ?? []).filter((n) => n !== s.to).sort((a, b) => seeded(a) - seeded(b)).map(this.spot) : [];
      this.motif(m, s.form, s.form?.c ?? "#a9b8ff", st.tip, from, to, cells, big, now, s.shape === "xuyen", s.name, 0, path);
      return;
    }
    this.fx.onCue({ type: "shoot", path, big, ally: false }, st, this.fake("", to));
    if (!near && !(s.shape === "quat")) this.flying.push({ s: { x: st.tip.x, y: st.tip.y, delay: 0, path, big, dmg: 0, crit: false, dodged: false, hp: 0, ally: false, open: false, ox: st.tip.x, oy: st.tip.y }, to: st.to, t0: now, ms: FLY_MS });
    const wait = near ? 70 : FLY_MS; hit(to, wait, big || s.shape === "lon");
    if (s.shape && s.shape !== "don") (s.area ?? []).filter((n) => n !== s.to).sort((a, b) => seeded(a) - seeded(b)).slice(0, this.lite ? 2 : 4).forEach((n, i) => hit(this.spot(n), wait + 50 + i * 45, false)); // chiêu trùm nhiều ô: nổ lan ra vài ô nữa
  }
  /** Thần Đạn Chỉ tụ lực: khí quanh người bị hút, nén lại thành một viên nhỏ ở đầu ngón tay */
  private nip(me: Actor | undefined, from: P, to: P, ms: number) {
    this.finger = performance.now() + ms + 850; this.light({ x: from.x, y: from.y - 20 }, "210, 236, 232", 0.4, 0, ms);
    this.add(0, ms, (g, k) => { const p = this.stance(me, to, true).tip; g.lineCap = "round";
      for (let i = 0; i < (this.lite ? 7 : 14); i++) { const u = (seeded(i) + k * (1.2 + ms / 500)) % 1, r = 74 * (1 - u) ** 1.4 + 6, a = seeded(i + 40) * 6.28 + u * 4.2; for (const [w, c, o] of [[3, "46, 70, 80", 0.28], [1.5, "255, 255, 255", 0.9]] as const) { g.strokeStyle = `rgba(${c}, ${o * sin(PI * u)})`; g.lineWidth = w * (0.4 + u * 0.6); g.beginPath(); for (let j = 0; j < 7; j++) { const b = a - j * 0.09, q = r + j * 2.6; g.lineTo(p.x + cos(b) * q, p.y + sin(b) * q * 0.86); } g.stroke(); } } // sợi khí xoáy vào
      const r = 13 - 6.5 * out3(k * 1.2), shiver = k > 0.6 ? sin(k * 190) * 0.7 : 0; pellet(g, p.x + 3 * (this.actors.get("me")?.face ?? 1), p.y + shiver, r * min(1, k * 5), 0.95); });
  }
  /** Diễn một hình vẽ của chiêu (art/skillMotif), kèm đèn, rung, vết cháy đúng lúc trúng. `gather`: mới đang tụ lực, chừng ấy mili giây nữa mới ra đòn */
  private motif(m: Motif, form: SkillForm | undefined, color: string, hand: P, from: P, to: P, cells: P[], big: boolean, now: number, line = false, name?: string, gather = 0, path: PathId | null = null, guard?: { form: AuraForm; heal: boolean }) {
    const rgb = rgbOf(color), near = hypot(to.x - from.x, to.y - from.y) < U * 1.3;
    /** Chấn động lan trên mặt đất: vành xung kích và bụi cuộn */
    const quake = (p: P, wait: number, r: number) => { this.add(wait, 620, (g, k) => { g.save(); g.translate(p.x, p.y + 3); g.scale(1, SQUASH); for (let i = 0; i < 2; i++) { const u = clamp(k * 1.2 - i * 0.16); if (u <= 0 || u >= 1) continue; const z = r * out3(u); for (const [w, c] of [[11, `rgba(24, 18, 16, ${0.34 * (1 - u)})`], [5, `rgba(${rgb}, ${0.85 * (1 - u)})`], [2, `rgba(255, 255, 255, ${1 - u})`]] as const) { g.strokeStyle = c; g.lineWidth = w * (1 - u * 0.7); g.beginPath(); g.arc(0, 0, z, 0, 7); g.stroke(); } } g.restore(); }, false, -1);
      this.due.push({ at: performance.now() + wait, run: () => { this.fx.jolt(big ? 13 : 8, 0.04); for (let i = 0; i < (this.lite ? 5 : 11); i++) { const a = (i / (this.lite ? 5 : 11)) * 6.28 + Math.random() * 0.5, v = 1.5 + Math.random() * 1.3; this.fx.bit({ x: p.x + cos(a) * r * 0.3, y: p.y + sin(a) * r * 0.2, vx: cos(a) * r * v, vy: sin(a) * r * v * 0.6 - 10, g: -12, life: 0.45 + Math.random() * 0.4, r: 5 + Math.random() * 7, rgb: "198, 182, 150", shape: "khoi" }); } } }); };
    const pale = m === "nuoc" || form?.f === "am" || rgb.split(",").every((v) => Number(v) > 185) ? 0.42 : 1; // màu gần trắng, bọt nước, tiếng động mà rọi hết sức thì loá mất cả con thú
    const hit = (p: P, wait: number, strong: boolean) => { this.light(p, rgb, (strong ? 1 : 0.55) * pale, wait, strong ? 650 : 340); this.due.push({ at: now + wait, run: () => { this.fx.jolt(strong ? (big ? 11 : 5) : 2, strong && big ? 0.05 : 0); if (strong && m !== "khidan") this.fx.scar(p.x, to.y, big ? 70 : 38, rgb); } }); if (strong && big) { if (this.ripples.length < 2) this.ripple(p, wait); quake({ x: p.x, y: to.y }, wait, U * 2.1); } this.stir(wait + 900); };
    const cast: MotifCast = { name, m, form, path, color, rgb, hand, from, to, cells, near, big, line, lite: this.lite, unit: U, squash: SQUASH, rate: this.q.rate }, stage: Omit<MotifStage, "more"> = { body: (wait, ms, f) => { this.guises.push({ t0: now + wait, ms, f }); this.stir(wait + ms); }, me: (g, o) => this.mirror(g, o), soul: (g, p, o) => this.soul(g, p, o), foe: (p, wait, ms, f) => { if (this.plain) return; this.grabs.push({ x: p.x, y: p.y, t0: now + wait, ms, f }); this.stir(wait + ms); }, bulk: (p) => { const a = this.unitAt(p); return a ? this.beastSize(a) : { w: U, h: U }; },
      room: () => ({ w: this.F.w, h: this.F.h }), look: (pose) => { const a = this.actors.get("me")!, img = image(fightArt(pose ? (a.back && FIGHT_BACK[pose]) || pose : this.poseOf(a))); return ready(img) ? img : null; }, onBody: (g, draw, tight) => this.onBody(g, draw, tight), pose: (wait, ms, pose) => { const early = beatOf(pose) === "danh" ? min(EARLY, wait) : 0; this.forced.push({ t0: now + wait - early, ms: ms + early, pose, room: gather ? min(ms, max(0, gather - wait)) : ms }); this.stir(wait + ms + SETTLE_MS); }, stand: (pose) => { const a = this.actors.get("me"), face = a?.face ?? 1, p = (a?.back && FIGHT_BACK[pose]) || pose, at = (v: [number, number]) => { const here = () => (this.painting && a?.pose === p ? a.flow.carry(v, performance.now()) : v); return { get x() { return from.x + face * here()[0] * PX; }, get y() { return from.y + 5 - here()[1] * PX; } }; }; return { tip: at(fightTip(p)), rear: at(fightRear(p)), face, back: !!a?.back }; }, palm: () => this.palm(to), reach: (wait, ms, f) => { this.reaches.push({ t0: now + wait, ms, f }); this.stir(wait + ms); }, bare: (wait, ms) => { this.bares.push({ t0: now + wait, ms }); this.stir(wait + ms); }, shove: (p, dir, far, wait, hold = 0) => { if (this.plain) return; this.shoves.push({ x: p.x, y: p.y, dir, far, hold, t0: now + wait }); this.stir(wait + hold + SHOVE.back + 60); }, add: (wait, ms, draw, y) => this.add(wait, ms, draw, false, y), hit, glow, bit: this.fx.bit, at: (wait, run) => { this.due.push({ at: performance.now() + wait, run }); this.stir(wait + 900); }, quake,
      warp: (p, wait, ms, o) => { if (this.plain || this.lite) return; this.ripples.push({ x: p.x, y: p.y, t0: now + wait, ms, wide: (k) => o.from + (o.to - o.from) * k, much: o.much ?? 0.05, flat: 1, dir: o.dir, open: o.open }); this.stir(wait + ms); }, dusk: (a, ms) => this.dusk(a, ms), slice: (p, ang, wait, far) => { if (this.plain || this.lite) return; const t0 = performance.now() + wait; if (this.slices.some((c) => Math.abs(c.t0 - t0) < SLICE_MS && c.far > far)) return; this.slices = this.slices.filter((c) => Math.abs(c.t0 - t0) >= SLICE_MS); this.slices.push({ x: p.x, y: p.y, ang, far, t0 }); }, flash: (c, a, wait, ms) => { if (!this.plain) this.flashes.push({ rgb: c, a, t0: performance.now() + wait, ms }); } };
    if (guard) castGuard(guard.form, cast, { ...stage, more: () => {} }, guard.heal); else if (gather) gatherMotif(cast, stage, gather); else castMotif(cast, stage);
  }
  private light(p: P, rgb: string, much: number, wait: number, ms: number) { if (!this.plain) this.lights.push({ x: p.x, y: p.y, rgb, much, t0: performance.now() + wait, ms }); }
  private dusk(a: number, ms: number) { if (!this.plain) this.night = { a, t0: performance.now(), ms }; }
  private ripple(p: P, wait: number) { if (!this.plain && !this.lite) this.ripples.push({ x: p.x, y: p.y - 14, t0: performance.now() + wait, ms: RIPPLE_MS, wide: (k) => U * 3.2 * out3(k), much: 0.07, flat: SQUASH }); }
  /** Sóng xô, khí ép: cảnh nằm sau vành ấy vẽ lại hơi phình ra. Chép cảnh một lần rồi dùng cho mọi vành */
  private drawRipples(g: CanvasRenderingContext2D, now: number, s: number) {
    const on = this.ripples.filter((r) => now > r.t0 && now < r.t0 + r.ms); if (!on.length) return; const T = g.getTransform(), W = this.canvas.width, H = this.canvas.height, c = (this.scratch ??= document.createElement("canvas")); if (c.width < W || c.height < H) { c.width = max(c.width, W); c.height = max(c.height, H); } const q = c.getContext("2d")!; q.globalCompositeOperation = "copy"; q.drawImage(this.canvas, 0, 0); q.globalCompositeOperation = "source-over"; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (const r of on) { const k = (now - r.t0) / r.ms, R0 = r.wide(k), cx = r.x * T.a + T.e, cy = r.y * T.d + T.f, a0 = (r.dir ?? 0) - (r.open ?? PI), a1 = (r.dir ?? 0) + (r.open ?? PI); for (const [o, w] of [[-9, 0.35], [0, 1], [9, 0.35]] as const) { const R1 = (R0 + o) * s, z = 1 + r.much * w * (1 - k), out = R1 + 5 * s, inn = max(1, R1 - 5 * s); if (R1 < 6) continue; g.save(); g.beginPath(); g.ellipse(cx, cy, out, out * r.flat, 0, a0, a1); g.ellipse(cx, cy, inn, inn * r.flat, 0, a1, a0, true); g.clip(r.open ? "nonzero" : "evenodd"); g.translate(cx, cy); g.scale(z, z); g.drawImage(c, 0, 0, W, H, -cx, -cy, W, H); g.restore(); } } g.restore();
  }
  /** Xẻ cảnh: nửa trên và nửa dưới đường chém trượt ngược chiều nhau rồi khép lại */
  private drawSlice(g: CanvasRenderingContext2D, c: { x: number; y: number; ang: number; far: number; t0: number }, now: number, s: number) {
    const k = (now - c.t0) / SLICE_MS, far = c.far * s * (1 - k) ** 2; if (far < 0.4) return; const T = g.getTransform(), W = this.canvas.width, H = this.canvas.height, q = (this.scratch ??= document.createElement("canvas")); if (q.width < W || q.height < H) { q.width = max(q.width, W); q.height = max(q.height, H); }
    const z = q.getContext("2d")!; z.globalCompositeOperation = "copy"; z.drawImage(this.canvas, 0, 0); z.globalCompositeOperation = "source-over"; const x = c.x * T.a + T.e, y = c.y * T.d + T.f, ux = cos(c.ang), uy = sin(c.ang), big = W + H;
    for (const sg of [-1, 1]) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.moveTo(x - ux * big, y - uy * big); g.lineTo(x + ux * big, y + uy * big); g.lineTo(x + ux * big - uy * sg * big, y + uy * big + ux * sg * big); g.lineTo(x - ux * big - uy * sg * big, y - uy * big + ux * sg * big); g.closePath(); g.clip(); g.drawImage(q, 0, 0, W, H, ux * far * sg, uy * far * sg, W, H); g.restore(); }
  }
  /** Bóng nắng, bóng do đèn của chiêu, màu tối và mép sáng của một hình vừa vẽ. Gốc toạ độ đang ở chân hình, `face` là hướng đang lật */
  private shadeOf(g: CanvasRenderingContext2D, s: Sprite, src: string, tall: number, at: P, face: number, a: number, dark: number, over: boolean) {
    const black = shade(s, src, "#0c0a12", 0), cast = (x: number, y: number, much: number) => { if (much < 0.02) return; g.save(); g.globalAlpha = much * a; g.transform(1, 0, -x, y, 0, 0); g.scale(face, 1); stamp(g, black, tall); g.restore(); };
    if (!over) { cast(SUN.x, SUN.y, SUN.a * (1 - dark)); for (const l of this.lit) { const x = at.x - l.x, y = (at.y - l.y) / SQUASH, d = hypot(x, y); if (d > 12) cast((x / d) * 1.05, -(y / d) * 0.72, LAMP.cast * l.a * max(0, 1 - d / (LAMP.reach * U * 1.2))); } return; }
    g.save(); g.scale(face, 1); if (dark > 0.02) { g.globalAlpha = dark * a * 0.8; stamp(g, black, tall); }
    g.globalCompositeOperation = "lighter"; for (const l of this.lit) { const x = at.x - l.x, d = hypot(x, (at.y - l.y) / SQUASH), much = LAMP.body * l.a * max(0, 1 - d / (LAMP.reach * U)) * (d < 20 ? 0.3 : 1); if (much < 0.03) continue; g.globalAlpha = much * a; stamp(g, shade(s, src, `rgb(${l.rgb})`, d < 20 ? 0 : x * face < 0 ? 1 : -1), tall); }
    g.restore();
  }
  /** Một con thú ảnh: chưa có `hit` thì đứng hiện dần sau lưng người, có thì lao vào đích rồi tan */
  private spirit(art: { src: string; w: number }, from: P, to: P, i: number, n: number, rgb: string, size: number, wait: number, ms: number, hit: P | null) {
    const face = to.x >= from.x ? 1 : -1, a = n > 1 ? (i / n) * PI * 2 : PI, r = n > 1 ? U * 1.5 : 26, home = { x: from.x + cos(a) * r * (n > 1 ? 1 : face), y: from.y + sin(a) * r * 0.5 - (n > 1 ? 0 : 6) }, tall = U * min(size, n > 1 ? 1.5 : 2.6) * 0.86;
    this.add(wait, ms, (g, k) => {
      const s = sprite(art.src, `rgb(${rgb})`, `rgb(${rgb})`); if (!s) return;
      const u = hit ? clamp(k / 0.62) ** 1.7 : 0, x = home.x + (to.x - home.x) * u, y = home.y + (to.y - home.y) * u - sin(PI * u) * 16, fade = hit ? 1 - clamp((k - 0.62) / 0.38) : out3(k * 2.2);
      for (let j = hit ? 3 : 0; j >= 0; j--) { g.save(); g.globalAlpha = 0.8 * fade * (j ? 0.22 : 1); g.translate(x - face * j * 20 * u, y + 6); g.scale(-face, 1); if (hit) g.rotate(-0.1 * sin(PI * u)); stamp(g, s, tall * (hit ? 1 + (1 - fade) * 0.25 : 0.7 + 0.3 * fade)); g.restore(); }
    });
  }
  /** Chỗ đứng của các bóng Vạn Ngã: trải đều khắp sân, không đứng đè lên đích; chia tốp xen kẽ theo hướng để mỗi tốp ập tới từ nhiều phía */
  private army(from: P, to: P): Self[] {
    const n = this.lite ? SELVES.lite : SELVES.full, flat = (p: P, q: P) => hypot(p.x - q.x, (p.y - q.y) / SQUASH), field = HOME.map((_, i) => this.spot(i)).filter((p) => flat(p, to) > U * 1.2), gap = field.map((p) => flat(p, from) * 0.8), out: P[] = [];
    while (out.length < n) { let b = 0; gap.forEach((d, i) => { if (d > gap[b]) b = i; }); const p = field[b]; out.push(p); field.forEach((q, i) => { gap[i] = min(gap[i], flat(p, q)); }); }
    const W = Math.ceil(n / SELVES.team), way = (p: P) => atan2(p.y - to.y, p.x - to.x);
    return out.sort((a, b) => way(a) - way(b)).map((a, i) => { const d = max(1, hypot(to.x - a.x, to.y - a.y)), fx = (to.x - a.x) / d, fy = (to.y - a.y) / d, hit = { x: to.x - fy * U * 0.6, y: to.y + fx * U * 0.36 }; return { a, hit, past: { x: hit.x + fx * U * 1.7, y: hit.y + fy * U * 1.7 }, face: to.x >= a.x ? 1 : -1, wave: i % W, i }; });
  }
  /** Một cái bóng ở mili giây `t` (âm: còn đang vận sức). Dáng chỉ phụ thuộc `t` nên lúc vận sức nối sang lúc đánh không gãy nhịp */
  private drawSelf(g: CanvasRenderingContext2D, m: Self, t: number, show: number) {
    const go = 100 + m.wave * SELVES.gap, u = clamp((t - go) / SELVES.run), v = clamp((t - go - SELVES.run) / SELVES.out), a = show * (1 - clamp((v - 0.2) / 0.8)); if (a <= 0) return;
    const e = u * u * (2 - u), p = v > 0 ? { x: m.hit.x + (m.past.x - m.hit.x) * v * (2 - v), y: m.hit.y + (m.past.y - m.hit.y) * v * (2 - v) } : { x: m.a.x + (m.hit.x - m.a.x) * e, y: m.a.y + (m.hit.y - m.a.y) * e };
    // đứng chờ thì dang tay lơ lửng; tới lượt thì chuyển thế lao quyền, thân chúi theo hướng bay
    const fly = clamp(u / 0.18), bob = CALM ? 0 : sin(t / 330 + m.i) * 3, dive = atan2(m.hit.y - m.a.y, Math.abs(m.hit.x - m.a.x)) * 0.6;
    glow(g, p.x, p.y, 30, "255, 214, 110", 0.35 * a);
    for (const [pose, w] of [["ban-the", 1 - fly], ["lao-quyen", fly]] as const) {
      const f = w > 0 && filmSprite(pose, "#ffd77a"); if (!f) continue; const rush = pose === "lao-quyen";
      for (let j = rush && u < 1 ? 2 : 0; j >= 0; j--) { g.save(); g.globalAlpha = a * w * (j ? 0.2 : 1); g.translate(p.x - m.face * cos(dive) * j * 24 * u, p.y - HOVER - (rush ? 0 : bob) - sin(dive) * j * 24 * u); g.scale(m.face, 1); if (rush) g.rotate(dive); stamp(g, f.s, f.tall); g.restore(); } // hai bóng mờ kéo theo sau
    }
  }

  // ── Vẽ ──
  private beastSize(a: Actor) { const img = a.u.src ? image(a.u.src) : null, wide = a.u.hp == null ? 9 : a.u.key === "h0" ? PACK_FIT.lead : PACK_FIT.mate; if (!img || !ready(img)) return { w: U, h: U }; const k = min(a.u.w / img.naturalWidth, a.u.h / img.naturalHeight, wide / img.naturalWidth) * U; return { w: img.naturalWidth * k, h: img.naturalHeight * k }; }
  /** Các ô của bàn cờ, để nền vẽ thẳng lên mặt đất */
  private plots(): Plot[] {
    const spots = HOME.map((_, n) => this.spot(n)), turn = TALL ? 0 : PI / 6;
    return spots.map((p, n) => {
      const corner = Array.from({ length: 6 }, (_, i): [number, number] => { const a = turn + (i * PI) / 3; return [p.x + cos(a) * R, p.y + sin(a) * R * SQUASH]; });
      const side = corner.map(([x, y], i) => { const [u, v] = corner[(i + 1) % 6], ex = x + u - p.x, ey = y + v - p.y; return NEXT[n].find((m) => hypot(spots[m].x - ex, spots[m].y - ey) < R / 2) ?? -1; });
      return { ...p, corner, side, land: this.terrain[n] };
    });
  }
  /** Nền tĩnh: tranh đất, bàn cờ kẻ trên mặt đất, bóng cây và núi */
  private paintLand() {
    const strip = image(stripOf(this.q.ground)), wood = image(SCENERY), key = `${this.canvas.width}x${this.canvas.height}|${ready(strip)}|${ready(wood)}`; if (this.land && key === this.landKey) return this.land; this.landKey = key;
    for (const i of [strip, wood]) if (!ready(i)) i.decode().then(() => this.stir(60)).catch(() => {});
    const s = this.canvas.width / this.F.w, el = paintGround(this.q.ground, { ...this.F, top: this.oy - 4 }, s, ready(strip) ? strip : null, this.plots(), ready(wood) ? wood : null), g = el.getContext("2d")!; g.setTransform(s, 0, 0, s, 0, 0);
    this.trees.clear(); // cỡ sân đổi thì vẽ lại cây, núi
    this.terrain.forEach((t, n) => { if (t !== "rung" && t !== "nui") return; const p = this.spot(n), q = this.decorOf(n), c = document.createElement("canvas"); c.width = q.width; c.height = q.height; const b = c.getContext("2d")!; b.drawImage(q, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = "#0c0a12"; b.fillRect(0, 0, c.width, c.height); g.save(); g.globalAlpha = SUN.a; g.translate(p.x, p.y + WOOD.foot - 4); g.transform(1, 0, -SUN.x, SUN.y, 0, 0); g.drawImage(c, -WOOD.w / 2, -WOOD.up - WOOD.foot + 4, c.width / s, c.height / s); g.restore(); }); // bóng nắng của cây, đá
    return (this.land = el);
  }
  /** Cây, đá của ô `n`; có người hay thú đứng ngay phía sau thì mờ đi cho khỏi che */
  private decor(g: CanvasRenderingContext2D, n: number) {
    const p = this.spot(n), s = this.canvas.width / this.F.w, el = this.decorOf(n); let hide = 0;
    for (const a of this.actors.values()) { if (a.u.ghost) continue; const dx = Math.abs(a.at.x - p.x), dy = p.y - a.at.y; hide = max(hide, clamp((U * 0.95 - dx) / (U * 0.4)) * clamp((dy - 4) / 14) * clamp((WOOD.up - dy) / 14)); }
    g.globalAlpha = 1 - WOOD.fade * hide; g.drawImage(el, p.x - WOOD.w / 2, p.y - WOOD.up, el.width / s, el.height / s); g.globalAlpha = 1;
  }
  /** Vẽ một lần thành tranh nhỏ rồi dùng lại */
  private decorOf(n: number) {
    const s = this.canvas.width / this.F.w, land = this.terrain[n]; let el = this.trees.get(n);
    if (!el) { el = document.createElement("canvas"); el.width = Math.ceil(WOOD.w * s); el.height = Math.ceil((WOOD.up + WOOD.foot + 2) * s); const q = el.getContext("2d")!, sheet = image(SCENERY); q.scale(s, s); q.imageSmoothingQuality = "high"; if (ready(sheet) && (land === "rung" || land === "nui")) paintScenery(q, sheet, this.q.ground, land, n, WOOD.w / 2, WOOD.up + WOOD.foot); this.trees.set(n, el); }
    return el;
  }
  /** Cắt sẵn con rối của thế `p` lúc đầu trận, để lúc tung chiêu khỏi phải cắt. `other`: hướng nhìn kia (đang nhìn nghiêng thì là từ sau lưng) */
  prepare(p: FightPose, other: boolean) { const back = !!this.actors.get("me")?.back !== other, q = (back && FIGHT_BACK[p]) || p, img = image(fightArt(q)), joints = fightBones(q), go = () => { if (joints && !CALM && !this.off) puppet(img, bonesOf(joints), this.sharp()); }; if (ready(img)) go(); else void img.decode().then(go).catch(() => {}); }
  /** Vẽ người đang cử động to gấp mấy tranh dáng: dư một chút so với cỡ thật trên màn hình cho nét */
  private sharp() { return min(0.95, (this.canvas.width / this.F.w) * PX * 1.3); }
  private grabs: { x: number; y: number; t0: number; ms: number; f: (k: number) => Guise }[] = [];
  private unitAt(p: P) { return [...this.actors.values()].find((a) => !a.u.hero && hypot(a.at.x - p.x, a.at.y - p.y) < U * 0.6); }
  /** Vẽ trong khung tranh dáng của người ra chiêu */
  private onBody(g: CanvasRenderingContext2D, draw: Parameters<MotifStage["onBody"]>[1], tight = false) {
    const a = this.actors.get("me"), img = a && image(fightArt(this.poseOf(a))), now = performance.now(); if (!a?.seat || !img || !ready(img)) return; const z = a.seat, k = min(1, 420 / max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), s = (img.naturalHeight * PX) / h;
    g.save(); g.globalAlpha *= this.guise(now).a; g.translate(z.x, z.y); g.rotate(z.turn); g.scale(a.face * z.kx * s, z.ky * s);
    if (!tight || a.flow.still(now)) { g.translate(-w / 2, -h); draw(g, w, h); } else { const [el, q] = this.skin; el.width = w; el.height = h; draw(q, w, h); g.globalAlpha = 1; g.scale(1 / k, 1 / k); a.flow.skin(g, el, now); } g.restore(); // tay chân đang đi thì uốn lớp phủ theo
  }
  private skin = (() => { const el = document.createElement("canvas"); return [el, el.getContext("2d")!] as const; })();
  private shoves: { x: number; y: number; dir: number; far: number; hold: number; t0: number }[] = [];
  /** Kẻ đứng ở `at` đang bị đánh văng ra sao: khựng run và bẹp lại, bật lùi, rồi lảo đảo về chỗ */
  private shoved(at: P, now: number): Required<Guise> {
    const o = { x: 0, y: 0, kx: 1, ky: 1, turn: 0, a: 1, dip: 0 }; if (this.grabs.length) { this.grabs = this.grabs.filter((q) => now < q.t0 + q.ms); for (const q of this.grabs) if (now >= q.t0 && hypot(q.x - at.x, q.y - at.y) < U * 0.6) { const v = q.f((now - q.t0) / q.ms); o.x += v.x ?? 0; o.y += v.y ?? 0; o.kx *= v.kx ?? 1; o.ky *= v.ky ?? 1; o.turn += v.turn ?? 0; o.a *= v.a ?? 1; o.dip = max(o.dip, v.dip ?? 0); } }
    for (const s of this.shoves) { const t = now - s.t0, dx = cos(s.dir), dy = sin(s.dir) * 0.45; if (t < 0 || hypot(s.x - at.x, s.y - at.y) > U * 0.6) continue;
      if (t < s.hold) { o.kx *= 0.84; o.ky *= 1.07; o.x += dx * 4 + sin(t / 4.5) * 2; continue; } const u = t - s.hold, d = track(u, [0, 0], [SHOVE.out, 1], [SHOVE.out + 130, 0.94], [SHOVE.back, 0]); o.x += dx * s.far * d; o.y += dy * s.far * d - 0.3 * s.far * sin(PI * clamp(u / 210)); o.turn += Math.sign(dx || 1) * min(0.42, s.far * 0.011) * track(u, [0, 0], [SHOVE.out, 1], [260, 0.5], [SHOVE.back * 0.8, 0]); const z = 0.16 * (1 - clamp(u / 160)); o.kx *= 1 - z; o.ky *= 1 + z * 0.5; }
    return o;
  }
  /** Máy quay giật theo hướng cú đánh rồi lắc lại */
  private kick(now: number): P { const o = { x: 0, y: 0 }; this.shoves = this.shoves.filter((s) => now < s.t0 + s.hold + SHOVE.back); for (const s of this.shoves) { const t = now - s.t0; if (t < 0 || t > 420) continue; const a = min(SHOVE.kick, s.far * 0.34) * Math.exp(-t / 105) * cos(t / 30); o.x += cos(s.dir) * a; o.y += sin(s.dir) * a; } return o; }
  private guises: { t0: number; ms: number; f: (k: number) => Guise }[] = [];
  /** Dáng người ra chiêu lúc này (phồng to, mờ đi, bay lên…), nhiều phép chồng lên nhau thì cộng dồn */
  private guise(now: number): Omit<Required<Guise>, "dip"> { const o = { x: 0, y: 0, kx: 1, ky: 1, turn: 0, a: 1 }; this.guises = this.guises.filter((q) => now < q.t0 + q.ms); for (const q of this.guises) if (now >= q.t0) { const v = q.f((now - q.t0) / q.ms); o.x += v.x ?? 0; o.y += v.y ?? 0; o.kx *= v.kx ?? 1; o.ky *= v.ky ?? 1; o.turn += v.turn ?? 0; o.a *= v.a ?? 1; } return o; }
  /** Vẽ thêm một bóng của người ra chiêu */
  private mirror(g: CanvasRenderingContext2D, o: Guise & { tint?: string }) { const a = this.actors.get("me"), s = a?.look && (!o.tint ? a.look.s : a.look.src ? sprite(a.look.src, "#fff4dc", o.tint) : dyed(a.look.s, o.tint)); if (!a || !s) return; g.save(); g.globalAlpha *= clamp(o.a ?? 1); g.translate(a.at.x + (o.x ?? 0), a.at.y + 5 + (o.y ?? 0)); g.rotate(o.turn ?? 0); g.scale(a.face * (o.kx ?? 1), o.ky ?? 1); stamp(g, s, a.look!.tall); g.restore(); }
  /** Vẽ hồn của kẻ đứng ở `p`, hoặc của người ra chiêu (null) */
  private soul(g: CanvasRenderingContext2D, p: P | null, o: Guise & { rgb: string; pose?: FightPose }) {
    const a = p ? this.unitAt(p) : this.actors.get("me"), src = !a ? "" : p ? a.u.src : fightArt(o.pose ? (a.back && FIGHT_BACK[o.pose]) || o.pose : this.poseOf(a)), img = src ? image(src) : null; if (!a || !img || !ready(img)) return;
    const el = soulOf(img, o.rgb, !p), k = (p ? this.beastSize(a).h : img.naturalHeight * PX) / el.height; g.save(); g.globalAlpha *= clamp(o.a ?? 1); g.translate(a.at.x + (o.x ?? 0), a.at.y + 5 + (o.y ?? 0)); g.rotate(o.turn ?? 0); g.scale((p ? (a.u.flip ? -1 : 1) : a.face) * (o.kx ?? 1) * k, (o.ky ?? 1) * k); g.drawImage(el, -el.width / 2, -el.height); g.restore();
  }
  private dark = 0; private finger = 0; // tới lúc nào thì còn giữ thế chỉ kiếm (chiêu búng tay)
  private drawActor(g: CanvasRenderingContext2D, a: Actor, now: number) {
    const u = a.u, k = clamp((now - a.t0) / a.ms), far = hypot(a.to.x - a.from.x, a.to.y - a.from.y), hop = sin(PI * k) * min(26, far * 0.13) + riseOf(a.up) + (CALM ? 0 : sin(now / 330) * 3 * a.up), show = (u.ghost ? 0.42 : u.faded ? 0.5 : 1) * (u.hero ? 1 : 1 - a.fall); if (show <= 0.01) return;
    const { x, y } = a.at; g.save(); g.globalAlpha = show * (u.ghost ? 0.6 : 0.85);
    g.fillStyle = u.point ? "rgba(255, 212, 94, .8)" : u.foe ? "rgba(196, 40, 28, .5)" : "rgba(47, 125, 116, .62)"; g.beginPath(); g.ellipse(x, y + 2, 21, 21 * SQUASH * 0.75, 0, 0, 7); g.fill(); g.globalAlpha = show; const blow = u.hero ? null : this.shoved(a.at, now); if (blow) g.globalAlpha *= blow.a; g.translate(x + (blow?.x ?? 0), y - hop + (blow?.y ?? 0));
    if (u.hero) {
      const pose = u.hero.pose, since = now - a.beatAt, line = "#fff4dc", film = pose === "vannga" ? filmSprite("ban-the", line) : null, p = this.poseOf(a), src = film?.src ?? fightArt(p), img = image(src), joints = u.ghost || CALM ? undefined : fightBones(film ? "ban-the" : p), script = this.owned(a, now), own = script?.pose, set = !!own, b = STRIKES.has(pose) && !CALM && !set ? sin(PI * clamp(since / STRIKE_MS)) : 0;
      if (a.pose !== p) { a.pose = p; a.turnAt = now; }
      const z = u.ghost ? null : this.guise(now), free = own && !CALM && !this.guises.some((q) => now >= q.t0), go = free && SWING.poses.has(own) ? sin(PI * min(1, (now - a.turnAt) / SWING.ms) ** 0.45) : 0, on = LUNGE * b + SWING.far * go; // cảnh nào tự cho người cử động thì thôi chồm
      const seat: Seat = (a.seat = { x: x + cos(a.ang) * on + (z?.x ?? 0), y: y - hop + 5 + sin(a.ang) * on + (z?.y ?? 0), turn: (z?.turn ?? 0) + a.face * SWING.turn * go, kx: z?.kx ?? 1, ky: (z?.ky ?? 1) * (CALM || u.ghost || pose === "guc" ? 1 : 1 + sin(now / 520) * 0.01) }); // ky kèm hơi thở
      if (!joints) a.flow = new PoseFlow(); else if (ready(img)) a.flow.go(puppet(img, bonesOf(joints), this.sharp(), film ? film.tall / PX / img.naturalHeight : 1), beatOf(p), now, script?.room);
      const bare = !!joints && this.bares.some((q) => now >= q.t0 && now < q.t0 + q.ms), arm = joints && this.reaches.find((q) => now >= q.t0 && now < q.t0 + q.ms), aim = arm?.f((now - arm.t0) / arm.ms); a.flow.reach(aim && aim.much > 0.01 ? { to: this.onSelf(a, seat, aim.to), much: aim.much } : null); if (bare || !a.flow.still(now)) a.look = { s: a.flow.draw((a.el ??= document.createElement("canvas")), now, this.sharp(), line, bare), src: "", tall: LIVE_H * PX }; // tay chân đang đi
      else { const made = film?.s ?? sprite(src, line); if (made) a.look = { s: made, src, tall: film?.tall ?? img.naturalHeight * PX }; }
      if (a.look) { // tranh thế mới chưa tải xong thì còn giữ thế cũ, không biến mất
        const { s, src: art, tall } = a.look;
        if (pose === "luot" && k < 1) for (let j = 3; j > 0; j--) { g.save(); g.globalAlpha = 0.16 * show; g.translate(-cos(a.ang) * j * 22, 5 - sin(a.ang) * j * 22); g.scale(a.face, 1); stamp(g, s, tall); g.restore(); }
        if (!u.ghost && pose !== "guc") { const f = floating(z, tall); g.save(); g.translate(f.x, 5 + hop); this.shadeOf(g, s, art, tall, a.at, a.face, show * f.a, this.dark, false); g.restore(); }
        const seen = show * (z?.a ?? 1); if (seen < 0.02) { g.restore(); return; }
        g.translate(seat.x - x, seat.y - y + hop); g.rotate(seat.turn); g.scale(a.face * seat.kx, seat.ky);
        if (pose === "guc") g.rotate(-1.25 * out3(since / 700)); else if (pose === "trung") g.rotate(-0.16 * (1 - clamp(since / 420))); else if (pose === "chay" && k < 1) g.rotate(0.06 + 0.05 * sin(k * PI * 4)); else g.rotate(0.08 * b);
        g.globalAlpha = seen; stamp(g, s, tall); if (!u.ghost) this.shadeOf(g, s, art, tall, { x: a.at.x, y: a.at.y }, 1, seen, this.dark, true);
      }
    } else {
      const size = this.beastSize(a), hit = (now - a.hitAt) / HURT_MS, sore = hit >= 0 && hit < 1 ? 1 - hit : 0, line = u.foe && !u.ghost ? (u.point ? "#ffd45e" : "#fff4dc") : "rgba(255, 244, 220, .55)", s = u.src ? sprite(u.src, line, sore > 0.25 ? "#e0402c" : undefined) : null;
      const live = s && u.src && !u.ghost ? s : null, flip = u.flip ? -1 : 1; if (live && a.fall < 0.05) { const f = floating(blow, size.h); g.save(); g.translate(f.x - (blow?.x ?? 0), 6 + hop - (blow?.y ?? 0)); this.shadeOf(g, live, u.src!, size.h, a.at, flip, show * f.a * (1 - clamp((blow?.dip ?? 0) / (size.h * 0.5))), this.dark, false); g.restore(); }
      if (blow!.dip > 0.5) { g.beginPath(); g.rect(-300, -900, 600, 906 + hop - blow!.y); g.clip(); g.translate(0, blow!.dip); } // lún xuống đất: phần dưới mặt đất bị che
      g.translate(CALM ? 0 : sin(hit * 28) * sore * 5, 6); g.rotate(a.fall * 1.2 * (u.flip ? 1 : -1) + blow!.turn); g.scale((u.flip ? -1 : 1) * blow!.kx, (u.crouch ? 0.86 : 1) * (CALM ? 1 : 1 + sin(now / 610 + a.to.x) * 0.012) * blow!.ky);
      if (s) { stamp(g, s, size.h); if (live) this.shadeOf(g, live, u.src!, size.h, a.at, 1, show, this.dark, true); } else { g.font = "40px serif"; g.textAlign = "center"; g.fillStyle = "#3a1a14"; g.fillText("獸", 0, -4); }
    }
    g.restore();
    if (u.hp != null && !u.dead) { g.fillStyle = "#1c120e"; g.fillRect(x - 18, y + 12, 36, 6); g.fillStyle = "#e0533f"; g.fillRect(x - 17, y + 13, 34 * clamp(u.hp), 4); }
  }
  private frame = (now: number) => {
    const dt = min(0.05, (now - this.last) / 1000), g = this.g, q = this.q, F = this.F; this.last = now; if (!q || !this.sized) { this.raf = 0; return; } // raf giữ nguyên trong lúc vẽ: việc hẹn giờ gọi wake() giữa chừng không được mở thêm vòng vẽ thứ hai
   
    const s = this.canvas.width / F.w, mix = 1 - Math.exp(-dt * 11), land = this.paintLand(); let moving = now < this.busyUntil;
    const ripe = this.due.filter((d) => d.at <= now); if (ripe.length) { this.due = this.due.filter((d) => d.at > now); for (const d of ripe) d.run(); } // việc đang chạy có thể hẹn thêm việc mới
    for (const a of this.actors.values()) { const k = clamp((now - a.t0) / a.ms), e = 1 - (1 - k) ** 2; a.at.x = a.from.x + (a.to.x - a.from.x) * e; a.at.y = a.from.y + (a.to.y - a.from.y) * e; a.up = clamp(a.up + (a.u.hero?.pose === "vannga" ? dt / RISE.ms : -dt / RISE.down) * 1000); const sore = now < a.hitAt + HURT_MS; if (!(a.u.dead && now < a.hitAt)) a.fall = clamp(a.fall + (a.u.dead ? dt * 2 : -dt * 4)); if (k < 1 || sore || (a.fall > 0 && a.fall < 1)) moving = true; }
    const me = this.actors.get("me"), hero = me?.at ?? { x: 0, y: 0 }, sh = this.fx.shake(); this.fx.tick(dt, hero);
    g.setTransform(s, 0, 0, s, 0, 0); g.globalAlpha = 1; g.drawImage(land, 0, 0, F.w, F.h);
    // máy quay: nhích lại gần đích rồi lùi ra, rung theo đòn
    const zk = (now - this.zoom.t0) / ZOOM.ms, z = this.plain || zk <= 0 || zk >= 1 ? 1 : 1 + this.zoom.much * sin(PI * zk ** 0.6); if (z > 1) { g.translate(this.zoom.x, this.zoom.y); g.scale(z, z); g.translate(-this.zoom.x, -this.zoom.y); }
    const jerk = this.shoves.length ? this.kick(now) : null; if (jerk) g.translate(jerk.x, jerk.y);
    if (sh) g.translate(sh[0] * 0.6, sh[1] * 0.6); if (z > 1 || sh || jerk) g.drawImage(land, 0, 0, F.w, F.h);
    this.bares = this.bares.filter((q) => now < q.t0 + q.ms); this.reaches = this.reaches.filter((q) => now < q.t0 + q.ms); this.painting = true; this.lights = this.lights.filter((l) => now < l.t0 + l.ms); this.lit = this.lights.filter((l) => now >= l.t0).map((l) => { const k = (now - l.t0) / l.ms; return { x: l.x, y: l.y, rgb: l.rgb, a: l.much * min(1, k * 7, (1 - k) * 2.2) * (0.9 + 0.1 * sin(now / 31)) }; }).sort((a, b) => b.a - a.a).slice(0, this.lite ? 1 : 3);
    const nk = (now - this.night.t0) / this.night.ms; this.dark = nk < 1 ? this.night.a * min(1, nk * 9, (1 - nk) * 3) : 0;
    // ô có dấu: tô màu rồi viền cùng màu cho nổi trên mọi loại đất
    for (let n = 0; n < CELLS; n++) { const c = this.tint[n], w = this.want[n]; for (let i = 0; i < 4; i++) c[i] += (w[i] - c[i]) * mix; const p = this.spot(n); if (c[3] > 0.01) { hex(g, p); const ink = `${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}`; g.fillStyle = `rgba(${ink}, ${c[3].toFixed(3)})`; g.fill(); g.strokeStyle = `rgba(${ink}, ${min(1, c[3] * 1.7).toFixed(3)})`; g.lineWidth = 1.8; g.stroke(); } if (/\bcur\b/.test(q.marks[n])) { hex(g, p, 0.88); g.strokeStyle = "#ffd45e"; g.lineWidth = 3.4; g.stroke(); } }
    for (let i = 1; i < q.route.length; i++) for (const k of [0.25, 0.5, 0.75, 1]) { const a = this.spot(q.route[i - 1]), b = this.spot(q.route[i]), end = k === 1 && i === q.route.length - 1; g.fillStyle = "#1f7a6d"; g.beginPath(); g.ellipse(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, end ? 8 : 3.2, (end ? 8 : 3.2) * SQUASH, 0, 0, 7); g.fill(); }
    for (const a of q.aims) { const p = this.spot(a.cell); g.strokeStyle = a.on ? "#ffd45e" : "#1f5f88"; g.lineWidth = a.on ? 5 : 3; g.beginPath(); g.ellipse(p.x, p.y, 16, 16 * SQUASH, 0, 0, 7); g.stroke(); }
    if (this.dark > 0.01) { g.fillStyle = `rgba(10, 8, 20, ${this.dark})`; g.fillRect(-40, -40, F.w + 80, F.h + 80); }
    if (this.lit.length) { g.save(); g.globalCompositeOperation = "lighter"; for (const l of this.lit) { g.save(); g.translate(l.x, l.y); g.scale(1, SQUASH); glow(g, 0, 0, LAMP.reach * U * 0.8, l.rgb, LAMP.ground * l.a); glow(g, 0, 0, U * 1.3, l.rgb, LAMP.ground * 0.6 * l.a); g.restore(); } g.restore(); } // đèn của chiêu loang trên đất
    this.flying = this.flying.filter((f) => now < f.t0 + f.ms); for (const f of this.flying) { const k = clamp((now - f.t0) / f.ms); f.s.x = f.s.ox + (f.to.x - f.s.ox) * k; f.s.y = f.s.oy + (f.to.y - f.s.oy) * k; }
    this.fx.light(g, this.flying.map((f) => f.s)); this.fx.under(g, hero, F);
    this.list = this.list.filter((f) => now < f.t0 + f.ms); const paint = (low: boolean) => { for (const f of this.list) if (!!f.low === low && f.y == null && now >= f.t0) { g.save(); f.draw(g, (now - f.t0) / f.ms); g.restore(); } }; paint(true);
    const row: { y: number; draw: () => void }[] = [...this.actors.values()].map((a) => ({ y: a.at.y, draw: () => this.drawActor(g, a, now) })); this.terrain.forEach((t, n) => { if (t === "rung" || t === "nui") row.push({ y: this.spot(n).y - 8, draw: () => this.decor(g, n) }); }); for (const f of this.list) if (f.y != null && now >= f.t0) row.push({ y: f.y, draw: () => { g.save(); f.draw(g, (now - f.t0) / f.ms); g.restore(); } }); row.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
    paint(false); for (const f of this.flying) this.fx.shot(g, f.s, { x: f.s.ox, y: f.s.oy }, f.to.x, f.to.y, f.to.y, now / 1000);
    this.ripples = this.ripples.filter((r) => now < r.t0 + r.ms); this.drawRipples(g, now, s);
    this.slices = this.slices.filter((q) => now < q.t0 + SLICE_MS); for (const c of this.slices) if (now >= c.t0) this.drawSlice(g, c, now, s);
    this.flashes = this.flashes.filter((f) => now < f.t0 + f.ms); for (const f of this.flashes) { const k = (now - f.t0) / f.ms; if (k < 0) continue; g.fillStyle = `rgba(${f.rgb}, ${f.a * (1 - k) ** 1.6})`; g.fillRect(-60, -60, F.w + 120, F.h + 120); }
    g.setTransform(s, 0, 0, s, 0, 0); this.fx.over(g, { w: F.w, h: F.h, top: 130 }); this.painting = false; this.afterDraw();
    this.raf = 0; if (moving || this.list.length || this.due.length || this.lights.length || this.slices.length || this.flashes.length) this.raf = requestAnimationFrame(this.frame);
    else if (!CALM) this.rest = window.setTimeout(() => { if (!this.raf && !this.off) this.raf = requestAnimationFrame(this.frame); }, BREATH_MS); // chỉ còn đứng thở: vẽ thưa lại cho đỡ tốn pin
  };
  dispose() { this.off = true; cancelAnimationFrame(this.raf); clearTimeout(this.rest); }
}

const Meter = ({ v, max: full, extra = 0, tone }: { v: number; max: number; extra?: number; tone: string }) => (
  <div className={`bb-meter ${tone}`}><i style={{ width: `${clamp(v / max(full, 1)) * 100}%` }} /><b>{max(0, Math.round(v))}/{full}{extra > 0 && ` +${Math.round(extra)}`}</b></div>
);
/** Đặt thanh máu trên đầu từng người. Hai người đứng sát thì hai thanh dạt ra hai bên, không đè nhau */
function placeBars(s: Stage, box: HTMLElement, wide: number) {
  const all = ([...box.children] as HTMLElement[]).flatMap((el) => { const p = s.head(el.dataset.key!); return p ? [{ el, x: p[0], y: max(el.offsetHeight + 2, p[1] - 3), w: el.offsetWidth, h: el.offsetHeight }] : []; }).sort((a, b) => a.x - b.x);
  const [a, b] = all; if (b && Math.abs(a.y - b.y) < max(a.h, b.h) + 2) { const over = (a.w + b.w) / 2 + 4 - (b.x - a.x); if (over > 0) { a.x -= over / 2; b.x += over / 2; } }
  for (const t of all) t.el.style.transform = `translate(${min(wide - t.w - 2, max(2, t.x - t.w / 2)).toFixed(1)}px, ${(t.y - t.h).toFixed(1)}px)`;
}

export default function BoardStage(q: BoardStageProps) {
  const canvas = useRef<HTMLCanvasElement>(null), texts = useRef<SVGSVGElement>(null), tags = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), size = useRef("");
  useEffect(() => {
    const s = (stage.current = new Stage(canvas.current!, q.terrain, q.ground, q.foeId)); size.current = "";
    s.afterDraw = () => { for (const t of texts.current?.children ?? []) { const d = (t as SVGElement).dataset, lift = Number(d.lift), [x, y] = s.screen(Number(d.at), lift < 0 ? 62 : HERO_H); t.setAttribute("x", String(x)); t.setAttribute("y", String(max(16 + max(0, lift - POP_LIFT), y - lift))); } if (tags.current) placeBars(s, tags.current, canvas.current!.clientWidth); };
    return () => { s.dispose(); stage.current = null; };
  }, [q.terrain, q.ground, q.foeId]);
  useEffect(enterArena, []); // nhạc sân đấu
  useEffect(() => (q.kit?.length ? rehearse(q.kit, U, SQUASH, (p, other) => stage.current?.prepare(p, other)) : undefined), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const s = stage.current!, key = `${q.w}x${q.h}|${q.tall}`; if (size.current !== key) { size.current = key; s.resize(q.w, q.h, !!q.tall); } s.sync(q); });
  const over = useRef<number | null>(null), hover = (n: number | null) => { if (n !== over.current) { over.current = n; q.onHover?.(n); } };
  return (
    <div className="bb-stage" tabIndex={0} role="application" aria-label={q.label} onKeyDown={q.onKeyDown}>
      <canvas ref={canvas} onClick={(e) => { const n = stage.current?.pick(e.nativeEvent.offsetX, e.nativeEvent.offsetY); if (n != null) q.onCell(n); }}
        onPointerMove={(e) => { if (q.onHover && e.pointerType !== "touch") hover(stage.current?.pick(e.nativeEvent.offsetX, e.nativeEvent.offsetY) ?? null); }} onPointerLeave={() => hover(null)} />
      {q.bars && <div ref={tags} className="bb-tags">{q.bars.map((t) => (
        <div key={t.key} data-key={t.key} className="bb-tag" role="group" aria-label={t.name}>
          <Meter v={t.hp} max={t.max} extra={t.shield} tone={t.key === "me" ? "is-me" : "is-foe"} />
          {t.essence && <Meter v={t.essence[0]} max={t.essence[1]} tone="is-ess" />}
        </div>))}</div>}
      <svg ref={texts} width={q.w} height={q.h}>{q.pops.map((t) => <text key={t.key} data-at={t.at} data-lift={t.lift} className={`bb-pop ${t.tone}${t.old ? " old" : ""}`}>{t.text}</text>)}</svg>
    </div>
  );
}
