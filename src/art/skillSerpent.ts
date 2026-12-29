/**
 * Rồng, rắn, rết của chiêu thức: thân dài uốn theo đúng đường cái đầu đã bay qua, lưng luôn quay lên trên; rồng có bốn chân co duỗi so le, râu phất; hàm há rồi đớp.
 * Theo truyện: Hỏa Long, Hỏa Xà cuốn quanh người rồi mới lao (ch. 185); Song Xà Kích một con chặn trước mặt, một con vòng ra sau lưng (ch. 313); Hỏa Hải Song Long Sát hai rồng cuốn quanh địch rồi chui xuống biển lửa (ch. 314, 320).
 * Cỡ, số vòng, nhịp là TỰ CHẾ. Hình rời ở rigSheet.ts.
 */
import { boltPath } from "./inkVfx";
import { Pen, part, type PartId } from "./rigSheet";
import type { MotifCast, MotifStage } from "./skillMotif";

type Kind = "rong" | "ran" | "ret";
interface P { x: number; y: number }
/** z âm: khuất sau lưng người (w 1) hoặc sau đích (w 2) */
export interface Dot extends P { z: number; w: 0 | 1 | 2 }
const { sin, cos, PI, min, max, atan2, hypot, abs, floor, ceil } = Math, TAU = PI * 2;
const clamp = (v: number) => min(1, max(0, v)), soft = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (n: number) => { const v = sin(n * 91.7 + 3.1) * 43758.5453; return v - floor(v); };

// ── Con số TỰ ĐẶT ──
/** half: nửa bề dày thân trong tranh · tight: ép thân ngắn lại · wave: biên độ lượn (ô) · beat: nhịp lượn, nhịp chân (rad/giây) · jaw: hàm khép lại bao nhiêu (rad) · snout: đầu dài bao nhiêu trong tranh */
const BODY: Record<Kind, { half: number; tight: number; wave: number; beat: number; jaw: number; snout: number }> = {
  rong: { half: 38, tight: 0.74, wave: 0.13, beat: 5.5, jaw: 0.27, snout: 200 }, ran: { half: 41, tight: 0.8, wave: 0.05, beat: 7, jaw: 0.5, snout: 120 }, ret: { half: 32, tight: 0.72, wave: 0.04, beat: 11, jaw: 0.4, snout: 70 },
};
const THICK = { base: 0.14, per: 0.45, big: 1.12, slim: 0.82 }; // nửa bề dày thân tính bằng ô: base + per × s, sát chiêu dày hơn, rắn thon hơn rồng
const RING = { rong: 3.1, ran: 2.5, ret: 2.6 };                                          // vòng cuốn rộng ít nhất gấp mấy lần nửa bề dày thân, hẹp hơn thì thân gãy khúc
const LEGS = { front: 0.15, back: 0.55, size: 3.4, swing: 0.44 }; // chân trước, chân sau cách cổ mấy phần thân; dài gấp mấy lần nửa bề dày; biên độ bơi (rad)
const TIME = { gather: 1000, rong: { bite: 800, after: 1600 }, doi: { bite: 1500, after: 950 }, ran: { bite: 900, after: 850 }, stop: 120, burn: 700 }; // mili giây (người chơi chê bản đầu nhanh quá, 2026-12-29): cuốn quanh người, tới lúc đớp, đi nốt đường còn lại, khựng khi trúng, tan
const STEP = 6; // chia đường bay từng đoạn chừng này

export interface Track { len: number; mark: number[]; at: (s: number) => { x: number; y: number; z: number; w: number; roll: number } }
/** Đường bay mượt qua các mốc (Catmull-Rom hướng tâm), chia đều để tra theo quãng đường. `mark`: quãng đường tới từng mốc. `roll`: 0 lưng về bên trái hướng bay, 1 lưng về bên phải, chọn sao cho lưng luôn ở trên. `stiff`: nửa bề dày thân, để biết ngoặt được gắt tới đâu */
export function track(keys: Dot[], stiff: number): Track {
  const n = keys.length, past = (a: Dot, b: Dot): Dot => ({ ...a, x: 2 * a.x - b.x, y: 2 * a.y - b.y }), K = [past(keys[0], keys[1]), ...keys, past(keys[n - 1], keys[n - 2])];
  const knot = (a: P, b: P) => max(0.1, Math.sqrt(hypot(a.x - b.x, a.y - b.y))), raw: Dot[] = [keys[0]], run = [0], mark = [0]; let L = 0;
  for (let i = 1; i < n; i++) {
    const [a, b, c, d] = K.slice(i - 1, i + 3), t1 = knot(a, b), t2 = t1 + knot(b, c), t3 = t2 + knot(c, d), m = max(2, ceil(hypot(c.x - b.x, c.y - b.y) / 4));
    for (let j = 1; j <= m; j++) {
      const t = t1 + ((t2 - t1) * j) / m, blend = (f: (p: Dot) => number) => { const p = (u: number, v: number, x: number, y: number) => (u * (y - t) + v * (t - x)) / (y - x), A = p(f(a), f(b), 0, t1), B = p(f(b), f(c), t1, t2), C = p(f(c), f(d), t2, t3); return p(p(A, B, 0, t2), p(B, C, t1, t3), t1, t2); };
      const q: Dot = { x: blend((p) => p.x), y: blend((p) => p.y), z: mix(b.z, c.z, j / m), w: j * 2 < m ? b.w : c.w }, o = raw[raw.length - 1]; L += hypot(q.x - o.x, q.y - o.y); raw.push(q); run.push(L);
    }
    mark.push(L);
  }
  // bám đường: đầu luôn hướng về một điểm chạy trước nó `ahead` trên đường vừa vẽ, mỗi bước chỉ ngoảnh được `most`, nên không bao giờ ngoặt gắt hơn bề dày thân
  const guide: (Dot & { s: number })[] = []; for (let i = 0, j = 0, N = max(2, ceil(L / STEP)); i <= N; i++) { const s = (i * L) / N; while (j < run.length - 2 && run[j + 1] < s) j++; const u = clamp((s - run[j]) / max(1e-6, run[j + 1] - run[j])), a = raw[j], b = raw[j + 1]; guide.push({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), z: mix(a.z, b.z, u), w: u < 0.5 ? a.w : b.w, s }); }
  const last = guide.length - 1, ahead = max(14, stiff * 1.15), most = STEP / (stiff * 0.9), line = [guide[0]]; let { x, y } = guide[0], head = atan2(guide[2].y - y, guide[2].x - x), c = 0;
  for (let i = 0; i < 1200; i++) {
    while (c < last && hypot(guide[c].x - x, guide[c].y - y) < ahead) c++;
    const g = guide[c], d = hypot(g.x - x, g.y - y), turn = ((((atan2(g.y - y, g.x - x) - head) % TAU) + PI * 3) % TAU) - PI; if (c === last && (d < STEP * 1.2 || (d < ahead && abs(turn) > PI / 2))) break;
    head += max(-most, min(most, turn)); x += cos(head) * STEP; y += sin(head) * STEP; const near = guide[max(0, c - floor(ahead / STEP))]; line.push({ ...near, x, y });
  }
  const N = line.length - 1, gap = STEP, X = line.map((d) => d.x), Y = line.map((d) => d.y), Z = line.map((d) => d.z), W = line.map((d) => d.w), R: number[] = []; L = N * gap;
  for (let k = 0, i = 0; k < mark.length; k++) { while (i < N && line[i].s < mark[k]) i++; mark[k] = k === mark.length - 1 ? L : i * gap; }
  // lật lưng: chỉ đổi khi đã quay hẳn sang chiều kia, chỗ đổi đặt ở quãng thân dựng đứng
  let side = 0, turn = 0; const flips: number[] = [], dirX = (i: number) => { const a = max(0, i - 2), b = min(N, i + 2); return (X[b] - X[a]) / max(1e-6, hypot(X[b] - X[a], Y[b] - Y[a])); };
  for (let i = 0; i <= N; i++) { const c = dirX(i) * (side ? -1 : 1); if (c > 0.05) turn = i; if (c < -0.3) { if (i < 6 && !flips.length) flips.push(-99); else flips.push((turn + i) / 2); side = 1 - side; turn = i; } }
  for (let i = 0, on = 0, f = 0; i <= N; i++) { while (f < flips.length && flips[f] <= i) { on = 1 - on; f++; } const near = flips.reduce((b, q) => (abs(q - i) < abs(b - i) ? q : b), -999), k = 0.5 + 0.5 * soft(abs(i - near) / 4); R[i] = on ? k : 1 - k; }
  const at = (s: number) => {
    const f = s / gap, i = max(0, min(N - 1, floor(f))), u = f - i, k = clamp(u); // ngoài hai đầu thì đi thẳng tiếp
    return { x: X[i] + (X[i + 1] - X[i]) * u, y: Y[i] + (Y[i + 1] - Y[i]) * u, z: mix(Z[i], Z[i + 1], k), w: Z[i] < 0 || Z[i + 1] < 0 ? W[i] || W[i + 1] : 0, roll: mix(R[i], R[i + 1], k) };
  };
  return { len: L, mark, at };
}

/** Một con đang diễn */
interface Beast { id: Kind; way: Track; start: number; bite: number; end: number; long: number; k: number; half: number; c: string; c2: string; seed: number; coil: P | null; swallow: boolean }

/** Đường bay của con thứ `i` trong `n` con. Mốc tính theo ô: `a` dọc hướng đánh, `b` ngang (dương: phía người xem), `h` độ cao */
export function plan(q: MotifCast, id: Kind, i: number, n: number): Beast {
  const U = q.unit, SQ = q.squash, F = q.form, s = F?.s ?? 0.4, dx = q.to.x - q.from.x, dy = (q.to.y - q.from.y) / SQ, far = hypot(dx, dy), ux = far < 1 ? 1 : dx / far, uy = far < 1 ? 0 : dy / far, D = max(0.9, far / U), sd = ux < -0.15 ? -1 : 1, way = -sd; // way: chiều cuốn, sao cho nửa vòng trước mặt đi cùng hướng đánh
  const dot = (a: number, b: number, h: number): Dot => ({ x: q.from.x + (ux * a - uy * b * sd) * U, y: q.from.y + (uy * a + ux * b * sd) * U * SQ - h * U, z: 1, w: 0 });
  // ba trường hợp dễ quặt gãy thân: đánh về phía người xem thì bay là là; đánh lên phía trên màn hình thì lượn rộng sang bên; đứng sát thì lùi ra lấy đà
  const down = max(0, uy), rise = max(0, -uy), close = clamp(2 - D), fall = (h: number, k: number) => h * (1 - k * down);
  const out = way < 0 ? atan2(ux, -uy) : atan2(-ux, uy); // góc trên vòng mà hướng đi trùng hướng đánh
  /** Vòng cuốn quanh `c`, vào ở góc `enter`, đi `turns` vòng, bán kính và độ cao đổi dần */
  const ring = (c: P, w: 1 | 2, enter: number, turns: number, r: [number, number], h: [number, number]): Dot[] => { const m = ceil(turns * 8), wide = (RING[id] * half) / U; return Array.from({ length: m + 1 }, (_, j) => { const u = j / m, f = enter + way * TAU * turns * u, rr = max(wide, mix(r[0], r[1], u)) * U; return { x: c.x + cos(f) * rr, y: c.y + sin(f) * rr * SQ - mix(h[0], h[1], u) * U, z: sin(f) + 0.12, w }; }); };
  const big = q.big ? THICK.big : 1, half = U * (THICK.base + THICK.per * s) * big * (id === "ran" ? THICK.slim : 1), k = half / BODY[id].half, twin = n > 1 && i % 2 === 1, home = (turns: number, r: number, h: [number, number]) => ring(q.from, 1, out - way * TAU * (turns + (twin ? 0.5 : 0)), turns + (twin ? 0.5 : 0), [r, r], twin ? [h[0], h[1] + 0.35] : h), quarter = way * PI * 0.5;
  let keys: Dot[], bite: number, swallow = false, coil: P | null = null;
  if (id === "rong" && n > 1) { // hai rồng cuốn quanh địch thành hai dải xoắn, lên tới đỉnh thì cùng cắm xuống
    const a = home(1.1, 0.95, [-0.1, 1.5]), enter = twin ? out + quarter : out, o = ring(q.to, 2, enter, 1.15, [1.25, 0.8], twin ? [1.2, 2.9] : [0.45, 2.5]), off = (cos(enter + way * TAU * 1.15) < 0 ? 1 : -1) * U; // vọt lên ở phía bên kia rồi mới cắm xuống, cho vòng lượn đủ rộng
    const over = (x: number, h: number): Dot => ({ x: q.to.x + off * x, y: q.to.y - h * U, z: 1, w: 0 });
    keys = [...a, ...(twin ? (abs(uy) > 0.5 ? [dot(0.5 * D, 0.85, fall(2.2, 0.3)), dot(D + 0.25, 1.1, 1.6)] : [dot(0.5 * D, 0.1, 2.8), dot(D + 0.75, 0.4, 2.1)]) : [dot(0.45 * D, 0.95, 1.3)]), ...o, over(twin ? 0.6 : 0.95, 3.7), over(twin ? 1 : 1.15, 2.6), over(0, 0.3)]; bite = keys.length - 1; swallow = true;
  } else if (id === "rong") { // một rồng: vượt qua đầu người, bổ xuống xuyên qua địch rồi uốn mình bay lên trời
    const a = home(1.1, 0.95, [-0.1, 1.7]); keys = [...a, dot(0.42 * D + 0.15 - 0.8 * close, mix(0.4, 0.95, rise), fall(2.35 + 0.25 * close, 0.25)), dot(0.78 * D - 0.2 * close, mix(-0.3, -0.95, rise), fall(1.95 + 0.25 * close, 0.35)), dot(D, 0, 0.5)]; bite = keys.length - 1;
    keys.push(dot(D + 1, 0.4, 0.4), dot(D + 1.8, -0.3, 1.3), dot(D + 1.2, -1, 2.7), dot(D - 0.1, -0.5, 3.9), dot(D - 0.3, 0.5, 5.1), dot(D + 0.7, 0.8, 6.6), dot(D + 1.3, 0, 8.4));
  } else { // rắn, rết: trườn chữ S trên đất, ngóc đầu, bập tới rồi quấn quanh địch
    const a = home(1.1, 0.8, [0, 0.7]), low = 0.1, up = fall(id === "ret" ? 0.8 : 1.2, 0.3), near = min(0.95, 0.65 * D), r: [number, number] = [0.75, 0.6];
    /** Trườn chữ S từ `x` tới `y`: mỗi khúc lượn chừng một ô, lệch hẳn về bên `b` nếu có */
    const weave = (x: number, y: number, b: number, wide: number) => { const m = y - x < 0.5 ? 0 : max(1, Math.round((y - x) / 0.95)); return Array.from({ length: m }, (_, j) => dot(mix(x, y, (j + 0.5) / m), b + (j % 2 ? -wide : wide), low)); };
    if (twin) keys = [...a, ...weave(0.35, D - 0.1, 1.05, 0.35), dot(D + 0.75, 0.85, low), dot(D + 1.2, 0.05, up * 0.6), dot(D + 0.75, -0.3, up), dot(D, 0, 0.75)]; else keys = [...a, ...weave(0.35, D - near - 0.1, 0.1, 0.85), dot(D - near, 0.3, low + 0.25), dot(D - near * 0.95, 0.12, up * 0.8), dot(D - near * 0.45, 0, up), dot(D, 0, 0.62)];
    bite = keys.length - 1; coil = { x: q.to.x, y: q.to.y - U * 0.4 }; const top = id === "ret" ? 0.8 : 1.25; // quấn từ dưới chân lên, cuối cùng ngóc đầu ngay trên lưng địch rồi cắn xuống lần nữa
    const e = twin ? 1 : -1; keys.push(...ring(q.to, 2, out + quarter * (twin ? 3 : 1), 1.5, r, twin ? [0.25, 0.95] : [0.12, 0.75]), dot(D + 0.75 * e, -0.3 * e, top + 0.1), dot(D + 0.35 * e, -0.1 * e, top + 0.5), dot(D, 0, 0.85));
  }
  const way0 = track(keys, half), first = keys.findIndex((d) => d.w !== 1); // hết vòng quanh người là lúc bắt đầu lao
  return { id, way: way0, start: way0.mark[first - 1], bite: way0.mark[bite], end: way0.len, long: (id === "ran" ? 1146 : id === "ret" ? 1115 : 1071) * k * BODY[id].tight, k, half, c: q.color, c2: F?.c2 ?? q.color, seed: i, coil, swallow };
}

/** Diễn một con: đầu đang ở quãng `p`, `t` là mili giây tính từ lúc lao đi (âm: còn đang cuốn quanh người). `pass`: 0 phần trước mặt, 1 phần khuất sau người, 2 phần khuất sau đích */
function draw(g: CanvasRenderingContext2D, S: MotifStage, b: Beast, p: number, t: number, pass: 0 | 1 | 2, o: { a: number; open: number; grab: number; squeeze: number; rgb: string; lite: boolean; U: number }) {
  const B = BODY[b.id], strip = part(`${b.id}-than` as PartId, b.c, b.c2), head = part(`${b.id}-dau` as PartId, b.c, b.c2); if (!strip || !head || o.a <= 0.01 || p <= 4) return;
  const tail = max(0, p - b.long), n = max(3, min(o.lite ? 46 : 92, ceil((p - tail) / (o.lite ? 10 : 5)))), X: number[] = [], Y: number[] = [], V: number[] = [], H: number[] = [], R: number[] = [], w = (t / 1000) * B.beat, amp = B.wave * o.U;
  const spot = (s: number) => {
    const d = b.way.at(s), back = clamp((p - s) / b.long), e = b.way.at(s + 3), f = b.way.at(s - 3), l = max(0.01, hypot(e.x - f.x, e.y - f.y)), off = amp * min(1, back * 5) * sin((back * b.long) / (o.U * 0.42) - w); let x = d.x - ((e.y - f.y) / l) * off, y = d.y + ((e.x - f.x) / l) * off;
    if (o.squeeze && b.coil && d.w === 2) { x = b.coil.x + (x - b.coil.x) * (1 - o.squeeze); y += (b.coil.y - y) * o.squeeze * 0.35; } // siết chặt vòng quấn
    return { x, y, hid: d.z < 0 ? d.w : 0, roll: d.roll };
  };
  for (let j = 0; j <= n; j++) { const s = tail + ((p - tail) * j) / n, d = spot(s); X.push(d.x); Y.push(d.y); V.push((s - (p - b.long)) / b.long); H.push(d.hid); R.push(d.roll); }
  const pen = new Pen(g), gone = b.swallow ? b.end : Infinity, seen = (j: number) => { const s = tail + ((p - tail) * j) / n; return min(clamp((gone - s) / 14), clamp((s + 2) / (b.half * 1.3))) * o.a; }; // ló dần ra ở chỗ xuất phát, chui vào lửa thì mất hẳn
  const legs = (away: boolean) => { // chân ở phía xa vẽ trước thân, chân gần vẽ sau
    for (const [up, low, at, base, phase] of [["truoc-tren", "truoc-duoi", LEGS.front, 0.3, 0], ["sau-tren", "sau-duoi", LEGS.back, 0.42, 1.7]] as const) {
      const s = p - at * b.long; if (s < b.half || s > gone) continue; const d = spot(s), e = spot(s + 4), A = part(up, b.c, b.c2, away), C = part(low, b.c, b.c2, away); if (d.hid !== pass || !A || !C) continue;
      const ang = atan2(e.y - d.y, e.x - d.x), side = 1 - 2 * d.roll, ph = w + phase + (away ? PI : 0), kl = (LEGS.size * b.half) / 185, reach = up === "truoc-tren" ? o.grab : o.grab * 0.4, sw = mix(base + LEGS.swing * sin(ph), -0.75, reach), bend = mix(-0.2 + 0.42 * sin(ph - 1.1), 0.25, reach), sy = kl * (abs(side) < 0.2 ? 0.2 * (side < 0 ? -1 : 1) : side), ox = away ? b.half * 0.5 : 0, oy = b.half * 0.28 * side;
      const L = pen.child(d.x + cos(ang) * ox - sin(ang) * oy, d.y + sin(ang) * ox + cos(ang) * oy, ang, kl, sy), c = cos(sw), z = sin(sw);
      pen.alpha(o.a * clamp((s - b.half) / b.half)); L.at(0, 0, sw, 1); L.put(A); L.at(C.dx * c - C.dy * z, C.dx * z + C.dy * c, sw + bend, 1); L.put(C);
    }
  };
  if (!o.lite || pass === 0) for (let j = floor(n / 14); j < n; j += max(1, floor(n / 7))) if (H[j] === pass) S.glow(g, X[j], Y[j], b.half * 2.3, o.rgb, 0.3 * seen(j));
  if (b.id === "rong") legs(true);
  // thân: khúc lưng quay sang phải và khúc đã lật vẽ chồng lên nhau, đậm nhạt dần ở chỗ lật
  const T = V.map((v) => v * strip.px), ribbon = (y0: number, h: number, slip?: (j: number) => number) => { pen.strip(strip, X, Y, T, b.k, b.half, (j) => (H[j] === pass && R[j] < 0.98 ? seen(j) : 0), y0, h, slip); pen.strip(strip, X, Y, T, -b.k, b.half, (j) => (H[j] === pass && R[j] > 0.02 ? seen(j) * R[j] : 0), y0, h, slip); };
  if (b.id === "ret") { const m = strip.py - 31, slip = (j: number) => 10 * sin(V[j] * 46 - w * 1.4) * b.k; ribbon(0, m, slip); ribbon(strip.py + 31, strip.h - strip.py - 31, slip); ribbon(m - 3, 68); } else ribbon(0, strip.h); // rết: hai hàng chân gợn sóng, mình đè lên trên
  if (b.id === "rong") legs(false);
  // đầu: một khối cứng, ngoảnh theo đoạn đường ngay trước mặt
  if (H[n] === pass && p < gone) {
    const q = spot(p), e = b.way.at(p + B.snout * b.k * 0.42), ang = atan2(e.y - q.y, e.x - q.x), r = R[n], side = (r < 0.5 ? 1 : -1) * (0.6 + 0.4 * abs(1 - 2 * r)), kx = b.k * 1.04, ky = kx * side, a = o.a * clamp((gone - p) / 20);
    /** Mảnh gắn vào đầu, quay thêm `rot` */
    const h0 = pen.child(q.x, q.y, ang, kx, ky), on = (id: PartId, rot: number, mirror = 1) => { const m = part(id, b.c, b.c2); if (m) { h0.at(m.dx, m.dy * mirror, rot * mirror, 1, mirror); h0.put(m); } };
    pen.alpha(a);
    if (b.id === "ret") for (const m of [1, -1]) { on("ret-rau", 0.12 * sin(w * 0.7 + m), m); on("ret-cang", -B.jaw * (o.open - 0.35), m); }
    else on(b.id === "rong" ? "rong-ham" : "ran-ham", -B.jaw * (1 - o.open));
    const whip = (far: boolean) => { // râu rồng, lưỡi rắn: một nét thuôn dần, phất theo gió
      const tongue = b.id === "ran", N = 12, L: [number, number][] = [], M: [number, number][] = []; h0.at(0, 0, 0, 1);
      for (let i = 0; i <= N; i++) { const u = i / N, x = tongue ? 70 + 74 * u * o.open : 196 + 30 * sin(PI * min(1, u * 2)) - (far ? 170 : 230) * u ** 1.3, y = tongue ? 16 + 10 * u + 7 * sin(u * 5 - w * 3) * u : (far ? 2 : 10) + 62 * sin(PI * u * 0.8) + 18 * sin(u * 6 - w * 1.5) * u, wide = (tongue ? 2.2 : 4.2) * (1 - u) + 0.8; L.push([x, y - wide]); M.unshift([x, y + wide]); }
      g.beginPath(); [...L, ...M].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = tongue ? "#8e1420" : b.c2; g.fill(); g.strokeStyle = "rgba(52, 20, 12, .8)"; g.lineWidth = 1.6; g.stroke();
      if (tongue) { const [x, y] = L[N]; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 13, y - 7); g.moveTo(x - 2, y + 1); g.lineTo(x + 13, y + 9); g.strokeStyle = "#8e1420"; g.lineWidth = 2; g.stroke(); }
    };
    if (b.id === "rong") whip(true); if (b.id === "ran" && o.open > 0.4) whip(false);
    h0.at(0, 0, 0, 1); h0.put(head); if (b.id === "rong") whip(false);
  }
  pen.done();
  return { x: X, y: Y, n };
}

/** Tàn lửa, giọt nước, tia sét, ánh vàng rơi ra dọc thân: gọi mỗi khung hình */
function shed(g: CanvasRenderingContext2D, S: MotifStage, b: Beast, d: { x: number[]; y: number[]; n: number }, t: number, v: string[], rgb: string, lite: boolean) {
  const pick = () => { const j = floor(Math.random() * d.n); return { x: d.x[j], y: d.y[j] }; };
  if (v.includes("set")) { // điện nhảy từ khúc này sang khúc kia
    g.save(); g.lineCap = g.lineJoin = "round"; const beat = floor(t / 55); for (let i = 0; i < (lite ? 2 : 4); i++) { const a = floor(rnd(beat * 3 + i) * d.n), z = min(d.n, a + 6 + floor(rnd(beat + i * 7) * 12)), x = d.x[a], y = d.y[a], L = hypot(d.x[z] - x, d.y[z] - y); if (L < 12) continue; const q = boltPath(L); g.save(); g.translate(x, y); g.rotate(atan2(d.y[z] - y, d.x[z] - x)); for (const [w, c] of [[4.5, `rgba(${rgb}, .4)`], [1.6, "rgba(255, 255, 255, .95)"]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let j = 0; j < q.length && q[j] <= L + 1; j += 2) g.lineTo(q[j], q[j + 1]); g.stroke(); } g.restore(); } g.restore();
  }
  if (Math.random() > (lite ? 0.35 : 0.8)) return; const p = pick(), j = () => (Math.random() - 0.5) * b.half;
  if (v.includes("lua")) { S.bit({ x: p.x + j(), y: p.y - b.half * 0.6, vx: j() * 2, vy: -40, g: -160, life: 0.45, r: b.half * 0.5, rgb: Math.random() < 0.5 ? "255, 128, 34" : "255, 206, 96", shape: "khoi" }); S.bit({ x: p.x + j(), y: p.y + j(), vx: j() * 5, vy: -60, g: -90, life: 0.6, r: 2.4, rgb: "255, 214, 120", shape: "dom" }); }
  else if (v.includes("nuoc")) S.bit({ x: p.x + j(), y: p.y + b.half * 0.6, vx: j() * 3, vy: 20, g: 620, life: 0.5, r: 3, rgb, shape: "dom" });
  else if (v.includes("dau")) S.bit({ x: p.x + j(), y: p.y + b.half * 0.5, vx: 0, vy: 30, g: 260, life: 0.6, r: b.half * 0.32, rgb: "34, 28, 40", shape: "khoi" });
  else S.bit({ x: p.x + j(), y: p.y + j(), vx: j() * 4, vy: j() * 4, life: 0.4, r: 2.2, rgb: v.includes("kim") ? "255, 236, 150" : rgb, shape: "dom" });
}

const kindOf = (q: MotifCast): Kind => (q.m === "rong" ? "rong" : (q.form?.v ?? "").includes("ret") ? "ret" : "ran");
const herd = (q: MotifCast) => { const n = max(1, min(2, q.form?.n ?? 1)); return Array.from({ length: n }, (_, i) => plan(q, kindOf(q), i, n)); };
let held: { stop: boolean } | null = null; // con vật đang cuốn quanh người, chờ lao đi

/** Lúc tụ lực: từ chân người trồi lên, cuốn quanh thân rồi ngóc đầu chờ. Giữ thêm một chút để nối liền vào lúc lao đi */
export function gatherSerpent(q: MotifCast, S: MotifStage, ms: number) {
  if (held) held.stop = true; const me = (held = { stop: false }), all = herd(q), v = (q.form?.v ?? "").split(" "), hold = 260, life = ms + hold;
  const show = (pass: 0 | 1) => (g: CanvasRenderingContext2D, k: number) => {
    if (me.stop) return; const t = k * life - ms, u = clamp(k * life / ms), a = clamp((hold - max(0, t)) / 90);
    for (const b of all) { const d = draw(g, S, b, b.start * (0.12 + 0.88 * (1 - (1 - u) ** 1.7)), t, pass, { a, open: 0.25 + 0.3 * sin(u * PI), grab: 0, squeeze: 0, rgb: q.rgb, lite: q.lite, U: q.unit }); if (d && !pass) shed(g, S, b, d, t, v, q.rgb, q.lite); }
  };
  S.add(0, life, show(1), q.from.y - 1); S.add(0, life, show(0));
  S.add(0, ms, (g, k) => { g.save(); g.translate(q.from.x, q.from.y); g.scale(1, q.squash); S.glow(g, 0, 0, q.unit * 1.5, q.rgb, 0.5 * min(1, k * 5, (1 - k) * 4)); g.restore(); }, q.from.y - 2); // vùng sáng dưới chân, chỗ nó trồi lên
}

/** Bao lâu cho từng đoạn, để trận đấu chờ diễn: gather cuốn quanh người, land tới lúc cắn trúng, hold tới lúc đã xem đủ */
export const serpentTime = (q: Pick<MotifCast, "m" | "form">) => { const twin = (q.form?.n ?? 1) > 1, T = q.m === "rong" ? (twin ? TIME.doi : TIME.rong) : TIME.ran; return { gather: TIME.gather, land: T.bite, hold: T.bite + TIME.stop + (q.m !== "rong" ? T.after + 350 : T.after * (twin ? 0.9 : 0.7)) }; };

/** Lao đi: đớp trúng ở TIME.bite, rồi rồng xuyên qua bay lên trời, rắn rết quấn siết, song long cắm xuống biển lửa */
export function castSerpent(q: MotifCast, S: MotifStage) {
  const cold = !held; if (held) held.stop = true; held = null; // cold: sát chiêu vận dở từ lượt trước, chưa kịp hiện hình thì trồi lên rồi lao đi luôn
  const id = kindOf(q), all = herd(q), v = (q.form?.v ?? "").split(" "), fire = v.includes("lua"), zap = v.includes("set") || q.form?.c === "#5a5a8c", twin = id === "rong" && all.length > 1, T = id === "rong" ? (twin ? TIME.doi : TIME.rong) : TIME.ran, body = { x: q.to.x, y: q.to.y - 24 }, U = q.unit;
  const life = T.bite + TIME.stop + T.after + (id === "rong" ? 0 : TIME.burn), size = U * (1.6 + (q.form?.s ?? 0.4) * 2.4);
  const where = (b: Beast, t: number) => { // đầu đã đi tới đâu
    if (t < T.bite) { const from = cold ? 0 : b.start; return from + (b.bite - from) * (t / T.bite) ** (cold ? 1 : twin ? 1.08 : 1.35); }
    const u = clamp((t - T.bite - TIME.stop) / T.after), rest = twin ? b.long : b.end - b.bite; return b.bite + min(6, (t - T.bite) / 10) + (rest - 6) * (1 - (1 - u) ** (twin ? 1.1 : 1.5));
  };
  const show = (pass: 0 | 1 | 2) => (g: CanvasRenderingContext2D, k: number) => {
    const t = k * life, tb = T.bite, open = t < tb - 60 ? 0.3 + 0.8 * soft((t - tb * 0.35) / (tb * 0.5)) : t < tb + 420 ? 1.1 - 1.1 * soft((t - tb + 60) / 100) : 0.45 * soft((t - tb - 420) / 350);
    const grab = soft((t - tb * 0.6) / (tb * 0.35)) * (1 - soft((t - tb - 200) / 450)), left = id === "rong" ? clamp((life - t) / (twin ? 60 : 420)) : clamp((life - t) / TIME.burn), hug = id === "rong" ? 0 : 0.2 * soft((t - tb - T.after * 0.8) / 200) * (0.75 + 0.25 * sin(t / 70));
    for (const b of all) { const d = draw(g, S, b, where(b, t), t, pass, { a: left, open, grab, squeeze: hug, rgb: q.rgb, lite: q.lite, U }); if (d && !pass && left > 0.3) shed(g, S, b, d, t, v, q.rgb, q.lite); }
  };
  if (q.big) S.dusk(0.5, life);
  S.add(0, T.bite * 2, (g, k) => show(1)(g, (k * T.bite * 2) / life), q.from.y - 1); S.add(0, life, show(2), q.to.y - 1); S.add(0, life, show(0));
  // trúng đòn
  const tb = T.bite, spray = (wait: number, many: number, o: Parameters<MotifStage["bit"]>[0] extends infer X ? Omit<X, "x" | "y"> : never, sp: number, up: number) => S.at(wait, () => { for (let i = 0; i < (q.lite ? many / 2 : many); i++) { const a = Math.random() * TAU, z = sp * (0.35 + Math.random() * 0.65); S.bit({ ...body, vx: cos(a) * z, vy: sin(a) * z * 0.7 - sp * up, ...o }); } });
  const burst = (wait: number) => { spray(wait, 14, { rgb: fire ? "255, 196, 90" : q.rgb, shape: "tia", life: 0.35, r: 3 }, 460, 0.2); spray(wait, 8, { rgb: fire ? "255, 120, 30" : "206, 190, 158", shape: "khoi", life: 0.6, r: 16 }, 170, 0.3); if (v.includes("nuoc")) spray(wait, 18, { rgb: q.rgb, shape: "dom", g: 700, life: 0.7, r: 5 }, 340, 0.9); };
  if (id === "rong") { S.hit(body, tb, true); S.quake(q.to, tb, size); burst(tb); if (twin) S.hit(body, tb * 0.55, false); }
  else { const grip = tb + T.after + 60; S.hit(body, tb, false); burst(tb); S.hit(body, grip, true); S.quake(q.to, grip, size * 0.7); burst(grip); }
  const at = id === "rong" ? tb : tb + T.after + 40, side = q.cells.slice(0, q.lite ? 2 : 3);
  if (twin && fire) S.more("bienlua", at - 480, 1); // lửa nhen trước, hai rồng chui vào giữa
  if (fire) { S.more("bienlua", at, v.includes("bien") ? 1.5 : 0.8); if (v.includes("bien")) side.forEach((p, j) => S.more("bienlua", at + 60 + j * 60, 0.7, p)); }
  if (zap) for (let j = 0; j < (q.big ? 4 : 2); j++) S.more("setgiang", at + j * 120, 0.8, j ? side[j % max(1, side.length)] ?? q.to : q.to);
}
