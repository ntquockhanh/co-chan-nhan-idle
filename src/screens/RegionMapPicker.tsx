/**
 * Bản đồ một vực: chọn thế lực bằng triện son trên bản đồ.
 * - Bản đồ luôn thấy trọn (không cắt, không cuộn — người chơi chốt), lớn nhất có thể trong phần màn ngoài tiêu đề và cuộn giấy.
 * - Cuộn giấy nổi trên tranh (màn ngang: cột phải; màn dọc: dưới đáy): chưa chọn thì mô tả vực + danh sách thế lực,
 *   chọn một triện (hoặc một dòng trong danh sách) thì hiện thẻ thế lực. Bấm ra ngoài / Esc để đóng thẻ.
 * - Tên địa danh: địa danh lớn luôn hiện; địa danh nhỏ hiện dần khi chuột tới gần.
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
  /** thẻ thông tin thế lực đang chọn (hiện trong cuộn giấy) */
  detail?: ReactNode;
  /** mô tả vực (đầu cuộn giấy) */
  note?: ReactNode;
}

/** phần bề ngang màn ngang dành cho cuộn giấy (px) — khớp `.region-scroll` trong styles.css (340 + lề 16) */
const SCROLL_W = 356;
/** phần đáy màn dọc dành cho cuộn giấy (tỉ lệ chiều cao) — khớp `max-height` của `.region-scroll` màn dọc */
const SCROLL_H = 0.54;
/** vùng tiêu đề nổi trên tranh (px) */
const HEAD_H = 64;
/** chuột cách địa danh nhỏ dưới mức này (px ảnh gốc) thì tên nhỏ hiện ra */
const NEAR_R = 230;
/** tranh hẹp hơn mức này (px) thì chữ địa danh nhỏ tới mức không đọc được, bỏ hẳn */
const LABEL_MIN_W = 640;
/** triện cách nhau ít nhất ngần này (px); gần hơn thì đẩy ra để bấm được từng cái */
const PIN_GAP = 34;

export default function RegionMapPicker({ region, value, onChange, detail, note }: Props) {
  const map = REGION_MAPS[region];
  const factions = useMemo(() => factionsInRegion(region).filter((f) => map.pins[f.id]), [region, map]);
  const box = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const color = REGIONS[region].color;
  // triện đã ghi tên thế lực thì không ghi lại tên đó trên tranh
  const labels = REGION_LABELS[region]?.filter((l) => !factions.some((f) => f.name === l.name));
  /** phần có tranh: mép trên và chiều cao (px ảnh gốc) */
  const [top, mapH] = map.dark ?? [0, REGION_MAP_H];
  const [[bw, bh], setBox] = useState([0, 0]);
  const [pointer, setPointer] = useState<[number, number] | null>(null);
  /** thế lực đang rê chuột / tập trung trong danh sách cuộn giấy: triện của nó nổi lên trên bản đồ */
  const [lit, setLit] = useState<string | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setBox([el.clientWidth, el.clientHeight]);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  // thẻ đang mở: bấm ra ngoài (không phải cuộn giấy, không phải triện) hoặc nhấn Esc thì đóng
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

  // Khoảng trống cho bản đồ: dưới tiêu đề; màn ngang chừa cột phải cho cuộn giấy, màn dọc chừa phần đáy. Thu vừa trọn, đặt giữa.
  const wide = bw > bh;
  const aw = bw - (wide ? SCROLL_W : 0), ah = bh - HEAD_H - (wide ? 0 : bh * SCROLL_H);
  const k = aw > 0 && ah > 0 ? Math.min(aw / REGION_MAP_W, ah / mapH) : 0;
  const width = REGION_MAP_W * k;
  const fx = (aw - width) / 2;
  const fy = HEAD_H + (ah - mapH * k) / 2;

  // tranh nhỏ thì vài triện chồng lên nhau: đẩy từng cặp ra xa dần
  const pinAt = factions.map((f) => { const [px, py] = map.pins[f.id].at; return [fx + px * k, fy + (py - top) * k]; });
  if (k) for (let n = 0; n < 12; n++) for (let i = 0; i < pinAt.length; i++) for (let j = 0; j < i; j++) {
    const a = pinAt[i], b = pinAt[j], dx = a[0] - b[0] || 1, dy = a[1] - b[1], d = Math.hypot(dx, dy), push = (PIN_GAP - d) / 2;
    if (push > 0) { a[0] += (dx / d) * push; a[1] += (dy / d) * push; b[0] -= (dx / d) * push; b[1] -= (dy / d) * push; }
  }
  for (const a of pinAt) a[0] = Math.min(bw - 20, Math.max(20, a[0]));

  /** ghi vị trí chuột (toạ độ ảnh gốc) để hiện tên địa danh nhỏ ở gần; gộp theo khung hình */
  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !width) return;
    const r = e.currentTarget.getBoundingClientRect();
    const p: [number, number] = [((e.clientX - r.left) / width) * REGION_MAP_W, top + ((e.clientY - r.top) / width) * REGION_MAP_W];
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => setPointer(p));
  };

  return (
    <div className="map-picker">
      <div className="region-map-scroll" ref={box}>
        <div
          className={`map-frame region-map${map.dark ? " is-dark" : ""}`}
          style={{ ["--wall" as string]: color, left: fx, top: fy, width, aspectRatio: `${REGION_MAP_W} / ${mapH}` }}
          onPointerMove={track}
          onPointerLeave={() => setPointer(null)}
        >
          <img src={map.img} alt={`Bản đồ ${REGIONS[region].name}`} draggable={false} />
          {/* ảnh kiểu 2 không có chữ: vẽ tên địa danh lên */}
          {labels && width >= LABEL_MIN_W && (
            <svg className="region-labels" viewBox={`0 ${top} ${REGION_MAP_W} ${mapH}`} preserveAspectRatio="none" aria-hidden="true">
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
        </div>
        {/* triện nằm ngoài .map-frame để không bị mép tan của tranh làm mờ */}
        {factions.map((f, i) => {
          const on = value?.id === f.id;
          const { seat } = map.pins[f.id];
          return (
            <button
              key={f.id}
              type="button"
              className={`faction-pin ${on ? "on" : ""} ${lit === f.id ? "lit" : ""}`}
              style={{ left: pinAt[i][0], top: pinAt[i][1], ["--d" as string]: `${(i * 0.37) % 2.4}s` }}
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
      {/* cuộn giấy: mô tả vực + danh sách thế lực, hoặc thẻ thế lực đang chọn */}
      <aside className="region-scroll" ref={card}>
        <div className="rs-body">
          {value && detail ? (
            <>
              <button type="button" className="rs-back" onClick={() => onChange(null)}>← Các thế lực</button>
              {detail}
            </>
          ) : (
            <>
              {note && <p className="rs-note">{note}</p>}
              <ul className="rs-list">
                {factions.map((f) => (
                  <li key={f.id}>
                    <button type="button" onClick={() => { setLit(null); onChange(f); }}
                      onPointerEnter={() => setLit(f.id)} onPointerLeave={() => setLit(null)}
                      onFocus={() => setLit(f.id)} onBlur={() => setLit(null)}>
                      <span className="rs-seal" aria-hidden="true">{(FACTION_HAN[f.id] ?? f.name)[0]}</span>
                      {f.name}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
