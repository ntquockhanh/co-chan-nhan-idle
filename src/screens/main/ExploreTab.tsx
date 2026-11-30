import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { EXPLORE_INTERVAL, resourceWeights, setActivity } from "../../game/progression";
import { REGIONS } from "../../data/regions";
import { factionById } from "../../data/factions";
import { PATHS } from "../../data/paths";
import { goTo, updateProgress } from "../../game/gameStore";
import { currentZone, pendingDef, resolveEvent, selectZone, zoneEventWeight, zoneGatherWeights } from "../../game/explore";
import { LOOT_BY_ID, lootName } from "../../data/exploreLoot";
import { DANGER_LABEL, zonesOf, type ExploreZone } from "../../data/exploreZones";
import { LOCAL_AREAS } from "../../data/localAreas";
import { GU_GAME } from "../../data/guGame";
import { ZONE_MAPS } from "../../data/zoneMaps";
import ExploreStage from "./ExploreStage";
import { EVENT_ART } from "../../data/exploreArt";
import { BEAST_ART } from "../../data/beastArt";
import { ENEMIES } from "../../combat/battle";
import { BEAST_LOOT } from "../../data/exploreLoot";
import { ITEMS } from "../../data/guGame";
import { EXPLORE_EVENTS } from "../../data/exploreEvents";
import { maxStaminaOf } from "../../game/vitality";

export default function ExploreTab({ c, p }: { c: Character; p: Progress }) {
  const region = REGIONS[c.regionId];
  const faction = factionById(c.factionId);
  const [lastMsg, setLastMsg] = useState("");
  const exploring = p.activity === "tham-hiem";
  const maxSta = maxStaminaOf(p);
  const ev = pendingDef(p);
  const enemy = p.pendingEvent?.enemyId ? ENEMIES.find((e) => e.id === p.pendingEvent!.enemyId) : null;
  const offer = p.pendingEvent?.offer;
  const hasHealFood = Object.values(ITEMS).some((i) => i.heal && (p.items[i.id] ?? 0) > 0);

  const owned = Object.entries(p.materials).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const weights = resourceWeights(c);
  const zone = currentZone(p);
  const zones = zonesOf(p.areaKey);
  const areaName = LOCAL_AREAS.find((a) => a.id === p.areaKey)?.name ?? REGIONS[p.areaKey as keyof typeof REGIONS]?.name ?? region.name;
  const gatherW = zoneGatherWeights(zone, weights).sort((a, b) => b[1] - a[1]);
  const lootTotal = gatherW.reduce((s, [, w]) => s + w, 0);
  const forageTotal = Object.values(zone.forage).reduce((s, w) => s + w, 0);
  const beastTotal = Object.values(zone.beasts).reduce((s, w) => s + w, 0);
  const evTotal = EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank).reduce((s, e) => s + zoneEventWeight(zone, e), 0);
  const evPct = (id: string) => { const e = EXPLORE_EVENTS.find((x) => x.id === id); return e && (e.minRank ?? 1) <= p.rank ? (zoneEventWeight(zone, e) / evTotal) * 100 : 0; };

  const choose = (choiceId: string) => {
    let message = "";
    updateProgress((cc, pp) => { const r = resolveEvent(cc, pp, choiceId); message = r.message; return r.progress; });
    setLastMsg(message);
  };

  const startLabel = p.injured ? "Đang trọng thương" : p.stamina < zone.stamina ? "Thiếu thể lực"
    : p.activity === "tu-luyen" ? "Xuất quan để đi" : p.activity === "luyen-hoa" ? "Dừng luyện hóa để đi" : "Lên đường";

  return (
    <div className="tab-content">
      <ExploreStage c={c} p={p} />
      {ev && (
        <div className="card event-card">
          {EVENT_ART[ev.id] && (
            <div className="event-hero">
              <img src={EVENT_ART[ev.id]} alt="" draggable={false} />
              {enemy && BEAST_ART[enemy.id] && <img className="event-hero-beast" src={BEAST_ART[enemy.id].src} alt={enemy.name} draggable={false} />}
            </div>
          )}
          <div className="event-kicker">Sự kiện</div>
          <h4>{ev.name}{enemy ? ` — ${enemy.name}` : ""}</h4>
          <p>{ev.text}</p>
          {enemy && (
            <p className="small muted">
              {enemy.name}: chuyển {enemy.rank} · sinh lực {enemy.hp} · công {enemy.atk}
              {enemy.rank > p.rank && <span className="danger-tag"> · Nguy hiểm</span>}
            </p>
          )}
          {offer && <p className="small">Chào bán: <b>{ITEMS[offer.item].name} ×{offer.qty}</b> giá <b>{offer.price} ◆</b> (bằng nửa giá chợ).</p>}
          <div className="event-choices">
            {ev.choices!.map((ch) => {
              const disabled = (ch.id === "mua" && (!offer || p.nguyenThach < offer.price)) || (ch.id === "giup" && !hasHealFood);
              return (
                <button key={ch.id} className={`btn ${ch.id === ev.choices![0].id ? "btn-primary" : ""}`} disabled={disabled} onClick={() => choose(ch.id)}>
                  {ch.label}
                  <small>{ch.outcome}</small>
                </button>
              );
            })}
          </div>
          <p className="small muted">Thám hiểm tạm dừng cho tới khi ngươi quyết định.</p>
        </div>
      )}
      {!ev && lastMsg && <div className="card event-result"><p>{lastMsg}</p></div>}

      <div className="card">
        <div className="row-between">
          <h4>Thám hiểm: {zone.name}</h4>
          {exploring ? (
            <button className="toggle on" onClick={() => updateProgress((_c, pp) => setActivity(pp, "nghi"))}>Dừng thám hiểm</button>
          ) : (
            <button className="toggle" disabled={p.injured || p.stamina < zone.stamina}
              onClick={() => updateProgress((_c, pp) => setActivity(pp, "tham-hiem"))}>{startLabel}</button>
          )}
        </div>
        <div className="bar-label"><span>Thể lực</span><span>{Math.floor(p.stamina)}/{maxSta}</span></div>
        <div className="bar"><div className="bar-fill" style={{ width: `${(p.stamina / maxSta) * 100}%`, background: "#a87a12" }} /></div>
        {exploring && !ev && (
          <div className="bar thin" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${(p.exploreTimer / EXPLORE_INTERVAL) * 100}%`, background: region.color }} /></div>
        )}
        <p className="muted small">
          Mỗi {EXPLORE_INTERVAL} giây một lượt, tốn {zone.stamina} thể lực, gặp một sự kiện ngẫu nhiên. Thám hiểm không cho nguyên thạch trực tiếp — kiếm nguyên thạch ở bảng Nhiệm vụ.
          {p.resumeExplore && " Đang nghỉ lấy lại sức, hồi đầy sẽ tự đi tiếp."}
        </p>
        <label className="check-row">
          <input type="checkbox" checked={p.autoExplore} onChange={(e) => updateProgress((_c, pp) => ({ ...pp, autoExplore: e.target.checked }))} />
          <span>Hết thể lực thì nghỉ, hồi đầy tự đi tiếp</span>
        </label>
        <p className="small">Đã thám hiểm: <b>{p.totalExplores}</b> lượt</p>
      </div>

      <div className="card">
        <div className="row-between">
          <h4>Vùng lân cận — {areaName}</h4>
          <span className="small muted">{zones.length} vùng</span>
        </div>
        <ZoneMap img={ZONE_MAPS[p.areaKey]} zones={zones} current={zone.id} rank={p.rank} color={region.color}
          onPick={(id) => updateProgress((_c, pp) => selectZone(pp, id))} locked={!!ev} />
        <div className="zone-list">
          {zones.map((z) => {
            const lockedRank = z.minRank > p.rank;
            const on = z.id === zone.id;
            return (
              <button key={z.id} className={`zone-row ${on ? "on" : ""}`} disabled={lockedRank || !!ev}
                onClick={() => updateProgress((_c, pp) => selectZone(pp, z.id))}>
                <span className="zone-name">{z.name}{z.src === "nguyen-tac" && <em className="zone-src"> nguyên tác</em>}</span>
                <span className={`zone-danger d${z.danger}`}>{DANGER_LABEL[z.danger]}</span>
                <small className="zone-desc">{lockedRank ? `Cần đạt ${z.minRank} chuyển.` : z.desc}</small>
                <small className="zone-meta">−{z.stamina} thể lực/lượt · {Object.keys(z.beasts).length} loài thú · {Object.keys(z.gather).length} loại vật liệu</small>
              </button>
            );
          })}
        </div>
        {ev && <p className="small muted">Giải quyết sự kiện đang chờ rồi mới đổi vùng được.</p>}
      </div>

      <div className="card soft row-between">
        <span className="small muted">Vật liệu nhặt được: {owned.reduce((t, [, n]) => t + n, 0)} món ({owned.length} loại).</span>
        <button className="btn btn-sm" onClick={() => goTo("nhan-vat")}>Mở túi</button>
      </div>

      <details className="card" open>
        <summary><h4 style={{ display: "inline" }}>Tỉ lệ rơi ở {zone.name}</h4></summary>
        <p className="muted small">
          Mỗi lượt: nhặt vật liệu ~{evPct("nhat-vat-lieu").toFixed(0)}% · hái lượm ~{evPct("hai-luom").toFixed(0)}% · gặp dã thú ~{evPct("da-thu").toFixed(0)}% · Cổ hoang ~{evPct("co-hoang").toFixed(1)}%.
          {faction && ` ${faction.name} ưu thế ${faction.paths.map((x) => PATHS[x].name).join(", ")} (★).`}
        </p>
        <h5>Vật liệu</h5>
        {gatherW.map(([id, w]) => {
          const path = LOOT_BY_ID[id] && "path" in LOOT_BY_ID[id] ? (LOOT_BY_ID[id] as { path?: keyof typeof PATHS }).path : undefined;
          const color = path ? PATHS[path].color : "#5d5850";
          return (
            <div key={id} className="rate-row">
              <span style={{ color }}>{lootName(id)}{path && faction?.paths.includes(path) ? " ★" : ""}</span>
              <div className="bar thin"><div className="bar-fill" style={{ width: `${(w / lootTotal) * 100}%`, background: color }} /></div>
              <span className="small">{((w / lootTotal) * 100).toFixed(0)}%</span>
            </div>
          );
        })}
        {forageTotal > 0 && <>
          <h5>Hái lượm</h5>
          <p className="small">{Object.entries(zone.forage).sort((a, b) => b[1] - a[1]).map(([id, w]) => `${ITEMS[id]?.name ?? id} ${((w / forageTotal) * 100).toFixed(0)}%`).join(" · ")}</p>
        </>}
        <h5>Dã thú</h5>
        <ul className="beast-list small">
          {Object.entries(zone.beasts).sort((a, b) => b[1] - a[1]).map(([id, w]) => {
            const e = ENEMIES.find((x) => x.id === id);
            if (!e) return null;
            const drops = (BEAST_LOOT[id] ?? []).map((d) => `${d.name} ${Math.round(d.chance * 100)}%`).join(", ");
            const far = e.rank > p.rank + 1;
            return (
              <li key={id} className={far ? "muted" : ""}>
                <b>{e.name}</b> · chuyển {e.rank} · {((w / beastTotal) * 100).toFixed(0)}%
                {e.rank > p.rank && <span className="danger-tag"> · Mạnh hơn ngươi</span>}
                {far && " · chưa xuất hiện (cảnh giới quá thấp)"}
                {drops && <><br /><span className="muted">Rơi: thịt thú, {drops}</span></>}
              </li>
            );
          })}
        </ul>
        {zone.wildGu.length > 0 && <p className="small"><b>Cổ hoang:</b> {zone.wildGu.map((g) => GU_GAME[g]?.name ?? g).join(", ")}</p>}
        <h5>Sự kiện</h5>
        <ul className="event-list small">
          {EXPLORE_EVENTS.filter((e) => evPct(e.id) > 0).sort((a, b) => evPct(b.id) - evPct(a.id)).map((e) => (
            <li key={e.id}><b>{e.name}</b> {evPct(e.id).toFixed(evPct(e.id) < 1 ? 1 : 0)}%{e.kind === "choice" ? " (lựa chọn)" : ""}{e.stones ? " ◆" : ""} — {e.outcome ?? e.choices!.map((x) => x.label).join(" / ")}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

/** Sơ đồ vùng lân cận (tạm bằng SVG; thay bằng ảnh bản đồ khi có) */
function ZoneMap({ img, zones, current, rank, color, onPick, locked }: {
  img?: string; zones: ExploreZone[]; current: string; rank: number; color: string; onPick: (id: string) => void; locked: boolean;
}) {
  if (img) return (
    <div className="zone-img-map">
      <img src={img} alt="Bản đồ vùng thám hiểm" draggable={false} />
      {zones.map((z) => {
        const on = z.id === current, lockedRank = z.minRank > rank;
        return (
          <button key={z.id} className={`zone-pin d${z.danger} ${on ? "on" : ""} ${lockedRank ? "locked" : ""}`}
            style={{ left: `${z.pos[0] * 100}%`, top: `${z.pos[1] * 100}%` }}
            disabled={lockedRank || locked} onClick={() => onPick(z.id)} title={z.desc}>
            <i />
            <span>{lockedRank ? "🔒 " : ""}{z.name}</span>
          </button>
        );
      })}
    </div>
  );
  const W = 320, H = 190;
  const home = zones[0];
  const pt = (z: ExploreZone) => [16 + z.pos[0] * (W - 32), 14 + z.pos[1] * (H - 34)] as const;
  const [hx, hy] = pt(home);
  return (
    <svg className="zone-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sơ đồ vùng thám hiểm">
      <rect x="0" y="0" width={W} height={H} rx="8" fill={color} opacity="0.08" />
      {zones.slice(1).map((z) => { const [x, y] = pt(z); return <line key={z.id} x1={hx} y1={hy} x2={x} y2={y} stroke="#8a7a5a" strokeDasharray="3 4" strokeWidth="1" />; })}
      {zones.map((z) => {
        const [x, y] = pt(z);
        const on = z.id === current, lockedRank = z.minRank > rank;
        const fill = lockedRank ? "#b9b0a0" : ["", "#6a8a4a", "#b07a2a", "#a03a2a"][z.danger];
        return (
          <g key={z.id} className={`zone-node ${lockedRank || locked ? "locked" : ""}`} onClick={() => !lockedRank && !locked && onPick(z.id)}>
            <circle cx={x} cy={y} r={16} fill="transparent" />
            <circle cx={x} cy={y} r={on ? 9 : 6} fill={fill} stroke={on ? "#2a2418" : "#fff"} strokeWidth={on ? 2.5 : 1.5} />
            <text x={x} y={y + (z.pos[1] > 0.8 ? -12 : 18)} textAnchor="middle" fontSize="9.5" fill="#2a2418" fontWeight={on ? 700 : 400}>
              {lockedRank ? "🔒 " : ""}{z.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
