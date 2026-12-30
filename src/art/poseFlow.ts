/**
 * Đổi thế bằng khớp xương: tay, chân, thân của nhân vật đi thật từ thế này sang thế kia. Lúc nào cũng chỉ vẽ MỘT người, không chồng tranh cũ lên tranh mới.
 * Mỗi tranh dáng có 16 khớp đo sẵn (data/fightBones.json: máy dò bằng Vision của macOS rồi chỉnh tay, xem NHAT-KY 2026-12-30). Ở giữa hai thế: dựng khung xương nội suy, chọn tranh ít bị kéo méo hơn rồi uốn nó theo khung ấy.
 * Tranh được cắt như con rối giấy: hai cánh tay là hai lớp rời, chỗ áo bị tay che thì lấp bằng màu vải xung quanh. Nhịp, độ quá đà TỰ ĐẶT; chỉ để nhìn, không đụng luật trận.
 */
export type V = [number, number];
/** 0 cổ · 1 đầu · 2–4 vai, khuỷu, cổ tay trái · 5–7 tay phải · 8–11 hông, gối, cổ chân, mũi giày trái · 12–15 chân phải · tự tính: 16 giữa hông · 17, 18 đầu ngón tay trái, phải. Điểm ảnh tính từ [trục thân, đế giày], y hướng lên */
export type Bones = V[];

const { sin, cos, PI, min, max, hypot, atan2, abs, sign, round, ceil, sqrt } = Math, clamp = (v: number) => min(1, max(0, v)), soft = (v: number) => { const c = clamp(v); return c * c * (3 - 2 * c); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k, sub = (p: V, q: V): V => [p[0] - q[0], p[1] - q[1]], add = (p: V, q: V): V => [p[0] + q[0], p[1] + q[1]], lerp = (p: V, q: V, u: number): V => [mix(p[0], q[0], u), mix(p[1], q[1], u)];
const HEAD = 48, HAND = 38, FOOT = 34; // đầu, bàn tay, bàn chân là khúc cứng: không bao giờ dài ra ngắn lại

/** Khớp đo sẵn (32 số) → đủ 19 khớp */
export function bonesOf(n: readonly number[]): Bones { const b: Bones = []; for (let i = 0; i < 16; i++) b.push([n[i * 2], n[i * 2 + 1]]); b.push(lerp(b[8], b[12], 0.5)); return stiff(b); }
function stiff(b: Bones) {
  const go = (from: number, to: number, dir: V, len: number) => { const l = hypot(...dir) || 1; b[to] = [b[from][0] + (dir[0] / l) * len, b[from][1] + (dir[1] / l) * len]; };
  go(0, 1, sub(b[1], b[0]), HEAD); go(4, 17, sub(b[4], b[3]), HAND); go(7, 18, sub(b[7], b[6]), HAND); go(10, 11, sub(b[11], b[10]), FOOT); go(14, 15, sub(b[15], b[14]), FOOT); return b;
}
/** Đi theo cung tròn quanh khớp gốc, không đi đường thẳng xuyên qua người. `ahead`: quay gần nửa vòng thì vòng qua phía trước mặt */
function arc(a: V, b: V, u: number, ahead = false): V { const from = atan2(a[1], a[0]); let d = ((atan2(b[1], b[0]) - from + PI * 3) % (PI * 2)) - PI; if (ahead && abs(d) > 2.5 && cos(from + d / 2) < 0) d -= sign(d) * PI * 2; const l = mix(hypot(...a), hypot(...b), u), z = from + d * u; return [cos(z) * l, sin(z) * l]; }
/** Khớp giữa (khuỷu, gối) nằm đâu so với đường nối hai đầu */
const bend = (o: V, m: V, e: V): V => { const w = sub(e, o), z = sub(m, o), l = hypot(...w) || 1; return [(z[0] * w[0] + z[1] * w[1]) / l, (z[1] * w[0] - z[0] * w[1]) / l]; };
const joint = (o: V, w: V, m: V): V => { const l = hypot(...w) || 1; return [o[0] + (m[0] * w[0] - m[1] * w[1]) / l, o[1] + (m[0] * w[1] + m[1] * w[0]) / l]; };
/** Khung xương ở giữa hai thế. body, arm: thân (kèm chân) và tay đã đi được bao nhiêu phần; quá 1 là quá đà */
export function between(A: Bones, B: Bones, body: number, arm = body): Bones {
  const S = [] as Bones, hip = lerp(A[16], B[16], body), neck = add(hip, arc(sub(A[0], A[16]), sub(B[0], B[16]), body)); S[16] = hip; S[0] = neck; S[1] = add(neck, arc(sub(A[1], A[0]), sub(B[1], B[0]), body));
  for (const i of [2, 5]) { const o = add(neck, lerp(sub(A[i], A[0]), sub(B[i], B[0]), body)), w = arc(sub(A[i + 2], A[i]), sub(B[i + 2], B[i]), arm, true); S[i] = o; S[i + 1] = joint(o, w, lerp(bend(A[i], A[i + 1], A[i + 2]), bend(B[i], B[i + 1], B[i + 2]), arm)); S[i + 2] = add(o, w); }
  for (const i of [8, 12]) { const o = add(hip, lerp(sub(A[i], A[16]), sub(B[i], B[16]), body)), e = lerp(A[i + 2], B[i + 2], body); e[1] += sin(PI * clamp(body)) * min(16, hypot(...sub(A[i + 2], B[i + 2])) * 0.1); S[i] = o; S[i + 2] = e; S[i + 1] = joint(o, sub(e, o), lerp(bend(A[i], A[i + 1], A[i + 2]), bend(B[i], B[i + 1], B[i + 2]), body)); S[i + 3] = add(e, arc(sub(A[i + 3], A[i + 2]), sub(B[i + 3], B[i + 2]), body)); } // bàn chân nhấc nhẹ khi bước
  return stiff(S);
}
/** Vươn cánh tay `i` (0 trái, 1 phải) cho lòng bàn tay chạm điểm `to`, mới được `much` phần; tay chỉ dài thêm chút ít nên xa quá thì chỉ hướng tới đó */
function stretch(b: Bones, i: number, to: V, much: number): Bones {
  const s = [...b], n = 2 + i * 3, o = b[n], w = sub(b[n + 2], o), t = sub(to, o), l = hypot(...w) || 1, d = hypot(...t) || 1, m = bend(o, b[n + 1], b[n + 2]), far = min(max(20, d - HAND * 0.7), l * 1.18), v = arc(w, [(t[0] / d) * far, (t[1] / d) * far], much); s[n + 1] = joint(o, v, [(m[0] * hypot(...v)) / l, m[1]]); s[n + 2] = add(o, v); return stiff(s);
}
/** Đổi tên tay trái với tay phải (hoặc chân) */
const swapped = (b: Bones, arms: boolean, legs: boolean): Bones => { const s = [...b]; if (arms) for (const [i, j] of [[2, 5], [3, 6], [4, 7], [17, 18]]) [s[i], s[j]] = [b[j], b[i]]; if (legs) for (let i = 8; i < 12; i++) [s[i], s[i + 4]] = [b[i + 4], b[i]]; return s; };

// ── Cắt rối ──
/** Xương của từng lớp: [khớp đầu, khớp cuối, nửa bề dày] */
type Bone = [number, number, number];
const SPINE: Bone = [16, 0, 44], TRUNK: Bone[] = [SPINE, [0, 1, 34], [8, 9, 27], [9, 10, 18], [10, 11, 15], [12, 13, 27], [13, 14, 18], [14, 15, 15]], ARMS: Bone[][] = [[[2, 3, 21], [3, 4, 16], [4, 17, 22]], [[5, 6, 21], [6, 7, 16], [7, 18, 22]]];
const CELL = 18, FINE = 6, TALL = 420, RIM = 5; // điểm ảnh: cạnh ô lưới uốn; cạnh ô khi dò phần nào của tranh thuộc tay hay thân; tranh thu về cao nhất chừng này; viền trắng nhãn dán dày chừng này
/** Các khúc xương lúc nghỉ, xếp sẵn để tính khoảng cách cho nhanh: gốc x, y · hướng x, y · một phần bình phương chiều dài */
type Seg = [number, number, number, number, number];
const segs = (bones: Bone[], rest: Bones): Seg[] => bones.map(([a, b]) => { const p = rest[a], v = sub(rest[b], p); return [p[0], p[1], v[0], v[1], 1 / (v[0] * v[0] + v[1] * v[1] || 1)]; });
/** Điểm (x, y) chiếu xuống nằm ở phần nào của khúc (0 đầu, 1 cuối; ngoài khoảng ấy là vượt hai đầu) và cách khúc bao xa */
const along = (s: Seg, x: number, y: number) => ((x - s[0]) * s[2] + (y - s[1]) * s[3]) * s[4], away = (s: Seg, x: number, y: number) => { const k = clamp(along(s, x, y)), dx = x - s[0] - s[2] * k, dy = y - s[1] - s[3] * k; return sqrt(dx * dx + dy * dy); };
/** left, top: tấm `el` bắt đầu từ đâu trong tranh (điểm ảnh của nó) · k: một điểm ảnh tranh dáng là mấy điểm ảnh của `el` */
interface Layer { el: HTMLCanvasElement; left: number; top: number; k: number; nx: number; /** đỉnh lưới, [x, y] nối nhau */ at: Float32Array; bones: Bone[]; /** mỗi đỉnh theo từng xương bao nhiêu phần */ much: Float32Array; /** ô có hình, gọi bằng đỉnh góc trên trái */ cells: number[] }
interface Puppet { rest: Bones; /** cánh tay nào vươn ra trước (0 trái, 1 phải) */ fore: number; w: number; h: number; layers: Layer[]; /** cẳng tay, bàn tay từng bên che mất bao nhiêu ô của thân */ hides: number[] }
const canvas = (w: number, h: number, read = false) => { const el = document.createElement("canvas"); el.width = max(1, w); el.height = max(1, h); return [el, el.getContext("2d", { willReadFrequently: read })!] as const; };

/** Ba tấm vẽ dùng lại, lần đầu cần mới tạo */
const pads = () => { let had: ReturnType<typeof canvas>[] | null = null; return () => (had ??= [0, 1, 2].map(() => canvas(1, 1))); };
/** Lưới của một lớp. `on`: ô dò (x, y) có hình của lớp này không · `hang`: cánh tay, gốc còn dính vào vai, càng xuống càng tự do */
function mesh(rest: Bones, bones: Bone[], on: (x: number, y: number) => boolean, wide: number, tall: number, hang: boolean): Pick<Layer, "nx" | "at" | "bones" | "much" | "cells"> {
  const nx = ceil(wide / CELL), ny = ceil(tall / CELL), K = bones.length, at = new Float32Array((nx + 1) * (ny + 1) * 2), much = new Float32Array((nx + 1) * (ny + 1) * K), cells: number[] = [], z = CELL / FINE, S = segs(bones, rest), v = new Float32Array(K), used = new Uint8Array((nx + 1) * (ny + 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let has = false; for (let b = 0; b < z && !has; b++) for (let a = 0; a < z && !has; a++) has = on(i * z + a, j * z + b); if (!has) continue; const n = j * (nx + 1) + i; cells.push(n); used[n] = used[n + 1] = used[n + nx + 1] = used[n + nx + 2] = 1; }
  for (let n = 0; n < used.length; n++) {
    const x = (n % (nx + 1)) * CELL - wide / 2, y = tall - ((n / (nx + 1)) | 0) * CELL; at[n * 2] = x; at[n * 2 + 1] = y; if (!used[n]) continue; let sum = 0;
    for (let m = 0; m < K; m++) { v[m] = (bones[m][2] / (away(S[m], x, y) + 3)) ** 4; sum += v[m]; }
    if (hang) { sum -= v[0]; const held = v[1] >= max(v[2], v[3]) ? 1 - soft((along(S[1], x, y) + 0.25) / 0.6) : 0; v[0] = sum * (held / max(0.02, 1 - held)); sum += v[0]; }
    for (let m = 0; m < K; m++) much[n * K + m] = v[m] / sum;
  }
  return { nx, at, bones, much, cells };
}
/** Cắt một tranh dáng: thân (đã lấp chỗ bị tay che) và hai cánh tay. Viền trắng nhãn dán gọt đi trước, ráp xong mới viền lại quanh cả người (`live`), nên tay vắt qua thân không kéo theo viền */
function cutOut(img: HTMLImageElement, rest: Bones, unit: number, rim: number, k: number): Puppet {
  const w = img.naturalWidth * unit, h = img.naturalHeight * unit, W = round(w * k), H = round(h * k), gw = ceil(w / FINE), gh = ceil(h / FINE), step = FINE * k, GW = gw * step, GH = gh * step, SIDES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const shave = (g: CanvasRenderingContext2D, from: CanvasImageSource, a: number, b: number, by: number) => { g.globalCompositeOperation = "destination-in"; for (let i = 0; i < (rim ? 12 : 0); i++) g.drawImage(from, cos(i * 0.524) * by, sin(i * 0.524) * by, a, b); g.globalCompositeOperation = "source-over"; }; // giao của các bản xê dịch: hình co lại một vòng
  const [body, b] = canvas(W, H); b.drawImage(img, 0, 0, W, H); shave(b, img, W, H, rim * k);
  // dò trên bản tí hon: ô nào có hình, thuộc thân hay tay
  const [seed, e] = canvas(gw, gh, true), [, t] = canvas(gw, gh, true); e.imageSmoothingQuality = "high"; e.drawImage(img, 0, 0, w / FINE, h / FINE); t.drawImage(seed, 0, 0); shave(t, seed, gw, gh, rim / FINE); const d = t.getImageData(0, 0, gw, gh).data, solid = (n: number) => d[n * 4 + 3] > 40, X = (x: number) => (x + 0.5) * FINE - w / 2, Y = (y: number) => h - (y + 0.5) * FINE;
  const trunk = segs(TRUNK, rest), arm = ARMS.map((a) => segs(a, rest));
  /** bàn tay có lộ ra trước thân không: chỗ ấy phải có màu da */
  const bare = ARMS.map(([, , [m, n]]) => { const c = lerp(rest[m], rest[n], 0.45); let skin = 0, all = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { if ((X(x) - c[0]) ** 2 + (Y(y) - c[1]) ** 2 > 17 * 17) continue; const q = (y * gw + x) * 4; all++; if (d[q + 3] > 128 && d[q] > 150 && d[q] > d[q + 1] * 1.08 && d[q + 1] > d[q + 2] * 1.05) skin++; } return skin > all * 0.2; });
  const own = new Uint8Array(gw * gh), over = new Uint8Array(gw * gh), loose = new Uint8Array(gw * gh), hides = [0, 0]; // ô thuộc thân (0), tay trái (1), tay phải (2) · tay đang che thân · nằm ngoài thân
  for (let n = 0; n < own.length; n++) {
    const x = X(n % gw), y = Y((n / gw) | 0); let near = 9; for (let i = 0; i < trunk.length; i++) near = min(near, away(trunk[i], x, y) / TRUNK[i][2]); loose[n] = near > 1.15 ? 1 : 0; if (!solid(n)) continue;
    let best = 9, who = 0, low = false; for (let i = 0; i < 2; i++) for (let z = 0; z < 3; z++) { if (z && !bare[i] && near < 1) continue; const v = away(arm[i][z], x, y) / ARMS[i][z][2]; if (v < best) { best = v; who = i + 1; low = z > 0; } }
    if (best < 1 || (near > 1 && best < near)) { own[n] = who; over[n] = near < 1.1 ? 1 : 0; if (over[n] && low && best < 1) hides[who - 1]++; }
  }
  const stencil = (f: (n: number) => boolean) => { const [el, g] = canvas(gw, gh), q = g.createImageData(gw, gh); for (let n = 0; n < own.length; n++) if (f(n)) q.data[n * 4 + 3] = 255; g.putImageData(q, 0, 0); return el; };
  const arms = ARMS.map((a, i): Layer => {
    let x0 = gw, y0 = gh, x1 = 0, y1 = 0; for (let n = 0; n < own.length; n++) if (own[n] === i + 1) { const x = n % gw, y = (n / gw) | 0; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } const left = max(0, (x0 - 2) * step) | 0, top = max(0, (y0 - 2) * step) | 0, [el, g] = canvas(ceil(min(W, (x1 + 3) * step) - left), ceil(min(H, (y1 + 3) * step) - top)), m = stencil((n) => own[n] === i + 1); // chỉ giữ khung vừa đủ quanh cánh tay
    g.translate(-left, -top); for (const [x, y] of SIDES) g.drawImage(m, x * 0.8 * step, y * 0.8 * step, GW, GH); g.globalCompositeOperation = "source-in"; g.drawImage(body, 0, 0);
    return { el, left, top, k, ...mesh(rest, [SPINE, ...a], (x, y) => SIDES.some(([p, q]) => x + p >= 0 && x + p < gw && own[(y + q) * gw + x + p] === i + 1), w, h, true) };
  });
  const beside = (n: number) => { for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (own[n + y * gw + x]) return true; return false; };
  b.globalCompositeOperation = "destination-out"; b.drawImage(stencil((n) => own[n] > 0 || (loose[n] > 0 && beside(n))), 0, 0, GW, GH); // kèm một vòng quanh cánh tay ở ngoài thân, khỏi sót mép
  // lấp chỗ bị tay che: màu áo xung quanh loang vào rồi nhoè đi
  const [fill, z] = canvas(gw, gh, true), [copy, f] = canvas(gw, gh, true), spread = (how: GlobalCompositeOperation, r: number, much: number) => { f.globalCompositeOperation = "copy"; f.drawImage(fill, 0, 0); z.globalCompositeOperation = how; z.globalAlpha = much; for (const [x, y] of SIDES.slice(1)) z.drawImage(copy, x * r, y * r); z.globalAlpha = 1; };
  const paint = t.createImageData(gw, gh); for (let n = 0; n < own.length; n++) if (solid(n) && !own[n]) for (let c = 0; c < 4; c++) paint.data[n * 4 + c] = c < 3 ? d[n * 4 + c] : 255; z.putImageData(paint, 0, 0); for (let i = 0; i < 8; i++) spread("destination-over", 1, 1); for (const r of [3, 2, 1]) spread("source-over", r, 0.3);
  z.globalCompositeOperation = "destination-in"; z.drawImage(stencil((n) => over[n] > 0), 0, 0); b.globalCompositeOperation = "destination-over"; b.drawImage(fill, 0, 0, GW, GH);
  return { rest, fore: rest[4][0] > rest[7][0] ? 0 : 1, w, h, hides, layers: [{ el: body, left: 0, top: 0, k, ...mesh(rest, [...TRUNK, ...ARMS.flatMap((a, i) => (bare[i] ? [] : a))], (x, y) => { const n = y * gw + x; return x < gw && y < gh && solid(n) && (!own[n] || over[n] > 0); }, w, h, false) }, ...arms] };
}
const puppets = new Map<string, Puppet>(), KEEP = 66; // giữ chừng này con rối, đầy thì bỏ bớt cái cũ nhất
/** Con rối của một tranh dáng, cắt một lần rồi giữ. `k`: to gấp mấy tranh dáng (màn nhỏ thì cắt nhỏ cho nhẹ) · hình phim Vạn Ngã to hơn tranh dáng và không có viền nhãn dán: `unit` là một điểm ảnh của nó bằng mấy điểm ảnh tranh dáng */
export function puppet(img: HTMLImageElement, rest: Bones, k: number, unit = 1): Puppet { let p = puppets.get(img.src); if (!p) { p = cutOut(img, rest, unit, unit === 1 ? RIM : 0, min(k, TALL / max(img.naturalWidth, img.naturalHeight) / unit)); if (puppets.size > KEEP) [...puppets.keys()].slice(0, KEEP / 3).forEach((old) => puppets.delete(old)); puppets.set(img.src, p); } return p; }

// ── Uốn ──
/** Từng xương dời, quay, co giãn thế nào khi khung nghỉ `R` thành khung `S`: sáu số của ma trận */
const pull = (bones: Bone[], R: Bones, S: Bones) => bones.map(([a, b]) => { const p = R[a], P = S[a], t = sub(R[b], p), T = sub(S[b], P), l = hypot(...t) || 1, L = hypot(...T) || 1, s = min(1.6, max(0.5, L / l)), c = (t[0] * T[0] + t[1] * T[1]) / l / L, n = (t[0] * T[1] - t[1] * T[0]) / l / L, x = t[0] / l, y = t[1] / l, e = s - 1, xx = c * (1 + e * x * x) - n * e * x * y, xy = c * e * x * y - n * (1 + e * y * y), yx = n * (1 + e * x * x) + c * e * x * y, yy = n * e * x * y + c * (1 + e * y * y); return [xx, xy, P[0] - xx * p[0] - xy * p[1], yx, yy, P[1] - yx * p[0] - yy * p[1]]; });
function place(m: Layer, R: Bones, S: Bones) {
  const M = pull(m.bones, R, S), N = m.at.length / 2, out = new Float32Array(N * 2), K = m.bones.length; for (let n = 0; n < N; n++) { const x = m.at[n * 2], y = m.at[n * 2 + 1]; let X = 0, Y = 0; for (let j = 0; j < K; j++) { const w = m.much[n * K + j]; if (w < 0.004) continue; const b = M[j]; X += w * (b[0] * x + b[1] * y + b[2]); Y += w * (b[3] * x + b[4] * y + b[5]); } out[n * 2] = X; out[n * 2 + 1] = Y; } return out;
}
/** Khung của ô lưới có góc trên trái là đỉnh n: [cạnh ngang, cạnh dọc, tâm], y hướng xuống */
const frame = (q: Float32Array, n: number, nx: number) => { const a = n * 2, b = a + 2, c = a + (nx + 1) * 2, d = c + 2; return [(q[b] - q[a] + q[d] - q[c]) / 2 / CELL, -(q[b + 1] - q[a + 1] + q[d + 1] - q[c + 1]) / 2 / CELL, (q[c] - q[a] + q[d] - q[b]) / 2 / CELL, -(q[c + 1] - q[a + 1] + q[d + 1] - q[b + 1]) / 2 / CELL, (q[a] + q[b] + q[c] + q[d]) / 4, -(q[a + 1] + q[b + 1] + q[c + 1] + q[d + 1]) / 4]; };
/** Tranh xấu đi bao nhiêu khi uốn theo `S`: chỗ bị kéo giãn (gập lại thì không tính, tay áp vào người trông vẫn thật), chỗ áo lộ ra vì tay đang che nó dời đi */
export function strain(p: Puppet, S: Bones) { let e = 0, many = 0; for (const m of p.layers) { const q = place(m, p.rest, S); for (const n of m.cells) { const [a, b, c, d] = frame(q, n, m.nx), t = a * a + b * b + c * c + d * d, v = a * d - b * c; e += max(0, sqrt((t + sqrt(max(0, t * t - 4 * v * v))) / 2) - 1.12) ** 2; many++; } } e /= max(1, many); p.hides.forEach((n, i) => { const w = 4 + i * 3, far = hypot(...sub(sub(S[w], S[16]), sub(p.rest[w], p.rest[16]))); e += (n / 900) * soft(far / 90); }); return e; }
/** Vẽ con rối theo khung `S`; gốc của `g` ở [trục thân, đế giày], mỗi đơn vị là một điểm ảnh của tranh dáng. `bare`: bỏ cánh tay vươn ra trước */
export function pose(g: CanvasRenderingContext2D, p: Puppet, S: Bones, bare = false) {
  const T = g.getTransform(), o = 1.6; for (const m of p.layers) { if (bare && m === p.layers[p.fore + 1]) continue; const q = place(m, p.rest, S), { k } = m, rx = (m.left + m.el.width) / k, ry = (m.top + m.el.height) / k; for (const n of m.cells) { const [a, b, c, d, x, y] = frame(q, n, m.nx), i = n % (m.nx + 1), j = (n / (m.nx + 1)) | 0, x0 = max(m.left / k, i * CELL - o), y0 = max(m.top / k, j * CELL - o), w = min(rx, (i + 1) * CELL + o) - x0, h = min(ry, (j + 1) * CELL + o) - y0; if (w <= 0 || h <= 0) continue; g.setTransform(T.a * a + T.c * b, T.b * a + T.d * b, T.a * c + T.c * d, T.b * c + T.d * d, T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f); g.drawImage(m.el, x0 * k - m.left, y0 * k - m.top, w * k, h * k, x0 - (i + 0.5) * CELL, y0 - (j + 0.5) * CELL, w, h); } } g.setTransform(T);
}
/** Khung vẽ người đang cử động, dùng như một tranh dáng: phần tranh `w` × `h`, xung quanh nới thêm `pad`; giữa bề ngang và đáy phần tranh là [trục thân, đế giày] */
export interface Live { el: HTMLCanvasElement; pad: number; w: number; h: number }
const ROOM = { w: 580, h: 500, pad: 60 }, GLOW = 10; // điểm ảnh tranh dáng · viền sáng của sân nằm ngoài viền trắng, dày chừng này (cho khớp với tranh đứng yên trong BoardStage)
/** Chiều cao phần tranh của `Live`, tính bằng điểm ảnh tranh dáng */
export const LIVE_H = ROOM.h;
const spare = pads();
/** Vẽ con rối `p` theo khung `S` vào `el`, to gấp `k` tranh dáng: viền trắng như tranh gốc, ngoài cùng viền màu `line` */
export function live(el: HTMLCanvasElement, p: Puppet, S: Bones, k: number, line: string, bare = false): Live {
  const W = round((ROOM.w + ROOM.pad * 2) * k), H = round((ROOM.h + ROOM.pad * 2) * k), g = el.getContext("2d")!, [[man, m], [dye, q], [ring, r]] = spare(); for (const c of [el, man, dye, ring]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const paint = (c: string) => { q.globalCompositeOperation = "copy"; q.drawImage(man, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = c; q.fillRect(0, 0, W, H); }, swell = (to: CanvasRenderingContext2D, from: HTMLCanvasElement, by: number, turn = 0) => { for (let i = 0; i < 8; i++) to.drawImage(from, cos((i + turn) * PI / 4) * by * k, sin((i + turn) * PI / 4) * by * k); };
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, W, H); m.setTransform(k, 0, 0, k, (ROOM.w / 2 + ROOM.pad) * k, (ROOM.h + ROOM.pad) * k); pose(m, p, S, bare);
  g.clearRect(0, 0, W, H); r.clearRect(0, 0, W, H); paint(line); swell(r, dye, (RIM + GLOW) / 2); swell(g, ring, (RIM + GLOW) / 2, 0.5); paint("#ffffff"); swell(g, dye, RIM); g.drawImage(man, 0, 0); // phình hai lần: mép tròn, ngón tay không toả gai
  return { el, pad: ROOM.pad * k, w: W - ROOM.pad * 2 * k, h: H - ROOM.pad * 2 * k };
}
/** Uốn một lớp phủ (giáp, tơ điện… vẽ trong khung tranh của `p`) theo khung `S`, để nó đi theo người */
function poseSkin(g: CanvasRenderingContext2D, p: Puppet, S: Bones, skin: HTMLCanvasElement) { pose(g, { ...p, layers: p.layers.map((m, i) => { const [el, q] = skins()[i]; if (el.width !== m.el.width || el.height !== m.el.height) { el.width = m.el.width; el.height = m.el.height; } q.globalCompositeOperation = "copy"; q.drawImage(m.el, 0, 0); q.globalCompositeOperation = "source-in"; q.drawImage(skin, -m.left, -m.top, p.w * m.k, p.h * m.k); return { ...m, el }; }) }, S); }
const skins = pads();

// ── Nhịp ──
/** danh: ra đòn, bật thật nhanh, hơi quá đà rồi khựng lại · lay: lấy đà, vào thế · ve: thu về thế thủ · giat: trúng đòn, đỡ, chạy */
export type Beat = "danh" | "lay" | "ve" | "giat";
/** Mili giây (TỰ ĐẶT). part: biết còn bao lâu cho thế ấy thì chỉ dùng chừng này phần để vào thế, ít nhất `min`, nhiều nhất `ms` · hold: vào thế rồi vẫn nhích thêm chừng này phần đường, cho người không đứng khựng như tượng */
const PACE: Record<Beat, { ms: number; min: number; part: number; hold: number }> = { danh: { ms: 170, min: 80, part: 0.85, hold: 0.035 }, lay: { ms: 440, min: 160, part: 0.75, hold: 0.035 }, ve: { ms: 340, min: 200, part: 0.8, hold: 0 }, giat: { ms: 120, min: 80, part: 1, hold: 0 } }, UNSURE = 420, HOLD_MS = 420, ARM_LAG = 0.12; // ARM_LAG: thân động trước, tay theo sau chừng này phần
const back = (v: number) => { const c = clamp(v) - 1; return 1 + 2 * c ** 3 + c ** 2; };
const CURVE: Record<Beat, (v: number) => number> = { danh: back, lay: soft, ve: soft, giat: (v) => 1 - (1 - clamp(v)) ** 3 };

/** Người đang ở thế nào, tay chân đang đi tới đâu */
export class PoseFlow {
  private from: Bones | null = null; private old: Puppet | null = null; private cur: Puppet | null = null; private beat: Beat = "ve"; private t0 = -1e9; private ms = 1;
  private aim: { to: V; much: number } | null = null; // tay trước đang vươn tới đâu
  private arms = false; private legs = false; // tranh cũ gọi tay (chân) trái phải ngược với thế mới
  /** Chuyển sang thế của `p`, có `room` mili giây cho thế ấy. Đang dở động tác thì đi tiếp từ đúng chỗ tay chân đang ở */
  go(p: Puppet, beat: Beat, now: number, room = UNSURE) {
    if (p === this.cur) return; if (!this.cur) { this.cur = p; return; }
    const S = this.at(now), B = p.rest, cost = (list: number[], i: number, j: number) => list.reduce((e, n) => e + hypot(...sub(sub(S[n + i], S[16]), sub(B[n + j], B[16]))), 0), cross = (list: number[], d: number) => cost(list, 0, d) + cost(list, d, 0) < 0.7 * (cost(list, 0, 0) + cost(list, d, d)), a = cross([2, 3, 4], 3), l = cross([9, 10], 4), kept = this.old; // gọi lại tên hai bên cho đoạn đường ngắn hơn
    this.arms = a !== (kept ? this.arms : false); this.legs = l !== (kept ? this.legs : false); this.old = kept ?? this.cur; this.from = swapped(S, a, l); this.cur = p; this.beat = beat; this.t0 = now; this.ms = min(PACE[beat].ms, max(PACE[beat].min, room * PACE[beat].part));
  }
  /** Người vừa quay sang bên kia: tay chân vung từ phía đối diện về, bỏ tranh cũ */
  flip(now: number) { if (!this.cur) return; this.from = this.at(now).map(([x, y]): V => [-x, y]); this.old = null; this.t0 = now; }
  /** Tay trước vươn tới điểm `to` (điểm ảnh tranh dáng) được `much` phần; null: thôi vươn */
  reach(aim: { to: V; much: number } | null) { this.aim = aim; }
  /** Khung xương lúc này */
  at(now: number): Bones { const S = this.way(now); return this.aim && this.cur ? stretch(S, this.cur.fore, this.aim.to, this.aim.much) : S; }
  private way(now: number): Bones {
    const { from, cur, beat } = this; if (!cur) return []; if (!from) return cur.rest; const { ms } = this, { hold } = PACE[beat], t = now - this.t0, f = CURVE[beat], more = hold * (1 - Math.exp(-max(0, t - ms) / HOLD_MS));
    return between(from, cur.rest, f(t / ms / (1 - ARM_LAG)) + more, f((t / ms - ARM_LAG) / (1 - ARM_LAG)) + more);
  }
  /** Đã vào hẳn thế, vẽ tranh gốc được rồi */
  still(now: number) { return !this.cur || (!this.aim && (!this.from || (PACE[this.beat].hold === 0 && now - this.t0 >= this.ms))); }
  /** Tay chân còn đang trên đường */
  moving(now: number) { return !!this.cur && !!this.from && now - this.t0 < this.ms; }
  /** Vẽ người lúc này vào `el`. `bare`: giấu cánh tay trước */
  draw(el: HTMLCanvasElement, now: number, k: number, line: string, bare: boolean): Live {
    const S = this.at(now), cur = this.cur!; if (this.old) { const mine = swapped(S, this.arms, this.legs); if (strain(this.old, mine) < strain(cur, S)) return live(el, this.old, mine, k, line, bare); this.old = null; } return live(el, cur, S, k, line, bare);
  }
  /** Một điểm trên tranh của thế này (đầu ngón tay, lòng bàn tay) lúc này đang ở đâu */
  carry(p: V, now: number): V { if (!this.cur || this.still(now)) return p; const R = this.cur.rest, bones = [...ARMS.flat(), ...TRUNK], S = segs(bones, R); let best = 0, d = 1e9; S.forEach((q, i) => { const v = away(q, p[0], p[1]); if (v < d) { d = v; best = i; } }); const [m] = pull([bones[best]], R, this.at(now)); return [m[0] * p[0] + m[1] * p[1] + m[2], m[3] * p[0] + m[4] * p[1] + m[5]]; }
  /** Uốn lớp phủ vẽ trên tranh của thế này */
  skin(g: CanvasRenderingContext2D, el: HTMLCanvasElement, now: number) { if (this.cur) poseSkin(g, this.cur, this.at(now), el); }
}
