import { useState } from "react";
import { REGIONS, type RegionId } from "../data/regions";
import type { FactionDef } from "../data/factions";
import { REGION_MAPS } from "../data/regionMaps";
import WorldMapPicker from "./WorldMapPicker";
import RegionMapPicker from "./RegionMapPicker";
import FactionScroll from "./FactionScroll";
import StepScreen, { StepDots } from "./StepScreen";

/**
 * Chọn nơi xuất phát: bản đồ Ngũ Vực → chạm một vực → bản đồ vực đó → chạm cờ thế lực để xem thông tin → gia nhập.
 */
export default function RegionSelect({ onConfirm, veiled }: { onConfirm: (r: RegionId, f: string) => void; veiled: (fn: () => void) => void }) {
  const [region, setRegion] = useState<RegionId | null>(null);
  const [faction, setFaction] = useState<FactionDef | null>(null);

  const pickRegion = (r: RegionId) => veiled(() => { setRegion(r); setFaction(null); window.scrollTo({ top: 0 }); });
  const back = () => veiled(() => { setRegion(null); setFaction(null); });

  if (!region) {
    return (
      <StepScreen className="step-map step-world">
        <header className="screen-head">
          <span />
          <h2>Ngũ Vực</h2>
          <StepDots at={2} />
        </header>
        <WorldMapPicker value={null} onChange={pickRegion} />
        <p className="center muted map-hint"><span>Chạm vào một vực để mở bản đồ vực đó.</span></p>
      </StepScreen>
    );
  }

  const R = REGIONS[region];
  const pin = faction ? REGION_MAPS[region].pins[faction.id] : null;

  return (
    <StepScreen className="step-map">
      <header className="screen-head">
        <button className="back-link" onClick={back} aria-label="Quay lại bản đồ Ngũ Vực">← Ngũ Vực</button>
        <h2 style={{ color: R.color }}>{R.name}</h2>
        <StepDots at={2} />
      </header>

      <div className="region-layout">
        <RegionMapPicker
          region={region}
          value={faction}
          note={R.desc}
          onChange={setFaction}
          detail={faction && (
            <FactionScroll key={faction.id} faction={faction} seat={pin?.seat} onJoin={() => onConfirm(region, faction.id)} />
          )}
        />
      </div>
    </StepScreen>
  );
}
