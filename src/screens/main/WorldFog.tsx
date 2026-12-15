import { useEffect, useRef } from "react";
import { FOG_ALPHA } from "../../data/worldMap";
import type { RevealPt } from "../../game/worldFog";
import type { Cam } from "./useWorldCamera";

/** Cỡ tấm vân mây (px) dùng lát kín lớp sương */
const CLOUD_PX = 512;
/** Màu giấy của sương */
const FOG_RGB = "239,231,214";

/** Vân mây: các đốm mờ chồng lên nhau, tạo một lần rồi dùng lại */
let cloudTile: HTMLCanvasElement | null = null;
function cloud(): HTMLCanvasElement {
  if (cloudTile) return cloudTile;
  const t = document.createElement("canvas"); t.width = t.height = CLOUD_PX;
  const g = t.getContext("2d")!;
  // dùng hạt giống cố định để vân mây không đổi mỗi lần tải
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.filter = "blur(18px)";
  for (let i = 0; i < 70; i++) {
    const x = rnd() * CLOUD_PX, y = rnd() * CLOUD_PX, r = 30 + rnd() * 70, a = 0.06 + rnd() * 0.12;
    // vẽ cả bản sao quanh mép để tấm lát liền nhau
    for (const dx of [-CLOUD_PX, 0, CLOUD_PX]) for (const dy of [-CLOUD_PX, 0, CLOUD_PX]) {
      g.fillStyle = `rgba(120,108,88,${a})`;
      g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill();
    }
  }
  return (cloudTile = t);
}

/** Lớp sương phủ bản đồ lớn (vẽ theo màn hình): giấy + vân mây, khoét mờ quanh các điểm đã tới */
export default function WorldFog({ cam, w, h, points }: { cam: Cam; w: number; h: number; points: RevealPt[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || !w || !cam.z) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(${FOG_RGB},${FOG_ALPHA})`;
    g.fillRect(0, 0, w, h);
    // vân mây trôi theo bản đồ (neo vào toạ độ tranh, co giãn vừa phải để không thành vệt)
    const pat = g.createPattern(cloud(), "repeat");
    if (pat) {
      const k = Math.min(3, Math.max(0.6, cam.z));
      pat.setTransform(new DOMMatrix([k, 0, 0, k, w / 2 - cam.x * cam.z, h / 2 - cam.y * cam.z]));
      g.fillStyle = pat; g.fillRect(0, 0, w, h);
    }
    // khoét: mỗi điểm một vòng mờ dần ra mép
    g.globalCompositeOperation = "destination-out";
    for (const q of points) {
      const x = w / 2 + (q.at[0] - cam.x) * cam.z, y = h / 2 + (q.at[1] - cam.y) * cam.z, r = q.r * cam.z;
      if (x + r < 0 || y + r < 0 || x - r > w || y - r > h || r < 0.5) continue;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${q.a})`);
      gr.addColorStop(0.55, `rgba(0,0,0,${q.a * 0.85})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }, [cam, w, h, points]);
  return <canvas ref={ref} className="wmap-fog" style={{ width: w, height: h }} aria-hidden="true" />;
}
