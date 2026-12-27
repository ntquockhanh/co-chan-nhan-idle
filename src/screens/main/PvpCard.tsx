import type { Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { formatDuration } from "../../game/progression";
import { alignOf, bountyOf, isWanted, takeBountyOrder } from "../../game/pvp";
import { DEMON_HUNT_AREAS, MA_TAM_ATTACK, MA_TAM_EXPEL, MA_TAM_KILL, MA_TAM_WANTED, PVP_RANK_GAP, PVP_SHIELD_MS } from "../../data/pvp";
import { HelpTip } from "./Help";

const ALIGN_LABEL = { chinh: "Chính đạo", ma: "Ma đạo", "tan-tu": "Tán tu" } as const;

/** Phe, ma tâm, truy nã, lệnh truy nã (nhận ở Thiết gia thành) */
export default function PvpCard({ p }: { p: Progress }) {
  const ma = p.maTam ?? 0, align = alignOf(p), wanted = isWanted(p);
  const shield = Math.max(0, Math.round(((p.pvp?.shieldUntil ?? 0) - Date.now()) / 1000));
  const inHuntCity = DEMON_HUNT_AREAS.includes(p.areaKey);
  const canOrder = inHuntCity && align === "chinh" && !wanted;
  return (
    <div className="card">
      <h4>{ALIGN_LABEL[align]} <HelpTip id="pvp" vars={{ attack: MA_TAM_ATTACK, kill: MA_TAM_KILL, wanted: MA_TAM_WANTED, expel: MA_TAM_EXPEL, gap: PVP_RANK_GAP, shield: PVP_SHIELD_MS / 60000 }} /></h4>
      <p className="small muted" style={{ margin: "0 0 6px" }}>
        Ma tâm từ {MA_TAM_WANTED} thì bị Thiết gia truy nã; tới {MA_TAM_EXPEL} thì bị trục xuất, không quay đầu được.
      </p>
      <small>Ma tâm <b>{ma}</b> / {MA_TAM_EXPEL}</small>
      <div className="bar thin" style={{ position: "relative" }}>
        <div className="bar-fill" style={{ width: `${ma}%`, background: wanted ? "#8b1a1a" : "#5a4a3a" }} />
        <span aria-hidden="true" style={{ position: "absolute", left: `${MA_TAM_WANTED}%`, top: 0, bottom: 0, width: 1, background: "#8b1a1a" }} />
      </div>
      {wanted && <p className="small" style={{ margin: "6px 0 0" }}>Đang bị truy nã · tiền thưởng {bountyOf(ma, p.rank)} ◆ · Thiết gia thành cấm vào.</p>}
      {shield > 0 && <p className="small muted" style={{ margin: "6px 0 0" }}>Miễn PvP còn {formatDuration(shield)}.</p>}
      {p.pvp?.order && <p className="small" style={{ margin: "6px 0 0" }}>Đang cầm lệnh truy nã của Thiết gia.</p>}
      {(canOrder || p.pvp?.order) && (
        <div className="row-gap" style={{ marginTop: 6 }}>
          {canOrder && !p.pvp?.order && <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => takeBountyOrder(pp, pp.areaKey))}>Nhận lệnh truy nã</button>}
          {p.pvp?.order && <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => takeBountyOrder(pp, pp.areaKey, false))}>Trả lệnh</button>}
        </div>
      )}
    </div>
  );
}
