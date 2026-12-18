/**
 * Hiệu ứng chiêu vẽ bằng nét mực trên canvas (người chơi chọn 2026-12-17: lấy chuyển động, vẽ lại thủy mặc).
 * Nhịp và quỹ đạo phỏng theo pixelfx (https://github.com/patch-gg/pixelfx, MIT, Patch):
 *  - chem  ← melee/sword-slash (vệt trăng khuyết quất qua trong ~2 khung rồi kéo đuôi, chấm sáng ở mũi, văng tia)
 *  - vuot  ← melee/claw-swipe (ba vết vuốt so le)
 *  - set   ← lightning/lightning-strike (tụ ấn dưới đất, trời tối lại, ba nhát sét nhấp nháy, nứt đất, vết cháy)
 *  - nuoc  ← water/water-jet (dòng nước võng theo trọng lực, dày dần về cuối, đầu dòng đứt thành giọt)
 * Phần vẽ viết lại hoàn toàn: mực đen, mực loãng, một điểm chu sa; không dùng pixel.
 * Hàm thuần theo thời gian: vẽ ở giây `t` kể từ lúc bắt đầu, cùng `seed` thì cùng hình.
 */

export type InkFxKind = "chem" | "vuot" | "set" | "nuoc";

export interface InkFx {
  kind: InkFxKind;
  /** điểm ra chiêu (người đánh) */
  x0: number;
  y0: number;
  /** điểm trúng (mục tiêu, giữa thân) */
  x1: number;
  y1: number;
  /** cỡ hình (px của nhân vật cao ~120 px = 1) */
  scale: number;
  seed: number;
  /** thời điểm bắt đầu (ms, performance.now) */
  start: number;
}

/** Thời lượng mỗi hiệu ứng (giây) — rút gọn so với pixelfx cho vừa nhịp trận 560 ms */
export const INK_FX_DUR: Record<InkFxKind, number> = { chem: 0.75, vuot: 0.8, set: 1.25, nuoc: 1.0 };

const INK = "23,21,15";     // mực đậm
const WASH = "111,105,93";  // mực loãng
const RED = "179,38,30";    // chu sa

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeOut = (x: number) => 1 - (1 - clamp(x)) ** 3;
/** số giả ngẫu nhiên ổn định theo (seed, i) */
const rnd = (seed: number, i: number) => { const s = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * Nét bút lông dọc theo một đường: bề rộng `w(u)` (u = 0..1 dọc nét), mép hơi tơi.
 * `dry` > 0 làm nét đứt khúc như bút khô ở đoạn cuối.
 */
function brush(ctx: CanvasRenderingContext2D, pts: [number, number][], w: (u: number) => number, rgb: string, alpha: number, seed: number, dry = 0) {
  const n = pts.length;
  if (n < 2 || alpha <= 0.01) return;
  // nhiễu mượt dọc nét (không nhảy từng điểm) → mép tơi mà không thành bậc thang
  const wob = (u: number, k: number) => 0.5 * Math.sin(u * 9 + seed * 1.7 + k) + 0.5 * Math.sin(u * 23 + seed * 3.1 + k * 2);
  const L: [number, number][] = [], R: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)];
    let nx = -(by - ay), ny = bx - ax;
    const d = Math.hypot(nx, ny) || 1;
    nx /= d; ny /= d;
    const u = i / (n - 1), ww = w(u) / 2;
    const l = ww * (1 + 0.14 * wob(u, 0)), r = ww * (0.86 + 0.12 * wob(u, 5));
    L.push([x + nx * l, y + ny * l]);
    R.push([x - nx * r, y - ny * r]);
  }
  ctx.fillStyle = `rgba(${rgb},${alpha})`;
  const run = (a: number, b: number) => {
    if (b - a < 1) return;
    ctx.beginPath();
    ctx.moveTo(L[a][0], L[a][1]);
    for (let i = a + 1; i <= b; i++) ctx.lineTo(L[i][0], L[i][1]);
    for (let i = b; i >= a; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
    ctx.fill();
  };
  if (dry <= 0) { run(0, n - 1); return; }
  // bút khô: khúc đứt liền mạch theo nhiễu, càng về cuối nét càng nhiều chỗ hở
  let a = -1;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), keep = (wob(u, 11) + 1) / 2 >= dry * u * u;
    if (keep && a < 0) a = i;
    if ((!keep || i === n - 1) && a >= 0) { run(a, keep ? i : i - 1); a = -1; }
  }
}

/** Giọt mực văng: bay theo vận tốc, rơi theo trọng lực, nhỏ dần */
function splatter(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, n: number, sp: number, s: number, seed: number, dir = -Math.PI / 2, spread = Math.PI, life = 0.5) {
  if (t < 0 || t > life) return;
  const k = 1 - t / life;
  for (let i = 0; i < n; i++) {
    const a = dir + (rnd(seed, i) - 0.5) * spread, v = sp * (0.4 + 0.8 * rnd(seed, i + 7));
    const px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t + 260 * s * t * t;
    const r = (1 + 2.6 * rnd(seed, i + 13)) * s * (0.4 + 0.6 * k);
    ctx.fillStyle = `rgba(${i % 7 === 0 ? RED : INK},${0.85 * k})`;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * (0.7 + 0.3 * rnd(seed, i + 3)), a, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Mảng mực loang (vết cháy, vũng nước) */
function blot(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number, seed: number) {
  if (alpha <= 0.01) return;
  ctx.fillStyle = `rgba(${rgb},${alpha})`;
  ctx.beginPath();
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, k = 0.75 + 0.35 * rnd(seed, i % N);
    const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// ── chém: vệt trăng khuyết quất qua mục tiêu ──
function drawChem(ctx: CanvasRenderingContext2D, f: InkFx, t: number) {
  const s = f.scale, R = 50 * s, dirX = f.x1 >= f.x0 ? 1 : -1;
  const cx = f.x1 - 8 * s * dirX, cy = f.y1 + 4 * s;
  // góc quét: từ trên-sau xuống dưới-trước (pixelfx: quất trong 2 khung ≈ 0,07 s, rồi kéo đuôi)
  const a0 = -2.5, a1 = 0.75, SWING = 0.09;
  const head = easeOut(t / SWING);
  const fade = 1 - smooth(0.12, 0.75, t);
  const tail = smooth(0.06, 0.5, t); // đuôi đuổi theo đầu → nét co lại
  const aH = a0 + (a1 - a0) * head, aT = a0 + (a1 - a0) * Math.min(head, tail * 0.95);
  if (aH - aT > 0.02 && fade > 0) {
    const pts: [number, number][] = [];
    const N = 28;
    for (let i = 0; i <= N; i++) {
      const a = aT + (aH - aT) * (i / N);
      pts.push([cx + Math.cos(a) * R * dirX, cy + Math.sin(a) * R * 0.78]);
    }
    // vệt loãng rộng phía sau + nét đậm sắc phía trước (giống "echo" + lưỡi chính)
    brush(ctx, pts, (u) => 20 * s * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.8, WASH, 0.28 * fade, f.seed + 1, 0.4);
    brush(ctx, pts, (u) => 9 * s * Math.sin(Math.PI * u) ** 0.6 * (0.35 + 0.65 * u), INK, 0.92 * fade, f.seed, t > 0.18 ? 0.8 : 0);
  }
  // điểm chu sa ở mũi lưỡi lúc vừa quất xong (glint)
  const g = smooth(0.05, 0.1, t) * (1 - smooth(0.16, 0.32, t));
  if (g > 0) {
    const tx = cx + Math.cos(a1) * R * dirX, ty = cy + Math.sin(a1) * R * 0.78;
    ctx.fillStyle = `rgba(${RED},${0.9 * g})`;
    ctx.beginPath();
    ctx.arc(tx, ty, 3.6 * s * (0.6 + 0.4 * g), 0, Math.PI * 2);
    ctx.fill();
  }
  // văng mực theo hướng quất
  splatter(ctx, f.x1, f.y1, t - 0.07, 12, 210 * s, s, f.seed + 3, dirX > 0 ? 0.3 : Math.PI - 0.3, 1.6, 0.55);
}

// ── vuốt: ba vết cào so le (đòn của dã thú) ──
function drawVuot(ctx: CanvasRenderingContext2D, f: InkFx, t: number) {
  const s = f.scale, dirX = f.x1 >= f.x0 ? 1 : -1;
  for (let k = 0; k < 3; k++) {
    const tk = t - k * 0.045;
    if (tk <= 0) continue;
    const draw = easeOut(tk / 0.11), fade = 1 - smooth(0.2, 0.7, tk);
    if (fade <= 0) continue;
    const off = (k - 1) * 13 * s;
    const xs = f.x1 - 26 * s * dirX + off * 0.5 * dirX, ys = f.y1 - 34 * s + off;
    const xe = f.x1 + 24 * s * dirX + off * 0.5 * dirX, ye = f.y1 + 22 * s + off;
    const pts: [number, number][] = [];
    const N = 14;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * draw, bow = Math.sin(Math.PI * u) * 7 * s;
      pts.push([xs + (xe - xs) * u - bow * dirX * 0.4, ys + (ye - ys) * u + bow * 0.3]);
    }
    brush(ctx, pts, (u) => 6.5 * s * Math.sin(Math.PI * u) ** 0.5, INK, 0.9 * fade, f.seed + k * 17, tk > 0.25 ? 0.7 : 0);
  }
  splatter(ctx, f.x1, f.y1, t - 0.1, 9, 150 * s, s * 0.85, f.seed + 5, dirX > 0 ? -0.4 : Math.PI + 0.4, 1.8, 0.5);
}

/** Tia sét ziczac từ trên trời xuống mục tiêu (cố định theo seed) */
function bolt(f: InkFx, top: number, gy: number, shift: number): [number, number][] {
  const s = f.scale, pts: [number, number][] = [];
  const N = 11;
  for (let i = 0; i <= N; i++) {
    const u = i / N, y = top + (gy - top) * u;
    const j = i === 0 || i === N ? 0 : (rnd(f.seed, i) - 0.5) * 34 * s * Math.sin(Math.PI * u);
    pts.push([f.x1 + j + shift * Math.sin(Math.PI * u) + (i === 0 ? 14 * s : 0), y]);
  }
  return pts;
}

// ── sét: tụ ấn, trời tối, ba nhát nhấp nháy, nứt đất, vết cháy ──
const STROKES = [{ t: 0.32, k: 1 }, { t: 0.46, k: 0.8 }, { t: 0.58, k: 0.55 }];
const FLICK = [1, 0.72, 0.3, 0.95, 0.5, 0.8, 0.22];
function drawSet(ctx: CanvasRenderingContext2D, f: InkFx, t: number, W: number, H: number) {
  const s = f.scale, gy = f.y1 + 46 * s, top = -10;
  // trời tối lại lúc tụ, sáng dần sau nhát cuối
  const dark = smooth(0, 0.3, t) * (1 - smooth(0.7, 1.2, t));
  if (dark > 0) { ctx.fillStyle = `rgba(${INK},${0.16 * dark})`; ctx.fillRect(0, 0, W, H); }
  // ấn tụ dưới đất: vòng mực mảnh vẽ dần (đường tròn dẹt)
  const ring = smooth(0, 0.3, t) * (1 - smooth(0.45, 0.8, t));
  if (ring > 0) {
    ctx.strokeStyle = `rgba(${INK},${0.7 * ring})`;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(f.x1, gy, 34 * s, 8 * s, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * smooth(0, 0.3, t));
    ctx.stroke();
    ctx.fillStyle = `rgba(${RED},${0.8 * ring})`;
    ctx.beginPath();
    ctx.arc(f.x1, gy, 2.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // ba nhát sét, mỗi nhát nhấp nháy theo bảng FLICK (30 khung/giây như pixelfx)
  for (let i = 0; i < STROKES.length; i++) {
    const st = STROKES[i], a = t - st.t;
    if (a < 0) continue;
    const lv = (FLICK[Math.floor(a * 30)] ?? 0) * st.k;
    if (lv <= 0) continue;
    const pts = bolt(f, top, gy, i * 3 * s);
    brush(ctx, pts, (u) => (3 + 7 * u) * s * (0.6 + 0.4 * lv), INK, 0.95 * lv, f.seed + i, 0);
    brush(ctx, pts, (u) => (1 + 2 * u) * s, RED, 0.75 * lv, f.seed + i + 9, 0);
    // nhánh rẽ
    const b = pts[4 + i], c = pts[6 + i] ?? pts[pts.length - 2];
    const br: [number, number][] = [b, [b[0] - 18 * s, b[1] + 16 * s], [b[0] - 30 * s, b[1] + 40 * s]];
    const br2: [number, number][] = [c, [c[0] + 20 * s, c[1] + 10 * s], [c[0] + 26 * s, c[1] + 34 * s]];
    brush(ctx, br, (u) => 3 * s * (1 - u), INK, 0.7 * lv, f.seed + 30 + i, 0);
    brush(ctx, br2, (u) => 2.6 * s * (1 - u), INK, 0.6 * lv, f.seed + 40 + i, 0);
  }
  if (t >= STROKES[0].t) {
    const a = t - STROKES[0].t;
    // nứt đất: các vết mực tỏa ra từ điểm sét đánh
    const crack = easeOut(a / 0.15) * (1 - smooth(0.4, 0.85, a));
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + rnd(f.seed, k + 70), len = (18 + 22 * rnd(f.seed, k + 80)) * s * crack;
      const p0: [number, number] = [f.x1, gy];
      const p1: [number, number] = [f.x1 + Math.cos(ang) * len * 0.5, gy + Math.sin(ang) * len * 0.12];
      const p2: [number, number] = [f.x1 + Math.cos(ang) * len, gy + Math.sin(ang) * len * 0.22];
      brush(ctx, [p0, p1, p2], (u) => 2.2 * s * (1 - u), INK, 0.8 * crack, f.seed + 60 + k, 0);
    }
    // vết cháy loang rồi nhạt dần
    blot(ctx, f.x1, gy, 30 * s * easeOut(a / 0.2), 7 * s, WASH, 0.45 * (1 - smooth(0.35, 0.9, a)), f.seed + 90);
    splatter(ctx, f.x1, gy - 4 * s, a, 14, 230 * s, s, f.seed + 7, -Math.PI / 2, 2.2, 0.6);
  }
}

// ── nước: dòng nước võng từ người ra chiêu tới mục tiêu ──
function drawNuoc(ctx: CanvasRenderingContext2D, f: InkFx, t: number) {
  const s = f.scale, dx = f.x1 - f.x0, dy = f.y1 - f.y0;
  const SHOOT = 0.32, CUT = 0.55, END = INK_FX_DUR.nuoc;
  const head = easeOut(t / SHOOT), tailU = smooth(CUT, END - 0.1, t);
  const sag = 26 * s; // võng theo trọng lực (pixelfx: drop = (x/L)^2 × 9)
  const at = (u: number): [number, number] => [f.x0 + dx * u, f.y0 + dy * u + sag * u * u - sag * 0.6 * u];
  if (head > tailU + 0.02) {
    const pts: [number, number][] = [];
    const N = 30;
    for (let i = 0; i <= N; i++) pts.push(at(tailU + (head - tailU) * (i / N)));
    // dày dần về cuối (pixelfx: thick = 2,6 + 5,4 × (x/L)^1,1)
    const w = (u: number) => (2.6 + 7 * Math.pow(tailU + (head - tailU) * u, 1.1)) * s;
    const fade = 1 - smooth(0.7, END, t);
    brush(ctx, pts, (u) => w(u) * 2.1, WASH, 0.3 * fade, f.seed + 2, 0.25);
    brush(ctx, pts, w, INK, 0.55 * fade, f.seed, t > CUT ? 0.45 : 0);
    // gợn trắng chạy dọc dòng (streak): nét giấy xen giữa
    const ph = (t * 3) % 1;
    const sp: [number, number][] = [];
    for (let i = 0; i <= 8; i++) sp.push(at(tailU + (head - tailU) * clamp(ph + i * 0.03)));
    brush(ctx, sp, () => 1.4 * s, "236,228,212", 0.7 * fade, f.seed + 5, 0);
  }
  // đầu dòng đứt thành giọt khi chạm đích
  if (t > SHOOT * 0.8) {
    const a = t - SHOOT * 0.8;
    const dir = Math.atan2(-1, dx >= 0 ? -1 : 1);
    splatter(ctx, f.x1, f.y1 + 6 * s, a, 16, 200 * s, s, f.seed + 11, dir, 1.9, 0.6);
    blot(ctx, f.x1, f.y1 + 48 * s, 26 * s * easeOut(a / 0.3), 5 * s, WASH, 0.35 * (1 - smooth(0.3, 0.68, a)), f.seed + 12);
  }
}

/** Vẽ hiệu ứng ở thời điểm `now` (ms). Trả false khi đã hết để bên gọi bỏ ra khỏi danh sách. */
export function drawInkFx(ctx: CanvasRenderingContext2D, f: InkFx, now: number): boolean {
  const t = (now - f.start) / 1000;
  if (t < 0) return true;
  if (t > INK_FX_DUR[f.kind]) return false;
  const { width: W, height: H } = ctx.canvas;
  ctx.save();
  if (f.kind === "chem") drawChem(ctx, f, t);
  else if (f.kind === "vuot") drawVuot(ctx, f, t);
  else if (f.kind === "set") drawSet(ctx, f, t, W, H);
  else drawNuoc(ctx, f, t);
  ctx.restore();
  return true;
}

/** Lưu phái → kiểu hiệu ứng nét mực (null: dùng hiệu ứng cũ) */
export function inkFxOfPath(path: string | null | undefined): InkFxKind | null {
  if (path === "loi") return "set";
  if (path === "thuy") return "nuoc";
  if (path === "kim" || path === "luc" || path === "cot" || path === "kiem" || path === "dao" || path === "phong" || path === "binh") return "chem";
  return null;
}
