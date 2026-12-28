/**
 * Ngăn kéo thông tin nhân vật trượt từ cạnh phải màn hình trên bản đồ chính:
 * hiện chân dung, cảnh giới, tư chất, chỉ số chiến đấu (công/thủ/tốc/khí huyết), trạng thái, Thỉ Cổ và lưu phái.
 */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import { GRADE_BY_ID } from "../../data/aptitude";
import { REGIONS } from "../../data/regions";
import { TIER_LABEL, factionById } from "../../data/factions";
import { essenceInk, rankLabel } from "../../data/realms";
import { faceArt } from "../../data/charArt";
import { playerFighter } from "../../combat/battle";
import { capacityOf } from "../../game/progression";
import { essenceCostMult, maxHpOf, maxStaminaOf, powerOf } from "../../game/vitality";
import { extraActions, maxTamLuc } from "../../game/noDao";
import { permaStrength } from "../../game/strength";
import RenameForm from "./RenameForm";
import AccountPanel from "../AccountPanel";
import VitalityCard from "./VitalityCard";
import StrengthCard from "./StrengthCard";
import PathsCard from "./PathsCard";
import CultivationTab from "./CultivationTab";
import GuTab from "./GuTab";

/** Trang của ngăn: thông tin nhân vật · Tu luyện · Cổ trùng. Hai trang sau đủ như ở Nhà, dùng được ở mọi nơi (người chơi chốt 2026-12-20, 2026-12-28) */
export type CharPage = "info" | "tu" | "gu";

export default function CharacterDrawer({ c, p, page, onPage, onClose }: { c: Character; p: Progress; page: CharPage; onPage: (page: CharPage) => void; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const grade = GRADE_BY_ID[c.aptitude.grade];
  const faction = factionById(c.factionId);
  const region = REGIONS[c.regionId];
  const me = playerFighter(c, p);
  const perma = permaStrength(p);
  const maxHp = maxHpOf(p), maxSta = maxStaminaOf(p), maxEss = capacityOf(c, p), maxMind = maxTamLuc(p);
  const pct = (v: number, m: number) => `${Math.min(100, (v / Math.max(1, m)) * 100)}%`;

  return createPortal(
    <div className="xbag-backdrop" onClick={onClose}>
      <aside className={`xbag-panel xchar-panel${page === "gu" ? " is-wide" : ""}`} role="dialog" aria-modal="true" aria-label="Thông tin nhân vật" onClick={(e) => e.stopPropagation()}>
        <div className="xbag-head">
          <div className="xchar-head">
            <span className="xchar-ava" aria-hidden="true"><img src={faceArt(c)} alt="" draggable={false} /></span>
            <div>
              <b>{c.name}</b>
              <small>
                <span style={{ color: essenceInk(p.rank), fontWeight: 700 }}>{rankLabel(p.rank, p.stage)}</span>
                {" · "}{faction?.name}
              </small>
            </div>
          </div>
          <button type="button" className="xpick-x" aria-label="Đóng thông tin nhân vật" onClick={onClose}>✕</button>
        </div>
        <div className="sub-pills xchar-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={page === "info"} className={`sub-pill${page === "info" ? " on" : ""}`} onClick={() => onPage("info")}>Nhân vật</button>
          <button type="button" role="tab" aria-selected={page === "tu"} className={`sub-pill${page === "tu" ? " on" : ""}`} onClick={() => onPage("tu")}>Tu luyện</button>
          <button type="button" role="tab" aria-selected={page === "gu"} className={`sub-pill${page === "gu" ? " on" : ""}`} onClick={() => onPage("gu")}>
            Cổ trùng <span className="pill-n">{p.gu.length}</span>
          </button>
        </div>
        {page === "tu" && <div className="xbag-body xchar-cult"><CultivationTab c={c} p={p} /></div>}
        {page === "gu" && <div className="xbag-body xchar-gutab"><GuTab c={c} p={p} /></div>}

        {page === "info" && <div className="xbag-body xchar-body">
          <RenameForm c={c} />
          <AccountPanel />
          {/* chip xuất thân & tư chất */}
          <div className="xchar-tags">
            <span className="wmap-tag" style={{ color: grade.color }}>{grade.name} đẳng · {c.aptitude.percent}%</span>
            <span className="wmap-tag" style={{ color: region.color }}>{region.name}</span>
            {faction && <span className="wmap-tag">{TIER_LABEL[faction.tier]}</span>}
            {p.hall.elderAt > 0 && <span className="wmap-tag d1">Trưởng lão</span>}
            <span className="wmap-tag">Cống hiến {p.clan.contrib}</span>
          </div>

          {/* chỉ số sức mạnh & chiến đấu */}
          <section className="xchar-sec">
            <h5>Chỉ số chiến đấu</h5>
            <div className="xchar-grid">
              <div className="xchar-stat">
                <small>Tấn công</small>
                <b>{Math.round(me.atk)}</b>
                <span>gốc {p.body.str}{perma ? ` +${perma.toFixed(1)}` : ""}</span>
              </div>
              <div className="xchar-stat">
                <small>Phòng ngự</small>
                <b>{Math.round(me.def)}</b>
                <span>da thịt {p.body.def}</span>
              </div>
              <div className="xchar-stat">
                <small>Khí huyết tối đa</small>
                <b>{maxHp}</b>
                <span>gốc {p.body.hp}</span>
              </div>
              <div className="xchar-stat">
                <small>Nhanh nhẹn</small>
                <b>{Math.round(me.speed)}</b>
                <span>gốc {p.body.speed}</span>
              </div>
            </div>
            <div className="xchar-subchips">
              <span>Uy lực Cổ <b>×{powerOf(p).toFixed(2)}</b></span>
              <span>Hao chân nguyên <b>×{essenceCostMult(p, p.rank).toFixed(2)}</b></span>
              <span>Hành động/lượt <b>{1 + extraActions(p)}</b></span>
              <span>Tử vong <b>{p.deathCount ?? 0}</b></span>
            </div>
          </section>

          {/* 4 thanh trạng thái */}
          <section className="xchar-sec">
            <h5>Trạng thái</h5>
            <div className="xchar-bars">
              <div className="xchar-bar">
                <div className="row-between"><small>Khí huyết</small><b>{Math.floor(Math.min(p.hp, maxHp))}/{maxHp}</b></div>
                <div className="bar thin"><div className="bar-fill" style={{ width: pct(p.hp, maxHp), background: "#a03a2a" }} /></div>
              </div>
              <div className="xchar-bar">
                <div className="row-between"><small>Thể lực</small><b>{Math.floor(p.stamina)}/{maxSta}</b></div>
                <div className="bar thin"><div className="bar-fill" style={{ width: pct(p.stamina, maxSta), background: "#8c7236" }} /></div>
              </div>
              <div className="xchar-bar">
                <div className="row-between"><small>Chân nguyên</small><b>{Math.floor(p.chanNguyen)}/{Math.floor(maxEss)}</b></div>
                <div className="bar thin"><div className="bar-fill" style={{ width: pct(p.chanNguyen, maxEss), background: "#3f7f86" }} /></div>
              </div>
              <div className="xchar-bar">
                <div className="row-between"><small>Tâm lực</small><b>{Math.floor(p.tamLuc)}/{maxMind}</b></div>
                <div className="bar thin"><div className="bar-fill" style={{ width: pct(p.tamLuc, maxMind), background: "#7a4a8a" }} /></div>
              </div>
            </div>
          </section>

          {p.hp < maxHp - 0.5 && <VitalityCard p={p} compact />}
          <StrengthCard p={p} />
          <PathsCard p={p} />
        </div>}
      </aside>
    </div>,
    document.body,
  );
}
