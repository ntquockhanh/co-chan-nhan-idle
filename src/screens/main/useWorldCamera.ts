import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type MouseEvent as RMouseEvent } from "react";
import { WORLD_H, WORLD_W } from "../../data/worldMap";

/** Máy quay bản đồ lớn: tâm (toạ độ Ngũ Vực) và độ phóng (pixel màn / pixel tranh Ngũ Vực) */
export interface Cam { x: number; y: number; z: number }

/** Kéo quá số pixel này thì tính là kéo, không tính là bấm */
const DRAG_PX = 5;
/** Độ nhạy cuộn chuột khi phóng */
const WHEEL_K = 0.0015;
/** Thời gian bay tới một chỗ (ms) */
const FLY_MS = 450;

/**
 * Kéo để di, cuộn chuột / chụm hai ngón để phóng (giữ điểm dưới tay đứng yên), bay tới một chỗ.
 * `zMaxOf(cỡ khung)`: phóng tối đa; phóng tối thiểu là vừa khít cả Ngũ Vực.
 */
export function useWorldCamera(zMaxOf: (s: { w: number; h: number }) => number) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const zMax = size.w ? zMaxOf(size) : 1;
  const [cam, setCamRaw] = useState<Cam>({ x: WORLD_W / 2, y: WORLD_H / 2, z: 0 });
  const camRef = useRef(cam);
  const fly = useRef(0);
  const zMin = size.w ? Math.min(size.w / WORLD_W, size.h / WORLD_H) : 0;

  /** Giữ máy quay trong tranh: phóng trong [zMin, zMax], tâm không trôi khỏi mép */
  const clamp = useCallback((c: Cam): Cam => {
    const z = Math.min(Math.max(c.z, zMin), Math.max(zMin, zMax));
    const hw = size.w / (2 * z), hh = size.h / (2 * z);
    const x = WORLD_W > 2 * hw ? Math.min(Math.max(c.x, hw), WORLD_W - hw) : WORLD_W / 2;
    const y = WORLD_H > 2 * hh ? Math.min(Math.max(c.y, hh), WORLD_H - hh) : WORLD_H / 2;
    return { x, y, z };
  }, [size.w, size.h, zMin, zMax]);

  const setCam = useCallback((c: Cam) => { const v = clamp(c); camRef.current = v; setCamRaw(v); }, [clamp]);

  // đo khung
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Bay tới (x, y, z) mượt; người chơi chọn giảm chuyển động thì nhảy thẳng */
  const flyTo = useCallback((to: Cam) => {
    cancelAnimationFrame(fly.current);
    const from = camRef.current, end = clamp(to);
    if (!from.z || matchMedia("(prefers-reduced-motion: reduce)").matches) { setCam(end); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / FLY_MS), e = 1 - (1 - k) ** 3;
      setCam({ x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e, z: Math.exp(Math.log(from.z) + (Math.log(end.z) - Math.log(from.z)) * e) });
      if (k < 1) fly.current = requestAnimationFrame(step);
    };
    fly.current = requestAnimationFrame(step);
  }, [clamp, setCam]);
  useEffect(() => () => cancelAnimationFrame(fly.current), []);

  /** Phóng theo hệ số k quanh điểm màn (sx, sy) */
  const zoomAt = useCallback((k: number, sx: number, sy: number) => {
    const c = camRef.current;
    const z = Math.min(Math.max(c.z * k, zMin), zMax);
    const wx = c.x + (sx - size.w / 2) / c.z, wy = c.y + (sy - size.h / 2) / c.z;
    setCam({ x: wx - (sx - size.w / 2) / z, y: wy - (sy - size.h / 2) / z, z });
  }, [setCam, size.w, size.h, zMin, zMax]);

  // cuộn chuột: cần listener không passive để chặn cuộn trang
  useEffect(() => {
    const el = box.current; if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); cancelAnimationFrame(fly.current);
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * WHEEL_K), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // kéo (một ngón / chuột) và chụm (hai ngón)
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ moved: false, sx: 0, sy: 0, pinch: 0 });
  const bind = {
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      cancelAnimationFrame(fly.current);
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.current.size === 1) drag.current = { moved: false, sx: e.clientX, sy: e.clientY, pinch: 0 };
    },
    onPointerMove: (e: RPointerEvent<HTMLDivElement>) => {
      const prev = pts.current.get(e.pointerId); if (!prev) return;
      const d = drag.current;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > DRAG_PX) {
        d.moved = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* trình duyệt không cho bắt con trỏ: vẫn kéo được */ }
      }
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!d.moved) return;
      const c = camRef.current;
      if (pts.current.size >= 2) {
        const [a, b] = [...pts.current.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (d.pinch) {
          const r = e.currentTarget.getBoundingClientRect();
          zoomAt(dist / d.pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        d.pinch = dist;
        return;
      }
      setCam({ x: c.x - (e.clientX - prev.x) / c.z, y: c.y - (e.clientY - prev.y) / c.z, z: c.z });
    },
    onPointerUp: (e: RPointerEvent<HTMLDivElement>) => { pts.current.delete(e.pointerId); drag.current.pinch = 0; },
    onPointerCancel: (e: RPointerEvent<HTMLDivElement>) => { pts.current.delete(e.pointerId); drag.current.pinch = 0; },
    // vừa kéo xong thì nuốt cú bấm, khỏi chọn nhầm điểm
    onClickCapture: (e: RMouseEvent) => { if (drag.current.moved) { e.stopPropagation(); e.preventDefault(); drag.current.moved = false; } },
  };

  return { box, size, cam, setCam, flyTo, zoomAt, zMin, bind };
}
