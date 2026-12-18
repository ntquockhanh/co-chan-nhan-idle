import type { Character, Progress } from "../../game/types";
import {
  AUTO_STONE_BELOW, STONE_ESSENCE, absorbStone, capacityOf, crackHealOf, isAtPeak, isMaxed,
  cultivateRateOf, regenOf, setActivity,
} from "../../game/progression";
import {
  ESSENCE_NAMES, STAGES, WALLS, apertureCapacity, crackRequired, essenceInk, essenceShade, wallRequired,
} from "../../data/realms";
import { updateProgress } from "../../game/gameStore";
import { HelpTip } from "./Help";
import MeditationView from "./MeditationView";
import s09Video from "../../assets/art/s09.webm";
import s09Poster from "../../assets/art/s09-poster.jpg";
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
    <div className={`tab-content cult-layout${cultivating ? " is-cultivating" : ""}`}>
      {cultivating && <video className="s09-bg cult-s09-bg" src={s09Video} poster={s09Poster} autoPlay muted playsInline preload="auto" aria-hidden="true" />}
      <div className="meditation-wrap cult-hero">
        <MeditationView
          gender={c.gender}
          accent={accent}
          rank={p.rank}
          stage={p.stage}
          fill={p.chanNguyen / aperture}
          limit={c.aptitude.percent / 100}
          cultivating={cultivating}
          crack={peak && !maxed ? p.crack / crackRequired(p.rank) : 0}
          canStart={canStart}
          onToggle={() => updateProgress((_c, pp) => setActivity(pp, cultivating ? "nghi" : "tu-luyen"))}
        />
        <div className="meditation-caption">
          <b style={{ color: essenceInk(p.rank) }}>{ESSENCE_NAMES[p.rank - 1]} chân nguyên</b>
          <span>{WALLS[p.stage]} · ngập {Math.round((p.chanNguyen / aperture) * 100)}% / tối đa {c.aptitude.percent}%</span>
        </div>
        <div className={cultivating ? "clan-cap med-status" : "shrine-hint"} onClick={cultivating || canStart ? () => updateProgress((_c, pp) => setActivity(pp, cultivating ? "nghi" : "tu-luyen")) : undefined}>
          {!cultivating && canStart && <span className="shrine-hint-dot" aria-hidden="true" />}
          <span>
            {cultivating
              ? "Đang bế quan · chạm hình để xuất quan"
              : canStart
                ? "Chạm vào hình để bế quan tu luyện"
                : "Chờ hồi chân nguyên…"}
          </span>
        </div>
        {!cultivating && p.activity !== "nghi" && (
          <p className="clan-cap">
            Đang {p.activity === "tham-hiem" ? "thám hiểm" : p.activity === "luyen-hoa" ? "luyện hóa Cổ" : "suy diễn sát chiêu"} — bế quan sẽ dừng việc này.
          </p>
        )}
      </div>

      {/* 1 thanh tiến trình ngang gọn dưới tranh ngồi thiền */}
      <div className="cult-dock">
        <div className="cult-dock-bars">
          <Bar label="Chân nguyên" value={p.chanNguyen} max={cap} color={color}
            note={`hồi ${regen.toFixed(1)}/s`} />
          {!peak ? (
            <Bar label={`Ôn dưỡng · ${STAGES[p.stage]}`} value={p.tuVi} max={wallRequired(p.rank, p.stage)} color="#8c7236"
              note={cultivating ? `tiêu ${effective.toFixed(1)}/s${starving ? " (cạn)" : ""}` : "chờ bế quan"} />
          ) : maxed ? (
            <p className="muted small" style={{ margin: 0 }}>Đã tới cực hạn Cổ Sư phàm nhân.</p>
          ) : (
            <Bar label={`Xung kích → C${p.rank + 1}`} value={p.crack} max={crackRequired(p.rank)} color="#ad4336"
              note={`lành ${heal.toFixed(1)}/s · ${cultivating ? (effective > heal ? `+${(effective - heal).toFixed(1)}/s` : "cần ◆") : "đang lành"}`} />
          )}
        </div>
        <span className="cult-dock-sep" aria-hidden="true" />
        <div className="cult-dock-stones">
          <label className="switch-row cult-auto">
            <input
              type="checkbox"
              checked={p.useStones}
              onChange={(e) => updateProgress((_c, pp) => ({ ...pp, useStones: e.target.checked }))}
            />
            <span>Tự hấp thu &lt;{Math.round(AUTO_STONE_BELOW * 100)}%</span>
            <HelpTip id="tu-hap-thu" vars={{ below: Math.round(AUTO_STONE_BELOW * 100), per: STONE_ESSENCE }} />
          </label>
          <button
            className="btn btn-sm"
            disabled={p.nguyenThach < 1 || p.chanNguyen >= cap}
            onClick={() => updateProgress(absorbStone)}
          >
            Hấp thu 1◆ (+{STONE_ESSENCE}) · {Math.floor(p.nguyenThach)}
          </button>
        </div>
      </div>
    </div>
  );
}
