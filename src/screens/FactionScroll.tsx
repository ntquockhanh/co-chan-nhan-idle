/**
 * Thẻ thông tin thế lực trên bản đồ vực, kiểu mực loang: không khung, chữ trên quầng giấy mép loang mực, triện đỏ chữ Hán của thế lực.
 * Nút "Gia nhập" là chữ mực có nét cọ gạch dưới. Bấm → con dấu đỏ đóng xuống giấy rồi mới chuyển bước
 * (bỏ qua hoạt ảnh nếu người chơi giảm chuyển động).
 */
import { useState } from "react";
import { FACTION_HAN, TIER_LABEL, type FactionDef } from "../data/factions";
import { PATHS } from "../data/paths";

/** thời gian từ lúc đóng dấu tới lúc chuyển bước (ms) — khớp hoạt ảnh `.fs-stamp` trong styles.css */
const STAMP_MS = 700;

interface Props {
  faction: FactionDef;
  seat?: string;
  onJoin: () => void;
}

export default function FactionScroll({ faction, seat, onJoin }: Props) {
  const [stamped, setStamped] = useState(false);
  const han = FACTION_HAN[faction.id] ?? faction.name[0];

  /** đóng dấu rồi gia nhập */
  const join = () => {
    if (stamped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onJoin();
    setStamped(true);
    window.setTimeout(onJoin, STAMP_MS);
  };

  return (
    <div className="faction-scroll" aria-live="polite">
      <div className="fs-paper">
        <div className="fs-head">
          <span className={`fs-seal ${han.length > 1 ? "two" : ""}`} aria-hidden="true">{han}</span>
          <div className="fs-title">
            <h3>{faction.name}</h3>
            <span className={`fs-tier fs-tier-${faction.tier}`}>{TIER_LABEL[faction.tier]}</span>
          </div>
          <a className="fs-ref" href={faction.ref} target="_blank" rel="noreferrer" title="Xem trên sagaofgu" aria-label="Xem trên sagaofgu">↗</a>
        </div>
        <p className="fs-seat">{seat ? `Trụ sở: ${seat}` : "Trụ sở: nguyên tác không ghi rõ, vị trí trên bản đồ là tạm đặt"}</p>
        <p className="fs-desc">{faction.desc}</p>
        <div className="fs-paths">
          {faction.paths.map((p) => (
            <span key={p} style={{ color: PATHS[p].color }}>
              {PATHS[p].name} <small>+{Math.round(faction.bonus.resourceFindRate * 100)}% tài nguyên</small>
            </span>
          ))}
          {!faction.canon && <span className="fs-temp" title="Lưu phái tạm gán, cần đối chiếu nguyên tác">lưu phái tạm gán</span>}
        </div>
        <button className="fs-join" onClick={join} disabled={stamped}>
          Gia nhập {faction.name} <span aria-hidden="true">→</span>
        </button>
        {stamped && <span className="fs-stamp" aria-hidden="true">{han}</span>}
      </div>
    </div>
  );
}
