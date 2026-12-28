import { useEffect, useRef } from "react";
import { WORLD_H, WORLD_W } from "../../data/worldMap";
import type { RevealPt } from "../../game/worldFog";
import { seeded } from "../../game/trade";

/** Vẽ ở nửa cỡ (sương vốn nhoè) và thưa khung hình cho nhẹ máy */
export const SCALE = 0.5, W = Math.round(WORLD_W * SCALE), H = Math.round(WORLD_H * SCALE), FRAME_MS = 66;
/** Hai lớp mây trôi ngược chiều (px tranh mỗi giây), lớp trên phủ mờ ngần này */
export const DRIFT = [9, -5], TOP_ALPHA = 0.5;
/** Chỗ mới mở: sương tan loang từ giữa ra trong ngần này */
export const MELT_MS = 900;

export const canvas = () => Object.assign(document.createElement("canvas"), { width: W, height: H });

let clouds: HTMLCanvasElement | null = null;
/** Nền trắng ngà và các cụm mây xám / trắng nhoè chồng nhau, liền mép trái phải để trôi vòng; vẽ một lần rồi dùng lại */
export function cloudLayer() {
  if (clouds) return clouds;
  clouds = canvas();
  const g = clouds.getContext("2d")!, rand = seeded("suong");
  g.fillStyle = "#eef0ee";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) {
    const r = (40 + rand() * 90) * SCALE, rgb = i % 2 ? "255,255,255" : "160,171,178", x = rand() * W, y = rand() * H;
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${rgb},${i % 2 ? 0.55 : 0.34})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    for (const dx of [-W, 0, W]) {
      g.setTransform(1.9, 0, 0, 0.6, x + dx, y); // cụm mây dẹt ngang
      g.fillRect(-r, -r, r * 2, r * 2);
    }
  }
  return clouds;
}

/** Khoét một chỗ tan sương, viền mờ dần */
export function hole(g: CanvasRenderingContext2D, q: RevealPt, k = 1) {
  const [x, y] = [q.at[0] * SCALE, q.at[1] * SCALE], r = q.r * SCALE * k;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(0,0,0,${q.a})`);
  gr.addColorStop(0.75, `rgba(0,0,0,${q.a * 0.85})`);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export const keyOf = (q: RevealPt) => `${Math.round(q.at[0])},${Math.round(q.at[1])},${q.r}`;

/**
 * Sương đặc của bản đồ riêng (người chơi chốt 2026-12-22): che kín bên dưới, mây trôi chậm, chỗ mới mở thì tan loang ra.
 * Máy bật "giảm chuyển động" thì đứng yên và tan ngay.
 */
export default function SolidFog({ points }: { points: RevealPt[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  /** chỗ đã tan hẳn (vẽ sẵn), chỗ đang tan, và các chỗ đã biết */
  const st = useRef<{ open: HTMLCanvasElement; melting: { q: RevealPt; t: number }[]; known: Set<string> | null }>(null);
  const paint = useRef<(now: number) => void>(() => {});

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, g = ref.current!.getContext("2d")!;
    paint.current = (now) => {
      const s = st.current; if (!s) return;
      const img = cloudLayer();
      g.globalCompositeOperation = "source-over";
      DRIFT.forEach((v, i) => {
        const x = still ? 0 : (((now / 1000) * v * SCALE) % W + W) % W;
        g.globalAlpha = i ? TOP_ALPHA : 1;
        g.drawImage(img, x, 0); g.drawImage(img, x - W, 0);
      });
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-out";
      s.melting = s.melting.filter(({ q, t }) => {
        const k = Math.min(1, Math.max(0, now - t) / MELT_MS); // giờ của khung hình có thể sớm hơn lúc ghi: âm thì vòng khoét âm, vẽ hỏng và sương đứng im
        if (k >= 1) { hole(s.open.getContext("2d")!, q); return false; }
        hole(g, q, 0.25 + 0.75 * (1 - (1 - k) ** 3));
        return true;
      });
      g.drawImage(s.open, 0, 0);
    };
    if (still) return;
    let raf = 0, last = 0;
    const loop = (t: number) => { if (t - last >= FRAME_MS) { last = t; paint.current(t); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const s = (st.current ??= { open: canvas(), melting: [], known: null }), now = performance.now();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, old = s.known, keys = new Set(points.map(keyOf));
    const running = new Map(s.melting.map((m) => [keyOf(m.q), m.t])), g = s.open.getContext("2d")!;
    s.melting = [];
    g.clearRect(0, 0, W, H);
    for (const q of points) {
      const k = keyOf(q), t = running.get(k) ?? (old && !old.has(k) ? now : null);
      if (t === null || still) hole(g, q); else s.melting.push({ q, t });
    }
    s.known = keys;
    paint.current(now);
  }, [points]);

  return <canvas ref={ref} className="wmap-fog" width={W} height={H} style={{ width: WORLD_W, height: WORLD_H }} aria-hidden="true" />;
}
