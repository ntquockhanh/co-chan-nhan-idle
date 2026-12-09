/**
 * Bản đồ một vực: chọn thế lực bằng cờ trên bản đồ.
 * - Mỗi thế lực là một triện son nhỏ khắc chữ Hán của nó, có vòng mực loang nhẹ; rê chuột / tập trung bàn phím thì hiện tên.
 *   Bấm (chạm) triện thì mở thẻ thông tin.
 * - Thẻ đứng yên tới khi bấm ra ngoài, bấm lại cờ đó, hoặc nhấn Esc; tự chọn phía ít che cờ khác nhất.
 * - Tên địa danh: chỉ địa danh lớn luôn hiện; địa danh nhỏ hiện dần khi chuột tới gần.
 * Màn dọc: bản đồ cao kín phần màn còn lại, vuốt ngang để xem hết.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { REGION_MAPS, REGION_MAP_W, REGION_MAP_H } from "../data/regionMaps";
import { REGION_LABELS } from "../data/regionLabels";
import { FACTION_HAN, factionsInRegion, type FactionDef } from "../data/factions";
import { REGIONS, type RegionId } from "../data/regions";

interface Props {
  region: RegionId;
  value: FactionDef | null;
  /** null = đóng thẻ */
  onChange: (f: FactionDef | null) => void;
  /** thẻ thông tin thế lực đang chọn, đặt cạnh cờ của nó */
  detail?: ReactNode;
}

/** bề ngang tối đa của thẻ thông tin (px) */
const CARD_W = 320;
/** chiều cao ước lượng của thẻ (px), dùng để chọn phía đặt thẻ */
const CARD_H = 250;
/** quầng mực của thẻ tràn ra ngoài thẻ (px) — khớp `inset` của `.fs-paper::before` */
const HALO = 32;
/** chuột cách địa danh nhỏ dưới mức này (px ảnh gốc) thì tên nhỏ hiện ra */
const NEAR_R = 230;

/** vị trí thẻ; `up` = `top` là mép dưới của thẻ (thẻ nằm trên cờ, cao bao nhiêu cũng sát cờ) */
type Rect = { left: number; top: number; up?: boolean };

export default function RegionMapPicker({ region, value, onChange, detail }: Props) {
  const map = REGION_MAPS[region];
  const factions = useMemo(() => factionsInRegion(region).filter((f) => map.pins[f.id]), [region, map]);
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const color = REGIONS[region].color;
  const labels = REGION_LABELS[region];
  const [width, setWidth] = useState(0);
  const [pointer, setPointer] = useState<[number, number] | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // màn dọc: bản đồ rộng hơn màn → mở ra ở giữa
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [region]);

  // màn dọc: mở thẻ thì cuộn tới cờ của nó
  useEffect(() => {
    const el = scroller.current;
    const pin = value && map.pins[value.id];
    if (!el || !pin || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: (pin.at[0] / REGION_MAP_W) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [value, map]);

  // thẻ đang mở: bấm ra ngoài (không phải thẻ, không phải cờ) hoặc nhấn Esc thì đóng
  useEffect(() => {
    if (!value) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!card.current?.contains(t) && !t.closest(".faction-pin")) onChange(null);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onChange(null); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [value, onChange]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** ghi vị trí chuột (toạ độ ảnh gốc) để hiện tên địa danh nhỏ ở gần; gộp theo khung hình */
  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !width) return;
    const r = e.currentTarget.getBoundingClientRect();
    const p: [number, number] = [((e.clientX - r.left) / width) * REGION_MAP_W, ((e.clientY - r.top) / width) * REGION_MAP_W];
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => setPointer(p));
  };

  const k = width / REGION_MAP_W;
  const frameH = (width * REGION_MAP_H) / REGION_MAP_W;
  const pins = factions.map((f) => ({ f, x: map.pins[f.id].at[0] * k, y: map.pins[f.id].at[1] * k }));

  // Thẻ: thử dưới / trên / phải / trái cờ, chọn phía che ít cờ khác nhất và ít tràn khỏi bản đồ nhất
  const sel = pins.find((p) => p.f.id === value?.id);
  const cardW = Math.min(CARD_W, width - 2 * HALO);
  const place = (): Rect => {
    if (!sel) return { left: 0, top: 0 };
    const clampX = (l: number) => Math.min(Math.max(l, HALO), width - cardW - HALO);
    const clampY = (t: number) => (frameH < CARD_H ? (frameH - CARD_H) / 2 : Math.min(Math.max(t, 0), frameH - CARD_H));
    const options: Rect[] = [
      { left: clampX(sel.x - cardW / 2), top: sel.y + HALO },
      { left: clampX(sel.x - cardW / 2), top: sel.y - 24 - HALO, up: true },
      { left: sel.x + HALO + 6, top: clampY(sel.y - CARD_H / 2) },
      { left: sel.x - HALO - cardW, top: clampY(sel.y - CARD_H / 2) },
    ];
    const cost = ({ left, top: t, up }: Rect) => {
      const top = up ? t - CARD_H : t;
      const over = Math.max(0, -top) + Math.max(0, top + CARD_H - frameH) + Math.max(0, HALO - left) + Math.max(0, left + cardW + HALO - width);
      const covered = pins.filter((p) => p !== sel && p.x > left - 14 && p.x < left + cardW + 14 && p.y > top - 14 && p.y < top + CARD_H + 26).length;
      return over * 3 + covered * 60;
    };
    return options.reduce((best, o) => (cost(o) < cost(best) ? o : best));
  };
  const at = place();

  return (
    <div className="map-picker">
      <div className="region-map-scroll" ref={scroller}>
        <div
          className="map-frame region-map"
          ref={frame}
          style={{ ["--wall" as string]: color }}
          onPointerMove={track}
          onPointerLeave={() => setPointer(null)}
        >
          <img src={map.img} alt={`Bản đồ ${REGIONS[region].name}`} draggable={false} />
          {/* ảnh kiểu 2 không có chữ: vẽ tên địa danh lên */}
          {labels && (
            <svg className="region-labels" viewBox={`0 0 ${REGION_MAP_W} ${REGION_MAP_H}`} preserveAspectRatio="none" aria-hidden="true">
              {labels.map((l) => {
                const near = !l.big && pointer && Math.hypot(pointer[0] - l.at[0], pointer[1] - l.at[1]) < NEAR_R;
                return (
                  <text key={l.name} x={l.at[0]} y={l.at[1]} className={l.big ? "big" : near ? "near" : undefined} textAnchor="middle" dominantBaseline="central">
                    {l.name}
                  </text>
                );
              })}
            </svg>
          )}
          {pins.map(({ f, x, y }, i) => {
            const on = value?.id === f.id;
            const seat = map.pins[f.id].seat;
            return (
              <button
                key={f.id}
                type="button"
                className={`faction-pin ${on ? "on" : ""}`}
                style={{ left: x, top: y, ["--d" as string]: `${(i * 0.37) % 2.4}s` }}
                aria-pressed={on}
                aria-label={`${f.name}${seat ? ` — ${seat}` : ""}`}
                onClick={() => onChange(on ? null : f)}
              >
                <span className="pin-seal" aria-hidden="true">{(FACTION_HAN[f.id] ?? f.name)[0]}</span>
                <span className="pin-name" aria-hidden="true">{f.name}</span>
              </button>
            );
          })}
        </div>
        {/* thẻ nằm ngoài .map-frame để không bị mép tan của bản đồ làm mờ */}
        {sel && detail && (
          <div className={`pin-card ${at.up ? "up" : ""}`} ref={card} style={{ left: at.left, top: at.top, width: cardW }}>
            {detail}
          </div>
        )}
      </div>
    </div>
  );
}
