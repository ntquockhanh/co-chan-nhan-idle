/**
 * Bản đồ một vực: chọn thế lực bằng cách chạm vào cờ trên bản đồ.
 * "Phóng to" cho bản đồ rộng gấp đôi, cuộn ngang — để đọc nhãn địa danh trên điện thoại.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { REGION_MAPS, REGION_MAP_W } from "../data/regionMaps";
import { factionsInRegion, type FactionDef } from "../data/factions";
import { REGIONS, type RegionId } from "../data/regions";

interface Props {
  region: RegionId;
  value: FactionDef | null;
  onChange: (f: FactionDef) => void;
}

export default function RegionMapPicker({ region, value, onChange }: Props) {
  const map = REGION_MAPS[region];
  const factions = useMemo(() => factionsInRegion(region), [region]);
  const [zoom, setZoom] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const color = REGIONS[region].color;
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Xếp nhãn tên không đè nhau: nhãn nào chạm nhãn trước thì đẩy xuống, nối về cờ bằng một vạch mảnh
  const layout = useMemo(() => {
    const k = width / REGION_MAP_W;
    const fs = width >= 600 ? 13 : 11.5;
    const rows: { f: FactionDef; x: number; y: number; ty: number; w: number }[] = [];
    const sorted = factions
      .filter((f) => map.pins[f.id])
      .map((f) => ({ f, x: map.pins[f.id].at[0] * k, y: map.pins[f.id].at[1] * k }))
      .sort((a, b) => a.y - b.y);
    const H = fs + 10;
    for (const p of sorted) {
      const w = p.f.name.length * fs * 0.6 + 16;
      let ty = p.y + 2;
      for (let guard = 0; guard < 20; guard++) {
        const hit = rows.find((r) => Math.abs(r.x - p.x) < (r.w + w) / 2 + 4 && Math.abs(r.ty - ty) < H + 2);
        if (!hit) break;
        ty = hit.ty + H + 3;
      }
      rows.push({ ...p, ty, w });
    }
    return rows;
  }, [width, factions, map]);

  // phóng to: cuộn tới thế lực đang chọn
  useEffect(() => {
    const el = scroller.current;
    if (!el || !zoom || !value) return;
    const pin = map.pins[value.id];
    if (!pin) return;
    el.scrollTo({ left: (pin.at[0] / REGION_MAP_W) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [zoom, value, map]);

  return (
    <div className="map-picker">
      <div className={`region-map-scroll ${zoom ? "zoomed" : ""}`} ref={scroller}>
        <div className="map-frame region-map" ref={frame} style={{ ["--wall" as string]: color }}>
          <img src={map.img} alt={`Bản đồ ${REGIONS[region].name}`} draggable={false} />
          {layout.map(({ f, x, y, ty }) => {
            const on = value?.id === f.id;
            const pin = map.pins[f.id];
            return (
              <div key={f.id} className={`faction-pin ${on ? "on" : ""}`}>
                <span className="pin-flag" style={{ left: x, top: y }} aria-hidden="true" />
                {ty - y > 6 && <span className="pin-leader" style={{ left: x, top: y, height: ty - y }} aria-hidden="true" />}
                <button
                  type="button"
                  className="pin-tag"
                  style={{ left: x, top: ty }}
                  aria-pressed={on}
                  aria-label={`${f.name}${pin?.seat ? ` — ${pin.seat}` : ""}`}
                  onClick={() => onChange(f)}
                >
                  {f.name}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="region-map-bar">
        <button className="btn" onClick={() => setZoom((z) => !z)}>{zoom ? "Thu nhỏ" : "Phóng to bản đồ"}</button>
        <span className="small muted">Chạm vào cờ để xem thế lực</span>
      </div>

      {/* hàng chọn nhanh */}
      <div className="map-chips" role="radiogroup" aria-label="Chọn thế lực">
        {factions.map((f) => (
          <button
            key={f.id}
            role="radio"
            aria-checked={value?.id === f.id}
            className={value?.id === f.id ? "on" : ""}
            style={{ ["--wall" as string]: color }}
            onClick={() => onChange(f)}
          >
            {f.name}
          </button>
        ))}
      </div>
    </div>
  );
}
