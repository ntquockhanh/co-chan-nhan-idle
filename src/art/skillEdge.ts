/**
 * Nhát chém, vuốt, nguyệt nhận của sân bàn cờ: vẽ bằng nét vector nên mép luôn sắc ở mọi cỡ màn hình. Lưỡi: mép trắng gắt, viền mực, thân mỏng dần. Trúng thì có đường cắt mảnh xẻ cảnh làm đôi (Stage.slice).
 * Hình theo Saga of Gu (chương ghi cạnh từng mục); cỡ, nhịp, độ nghiêng TỰ CHẾ.
 */
import type { MotifCast, MotifStage } from "./skillMotif";
import { art, META } from "./motifSheet";

interface P { x: number; y: number }
/** nghieng: chém mấy nhát · doi: hai đao cùng lúc · bang: lưỡi băng cầm tay · thac: đao khí đen đổ như thác · loe: chỉ một ánh đao · loan: chém dồn dập */
interface Style { n?: number; twin?: boolean; ice?: boolean; fall?: boolean; flash?: boolean; storm?: boolean; curve?: number; bleed?: boolean; spin?: boolean }
const STYLE: Record<string, Style> = {
  "Băng Nhận": { n: 1, ice: true },                 // ch. 140: hơi lạnh kết thành lưỡi băng dài hai mét
  "Băng Phong": { n: 2, twin: true, ice: true },    // ch. 299: tách hai tay thành song băng nhận
  "Đao Quang": { twin: true },                      // ch. 265: hai đại đao ánh sáng trong tay
  "Thủ Đao": { n: 3 },                              // ch. 298: hai tay chém xoay như cối gió
  "Liên Trảm": { n: 4 },                            // ch. 362: bóng đao loé liên tiếp
  "Tốc Chiến Phong": { n: 9, storm: true },         // ch. 362: tay nhanh như gió, bóng đao dồn dập
  "Đan Đao": { flash: true },                       // ch. 519: hình dạng chỉ là một ánh đao
  "Đao Mang": { n: 5, fall: true },                 // ch. 300: đao khí đen nhạt chém xuống như thác tối
  "Nguyệt Toàn": { curve: 1.5 },                    // ch. 104: nguyệt nhận xanh lục bay đường cong
  "Huyết Nguyệt": { bleed: true },                  // ch. 159: vết thương chảy máu không cầm
  "Nguyệt Luân": { spin: true }, "Mãn Nguyệt Hộ Thể": { spin: true },
};
const { sin, cos, PI, min, max, atan2, hypot } = Math, TAU = PI * 2, clamp = (v: number) => min(1, max(0, v)), out3 = (k: number) => 1 - (1 - clamp(k)) ** 3;
const rnd = (n: number) => { const v = sin(n * 73.3 + 1.7) * 43758.5453; return v - Math.floor(v); };
const INK = "16, 20, 30";
const mixWhite = (rgb: string, k: number) => rgb.split(",").map((v) => Math.round(+v + (255 - +v) * k)).join(", "), dim = (rgb: string, k: number) => rgb.split(",").map((v) => Math.round(+v * k)).join(", ");
const luma = (rgb: string) => { const [r, g, b] = rgb.split(",").map(Number); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

/** Lưỡi trăng, bụng cong về +x, mép lưỡi đi qua gốc toạ độ */
function crescent(g: CanvasRenderingContext2D, len: number, w: number, rgb: string, a: number, bend = 0.3) {
  const h = len / 2, sag = len * bend, shape = (inner: number, k = 1) => { g.beginPath(); g.moveTo(-sag, -h * k); g.quadraticCurveTo(sag, 0, -sag, h * k); g.quadraticCurveTo(sag - inner * 2, 0, -sag, -h * k); g.closePath(); }, dark = luma(rgb) < 0.4;
  g.save(); g.globalAlpha *= clamp(a); g.save(); g.translate(1.6, 0); g.fillStyle = `rgba(${INK}, .5)`; shape(w * 0.55 + 4, 1.015); g.fill(); g.restore();
  const q = g.createLinearGradient(0, 0, -w - sag * 0.35, 0); q.addColorStop(0, dark ? `rgb(${dim(rgb, 0.5)})` : "#ffffff"); q.addColorStop(0.2, `rgba(${dark ? rgb : mixWhite(rgb, 0.55)}, 1)`); q.addColorStop(0.55, `rgba(${rgb}, .88)`); q.addColorStop(1, `rgba(${dim(rgb, 0.7)}, .12)`); g.fillStyle = q; shape(w); g.fill();
  g.lineCap = "round"; for (let i = 1; i < 6; i++) { g.strokeStyle = i % 2 ? `rgba(255, 255, 255, ${0.6 - i * 0.08})` : `rgba(${dim(rgb, 0.35)}, .4)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-sag * (1 - i * 0.05), -h * (0.95 - i * 0.07)); g.quadraticCurveTo(sag - w * 0.36 * i, 0, -sag * (1 - i * 0.04), h * (0.95 - i * 0.05)); g.stroke(); } // thớ sáng chạy dọc lưỡi
  g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.beginPath(); g.moveTo(-sag, -h); g.quadraticCurveTo(sag, 0, -sag, h); g.stroke(); g.restore();
}
/** Đường thẳng nhọn hai đầu, từ x0 tới x1 trên trục x, nửa bề dày h */
function needle(g: CanvasRenderingContext2D, x0: number, x1: number, h: number, bow = 0) { const m = (x0 + x1) / 2; g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(m, bow - h, x1, 0); g.quadraticCurveTo(m, bow + h, x0, 0); g.fill(); }
function sharp(g: CanvasRenderingContext2D, x0: number, x1: number, h: number, rgb: string, a: number, bow = 0) { for (const [k, c, o] of [[1.9, INK, 0.55], [1.25, rgb, 0.95], [0.5, luma(rgb) < 0.4 ? mixWhite(rgb, 0.75) : "255, 255, 255", 1]] as const) { g.fillStyle = `rgba(${c}, ${o * a})`; needle(g, x0, x1, h * k, bow); } }

/** Chém nhiều nhát thì tay quét ngang, bổ xuống thay nhau theo nhịp nhát chém */
function flurry(S: Pick<MotifStage, "pose">, n: number, first: number, step: number) { if (n < 2) return; const every = Math.ceil(110 / step); for (let i = 0; i < n; i += every) S.pose(first + i * step, every * step + (i + every >= n ? 340 : 0), (i / every) % 2 ? "bo" : "chem"); }
export function castEdge(q: MotifCast, S: MotifStage) {
  const { form: F, rgb, hand, to, big, lite, unit: U } = q, name = (q.name ?? "").replace(/ Cổ$/, ""), T = STYLE[name] ?? {}, s = F?.s ?? 1.6, v = (F?.v ?? "").split(" "), body = { x: to.x, y: to.y - 24 };
  const dx = body.x - q.from.x, dy = to.y - q.from.y, aim = hypot(dx, dy) < 4 ? 0 : atan2(body.y - hand.y, body.x - hand.x), dir = { x: cos(aim), y: sin(aim) }, side = cos(aim) < 0 ? -1 : 1;
  const sparks = (p: P, a: number, wait: number, n: number, sp = 520) => S.at(wait, () => { for (let i = 0; i < (lite ? n / 2 : n); i++) { const b = a + (i % 2 ? PI : 0) + (Math.random() - 0.5) * 0.35, z = sp * (0.35 + Math.random() * 0.65); S.bit({ x: p.x, y: p.y, vx: cos(b) * z, vy: sin(b) * z, life: 0.16 + Math.random() * 0.24, r: 2.4, rgb: i % 3 ? mixWhite(rgb, 0.6) : "255, 255, 255", shape: "tia" }); } });
  /** Vết cắt: hiện hết cỡ gần như tức thì, khựng một nhịp rồi khép lại thành sợi chỉ; cảnh hai bên lệch nhau */
  const cut = (p: P, a: number, L: number, wait: number, strong: boolean) => {
    const life = strong ? 620 : 340, h0 = strong ? 5.2 : 3; S.add(wait, life, (g, k) => { const open = clamp((k * life) / 38), h = k * life < 95 ? h0 : h0 * (1 - out3((k * life - 95) / (life - 95))) + 0.35, f = 1 - clamp((k - 0.55) / 0.45); g.save(); g.translate(p.x, p.y); g.rotate(a); if (strong) S.glow(g, 0, 0, L * 0.25 * (1 - k), rgb, 0.5 * (1 - k)); sharp(g, -L * 0.5, -L * 0.5 + L * open, h, rgb, f); g.restore(); });
    S.slice(p, a, wait + 50, strong ? 9 : 4); sparks(p, a, wait + 30, strong ? 26 : 10);
    if (strong) S.add(wait + 40, 1000, (g, k) => { g.save(); g.translate(p.x, to.y + 3); g.scale(1, q.squash); g.rotate(atan2(sin(a) / q.squash, cos(a))); g.globalAlpha = 1 - clamp((k - 0.5) * 2); g.fillStyle = "rgba(20, 15, 14, .75)"; needle(g, -L * 0.3, L * 0.3, 7); g.fillStyle = `rgba(${mixWhite(rgb, 0.3)}, ${1 - clamp(k * 2)})`; needle(g, -L * 0.29, L * 0.29, 3); g.restore(); }, -1); // rãnh chém trên đất
  };
  /** Vung đao: lưỡi quét một cung quanh `c`, vệt sau lưỡi mỏng dần rồi còn lại mỗi mép sáng */
  const swing = (c: P, R: number, a0: number, a1: number, wait: number, wide: number, ice = false) => {
    const life = 400, sweep = 0.24, dark = luma(rgb) < 0.4; S.add(wait, life, (g, k) => {
      const head = a0 + (a1 - a0) * out3(k / sweep), old = clamp((k - sweep) / (1 - sweep)), w = wide * (1 - out3(old * 1.5)), N = 26, at = (f: number) => a0 + (head - a0) * f, way = Math.sign(a1 - a0), f = 1 - old ** 2; g.save(); g.translate(c.x, c.y);
      const blade = (more: number, off: number) => { g.beginPath(); for (let i = 0; i <= N; i++) { const b = at(i / N); g.lineTo(cos(b) * (R + off), sin(b) * (R + off)); } for (let i = N; i >= 0; i--) { const b = at(i / N), z = R - (w * more) * sin(PI * (i / N) ** 1.5) - 0.3; g.lineTo(cos(b) * z, sin(b) * z); } g.fill(); };
      g.fillStyle = `rgba(${INK}, ${0.5 * f})`; blade(0.55, 2.4); const G = g.createRadialGradient(0, 0, max(1, R - w - 1), 0, 0, R); G.addColorStop(0, `rgba(${rgb}, 0)`); G.addColorStop(0.55, `rgba(${rgb}, ${0.75 * f})`); G.addColorStop(0.86, `rgba(${dark ? dim(rgb, 0.6) : mixWhite(rgb, 0.6)}, ${f})`); G.addColorStop(1, `rgba(255, 255, 255, ${f})`); g.fillStyle = G; blade(1, 0);
      for (let i = 0; i < (lite ? 4 : 9); i++) { const r = R - wide * (0.12 + 0.85 * rnd(i)), b0 = at(0.15 + 0.5 * rnd(i + 5)), b1 = at(min(1, 0.7 + 0.3 * rnd(i + 9))); g.strokeStyle = `rgba(${i % 3 ? "255, 255, 255" : dim(rgb, 0.4)}, ${0.55 * f * (1 - old)})`; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, r, b0, b1, way < 0); g.stroke(); } // sợi gió tước ra sau lưỡi
      g.strokeStyle = `rgba(255, 255, 255, ${f})`; g.lineWidth = 2.3 * (1 - old) + 0.4; g.beginPath(); g.arc(0, 0, R, a0 + (head - a0) * 0.08, head, way < 0); g.stroke();
      if (ice && old < 0.7) { const el = art("bangtien", "#c9f1ff"), [, , , , ax] = META.bangtien; if (el) { g.save(); g.rotate(head); g.globalAlpha = 1 - old; const kk = (R * 0.92) / ax; g.drawImage(el, R - el.width * kk + 6, -el.height * kk * 0.5, el.width * kk, el.height * kk); g.restore(); } } // lưỡi băng cầm trong tay
      if (k < sweep * 1.6) S.glow(g, cos(head) * R, sin(head) * R, 26, "255, 255, 255", 0.9 * (1 - k / (sweep * 1.6))); g.restore();
    });
  };
  /** Lưỡi trăng bay thẳng qua đích rồi mới tan */
  const fly = (wait: number, len: number, off: number, tilt: number, from: P, goal: P, spin = false) => {
    const a = atan2(goal.y - from.y, goal.x - from.x), D = hypot(goal.x - from.x, goal.y - from.y), over = U * (big ? 2.4 : 1.5), ms = q.near ? 110 : 185, all = ms * (1 + over / max(D, U)), L = D + over, w = len * 0.17; S.add(wait, all, (g, k) => {
      const x = L * k, u = clamp(x / max(1, D)), y = sin(PI * u) * off, slope = u < 1 ? atan2((PI / max(D, 1)) * cos(PI * u) * off, 1) : -atan2(PI * off / max(D, 1), 1), gone = clamp((x - D) / over), z = (0.5 + 0.5 * out3(k * 4)); g.save(); g.translate(from.x, from.y); g.rotate(a);
      for (let i = 0; i < (lite ? 3 : 7); i++) { const o = (rnd(i + 2) - 0.5) * len * 0.8, back = L * (0.12 + 0.3 * rnd(i + 8)); g.save(); g.translate(0, y + o); g.fillStyle = `rgba(${i % 3 ? "255, 255, 255" : INK}, ${0.55 * (1 - gone)})`; needle(g, max(0, x - back), x - len * 0.1, 0.9); g.restore(); } // sợi gió bị rạch
      for (let j = lite ? 1 : 4; j >= 0; j--) { const X = x - j * len * 0.16; if (X < 0) continue; g.save(); g.translate(X, sin(PI * clamp(X / max(1, D))) * off); g.rotate(slope + tilt + (spin ? k * 9 : 0)); const f = (j ? 0.2 / j : 1) * (1 - gone ** 2); crescent(g, len * z * (1 + gone * 0.25), w * (1 - gone * 0.7), rgb, f); if (spin) { g.rotate(PI); g.translate(len * 0.3, 0); crescent(g, len * z, w, rgb, f); } g.restore(); }
      S.glow(g, x, y, len * 0.6, rgb, 0.45 * (1 - gone)); g.restore();
    });
    const t = wait + (all * D) / L; return t;
  };

  if (F?.f === "nguyet") {
    const n = max(1, F.n ?? 1), len = U * (0.75 + 0.72 * s) * (big ? 1.2 : 1), bend = (T.curve ?? 0) * U; // cỡ theo truyện: bàn tay, gấp đôi, rồi gần nửa người
    flurry(S, n, 10, 95); for (let i = 0; i < n; i++) { const t = fly(30 + i * 95, len * (n > 2 ? 0.8 : 1), bend * -side || (n > 1 ? (i % 2 ? 1 : -1) * U * 0.3 : 0), n > 1 ? (i % 2 ? 0.28 : -0.28) : 0, hand, body, T.spin), last = i === n - 1; S.hit(body, t, last); cut(body, aim + (n > 1 ? (i % 2 ? 0.3 : -0.3) : 0), len * (last ? 2.3 : 1.6), t, last && (big || s > 1.6)); }
    if (T.bleed) S.at(320, () => { for (let i = 0; i < 26; i++) S.bit({ x: body.x + (Math.random() - 0.5) * 20, y: body.y, vx: dir.x * 160 * Math.random() + (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 120, g: 640, life: 0.7 + Math.random() * 0.5, r: 3.4, rgb: "170, 12, 22" }); });
    if (v.includes("bang")) S.at(300, () => { for (let i = 0; i < 18; i++) { const b = Math.random() * TAU; S.bit({ x: body.x, y: body.y, vx: cos(b) * 220, vy: sin(b) * 160 - 90, g: i % 3 ? 640 : 0, life: 0.8, r: i % 3 ? 6 : 20, rgb: "226, 244, 255", shape: i % 3 ? "manh" : "khoi" }); } });
    return;
  }
  if (F?.f === "tien") { // phi đao, đao khí: mỗi lưỡi là một vệt nhọn lao dọc đường bay
    const n = min(F.n ?? 5, lite ? 5 : 9); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 11, from = { x: hand.x - dir.y * o * 1.6, y: hand.y + dir.x * o * 1.6 }, goal = { x: body.x - dir.y * o * 0.7, y: body.y + dir.x * o * 0.7 }, a = atan2(goal.y - from.y, goal.x - from.x), D = hypot(goal.x - from.x, goal.y - from.y), t = 20 + i * 48, ms = 150; S.add(t, ms * 1.5, (g, k) => { const x = D * k * 1.5, f = 1 - clamp((k - 0.67) * 3); g.save(); g.translate(from.x, from.y); g.rotate(a); g.fillStyle = `rgba(${mixWhite(rgb, 0.5)}, ${0.5 * f})`; needle(g, max(0, x - 120), x, 1.2); sharp(g, x - 52, x + 6, 5.5, rgb, f, -3); g.restore(); }); S.hit(goal, t + ms, i === n - 1); if (i % 2 === 0) cut(goal, a + 0.2, U * 1.4, t + ms, false); }
    return;
  }
  if (T.flash) { // Đan Đao: trời tối sầm, một ánh đao kéo suốt sân, im một nhịp rồi mới tách
    S.dusk(0.72, 900); const a = aim + side * 0.09; cut(body, a, U * 15, 170, true); S.hit(body, 330, true); S.slice(body, a, 330, 16); for (let i = -4; i <= 4; i++) sparks({ x: body.x + cos(a) * i * U * 1.1, y: body.y + sin(a) * i * U * 1.1 }, a, 330 + Math.abs(i) * 14, 6, 340); return;
  }
  const R = U * (1.05 + 0.42 * s) * (big ? 1.12 : 1), wide = R * 0.42, n = T.n ?? max(1, F?.n ?? 1), step = T.storm ? 62 : T.fall ? 80 : 125;
  const arcs = (a: number, sg: number, wait: number, r = R) => { const c = q.near ? { x: q.from.x, y: q.from.y - 28 } : { x: body.x - cos(a) * r * 0.86, y: body.y - sin(a) * r * 0.86 }; swing(c, r, a - sg * 1.35, a + sg * 1.0, wait, wide * (r / R), T.ice); };
  if (T.twin) { arcs(aim - 0.32, 1, 20); arcs(aim + 0.32, -1, 20); S.hit(body, 90, true); cut(body, aim + PI / 2 - 0.55, R * 2.3, 90, true); cut(body, aim + PI / 2 + 0.55, R * 2.3, 120, true); if (n > 1) { arcs(aim, 1, 300, R * 1.12); S.hit(body, 370, true); } }
  else flurry(S, n, 0, step); if (!T.twin) for (let i = 0; i < (lite ? min(n, 6) : n); i++) {
    const last = i === n - 1, sg = i % 2 ? -1 : 1, tilt = T.fall ? 0 : n > 1 ? (rnd(i + 3) - 0.5) * (T.storm ? 1.9 : 1.1) : 0, t = 20 + i * step;
    if (T.fall) { const x = body.x + (i - (n - 1) / 2) * 17; S.add(t, 420, (g, k) => { const h = out3(k * 3), f = 1 - clamp((k - 0.4) / 0.6); g.save(); g.translate(x, body.y - 150); g.rotate(PI / 2 - side * 0.16); sharp(g, 0, 210 * h, 9 * f + 0.6, rgb, f, side * 10); g.restore(); }); S.hit({ x, y: body.y }, t + 90, last); if (last) cut(body, PI / 2 - side * 0.16, U * 4, t + 90, true); continue; } // đao khí đen trút từ trên xuống
    arcs(aim + tilt, sg * side, t, last ? R * 1.1 : R * (0.85 + 0.2 * rnd(i))); S.hit(body, t + 70, last); cut(body, aim + tilt + PI / 2 - sg * side * 0.5, R * (last ? 2.6 : 1.7), t + 70, last);
  }
  if (T.ice) S.at(180, () => { for (let i = 0; i < 20; i++) { const b = aim + (Math.random() - 0.5) * 2; S.bit({ x: body.x, y: body.y, vx: cos(b) * 320 * Math.random(), vy: sin(b) * 220 - 130 * Math.random(), g: 700, life: 0.7, r: 6, rgb: "210, 240, 255", shape: "manh" }); } });
}

/** Vuốt: các ngón cào song song theo đúng hướng đánh. Hỏa Trảo ba ngón như vuốt ưng, bọc lửa (ch. 313); U Quỷ Trảo là bóng vuốt xanh khổng lồ chụp từ trên xuống, để lại hố (ch. 446) */
export function castClaw(q: MotifCast, S: MotifStage) {
  const { form: F, rgb, hand, to, big, lite, unit: U } = q, v = (F?.v ?? "").split(" "), sky = v.includes("troi"), fire = v.includes("lua"), s = F?.s ?? 1.8, body = { x: to.x, y: to.y - 22 }, aim = atan2(body.y - hand.y, body.x - hand.x), side = cos(aim) < 0 ? -1 : 1, a = sky ? PI / 2 - side * 0.5 : aim, m = fire ? 3 : 4, L = U * (sky ? 5.2 : 1.3 + 0.75 * s) * (fire ? 1.35 : 1) * (big && !sky ? 1.2 : 1), gap = L * (sky ? 0.14 : 0.13), lead = sky ? 120 : 20;
  if (sky) S.dusk(0.55, 1200);
  for (let i = 0; i < m; i++) { const o = (i - (m - 1) / 2) * gap, long = L * (1 - Math.abs(i - (m - 1) / 2) * 0.09), t = lead + i * 16, life = sky ? 760 : 520; S.add(t, life, (g, k) => {
    const h = out3((k * life) / (sky ? 170 : 105)), old = clamp((k * life - 170) / (life - 170)), w = L * 0.032 * (1 - old * 0.9) + 0.5, f = 1 - old ** 1.6; g.save(); g.translate(body.x - sin(a) * o, body.y + cos(a) * o); g.rotate(a); g.translate(-long * 0.56 + old * 6, 0); const bow = -side * L * 0.07;
    S.glow(g, long * h * 0.9, 0, L * 0.12, rgb, 0.7 * (1 - old)); sharp(g, 0, long * h, w, rgb, f, bow); if (old < 0.5 && h < 0.98) S.glow(g, long * h, 0, 16, "255, 255, 255", 1); g.restore(); });
    if (fire || v.includes("hon")) S.at(t + 40, () => { for (let j = 0; j < (lite ? 5 : 11); j++) { const u = j / 11 - 0.5; S.bit({ x: body.x - sin(a) * o + cos(a) * long * u, y: body.y + cos(a) * o + sin(a) * long * u, vx: cos(a) * 90, vy: -50 - Math.random() * 90, life: 0.4 + Math.random() * 0.4, r: 9 + Math.random() * 9, rgb: fire ? (j % 2 ? "255, 110, 24" : "255, 196, 70") : rgb, shape: "khoi" }); } }); }
  const hit = lead + 90; S.hit(body, hit, true); S.slice(body, a, hit, big ? 9 : 5); S.at(hit, () => { for (let i = 0; i < 18; i++) { const b = a + (Math.random() - 0.5) * 0.7, z = 200 + Math.random() * 380; S.bit({ x: body.x, y: body.y, vx: cos(b) * z, vy: sin(b) * z, life: 0.3, r: 2.6, rgb: i % 2 ? "255, 255, 255" : rgb, shape: "tia" }); } });
  if (sky) { S.quake({ x: to.x, y: to.y }, hit, U * 3); S.add(hit, 1500, (g, k) => { g.save(); g.translate(to.x, to.y + 2); g.scale(1, q.squash * 0.9); g.globalAlpha = 1 - clamp((k - 0.6) / 0.4); const z = U * 1.5 * out3(k * 8), c = g.createRadialGradient(0, 0, 0, 0, 0, z); c.addColorStop(0, "rgba(12, 14, 12, .92)"); c.addColorStop(0.72, "rgba(30, 32, 26, .8)"); c.addColorStop(0.9, `rgba(${rgb}, .45)`); c.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 28; i++) { const b = (i / 28) * TAU, r = z * (0.86 + 0.14 * rnd(i % 28)); g.lineTo(cos(b) * r, sin(b) * r); } g.fill(); g.restore(); }, -1); } // hố sâu
}
