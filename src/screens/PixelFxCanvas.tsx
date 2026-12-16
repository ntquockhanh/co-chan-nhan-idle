import { useEffect, useRef, type CSSProperties } from "react";
import { clearFrame, composite, createFrame, createFx, type PixelFxModule } from "pixelfx";
import { FX_CATALOG, type FxId } from "../art/pixelFx";

interface Props {
  fx?: FxId;
  /** Truyền module trực tiếp (dùng trong phòng thử toàn bộ kho pixelfx) */
  mod?: PixelFxModule;
  /** Đổi `playKey` để chạy lại hiệu ứng một lần (one-shot) */
  playKey?: string | number;
  loop?: boolean;
  flip?: boolean;
  /** Chỉ vẽ lớp hạt phía trước (bỏ nền tối / mặt đất trong drawBack — dùng cho thời tiết phủ bản đồ) */
  frontOnly?: boolean;
  /** Tự tạm dừng khi canvas nằm ngoài viewport (nhẹ máy cho trang xem nhiều hiệu ứng) */
  pauseOffscreen?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Giới hạn FPS để nhẹ máy (mặc định 24fps) */
  fps?: number;
  /** Độ mờ ánh sáng thêm vào (0..1) */
  lightK?: number;
  /** Tự gọi khi chạy hết 1 vòng (chỉ cho one-shot) */
  onDone?: () => void;
}

/**
 * Canvas trong suốt chạy trực tiếp hiệu ứng pixelfx.
 * Tự động dừng khi ẩn tab hoặc bật prefers-reduced-motion.
 */
export default function PixelFxCanvas({ fx, mod: customMod, playKey = 0, loop = false, flip = false, frontOnly = false, pauseOffscreen = false, className = "", style, fps = 24, lightK = 0.85, onDone }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const mod = customMod ?? (fx ? FX_CATALOG[fx] : undefined);
    if (!canvas || !mod) return;

    const [w, h] = mod.meta?.size ?? [160, 120];
    const [ox, oy] = mod.meta?.origin ?? [Math.round(w / 2), Math.round(h / 2)];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const frame = createFrame(w, h);
    const img = ctx.createImageData(w, h);
    const duration = mod.meta?.duration ?? 1.0;
    const shouldLoop = loop || !!mod.meta?.loop;
    let inst = createFx(mod, { x: ox, y: oy, flip });

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let acc = 0;
    const step = 1 / Math.max(10, fps);
    let stopped = false;
    let visible = true;

    const io = pauseOffscreen && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? true; }, { rootMargin: "120px" })
      : null;
    io?.observe(canvas);

    const drawOnce = (dt: number) => {
      inst.update(dt);
      clearFrame(frame);
      if (!frontOnly) inst.draw(frame, "back");
      inst.draw(frame, "front");
      composite(frame, img.data, null, lightK);
      ctx.putImageData(img, 0, 0);
    };

    const tick = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      if (document.hidden || !visible) { last = now; return; }
      const rawDt = Math.min(0.08, Math.max(0, (now - last) / 1000));
      last = now;
      acc += rawDt;
      if (acc < step) return;
      const dt = acc;
      acc = 0;
      elapsed += dt;

      if (!shouldLoop && elapsed >= duration) {
        ctx.clearRect(0, 0, w, h);
        stopped = true;
        cancelAnimationFrame(raf);
        doneRef.current?.();
        return;
      }
      if (shouldLoop && !mod.meta?.loop && elapsed >= duration) {
        elapsed = 0;
        inst = createFx(mod, { x: ox, y: oy, flip });
      }
      drawOnce(dt);
    };

    drawOnce(0.016);
    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      io?.disconnect();
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [fx, customMod, playKey, loop, flip, frontOnly, pauseOffscreen, fps, lightK]);

  return <canvas ref={ref} className={`pfx-canvas ${className}`} style={style} aria-hidden="true" />;
}
