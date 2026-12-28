import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type MouseEvent as RMouseEvent } from "react";
import { WORLD_H, WORLD_W, type Rect } from "../../data/worldMap";

/** Máy quay bản đồ lớn: tâm (toạ độ Ngũ Vực) và độ phóng (pixel màn / pixel tranh Ngũ Vực) */
export interface Cam { x: number; y: number; z: number }

/** Kéo quá số pixel này thì tính là kéo, không tính là bấm */
const DRAG_PX = 5;
/** Độ nhạy cuộn chuột khi phóng */
const WHEEL_K = 0.0015;
/** Thời gian bay tới một chỗ (ms) */
const FLY_MS = 450;
/** Cuộn chuột: độ phóng đuổi theo mức đích, mỗi ms rút ngắn khoảng cách theo hằng số thời gian này (ms) */
const WHEEL_EASE_MS = 90;
/** Kéo / bay ngang: chỉ dời các lớp bằng CSS, quá số pixel này (hoặc lúc dừng) mới cho React vẽ lại cả màn bản đồ */
export const PAN_COMMIT = 160;
/** Phóng: cũng chỉ dời các lớp, lệch quá ngần này lần (hoặc lúc dừng) mới cho React vẽ lại */
const ZOOM_COMMIT = Math.log(1.25);
/** Máy quay đứng yên ngần này ms thì vẽ nét lại các lớp (lúc dời thì để card đồ họa kéo giãn ảnh có sẵn) */
const REST_MS = 160;

/**
 * Kéo để di, cuộn chuột / chụm hai ngón để phóng (giữ điểm dưới tay đứng yên), bay tới một chỗ.
 * `zMaxOf(cỡ khung)`: phóng tối đa; phóng tối thiểu là vừa khít khung `bounds` (mặc định cả Ngũ Vực).
 */
export function useWorldCamera(zMaxOf: (s: { w: number; h: number }) => number, bounds: Rect = { x: 0, y: 0, w: WORLD_W, h: WORLD_H }) {
  const { x: bx, y: by, w: BW, h: BH } = bounds;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const zMax = size.w ? zMaxOf(size) : 1;
  const [cam, setCamRaw] = useState<Cam>({ x: bx + BW / 2, y: by + BH / 2, z: 0 });
  const camRef = useRef(cam);
  const fly = useRef(0);
  /** cuộn chuột đang đuổi theo mức đích; t = 0 khi không chạy */
  const wheel = useRef({ z: 0, sx: 0, sy: 0, t: 0 });
  const zMin = size.w ? Math.min(size.w / BW, size.h / BH) : 0;

  /** Giữ máy quay trong tranh: phóng trong [zMin, zMax], tâm không trôi khỏi mép */
  const clamp = useCallback((c: Cam): Cam => {
    const z = Math.min(Math.max(c.z, zMin), Math.max(zMin, zMax));
    const hw = size.w / (2 * z), hh = size.h / (2 * z);
    const x = BW > 2 * hw ? Math.min(Math.max(c.x, bx + hw), bx + BW - hw) : bx + BW / 2;
    const y = BH > 2 * hh ? Math.min(Math.max(c.y, by + hh), by + BH - hh) : by + BH / 2;
    return { x, y, z };
  }, [size.w, size.h, zMin, zMax, bx, by, BW, BH]);

  /** máy quay của lần React vẽ gần nhất, và lớp vẽ riêng (PixiJS) cần báo khi máy quay dời mà React chưa vẽ lại */
  const shown = useRef(cam), live = useRef<((c: Cam) => void) | null>(null);
  /** bản đồ giao cách đặt mọi thứ theo một máy quay bất kỳ; `ok` = false (đang mở thẻ, tuyến đường…) thì lúc phóng phải để React vẽ */
  const rig = useRef<{ ok: boolean; place: (c: Cam) => void }>({ ok: false, place: () => {} });
  /** các lớp đang đặt ở độ phóng khác lần React vẽ gần nhất */
  const bent = useRef(false), rest = useRef(0);
  const shift = useCallback(() => {
    const s = shown.current, v = camRef.current, k = v.z === s.z ? s.z : 0, dx = (s.x - v.x) * k, dy = (s.y - v.y) * k;
    box.current?.querySelectorAll<HTMLElement>(":scope > .wmap-world, :scope > .wmap-ov").forEach((el) => { el.style.translate = dx || dy ? `${dx}px ${dy}px` : ""; });
    // cùng độ phóng mà trước đó đã đặt lệch: đặt lại đúng chỗ React đã vẽ, vì React không biết các lớp vừa bị dời
    if (!k || bent.current) { rig.current.place(k ? s : v); bent.current = !k; }
    if (dx || dy || !k) live.current?.(v);
  }, []);
  /** Đánh dấu bản đồ đang dời (styles.css: tách lớp cho card đồ họa), đứng yên một lúc thì bỏ */
  const stir = useCallback(() => {
    box.current?.setAttribute("data-moving", "");
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => box.current?.removeAttribute("data-moving"), REST_MS);
  }, []);
  /** `settle` = false: đang kéo / phóng dở, được phép chỉ dời lớp chứ chưa vẽ lại */
  const setCam = useCallback((c: Cam, settle = true) => {
    const v = clamp(c), s = shown.current, loose = v.z === s.z || (s.z > 0 && rig.current.ok);
    camRef.current = v;
    stir();
    if (loose) shift();
    if (settle || !loose || Math.abs(Math.log(v.z / s.z)) > ZOOM_COMMIT || Math.max(Math.abs(v.x - s.x), Math.abs(v.y - s.y)) * s.z > PAN_COMMIT) setCamRaw(v);
  }, [clamp, shift, stir]);
  useLayoutEffect(() => { shown.current = cam; shift(); }, [cam, shift]);
  /** Theo ngón tay / chuột: gom mọi cú dời trong một khung hình rồi mới đặt lại lớp một lần */
  const pan = useRef(0);
  const follow = (c: Cam) => {
    camRef.current = clamp(c);
    if (!pan.current) pan.current = requestAnimationFrame(() => { pan.current = 0; setCam(camRef.current, false); });
  };

  // đo khung
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Bay tới (x, y, z) mượt; người chơi chọn giảm chuyển động thì nhảy thẳng */
  const flyTo = useCallback((to: Cam) => {
    cancelAnimationFrame(fly.current); wheel.current.t = 0;
    const from = camRef.current, end = clamp(to);
    if (!from.z || matchMedia("(prefers-reduced-motion: reduce)").matches) { setCam(end); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / FLY_MS), e = 1 - (1 - k) ** 3;
      setCam({ x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e, z: end.z === from.z ? from.z : Math.exp(Math.log(from.z) + (Math.log(end.z) - Math.log(from.z)) * e) }, k >= 1);
      if (k < 1) fly.current = requestAnimationFrame(step);
    };
    fly.current = requestAnimationFrame(step);
  }, [clamp, setCam]);
  useEffect(() => () => { cancelAnimationFrame(fly.current); cancelAnimationFrame(pan.current); clearTimeout(rest.current); }, []);

  /** Máy quay sau khi phóng theo hệ số k quanh điểm màn (sx, sy) */
  const zoomAt = useCallback((k: number, sx: number, sy: number): Cam => {
    const c = camRef.current;
    const z = Math.min(Math.max(c.z * k, zMin), zMax);
    const wx = c.x + (sx - size.w / 2) / c.z, wy = c.y + (sy - size.h / 2) / c.z;
    const at = (z: number): Cam => ({ x: wx - (sx - size.w / 2) / z, y: wy - (sy - size.h / 2) / z, z });
    // giới hạn làm đổi độ phóng: tính lại tâm theo độ phóng thật để điểm dưới tay vẫn đứng yên (không trôi)
    return at(clamp(at(z)).z);
  }, [clamp, size.w, size.h, zMin, zMax]);

  /** Phóng mượt tới mức z quanh điểm màn (sx, sy): dùng cho nút +/− */
  const zoomTo = useCallback((z: number, sx: number, sy: number) => {
    const c = camRef.current, k = Math.min(Math.max(z, zMin), zMax) / c.z;
    const wx = c.x + (sx - size.w / 2) / c.z, wy = c.y + (sy - size.h / 2) / c.z;
    flyTo({ x: wx - (wx - c.x) / k, y: wy - (wy - c.y) / k, z: c.z * k });
  }, [flyTo, size.w, size.h, zMin, zMax]);

  // cuộn chuột: cộng dồn vào mức đích, mỗi khung hình đuổi dần theo (không nhảy bậc). Cần listener không passive để chặn cuộn trang
  const zoomRef = useRef((_k: number, _sx: number, _sy: number, _settle: boolean) => {});
  zoomRef.current = (k, sx, sy, settle) => setCam(zoomAt(k, sx, sy), settle);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const step = (now: number) => {
      const W = wheel.current, c = camRef.current;
      // mốc giờ của khung hình có thể sớm hơn lúc ghi cú cuộn: không cho âm, kẻo bước đầu phóng ngược chiều
      const e = 1 - Math.exp(-Math.max(0, now - W.t) / WHEEL_EASE_MS);
      W.t = Math.max(W.t, now);
      const d = Math.log(W.z / c.z), done = Math.abs(d) < 0.003;
      zoomRef.current(done ? W.z / c.z : Math.exp(d * e), W.sx, W.sy, done);
      // mức đích đã kẹp trong [zMin, zMax] nên luôn tới được: chỉ dừng khi tới nơi
      if (!done) fly.current = requestAnimationFrame(step);
      else W.t = 0;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const W = wheel.current, r = el.getBoundingClientRect();
      // hoạt ảnh trước đã dừng (xong, hoặc bị kéo / bay cắt ngang) thì lấy mức đang có làm gốc
      const live = W.t > 0;
      if (!live) { cancelAnimationFrame(fly.current); W.z = camRef.current.z; }
      W.z = Math.min(Math.max(W.z * Math.exp(-e.deltaY * WHEEL_K), zMin), zMax);
      W.sx = e.clientX - r.left; W.sy = e.clientY - r.top;
      if (!live) { W.t = performance.now(); fly.current = requestAnimationFrame(step); }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zMin, zMax]);

  // kéo (một ngón / chuột) và chụm (hai ngón)
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ moved: false, sx: 0, sy: 0, pinch: 0 });
  const lift = (e: RPointerEvent<HTMLDivElement>) => {
    pts.current.delete(e.pointerId); drag.current.pinch = 0;
    cancelAnimationFrame(pan.current); pan.current = 0;
    if (camRef.current !== shown.current) setCam(camRef.current); // buông tay: vẽ lại đúng chỗ đang nhìn trước khi nhận cú bấm
  };
  const bind = {
    onPointerDown: (e: RPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      cancelAnimationFrame(fly.current); wheel.current.t = 0;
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
          follow(zoomAt(dist / d.pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top));
        }
        d.pinch = dist;
        return;
      }
      follow({ x: c.x - (e.clientX - prev.x) / c.z, y: c.y - (e.clientY - prev.y) / c.z, z: c.z });
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    // vừa kéo xong thì nuốt cú bấm, khỏi chọn nhầm điểm
    onClickCapture: (e: RMouseEvent) => { if (drag.current.moved) { e.stopPropagation(); e.preventDefault(); drag.current.moved = false; } },
  };

  return { box, size, cam, setCam, flyTo, zoomTo, zMin, bind, live, rig };
}
