/**
 * Phòng trưng bày trực quan 12 module vẽ Thủy Mặc từ `src/art/shanshui/lib/`.
 * Vẽ trực tiếp bằng Canvas2D (đàn hạc & lá phong có hoạt họa động), bấm vào từng ô để vẽ biến thể mới.
 */
import { useEffect, useRef, useState } from "react";
import {
  paintArchBridge,
  paintGate,
  paintHall,
  paintPavilion,
  paintRopeBridge,
  paintTemple,
  paintTower,
} from "../art/shanshui/lib/architecture.js";
import { INK, MAPLE, VERMILION, blob, dots, dryStroke, stroke } from "../art/shanshui/lib/brush.js";
import { drawCrane, paintMapleLeaf, prng } from "../art/shanshui/lib/fauna.js";
import { paintConifer } from "../art/shanshui/lib/pine.js";
import { paintMoss, paintTuft } from "../art/shanshui/lib/rock.js";
import { paintSeal } from "../art/shanshui/lib/seal.js";

type DemoId =
  | "pavilion"
  | "hall"
  | "gate"
  | "temple"
  | "tower"
  | "arch-bridge"
  | "rope-bridge"
  | "cranes"
  | "maple-leaves"
  | "conifer-moss"
  | "brush-strokes"
  | "seal";

const DEMOS: { id: DemoId; title: string; code: string; desc: string; animated?: boolean }[] = [
  { id: "pavilion", title: "Đình gác cổ", code: "architecture.paintPavilion", desc: "Lầu 2 tầng cột son mái cong — hợp Sơn trại, Phúc địa" },
  { id: "hall", title: "Đại điện gia tộc", code: "architecture.paintHall", desc: "Đại điện uy nghi — hợp Nghị sự điện, Gia tộc" },
  { id: "gate", title: "Sơn môn / Cổng trại", code: "architecture.paintGate", desc: "Cổng núi thủy mặc — hợp Cổng trại gia tộc" },
  { id: "temple", title: "Cổ tự trên vách", code: "architecture.paintTemple", desc: "Cổ tự mái ngói — hợp Từ đường, Cổ tự tuyết" },
  { id: "tower", title: "Vọng lâu / Cổ tháp", code: "architecture.paintTower", desc: "Tháp nhiều tầng — hợp Truyền thừa, Phế tích" },
  { id: "arch-bridge", title: "Cầu vòm đá", code: "architecture.paintArchBridge", desc: "Cầu đá 3 nhịp cổ — hợp Trung Châu, Cổ trấn" },
  { id: "rope-bridge", title: "Cầu dây treo", code: "architecture.paintRopeBridge", desc: "Cầu treo vách núi — hợp Nam Cương hiểm địa" },
  { id: "cranes", title: "Đàn hạc bay (động)", code: "fauna.drawCrane", desc: "Đàn tiên hạc đập cánh lướt mượt 60fps", animated: true },
  { id: "maple-leaves", title: "Lá phong rơi (động)", code: "fauna.paintMapleLeaf", desc: "Lá phong đỏ xoay bay trong gió thu", animated: true },
  { id: "conifer-moss", title: "Tùng thông & Rêu đá", code: "pine + rock", desc: "Rừng thông thủy mặc, bụi cỏ và rêu phong" },
  { id: "brush-strokes", title: "Nét bút lông khô / ướt", code: "brush.js", desc: "stroke, dryStroke, blob, dots — chất mực giấy tuyên chỉ" },
  { id: "seal", title: "Ấn triện chu sa", code: "seal.paintSeal", desc: "Con dấu đỏ khắc hoàn toàn bằng code" },
];

function drawDemo(ctx: CanvasRenderingContext2D, w: number, h: number, id: DemoId, seed: number, t: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  try {
    const rng = prng(seed * 97 + 13);
    if (id === "pavilion") {
      paintPavilion(ctx, { x: w * 0.5, y: h * 0.8, w: 120, tiers: 2, seed });
    } else if (id === "hall") {
      paintHall(ctx, { x: w * 0.5, y: h * 0.8, w: 165, seed });
    } else if (id === "gate") {
      paintGate(ctx, { x: w * 0.5, y: h * 0.82, w: 118, seed });
    } else if (id === "temple") {
      paintTemple(ctx, { x: w * 0.5, y: h * 0.82, w: 155, seed });
    } else if (id === "tower") {
      paintTower(ctx, { x: w * 0.5, y: h * 0.88, w: 68, tiers: 4, seed });
    } else if (id === "arch-bridge") {
      paintArchBridge(ctx, { x0: w * 0.1, x1: w * 0.9, y: h * 0.72, arches: 3, seed });
    } else if (id === "rope-bridge") {
      paintRopeBridge(ctx, { x0: w * 0.08, y0: h * 0.45, x1: w * 0.92, y1: h * 0.52, sag: 34, seed });
    } else if (id === "cranes") {
      const birds = [
        { x: ((w * 0.25 + t * 38) % (w + 80)) - 40, y: h * 0.36 + Math.sin(t * 1.6) * 8, sz: 34, ph: t * 2.2 },
        { x: ((w * 0.58 + t * 32) % (w + 80)) - 40, y: h * 0.54 + Math.cos(t * 1.4) * 7, sz: 28, ph: t * 2.2 + 0.9 },
        { x: ((w * 0.82 + t * 28) % (w + 80)) - 40, y: h * 0.28 + Math.sin(t * 1.8 + 1) * 6, sz: 22, ph: t * 2.2 + 1.8 },
      ];
      for (const b of birds) drawCrane(ctx, b.x, b.y, b.sz, b.ph, { dir: 1 });
    } else if (id === "maple-leaves") {
      for (let i = 0; i < 8; i++) {
        const r = prng(seed * 31 + i * 17);
        const bx = r() * w;
        const spd = 22 + r() * 20;
        const y = ((r() * h + t * spd) % (h + 44)) - 22;
        const x = bx + Math.sin(t * (1.2 + r()) + i) * 26;
        const rot = t * (0.9 + r()) + i;
        const sc = 11 + r() * 8;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(sc, sc * (0.55 + 0.45 * Math.abs(Math.cos(t * 1.7 + i))));
        paintMapleLeaf(ctx, { variant: i % 6, seed: seed + i, color: i % 3 === 0 ? VERMILION : MAPLE });
        ctx.restore();
      }
    } else if (id === "conifer-moss") {
      paintConifer(ctx, w * 0.28, h * 0.86, 118, { seed, ink: INK });
      paintConifer(ctx, w * 0.52, h * 0.88, 136, { seed: seed + 3, ink: INK });
      paintConifer(ctx, w * 0.74, h * 0.85, 102, { seed: seed + 7, ink: INK });
      for (let i = 0; i < 9; i++) {
        paintMoss(ctx, w * (0.14 + i * 0.09), h * 0.86, 10 + (i % 3) * 4, rng);
      }
      paintTuft(ctx, w * 0.18, h * 0.88, 22, rng);
      paintTuft(ctx, w * 0.84, h * 0.88, 20, rng);
    } else if (id === "brush-strokes") {
      dryStroke(ctx, [[24, h * 0.3], [w * 0.35, h * 0.22], [w * 0.68, h * 0.34], [w - 24, h * 0.24]], { width: 18, rng, alpha: 0.78 });
      stroke(ctx, [[26, h * 0.6], [w * 0.3, h * 0.5], [w * 0.62, h * 0.68], [w - 28, h * 0.52]], { width: 7, rng, color: INK, alpha: 0.92 });
      blob(ctx, w * 0.22, h * 0.76, 18, { color: VERMILION, alpha: 0.75, rng });
      dots(ctx, w * 0.72, h * 0.74, 34, 22, { color: INK, rng });
    } else if (id === "seal") {
      paintSeal(ctx, w * 0.5 - 42, h * 0.5 - 42, 84, { seed });
    }
  } catch {
    // Bỏ qua nếu hàm vẽ gặp ngoại lệ tham số
  }
  ctx.restore();
}

function LibDemoCanvas({ id, seed, animated }: { id: DemoId; seed: number; animated?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const w = cv.width, h = cv.height;

    if (!animated) {
      drawDemo(ctx, w, h, id, seed, 0);
      return;
    }
    let alive = true;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(step);
      if (document.hidden) return;
      drawDemo(ctx, w, h, id, seed, (now - t0) / 1000);
    };
    raf = requestAnimationFrame(step);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [id, seed, animated]);

  return <canvas ref={ref} width={300} height={175} className="shanshui-lib-canvas" aria-hidden="true" />;
}

export default function ShanshuiLibGallery() {
  const [seeds, setSeeds] = useState<Record<string, number>>({});
  const reroll = (id: DemoId) => setSeeds((s) => ({ ...s, [id]: (s[id] ?? 1) + 1 }));

  return (
    <div className="fx-grid">
      {DEMOS.map((d) => (
        <button
          key={d.id}
          type="button"
          className="fx-card"
          onClick={() => reroll(d.id)}
          title="Bấm để vẽ lại biến thể ngẫu nhiên mới"
        >
          <div className="fx-stage is-paper">
            <LibDemoCanvas id={d.id} seed={seeds[d.id] ?? 1} animated={d.animated} />
          </div>
          <div className="fx-meta">
            <b>{d.title}</b>
            <code>{d.code}</code>
            <span>{d.desc}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
