import type { Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { RENTS, rentActive, rentRoom } from "../../game/home";
import { maxStaminaOf, staminaRegenOf } from "../../game/vitality";
import { UiIcon } from "../../art/uiIcons";
import { HelpTip } from "./Help";

const INN = "khach-diem";

/** Khách điếm: thuê phòng để thể lực hồi nhanh hơn (không cất đồ) */
export default function InnCard({ p }: { p: Progress }) {
  const r = RENTS[INN];
  const rent = rentActive(p);
  const left = rent ? Math.max(1, Math.round((rent.until - Date.now()) / 60000)) : 0;
  const max = maxStaminaOf(p);
  return (
    <div className="card">
      <div className="row-between">
        <h4>Khách điếm <HelpTip id="khach-diem" /></h4>
        <span className="stat-chip"><UiIcon name="stamina" /> {Math.floor(p.stamina)}/{max} · +{(staminaRegenOf(p) * 60).toFixed(0)}/phút</span>
      </div>
      <div className="home-top-bar" style={{ marginTop: 8 }}>
        <div className="chip-row" style={{ margin: 0 }}>
          <span className="stat-chip"><UiIcon name="stamina" /> ×{r.staminaMult}</span>
          <span className="stat-chip"><UiIcon name="clock" /> {r.hours} giờ</span>
          {rent && <span className="stat-chip"><UiIcon name="clock" /> còn {left} phút</span>}
        </div>
        <button className="btn btn-primary btn-sm" disabled={p.nguyenThach < r.price} onClick={() => updateProgress((_c, pp) => rentRoom(pp, INN))}>
          {rent ? "Thuê thêm" : "Thuê phòng"} · ◆ {r.price}
        </button>
      </div>
    </div>
  );
}
