/**
 * Thú ảnh của chiêu thức. Bàn chân dẫn cả cái chân: chân trụ bám đất và lùi đúng bằng quãng thân tiến lên, chân kia nhấc, gập rồi vươn ra trước; khuỷu, gối, cổ chân gập theo đúng chiều trong tranh. Lưng cong duỗi theo nhịp phi.
 * Theo truyện: lực đạo gọi bóng thú hiện quanh người rồi lao vào địch; Bát Thú Ảnh tám con hoá đặc, đánh từ mọi phía (ch. 317); Bối Sơn Thiềm nhảy lên rồi đè xuống (ch. 289);
 * Long Mã Tinh Hồn, hồn ngựa có sừng như san hô xông tới rồi tự nổ (ch. 530); Viêm Ma, vượn lửa có sừng. Cỡ, nhịp, kiểu ra đòn TỰ CHẾ. Mảnh rời ở pieceSheet.ts.
 */
import type { Beast, SkillForm } from "../data/skillForms";
import { piece, sizeOf as measure, type Dye, type PieceId } from "./pieceSheet";
import { Pen } from "./rigSheet";
import { clamp, hump, mix, rnd, soft, sprayer, TAU, track, type P } from "./skillKit";
import type { MotifCast, MotifStage } from "./skillMotif";
import { castSerpent, gatherSerpent } from "./skillSerpent";

const { sin, cos, PI, min, max, atan2, hypot, abs, acos, floor } = Math, DOWN = PI / 2;

// ── Con số TỰ ĐẶT ──
/** vo: chồm lên vả · huc: cúi đầu húc hất · dap: chồm lên đạp hai vó · can: nhảy bổ tới cắn, lướt qua · giam: giậm sập đất · quan: ngoạm rồi lộn vòng · de: nhảy cao rơi xuống đè · dam: giơ hai tay nện */
type Blow = "vo" | "huc" | "dap" | "can" | "giam" | "quan" | "de" | "dam";
/** id: tên mảnh · long: thân dài mấy ô khi `s` = 1 · step: một bước dài mấy phần chân · duty: chân chạm đất mấy phần nhịp · lift: nhấc cao mấy phần chân · fold: cổ chân gập lúc nhấc (rad) · bend: lưng cong duỗi · hop: nảy cao mấy phần chân · walk: đi từng chân thay vì phi · low: đứng khuỵu y như trong tranh */
interface Build { id: string; long: number; step: number; duty: number; lift: number; fold: number; bend: number; hop: number; blow: Blow; walk?: boolean; low?: boolean; /** đứng cao hơn, thấp hơn mức chung mấy lần */ stand?: number; /** gót nhấc bao nhiêu so với thú chạy bằng ngón */ heel?: number; /** sừng mọc ở đâu: mấy phần dọc thân, cao mấy phần thân */ brow?: [number, number] }
const BUILD: Partial<Record<Beast, Build>> = {
  gau: { id: "gau", heel: 0.75, long: 1.12, step: 0.92, duty: 0.42, lift: 0.3, fold: 0.6, bend: 0.24, hop: 0.07, blow: "vo" }, heo: { id: "heo", long: 1, step: 0.9, duty: 0.38, lift: 0.3, fold: 0.8, bend: 0.14, hop: 0.07, blow: "huc" },
  trau: { id: "trau", long: 1.2, step: 0.9, duty: 0.4, lift: 0.3, fold: 1, bend: 0.12, hop: 0.07, blow: "huc" }, ngua: { id: "ngua", long: 1.22, step: 1.05, duty: 0.34, lift: 0.36, fold: 1.25, bend: 0.13, hop: 0.1, blow: "dap" },
  soi: { id: "soi", long: 1.1, step: 1.05, duty: 0.34, lift: 0.32, fold: 0.85, bend: 0.42, hop: 0.11, blow: "can" }, bao: { id: "bao", long: 1.2, step: 1.1, duty: 0.33, lift: 0.32, fold: 0.85, bend: 0.46, hop: 0.11, blow: "can" },
  ho: { id: "ho", long: 1.25, step: 1.05, duty: 0.35, lift: 0.3, fold: 0.8, bend: 0.38, hop: 0.1, blow: "can" }, voi: { id: "voi", heel: 0.4, long: 1.2, step: 0.72, duty: 0.55, lift: 0.17, fold: 0.5, bend: 0.03, hop: 0.02, blow: "giam", walk: true, brow: [0.66, 0.44] },
  rua: { id: "rua", heel: 0.4, long: 1.1, step: 0.5, duty: 0.6, lift: 0.16, fold: 0.4, bend: 0.02, hop: 0.01, blow: "de", walk: true, low: true }, sau: { id: "sau", heel: 0.45, long: 1.6, step: 0.75, duty: 0.52, lift: 0.18, fold: 0.5, bend: 0.1, hop: 0.02, blow: "quan", walk: true, low: true },
  coc: { id: "coc", heel: 0.5, long: 1.15, step: 0.4, duty: 0.6, lift: 0.14, fold: 0.3, bend: 0.03, hop: 0, blow: "de", walk: true, low: true }, khi: { id: "vuon", heel: 0.7, long: 0.95, step: 0.75, duty: 0.42, lift: 0.26, fold: 0.6, bend: 0.2, hop: 0.07, blow: "dam", stand: 0.96 },
};
export const RIGGED = (b: Beast) => !!BUILD[b];
const TIME = { gather: 950, run: 620, far: 90, blow: 420, after: 620, gap: 230, pack: 110 }; // mili giây: hiện hình, chạy (thêm `far` mỗi ô), ra đòn, tan, con sau cách con trước (từ ba con: `pack`)
/** Chân nào chạm đất lúc nào trong một nhịp, theo thứ tự trước gần, trước xa, sau gần, sau xa: phi và đi bộ */
const FALL = { run: [0.55, 0.66, 0, 0.11], walk: [0.25, 0.75, 0, 0.5] };
const STAND = { front: 0.86, hind: 0.78 }, UNDER = { front: 0.14, hind: 0.06 }; // vai, hông cao mấy phần chân duỗi · bàn chân nghỉ chìa ra trước mấy phần chân
const FOLDED = 0.62;                                                          // vai tới khuỷu tới cổ chân gập lại còn ngắn nhất mấy phần
const CROUCH = { sink: 0.1, curl: 0.14, head: 0.1, pitch: 0.03 };             // khom mình lấy đà

/** Một bàn chân. x, y so với chỗ đứng nghỉ (phần của chân) · tilt: gót nhấc lên (dương) · fold: đốt cổ chân gập ra sau */
interface Foot { x: number; y: number; tilt: number; fold: number }
/** Chân buông khỏi đất: w: buông mấy phần · th: hướng từ vai, hông (rad, 0 là trước mặt, DOWN là xuống đất) · r: duỗi mấy phần */
interface Free { w: number; th: number; r: number; tilt: number; fold: number }
/** Tư thế một con thú. x, y: điểm trên mặt đất dưới giữa thân · side −1: quay sang trái · k: tỉ lệ tranh · up: nhấc khỏi đất (phần của chân) · sink: khuỵu xuống · pitch: ngóc (âm) hay chúi (dương) quanh `pin` (−1 hông, 0 giữa thân, 1 vai) · curl: lưng gù (dương) hay võng · head, tail: ngoảnh đầu, vẫy đuôi (rad) · ph: nhịp chân · go: 0 đứng yên, 1 chạy hết sức · fat: bẹp xuống · roll: lộn người */
interface Pose extends P { side: 1 | -1; k: number; up: number; sink: number; pitch: number; pin: number; curl: number; head: number; tail: number; wag: number; ph: number; go: number; free?: (Free | null)[]; a: number; roll: number; fat: number }
interface Look { c: string; how: Dye; horn: boolean }
const REST: Omit<Pose, "x" | "y" | "side" | "k"> = { up: 0, sink: 0, pitch: 0, pin: 0, curl: 0, head: 0, tail: 0, wag: 0, ph: 0, go: 0, a: 1, roll: 1, fat: 1 };

/** Bàn chân ở phần `p` của nhịp: chạm đất rồi lùi đều, sau đó nhấc lên, gập, đưa ra trước */
function step(B: Build, p: number, go: number, front: boolean): Foot {
  p -= floor(p); const D = B.duty, S = B.step * go, ahead = front ? 0.62 : 0.52, heel = B.heel ?? 1;
  if (p < D) { const u = p / D; return { x: S * (ahead - u), y: 0, tilt: go * heel * 0.95 * soft((u - 0.62) / 0.38), fold: 0 }; }
  const q = (p - D) / (1 - D), m = (-S * (1 - D)) / D * 0.55, x0 = -S * (1 - ahead), x1 = S * ahead, q2 = q * q, q3 = q2 * q;
  return { x: x0 * (2 * q3 - 3 * q2 + 1) + m * (q3 - 2 * q2 + q) + x1 * (3 * q2 - 2 * q3) + m * (q3 - q2), y: -B.lift * go * sin(PI * q ** 0.86) ** 1.25, tilt: go * heel * track(q, [0, 0.95], [0.28, 1.25], [0.66, 0.35], [0.88, -0.22], [1, 0]), fold: go * B.fold * track(q, [0, 0], [0.34, 1], [0.72, 0.3], [1, 0]) };
}
/** Số đo một chân lấy từ tranh: độ dài các đốt, hướng nghỉ, chiều gập */
interface Limb { n: number; ids: string[]; len: number[]; rest: number[]; foot: P; flat: number; /** từ chỗ chạm đất ra tới mũi chân */ toe: number; /** vai tới cổ chân gập lại còn ngắn nhất chừng này */ tight: number; bend: number; total: number; dx: number; dy: number }
const limbs = new Map<string, Limb>();
function limbOf(id: string, end: "t" | "s"): Limb {
  const key = id + end, old = limbs.get(key); if (old) return old; const ids: string[] = [], len: number[] = [], rest: number[] = []; let n = 1, dx = 0, dy = 0, foot: P = { x: 0, y: 0 }, flat = 0, toe = 0;
  for (; n < 6; n++) { const p = measure(`${id}-${end}${n}` as PieceId); ids.push(`${id}-${end}${n}`); const x = p.j[2] - p.j[0], y = p.j[3] - p.j[1]; len.push(hypot(x, y)); rest.push(atan2(y, x)); dx += x; dy += y; if (p.j.length > 4) { flat = p.j[4]; toe = abs(flat) < 0.2 ? (p.w - p.j[2]) * 0.8 : hypot(x, y) * 0.35; foot = { x: x * cos(flat) - y * sin(flat), y: x * sin(flat) + y * cos(flat) }; dx += foot.x - x; dy += foot.y - y; n++; break; } }
  const l: Limb = { n: ids.length, ids, len, rest, foot, flat, toe, tight: min((len[0] + len[1]) * FOLDED, ids.length > 3 ? 1e3 : hypot(dx - foot.x, dy - foot.y) * 0.92), bend: sin(rest[1] - rest[0]) < 0 ? -1 : 1, total: len.slice(0, -1).reduce((a, b) => a + b, 0) + foot.y, dx, dy }; limbs.set(key, l); return l;
}

let veil: HTMLCanvasElement | null = null;
/** Đang mờ thì vẽ cả con ra một tấm riêng rồi mới làm mờ, khỏi nhìn xuyên thấy chân và nếp ghép */
function drawBeast(g: CanvasRenderingContext2D, B: Build, s: Pose, L: Look): ReturnType<typeof drawSolid> {
  if (s.a >= 0.99 || s.a <= 0.01) return drawSolid(g, B, s, L);
  const T = g.getTransform(), z = hypot(T.a, T.b), w = measure(`${B.id}-than` as PieceId).w * s.k * 0.8, up = s.up * limbOf(B.id, "s").total * s.k, x = T.a * s.x + T.c * (s.y - up) + T.e, y = T.b * s.x + T.d * (s.y - up) + T.f, W = Math.ceil(w * 2 * z), H = Math.ceil(w * 1.9 * z), left = Math.round(x - W / 2), top = Math.round(y - w * 1.6 * z);
  veil ??= document.createElement("canvas"); if (veil.width < W) veil.width = W; if (veil.height < H) veil.height = H; const v = veil.getContext("2d")!; v.setTransform(1, 0, 0, 1, 0, 0); v.clearRect(0, 0, W + 2, H + 2); v.setTransform(T.a, T.b, T.c, T.d, T.e - left, T.f - top);
  const d = drawSolid(v, B, { ...s, a: 1 }, L), old = g.globalAlpha; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = old * s.a; g.drawImage(veil, 0, 0, W, H, left, top, W, H); g.restore(); return d;
}
/** Vẽ một con. Trả về mũi, bàn chân trước và chỗ bốn bàn chân, để đặt bụi và vết cào */
function drawSolid(g: CanvasRenderingContext2D, B: Build, s: Pose, L: Look): { nose: P; paw: P; feet: P[] } | null {
  const body = piece(`${B.id}-than` as PieceId, L.c, L.how), F = limbOf(B.id, "t"), H = limbOf(B.id, "s"); if (!body || s.a <= 0.01) return null;
  const [cx, cy, hx, hy, sx, sy] = body.j, half = body.w / 2, unit = (F.total + H.total) / 2, hf = B.low ? F.dy : F.total * STAND.front, hh = B.low ? H.dy : H.total * STAND.hind, tall = ((sy - cy + hf + (hy - cy) + hh) / 2) * (B.stand ?? 1) - s.sink * unit;
  // sống lưng: đi từ giữa thân ra hai đầu, góc đổi dần; đầu và đuôi ngoảnh thêm
  const N = 20, X: number[] = [], Y: number[] = [], V: number[] = [], neck = sx - cx, rump = hx - cx, turn = (d: number) => s.curl * (d / half) + (d > neck ? s.head * soft((d - neck) / (half * 0.62)) * 1.25 : 0) + (d < rump ? s.tail * ((rump - d) / (half * 0.5)) + 0.16 * sin(s.wag - (rump - d) / (half * 0.24)) * ((rump - d) / (half * 0.6)) : 0);
  const at = (d: number): P & { a: number } => { let x = 0, y = 0; const n = 7, st = d / n; for (let i = 0; i < n; i++) { const a = turn(st * (i + 0.5)); x += cos(a) * st; y += sin(a) * st; } return { x, y, a: turn(d) }; };
  for (let i = 0; i <= N; i++) { const v = (body.w * i) / N, p = at(v - cx); X.push(p.x); Y.push(p.y); V.push(v); }
  const joint = (x: number, y: number): P => { const p = at(x - cx); return { x: p.x - sin(p.a) * (y - cy), y: p.y + cos(p.a) * (y - cy) }; }, hip = joint(hx, hy), sho = joint(sx, sy), co = cos(s.pitch), si = sin(s.pitch), spin = (p: P): P => ({ x: p.x * co - p.y * si, y: p.x * si + p.y * co });
  // thân quay quanh chỗ ghim: chồm lên thì hông ở yên, vai nhấc
  const pinB = s.pin < 0 ? { x: hip.x * -s.pin, y: hip.y * -s.pin } : { x: sho.x * s.pin, y: sho.y * s.pin }, pr = spin(pinB), C = { x: pinB.x - pr.x, y: -tall - s.up * unit + pinB.y - pr.y }, world = (p: P): P => { const q = spin(p); return { x: C.x + q.x, y: C.y + q.y }; };
  const root = new Pen(g), pen = root.child(s.x, s.y, 0, (s.k * s.side) * (1 + 0.55 * (1 - s.fat)), s.k * s.fat), roll = abs(s.roll) < 0.12 ? 0.12 * (s.roll < 0 ? -1 : 1) : s.roll, inner = roll === 1 ? pen : pen.child(0, C.y * (1 - roll), 0, 1, roll), feet: P[] = [];
  const leg = (i: number, far: boolean) => {
    const front = i < 2, l = front ? F : H, j = world(front ? sho : hip), ox = far ? half * 0.075 : 0, oy = far ? -half * 0.05 : 0, hx0 = j.x + ox, hy0 = j.y + oy, f = step(B, s.ph - (B.walk ? FALL.walk : FALL.run)[i], s.go, front), base = front ? sx - cx : hx - cx, rx = B.low ? l.dx : l.total * (front ? UNDER.front : UNDER.hind);
    let x = base + ox + rx + f.x * l.total, y = oy + f.y * l.total, tilt = f.tilt, fold = f.fold; const o = s.free?.[i];
    if (o && o.w > 0) { // chân buông: đi theo hướng `th`, cổ chân thả theo cẳng; chạm đất thì bàn chân lại nằm phẳng
      const w = o.w, r = o.r * l.total; x = mix(x, hx0 + cos(o.th) * r, w); y = min(oy, mix(y, hy0 + sin(o.th) * r, w)); const lean = atan2(y - hy0, x - hx0) - DOWN, air = clamp((oy - y) / (0.14 * l.total)); tilt = mix(tilt, (o.tilt + lean) * air, w); fold = mix(fold, o.fold * air, w); }
    if (tilt > 0) { x += l.toe * (1 - cos(tilt)); y -= l.toe * sin(min(DOWN, tilt)); } // kiễng gót thì xoay quanh mũi chân
    feet[i] = { x: s.x + x * s.k * s.side, y: s.y + y * s.k };
    const lean = atan2(y - hy0, x - hx0) - DOWN, foot = l.flat + tilt, c0 = cos(tilt), s0 = sin(tilt); let ax = x - (l.foot.x * c0 - l.foot.y * s0), ay = y - (l.foot.x * s0 + l.foot.y * c0); const can = l.n > 3 ? (front ? DOWN + lean * 0.95 : DOWN - 0.12 + lean * 0.8 + 0.5 * max(0, tilt) * 0.5) + fold : 0, cl = l.n > 3 ? l.len[2] : 0;
    let kx = ax - cos(can) * cl, ky = ay - sin(can) * cl; const a = l.len[0], b = l.len[1], d0 = hypot(kx - hx0, ky - hy0) || 1, d = min((a + b) * 0.992, max(l.tight, abs(a - b) * 1.05 + 2, d0)); // chân ngắn hơn tầm với thì kéo bàn chân lại; gập quá sâu thì đẩy ra
    if (d !== d0) { const nx = hx0 + ((kx - hx0) / d0) * d, ny = hy0 + ((ky - hy0) / d0) * d; ax += nx - kx; ay += ny - ky; kx = nx; ky = ny; }
    const chord = atan2(ky - hy0, kx - hx0), up = chord - l.bend * acos(clamp((a * a + d * d - b * b) / (2 * a * d) * 0.5 + 0.5) * 2 - 1), ex = hx0 + cos(up) * a, ey = hy0 + sin(up) * a, low = atan2(ky - ey, kx - ex);
    const put = (n: number, px: number, py: number, ang: number) => { const p = piece(l.ids[n] as PieceId, L.c, L.how, far); if (!p) return; inner.at(px, py, ang, 1); g.drawImage(p.el, -p.j[0], -p.j[1]); };
    put(l.n - 1, ax, ay, foot); if (l.n > 3) put(2, kx, ky, can - l.rest[2]); put(1, ex, ey, low - l.rest[1]); put(0, hx0, hy0, up - l.rest[0]);
  };
  inner.alpha(s.a); leg(3, true); leg(1, true);
  const trunk = inner.child(C.x, C.y, s.pitch, 1); trunk.strip({ el: body.el, w: body.w, h: body.h, px: cx, py: cy, dx: 0, dy: 0 }, X, Y, V, 1, body.h * 0.42, () => s.a);
  if (L.horn) { const h = piece("sung", L.c, L.how), [bx, by] = B.brow ?? [0.875, 0.38], e = at(body.w * bx - cx); if (h) { trunk.at(e.x + sin(e.a) * body.h * by, e.y - cos(e.a) * body.h * by, e.a - 0.25, 0.62); g.drawImage(h.el, -h.j[0], -h.j[1]); } }
  inner.alpha(s.a); leg(2, false); leg(0, false); root.done();
  const nose = world({ x: X[N], y: Y[N] }); return { nose: { x: s.x + nose.x * s.k * s.side, y: s.y + nose.y * s.k * s.fat }, paw: feet[0], feet };
}

/** Một con trong đàn: đứng chờ ở đâu, chạy tới đâu, bắt đầu lúc nào, chạm đích lúc nào. lap: thân đi bao xa thì đủ một nhịp chân · tall: chân dài bao nhiêu trên sân */
interface Runner { B: Build; kind: Beast; home: P; goal: P; side: 1 | -1; k: number; t0: number; run: number; hit: number; behind: boolean; seed: number; lap: number; tall: number; long: number }
const herdOf = (form: SkillForm | undefined) => [form?.beast ?? []].flat().filter((b) => BUILD[b]).slice(0, 8);
const sizeOf = (q: Pick<MotifCast, "form" | "unit" | "big">, b: Build, n: number) => q.unit * min(q.form?.s ?? 2.3, n > 3 ? 1.75 : n > 1 ? 2.3 : 3.2) * b.long;
function plan(q: MotifCast): Runner[] {
  const all = herdOf(q.form), n = all.length, U = q.unit, dx = q.to.x - q.from.x, dy = q.to.y - q.from.y, far = hypot(dx, dy / q.squash) / U, face: 1 | -1 = dx < -U * 0.2 ? -1 : 1, ux = far < 0.2 ? face : dx / (far * U), uy = far < 0.2 ? 0 : dy / (far * U);
  return all.map((kind, i) => {
    const B = BUILD[kind]!, long = sizeOf(q, B, n), k = long / measure(`${B.id}-than` as PieceId).w, a = (i / n) * TAU + (n > 3 ? PI / n : PI * 0.5), ring = n > 3 ? 1.75 : 1.15, total = limbOf(B.id, "s").total;
    // từ bốn con trở lên thì mỗi con ập vào từ một phía; ít hơn thì cùng phía nhưng so le trên dưới
    const reach = long * (B.blow === "can" ? 0.12 : B.blow === "quan" ? 0.34 : 0.4), goal = n > 3 ? { x: q.to.x + cos(a) * (reach + U * 0.25), y: q.to.y + sin(a) * U * 0.85 * q.squash } : { x: q.to.x - face * reach - ux * U * 0.05, y: q.to.y - uy * reach * 0.6 + (n > 1 ? (i - (n - 1) / 2) * U * 0.42 : 0) + 2 };
    const home = n === 1 ? { x: q.from.x - face * U * 0.55, y: q.from.y - U * 0.3 * q.squash } : { x: q.from.x - ux * U * 0.35 + cos(a) * ring * U * 0.85, y: q.from.y + sin(a) * ring * U * q.squash };
    if (n < 4 && B.blow !== "de") home.x -= face * clamp(RUNUP - ((goal.x - home.x) * face) / U) * U; // đích sát bên thì lùi lại lấy đà
    const side: 1 | -1 = n > 3 ? (cos(a) > 0 ? -1 : 1) : face, t0 = i * (n > 3 ? TIME.pack : TIME.gap), run = (TIME.run + TIME.far * min(6, far)) * (n > 3 ? 0.9 : 1);
    return { B, kind, home, goal, side, k, t0, run, hit: t0 + run + TIME.blow, behind: goal.y < q.to.y - 4, seed: rnd(i + 1), lap: (B.step / B.duty) * total * k, tall: total * k, long };
  });
}
/** Đích gần hơn chừng này ô thì con thú hiện lùi ra sau để có đà chạy */
const RUNUP = 1.5;

/** Đứng yên: thở, ve vẩy đuôi */
const idle = (r: Runner, t: number) => ({ curl: 0.025 * sin(t / 300 + r.seed * 6), head: 0.04 * sin(t / 370 + r.seed * 9), wag: t / 190 + r.seed * 6, sink: 0.012 * sin(t / 300 + r.seed * 6) });
/** Tư thế theo thời gian. `t` tính từ lúc ra đòn, âm là đang tụ lực; `ms`: tụ lực bao lâu (0: đã ra đòn) */
function pose(r: Runner, q: MotifCast, t: number, ms: number): Pose {
  const { B } = r, U = q.unit, i = idle(r, t), wait: 1 | -1 = r.goal.x < r.home.x ? -1 : 1;
  if (t < r.t0) { // hiện hình: trồi lên sau lưng người, gầm một tiếng rồi khom mình chờ
    const u = ms ? clamp(1 + (t - r.t0) / (ms + r.t0)) : 1, show = soft(u * 2.4), roar = track(u, [0.24, 0], [0.46, 1], [0.6, 0.9], [0.8, 0]), c = soft((u - 0.74) / 0.26);
    return { ...REST, x: r.home.x, y: r.home.y, side: wait, k: r.k * mix(0.74, 1, show), a: show, wag: i.wag, tail: -0.12 + 0.1 * roar, pin: -0.7, pitch: -0.13 * roar + CROUCH.pitch * c, curl: i.curl - 0.1 * roar + CROUCH.curl * c, head: i.head - 0.34 * roar + CROUCH.head * c + 0.03 * roar * sin(t / 24), sink: i.sink + 0.03 * roar + CROUCH.sink * c };
  }
  const e = t - r.t0, E = r.run + TIME.blow, h = e - E, side = r.side, L = hypot(r.goal.x - r.home.x, r.goal.y - r.home.y) / U, off = 1 - soft(e / 260); // h: so với lúc đòn trúng
  const s: Pose = { ...REST, x: 0, y: 0, side: n4(q) && e < r.run * 0.8 ? wait : side, k: r.k, a: 1 - soft((h - TIME.after * 0.35) / (TIME.after * 0.65)), wag: i.wag + e / 90, tail: -0.12 * (1 - off) };
  /** đường chạy: [mili giây so với lúc trúng, còn cách đích mấy ô (âm) hay lấn qua mấy ô] */
  const walk = (...keys: [number, number][]) => { const d = track(h, [-E, -L], ...keys.filter(([w]) => w > -E + 60)), f = 1 + d / max(0.01, L), go = (v: number) => clamp(v), m = min(1, f), over = max(0, d); s.x = mix(r.home.x, r.goal.x, m) + side * over * U; s.y = mix(r.home.y, r.goal.y, go(m)); s.ph = 0.86 + r.seed * 0.1 + ((d + L) * U) / r.lap; return d; };
  /** chạy hết sức từ lúc rời chỗ tới `stop` rồi chậm dần trong `ease` mili giây */
  const gallop = (stop: number, ease: number) => { const go = soft(e / 200) * (1 - soft((h - stop) / ease)), p = s.ph * TAU; s.go = go; s.curl = go * B.bend * (cos(p) > 0 ? cos(p) : cos(p) * 0.6) + CROUCH.curl * off + i.curl * (1 - go); s.pitch = -go * (B.walk ? 0.015 : 0.075) * cos(p - 2.6) + CROUCH.pitch * off; s.up = B.walk ? 0 : go * B.hop * (0.5 + 0.5 * cos(2 * p - 0.25)); s.sink = CROUCH.sink * off + 0.03 * go + (B.walk ? B.hop * go * cos(2 * p) : 0); s.head = go * 0.09 * cos(p - 2.2) + CROUCH.head * off + i.head * (1 - go); };
  /** lấy đà từ từ rồi giữ tốc độ, tới `at` thì còn cách đích `stop` ô */
  const pace = (at: number, stop: number): [number, number][] => [[mix(-E, at, 0.27), mix(-L, stop, 0.08)], [mix(-E, at, 0.62), mix(-L, stop, 0.44)], [at, stop]];
  switch (B.blow) {
    case "vo": case "dam": case "giam": { // phanh lại, thu mình, dựng người lên giơ hai chi trước, rồi nện xuống
      const big = B.blow === "giam" ? 0.46 : B.blow === "dam" ? 0.5 : 0.8, T1 = -TIME.blow + 40; walk(...pace(T1, -0.34), [-190, -0.1], [0, 0.03], [200, 0.1]); gallop(T1 - 40, 170); const on = soft((h - T1 + 60) / 120);
      const p = track(h, [T1 - 60, 0], [T1 + 70, 0.1], [-150, -big], [-105, -big * 1.02], [0, 0.13], [110, 0.16], [420, 0.02]), arm = track(h, [T1, DOWN], [-150, B.blow === "giam" ? 0.35 : -0.6], [-100, B.blow === "giam" ? 0.25 : -0.72], [0, 1.02], [140, 1.1]), lift = soft((h - T1 - 30) / 90), late = track(h - 45, [T1, DOWN], [-150, B.blow === "giam" ? 0.4 : -0.45], [-100, B.blow === "giam" ? 0.32 : -0.55], [0, 1.1], [140, 1.18]);
      s.pin = -on; s.pitch += p; s.curl += track(h, [T1, 0], [T1 + 80, 0.2], [-130, -0.16], [0, 0.22], [360, 0.04]); s.head += track(h, [T1, 0], [-160, -0.26], [0, B.blow === "giam" ? 0.04 : 0.26], [380, 0]); s.sink += track(h, [T1 - 40, 0], [T1 + 90, 0.14], [-140, 0.02], [20, 0.13], [170, 0.1], [480, 0.03]); s.up *= 1 - on;
      const reach = track(h, [T1, 0.9], [-150, B.blow === "giam" ? 0.74 : 0.86], [0, 1.04]), wrist = track(h, [-170, 1.15], [-50, 0.6]); s.free = [{ w: lift, th: arm, r: reach, tilt: wrist, fold: 0 }, { w: lift, th: late, r: reach * 0.97, tilt: wrist + 0.1, fold: 0 }, null, null]; return s; }
    case "dap": { // chồm lên, hai vó thay nhau đạp rồi đáp xuống
      const T1 = -TIME.blow + 20; walk(...pace(T1, -0.4), [-220, -0.12], [0, 0.02], [260, 0.16]); gallop(T1 - 50, 170); const on = soft((h - T1 + 60) / 130) * (1 - soft((h - 230) / 160)), kick = (w: number) => hump(h - w, -115, 105), a = kick(-125), b = kick(0), lift = soft((h - T1 - 40) / 110) * (1 - soft((h - 170) / 100));
      s.pin = -on; s.pitch += track(h, [T1 - 60, 0], [T1 + 60, 0.08], [-210, -0.8], [40, -0.78], [240, 0.06], [420, 0]); s.curl += track(h, [T1, 0], [T1 + 80, 0.12], [-190, -0.08], [230, 0.1], [420, 0]); s.head += track(h, [T1, 0], [-200, 0.3], [60, 0.26], [250, -0.05], [420, 0]); s.sink += track(h, [T1 - 40, 0], [T1 + 80, 0.12], [-190, 0.02], [60, 0.03], [250, 0.12], [460, 0.02]); s.up *= 1 - on;
      const paw = (z: number): Free => ({ w: lift, th: mix(0.75, 0.12, z), r: mix(0.6, 1, z), tilt: mix(0.9, 0.1, z), fold: mix(1.5, 0.1, z) }); s.free = [paw(b), paw(a), null, null]; return s; }
    case "huc": { // chạy hết tốc lực, cúi đầu, chạm thì hất ngược lên; đà còn đẩy thêm một đoạn
      walk(...pace(-60, -0.24), [0, 0.02], [110, 0.24], [330, 0.42], [560, 0.46]); gallop(40, 330); s.head += track(h, [-330, 0], [-110, 0.42], [-25, 0.46], [105, -0.5], [220, -0.42], [460, 0]); s.pitch += track(h, [-330, 0], [-90, 0.09], [0, 0.1], [110, -0.13], [330, 0]); s.curl += track(h, [-300, 0], [-80, 0.12], [90, -0.08], [360, 0]); s.sink += track(h, [-300, 0], [-60, 0.07], [90, -0.02], [300, 0.05], [560, 0.01]); s.pin = track(h, [-200, 0], [0, -0.6], [300, -0.3]); return s; }
    case "can": { // thu mình bật nhảy từ xa, vươn vuốt bổ tới cắn, rơi qua bên kia rồi chạy thêm vài bước
      const T1 = -340, leap = min(1.35, L * 0.6), z = clamp((h - T1) / (180 - T1)), air = z > 0 && z < 1, w = soft((h - T1 + 40) / 110) * (1 - soft((h - 120) / 80)), wh = soft((h - T1 + 10) / 90) * (1 - soft((h - 150) / 110));
      walk(...pace(T1, -leap), [0, 0.04], [180, 0.62], [420, 1.05], [640, 1.2]); gallop(260, 330); const land = soft((h - 170) / 80), keep = air ? 1 - soft(z * 6) * (1 - soft((z - 0.86) / 0.14)) : 1; s.go *= mix(0.15, 1, max(keep, land)); s.curl *= keep; s.pitch *= keep; s.head *= keep; s.up *= keep; s.up += air ? 4 * z * (1 - z) * 0.92 : 0;
      s.sink += track(h, [T1 - 130, 0], [T1 - 40, 0.13], [T1 + 50, 0], [170, 0], [240, 0.12], [420, 0.02]); s.pitch += track(h, [T1 - 110, 0], [T1 - 20, -0.12], [T1 + 90, -0.3], [-40, 0], [150, 0.3], [280, 0.08], [460, 0]); s.curl += track(h, [T1 - 110, 0], [T1 - 40, 0.2], [T1 + 120, -0.24], [-20, -0.1], [130, 0.18], [240, 0.26], [430, 0]); s.head += track(h, [T1, 0], [-120, -0.26], [-20, 0.3], [90, 0.12], [300, 0]);
      const fore = (d: number): Free => ({ w, th: track(h - d, [T1, 0.9], [-150, 0.1], [-60, 0.18], [30, 0.82], [160, 1.3]), r: track(h - d, [T1, 0.8], [-130, 1], [170, 0.94]), tilt: track(h - d, [T1, 0.8], [-140, -0.35], [0, 0.25], [150, 0]), fold: track(h - d, [T1, 0.8], [-150, 0], [160, 0]) }), back = (d: number): Free => ({ w: wh, th: track(h - d, [T1, 1.95], [T1 + 80, 2.35], [-90, 2.5], [60, 2], [240, 1.35]), r: track(h - d, [T1, 0.95], [T1 + 80, 1], [-60, 0.86], [80, 0.62], [240, 0.8]), tilt: track(h - d, [T1, 0.7], [-80, 1.5], [90, 1], [240, 0]), fold: track(h - d, [T1, 0], [-60, 0.4], [90, 0.7], [240, 0]) }); s.free = [fore(0), fore(28), back(0), back(24)]; return s; }
    case "quan": { // trườn sát đất, phóng tới ngoạm rồi lộn hai vòng
      const T1 = -190; walk(...pace(T1, -0.42), [0, 0.04], [160, 0.12]); gallop(-20, 160); s.head += track(h, [-260, 0], [-120, -0.34], [0, 0.16], [120, 0.05]); s.pitch += track(h, [-260, 0], [-110, -0.1], [0, 0.03]); s.pin = -0.6; const spin = track(h, [40, 0], [560, 2]); s.roll = h > 40 && h < 560 ? cos(spin * TAU) : 1; s.up += 0.12 * hump(h, 40, 560); s.a = 1 - soft((h - TIME.after * 0.75) / (TIME.after * 0.25)); return s; }
    default: { // khuỵu xuống, bật vọt lên cao rồi rơi xuống đè
      const fly = clamp((h + E - 230) / (E - 230)), air = fly > 0 && fly < 1, m = soft(fly) * 0.35 + fly * 0.65, squat = track(h, [-E, CROUCH.sink], [-E + 170, 0.24], [-E + 250, 0], [-60, 0]), sq = track(h, [0, 0], [45, 1], [190, -0.18], [330, 0]), high = 3.3 * U / max(1, r.tall); s.x = mix(r.home.x, q.to.x, m); s.y = mix(r.home.y, q.to.y + 3, m); s.side = wait; s.up = air ? (1 - (2 * fly - 1) ** 2) * high : 0;
      s.sink = h > 0 ? 0.2 * (1 - soft((h - 200) / 240)) : squat; s.fat = 1 - 0.2 * sq * (h > 0 ? 1 : 0) + 0.1 * track(h, [-E + 200, 0], [-E + 300, 1], [-E + 520, 0], [-150, 0], [-20, 1], [0, 0]); s.pitch = air ? track(fly, [0, -0.1], [0.12, -0.34], [0.5, -0.05], [0.88, 0.22], [1, 0.03]) : 0; s.head = track(h, [-E, CROUCH.head], [-E + 200, 0.12], [-E + 300, -0.2], [-60, 0.12], [40, 0.2], [300, 0]) * 0.6; s.curl = i.curl; s.tail = 0;
      const w = air ? soft(fly * 14) * (1 - soft((fly - 0.93) / 0.07)) : 0, fore = (d: number): Free => ({ w, th: track(fly - d, [0, 1.6], [0.12, 1.9], [0.5, 0.9], [0.85, 0.85], [1, 1.2]), r: track(fly, [0, 1], [0.2, 0.8], [0.6, 0.72], [1, 0.95]), tilt: 0.7 * (1 - fly), fold: 0.2 }), back = (d: number): Free => ({ w, th: track(fly - d, [0, 1.75], [0.14, 2.25], [0.5, 2], [0.88, 1.5], [1, 1.3]), r: track(fly, [0, 1.1], [0.14, 1.15], [0.5, 0.75], [1, 0.95]), tilt: 1.1 * (1 - fly), fold: 0.2 }); s.free = [fore(0), fore(0.03), back(0), back(0.03)]; return s; }
  }
}
const n4 = (q: MotifCast) => herdOf(q.form).length > 3;

const lookOf = (q: MotifCast): Look => { const v = (q.form?.v ?? "").split(" "), soul = v.includes("hon"); return { c: q.color, how: soul ? "hon" : v.includes("sat") ? "doi" : "bong", horn: (v.includes("no") && soul) || v.includes("sung") }; };
/** Trăn đen trong Bát Thú Ảnh mượn bộ xương rắn */
const python = (q: MotifCast): MotifCast | null => ([q.form?.beast ?? []].flat().includes("ran") ? { ...q, m: "ran", big: false, color: "#2b2a33", rgb: "120, 116, 140", form: { f: "rong", c: "#2b2a33", c2: "#9a98a8", s: 0.34 } } : null);
/** Bóng dưới chân. high: đang cách đất bao nhiêu điểm ảnh */
function shade(g: CanvasRenderingContext2D, s: Pose, w: number, squash: number, high: number) { const a = (0.28 * s.a) / (1 + max(0, high) / 60); if (a < 0.02) return; g.save(); g.translate(s.x, s.y + 1); g.scale(1, squash * 0.36); const r = w * 0.44, d = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r); d.addColorStop(0, `rgba(26, 20, 14, ${a})`); d.addColorStop(0.62, `rgba(26, 20, 14, ${a * 0.7})`); d.addColorStop(1, "rgba(26, 20, 14, 0)"); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
let held: { stop: boolean } | null = null;

/** Lúc tụ lực: bóng thú trồi lên quanh người, gầm, khom mình */
export function gatherBeast(q: MotifCast, S: MotifStage, ms: number) {
  if (held) held.stop = true; const me = (held = { stop: false }), all = plan(q), look = lookOf(q), hold = 260, life = ms + hold, snake = python(q); if (snake) gatherSerpent(snake, S, ms);
  for (const r of all) S.add(0, life, (g, k) => {
    if (me.stop) return; const t = k * life - ms, s = pose(r, q, min(-1, t), ms), w = r.long; s.a *= clamp((hold - max(0, t)) / 90); shade(g, s, w, q.squash, 0); S.glow(g, s.x, s.y - w * 0.3, w * 0.62, q.rgb, 0.3 * s.a); drawBeast(g, r.B, s, look);
    if (!q.lite && Math.random() < 0.3 / all.length + 0.1) S.bit({ x: s.x + (Math.random() - 0.5) * w * 0.8, y: s.y - Math.random() * w * 0.4, vx: (Math.random() - 0.5) * 20, vy: -34, life: 0.7, r: 3, rgb: q.rgb, shape: "dom" });
  }, r.home.y + (r.home.y > q.from.y ? 1 : -1));
}
/** Bao lâu cho từng đoạn, như serpentTime. Chưa biết đích cách bao xa nên lấy chừng ba ô */
export const beastTime = (q: Pick<MotifCast, "form">) => { const n = herdOf(q.form).length, run = (TIME.run + TIME.far * 3) * (n > 3 ? 0.9 : 1), land = run + TIME.blow, last = land + (n - 1) * (n > 3 ? TIME.pack : TIME.gap); return { gather: TIME.gather, land, hold: last + TIME.after * 0.9 }; };

/** Đòn đẩy địch văng lùi mấy điểm ảnh */
const PUSH: Partial<Record<Blow, number>> = { huc: 30, dap: 24, vo: 18, dam: 22, can: 14, quan: 8 };
/** Đòn này nện xuống đất: rung sân, bụi toé vòng quanh */
const HEAVY: Partial<Record<Blow, number>> = { vo: 1.5, dam: 1.9, giam: 2.4, de: 2.4 };
export function castBeast(q: MotifCast, S: MotifStage) {
  const cold = !held; if (held) held.stop = true; held = null;
  const all = plan(q), look = lookOf(q), v = (q.form?.v ?? "").split(" "), burst = v.includes("no"), fire = v.includes("lua"), body = { x: q.to.x, y: q.to.y - 24 }, end = max(...all.map((r) => r.hit)) + TIME.after, spray = sprayer(q, S);
  const snake = python(q); if (snake) castSerpent(snake, S);
  if (q.big) S.dusk(0.42, end);
  all.forEach((r, i) => {
    const w = r.long, life = r.hit + TIME.after, last = i === all.length - 1, low = 0.4 + 0.6 * min(1, w / 150), trod = [-1, -1, -1, -1];
    const dust = (p: P, much: number, way: number) => { for (let j = 0; j < much; j++) S.bit({ x: p.x + (Math.random() - 0.5) * 8, y: p.y - 1, vx: way * (18 + Math.random() * 46), vy: -14 - Math.random() * 26, g: 46, life: 0.42 + Math.random() * 0.28, r: (5 + Math.random() * 6) * low, rgb: "198, 182, 150", shape: "khoi" }); };
    S.add(0, life, (g, k) => {
      const t = k * life, s = pose(r, q, t, 0); if (cold) s.a *= clamp(t / 240); if (burst && t > r.hit) return; const high = s.up * r.tall;
      shade(g, s, w, q.squash, high); if (!q.lite) S.glow(g, s.x, s.y - high - w * 0.3, w * 0.55, q.rgb, 0.2 * s.a);
      if (!q.lite && look.how === "hon" && s.go > 0.5) { const o = pose(r, q, t - 60, 0); o.a = s.a * 0.2; drawBeast(g, r.B, o, look); } // hồn thú kéo theo một bóng mờ
      const d = drawBeast(g, r.B, s, look); if (!d || s.a < 0.3) return;
      if (t > r.t0 && s.go > 0.35 && !fire) (r.B.walk ? FALL.walk : FALL.run).forEach((f, j) => { const n = floor(s.ph - f); if (trod[j] >= 0 && n > trod[j] && high < 6 && !(q.lite && j % 2)) dust(d.feet[j], q.lite ? 1 : 2, -s.side); trod[j] = n; }); // chân nào vừa chạm đất thì chỗ đó bốc bụi
      if (fire && Math.random() < 0.8) S.bit({ x: s.x + (Math.random() - 0.5) * w * 0.7, y: s.y - high - Math.random() * w * 0.6, vx: 0, vy: -46, g: -120, life: 0.5, r: 9, rgb: Math.random() < 0.5 ? "255, 128, 34" : "255, 206, 96", shape: "khoi" });
      if (t > r.hit + 120 && Math.random() < 0.6) S.bit({ x: s.x + (Math.random() - 0.5) * w * 0.8, y: s.y - Math.random() * w * 0.5, vx: (Math.random() - 0.5) * 30, vy: -50, life: 0.7, r: 3, rgb: q.rgb, shape: "dom" }); // tan thành đốm sáng
    }, r.behind ? q.to.y - 1 : max(q.from.y, q.to.y) + 2);
    S.hit(body, r.hit, last || all.length < 3); spray(body, r.hit, last ? 14 : 6, { rgb: q.rgb, shape: "tia", life: 0.34, r: 3 }, 420, 0.2);
    const push = PUSH[r.B.blow]; if (push) S.shove(q.to, r.side > 0 ? 0.05 : PI - 0.05, all.length > 3 ? push * 0.4 : push, r.hit, last ? 60 : 20);
    const heavy = HEAVY[r.B.blow]; if (heavy) S.at(r.hit, () => { for (const way of [-1, 1]) dust({ x: q.to.x + way * w * 0.1, y: q.to.y + 2 }, q.lite ? 3 : 6, way * 1.8); });
    if (r.B.blow === "vo" || r.B.blow === "can") claw(q, S, r.hit, r.side, w); if (heavy || last) S.quake(q.to, r.hit, q.unit * (heavy ?? 1.3));
    if (burst) { S.hit(body, r.hit, last); spray(body, r.hit, 16, { rgb: i % 2 ? "255, 200, 240" : "160, 240, 255", shape: "tia", life: 0.5, r: 4 }, 520, 0.15); ring(q, S, r.hit, i); }
    if (fire) S.more("bienlua", r.hit, last ? 1 : 0.6);
  });
}
/** Bốn vệt cào chéo ở chỗ trúng */
function claw(q: MotifCast, S: MotifStage, wait: number, side: 1 | -1, w: number) {
  S.add(wait - 40, 360, (g, k) => {
    const len = w * 0.42, on = soft(k * 4), off = 1 - soft((k - 0.45) / 0.55); g.save(); g.translate(q.to.x, q.to.y - 26); g.scale(side, 1); g.rotate(0.75); g.lineCap = "round";
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.075, a = len * (0.75 + 0.25 * sin((i + 0.6) * 0.8)), z = mix(-a, a, on), fat = 5.5 * (1 - 0.35 * abs(i - 1.5)); for (const [c, m] of [["rgba(40, 14, 8, .75)", 1.7], [`rgba(${q.rgb}, .9)`, 1.1], ["rgba(255, 250, 236, .95)", 0.5]] as const) { g.globalAlpha = off; g.fillStyle = c; g.beginPath(); g.moveTo(x, -a); g.quadraticCurveTo(x + 9 + fat * m, (z - a) / 2, x, z); g.quadraticCurveTo(x + 9 - fat * m, (z - a) / 2, x, -a); g.fill(); } }
    g.restore();
  });
}
/** Hồn thú tự nổ: vòng sáng sắc cầu vồng loang ra */
function ring(q: MotifCast, S: MotifStage, wait: number, i: number) {
  S.add(wait, 620, (g, k) => { const u = 1 - (1 - k) ** 3, r = q.unit * (0.4 + 1.9 * u); g.save(); g.translate(q.to.x, q.to.y - 22); g.globalCompositeOperation = "lighter"; for (let j = 0; j < 3; j++) { g.strokeStyle = `hsla(${(i * 70 + j * 60 + 180) % 360}, 90%, 74%, ${0.75 * (1 - k)})`; g.lineWidth = (9 - j * 2.5) * (1 - k) + 1; g.beginPath(); g.ellipse(0, 0, r * (1 - j * 0.13), r * (1 - j * 0.13) * 0.8, 0, 0, TAU); g.stroke(); } g.restore(); S.glow(g, q.to.x, q.to.y - 22, r * 0.9, q.rgb, 0.6 * (1 - k)); });
}
/** Bóng thú lớn sau lưng ngửa đầu gầm (chiêu âm thanh): lúc tụ lực `ms` thì hiện dần, lúc ra đòn thì giữ `roar` mili giây */
export function roarBeast(q: MotifCast, S: MotifStage, ms: number, stop: () => boolean, roar = 0) {
  const b = herdOf(q.form)[0], B = b && BUILD[b]; if (!B) return; const side: 1 | -1 = q.to.x < q.from.x - 6 ? -1 : 1, life = roar || ms + 260, k0 = (q.unit * 3.1) / measure(`${B.id}-than` as PieceId).w, look: Look = { c: q.color, how: "bong", horn: false };
  S.add(0, life, (g, k) => {
    if (stop()) return; const t = k * life, u = roar ? 1 : soft((t / ms) * 1.6), c = roar ? 1 - soft(t / 130) : soft((t / ms - 0.6) / 0.4), out = roar ? soft(t / 150) : 0, a = 0.86 * u * (roar ? 1 - soft((k - 0.72) / 0.28) : clamp((life - t) / 90)); // c: đang khom lấy hơi · out: đang ngửa cổ gầm
    const s: Pose = { ...REST, x: q.from.x - side * q.unit * 0.75 + out * sin(t / 17) * 1.3, y: q.from.y - 4, side, k: k0 * (0.8 + 0.2 * u), pin: -0.7, pitch: 0.08 * c - 0.15 * out, curl: 0.1 * c - 0.1 * out, head: 0.16 * c + out * (-0.34 + 0.05 * sin(t / 30)), sink: 0.08 * c, tail: -0.1, wag: t / 170, a }; S.glow(g, s.x, s.y - q.unit, q.unit * 1.7, q.rgb, 0.4 * a); drawBeast(g, B, s, look);
  }, q.from.y - 1);
}
/** Một con đang chạy để làm ảnh nhỏ. false: tranh chưa tải xong */
export function stillBeast(g: CanvasRenderingContext2D, form: SkillForm, x: number, y: number, size: number): boolean {
  const b = herdOf(form)[0], B = b && BUILD[b]; if (!B) return false; const v = (form.v ?? "").split(" "), soul = v.includes("hon");
  return !!drawBeast(g, B, { ...REST, x, y, side: 1, k: size / measure(`${B.id}-than` as PieceId).w, ph: 0.45, go: B.low ? 0 : 0.9, pitch: -0.05, head: -0.1, tail: -0.12 }, { c: form.c, how: soul ? "hon" : "bong", horn: soul || v.includes("sung") });
}
