import type { Character, Progress } from "../../game/types";
import { ITEMS, GU_GAME } from "../../data/guGame";
import { LOOT_BY_ID } from "../../data/exploreLoot";
import { HERB_GU, HERB_ITEMS, HERB_MATS, HERB_TIDE_MULT, HEAL_TIDE_MULT } from "../../data/medicineHall";
import { villageOf } from "../../data/tide";
import { tideClock } from "../../game/tide";
import { heal, healCost, herbMult } from "../../game/medicineHall";
import { donate, donateLeftToday, donateValue, guDonatable, type DonateKind } from "../../game/clanVault";
import { maxHpOf } from "../../game/vitality";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import GoodThumb from "./GoodThumb";
import { HelpTip, Stat } from "./Help";
import { CLAN_ART } from "../../data/clanArt";
import ClanScene from "./ClanScene";

/** Dược đường: trị thương có phí, trưng thu dược liệu lấy cống hiến (nguyên tác và số liệu: data/medicineHall.ts) */
export default function MedicineHall({ c, p }: { c: Character; p: Progress }) {
  const tide = tideClock(villageOf(c.factionId)).phase === "trieu";
  const cost = healCost(p, tide);
  const max = maxHpOf(p);
  const mult = herbMult(tide);
  const rows: { kind: DonateKind; id: string; n: number; uid?: string; name: string }[] = [
    ...HERB_MATS.filter((id) => (p.materials[id] ?? 0) > 0).map((id) => ({ kind: "mat" as const, id, n: p.materials[id], name: LOOT_BY_ID[id]?.name ?? id })),
    ...HERB_ITEMS.filter((id) => (p.items[id] ?? 0) > 0).map((id) => ({ kind: "item" as const, id, n: p.items[id], name: ITEMS[id].name })),
    ...p.gu.filter((g) => HERB_GU.includes(g.defId) && guDonatable(p, g.uid)).map((g) => ({ kind: "gu" as const, id: g.defId, n: 1, uid: g.uid, name: GU_GAME[g.defId].name })),
  ];
  return (
    <div className="tab-content">
      <div className="hall-split span-all">
        <div className="card">
          <div className="row-between">
            <h4>Dược đường <HelpTip id="duoc-duong" /></h4>
            {tide && <span className="badge-injured">Lang triều · quá tải</span>}
          </div>
          <ClanScene src={CLAN_ART.duocDuong} />
          <div className="chip-row">
            <Stat icon="hp" label="Khí huyết" tone={p.injured ? "warn" : undefined}>{Math.floor(Math.min(p.hp, max))}/{max}{p.injured ? " · trọng thương" : ""}</Stat>
            <Stat icon="reward" label="Cống hiến">{p.clan.contrib}</Stat>
            <Stat icon="flag" label="Số lần tử vong">tử vong {p.deathCount}</Stat>
          </div>
          <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.min(100, (p.hp / max) * 100)}%`, background: p.injured ? "#ad4336" : undefined }} /></div>
          {cost > 0 ? (
            <div className="row-gap" style={{ marginTop: 8 }}>
              <button className="btn btn-primary" disabled={p.nguyenThach < cost} onClick={() => confirmSpend(cost, "Trị thương ở Dược đường", () => updateProgress((_c, pp) => heal(pp, "stones", tide)))}>Trị thương · ◆ {cost}</button>
              <button className="btn" disabled={p.clan.contrib < cost} onClick={() => updateProgress((_c, pp) => heal(pp, "contrib", tide))}>{cost} cống hiến</button>
              {tide && <small className="muted">phí ×{HEAL_TIDE_MULT}</small>}
            </div>
          ) : <p className="clan-cap">Khí huyết đầy</p>}
        </div>

        <div className="card">
          <div className="row-between">
            <h4>Trưng thu dược liệu</h4>
            {tide && <span className="small">cống hiến ×{HERB_TIDE_MULT}</span>}
          </div>
          {!rows.length && <p className="clan-cap">Chưa có dược liệu để nộp</p>}
          <div className="scroll-pane">
            {rows.map((r) => {
              const left = donateLeftToday(p, r.kind, r.id);
              const each = donateValue(r.kind, r.id, p, r.uid, mult);
              const many = Math.min(r.n, left);
              return (
                <div key={r.uid ?? `${r.kind}:${r.id}`} className={`shop-row ${left < 1 ? "sold" : ""}`}>
                  <GoodThumb kind={r.kind} id={r.id} />
                  <span className="shop-name"><b>{r.name}</b>{r.kind !== "gu" && <small className="muted"> ×{r.n}</small>}</span>
                  <span className="row-gap">
                    <span className="price">+{each}{r.kind !== "gu" ? "/cái" : ""}</span>
                    {left < 1 || each < 1 ? <span className="small muted">{each < 1 ? "Không nhận" : "Hôm nay đủ"}</span> : <>
                      <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => donate(pp, r.kind, r.id, 1, r.uid, Date.now(), mult))}>Nộp</button>
                      {r.kind !== "gu" && many > 1 && <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => donate(pp, r.kind, r.id, r.n, undefined, Date.now(), mult))}>×{many}</button>}
                    </>}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
