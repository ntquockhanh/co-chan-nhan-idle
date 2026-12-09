import { TAM_LUC_EXTRA_COST, TAM_LUC_PER_EXTRA_ACTION, extraActions, maxTamLuc } from "../../game/noDao";
import type { Progress } from "../../game/types";
import { ITEMS } from "../../data/guGame";
import { updateProgress } from "../../game/gameStore";
import { setActivity } from "../../game/progression";
import { INJURED_BELOW, INJURED_CLEAR_AT, eatToHeal, hpRegenOf, maxHpOf, maxStaminaOf, staminaRegenOf } from "../../game/vitality";
import { guBonus } from "../../game/guSystem";

const HEAL_ITEMS = Object.values(ITEMS).filter((i) => i.heal).sort((a, b) => (b.heal ?? 0) - (a.heal ?? 0));

/** Khí huyết: thanh máu, trạng thái trọng thương, ăn để hồi */
export default function VitalityCard({ p, compact = false }: { p: Progress; compact?: boolean }) {
  const max = maxHpOf(p);
  const hp = Math.min(max, p.hp);
  const pct = (hp / max) * 100;
  const regen = hpRegenOf(p);
  const full = hp >= max - 0.5;
  const owned = HEAL_ITEMS.filter((i) => (p.items[i.id] ?? 0) > 0);
  const color = p.injured ? "#ad4336" : pct < 50 ? "#8c7236" : "#4d6a5c";
  const eta = !full && regen > 0
    ? Math.ceil(((p.injured ? max * INJURED_CLEAR_AT : max) - hp) / regen / 60)
    : 0;

  return (
    <div className={`card vitality ${p.injured ? "injured" : ""}`}>
      <div className="row-between">
        <h4>{compact ? "Khí huyết" : "Khí huyết & thể lực"} {p.injured && <span className="badge-injured">Trọng thương</span>}</h4>
        <span className="small muted" style={{ fontVariantNumeric: "tabular-nums" }}>{Math.floor(hp)}/{max}</span>
      </div>
      <div className="bar"><div className="bar-fill" style={{ width: `${pct}%`, background: color }} /></div>
      {!compact && (
        <p className="muted small">
          {p.injured
            ? `Không thể thám hiểm hay chiến đấu, tu luyện chậm một nửa. Hồi tới ${Math.round(INJURED_CLEAR_AT * 100)}% thì lành.`
            : `Khí huyết giữ lại giữa các trận; tụt dưới ${Math.round(INJURED_BELOW * 100)}% sẽ trọng thương, về 0 là tử vong.`}
          {" "}
          {full ? "Đang đầy." : regen > 0
            ? `Hồi ${(regen * 60).toFixed(1)}/phút${p.activity === "nghi" ? "" : " (nghỉ ngơi hồi nhanh gấp 3)"}${eta ? `, còn ~${eta} phút${p.injured ? " để lành" : ""}` : ""}.`
            : "Đang thám hiểm — không hồi khí huyết."}
          {guBonus(p).healRegen > 0 && ` Cổ trị liệu +${Math.round(guBonus(p).healRegen * 100)}%.`}
        </p>
      )}
      {!compact && (
        <>
          <div className="bar-label" style={{ marginTop: 10 }}><span>Thể lực</span><span>{Math.floor(p.stamina)}/{maxStaminaOf(p)}</span></div>
          <div className="bar"><div className="bar-fill" style={{ width: `${(p.stamina / maxStaminaOf(p)) * 100}%`, background: "#8c7236" }} /></div>
          <p className="muted small">
            Thể lực dùng để thám hiểm.{" "}
            {p.stamina >= maxStaminaOf(p) - 0.5 ? "Đang đầy." : staminaRegenOf(p) > 0
              ? `Hồi ${(staminaRegenOf(p) * 60).toFixed(0)}/phút${p.activity === "nghi" ? "" : " (nghỉ ngơi hồi nhanh gấp đôi)"}.`
              : "Đang thám hiểm — không hồi thể lực."}
          </p>
          <div className="bar-label" style={{ marginTop: 10 }}><span>Tâm lực</span><span>{Math.floor(p.tamLuc)}/{maxTamLuc(p)}</span></div>
          <div className="bar"><div className="bar-fill" style={{ width: `${(p.tamLuc / maxTamLuc(p)) * 100}%`, background: "#8a4a5f" }} /></div>
          <p className="muted small">
            Tâm lực để điều khiển nhiều Cổ, nhiều thú cùng lúc: mỗi lượt chiến đấu làm được {1 + extraActions(p)} việc
            {extraActions(p) > 0 ? ` (mỗi việc thêm tốn ${TAM_LUC_EXTRA_COST} tâm lực, ví dụ vừa ra chiêu vừa hồi khí huyết)` : ` (tâm lực tối đa đủ ${TAM_LUC_PER_EXTRA_ACTION} thì được thêm một việc)`};
            thú nô dịch cũng tiêu tâm lực. Tăng theo chuyển, cảnh giới Trí đạo và Hồn đạo; nghỉ ngơi hồi nhanh nhất.
          </p>
        </>
      )}
      {!full && p.activity !== "nghi" && p.injured && (
        <div className="notice-inline">
          <span>Nghỉ ngơi để hồi phục nhanh nhất.</span>
          <button className="btn" onClick={() => updateProgress((_c, pp) => setActivity(pp, "nghi"))}>Nghỉ ngơi</button>
        </div>
      )}
      {!full && (
        owned.length ? (
          <div className="heal-items">
            {owned.map((i) => (
              <button key={i.id} className="btn" title={i.desc}
                onClick={() => updateProgress((_c, pp) => eatToHeal(pp, i.id))}>
                {i.name} ×{p.items[i.id]} <small className="muted">+{Math.round((i.heal ?? 0) * 100)}%</small>
              </button>
            ))}
          </div>
        ) : !compact && <p className="small muted">Không có đồ hồi khí huyết — mua thịt thú, heo, sữa hoặc lá sinh cơ ở chợ (tab Cổ trùng).</p>
      )}
    </div>
  );
}
