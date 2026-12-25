/** Màn chiếu đoạn phim Vạn Ngã phủ kín trận: hiện mờ dần lên trên sân, chiếu hết hoặc bấm Bỏ qua thì gọi `onDone` */
import { useEffect, useRef, useState } from "react";
import { createFilm, FILM_H, FILM_SEC, FILM_W, warmFilm } from "../../art/vanNgaFilm";
import { playFilm } from "../../combat/skillSfx";
import { useFx } from "../../game/fxLevel";
import "./vanNgaFilm.css";

const LOAD_MS = 1500; // hình chưa tải kịp thì chờ tối đa chừng này rồi chiếu luôn
const LITE_W = 960; // mức nhẹ: vẽ khung nhỏ hơn cho máy yếu

/** `left`: đích ở bên trái thì lật phim cho đại quân lao đúng hướng · `rate`: tốc độ chiếu, theo nút 2× của trận */
export default function VanNgaFilm({ left, rate = 1, onDone }: { left: boolean; rate?: number; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), skip = useRef<HTMLButtonElement>(null), done = useRef(onDone), lite = useFx() !== "day-du", [on, setOn] = useState(false);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    const el = canvas.current!, g = el.getContext("2d")!, draw = createFilm(lite);
    el.width = Math.round(Math.min(lite ? LITE_W : FILM_W, el.clientWidth * Math.min(2, devicePixelRatio || 1))); el.height = Math.round((el.width * FILM_H) / FILM_W); g.scale(el.width / FILM_W, el.height / FILM_H);
    let t = 0, last = 0, raf = 0, off = false;
    const step = (now: number) => { t += (Math.min(250, now - last) / 1000) * rate; last = now; if (t >= FILM_SEC) { done.current(); return; } draw(g, t); raf = requestAnimationFrame(step); };
    void Promise.race([warmFilm(), new Promise((r) => setTimeout(r, LOAD_MS))]).then(() => { if (off) return; draw(g, 0); setOn(true); last = performance.now(); raf = requestAnimationFrame(step); });
    return () => { off = true; cancelAnimationFrame(raf); };
  }, [lite, rate]);
  useEffect(() => { skip.current?.focus({ preventScroll: true }); return playFilm(rate); }, [rate]);
  return (
    <div className={`vn-film${on ? " is-on" : ""}`} role="group" aria-label="Sát chiêu Vạn Ngã">
      <canvas ref={canvas} className={left ? "is-left" : undefined} aria-hidden="true" />
      <button ref={skip} type="button" className="bskill-mini-btn" onClick={onDone}>Bỏ qua</button>
    </div>
  );
}
