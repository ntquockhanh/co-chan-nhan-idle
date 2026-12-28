import { BODY_RANGES, essenceCostMult, powerOf } from "../../game/vitality";
import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { GRADE_BY_ID } from "../../data/aptitude";
import { REGIONS } from "../../data/regions";
import { TIER_LABEL, factionById } from "../../data/factions";
import { PATHS } from "../../data/paths";
import { rankLabel } from "../../data/realms";
import { cloud, wipeGame } from "../../game/cloud";
import { useStore } from "../../game/store";
import AccountPanel from "../AccountPanel";
import VitalityCard from "./VitalityCard";
import BagCard from "./BagCard";
import HomeCard from "./HomeCard";
import PathsCard from "./PathsCard";
import StrengthCard from "./StrengthCard";
import PvpCard from "./PvpCard";
import { permaStrength } from "../../game/strength";


export default function CharacterTab({ c, p }: { c: Character; p: Progress }) {
  const [confirming, setConfirming] = useState(false);
  const signedIn = !!useStore(cloud).user;
  const grade = GRADE_BY_ID[c.aptitude.grade];
  const faction = factionById(c.factionId);
  const region = REGIONS[c.regionId];
  const trained = (k: "hp" | "str" | "def" | "speed") => { const v = p.training?.gained[k] ?? 0; return v > 0 ? ` · rèn luyện +${v.toFixed(1)}` : ""; };

  return (
    <div className="tab-content">
      <div className="card profile">
        <div className="avatar">{c.gender === "nam" ? "♂" : "♀"}</div>
        <div>
          <h3>{c.name}</h3>
          <p className="muted">{c.gender === "nam" ? "Nam" : "Nữ"} · {rankLabel(p.rank, p.stage)}</p>
        </div>
      </div>

      <div className="card">
        <h4>Thân thể</h4>
        <p className="small muted">Thân thể Cổ Sư không dùng Cổ cải tạo thì như người thường: chỉ số dưới đây không tăng theo chuyển, chỉ sức tập từ Thỉ Cổ và rèn luyện hằng ngày mới làm thay đổi (Cổ bị động không có tác dụng trong trận). Uy lực Cổ do phẩm chân nguyên quyết định.</p>
        <ul className="small body-stats">
          <li>Khí huyết gốc <b>{p.body.hp}</b> <span className="muted">({BODY_RANGES.hp.join("–")})</span>{trained("hp")}</li>
          <li>Sức lực <b>{p.body.str}</b> <span className="muted">({BODY_RANGES.str.join("–")})</span>{permaStrength(p) ? ` · Thỉ Cổ +${permaStrength(p).toFixed(1)} (vĩnh viễn)` : ""}{trained("str")}</li>
          <li>Da thịt <b>{p.body.def}</b> <span className="muted">({BODY_RANGES.def.join("–")})</span>{trained("def")}</li>
          <li>Nhanh nhẹn <b>{p.body.speed}</b> <span className="muted">({BODY_RANGES.speed.join("–")})</span>{trained("speed")}</li>
          <li>Phẩm chân nguyên ×{powerOf(p).toFixed(2)} uy lực Cổ · chi phí Cổ cùng chuyển ×{essenceCostMult(p, p.rank).toFixed(3)}</li>
        </ul>
      </div>

      <StrengthCard p={p} />
      <PvpCard p={p} />
      <VitalityCard p={p} />

      <PathsCard p={p} />
      <BagCard p={p} />
      <HomeCard c={c} p={p} />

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

      <AccountPanel />

      <div className="card">
        <h4>Cài đặt</h4>
        {!confirming ? (
          <button className="btn btn-danger btn-block" onClick={() => setConfirming(true)}>
            Xóa dữ liệu, chơi lại
          </button>
        ) : (
          <>
            <p className="error">Xóa nhân vật và chơi lại từ đầu? {signedIn && "Ván trên máy chủ cũng bị xóa. "}Không thể hoàn tác.</p>
            <div className="row-gap">
              <button className="btn btn-block" onClick={() => setConfirming(false)}>Hủy</button>
              <button className="btn btn-danger btn-block" onClick={wipeGame}>Xóa</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
