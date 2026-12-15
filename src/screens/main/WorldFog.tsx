import { useEffect, useRef } from "react";
import { FOG_ALPHA, WORLD_H, WORLD_W } from "../../data/worldMap";
import type { RevealPt } from "../../game/worldFog";

/** Màu sương: trắng như mây núi */
const FOG_RGB = "255,255,255";

/**
 * Lớp sương phủ bản đồ lớn, vẽ theo toạ độ tranh Ngũ Vực và nằm trong lớp bản đồ (đi theo phép phóng của máy quay),
 * nên chỉ vẽ lại khi các điểm tan sương đổi, không vẽ lại mỗi lần kéo / phóng.
 */
export default function WorldFog({ points }: { points: RevealPt[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d")!;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, WORLD_W, WORLD_H);
    g.fillStyle = `rgba(${FOG_RGB},${FOG_ALPHA})`;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
    // khoét: mỗi điểm một vòng mờ dần ra mép
    g.globalCompositeOperation = "destination-out";
    for (const q of points) {
      const [x, y] = q.at;
      const gr = g.createRadialGradient(x, y, 0, x, y, q.r);
      gr.addColorStop(0, `rgba(0,0,0,${q.a})`);
      gr.addColorStop(0.55, `rgba(0,0,0,${q.a * 0.85})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, q.r, 0, Math.PI * 2); g.fill();
    }
  }, [points]);
  return <canvas ref={ref} className="wmap-fog" width={WORLD_W} height={WORLD_H} aria-hidden="true" />;
}
