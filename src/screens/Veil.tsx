import { useRef, useState } from "react";
import { playAncientSfx } from "../game/ancientSfx";

/** Màn chờ mây phủ giữa các cảnh: mây dâng lên (IN), đổi màn bên dưới, chờ ảnh sẵn sàng rồi rẽ mây sang hai bên (OUT) */
const VEIL_IN_MS = 220; // khớp hoạt ảnh mây dâng 0.22s: phủ xong mới đổi màn, khỏi dựng màn mới giữa lúc mây đang chạy
const VEIL_MIN_MS = 260;
const VEIL_MAX_MS = 500; // mạng chậm thì mở màn trước, ảnh hiện sau, khỏi bắt chờ
const VEIL_OUT_MS = 260; // khớp animation rẽ mây 0.26s trong styles.css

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

/** Cỡ tranh mây (px): mây mềm sẵn nên vẽ nhỏ rồi để card đồ họa kéo giãn ra cả màn */
const CLOUD_PX = 128;
/** Một đám mây: [bán kính ngang, dọc, tâm x, y (phần của tấm), độ đục ở tâm, ở quãng giữa, mốc quãng giữa, mốc tan hết] */
type Puff = [number, number, number, number, number, number, number, number];
/** Bốn tấm mây: màu tâm, màu quãng giữa, các đám (đám đầu nằm trên cùng) */
const CLOUDS: Record<"back" | "left" | "right" | "front", { core: string; rim: string; puffs: Puff[] }> = {
  back: { core: "249,245,236", rim: "212,206,194", puffs: [[.4, .38, .16, .24, .94, .62, .55, .8], [.46, .42, .52, .18, .96, .64, .56, .82], [.42, .38, .86, .26, .92, .58, .55, .8], [.48, .44, .32, .66, .95, .6, .56, .82], [.46, .42, .74, .68, .94, .58, .56, .82]] },
  left: { core: "253,251,245", rim: "224,218,206", puffs: [[.52, .4, .36, .28, .92, .58, .56, .82], [.56, .44, .48, .58, .94, .6, .58, .84], [.48, .38, .28, .84, .92, .54, .55, .8]] },
  right: { core: "253,251,245", rim: "224,218,206", puffs: [[.52, .4, .64, .26, .92, .58, .56, .82], [.56, .44, .52, .56, .94, .6, .58, .84], [.48, .38, .72, .84, .92, .54, .55, .8]] },
  front: { core: "255,255,255", rim: "238,232,218", puffs: [[.36, .42, .2, .72, .92, .56, .58, .84], [.44, .48, .52, .66, .94, .58, .6, .85], [.38, .44, .84, .72, .92, .56, .58, .84]] },
};
/** Vẽ một tấm mây lên canvas nhỏ */
function paintCloud(el: HTMLCanvasElement | null, { core, rim, puffs }: (typeof CLOUDS)["back"]) {
  const g = el?.getContext("2d");
  if (!g) return;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CLOUD_PX, CLOUD_PX);
  for (const [rx, ry, x, y, a, b, mid, end] of [...puffs].reverse()) {
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, `rgba(${core},${a})`); r.addColorStop(mid, `rgba(${rim},${b})`); r.addColorStop(end, `rgba(${rim},0)`);
    g.setTransform(rx * CLOUD_PX, 0, 0, ry * CLOUD_PX, x * CLOUD_PX, y * CLOUD_PX);
    g.fillStyle = r; g.fillRect(-1, -1, 2, 2);
  }
}
/** Bốn tấm mây của màn phủ. Trước đây là nền gradient CSS to hơn cả màn: mỗi lần chuyển cảnh card đồ họa vẽ lại từ đầu, đứng 0,2–0,3 giây */
export const VEIL_CLOUDS = (["back", "left", "right", "front"] as const).map((k) =>
  <canvas key={k} ref={(el) => paintCloud(el, CLOUDS[k])} width={CLOUD_PX} height={CLOUD_PX} className={`vcloud vcloud-${k}`} aria-hidden="true" />);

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
      {VEIL_CLOUDS}
      <b className="veil-seal" aria-hidden="true">蠱</b>
      <small>{line}</small>
    </div>
  );
  return { veiled, node };
}
