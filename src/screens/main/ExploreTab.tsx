import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { EXPLORE_INTERVAL, resourceWeights, setActivity } from "../../game/progression";
import { REGIONS } from "../../data/regions";
import { factionById } from "../../data/factions";
import { PATHS } from "../../data/paths";
import { goTo, updateProgress } from "../../game/gameStore";
import { awayFromHome, currentZone, encounterEnemy, eventBattle, pendingDef, resolveEvent, travelBlock, travelTo, zoneEventWeight, zoneGatherWeights } from "../../game/explore";
import { LOOT_BY_ID, lootName } from "../../data/exploreLoot";
import { ROUTE_AREAS, TRAVEL_STAMINA, areaKeyOf } from "../../data/exploreZones";
import { LOCAL_AREAS } from "../../data/localAreas";
import { GU_GAME } from "../../data/guGame";
import ExploreStage from "./ExploreStage";
import ZoneWalkMap from "./ZoneWalkMap";
import ExploreEventCard from "./ExploreEventCard";
import ExploreActs from "./ExploreActs";
import ManualBattle from "./ManualBattle";
import KhuyenVuongCard from "./KhuyenVuongCard";
import TinVuongCard from "./TinVuongCard";
import BaoVuongCard from "./BaoVuongCard";
import { stashMatsAndStones } from "../../game/home";
import { ENEMIES, type EnemyDef } from "../../combat/battle";
import { BEAST_LOOT } from "../../data/exploreLoot";
import { ITEMS } from "../../data/guGame";
import { EXPLORE_EVENTS } from "../../data/exploreEvents";
import { maxStaminaOf } from "../../game/vitality";
import { UiIcon } from "../../art/uiIcons";
import { exploreHint } from "../../game/exploreHints";

export default function ExploreTab({ c, p }: { c: Character; p: Progress }) {
  const region = REGIONS[c.regionId];
  const faction = factionById(c.factionId);
  const [lastMsg, setLastMsg] = useState("");
  const exploring = p.activity === "tham-hiem";
  const maxSta = maxStaminaOf(p);
  const ev = pendingDef(p);
  const hint = exploreHint(c, p);
  const enemy = p.pendingEvent?.enemyId ? encounterEnemy(p.pendingEvent) : null;

  const weights = resourceWeights(c);
  const zone = currentZone(p);
  const nameOfArea = (k: string) => ROUTE_AREAS[k]?.name ?? LOCAL_AREAS.find((a) => a.id === k)?.name ?? REGIONS[k as keyof typeof REGIONS]?.name ?? region.name;
  const away = awayFromHome(c, p);
  const homeKey = areaKeyOf(c);
  const gatherW = zoneGatherWeights(zone, weights).sort((a, b) => b[1] - a[1]);
  const lootTotal = gatherW.reduce((s, [, w]) => s + w, 0);
  const forageTotal = Object.values(zone.forage).reduce((s, w) => s + w, 0);
  const beastTotal = Object.values(zone.beasts).reduce((s, w) => s + w, 0);
  const evTotal = EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank).reduce((s, e) => s + zoneEventWeight(zone, e), 0);
  const evPct = (id: string) => { const e = EXPLORE_EVENTS.find((x) => x.id === id); return e && (e.minRank ?? 1) <= p.rank ? (zoneEventWeight(zone, e) / evTotal) * 100 : 0; };

  /** Trận đang diễn: tự thao tác ("danh-tay") hoặc tự đánh (đánh / thu phục) — cả hai đều xem diễn biến rồi mới tổng kết */
  const [fight, setFight] = useState<{ choice: string; enemy: EnemyDef } | null>(null);
  const choose = (choiceId: string) => {
    if (choiceId === "danh-tay" && enemy) { setFight({ choice: choiceId, enemy }); return; }
    const auto = eventBattle(p, choiceId);
    if (auto) { setFight({ choice: choiceId, enemy: auto }); return; }
    let message = "";
    updateProgress((cc, pp) => { const r = resolveEvent(cc, pp, choiceId); message = r.message; return r.progress; });
    setLastMsg(message);
  };

  const startLabel = p.injured ? "Đang trọng thương" : p.stamina < zone.stamina ? "Thiếu thể lực"
    : p.activity === "tu-luyen" ? "Xuất quan để đi" : p.activity === "luyen-hoa" ? "Dừng luyện hóa để đi" : p.activity === "suy-dien" ? "Dừng suy diễn để đi" : "Lên đường";

  return (
    <div className="tab-content">
      <div className="xgrid">
      <div className="card xmap-card">
        <ZoneWalkMap c={c} p={p} inset={<ExploreStage c={c} p={p} />} />
        <div className="xctl">
          {exploring ? (
            <button type="button" className="btn xctl-go on" onClick={() => updateProgress((_c, pp) => setActivity(pp, "nghi"))}>Dừng</button>
          ) : (
            <button type="button" className="btn btn-primary xctl-go" disabled={p.injured || p.stamina < zone.stamina}
              onClick={() => updateProgress((_c, pp) => setActivity(pp, "tham-hiem"))}>{startLabel}</button>
          )}
          <div className="xctl-sta" title={`Thể lực ${Math.floor(p.stamina)}/${maxSta} · −${zone.stamina} mỗi lượt`}>
            <div className="bar"><div className="bar-fill" style={{ width: `${(p.stamina / maxSta) * 100}%`, background: "var(--gold)" }} /></div>
            {exploring && !ev && <div className="bar thin"><div className="bar-fill" style={{ width: `${(p.exploreTimer / EXPLORE_INTERVAL) * 100}%`, background: region.color }} /></div>}
            <small>{Math.floor(p.stamina)}/{maxSta}</small>
          </div>
          <label className="xctl-tog" title="Hết thể lực thì nghỉ, hồi đầy tự đi tiếp">
            <input type="checkbox" checked={p.autoExplore} aria-label="Hết thể lực thì nghỉ, hồi đầy tự đi tiếp"
              onChange={(e) => updateProgress((_c, pp) => ({ ...pp, autoExplore: e.target.checked }))} />
            <UiIcon name="auto" />
          </label>
          <button type="button" className="xctl-tog" title="Mở túi" aria-label="Mở túi" onClick={() => goTo("nhan-vat")}><UiIcon name="bag" /></button>
        </div>
        {hint && <p className="xhint" role="status"><UiIcon name={hint.icon} />{hint.text}</p>}
        <div className="travel-bar">
          {away ? (
            <button className="btn btn-sm" disabled={!!travelBlock(c, p, homeKey)} title={ROUTE_AREAS[p.areaKey]?.desc}
              onClick={() => updateProgress((cc, pp) => travelTo(cc, pp, homeKey))}>
              Về {nameOfArea(homeKey)}<small title="Thể lực"><UiIcon name="stamina" /><span className="sr-only">Thể lực </span>−{TRAVEL_STAMINA}</small>
            </button>
          ) : Object.entries(ROUTE_AREAS).map(([k, r]) => (
            <button key={k} className="btn btn-sm" disabled={!!travelBlock(c, p, k)} title={r.desc}
              onClick={() => updateProgress((cc, pp) => travelTo(cc, pp, k))}>
              {r.name}{p.rank < r.minRank
                ? <small title={`Từ ${r.minRank} chuyển`}><UiIcon name="lock" /><span className="sr-only">Từ </span>{r.minRank}<span className="sr-only"> chuyển</span></small>
                : <small title="Thể lực"><UiIcon name="stamina" /><span className="sr-only">Thể lực </span>−{TRAVEL_STAMINA}</small>}
            </button>
          ))}
        </div>
      </div>

      <div className="xside">
      {ev && <ExploreEventCard p={p} onChoose={choose} />}
      {fight && ev && (
        <ManualBattle key={fight.choice} c={c} p={p} enemy={fight.enemy} auto={fight.choice !== "danh-tay"} onCancel={() => setFight(null)}
          onFinish={(r) => {
            let message = "";
            updateProgress((cc, pp) => { const x = resolveEvent(cc, pp, fight.choice, Math.random, r); message = x.message; return x.progress; });
            setLastMsg(message); setFight(null);
          }} />
      )}
      {!ev && lastMsg && <p className="xev-result small">{lastMsg}</p>}

      {!exploring && (p.nguyenThach >= 1 || Object.values(p.materials).reduce((t, n) => t + n, 0) > 0) && (
        <div className="notice-inline small">
          <span>◆ {Math.floor(p.nguyenThach)} · {Object.values(p.materials).reduce((t, n) => t + n, 0)} vật liệu — chết sẽ mất</span>
          <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => stashMatsAndStones(pp))}>Cất</button>
        </div>
      )}
      <ExploreActs c={c} p={p} />
      <KhuyenVuongCard c={c} p={p} />
      <TinVuongCard c={c} p={p} />
      <BaoVuongCard c={c} p={p} />

      <details className="card xrates">
        <summary className="small muted">ⓘ Tỉ lệ rơi ở {zone.name}</summary>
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
      </div>
    </div>
  );
}
