import type { Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { GU_GAME, OVERTRAIN_HP, OVERTRAIN_INJURE, PERMA_STRENGTH, STRENGTH_SESSIONS, STRENGTH_STAMINA } from "../../data/guGame";
import { strengthCap, strengthGained, trainBlock, trainStrength } from "../../game/strength";
import GoodThumb from "./GoodThumb";

/** Tập sức bằng Thỉ Cổ: mỗi ngày một buổi, sức tăng dần tới sức một con heo (vĩnh viễn) */
export default function StrengthCard({ p }: { p: Progress }) {
  const ids = Object.keys(PERMA_STRENGTH).filter((id) => strengthGained(p, id) > 0 || p.gu.some((g) => g.defId === id && g.refined));
  if (!ids.length) return null;
  return (
    <div className="card">
      <h4>Tập sức (Thỉ Cổ)</h4>
      <p className="small muted">
        Mỗi ngày dùng Thỉ Cổ một lúc (khoảng 15 phút, −{STRENGTH_STAMINA} thể lực), sức tăng dần; khoảng {STRENGTH_SESSIONS} ngày đạt
        sức một con heo. Sức ấy thuộc về thân thể — mất Cổ vẫn còn. Tập quá giờ được gấp đôi nhưng mất {Math.round(OVERTRAIN_HP * 100)}%
        khí huyết, {Math.round(OVERTRAIN_INJURE * 100)}% bị trọng thương.
      </p>
      {ids.map((id) => {
        const got = strengthGained(p, id), cap = strengthCap(id);
        const block = trainBlock(p, id);
        return (
          <div key={id} className="home-row">
            <GoodThumb kind="gu" id={id} still />
            <div style={{ flex: 1 }}>
              <b>{GU_GAME[id].name}</b> <small className="muted">sức +{got.toFixed(1)} / {cap}</small>
              <div className="bar thin"><div className="bar-fill" style={{ width: `${(got / cap) * 100}%`, background: "#a0522d" }} /></div>
              {block && <small className="muted">{block}</small>}
            </div>
            <div className="row-gap">
              <button className="btn btn-sm" disabled={!!block} onClick={() => updateProgress((_c, pp) => trainStrength(pp, id))}>Tập</button>
              <button className="btn btn-sm btn-danger" disabled={!!block} onClick={() => updateProgress((_c, pp) => trainStrength(pp, id, true))}>Quá giờ</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
