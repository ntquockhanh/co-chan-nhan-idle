import { useRef, useState } from "react";

/** Màn chờ giữa các bước: hiện ra (IN), đổi màn bên dưới, chờ ảnh màn mới tải xong (ít nhất MIN, tối đa MAX) rồi tan (OUT) */
const VEIL_IN_MS = 250;
const VEIL_MIN_MS = 900;
const VEIL_MAX_MS = 4000;
const VEIL_OUT_MS = 700; // khớp transition .boot trong index.html

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Chờ mọi ảnh đang có trên màn (img, image trong SVG, nền style="url(...)") giải mã xong */
function artReady() {
  const urls = [...document.querySelectorAll<HTMLElement | SVGImageElement>("#root img, #root image, #root [style*='url(']")]
    .map((el) => el instanceof HTMLImageElement ? el.currentSrc || el.src
      : el instanceof SVGImageElement ? el.getAttribute("href")
      : el.style.backgroundImage.match(/url\("?(.*?)"?\)/)?.[1])
    .filter((u): u is string => !!u);
  return Promise.all(urls.map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); }));
}

/** veiled(fn): che màn bằng màn loading, chạy fn (đổi bước), mở ra khi màn mới đã sẵn sàng */
export function useVeil() {
  const [veil, setVeil] = useState<"off" | "in" | "out">("off");
  const busy = useRef(false);

  const veiled = async (fn: () => void) => {
    if (busy.current) return; // bấm liên tiếp khi đang chuyển thì bỏ qua
    busy.current = true;
    const t0 = performance.now();
    setVeil("in");
    await sleep(VEIL_IN_MS);
    fn();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); // chờ màn mới vẽ ra
    await Promise.race([artReady(), sleep(VEIL_MAX_MS)]);
    await sleep(VEIL_MIN_MS - (performance.now() - t0));
    setVeil("out");
    await sleep(VEIL_OUT_MS);
    setVeil("off");
    busy.current = false;
  };

  const node = veil === "off" ? null : (
    <div className={`boot veil ${veil === "out" ? "done" : ""}`} role="status">
      <b aria-hidden="true">蠱</b><small>Đang mài mực…</small>
    </div>
  );
  return { veiled, node };
}
