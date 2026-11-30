import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { GRADE_BY_ID } from "../../data/aptitude";
import { REGIONS } from "../../data/regions";
import { TIER_LABEL, factionById } from "../../data/factions";
import { PATHS } from "../../data/paths";
import { rankLabel } from "../../data/realms";
import { resetGame } from "../../game/gameStore";
import VitalityCard from "./VitalityCard";
import BagCard from "./BagCard";

export default function CharacterTab({ c, p }: { c: Character; p: Progress }) {
  const [confirming, setConfirming] = useState(false);
  const grade = GRADE_BY_ID[c.aptitude.grade];
  const faction = factionById(c.factionId);
  const region = REGIONS[c.regionId];

  return (
    <div className="tab-content">
      <div className="card profile">
        <div className="avatar">{c.gender === "nam" ? "♂" : "♀"}</div>
        <div>
          <h3>{c.name}</h3>
          <p className="muted">{c.gender === "nam" ? "Nam" : "Nữ"} · {rankLabel(p.rank, p.stage)}</p>
        </div>
      </div>

      <VitalityCard p={p} />

      <BagCard p={p} />

      <div className="card">
        <dl className="info">
          <dt>Tư chất</dt>
          <dd style={{ color: grade.color }}>{grade.name} đẳng · {c.aptitude.percent}%</dd>
          <dt>Xuất thân</dt>
          <dd style={{ color: region.color }}>{region.name}</dd>
          <dt>{region.factionLabel}</dt>
          <dd>{faction?.name} <span className="muted">({faction && TIER_LABEL[faction.tier]})</span></dd>
          <dt>Số lần tử vong</dt>
          <dd>{p.deathCount ?? 0}</dd>
          <dt>Sở trường</dt>
          <dd>
            {faction?.paths.map((id) => (
              <span key={id} className="chip" style={{ color: PATHS[id].color, borderColor: PATHS[id].color }}>
                {PATHS[id].name} +{Math.round(faction.bonus.resourceFindRate * 100)}%
              </span>
            ))}
          </dd>
        </dl>
      </div>

      <div className="card">
        <h4>Cài đặt</h4>
        {!confirming ? (
          <button className="btn btn-danger btn-block" onClick={() => setConfirming(true)}>
            Xóa dữ liệu, chơi lại
          </button>
        ) : (
          <>
            <p className="error">Xóa nhân vật và chơi lại từ đầu? Không thể hoàn tác.</p>
            <div className="row-gap">
              <button className="btn btn-block" onClick={() => setConfirming(false)}>Hủy</button>
              <button className="btn btn-danger btn-block" onClick={resetGame}>Xóa</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
