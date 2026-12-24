/**
 * Nhạc cụ cổ dựng bằng toán (không file âm thanh): đàn tranh / tỳ bà, trống da, chiêng, chũm chọe, biên chung, khánh đá, chuông bát, mõ, tiêu, hiệu giác, và tiếng gió nước lửa.
 * Hàm thuần: chỉ tính mảng số, chạy được trong worker và trong test. Âm sắc, độ ngân TỰ CHẾ; chỉnh cho hợp nhạc nền (La thứ ngũ cung, trầm ấm, ít tiếng chói).
 */
export const RATE = 32000;
const { sin, cos, PI, exp, max, min, floor, tanh } = Math, TAU = PI * 2;
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Tên nốt → tần số: n("A3") = 220 */
export const n = (s: string) => 440 * 2 ** ((SEMI[s[0]] + 12 * (Number(s.slice(1)) + 1) - 69) / 12);
/** Thang ngũ cung của nhạc nền, từ nốt thứ `i` tính từ La trầm (A2 = 0), mỗi quãng tám 5 nốt */
export const penta = (i: number) => 110 * 2 ** (floor(i / 5) + [0, 3, 5, 7, 10][((i % 5) + 5) % 5] / 12);

export interface PluckOpt { pan?: number; bright?: number; bend?: number; slide?: number; vib?: number; body?: number }
export class Score {
  readonly L: Float32Array; readonly R: Float32Array; private seed: number;
  constructor(readonly dur: number, seed: number) { this.L = new Float32Array(floor(dur * RATE)); this.R = new Float32Array(this.L.length); this.seed = seed; }
  rnd = (a = 0, b = 1) => { this.seed = (this.seed * 16807) % 2147483647; return a + (this.seed / 2147483647) * (b - a); };
  private noise = () => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 1073741823.5 - 1; };
  private run(at: number, dur: number, pan: number, f: (t: number, i: number) => number) { const s = max(0, floor(at * RATE)), e = min(this.L.length, s + floor(dur * RATE)), l = cos(((pan + 1) * PI) / 4), r = sin(((pan + 1) * PI) / 4); for (let i = s; i < e; i++) { const v = f((i - s) / RATE, i - s); this.L[i] += v * l; this.R[i] += v * r; } }
  /** Cộng nhiều âm hình sin tắt dần. mode: [tần số, to, ngân giây, chậm lên giây] */
  private modes(at: number, dur: number, pan: number, list: [number, number, number, number?][]) {
    for (const [f, a, T, up] of list) { if (f > RATE * 0.42) continue; const w = (TAU * f) / RATE, k = 2 * cos(w), d = exp(-6.9 / (T * RATE)); let y1 = sin(-w), y2 = sin(-2 * w), env = a, rise = up ? 0 : 1; const q = up ? 1 - exp(-1 / (up * RATE)) : 0; this.run(at, min(dur, T * 1.15), pan, () => { const y = k * y1 - y2; y2 = y1; y1 = y; env *= d; if (up) rise += (1 - rise) * q; return y * env * rise; }); }
  }
  /** Gảy dây (đàn tranh, tỳ bà). bend: lệch cao độ lúc đầu mấy nửa cung rồi về đúng trong `slide` giây; vib: rung dây */
  pluck(at: number, f: number, dur: number, gain: number, o: PluckOpt = {}) {
    const bright = o.bright ?? 0.5, a = 0.3 + 0.62 * bright, size = floor((RATE / f) * 1.7) + 8, buf = new Float32Array(size), N0 = RATE / f, fill = floor(N0) + 2, pick = max(1, floor(N0 * 0.13)); let lp = 0, dc = 0; const ex = new Float32Array(fill); for (let i = 0; i < fill; i++) { lp += (this.noise() - lp) * (0.25 + 0.7 * bright); ex[i] = lp; dc += lp / fill; } for (let i = 0; i < fill; i++) buf[i] = (ex[i] - dc - (i >= pick ? ex[i - pick] - dc : 0)) * 0.7;
    let w = fill, z = 0; const lag = (1 - a) / a, rho = 10 ** ((-3 * N0) / RATE / dur), slide = o.slide ?? 0.08, rr = exp(-260 / RATE), b1 = 2 * rr * cos((TAU * 215) / RATE), b2 = -rr * rr; let r1 = 0, r2 = 0; const body = (o.body ?? 0.45) * (1 - rr) * 2 * sin((TAU * 215) / RATE);
    this.run(at, dur * 1.1, o.pan ?? 0, (t) => { let semi = (o.bend ?? 0) * exp(-t / slide); if (o.vib) semi += o.vib * sin(TAU * 5.3 * t) * min(1, t * 4); const N = N0 / 2 ** (semi / 12) - lag, p = w - N, i = floor(p), u = p - i, x = buf[((i % size) + size) % size] * (1 - u) + buf[(((i + 1) % size) + size) % size] * u; z += (x - z) * a; buf[w % size] = z * rho; w++; const r = b1 * r1 + b2 * r2 + x; r2 = r1; r1 = r; return (x + r * body) * gain * 2; }); // hộp đàn cộng hưởng ở 215 Hz
    let c = 0; this.run(at, 0.012, o.pan ?? 0, (t) => { c += (this.noise() - c) * 0.35; return c * gain * 0.35 * (1 - t / 0.012); }); // móng chạm dây
  }
  /** Trống da: f là nốt trầm nhất, size 0..1 càng lớn càng ngân */
  drum(at: number, f: number, gain: number, size = 0.6, pan = 0) {
    const T = 0.35 + size * 1.1, R = [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.5], A = [0.68, 0.62, 0.48, 0.36, 0.3, 0.22, 0.15], ph = R.map(() => 0); this.run(at, T, pan, (t) => { const drop = 1 + 0.55 * exp(-t / 0.022); let y = 0; for (let j = 0; j < 7; j++) { ph[j] += (TAU * f * R[j] * drop) / RATE; y += sin(ph[j]) * A[j] * exp((-6.9 * t * (0.7 + 0.42 * j)) / T); } return tanh(y * 1.25) * 0.72 * gain; });
    let a = 0, b = 0; this.run(at, 0.09, pan, (t) => { a += (this.noise() - a) * 0.2; b += (a - b) * 0.5; return b * gain * 1.5 * exp(-t / 0.014); }); // dùi chạm mặt da
  }
  /** Chiêng lớn: tiếng trầm trước, bóng sáng nở ra sau */
  gong(at: number, f: number, gain: number, dur = 3, pan = 0) { const m: [number, number, number, number?][] = []; for (let i = 0; i < 20; i++) { const r = (i + 1) ** 1.22 * (1 + this.rnd(-0.035, 0.035)); for (const s of i < 9 ? [-0.5, 0.6] : [0]) m.push([f * r + s * (1 + i * 0.25), (0.34 * gain) / (1 + i * 0.32), dur / (1 + i * 0.16), 0.004 + i * 0.013]); } this.modes(at, dur, pan, m); }
  /** Thanh la nhỏ của tuồng: cao độ vút lên (up) hoặc trĩu xuống */
  smallGong(at: number, f: number, gain: number, up = true, pan = 0) { const R = [1, 1.48, 2.05, 2.67, 3.4], ph = R.map(() => 0); this.run(at, 0.75, pan, (t) => { const g = 1 + (up ? 0.16 : -0.12) * (1 - exp(-t / 0.13)); let y = 0; for (let j = 0; j < 5; j++) { ph[j] += (TAU * f * R[j] * g) / RATE; y += (sin(ph[j]) / (1 + j * 0.7)) * exp(-t * (5.5 + j * 2.6)); } return y * 0.4 * gain; }); }
  /** Chũm chọe. swell: dồn to dần trong mấy giây rồi mới tắt */
  cymbal(at: number, gain: number, dur = 1, swell = 0.002, pan = 0) { let a = 0, b = 0, c = 0; const ph = [0, 0, 0, 0, 0], F = [1870, 2510, 3170, 3940, 4730]; this.run(at, dur + swell, pan, (t) => { const x = this.noise(); a += (x - a) * 0.72; b += (a - b) * 0.32; c += (b - c) * 0.32; let m = 0; for (let j = 0; j < 5; j++) { ph[j] += (TAU * F[j]) / RATE; m += Math.sign(sin(ph[j] + m * 0.7)); } const e = t < swell ? (t / swell) ** 2 : exp((-5 * (t - swell)) / dur); return ((a - c) * 0.55 + (a - b) * m * 0.12) * gain * e * 0.55; }); }
  /** Biên chung: chuông đồng, ngân tròn */
  bell(at: number, f: number, gain: number, dur = 2.2, pan = 0) { this.modes(at, dur, pan, [[f * 0.5, 0.16, dur, 0.01], [f, 0.42, dur * 0.85], [f * 1.002 + 0.7, 0.2, dur * 0.8], [f * 2, 0.2, dur * 0.5], [f * 2.42, 0.13, dur * 0.36], [f * 3.02, 0.1, dur * 0.25], [f * 4.18, 0.07, dur * 0.14], [f * 5.4, 0.05, dur * 0.08]].map((m) => [m[0], m[1] * gain, m[2], m[3]] as [number, number, number, number?])); }
  /** Khánh đá, ngọc: trong, ngắn */
  stone(at: number, f: number, gain: number, dur = 0.7, pan = 0) { this.modes(at, dur, pan, [[f, 0.5 * gain, dur], [f * 1.004 + 1, 0.2 * gain, dur * 0.8], [f * 2.76, 0.2 * gain, dur * 0.3], [f * 5.4, 0.08 * gain, dur * 0.1]]); }
  bowl(at: number, f: number, gain: number, dur = 3, soft = 0.25, pan = 0) { this.modes(at, dur, pan, [[f, 0.4 * gain, dur, soft], [f + 0.9, 0.34 * gain, dur, soft], [f * 2.71, 0.16 * gain, dur * 0.7, soft * 1.3], [f * 5.12, 0.05 * gain, dur * 0.4, soft * 1.5]]); }
  /** Mõ, phách tre */
  block(at: number, f: number, gain: number, pan = 0) { this.modes(at, 0.16, pan, [[f, 0.6 * gain, 0.09], [f * 1.47, 0.34 * gain, 0.06], [f * 2.3, 0.16 * gain, 0.035]]); let a = 0; this.run(at, 0.006, pan, () => { a += (this.noise() - a) * 0.5; return a * 0.5 * gain; }); }
  /** Tiêu, sáo trúc. notes: các mốc [phần thời gian 0..1, tần số]; breath: nhiều hơi */
  flute(at: number, dur: number, notes: [number, number][], gain: number, breath = 0.35, pan = 0) { let ph = 0, lo = 0, bd = 0; this.run(at, dur, pan, (t) => { const u = t / dur; let i = 1; while (i < notes.length - 1 && u > notes[i][0]) i++; const [u0, f0] = notes[i - 1], [u1, f1] = notes[i] ?? notes[i - 1], k = u1 > u0 ? min(1, max(0, (u - u0) / (u1 - u0))) : 1, f = f0 * (f1 / f0) ** (k * k * (3 - 2 * k)) * (1 + 0.006 * sin(TAU * 5.1 * t) * min(1, t * 3)); ph += (TAU * f) / RATE; const e = min(1, t / 0.07) * min(1, (dur - t) / 0.1), q = 2 * sin((PI * min(f, 5000)) / RATE); const h = this.noise() - lo - bd * 0.25; bd += h * q; lo += bd * q; return (sin(ph) + 0.24 * sin(2 * ph + 0.3) + 0.09 * sin(3 * ph) + bd * breath * 0.5) * 0.32 * gain * e; }); }
  /** Hiệu giác, tù và: trầm, thô, hơi gằn. notes như flute */
  horn(at: number, dur: number, notes: [number, number][], gain: number, growl = 0.3, pan = 0) { let ph = 0; this.run(at, dur, pan, (t) => { const u = t / dur; let i = 1; while (i < notes.length - 1 && u > notes[i][0]) i++; const [u0, f0] = notes[i - 1], [u1, f1] = notes[i], k = min(1, max(0, (u - u0) / (u1 - u0 || 1))), f = f0 * (f1 / f0) ** k * (1 + 0.008 * sin(TAU * 4.3 * t)); ph += (TAU * f) / RATE; const e = min(1, t / 0.09) * min(1, (dur - t) / 0.16), sharp = 0.35 + 0.65 * e * sin(PI * min(1, u * 1.1)); let y = 0; for (let j = 1; j < 13; j++) { const fj = f * j; y += (sin(ph * j) / j ** (1.75 - 0.75 * sharp)) * (1 + 1.6 * exp(-(((fj - 480) / 230) ** 2)) + 0.7 * exp(-(((fj - 1150) / 300) ** 2))); } return tanh(y * 0.5) * 0.5 * gain * e * (1 - growl * (0.5 + 0.5 * sin(TAU * 21 * t))); }); }
  /** Gió, nước, lửa: hơi lọc êm. fs: tần số qua thời gian; flick: chập chờn mấy lần mỗi giây; shape: "len" dồn lên · "tat" bung rồi tắt · "vong" phồng giữa */
  air(at: number, dur: number, fs: number[], gain: number, o: { q?: number; flick?: number; shape?: "len" | "tat" | "vong"; pan?: number } = {}) { let lo = 0, bd = 0, wob = 0, goal = 0; const damp = o.q ?? 1.1, p0 = o.pan ?? 0, m = fs.length - 1, s0 = o.shape ?? "vong"; this.run(at, dur, p0, (t, i) => { const u = t / dur, x = min(m - 1e-6, u * m), j = floor(x), f = m ? fs[j] * (fs[j + 1] / fs[j]) ** (x - j) : fs[0], q = 2 * sin((PI * min(f, 5200)) / RATE), h = this.noise() - lo - bd * damp; bd += h * q; lo += bd * q; if (o.flick && i % floor(RATE / o.flick) === 0) goal = this.rnd(-0.75, 0.55); wob += (goal - wob) * 0.0022; const e = s0 === "len" ? u ** 1.6 * min(1, (1 - u) * 18) : s0 === "tat" ? min(1, t / 0.006) * exp(-4.6 * u) : sin(PI * u) ** 1.2; return bd * gain * e * (1 + wob) * 0.62; }); }
  /** Sấm rền, đất rung: chỉ có phần trầm */
  rumble(at: number, dur: number, gain: number, f = 170, pan = 0) { let a = 0, b = 0, c = 0, wob = 0, goal = 1; this.run(at, dur, pan, (t, i) => { const k = (TAU * f) / RATE; a += (this.noise() - a) * k; b += (a - b) * k; c += (b - c) * k * 0.12; if (i % 1900 === 0) goal = this.rnd(0.15, 1.2); wob += (goal - wob) * 0.0009; return (b - c) * 9 * gain * wob * min(1, t / 0.03) * (1 - t / dur) ** 1.5; }); }
  /** Lướt dây đàn tranh qua các nốt ngũ cung từ `a` tới `b`, trong `dur` giây. ease > 1: càng về cuối càng dồn */
  gliss(at: number, a: number, b: number, dur: number, gain: number, o: { ease?: number; ring?: number; grow?: number; pan?: [number, number]; bright?: number } = {}) { const N = Math.abs(b - a), sg = Math.sign(b - a), [p0, p1] = o.pan ?? [-0.4, 0.4]; for (let i = 0; i <= N; i++) { const u = i / N; this.pluck(at + dur * (1 - (1 - u) ** (o.ease ?? 1)), penta(a + sg * i), o.ring ?? 0.9, gain * (1 + (o.grow ?? 0) * (u - 0.5)), { pan: p0 + (p1 - p0) * u, bright: o.bright ?? 0.5 }); } }

  /** Vang như gian điện gỗ, gọt bớt tiếng chói, chỉnh về độ to chung */
  finish(room: number, loud: number): { L: Float32Array; R: Float32Array } {
    const { L, R } = this, M = L.length; for (const d of [L, R]) { let x1 = 0, y1 = 0; for (let i = 0; i < M; i++) { const x = d[i]; y1 = x - x1 + 0.9935 * y1; x1 = x; d[i] = y1; } } // bỏ phần dưới 33 Hz, loa nào cũng chỉ ù lên
    if (room > 0) for (const [d, shift] of [[L, 0], [R, 23]] as const) { const wet = new Float32Array(M); for (const [len, g] of [[1031, 0.8], [1187, 0.79], [1327, 0.775], [1493, 0.76], [1613, 0.75]]) { const N = len + shift, b = new Float32Array(N), fb = g ** (1.2 / (0.35 + room)); let z = 0, w = 0; for (let i = 0; i < M; i++) { const y = b[w]; z += (y - z) * 0.42; b[w] = (L[i] + R[i]) * 0.5 + z * fb; wet[i] += y * 0.2; if (++w === N) w = 0; } } for (const len of [379, 127]) { const N = len + shift, b = new Float32Array(N); let w = 0; for (let i = 0; i < M; i++) { const y = b[w], x = wet[i]; b[w] = x + y * 0.55; wet[i] = y - x * 0.55; if (++w === N) w = 0; } } this.wets.push(wet); void d; }
    const [wl, wr] = this.wets; let a = 0, b = 0, low = 0, e = 0, c = 0, top = 1e-6, peak = 1e-6; const k = 1 - exp((-TAU * 6800) / RATE), win = floor(RATE / 10), mixAmt = 0.14 + room * 0.16; for (let i = 0; i < M; i++) { a += (L[i] + (wl ? wl[i] * mixAmt : 0) - a) * k; b += (R[i] + (wr ? wr[i] * mixAmt : 0) - b) * k; L[i] = a; R[i] = b; const m = (a + b) / 2; low += (m - low) * 0.034; e += (m - low) ** 2; if (++c === win) { top = max(top, Math.sqrt(e / win)); e = c = 0; } } // độ to đo phần trên 180 Hz: loa điện thoại không phát được tiếng trầm hơn
    const g = loud / top, fade = RATE * 0.12; for (let i = 0; i < M; i++) { const end = min(1, (M - i) / fade); L[i] = tanh(L[i] * g * 1.1) * end; R[i] = tanh(R[i] * g * 1.1) * end; peak = max(peak, Math.abs(L[i]), Math.abs(R[i])); } if (peak > 0.93) for (let i = 0; i < M; i++) { L[i] *= 0.93 / peak; R[i] *= 0.93 / peak; } return { L, R };
  }
  private wets: Float32Array[] = [];
}
