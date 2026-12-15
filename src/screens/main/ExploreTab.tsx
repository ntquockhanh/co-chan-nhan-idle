import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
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
import ExploreForks from "./ExploreForks";
import { scoutSight } from "../../game/exploreForks";
import ZoneWalkMap from "./ZoneWalkMap";
import ExploreEventCard from "./ExploreEventCard";
import ExploreActs from "./ExploreActs";
import ExploreLog from "./ExploreLog";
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

/** Gợi ý dạng cảnh báo (vì sao chưa đi / chưa nên đi) vẫn hiện trên bản đồ; gợi ý hướng dẫn thì ẩn */
/** Lý do chạm vùng không đi được hiện bao lâu (ms) */
const BLOCK_MS = 3500;
/** Thể lực còn dưới số lượt này thì thanh chuyển son, nhấp nháy báo sắp cạn */
const STA_LOW_TURNS = 2;
const WARN_HINTS = new Set(["injured", "busy", "stamina", "low-hp", "low-essence"]);

export default function ExploreTab({ c, p }: { c: Character; p: Progress }) {
  const region = REGIONS[c.regionId];
  const faction = factionById(c.factionId);
  const [block, setBlock] = useState<{ text: string; n: number } | null>(null); // lý do vừa chạm vùng không đi được
  useEffect(() => { if (!block) return; const t = setTimeout(() => setBlock(null), BLOCK_MS); return () => clearTimeout(t); }, [block]);
  const [more, setMore] = useState(false); // ngăn "đi khu khác / cất đồ / tỉ lệ rơi" ở thanh dưới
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
    updateProgress((cc, pp) => resolveEvent(cc, pp, choiceId).progress);
  };

  // đo phần cảnh còn trống giữa thanh trên và thẻ sự kiện / thanh dưới → cảnh xếp nhân vật, chướng ngại vào đúng khoảng đó
  const fieldRef = useRef<HTMLDivElement>(null);
  const evId = ev?.id ?? "";
  useLayoutEffect(() => {
    const f = fieldRef.current;
    if (!f) return;
    const top = f.querySelector(".xfield-top"), mid = f.querySelector(".xfield-mid"), bot = f.querySelector(".xfield-bottom");
    const measure = () => {
      const r = f.getBoundingClientRect();
      // thẻ sự kiện nằm lệch sang bên (màn rộng) thì không chiếm chỗ của cảnh giữa
      const card = mid?.firstElementChild?.getBoundingClientRect();
      const low = card && card.left < r.left + r.width * 0.55 && mid!.firstElementChild!.classList.contains("xev") ? mid!.firstElementChild : bot;
      f.style.setProperty("--scene-top", `${Math.round((top?.getBoundingClientRect().bottom ?? r.top) - r.top)}px`);
      f.style.setProperty("--scene-low", `${Math.round(r.bottom - (low?.getBoundingClientRect().top ?? r.bottom))}px`);
    };
    const ro = new ResizeObserver(measure);
    [f, top, bot, mid?.firstElementChild].forEach((e) => e && ro.observe(e));
    // thẻ / trận / ngã rẽ hiện-ẩn không đổi cỡ khung → theo dõi thêm thay đổi con để đo lại (tránh giữ số đo cũ sau trận)
    const mo = new MutationObserver(measure);
    [mid, bot].forEach((e) => e && mo.observe(e, { childList: true }));
    measure();
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [evId, fight]);

  const startLabel = p.injured ? "Đang trọng thương" : p.stamina < zone.stamina ? "Thiếu thể lực"
    : p.activity === "tu-luyen" ? "Xuất quan để đi" : p.activity === "luyen-hoa" ? "Dừng luyện hóa để đi" : p.activity === "suy-dien" ? "Dừng suy diễn để đi" : "Lên đường";

  const sight = scoutSight(p);
  // mở bản đồ: cuộn tới vùng đang đứng
  const pan = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = pan.current; if (!b) return;
    b.scrollLeft = zone.pos[0] * b.scrollWidth - b.clientWidth / 2;
    b.scrollTop = zone.pos[1] * b.scrollHeight - b.clientHeight / 2;
  }, [zone.id, exploring]); // eslint-disable-line react-hooks/exhaustive-deps
  // máy tính: giữ chuột kéo để di bản đồ (điện thoại vuốt sẵn); kéo quá 5px thì nuốt cú bấm để không chọn nhầm vùng
  const drag = useRef<{ x: number; y: number; l: number; t: number; moved: boolean } | null>(null);
  const dragPan = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag.current = { x: e.clientX, y: e.clientY, l: e.currentTarget.scrollLeft, t: e.currentTarget.scrollTop, moved: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current; if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) { d.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
      if (d.moved) { e.currentTarget.scrollLeft = d.l - (e.clientX - d.x); e.currentTarget.scrollTop = d.t - (e.clientY - d.y); }
    },
    onPointerUp: () => { setTimeout(() => { drag.current = null; }); },
    onClickCapture: (e: React.MouseEvent) => { if (drag.current?.moved) { e.stopPropagation(); e.preventDefault(); } },
  };
  const warn = hint && WARN_HINTS.has(hint.id) ? hint : null;
  // lý do chặn trùng với cảnh báo đang hiện (trọng thương / thiếu thể lực) thì chỉ rung cảnh báo, không thêm dòng
  const sameAsWarn = !!block && ((warn?.id === "injured" && block.text === "Đang trọng thương.") || (warn?.id === "stamina" && block.text.includes("thể lực")));
  const autoTip = "Tự đi: tự chọn lối ở ngã rẽ; hết thể lực thì nghỉ, hồi đầy đi tiếp";
  const staBar = (
    <div className={`xctl-sta ${p.stamina < zone.stamina * STA_LOW_TURNS ? "is-low" : ""}`} title={`Thể lực ${Math.floor(p.stamina)}/${maxSta} · −${zone.stamina} mỗi lượt`}>
      <div className="xsta-head">
        <span className="xsta-seal" aria-hidden="true"><UiIcon name="stamina" /></span>
        <b className="xsta-name">Thể lực</b>
        <span className="xsta-num"><b>{Math.floor(p.stamina)}</b>/{maxSta}</span>
        <small className="xsta-turns"><span className="xsta-con">còn </span>{Math.floor(p.stamina / zone.stamina)} lượt</small>
      </div>
      {/* vạch chia: mỗi ô = thể lực một lượt đi ở vùng này */}
      <div className="xsta-track" style={{ "--seg": `${(zone.stamina / maxSta) * 100}%` } as CSSProperties}>
        <div className="xsta-fill" style={{ width: `${(p.stamina / maxSta) * 100}%` }} />
      </div>
      {exploring && !ev && <div className="xsta-step" title="Nhịp tới bước kế"><i style={{ width: `${(p.exploreTimer / EXPLORE_INTERVAL) * 100}%`, background: region.color }} /></div>}
    </div>
  );
  const autoTog = (
    <label className="xctl-tog" title={autoTip}>
      <input type="checkbox" checked={p.autoExplore} aria-label={autoTip}
        onChange={(e) => updateProgress((_c, pp) => ({ ...pp, autoExplore: e.target.checked }))} />
      <UiIcon name="auto" />
    </label>
  );

  // màn "đang thám hiểm": đang đi, đang gặp chuyện, đang đánh, hoặc nghỉ giữa đường chờ hồi thể lực
  if (exploring || ev || fight || (p.activity === "nghi" && p.resumeExplore)) return (
    <div className="tab-content">
      <div className="xfield" ref={fieldRef}>
        <ExploreStage c={c} p={p} />
        {/* mọi thứ đè lên cảnh: không cuộn, nhìn trọn diễn biến */}
        <div className="xfield-ov">
          <div className="xfield-top">
            <button type="button" className="btn btn-sm" disabled={!!ev || !!fight}
              onClick={() => updateProgress((_c, pp) => (pp.activity === "tham-hiem" ? setActivity(pp, "nghi") : { ...pp, resumeExplore: false }))}>‹ Rút về</button>
            <b>{zone.name}</b>
            {sight > 0 && <span className="xfield-sight small" title="Cổ điều tra: thấy trước các lối">Dò trước {sight} bước</span>}
          </div>
          <div className="xfield-mid">
            {ev && !fight && <ExploreEventCard p={p} onChoose={choose} />}
            {fight && ev && (
              <ManualBattle key={fight.choice} c={c} p={p} enemy={fight.enemy} auto={fight.choice !== "danh-tay"} onCancel={() => setFight(null)}
                onFinish={(r) => {
                  updateProgress((cc, pp) => resolveEvent(cc, pp, fight.choice, Math.random, r).progress);
                  setFight(null);
                }} />
            )}
          </div>
          <div className="xfield-bottom">
            {/* màn rộng: ngã rẽ + kết quả dạt sang phải đường mòn (không ép nhân vật); màn hẹp: nằm trên thanh dưới như cũ */}
            <div className="xside">
              {!ev && <ExploreForks p={p} />}
              {!ev && <ExploreLog p={p} />}
            </div>
            <div className="xctl">
              {staBar}
              {autoTog}
              {sight > 0 && p.autoExplore && (
                <button type="button" className="btn btn-sm xctl-mode" title="Tự đi chọn lối theo chế độ này"
                  onClick={() => updateProgress((_c, pp) => ({ ...pp, exploreMode: pp.exploreMode === "danh" ? "tranh" : "danh" }))}>
                  <UiIcon name={p.exploreMode === "danh" ? "fight" : "shield"} />{p.exploreMode === "danh" ? "Tìm thú" : "Tránh chiến"}
                </button>
              )}
              <button type="button" className="xctl-tog" title="Mở túi" aria-label="Mở túi" onClick={() => goTo("nhan-vat")}><UiIcon name="bag" /></button>
            </div>
            {hint && hint.id !== "scene" && hint.id !== "fork" && <p className="xhint" role="status"><UiIcon name={hint.icon} />{hint.text}</p>}
          </div>
        </div>
      </div>
    </div>
  );

  // màn "chọn vùng": bản đồ chiếm gần trọn màn; nút điều khiển nằm trong bản đồ (máy tính) hoặc ngay dưới (điện thoại)
  const stash = (p.nguyenThach >= 1 || Object.values(p.materials).reduce((t, n) => t + n, 0) > 0) && (
    <button type="button" className="btn btn-sm" title="Nguyên thạch và vật liệu mang theo — chết sẽ mất. Bấm để cất về nhà."
      onClick={() => updateProgress((_c, pp) => stashMatsAndStones(pp))}>Cất ◆ {Math.floor(p.nguyenThach)} · {Object.values(p.materials).reduce((t, n) => t + n, 0)} vật liệu</button>
  );
  const rates = (
      <details className="zov-rates">
      <summary className="small muted" title={`Tỉ lệ rơi ở ${zone.name}`}>ⓘ Tỉ lệ rơi</summary>
      <div className="card xrates">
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
      </div>
    </details>
  );
  const controls = <>
    <div className="zov-acts"><ExploreActs c={c} p={p} /></div>
    <div className="zov-bar">
      <div className="xctl">
        <span className="zov-here"><b>{zone.name}</b><small className={`zone-danger d${zone.danger}`}>{Array.from({ length: zone.danger }, (_, k) => <UiIcon key={k} name="shield" />)}</small><small><UiIcon name="stamina" />−{zone.stamina}</small></span>
        <button type="button" className="btn btn-primary xctl-go" disabled={p.injured || p.stamina < zone.stamina}
          onClick={() => updateProgress((_c, pp) => setActivity(pp, "tham-hiem"))}>{startLabel}</button>
        {staBar}
        {autoTog}
        <button type="button" className="xctl-tog" title="Mở túi" aria-label="Mở túi" onClick={() => goTo("nhan-vat")}><UiIcon name="bag" /></button>
        <button type="button" className={`btn btn-sm zov-more-btn${more ? " on" : ""}`} aria-expanded={more} onClick={() => setMore(!more)}>Khu khác ▴</button>
      </div>
      {more && <div className="travel-bar zov-more">
        {stash}
          {away ? (
            <button className="btn btn-sm" disabled={!!travelBlock(c, p, homeKey)} title={travelBlock(c, p, homeKey) ?? ROUTE_AREAS[p.areaKey]?.desc}
              onClick={() => updateProgress((cc, pp) => travelTo(cc, pp, homeKey))}>
              Về {nameOfArea(homeKey)}<small title="Thể lực"><UiIcon name="stamina" /><span className="sr-only">Thể lực </span>−{TRAVEL_STAMINA}</small>
            </button>
          ) : Object.entries(ROUTE_AREAS).map(([k, r]) => (
            <button key={k} className="btn btn-sm" disabled={!!travelBlock(c, p, k)} title={travelBlock(c, p, k) ?? r.desc}
              onClick={() => updateProgress((cc, pp) => travelTo(cc, pp, k))}>
              {r.name}{p.rank < r.minRank
                ? <small title={`Từ ${r.minRank} chuyển`}><UiIcon name="lock" /><span className="sr-only">Từ </span>{r.minRank}<span className="sr-only"> chuyển</span></small>
                : <small title="Thể lực"><UiIcon name="stamina" /><span className="sr-only">Thể lực </span>−{TRAVEL_STAMINA}</small>}
            </button>
          ))}
      {rates}
      </div>}
    </div>
  </>;
  return (
    <div className="tab-content">
      {/* bản đồ phủ kín khung (kéo được), mọi thứ khác nằm đè trong khung */}
      <div className="xmapscreen">
        <div ref={pan} className="xmap-pan" {...dragPan}><ZoneWalkMap c={c} p={p} onMsg={(text) => setBlock((b) => ({ text, n: (b?.n ?? 0) + 1 }))} /></div>
        <div className="zov">
          {controls}
          <div className="zov-cards">
            {/* chỉ giữ cảnh báo vì sao chưa đi được (trọng thương, bận, hết thể lực, khí huyết / chân nguyên thấp) */}
            {warn && <p key={`w${block?.n ?? 0}`} className={`xhint zov-warn${block ? " bump" : ""}`} role="status"><UiIcon name={warn.icon} />{warn.text}</p>}
            {block && !sameAsWarn && <p key={`b${block.n}`} className="xhint zov-warn bump" role="status"><UiIcon name="lock" />{block.text}</p>}
            <ExploreLog p={p} />
            <KhuyenVuongCard c={c} p={p} />
            <TinVuongCard c={c} p={p} />
            <BaoVuongCard c={c} p={p} />
          </div>
        </div>
      </div>
    </div>
  );
}
