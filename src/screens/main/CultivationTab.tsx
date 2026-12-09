import type { Character, Progress } from "../../game/types";
import {
  AUTO_STONE_BELOW, STONE_ESSENCE, absorbStone, capacityOf, crackHealOf, isAtPeak, isMaxed,
  cultivateRateOf, regenOf, setActivity,
} from "../../game/progression";
import {
  ESSENCE_NAMES, STAGES, WALLS, apertureCapacity, crackRequired, essenceInk, essenceShade, wallRequired,
} from "../../data/realms";
import { updateProgress } from "../../game/gameStore";
import MeditationView from "./MeditationView";
import { factionById } from "../../data/factions";
import { PATHS } from "../../data/paths";

function Bar({ value, max, color, label, note }: { value: number; max: number; color: string; label: string; note?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="bar-wrap">
      <div className="bar-label">
        <span>{label}</span>
        <span>{Math.floor(value).toLocaleString("vi-VN")} / {Math.floor(max).toLocaleString("vi-VN")}</span>
      </div>
      <div className="bar"><div className="bar-fill" style={{ width: `${pct}%`, background: color }} /></div>
      {note && <div className="bar-note">{note}</div>}
    </div>
  );
}

export default function CultivationTab({ c, p }: { c: Character; p: Progress }) {
  const cap = capacityOf(c, p);
  const aperture = apertureCapacity(p.rank);
  const color = essenceShade(p.rank, p.stage);
  const cultivating = p.activity === "tu-luyen";
  const peak = isAtPeak(p);
  const maxed = isMaxed(p);
  const regen = regenOf(c, p);
  const nurture = cultivateRateOf(c, p);
  const heal = crackHealOf(c, p);
  // tốc độ ôn dưỡng thực tế: khi cạn chân nguyên chỉ còn bằng tốc độ hồi (nếu không có nguyên thạch)
  const starving = cultivating && p.chanNguyen < nurture && !(p.useStones && p.nguyenThach >= 1);
  const factionPath = factionById(c.factionId)?.paths[0];
  const accent = factionPath ? PATHS[factionPath].color : "#4d6a5c";
  const effective = cultivating ? (starving ? regen : nurture) : 0;
  const canStart = p.chanNguyen >= 1 || (p.useStones && p.nguyenThach >= 1);

  return (
    <div className="tab-content">
      <div className="meditation-wrap">
        <MeditationView
          gender={c.gender}
          accent={accent}
          rank={p.rank}
          stage={p.stage}
          fill={p.chanNguyen / aperture}
          limit={c.aptitude.percent / 100}
          cultivating={cultivating}
          crack={peak && !maxed ? p.crack / crackRequired(p.rank) : 0}
        />
        <div className="meditation-caption">
          <b style={{ color: essenceInk(p.rank) }}>{ESSENCE_NAMES[p.rank - 1]} chân nguyên</b>
          <span>{WALLS[p.stage]} · chân nguyên ngập {Math.round((p.chanNguyen / aperture) * 100)}% / tối đa {c.aptitude.percent}% không khiếu</span>
        </div>
      </div>

      <div className={`card ${cultivating ? "" : "notice"}`}>
        {cultivating ? (
          <>
            <p>Đang <b>bế quan tu luyện</b>. Cạn chân nguyên{p.useStones ? " và hết nguyên thạch" : ""} sẽ tự xuất quan nghỉ ngơi.</p>
            <button className="btn btn-block" onClick={() => updateProgress((_c, pp) => setActivity(pp, "nghi"))}>Xuất quan nghỉ ngơi</button>
          </>
        ) : (
          <>
            <p>
              Đang <b>{p.activity === "tham-hiem" ? "thám hiểm" : p.activity === "luyen-hoa" ? "luyện hóa Cổ" : p.activity === "suy-dien" ? "suy diễn sát chiêu" : "nghỉ ngơi"}</b> — khiếu bích không được ôn dưỡng
              {p.crack > 0 ? ", vết nứt đang tự lành" : ""}.{p.activity !== "nghi" && " Bế quan sẽ dừng việc đang làm."}
            </p>
            <button className="btn btn-primary btn-block" disabled={!canStart}
              onClick={() => updateProgress((_c, pp) => setActivity(pp, "tu-luyen"))}>
              {canStart ? "Bế quan tu luyện" : "Chờ hồi chân nguyên…"}
            </button>
          </>
        )}
      </div>

      <div className="card">
        <Bar label="Chân nguyên" value={p.chanNguyen} max={cap} color={color}
          note={`Tối đa = không khiếu chuyển ${p.rank} (${aperture.toLocaleString("vi-VN")}) × tư chất ${c.aptitude.percent}% · tự hồi ${regen.toFixed(1)}/giây`} />
        {!peak ? (
          <Bar label={`Ôn dưỡng ${WALLS[p.stage].toLowerCase()} · ${STAGES[p.stage]}`} value={p.tuVi} max={wallRequired(p.rank, p.stage)} color="#8c7236"
            note={cultivating ? `Đang tiêu ${effective.toFixed(1)} chân nguyên/giây vào khiếu bích${starving ? " (cạn chân nguyên — chỉ bằng tốc độ hồi)" : ""}` : "Chỉ tiến triển khi bế quan tu luyện"} />
        ) : maxed ? (
          <p className="muted">Đã tới cực hạn Cổ Sư phàm nhân. Con đường thăng tiên sẽ mở ở bản sau.</p>
        ) : (
          <Bar label={`Xung kích tinh bích → Chuyển ${p.rank + 1}`} value={p.crack} max={crackRequired(p.rank)} color="#ad4336"
            note={`Vết nứt tự lành ${heal.toFixed(1)}/giây. ${cultivating
              ? effective > heal ? `Đang nứt thêm ${(effective - heal).toFixed(1)}/giây.` : "Chân nguyên nạp vào không thắng nổi tốc độ lành — cần nguyên thạch."
              : "Không bế quan, vết nứt đang lành lại."}`} />
        )}
      </div>

      <div className="card">
        <div className="row-between">
          <h4>Nguyên thạch</h4>
          <span className="muted small">1 viên = {STONE_ESSENCE} chân nguyên</span>
        </div>
        <label className="switch-row">
          <input
            type="checkbox"
            checked={p.useStones}
            onChange={(e) => updateProgress((_c, pp) => ({ ...pp, useStones: e.target.checked }))}
          />
          <span>Khi bế quan, tự hấp thu nguyên thạch lúc chân nguyên dưới {Math.round(AUTO_STONE_BELOW * 100)}%</span>
        </label>
        <button
          className="btn btn-block"
          disabled={p.nguyenThach < 1 || p.chanNguyen >= cap}
          onClick={() => updateProgress(absorbStone)}
        >
          Hấp thu 1 nguyên thạch ({Math.floor(p.nguyenThach)} ◆)
        </button>
      </div>

      <div className="card log">
        <h4>Nhật ký</h4>
        {p.log.length === 0 && <p className="muted">Tĩnh tọa tu luyện…</p>}
        {p.log.slice(0, 12).map((l, i) => <p key={i}>{l}</p>)}
      </div>
    </div>
  );
}
