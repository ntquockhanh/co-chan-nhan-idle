/**
 * Chiêu nước, hơi lạnh của sân bàn cờ: dòng chảy vẽ bằng nhiều sợi nước uốn theo đường đi nên luôn chảy đúng hướng đánh, đầu dòng là cả bức tường sóng.
 * Hình theo Saga of Gu (chương ghi cạnh từng mục); cỡ và nhịp TỰ CHẾ.
 */
import type { MotifCast, MotifStage } from "./skillMotif";
import { art, META } from "./motifSheet";

interface P { x: number; y: number }
const { sin, cos, PI, min, max, atan2, hypot } = Math, TAU = PI * 2, clamp = (v: number) => min(1, max(0, v)), out3 = (k: number) => 1 - (1 - clamp(k)) ** 3, smooth = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c); };
const rnd = (n: number) => { const v = sin(n * 57.9 + 4.3) * 43758.5453; return v - Math.floor(v); };
const mix = (rgb: string, k: number) => rgb.split(",").map((v) => Math.round(+v + (255 - +v) * k)).join(", "), dim = (rgb: string, k: number) => rgb.split(",").map((v) => Math.round(+v * k)).join(", ");

export function castTide(q: MotifCast, S: MotifStage) {
  const { form: F, rgb, hand, to, big, lite, unit: U } = q, v = (F?.v ?? "").split(" "), s = F?.s ?? 1, SQ = q.squash;
  const gx = to.x - q.from.x, gy = (to.y - q.from.y) / SQ, D = max(1, hypot(gx, gy)), d = D < 4 ? { x: 1, y: 0 } : { x: gx / D, y: gy / D }, side = d.x < -0.01 ? -1 : 1, body = { x: to.x, y: to.y - 22 };
  /** Điểm trên mặt đất: đi `a` dọc hướng đánh, lệch `b` sang bên */
  const ground = (a: number, b: number): P => ({ x: q.from.x + d.x * a - d.y * b, y: q.from.y + (d.y * a + d.x * b) * SQ });
  /** Dòng chảy dọc theo `path` (u: 0..1 dọc dòng, o: -1..1 ngang dòng). Đầu dòng tới đích ở `reach`, đuôi rút hết ở cuối */
  const flow = (path: (u: number, o: number) => P, wait: number, life: number, reach: number, deep: string, mid: string, y?: number, glowing = false, thick = 1) => {
    const N = lite ? 16 : 44, STEPS = 30; S.add(wait, life, (g, k) => {
      const head = smooth(k / reach) , tail = smooth((k - 0.5) / 0.5), t = k * life, fade = 1 - clamp((k - 0.82) / 0.18); if (head - tail < 0.01) return; g.save(); g.lineJoin = g.lineCap = "round"; const at = (u: number, o: number) => path(u, o * (0.55 + 0.45 * sin(PI * min(1, u * 1.1 + 0.12))));
      // lòng dòng: nhiều lớp lồng nhau, ngoài sâu trong sáng, hai đầu thon lại nên không thấy mép cắt
      const taper = (u: number) => min(1, (head - u) / 0.14 + 0.05) ** 0.6 * min(1, (u - tail) / 0.1 + 0.25), layers: [number, string, number][] = glowing ? [[1.12, deep, 0.28], [0.9, deep, 0.4], [0.66, mid, 0.5], [0.42, mix(mid, 0.6), 0.6], [0.2, "255, 255, 255", 0.75]] : [[1.1, dim(deep, 0.6), 0.34], [1, deep, 0.62], [0.78, mix(deep, 0.12), 0.45], [0.52, mid, 0.4], [0.26, mix(mid, 0.5), 0.34]];
      for (const [z, c, a] of layers) { g.globalAlpha = fade * a; g.fillStyle = `rgb(${c})`; g.beginPath(); for (let i = 0; i <= STEPS; i++) { const u = tail + (head - tail) * (i / STEPS), p = at(u, (z + 0.08 * sin(u * 26 - t / 55 + z * 9)) * taper(u)); g.lineTo(p.x, p.y); } for (let i = STEPS; i >= 0; i--) { const u = tail + (head - tail) * (i / STEPS), p = at(u, (-z - 0.08 * sin(u * 23 - t / 60 + 2 + z * 5)) * taper(u)); g.lineTo(p.x, p.y); } g.fill(); }
      g.globalAlpha = fade;
      if (glowing) g.globalCompositeOperation = "lighter";
      for (let j = 0; j < N; j++) { // từng sợi nước, sợi ở giữa sáng hơn, trôi về phía trước
        const o = (j / (N - 1)) * 2 - 1, r = rnd(j + 3), len = 0.22 + 0.34 * r, shift = (t / 520 + r * 7) % 1, a = tail + (head - tail) * (shift * (1 + len) - len), u0 = max(tail, a), u1 = min(head, a + (head - tail) * len); if (u1 - u0 < 0.01) continue;
        g.beginPath(); for (let i = 0; i <= 12; i++) { const u = u0 + (u1 - u0) * (i / 12), p = at(u, (o * 0.93 + 0.1 * sin(u * 15 - t / 70 + j)) * taper(u)); g.lineTo(p.x, p.y); } const kind = j % 4; g.strokeStyle = kind === 0 ? "rgba(255, 255, 255, .92)" : kind === 1 ? `rgba(${mix(mid, 0.45)}, .85)` : kind === 2 ? `rgba(${mid}, .8)` : `rgba(${dim(deep, 0.75)}, ${glowing ? 0 : 0.5})`; g.lineWidth = (kind === 0 ? 1.5 : 1.2 + 3.2 * r) * thick; g.stroke();
      }
      g.restore();
    }, y);
  };
  const drops = (p: P, wait: number, n: number, sp: number, color = "226, 244, 255", up = 1, spread = 20) => S.at(wait, () => { for (let i = 0; i < (lite ? n / 2 : n); i++) S.bit({ x: p.x + (Math.random() - 0.5) * spread, y: p.y - Math.random() * 8, vx: (Math.random() - 0.5) * sp + d.x * sp * 0.35, vy: -sp * up * (0.35 + Math.random() * 0.75), g: 820, life: 0.55 + Math.random() * 0.45, r: 2 + Math.random() * 3, rgb: i % 3 ? color : mix(rgb, 0.3) }); });
  /** Vòng bọt loang trên mặt đất */
  const foam = (p: P, wait: number, r: number) => S.add(wait, 900, (g, k) => { g.save(); g.translate(p.x, p.y + 3); g.scale(1, SQ); for (let i = 0; i < 3; i++) { const u = clamp(k * 1.25 - i * 0.14), z = r * out3(u), a = (1 - u) * 0.9; if (u <= 0 || u >= 1) continue; g.strokeStyle = `rgba(${dim(rgb, 0.55)}, ${a * 0.6})`; g.lineWidth = 6 * (1 - u) + 1; g.beginPath(); g.arc(0, 0, z + 2, 0, TAU); g.stroke(); g.strokeStyle = `rgba(255, 255, 255, ${a})`; g.lineWidth = 3 * (1 - u) + 0.6; g.setLineDash([14 + i * 6, 5, 4, 7]); g.beginPath(); g.arc(0, 0, z, i, i + TAU); g.stroke(); } g.restore(); }, -1);
  /** Cột nước bắn dựng lên thành hình vương miện */
  const crown = (p: P, wait: number, r: number, tall: number) => S.add(wait, 620, (g, k) => { const up = sin(PI * min(1, k * 1.05)) ** 0.8, a = 1 - clamp((k - 0.6) / 0.4), n = lite ? 9 : 17; g.save(); g.translate(p.x, p.y); for (let i = 0; i < n; i++) { const b = (i / n) * TAU + 0.2, z = r * (0.45 + 0.6 * out3(k * 1.6)), x = cos(b) * z, y = sin(b) * z * SQ, h = tall * up * (0.55 + 0.45 * rnd(i)) * (1 - 0.25 * sin(b)), lean = cos(b) * (8 + 26 * k), w = 5 + 5 * rnd(i + 4); for (const [m, c] of [[1.35, `rgba(${dim(rgb, 0.45)}, ${0.6 * a})`], [1, `rgba(${rgb}, ${0.85 * a})`], [0.42, `rgba(255, 255, 255, ${0.95 * a})`]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * m, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.55, x + lean, y - h * (0.9 + 0.1 * m)); g.quadraticCurveTo(x + lean * 0.5 + w * m * 0.6, y - h * 0.4, x + w * m, y); g.fill(); } } g.restore(); }, p.y + 3);

  if (F?.f === "giam") { // Thủy Lao, ch. 288: phun ra quả cầu nước xanh, nở to nhốt trọn địch; đánh vào thì méo rồi trở lại hình cũ
    const R = U * (0.95 + 0.42 * s) * (big ? 1.2 : 1), t = q.near ? 60 : 210, life = 1750, c0 = { x: hand.x, y: hand.y - 22 }; S.dusk(0.35, 1400);
    S.add(0, life, (g, k) => {
      const ms = k * life, u = smooth(ms / t), open = ms < t ? 0.14 + 0.06 * u : 0.2 + 0.8 * (1 - Math.exp(-(ms - t) / 95) * cos((ms - t) / 62)), pop = clamp((ms - life + 190) / 190), r = R * open * (1 + pop * 0.25), x = c0.x + (to.x - c0.x) * u, y = c0.y + (to.y - R * 0.62 - c0.y) * u - sin(PI * u) * 26, a = 1 - pop, shake = 0.025 + 0.055 * Math.exp(-(((ms - t) % 420) + 420) % 420 / 120);
      const edge = (z: number) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const b = (i / 48) * TAU, w = 1 + shake * 0.55 * sin(b * 3 + ms / 95) + shake * 0.4 * sin(b * 5 - ms / 70); g.lineTo(cos(b) * r * z * w, sin(b) * r * z * w * 0.96); } g.closePath(); };
      g.save(); g.translate(x, y); g.globalAlpha = a; const q1 = g.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r * 1.02); q1.addColorStop(0, `rgba(${mix(rgb, 0.65)}, .3)`); q1.addColorStop(0.55, `rgba(${rgb}, .42)`); q1.addColorStop(0.86, `rgba(${dim(rgb, 0.72)}, .74)`); q1.addColorStop(1, `rgba(${dim(rgb, 0.4)}, .92)`); g.fillStyle = q1; edge(1); g.fill(); g.save(); g.clip();
      g.lineCap = "round"; for (let i = 0; i < (lite ? 8 : 18); i++) { const h = rnd(i) * 2 - 1, z = Math.sqrt(1 - h * h), b = ms / 420 + rnd(i + 6) * TAU; g.strokeStyle = `rgba(${i % 3 ? mix(rgb, 0.6) : "255, 255, 255"}, ${0.25 + 0.4 * rnd(i + 2)})`; g.lineWidth = 1 + 2.4 * rnd(i + 11); g.beginPath(); g.ellipse(0, h * r * 0.92, r * z * 0.93, r * z * 0.26, 0, b, b + 1.2 + rnd(i + 3)); g.stroke(); } // dòng xoáy quanh trong lòng cầu
      for (let i = 0; i < (lite ? 7 : 16); i++) { const w = (ms / 900 + rnd(i + 30)) % 1, bx = (rnd(i + 21) - 0.5) * r * 1.3 + sin(ms / 160 + i) * 4, by = r * (0.85 - 1.7 * w); g.strokeStyle = "rgba(255, 255, 255, .75)"; g.lineWidth = 1; g.beginPath(); g.arc(bx, by, 1.5 + 3.5 * rnd(i + 40), 0, TAU); g.stroke(); } g.restore(); // bọt khí nổi lên
      g.strokeStyle = `rgba(${dim(rgb, 0.3)}, .7)`; g.lineWidth = 3; edge(1.012); g.stroke(); g.strokeStyle = "rgba(255, 255, 255, .85)"; g.lineWidth = 1.4; edge(0.985); g.stroke();
      g.fillStyle = "rgba(255, 255, 255, .85)"; g.beginPath(); g.ellipse(-r * 0.42, -r * 0.5, r * 0.2, r * 0.085, -0.7, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-r * 0.62, -r * 0.2, r * 0.045, r * 0.08, 0.3, 0, TAU); g.fill(); g.strokeStyle = "rgba(255, 255, 255, .6)"; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, r * 0.86, 0.5, 1.5); g.stroke(); g.restore();
    }, to.y + 2);
    S.hit(to, t + 60, true); for (const w of [420, 840]) S.hit(to, t + w, false); foam(to, t, R * 1.4); drops({ x: to.x, y: to.y - R * 0.6 }, life - 170, 44, 420, undefined, 0.7, R * 1.6); crown(to, life - 180, R * 0.8, 70); foam(to, life - 170, R * 2); return;
  }
  if (v.includes("hoi")) { // Sương Tức: hơi lạnh phun thành luồng theo hướng đánh, tới đâu kết băng tới đó
    const a = atan2(body.y - hand.y, body.x - hand.x), L = hypot(body.x - hand.x, body.y - hand.y) + U * 1.2; for (let j = 0; j < 9; j++) S.at(j * 55, () => { for (let i = 0; i < (lite ? 4 : 9); i++) { const b = a + (Math.random() - 0.5) * 0.42, z = L * (1.6 + Math.random() * 1.6), ice = i % 4 === 0; S.bit({ x: hand.x, y: hand.y, vx: cos(b) * z * 1.6, vy: sin(b) * z * 1.6, life: 0.5 + Math.random() * 0.35, r: ice ? 5 : 11 + Math.random() * 12, rgb: ice ? "255, 255, 255" : i % 2 ? "232, 246, 255" : rgb, shape: ice ? "manh" : "khoi" }); } });
    flow((u, o) => ({ x: hand.x + cos(a) * L * u - sin(a) * o * U * 0.75 * u, y: hand.y + sin(a) * L * u + cos(a) * o * U * 0.75 * u }), 0, 900, 0.28, mix(rgb, 0.25), mix(rgb, 0.6), undefined, true, 0.8); S.hit(body, 230, true); S.more("bangmoc", 260, 0.62); return;
  }
  if (v.includes("quan")) { // nước quấn quanh thân: từ tay tới đích rồi cuộn hai vòng rưỡi, bó chặt dần
    const W = U * 0.22 * (big ? 1.3 : 1), start = atan2(hand.y - body.y, hand.x - body.x), path = (u: number, o: number): P => { if (u < 0.3) { const k = u / 0.3, e = { x: to.x + cos(start) * U * 0.95, y: to.y - 8 + sin(start) * U * 0.45 }; return { x: hand.x + (e.x - hand.x) * k - sin(start) * o * W, y: hand.y + (e.y - hand.y) * k - sin(PI * k) * 14 + cos(start) * o * W }; } const k = (u - 0.3) / 0.7, b = start + k * TAU * 2.5 * side, r = U * (0.95 - 0.32 * k); return { x: to.x + cos(b) * r, y: to.y - 6 - k * 62 + sin(b) * r * 0.45 + o * W * 0.85 }; };
    flow(path, 0, 1400, 0.42, dim(rgb, 0.55), rgb, to.y + 2); S.hit(body, 260, false); S.hit(body, 640, true); drops(body, 640, 30, 340, undefined, 0.8, 50); foam(to, 300, U * 1.5); foam(to, 1000, U * 2); return;
  }
  const cells = D < U * 1.4 ? U * 1.4 : D, W = U * (0.42 + 0.42 * s) * (big ? 1.25 : 1);
  // Sóng lớn: dòng nước tràn trên đất, đầu dòng là bức tường sóng nhiều lớp cuộn theo hướng đánh, tới đích đổ ập xuống
  const wide = Math.abs(d.x) < 0.75, wall = max(1, min(lite ? 3 : wide ? 6 : 4, Math.round((wide ? 1.4 : 0.9) + s * (big ? 2 : 1.25)))), step = U * (wide ? 0.72 : 1.05), roll = q.near ? 420 : 560, over = U * 0.9, span = (wall - 1) * step, tall = U * (1.15 + 0.55 * s) * (big ? 1.25 : 1), kk = tall / META.song[3];
  S.dusk(0.32, 1100); flow((u, o) => { const p = ground((cells + over) * u * 0.98, o * (W * 0.75 + span * 0.5) * (0.55 + 0.45 * u)); return { x: p.x, y: p.y + 2 }; }, 0, roll + 900, (roll * 1.02) / (roll + 900), dim(rgb, 0.55), rgb, -1);
  for (let i = 0; i < wall; i++) { const o = (i - (wall - 1) / 2) * step, lag = Math.abs(i - (wall - 1) / 2) * 0.07 + rnd(i) * 0.04, z = 1.05 - 0.3 * Math.abs(i - (wall - 1) / 2) / max(1, wall / 2) + 0.12 * rnd(i + 2), base = ground(cells + over, o), life = roll + 430; S.add(0, life, (g, k) => {
      const t = (k * life) / roll, e = smooth(clamp(t - lag)) , p = ground((cells + over) * (0.08 + 0.92 * e), o * (0.45 + 0.55 * e)), rise = out3(t * 2.6), fall = smooth((t - 1) / 0.62), el = art("song", F?.c ?? "#4fb2f2"); if (!el) return; const w = el.width, h = el.height, kx = kk * z * (0.55 + 0.5 * rise + 0.55 * fall), ky = kk * z * (0.25 + 0.8 * rise) * (1 - 0.78 * fall) * (1 + 0.05 * sin(t * 17 + i * 2)), rows = lite ? 10 : 20; g.save(); g.translate(p.x, p.y + 8); g.globalAlpha = (1 - clamp((t - 1.25) / 0.5)) * min(1, k * 14); g.scale(d.x < -0.05 ? -1 : d.x > 0.05 ? 1 : i % 2 ? -1 : 1, 1);
      for (let j = 0; j < rows; j++) { const y0 = j / rows, lean = (1 - y0) * (1 - y0) * (16 * sin(t * 5 + i) * (1 - fall) + 46 * fall); g.drawImage(el, 0, y0 * h, w, h / rows + 1, -w * kx * 0.5 + lean, -h * ky * (1 - y0) * 0.97, w * kx, (h / rows + 1) * ky); } // ngọn sóng chồm về trước rồi đổ
      g.restore(); }, base.y + i * 0.01 - (d.y > 0 ? 0 : 4)); }
  for (let j = 0; j < 7; j++) S.at(roll * (0.15 + j * 0.12), () => { const e = smooth(0.15 + j * 0.12); for (let i = 0; i < (lite ? 2 : 5); i++) { const p = ground((cells + over) * e, (Math.random() - 0.5) * (span + U)); S.bit({ x: p.x, y: p.y - tall * (0.4 + 0.5 * Math.random()), vx: d.x * 260 + (Math.random() - 0.5) * 120, vy: d.y * 180 * SQ - 60 - Math.random() * 160, g: 760, life: 0.6, r: 2 + Math.random() * 3, rgb: "238, 249, 255" }); } });
  const hit = roll * 0.9; S.hit(to, hit, true); S.hit(to, hit + 220, false); S.quake(to, hit, U * (1.8 + s * 0.6)); crown(to, hit + 40, U * (0.6 + 0.3 * s), tall * 0.95); drops({ x: to.x, y: to.y - 12 }, hit + 40, 46, 480, undefined, 1, U * 1.4); foam(to, hit + 40, U * (1.7 + 0.8 * s)); S.at(hit + 60, () => { for (let i = 0; i < (lite ? 5 : 12); i++) S.bit({ x: to.x + (Math.random() - 0.5) * U * 2, y: to.y - 20 * Math.random(), vx: d.x * 60 * Math.random(), vy: -30 - Math.random() * 50, life: 1, r: 22 + Math.random() * 16, rgb: "222, 240, 250", shape: "khoi" }); }); // hơi nước
}
