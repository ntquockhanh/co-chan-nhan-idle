import { useRef, useState } from "react";
import { playAncientSfx } from "../game/ancientSfx";

/** Màn chờ mây phủ giữa các cảnh: mây dâng lên (IN), đổi màn bên dưới, chờ ảnh sẵn sàng rồi rẽ mây sang hai bên (OUT) */
const VEIL_IN_MS = 360; // khớp hoạt ảnh mây dâng 0.36s: phủ xong mới đổi màn, khỏi dựng màn mới giữa lúc mây đang chạy
const VEIL_MIN_MS = 480;
const VEIL_MAX_MS = 900; // mạng chậm thì mở màn trước, ảnh hiện sau, khỏi bắt chờ
const VEIL_OUT_MS = 420; // khớp animation rẽ mây 0.42s trong styles.css

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const inView = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
};

/** Chờ ảnh đang thấy trong khung nhìn (img, image trong SVG, nền style="url(...)") giải mã xong; ảnh ẩn hay ở dưới thì không chờ */
function artReady() {
  const urls = [...document.querySelectorAll<HTMLElement | SVGImageElement>("#root img, #root image, #root [style*='url(']")]
    .filter(inView)
    .map((el) => el instanceof HTMLImageElement ? el.currentSrc || el.src
      : el instanceof SVGImageElement ? el.getAttribute("href")
      : el.style.backgroundImage.match(/url\("?(.*?)"?\)/)?.[1])
    .filter((u): u is string => !!u);
  return Promise.all(urls.map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); }));
}

/** Câu chữ chuyển cảnh đậm chất nguyên tác Cổ Chân Nhân (chính đạo tu tiên & ma đạo tu ma) */
const VEIL_LINES = [
  // Nguyên tác & Cổ đạo
  "Cổ đạo mịt mờ, đạp vân nhi hành…",
  "Nhân giả vạn vật chi linh, Cổ giả thiên địa chi tinh…",
  "Xuân Thu Thiền động, mây khói lưu chuyển…",
  "Vạn dặm Ngũ Vực, phong vân biến ảo…",
  // Tu tiên (chính đạo)
  "Vấn đạo trường sinh, bất hối tu hành…",
  "Tâm như chỉ thủy, ngộ đạo giữa mây ngàn…",
  "Thiên đạo vô tình, lấy chính tâm mà cầu tiên lộ…",
  "Khí quán không khiếu, một bước hướng cửu thiên…",
  "Đạp vân tầm tiên, vạn kiếp bất ma đạo tâm…",
  // Tu ma (ma đạo)
  "Ma tâm bất diệt, nghịch thiên mà hành…",
  "Thế gian vô thường, chỉ có vĩnh sinh đáng cầu…",
  "Một niệm thành tiên, một niệm hóa ma…",
  "Nhân sinh như mộng, ta tự bước con đường của ta…",
  "Trời chẳng dung ta, ta liền phá trời mà đi…",
  "Lấy sát chứng đạo, đạp lên gió máu mà tới…",
] as const;

/** veiled(fn): che màn bằng màn loading, chạy fn (đổi bước), mở ra khi màn mới đã sẵn sàng */
export function useVeil() {
  const [veil, setVeil] = useState<"off" | "in" | "out">("off");
  const [line, setLine] = useState<string>(VEIL_LINES[0]);
  const busy = useRef(false);
  const run = useRef(0);

  const veiled = async (fn: () => void) => {
    if (busy.current) return; // bấm liên tiếp khi đang chuyển thì bỏ qua
    busy.current = true;
    const id = ++run.current;
    setLine(VEIL_LINES[Math.floor(Math.random() * VEIL_LINES.length)]);
    const t0 = performance.now();
    playAncientSfx("cloud");
    setVeil("in");
    await sleep(VEIL_IN_MS);
    fn();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); // chờ màn mới vẽ ra
    await Promise.race([artReady(), sleep(VEIL_MAX_MS)]);
    // ảnh giải mã xong vẫn còn bước vẽ lên GPU: chờ thêm vài khung hình rồi mới rẽ mây cho mượt
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    await sleep(VEIL_MIN_MS - (performance.now() - t0));
    setVeil("out");
    busy.current = false; // mây đang rẽ thì nút bên dưới đã bấm được: phải nhận lần chuyển cảnh kế tiếp
    await sleep(VEIL_OUT_MS);
    if (run.current === id) setVeil("off"); // đã có lần chuyển cảnh mới thì để nó tự mở màn
  };

  const node = veil === "off" ? null : (
    <div className={`boot veil veil-cloud ${veil === "out" ? "done" : ""}`} role="status">
      <span className="vcloud vcloud-back" aria-hidden="true" />
      <span className="vcloud vcloud-left" aria-hidden="true" />
      <span className="vcloud vcloud-right" aria-hidden="true" />
      <span className="vcloud vcloud-front" aria-hidden="true" />
      <b className="veil-seal" aria-hidden="true">蠱</b>
      <small>{line}</small>
    </div>
  );
  return { veiled, node };
}
