/**
 * Bản đồ Ngũ Vực bấm được (ảnh src/assets/art/ban-do-ngu-vuc.jpg).
 * Mỗi vực là một đa giác trong toạ độ ảnh gốc 1536×1024, bám theo giới bích trên bản đồ.
 * Đổi ảnh bản đồ: thay file rồi chỉnh lại toạ độ HOTSPOTS cho khớp.
 */
import mapUrl from "../assets/art/ban-do-ngu-vuc.jpg";
import { REGIONS, type RegionId } from "../data/regions";

const W = 1536, H = 1024;

const HOTSPOTS: Record<RegionId, [number, number][]> = {
  "bac-nguyen": [[270, 212], [420, 150], [700, 100], [1000, 100], [1240, 195], [1110, 262], [1040, 296], [860, 272], [680, 268], [430, 290]],
  "tay-mac": [[0, 205], [270, 212], [430, 290], [418, 420], [380, 520], [362, 590], [250, 668], [100, 712], [0, 700]],
  "trung-chau": [[430, 290], [680, 268], [860, 272], [1040, 296], [1098, 420], [1112, 500], [1052, 610], [860, 624], [650, 614], [380, 590], [418, 420]],
  "dong-hai": [[1240, 195], [1536, 190], [1536, 840], [1400, 840], [1250, 705], [1130, 622], [1052, 610], [1112, 500], [1098, 420], [1040, 296], [1110, 262]],
  "nam-cuong": [[100, 712], [250, 668], [380, 590], [650, 614], [860, 624], [1052, 610], [1130, 622], [1250, 705], [1400, 840], [1300, 1000], [220, 1000], [60, 860]],
};

/** Màu giới bích của từng vực (theo chú thích trên bản đồ) */
const WALL: Record<RegionId, string> = {
  "bac-nguyen": "#9be38f",
  "tay-mac": "#ff9a3c",
  "trung-chau": "#ffe27a",
  "dong-hai": "#62b4ff",
  "nam-cuong": "#b98cff",
};

const ORDER: RegionId[] = ["trung-chau", "bac-nguyen", "nam-cuong", "dong-hai", "tay-mac"];
const pts = (p: [number, number][]) => p.map(([x, y]) => `${x},${y}`).join(" ");
const path = (p: [number, number][]) => `M${p.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;

interface Props {
  value: RegionId | null;
  onChange: (r: RegionId) => void;
}

export default function WorldMapPicker({ value, onChange }: Props) {
  return (
    <div className="map-picker">
      <div className="map-frame">
        <img src={mapUrl} alt="Bản đồ Ngũ Vực: Bắc Nguyên, Tây Mạc, Trung Châu, Đông Hải, Nam Cương" draggable={false} />
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            <filter id="map-glow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="7" />
            </filter>
          </defs>

          {/* làm tối các vực không được chọn */}
          {value && (
            <path className="map-dim" d={`M0 0 H${W} V${H} H0 Z ${path(HOTSPOTS[value])}`} fillRule="evenodd" />
          )}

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
              style={{ ["--wall" as string]: WALL[id] }}
            >
              <polygon className="map-hit" points={pts(HOTSPOTS[id])} />
              {value === id && (
                <>
                  <polygon className="map-glow" points={pts(HOTSPOTS[id])} filter="url(#map-glow)" />
                  <polygon className="map-edge" points={pts(HOTSPOTS[id])} />
                </>
              )}
            </g>
          ))}
        </svg>
      </div>

      {/* hàng chọn nhanh — dễ bấm trên điện thoại */}
      <div className="map-chips" role="radiogroup" aria-label="Chọn vực">
        {ORDER.map((id) => (
          <button
            key={id}
            role="radio"
            aria-checked={value === id}
            className={value === id ? "on" : ""}
            style={{ ["--wall" as string]: WALL[id] }}
            onClick={() => onChange(id)}
          >
            {REGIONS[id].name}
          </button>
        ))}
      </div>
    </div>
  );
}
