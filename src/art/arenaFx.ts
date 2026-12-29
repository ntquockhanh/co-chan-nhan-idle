/**
 * Hiệu ứng trên võ đài, vẽ bằng nét mực: quyền phong, chưởng phong, vòng thủ, mực bắn và vòng chấn lúc chạm, bụi trượt, giấy đỏ lúc thắng, chân nguyên bốc lên.
 * Một lớp canvas đặt trên hai người. Hết hình thì tự ngừng vẽ. Toạ độ theo điểm ảnh CSS của sân.
 */
import type { Stance } from "../data/arena";

type Rgb = [number, number, number];
const INK: Rgb = [30, 24, 18], RED: Rgb = [168, 48, 36], GOLD: Rgb = [226, 176, 72], PALE: Rgb = [255, 247, 224], DUST: Rgb = [222, 198, 150], JADE: Rgb = [96, 156, 132];
const css = ([r, g, b]: Rgb, a: number) => `rgba(${r},${g},${b},${a})`;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (t: number) => 1 - (1 - t) ** 3;

interface Item { born: number; life: number; draw: (g: CanvasRenderingContext2D, t: number, age: number) => void }

export class ArenaFx {
  private items: Item[] = [];
  private raf = 0;
  private w = 0;
  private h = 0;
  /** `few`: mức hiệu ứng Nhẹ, bớt hạt */
  constructor(private el: HTMLCanvasElement, private few = false) {}

  /** Hàng chân người đứng và chiều cao người, khớp CSS .av-fig và --av-h */
  private ground = () => this.h * 0.85;
  private tall = () => this.h * 0.5;
  private count = (n: number) => (this.few ? Math.ceil(n / 2) : n);

  private add(life: number, draw: Item["draw"], wait = 0) {
    this.items.push({ born: performance.now() + wait, life, draw });
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    const g = this.el.getContext("2d")!, k = Math.min(2, devicePixelRatio), w = this.el.clientWidth, h = this.el.clientHeight;
    if (this.w !== w || this.h !== h || this.el.width !== Math.round(w * k)) { this.w = w; this.h = h; this.el.width = Math.round(w * k); this.el.height = Math.round(h * k); }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    this.items = this.items.filter((i) => now < i.born + i.life);
    for (const i of this.items) if (now >= i.born) { g.save(); i.draw(g, (now - i.born) / i.life, (now - i.born) / 1000); g.restore(); }
    this.raf = this.items.length ? requestAnimationFrame(this.frame) : 0;
  };
  private measure() { this.w = this.el.clientWidth; this.h = this.el.clientHeight; }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.items = []; }

  /** Vệt cọ khô: nhiều sợi song song, sợi dài sợi ngắn, đuôi nhạt dần */
  private stroke(x: number, y: number, dx: number, dy: number, thick: number, c: Rgb, life: number, wait = 0) {
    const hairs = Array.from({ length: this.count(9) }, (_, i) => ({ o: (i / 8 - 0.5) * thick, a: rnd(0.35, 1), s: rnd(0, 0.35), e: rnd(0.75, 1.05), w: rnd(1, thick / 5) }));
    const n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
    this.add(life, (g, t) => {
      const head = ease(Math.min(1, t * 2.2)), fade = 1 - Math.max(0, t - 0.35) / 0.65; g.lineCap = "round";
      for (const q of hairs) {
        const a = Math.max(q.s, t * 0.9 - 0.25), b = Math.min(q.e, head); if (b <= a) continue;
        const bow = Math.sin(b * Math.PI) * thick * 0.25;
        g.strokeStyle = css(c, 0.8 * q.a * fade); g.lineWidth = q.w; g.beginPath(); g.moveTo(x + dx * a + nx * q.o * 0.4, y + dy * a + ny * q.o * 0.4);
        g.quadraticCurveTo(x + (dx * (a + b)) / 2 + nx * (q.o + bow), y + (dy * (a + b)) / 2 + ny * (q.o + bow), x + dx * b + nx * q.o, y + dy * b + ny * q.o); g.stroke();
      }
    }, wait);
  }
  /** Giọt văng theo đường ném, rơi xuống */
  private spray(x: number, y: number, n: number, speed: number, c: (i: number) => Rgb, dir = 0) {
    for (let i = 0; i < this.count(n); i++) {
      const a = dir ? rnd(-0.9, 0.9) + (dir < 0 ? Math.PI : 0) : rnd(0, Math.PI * 2), v = speed * rnd(0.35, 1), vx = Math.cos(a) * v, vy = Math.sin(a) * v - speed * 0.3, r = rnd(1.2, 4.4), col = c(i);
      this.add(rnd(380, 720), (g, t, s) => { g.fillStyle = css(col, 1 - t * t); g.beginPath(); g.ellipse(x + vx * s, y + vy * s + 420 * s * s, r * (1 + v / 500), r * (1 - t * 0.4), Math.atan2(vy + 840 * s, vx), 0, 7); g.fill(); });
    }
  }
  private puff(x: number, y: number, vx: number, size: number, wait = 0) {
    const rise = rnd(14, 34), spin = rnd(0, 3);
    this.add(rnd(520, 820), (g, t) => {
      const r = size * (0.4 + ease(t)), px = x + vx * ease(t), py = y - rise * t; const f = g.createRadialGradient(px, py, r * 0.1, px, py, r);
      f.addColorStop(0, css(PALE, 0.75 * (1 - t))); f.addColorStop(0.55, css(DUST, 0.55 * (1 - t))); f.addColorStop(1, css(DUST, 0));
      g.translate(px, py); g.rotate(spin); g.scale(1.25, 0.8); g.rotate(-spin); g.translate(-px, -py); g.fillStyle = f; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
    }, wait);
  }

  /** Ra thế. `x`: trục thân lúc áp sát, `dir`: 1 đánh sang phải, -1 đánh sang trái */
  strike(s: Stance, x: number, dir: 1 | -1) {
    this.measure(); const h = this.tall(), y = this.ground() - h * 0.7;
    if (s === "danh") { // quyền phong: vệt cọ kéo từ vai tới nắm đấm
      this.stroke(x - dir * h * 0.55, y + h * 0.05, dir * h * 0.95, -h * 0.03, h * 0.16, INK, 420, 60);
      this.stroke(x - dir * h * 0.4, y - h * 0.02, dir * h * 0.84, 0, h * 0.07, RED, 380, 90);
      for (let i = 0; i < this.count(7); i++) { const o = rnd(-0.3, 0.3) * h, l = rnd(0.25, 0.6) * h, q = rnd(0, 0.3) * h; this.add(240, (g, t) => { g.strokeStyle = css(PALE, 0.9 * (1 - t)); g.lineWidth = 2; g.beginPath(); g.moveTo(x - dir * (h * 0.6 - q - t * h * 0.5), y + o); g.lineTo(x - dir * (h * 0.6 - q - l - t * h * 0.5), y + o * 0.85); g.stroke(); }, 60 + i * 8); }
    } else if (s === "xo") { // chưởng phong: ba lớp sóng khí đẩy tới
      for (let i = 0; i < 3; i++) this.add(460, (g, t) => {
        const r = h * (0.16 + 0.34 * ease(t)) * (1 - i * 0.12), cx = x + dir * h * (0.2 + 0.3 * ease(t)); g.lineCap = "round";
        for (const [c, lw, a] of [[INK, 7, 0.3], [PALE, 4.5, 0.95], [JADE, 1.8, 0.8]] as const) { g.strokeStyle = css(c, a * (1 - t)); g.lineWidth = lw * (1 - t * 0.5); g.beginPath(); g.ellipse(cx, y + h * 0.02, r * 0.42, r, 0, dir > 0 ? -1.15 : Math.PI - 1.15, dir > 0 ? 1.15 : Math.PI + 1.15); g.stroke(); }
      }, 70 + i * 70);
    } else { // vòng thủ: nét cung nhiều sợi quét từ trên xuống, sát trước người
      const hairs = Array.from({ length: this.count(12) }, (_, i) => ({ r: 1 + (i / 11 - 0.5) * 0.34, a: rnd(0.35, 0.95), s: rnd(0, 0.25), e: rnd(0.8, 1), w: rnd(1, 3.4), c: i % 4 === 0 ? INK : i % 4 === 2 ? PALE : GOLD }));
      this.add(520, (g, t) => {
        const open = ease(Math.min(1, t * 2.6)); g.lineCap = "round";
        for (const q of hairs) { const at = (v: number) => (dir > 0 ? -1.15 + 2.3 * v : Math.PI + 1.15 - 2.3 * v), b = Math.min(q.e, open); if (b <= q.s) continue; g.strokeStyle = css(q.c, q.a * (1 - t * t)); g.lineWidth = q.w; g.beginPath(); g.ellipse(x, y + h * 0.14, h * 0.21 * q.r, h * 0.42 * q.r, 0, at(q.s), at(b), dir < 0); g.stroke(); }
      }, 40);
    }
  }

  /** Hai bên chạm nhau ở `x`. `hard`: có người bị đẩy; `steps`: lùi mấy bước (2 bước thì mạnh hơn) */
  clash(x: number, hard: boolean, steps: number) {
    this.measure(); const h = this.tall(), gy = this.ground(), y = gy - h * 0.68, big = hard ? 1 + steps * 0.18 : 0.6;
    if (hard) { // ngôi sao mực
      const pts = Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * Math.PI * 2, r: i % 2 ? rnd(0.36, 0.5) : rnd(0.8, 1.25) }));
      this.add(330, (g, t) => { const r = h * 0.27 * big * (0.35 + 0.75 * ease(Math.min(1, t * 2.4))); g.translate(x, y); g.rotate(0.2 * t); g.globalAlpha = 1 - Math.max(0, t - 0.45) / 0.55; for (const [k, c] of [[1.16, INK], [1, PALE], [0.4, GOLD]] as const) { g.fillStyle = css(c, 1); g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](Math.cos(p.a) * p.r * r * k, Math.sin(p.a) * p.r * r * k)); g.closePath(); g.fill(); } });
      this.spray(x, y, 26 * big, h * 2.6, (i) => (i % 3 ? INK : RED));
    }
    this.spray(x, y, hard ? 12 : 16, h * 2.2, () => GOLD);
    for (const [k, c, lw] of [[1, PALE, 5], [1.12, INK, 1.8]] as const) this.add(420, (g, t) => { g.strokeStyle = css(c, 0.85 * (1 - t)); g.lineWidth = lw * (1 - t * 0.6); g.beginPath(); g.arc(x, y, h * 0.52 * big * ease(t) * k, 0, 7); g.stroke(); });
    if (hard) this.add(520, (g, t) => { g.strokeStyle = css(PALE, 0.8 * (1 - t)); g.lineWidth = 4 * (1 - t); g.beginPath(); g.ellipse(x, gy, h * 0.95 * big * ease(t), h * 0.17 * big * ease(t), 0, 0, 7); g.stroke(); });
  }

  /** Bị đẩy trượt từ `from` tới `to`: bụi tuôn dọc đường, dừng lại thì bốc một cụm */
  slide(from: number, to: number) {
    this.measure(); const h = this.tall(), gy = this.ground(), d = Math.sign(to - from), n = this.count(9);
    for (let i = 0; i < n; i++) this.puff(from + ((to - from) * i) / n + rnd(-6, 6), gy - rnd(0, 6), -d * rnd(6, 26), h * rnd(0.09, 0.17), 60 + i * 32);
    for (let i = 0; i < this.count(5); i++) this.puff(to + rnd(-0.12, 0.12) * h, gy - 2, d * rnd(10, 46), h * rnd(0.14, 0.24), 330 + i * 18);
  }

  /** Thắng trận: giấy đỏ giấy vàng tung xuống quanh người thắng */
  cheer(x: number) {
    this.measure(); const h = this.h;
    for (let i = 0; i < this.count(64); i++) {
      const c = [RED, GOLD, PALE][i % 3], x0 = x + rnd(-0.42, 0.42) * this.w, vy = rnd(0.24, 0.42) * h, sway = rnd(10, 30), f = rnd(2, 5), p = rnd(0, 6), s = rnd(4, 8);
      this.add(rnd(2200, 3400), (g, t, a) => { g.translate(x0 + Math.sin(a * f + p) * sway, -10 + vy * a); g.rotate(a * f + p); g.scale(1, Math.cos(a * f * 1.7 + p)); g.fillStyle = css(c, t > 0.8 ? (1 - t) * 5 : 1); g.fillRect(-s / 2, -s * 0.8, s, s * 1.6); }, rnd(0, 700));
    }
  }

  /** Chân nguyên bốc lên quanh người (khảo hạch): gọi đều đặn, mỗi lần thêm vài đốm */
  essence(x: number, c: Rgb) {
    this.measure(); const h = this.tall(), gy = this.ground();
    for (let i = 0; i < this.count(3); i++) { const ox = rnd(-0.42, 0.42) * h, up = rnd(0.7, 1.25) * h, r = rnd(1.4, 3.4), sw = rnd(-10, 10); this.add(rnd(1100, 1900), (g, t) => { const a = Math.sin(t * Math.PI); g.shadowColor = css(c, 1); g.shadowBlur = 9; g.fillStyle = css(PALE, 0.9 * a); g.beginPath(); g.arc(x + ox * (1 - t * 0.35) + Math.sin(t * 5) * sw, gy - up * t, r * (1 - t * 0.4), 0, 7); g.fill(); }, i * 90); }
  }
}
