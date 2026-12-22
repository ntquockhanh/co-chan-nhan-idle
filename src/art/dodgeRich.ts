/**
 * Lớp hiệu ứng thêm của trận tự né đòn (bật theo mức hiệu ứng, game/fxLevel.ts): vệt nguyệt nhận và ánh đạn trên đất, hơi nóng xô hình,
 * băng bám dần lên thú, sét nối sang con khác trong bầy, các Cổ thành phần sáng lên rồi hợp thành sát chiêu. Chỉ để nhìn, không đụng luật trận.
 */
import type { Actor, Shot } from "../combat/dodge";
import type { PathId } from "../data/paths";
import type { FxTools, Look } from "./dodgeFx";
import type { MoveIcon } from "./moveIcons";
import { image, ready } from "./fightImages";
import { BLADE_TILT, drawMotif } from "./inkVfx";

/** Băng: mỗi đòn băng phủ thêm chừng này (thường, sát chiêu), mỗi giây tan bớt chừng này (phần thân thú). Tự đặt */
const FROST_HIT = 0.24, FROST_BIG = 0.7, FROST_MELT = 0.11;
/** Sét nối sang nhiều nhất ngần này con, trong tầm này trên sân */
const CHAIN_MAX = 3, CHAIN_REACH = 520;
/** Vệt nguyệt nhận còn lại ngần này giây */
const TRAIL_LIFE = 0.3;
/** Hợp chiêu: mỗi Cổ sáng cách nhau, rồi cùng tụ vào giữa trong ngần này giây */
const LIT_STEP = 0.09, MERGE_AT = 0.52, MERGE_FOR = 0.3, ICON = 50, ICON_R = 104;

const ices = new Map<HTMLImageElement, HTMLCanvasElement>();
/** Bản phủ băng của một hình thú, làm một lần */
export function iceOf(img: HTMLImageElement) {
  let el = ices.get(img);
  if (!el) {
    el = document.createElement("canvas"); el.width = img.naturalWidth; el.height = img.naturalHeight;
    const g = el.getContext("2d")!, q = g.createLinearGradient(0, el.height, 0, 0);
    g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-atop";
    q.addColorStop(0, "rgba(206, 240, 255, .92)"); q.addColorStop(1, "rgba(140, 204, 246, .62)"); g.fillStyle = q; g.fillRect(0, 0, el.width, el.height);
    g.strokeStyle = "rgba(255, 255, 255, .85)"; g.lineWidth = Math.max(1, el.width / 130); // vân nứt trong băng
    for (let i = 0; i < 16; i++) { const x = ((i * 37) % 100) / 100 * el.width, y = ((i * 61) % 100) / 100 * el.height; g.beginPath(); g.moveTo(x, y); g.lineTo(x + el.width * 0.09, y - el.height * 0.12); g.lineTo(x + el.width * 0.05, y - el.height * 0.24); g.stroke(); }
    ices.set(img, el);
  }
  return el;
}

export function createRich(k: FxTools, on: boolean, full: boolean) {
  const frost = new Map<Actor, number>(), trails: { x: number; y: number; a: number; m: number; tint: string | null; t: number }[] = [];
  let merge: { icons: { img: HTMLImageElement; rgb: string }[]; rgb: string; t: number } | null = null, hero = { x: 0, y: 0 };
  let scratch: HTMLCanvasElement | null = null;
  return {
    frost: (f: Actor) => frost.get(f) ?? 0,
    cast(icons: MoveIcon[], rgb: string) { if (on && icons.length) merge = { icons: icons.map((i) => ({ img: image(i.src), rgb: i.rgb })), rgb, t: 0 }; },
    /** Đòn của mình vừa trúng con `foe` ở (x, y) */
    hit(look: Look, path: PathId | null, x: number, y: number, big: boolean, foe: Actor, foes: Actor[], rgb: string) {
      if (!on) return;
      if (look === "bang") frost.set(foe, Math.min(1, (frost.get(foe) ?? 0) + (big ? FROST_BIG : FROST_HIT)));
      if (path !== "loi") return;
      let from = { x, y };
      foes.filter((f) => f !== foe && f.phase !== "tron").map((f) => ({ f, d: Math.hypot(f.x - x, f.y - y) })).filter((q) => q.d < CHAIN_REACH).sort((a, b) => a.d - b.d).slice(0, CHAIN_MAX).forEach(({ f }, i) => {
        const to = { x: f.x, y: f.y - 46 }, a = Math.atan2(to.y - from.y, to.x - from.x), d = Math.hypot(to.x - from.x, to.y - from.y);
        k.jet("xich", from.x, from.y, a, d, d / 1300 + 0.3, rgb, big ? 0.8 : 0.5, -0.07 * i);
        k.bit({ x: to.x, y: to.y, life: 0.34, r: 34, rgb, t: -0.07 * i }); k.cone(to.x, to.y, a, 1.2, 6, 300, { rgb, shape: "tia", life: 0.3, r: 3 });
        from = to;
      });
    },
    trail(x: number, y: number, a: number, m: number, tint: string | null) { if (on) trails.push({ x, y, a, m, tint, t: 0 }); },
    tick(dt: number, h: { x: number; y: number }) {
      hero = h;
      for (const [f, v] of frost) if (v <= dt * FROST_MELT) frost.delete(f); else frost.set(f, v - dt * FROST_MELT);
      for (const q of trails) q.t += dt;
      while (trails.length && trails[0].t > TRAIL_LIFE) trails.shift();
      if (merge && (merge.t += dt) > MERGE_AT + MERGE_FOR + 0.25) merge = null;
    },
    /** Dưới chân mọi vật: đạn bay qua thì hắt sáng xuống đất */
    under(g: CanvasRenderingContext2D, shots: Shot[], rgbOf: (p: PathId | null) => string, lookOf: (p: PathId | null) => Look) {
      if (!on) return;
      g.save(); g.globalCompositeOperation = "lighter";
      for (const b of shots) if (b.delay <= 0 && !b.ally) { const moon = lookOf(b.path) === "trang"; g.save(); g.translate(b.x, b.y + 26); g.scale(1, 0.42); k.glow(g, 0, 0, (moon ? 128 : 88) * (b.big ? 1.5 : 1), rgbOf(b.path), moon ? 0.5 : 0.34); g.restore(); }
      g.restore();
    },
    /** Vệt nguyệt nhận: các bóng lưỡi trăng còn vương lại sau lưỡi đang bay */
    trails(g: CanvasRenderingContext2D) {
      if (!trails.length) return;
      g.save(); g.globalCompositeOperation = "lighter";
      for (const q of trails) { const e = 1 - q.t / TRAIL_LIFE; g.save(); g.translate(q.x, q.y); g.rotate(q.a - BLADE_TILT); g.scale(q.m * (0.7 + 0.3 * e), q.m * (0.7 + 0.3 * e)); drawMotif(g, "chem", q.tint, 104, 100, 0.3 * e * e); g.restore(); }
      g.restore();
    },
    /** Hơi nóng: xô lệch từng dải ngang của hình đã vẽ quanh ngọn lửa (chỉ mức Đầy đủ) */
    haze(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, power: number) {
      if (!full || power <= 0.02) return;
      const T = g.getTransform(), s = T.a, w = Math.ceil(r * 2 * s), h = Math.ceil(r * 1.9 * s), x0 = Math.round((x - r) * s + T.e), y0 = Math.round((y - r * 1.6) * s + T.f), row = Math.max(2, Math.round(4 * s));
      scratch ??= document.createElement("canvas");
      if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h); }
      const q = scratch.getContext("2d")!; q.clearRect(0, 0, w, h); q.drawImage(g.canvas, x0, y0, w, h, 0, 0, w, h);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.ellipse(x0 + w / 2, y0 + h / 2, w * 0.46, h * 0.5, 0, 0, 7); g.clip();
      for (let i = 0; i < h; i += row) { const dx = Math.sin(i / (9 * s) - t * 15) * 5 * s * power * Math.sin((Math.PI * i) / h); g.drawImage(scratch, 0, i, w, row, x0 + dx, y0 + i, w, row); }
      g.restore();
    },
    /** Trên mọi thứ: Cổ thành phần lần lượt sáng quanh người, rồi tụ lại một điểm và loé */
    over(g: CanvasRenderingContext2D) {
      if (!merge) return;
      const { icons, t, rgb } = merge, cx = hero.x, cy = hero.y - 56, go = Math.min(1, Math.max(0, (t - MERGE_AT) / MERGE_FOR)), pull = go * go;
      icons.forEach(({ img, rgb: own }, i) => {
        const lit = Math.min(1, Math.max(0, (t - i * LIT_STEP) * 9)), a = -Math.PI / 2 + (i / icons.length) * Math.PI * 2 + t * 0.9 + pull * 2.4, r = ICON_R * (1 - pull), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.82;
        if (lit <= 0 || go >= 1) return;
        const z = ICON * (0.5 + 0.5 * lit) * (1 - 0.5 * pull);
        g.save(); g.globalCompositeOperation = "lighter"; k.glow(g, x, y, z * 1.15, own, 0.85 * lit);
        g.strokeStyle = `rgba(${own}, ${0.55 * lit})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(cx, cy); g.stroke(); g.restore();
        g.save(); g.globalAlpha = lit; g.beginPath(); g.arc(x, y, z * 0.5, 0, 7); g.fillStyle = "rgba(250, 244, 228, .95)"; g.fill(); g.strokeStyle = `rgb(${own})`; g.lineWidth = 3; g.stroke(); g.clip();
        if (ready(img)) g.drawImage(img, x - z * 0.44, y - z * 0.44, z * 0.88, z * 0.88);
        g.restore();
      });
      const boom = Math.max(0, (t - MERGE_AT - MERGE_FOR * 0.75) / 0.3);
      if (boom > 0 && boom < 1) { g.save(); g.globalCompositeOperation = "lighter"; k.glow(g, cx, cy, 150 * (0.4 + boom), rgb, 1 - boom); k.glow(g, cx, cy, 70, "255, 255, 255", 1 - boom); g.restore(); }
    },
  };
}
