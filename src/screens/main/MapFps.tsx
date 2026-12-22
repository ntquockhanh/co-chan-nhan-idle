import { useEffect, useRef } from "react";

/** Cập nhật số đo mỗi ngần này ms */
const EVERY_MS = 500;

/** DEV: số khung hình mỗi giây và khung hình chậm nhất trong nửa giây vừa qua (so bản đồ cũ với bản PixiJS) */
export default function MapFps({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0, last = 0, from = 0, n = 0, worst = 0;
    const loop = (t: number) => {
      if (last) { n++; worst = Math.max(worst, t - last); } else from = t;
      last = t;
      if (t - from >= EVERY_MS) {
        if (ref.current) ref.current.textContent = `${label} · ${Math.round((n * 1000) / (t - from))} hình/giây · chậm nhất ${Math.round(worst)} ms`;
        from = t; n = 0; worst = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [label]);
  return <div ref={ref} className="wmap-fps" aria-hidden="true" />;
}
