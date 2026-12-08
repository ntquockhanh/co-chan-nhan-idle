import { useState } from "react";
import { REGIONS, type RegionId } from "../data/regions";
import { TIER_LABEL, type FactionDef } from "../data/factions";
import { PATHS } from "../data/paths";
import { REGION_MAPS } from "../data/regionMaps";
import WorldMapPicker from "./WorldMapPicker";
import RegionMapPicker from "./RegionMapPicker";
import StepScreen from "./StepScreen";

/**
 * Chọn nơi xuất phát: bản đồ Ngũ Vực → chạm một vực → bản đồ vực đó → chạm cờ thế lực để xem thông tin → gia nhập.
 */
export default function RegionSelect({ onConfirm }: { onConfirm: (r: RegionId, f: string) => void }) {
  const [region, setRegion] = useState<RegionId | null>(null);
  const [faction, setFaction] = useState<FactionDef | null>(null);

  const pickRegion = (r: RegionId) => { setRegion(r); setFaction(null); window.scrollTo({ top: 0 }); };
  const back = () => { setRegion(null); setFaction(null); };

  if (!region) {
    return (
      <StepScreen className="step-map">
        <header className="screen-head">
          <span />
          <h2>Ngũ Vực</h2>
          <span className="step-dot">2/4</span>
        </header>
        <WorldMapPicker value={null} onChange={pickRegion} />
        <p className="center muted">Chạm vào một vực để mở bản đồ vực đó.</p>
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
        <span className="step-dot">2/4</span>
      </header>

      <div className="region-layout">
      <RegionMapPicker region={region} value={faction} onChange={setFaction} />
      <div className="region-side">

      {!faction ? (
        <div className="card soft">
          <p>{R.desc}</p>
          <p className="small muted">Chọn {R.factionLabel.toLowerCase()} để xem thông tin.</p>
        </div>
      ) : (
        <div className="card faction-detail" aria-live="polite">
          <div className="faction-top">
            <h3 style={{ margin: 0 }}>{faction.name}</h3>
            <span className={`tier tier-${faction.tier}`}>{TIER_LABEL[faction.tier]}</span>
          </div>
          <p className="seat">
            {pin?.seat ? `Trụ sở: ${pin.seat}` : "Trụ sở: nguyên tác không ghi rõ — vị trí trên bản đồ là tạm đặt"}
          </p>
          <p>{faction.desc}</p>
          <div className="chips">
            {faction.paths.map((p) => (
              <span key={p} className="chip" style={{ color: PATHS[p].color, borderColor: PATHS[p].color }}>
                {PATHS[p].name} +{Math.round(faction.bonus.resourceFindRate * 100)}% tài nguyên
              </span>
            ))}
            {!faction.canon && <span className="chip muted" title="Lưu phái tạm gán, cần đối chiếu nguyên tác">lưu phái tạm gán</span>}
          </div>
          <a className="small" href={faction.ref} target="_blank" rel="noreferrer">Xem trên sagaofgu ↗</a>
        </div>
      )}

      {faction && (
        <div className="sticky-bottom">
          <button className="btn btn-primary btn-block" onClick={() => onConfirm(region, faction.id)}>
            Gia nhập {faction.name}
          </button>
        </div>
      )}
      </div>
      </div>
    </StepScreen>
  );
}
