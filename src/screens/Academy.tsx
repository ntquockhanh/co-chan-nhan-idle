import { useState } from "react";
import { ACADEMY_GIFT_STONES, GU_GAME, ITEMS, academyChoices, isFactionSpecial } from "../data/guGame";
import { factionById } from "../data/factions";
import { ESSENCE_COLORS } from "../data/realms";
import CodexArt from "./main/CodexArt";
import { guArtSrcs } from "../data/art";
import StepScreen from "./StepScreen";

/**
 * Học đường sau lễ khai khiếu: chọn một Cổ chiến đấu làm bản mệnh Cổ (mỗi con một sở trường),
 * nhận kèm nguyên thạch tặng. Cổ nhận về cần luyện hóa trước khi dùng.
 */

// thang so sánh sở trường (0–1) giữa các Cổ chiến đấu nhất chuyển
const MAX = { power: 2.4, cost: 0.14, wear: 3, crit: 0.25 };

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="gu-stat academy-stat">
      <span>{label}</span>
      <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.max(6, Math.min(1, value) * 100)}%` }} /></div>
    </div>
  );
}

export default function Academy({ factionId, onBack, onConfirm }: { factionId: string; onBack: () => void; onConfirm: (guId: string) => void }) {
  const faction = factionById(factionId);
  const choices = academyChoices(factionId);
  const [pick, setPick] = useState(choices[0]);

  return (
    <StepScreen className="step-wide">
      <header className="screen-head">
        <button className="btn-link" onClick={onBack}>‹ Đổi phe</button>
        <h2>Học đường</h2>
        <span className="step-dot">4/4</span>
      </header>

      <div className="card soft">
        <p>
          Khai khiếu xong, học đường {faction?.name} cho ngươi chọn một con Cổ chiến đấu làm <b>bản mệnh Cổ</b> và tặng
          {" "}<b>{ACADEMY_GIFT_STONES} khối nguyên thạch</b> để luyện hóa.
        </p>
        <p className="small muted">Bản mệnh Cổ gắn với sinh mệnh: nó chết thì ngươi bị phản phệ, đổi lại nó không chết khi hợp luyện thất bại.</p>
      </div>

      <div className="academy-list">
        {choices.map((id) => {
          const d = GU_GAME[id];
          const cb = d.combat!;
          return (
            <button key={id} className={`faction-card academy-card ${pick === id ? "active" : ""}`} onClick={() => setPick(id)}>
              <div className="academy-top">
                <div className="gu-mini-art">
                  <CodexArt src={guArtSrcs(id)} alt={d.name} glyph={d.name.split(" ")[0]} color={ESSENCE_COLORS[0]} />
                </div>
                <div>
                  <b>{d.name}</b>{isFactionSpecial(factionId, id) && <span className="chip">Đặc trưng</span>}
                  <p className="small academy-trait">{cb.trait}</p>
                </div>
              </div>
              <Meter label="Sát thương" value={cb.power / MAX.power} />
              <Meter label="Tiết kiệm" value={1 - (cb.costRatio - 0.04) / (MAX.cost - 0.04)} />
              <Meter label="Độ bền" value={1 - (cb.wear - 0.5) / (MAX.wear - 0.5)} />
              <Meter label="Bạo kích" value={(0.12 + (cb.crit ?? 0)) / (0.12 + MAX.crit)} />
              <small className="muted">Thức ăn: {ITEMS[d.food.item].name}</small>
            </button>
          );
        })}
      </div>

      <div className="sticky-bottom">
        <button className="btn btn-primary btn-block" onClick={() => onConfirm(pick)}>
          Nhận {GU_GAME[pick].name} · +{ACADEMY_GIFT_STONES} ◆
        </button>
      </div>
    </StepScreen>
  );
}
