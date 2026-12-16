/**
 * Hoạt động phụ của tab Thám hiểm gom vào một nút; chạm mở bảng liệt kê từng hoạt động kèm mốc thời gian
 * (thú triều tới / còn bao lâu, sào huyệt mở lại, bí cảnh mở…), chạm dòng nào mới mở thẻ đó.
 * Chấm đỏ = đang có việc (thú triều đang công, đang trong tổ, có sào huyệt gần, truyền thừa mở).
 * Thẻ không có gì để hiện ở khu này (trả null) → khung trống, CSS hiện câu "chưa có gì".
 */
import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import TideCard from "./TideCard";
import PartyCard from "./PartyCard";
import LairCard from "./LairCard";
import { PLACE_ART } from "../../data/placeArt";
import { actAlerts, actStatus } from "../../game/exploreHints";

const ACTS = [
  { id: "tide", name: "Thú triều", Card: TideCard },
  { id: "party", name: "Tổ đội", Card: PartyCard },
  { id: "lair", name: "Sào huyệt", Card: LairCard },
] as const;

export default function ExploreActs({ c, p, open: controlledOpen, onToggle }: { c: Character; p: Progress; open?: boolean; onToggle?: () => void }) {
  const [localShow, setLocalShow] = useState(false);
  const show = controlledOpen !== undefined ? controlledOpen : localShow;
  const [open, setOpen] = useState<string | null>(null);
  const act = ACTS.find((a) => a.id === open);
  const [, tick] = useState(0);
  useEffect(() => { if (!show) setOpen(null); }, [show]);
  useEffect(() => { // bảng đang mở: vẽ lại mỗi giây cho đồng hồ đếm ngược chạy
    if (!show || open) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [show, open]);
  const alert = actAlerts(c, p);
  const status = actStatus(c, p);
  const busy = ACTS.some((a) => alert[a.id]);
  const handleToggle = () => {
    setOpen(null);
    if (onToggle) onToggle();
    else setLocalShow((s) => !s);
  };
  return (
    <section className="xacts" aria-label="Hoạt động">
      <button type="button" className={`xact xact-main ${show ? "on" : ""}`} aria-expanded={show}
        aria-label={busy ? "Hoạt động — đang có việc" : "Hoạt động"} onClick={handleToggle}>
        <span className="xact-seal has-art"><img src={PLACE_ART["act-hoat-dong"]} alt="" draggable={false} />{busy && !show && <i className="xact-dot" />}</span>
        <small aria-hidden="true">Hoạt động</small>
      </button>
      {show && (
        <div className="xact-panel">
          {act ? (
            <>
              <button type="button" className="xact-back" onClick={() => setOpen(null)}>‹ {act.name}</button>
              <act.Card c={c} p={p} />
            </>
          ) : (
            <ul className="xact-list">
              {ACTS.map((a) => (
                <li key={a.id}>
                  <button type="button" className={status[a.id].live ? "is-live" : ""} onClick={() => setOpen(a.id)}>
                    <span className="xact-seal has-art"><img src={PLACE_ART[`act-${a.id}`]} alt="" draggable={false} />{alert[a.id] && <i className="xact-dot" />}</span>
                    <span className="xact-txt"><b>{a.name}</b><small>{status[a.id].text}</small></span>
                    <span className="xact-go" aria-hidden="true">›</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
