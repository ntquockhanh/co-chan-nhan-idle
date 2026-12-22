import { useEffect, useRef, useState, type CSSProperties } from "react";
import { UiIcon } from "../../art/uiIcons";
import { PLACE_ART } from "../../data/placeArt";
import { CARAVAN_ART, CARAVAN_LEGS, NAV_MAP_ART, NAV_SPOTS, type NavPlace, type NavTab } from "../../data/navMap";
import { alongPath, caravanTrip, legAt } from "../../game/caravanTrip";
import { useStore } from "../../game/store";
import { CARAVAN_PREVIEW_MOVE_MS, CARAVAN_PREVIEW_MS, debugCaravan } from "../../debug/debugState";

interface Props {
  alerts: Partial<Record<NavTab, boolean>>;
  /** tên gia tộc / sơn trại hiện ở đầu bản đồ */
  title: string;
  onPick: (place: NavPlace) => void;
  /** chỉ đường: bong bóng nhắc trên một điểm (vd. mới vào game → Gia tộc nhận bản mệnh Cổ) */
  guide?: { id: string; text: string } | null;
}

/** thời gian phóng vào điểm trước khi chuyển cảnh (ms), khớp với hoạt ảnh nmapZoom trong CSS */
const ZOOM_MS = 240;
/** chuyển cảnh không diễn ra (lệnh bị bỏ qua) thì sau chừng này trả bản đồ về như cũ, khỏi mờ mất luôn */
const ZOOM_BACK_MS = 700;

/** đường mòn nối các điểm trong viewBox w×h, toạ độ % lấy theo bộ (x,y) hoặc (wx,wy) */
const trail = (w: number, h: number, wide: boolean) =>
  NAV_SPOTS.map((s, i) => `${i ? "L" : "M"}${((wide ? s.wx : s.x) * w / 100).toFixed(1)} ${((wide ? s.wy : s.y) * h / 100).toFixed(1)}`).join(" ");
const TRAIL_TALL = trail(90, 160, false);
const TRAIL_WIDE = trail(160, 90, true);

/** Bản đồ sơn trại phủ màn hình: bấm một điểm thì phóng vào điểm đó rồi chuyển cảnh */
export default function NavMap({ alerts, title, onPick, guide }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<string | null>(null);

  /** phóng vào vị trí nút vừa bấm, xong mới chuyển trang (then); giảm chuyển động thì chuyển ngay */
  const go = (btn: HTMLElement, then: () => void) => {
    if (zoom) return;
    const f = frame.current;
    if (!f || matchMedia("(prefers-reduced-motion: reduce)").matches) { then(); return; }
    const a = f.getBoundingClientRect(), b = btn.getBoundingClientRect();
    setZoom(`${b.left + b.width / 2 - a.left}px ${b.top + b.height / 2 - a.top}px`);
    setTimeout(then, ZOOM_MS);
    setTimeout(() => setZoom(null), ZOOM_MS + ZOOM_BACK_MS);
  };

  return (
    <div className="nmap">
      {/* tên nằm ngoài khung ảnh để không bị cắt khi ảnh phủ kín */}
      <h1 className="nmap-title">{title}</h1>
      <div ref={frame} className={`nmap-frame${zoom ? " is-zooming" : ""}`} style={zoom ? { transformOrigin: zoom } : undefined}>
        <div className="nmap-tall">
          {NAV_MAP_ART.tall ? <img className="nmap-art" src={NAV_MAP_ART.tall} alt="" /> : <InkBackdrop wide={false} />}
          {/* đường mòn vẽ tạm chỉ cần khi chưa có ảnh (ảnh đã có đường đi) */}
          {!NAV_MAP_ART.tall && <svg className="nmap-trail" viewBox="0 0 90 160" preserveAspectRatio="none" aria-hidden="true"><path d={TRAIL_TALL} /></svg>}
        </div>
        <div className="nmap-wide">
          {NAV_MAP_ART.wide ? <img className="nmap-art" src={NAV_MAP_ART.wide} alt="" /> : <InkBackdrop wide />}
          {!NAV_MAP_ART.wide && <svg className="nmap-trail" viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden="true"><path d={TRAIL_WIDE} /></svg>}
        </div>
        {/* bấm đoàn ngựa: vào trang Thương đoàn */}
        <Caravan onOpen={(btn) => go(btn, () => onPick("thuong-doan"))} />
        <ul className="nmap-spots">
          {NAV_SPOTS.map((s) => {
            // nơi có chấm báo khi một trang bên trong đang có việc
            const alert = s.tabs.some((x) => alerts[x.tab]);
            const tip = guide?.id === s.id ? guide.text : null;
            return (
            <li key={s.id} style={{ "--x": `${s.x}%`, "--y": `${s.y}%`, "--wx": `${s.wx}%`, "--wy": `${s.wy}%` } as CSSProperties}>
              <button className={`nmap-spot${tip ? " is-guide" : ""}`} onClick={(e) => { const id = s.id; go(e.currentTarget, () => onPick(id)); }}>
                {tip && <span className="nmap-guide">{tip}</span>}
                <span className={`nmap-seal${PLACE_ART[`st-${s.id}`] ? " has-art" : ""}`} aria-hidden="true">{PLACE_ART[`st-${s.id}`] ? <img src={PLACE_ART[`st-${s.id}`]} alt="" draggable={false} /> : <UiIcon name={s.icon} />}{alert && <i className="nmap-dot" />}</span>
                <span className="nmap-label"><b>{s.label}</b></span>
                {alert && !tip && <span className="sr-only"> — đang có việc</span>}
              </button>
            </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Vị trí đoàn ngựa lúc now (null khi không có thương đoàn). preview = DEV "chạy thử": gói cả quãng đường trong CARAVAN_PREVIEW_MS */
function caravanPos(now: number, preview: number | null) {
  const legs = CARAVAN_LEGS.tall.length;
  return preview !== null && now - preview < CARAVAN_PREVIEW_MS
    ? legAt(now - preview, CARAVAN_PREVIEW_MS, legs, CARAVAN_PREVIEW_MOVE_MS)
    : caravanTrip(now, legs);
}

/** Biến CSS đặt đoàn ngựa trên khung dọc (--x/--y) và ngang (--wx/--wy), hướng quay hình và độ mờ */
function caravanVars(pos: { leg: number; k: number }): Record<string, string> {
  const a = alongPath(CARAVAN_LEGS.tall[pos.leg], pos.k, 9, 16), b = alongPath(CARAVAN_LEGS.wide[pos.leg], pos.k, 16, 9);
  // khúc cuối: mờ dần khi đi gần ra khỏi rìa
  const fade = pos.leg === CARAVAN_LEGS.tall.length - 1 ? Math.min(1, (1 - pos.k) / 0.4) : 1;
  return { "--x": `${a.x}%`, "--y": `${a.y}%`, "--wx": `${b.x}%`, "--wy": `${b.y}%`, "--flip": String(a.dir), "--wflip": String(b.dir), opacity: String(fade) };
}

/** Đoàn ngựa thương đoàn: chỉ hiện khi thương đoàn đang ghé; đứng ở trạm, tới mốc thì đi hết một khúc sang trạm kế.
 *  Vị trí cập nhật theo từng khung hình (bản đồ chỉ vẽ lại mỗi giây: đi theo nhịp đó, hay bắt đầu đi trễ, sẽ bị giật);
 *  lúc đứng ở trạm thì không ghi gì vào DOM. */
function Caravan({ onOpen }: { onOpen: (btn: HTMLElement) => void }) {
  const preview = useStore(debugCaravan);
  const ref = useRef<HTMLButtonElement>(null);
  const pos = caravanPos(Date.now(), preview);
  const shown = !!pos;
  useEffect(() => {
    if (!shown || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0, last = "";
    const step = () => {
      const p = caravanPos(Date.now(), debugCaravan.get()), el = ref.current, key = p ? `${p.leg}:${p.k}` : "";
      if (p && el && key !== last) { last = key; for (const [k, v] of Object.entries(caravanVars(p))) el.style.setProperty(k, v); }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [shown]);
  if (!pos) return null;
  return (
    <button ref={ref} className="nmap-caravan" onClick={(e) => onOpen(e.currentTarget)} style={caravanVars(pos) as CSSProperties}>
      <img src={CARAVAN_ART} alt="" draggable={false} />
      <span className="nmap-label nmap-caravan-label"><b>Thương đoàn</b></span>
    </button>
  );
}

/** Nền tạm vẽ bằng mực khi chưa có ảnh bản đồ: núi xa, sườn đồi */
function InkBackdrop({ wide }: { wide: boolean }) {
  const id = wide ? "w" : "t";
  return (
    <svg className="nmap-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`nmap-far-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c3222" stopOpacity=".3" />
          <stop offset="1" stopColor="#3c3222" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`nmap-near-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a5a3c" stopOpacity=".2" />
          <stop offset="1" stopColor="#4a5a3c" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 19 C9 11 16 5 27 12 C36 4 47 0 58 9 C69 3 82 6 100 15 L100 40 L0 40 Z" fill={`url(#nmap-far-${id})`} />
      <path d="M0 40 C16 31 29 36 42 30 C56 25 71 34 100 27 L100 62 L0 62 Z" fill={`url(#nmap-near-${id})`} />
      <path d="M0 70 C20 62 38 67 56 62 C71 59 87 65 100 61 L100 88 L0 88 Z" fill={`url(#nmap-near-${id})`} />
      <path d="M0 94 C24 89 58 92 100 87" fill="none" stroke="#3c3222" strokeOpacity=".25" strokeWidth=".4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
