import { useState } from "react";
import { REGIONS, START_REGION } from "../data/regions";
import type { FactionDef } from "../data/factions";
import { REGION_MAPS } from "../data/regionMaps";
import RegionMapPicker from "./RegionMapPicker";
import FactionScroll from "./FactionScroll";
import StepScreen, { StepDots } from "./StepScreen";

/**
 * Chọn nơi xuất phát: chỉ Nam Cương (người chơi chốt 2026-12-22) → chạm cờ thế lực để xem thông tin → gia nhập.
 */
export default function RegionSelect({ onConfirm, onBack }: { onConfirm: (f: string) => void; onBack: () => void }) {
  const [faction, setFaction] = useState<FactionDef | null>(null);
  const R = REGIONS[START_REGION];
  const pin = faction ? REGION_MAPS[START_REGION].pins[faction.id] : null;

  return (
    <StepScreen className="step-map">
      <header className="screen-head">
        <button className="back-link" onClick={onBack}>← Quay lại</button>
        <h2 style={{ color: R.color }}>{R.name}</h2>
        <StepDots at={2} />
      </header>

      <div className="region-layout">
        <RegionMapPicker
          region={START_REGION}
          value={faction}
          note={R.desc}
          onChange={setFaction}
          detail={faction && (
            <FactionScroll key={faction.id} faction={faction} seat={pin?.seat} onJoin={() => onConfirm(faction.id)} />
          )}
        />
      </div>
    </StepScreen>
  );
}
