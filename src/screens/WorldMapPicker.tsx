/**
 * Bản đồ Ngũ Vực bấm được (ảnh src/assets/art/ban-do-ngu-vuc.jpg).
 * Ranh giới và lớp tô mép loang của từng vực tách từ chính màu của tranh (worldMapShapes.ts, tự sinh).
 * Đổi ảnh bản đồ: thay file rồi chạy `node tools/ngu-vuc-mask.mjs`.
 */
import { useEffect, useRef } from "react";
import mapUrl from "../assets/art/ban-do-ngu-vuc.jpg";
import { REGIONS, type RegionId } from "../data/regions";
import { WORLD_SHAPES } from "./worldMapShapes";

const W = 1536, H = 1024;

/** Màu giới bích của từng vực (theo chú thích trên bản đồ) */
const WALL: Record<RegionId, string> = {
  "bac-nguyen": "#9be38f",
  "tay-mac": "#ff9a3c",
  "trung-chau": "#ffe27a",
  "dong-hai": "#62b4ff",
  "nam-cuong": "#b98cff",
};

const ORDER: RegionId[] = ["trung-chau", "bac-nguyen", "nam-cuong", "dong-hai", "tay-mac"];

/** Đỉnh của ranh giới vực (toạ độ ảnh gốc) */
const vertices = (id: RegionId) => {
  const n = WORLD_SHAPES[id].path.match(/\d+/g)!.map(Number);
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
};
/** Trọng tâm diện tích của vực */
const centroid = (id: RegionId): [number, number] => {
  const p = vertices(id);
  let a = 0, cx = 0, cy = 0;
  p.forEach(([x0, y0], i) => {
    const [x1, y1] = p[(i + 1) % p.length], c = x0 * y1 - x1 * y0;
    a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  });
  return [cx / (3 * a), cy / (3 * a)];
};
/** Giữa bề ngang của vực tại độ cao y (đoạn cắt dài nhất của đường ngang với ranh giới) */
const midX = (id: RegionId, y: number) => {
  const p = vertices(id), xs: number[] = [];
  p.forEach(([x0, y0], i) => {
    const [x1, y1] = p[(i + 1) % p.length];
    if ((y0 > y) !== (y1 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
  });
  xs.sort((a, b) => a - b);
  let best = [0, 0];
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]];
  return (best[0] + best[1]) / 2;
};
/** Chỗ đặt tên vực: Tây Mạc – Trung Châu – Đông Hải cùng một hàng ngang (độ cao tâm Trung Châu), mỗi tên ở giữa bề ngang vực mình;
 *  Bắc Nguyên, Nam Cương ở trọng tâm vực */
const ROW_Y = centroid("trung-chau")[1];
const LABEL_AT = Object.fromEntries(
  ORDER.map((id) => [id, id === "bac-nguyen" || id === "nam-cuong" ? centroid(id) : [midX(id, ROW_Y), ROW_Y]]),
) as Record<RegionId, [number, number]>;

interface Props {
  value: RegionId | null;
  onChange: (r: RegionId) => void;
}

/** Ảnh mép loang của một vực, đặt đúng chỗ trên bản đồ (dùng trong <mask>) */
function TintImage({ id, black }: { id: RegionId; black?: boolean }) {
  const t = WORLD_SHAPES[id].tint;
  return <image href={t.url} x={t.x} y={t.y} width={t.w} height={t.h} preserveAspectRatio="none" filter={black ? "url(#map-to-black)" : undefined} />;
}

export default function WorldMapPicker({ value, onChange }: Props) {
  const scroller = useRef<HTMLDivElement>(null);

  // màn dọc: bản đồ cao kín màn và cuộn ngang → mở ra ở giữa (Trung Châu)
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);

  return (
    <div className="map-picker">
      <div className="map-scroll" ref={scroller}>
      <div className="map-frame">
        <img src={mapUrl} alt="Bản đồ Ngũ Vực: Bắc Nguyên, Tây Mạc, Trung Châu, Đông Hải, Nam Cương" draggable={false} />
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            {/* biến ảnh mép loang (trắng) thành đen, giữ độ trong — để khoét lỗ trong lớp làm tối */}
            <filter id="map-to-black">
              <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
            </filter>
            {ORDER.map((id) => (
              <mask key={id} id={`map-tint-${id}`} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H} style={{ maskType: "alpha" }}>
                <TintImage id={id} />
              </mask>
            ))}
            {value && (
              <mask id="map-dim-mask" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
                <rect width={W} height={H} fill="#fff" />
                <TintImage id={value} black />
              </mask>
            )}
          </defs>

          {/* làm tối các vực không được chọn, mép tan dần quanh vực đã chọn */}
          {value && <rect className="map-dim" width={W} height={H} mask="url(#map-dim-mask)" />}

          {ORDER.map((id) => (
            <g
              key={id}
              className={`map-region ${value === id ? "active" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${REGIONS[id].name} — ${REGIONS[id].factionLabel.toLowerCase()}`}
              aria-pressed={value === id}
              onClick={() => onChange(id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onChange(id))}
            >
              <rect className="map-tint" width={W} height={H} fill={WALL[id]} mask={`url(#map-tint-${id})`} />
              <path className="map-hit" d={WORLD_SHAPES[id].path} />
              {/* tên vực hiện khi rê chuột / chọn bằng bàn phím */}
              <text className="map-name" x={LABEL_AT[id][0]} y={LABEL_AT[id][1]} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
                {REGIONS[id].name}
              </text>
            </g>
          ))}
        </svg>
      </div>
      </div>
    </div>
  );
}
