import { useEffect, useRef, useState, type CSSProperties } from "react";
import { UiIcon } from "../../art/uiIcons";
import { CLAN_MAP, CLAN_MAP_TALL, DUMMY_ART, FENCE_ART, homeMap, type NavTab, type SubSpot } from "../../data/navMap";
import { fenceLevel, hasFeature } from "../../game/home";
import type { Progress } from "../../game/types";

interface Props {
  place: "gia-toc" | "nha";
  p: Progress;
  alerts: Partial<Record<NavTab, boolean>>;
  onPick: (spot: SubSpot) => void;
}

/** Bản đồ con của Gia tộc / Nhà: ảnh khu đó, bấm từng công trình để mở trang của nó */
export default function PlaceMap({ place, p, alerts, onPick }: Props) {
  const tall = usePortrait();
  const map = place === "nha" ? homeMap(p.home.house, hasFeature(p, "vuon")) : tall ? CLAN_MAP_TALL : CLAN_MAP;
  const box = useRef<HTMLDivElement>(null);
  const fence = place === "nha" ? FENCE_ART[fenceLevel(p)] : null;
  // ảnh rộng hơn khung (điện thoại): mở ra ở giữa ảnh
  useEffect(() => { const b = box.current; if (b) b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; }, [place, tall]);
  return (
    <div ref={box} className={`pmap pmap-${map.fit}`} style={{ "--ratio": map.ratio } as CSSProperties}>
      <div className="pmap-frame">
        <img className="nmap-art" src={map.art} alt="" draggable={false} />
        {place === "nha" && <img className="pmap-dummy" src={DUMMY_ART} alt="" draggable={false} />}
        {fence && <img className="pmap-fence" src={fence} alt="" draggable={false} />}
        <ul className="nmap-spots">
          {map.spots.map((s) => {
            const open = s.tabs.length > 0;
            const alert = s.tabs.some((x) => alerts[x.tab]);
            return (
              <li key={s.id} style={{ "--x": `${s.x}%`, "--y": `${s.y}%`, "--wx": `${s.x}%`, "--wy": `${s.y}%` } as CSSProperties}>
                <button className={`nmap-spot${open ? "" : " is-locked"}`} disabled={!open} onClick={() => onPick(s)}>
                  <span className="nmap-seal" aria-hidden="true"><UiIcon name={open ? s.icon : "lock"} />{alert && <i className="nmap-dot" />}</span>
                  <span className="nmap-label"><b>{s.label}</b>{!open && <small>chưa mở</small>}</span>
                  {alert && <span className="sr-only"> — đang có việc</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** màn đứng (điện thoại) thì dùng ảnh dọc */
function usePortrait() {
  const [q] = useState(() => matchMedia("(orientation: portrait)"));
  const [on, setOn] = useState(q.matches);
  useEffect(() => { const f = () => setOn(q.matches); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, [q]);
  return on;
}
