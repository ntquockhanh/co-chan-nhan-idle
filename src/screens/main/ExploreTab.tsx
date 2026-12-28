import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import { EXPLORE_INTERVAL, formatDuration, resourceWeights, setActivity } from "../../game/progression";
import { REGIONS } from "../../data/regions";
import { factionById } from "../../data/factions";
import { PATHS } from "../../data/paths";
import { pushToast, updateProgress } from "../../game/gameStore";
import { currentZone, encounterEnemy, eventBattle, pendingDef, resolveEvent, zoneEventWeight, zoneGatherWeights } from "../../game/explore";
import { LOOT_BY_ID, lootName } from "../../data/exploreLoot";
import { ZONE_BY_ID } from "../../data/exploreZones";
import { VILLAGE_NODE, journeyLeft, journeyLeg, journeySec, stopJourney, tripTime } from "../../game/journey";
import { GU_GAME } from "../../data/guGame";
import { TRACK_FOLLOW, TRACK_START, atFork, forkKey, scoutSight, trackHere } from "../../game/exploreForks";
import { chooseFork } from "../../game/progression";
import { EVENT_BY_ID } from "../../data/exploreEvents";
import { EVENT_ART, TRAIL_ART } from "../../data/exploreArt";
import { OBSTACLE_ART } from "../../data/obstacleArt";
import { OBSTACLE_BY_ID } from "../../data/obstacles";
import { FOG_SCENE } from "../../data/forkArt";
import { PLACE_ART } from "../../data/placeArt";
import huyHieuNhiemVu from "../../assets/art/ui/huy-hieu-nhiem-vu.jpg";
import huyHieuNhatKy from "../../assets/art/ui/huy-hieu-nhat-ky.jpg";
import { endOuting, extendOuting, goalName, placeTrap, startOuting } from "../../game/outing";
import OutingPicker from "./OutingPicker";
import { OUTING_EXTRA, OUTING_STEPS, outingHere } from "../../game/outingRules";
import WorldMap from "./WorldMap";
import { SOLO_MAP, placeName } from "../../data/worldMap";
import ExploreEventCard from "./ExploreEventCard";
import ExploreActs from "./ExploreActs";
import InheritanceCard from "./InheritanceCard";
import ManualBattle from "./ManualBattle";
import DodgeBattle from "./DodgeBattle";
import BoardBattle from "./BoardBattle";
import { warmFight } from "../../art/fightImages";
import { groundOf, stripOf } from "../../art/dodgeGround";
import KhuyenVuongCard from "./KhuyenVuongCard";
import TinVuongCard from "./TinVuongCard";
import BaoVuongCard from "./BaoVuongCard";
import QuestTracker from "./QuestTracker";
import ExploreLog from "./ExploreLog";
import BagDrawer from "./BagDrawer";
import { stepReady } from "../../game/mainQuest";
import { questReady } from "../../game/questBoard";
import { ENEMIES, type BattleResult, type EnemyDef } from "../../combat/battle";
import { BEAST_LOOT } from "../../data/exploreLoot";
import { ITEMS } from "../../data/guGame";
import { EXPLORE_EVENTS } from "../../data/exploreEvents";
import { maxStaminaOf, staminaRegenOf } from "../../game/vitality";
import { UiIcon } from "../../art/uiIcons";
import { actAlerts, exploreHint } from "../../game/exploreHints";
import { STOP_WORK, crossLeft } from "../../game/zoneWalk";

/** Gợi ý dạng cảnh báo (vì sao chưa đi / chưa nên đi) vẫn hiện trên bản đồ; gợi ý hướng dẫn thì ẩn */
/** Thông báo kết quả lối vừa chọn hiện bao lâu (ms) */
/** Thể lực còn dưới số lượt này thì thanh chuyển son, nhấp nháy báo sắp cạn */
const STA_LOW_TURNS = 2;
const WARN_HINTS = new Set(["injured", "stamina", "low-hp"]); // đang bận: đã có nút dừng ở thanh dưới; chân nguyên cạn: ô trên cùng đã đỏ
/** Kết quả đã có bảng riêng (chọn đồ rơi, tử vong) thì khỏi báo thêm */
const hasPanel = (before: Progress, after: Progress) => !!after.lootDrop || after.lastDeath !== before.lastDeath;

/** Thám hiểm trên bản đồ lớn */
export default function ExploreTab({ c, p, onCultivate }: { c: Character; p: Progress; onCultivate: () => void }) {
  const region = REGIONS[c.regionId];
  const faction = factionById(c.factionId);
  const [more, setMore] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false); // thẻ chọn mục tiêu chuyến đi / đặt bẫy
  const [bagOpen, setBagOpen] = useState(false); // ngăn kéo túi trượt từ phải sang
  const [activeBadge, setActiveBadge] = useState<"acts" | "inherit" | "quest" | "log" | "news" | null>(null); // chỉ mở 1 popup huy hiệu cùng lúc
  const [actsOpen, setActsOpen] = useState(true); // thu gọn / mở hàng huy hiệu dưới thanh khí huyết
  const inheritOpen = activeBadge === "inherit";
  const questOpen = activeBadge === "quest";
  const logOpen = activeBadge === "log";
  const newsOpen = activeBadge === "news";
  const inheritAlert = actAlerts(c, p).inherit;
  const questAlert = stepReady(p) || p.quests.board.some((q) => q.accepted && questReady(p, q));
  const hasNews = p.areaKey === "tam-xoa";
  const anyBadgeAlert = inheritAlert || questAlert || hasNews || p.injured;
  const toggleBadge = (id: "acts" | "inherit" | "quest" | "log" | "news") => {
    setBagOpen(false);
    setActiveBadge((cur) => (cur === id ? null : id));
  };
  const toggleActs = () => {
    setActsOpen((o) => {
      if (o) setActiveBadge(null);
      return !o;
    });
  };
  const questAndLogBadges = (
    <>
      <button type="button" className={`xact xact-quest${questOpen ? " on" : ""}`} aria-label="Bảng nhiệm vụ" aria-expanded={questOpen} onClick={() => toggleBadge("quest")}>
        <span className="xact-seal has-art">
          <img src={huyHieuNhiemVu} alt="" draggable={false} />
          {questAlert && <i className="xact-dot" />}
        </span>
        <small aria-hidden="true">Nhiệm vụ</small>
      </button>
      <button type="button" className={`xact xact-log${logOpen ? " on" : ""}`} aria-label="Nhật ký đường đi" aria-expanded={logOpen} onClick={() => toggleBadge("log")}>
        <span className="xact-seal has-art">
          <img src={huyHieuNhatKy} alt="" draggable={false} />
        </span>
        <small aria-hidden="true">Nhật ký</small>
      </button>
      <button type="button" className={`xact xact-news${newsOpen ? " on" : ""}`} aria-label="Bảng tin" aria-expanded={newsOpen} onClick={() => toggleBadge("news")}>
        <span className="xact-seal has-art">
          <img src={PLACE_ART["gt-bang-nhiem-vu"]} alt="" draggable={false} />
          {hasNews && <i className="xact-dot" />}
        </span>
        <small aria-hidden="true">Bảng tin</small>
      </button>
    </>
  );
  const badgePanel = activeBadge ? (
    <>
      <div className="zov-badge-backdrop" aria-hidden="true" onClick={() => setActiveBadge(null)} />
      {activeBadge !== "acts" && (
        <div className={`zov-badge-panel${newsOpen || inheritOpen ? " is-wide" : ""}`}>
          {inheritOpen && (
            <section className="xinfo xinherit-panel open" aria-label="Truyền thừa">
              <div className="xinfo-body xnews-body">
                <InheritanceCard c={c} p={p} />
              </div>
            </section>
          )}
          {questOpen && <QuestTracker c={c} p={p} onClose={() => setActiveBadge(null)} />}
          {logOpen && <ExploreLog p={p} onClose={() => setActiveBadge(null)} />}
          {newsOpen && (
            <section className="xinfo xnews-panel open" aria-label="Bảng tin">
              <div className="xinfo-body xnews-body">
                {hasNews ? (
                  <>
                    <KhuyenVuongCard c={c} p={p} />
                    <TinVuongCard c={c} p={p} />
                    <BaoVuongCard c={c} p={p} />
                  </>
                ) : (
                  <p className="xlog-empty">Hiện chưa có tin tức đặc biệt tại khu vực này.</p>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  ) : null;
  const [nudge, setNudge] = useState(0); // rung thẻ lựa chọn khi bấm ra ngoài nền khoá
  const lastLogRef = useRef<unknown>(p.exploreLog?.[0] ?? null);
  /** Chọn một lối động tĩnh, báo ngay kết quả bằng thông báo nổi bật (giống thông báo thu thập) */
  const pickSign = (i: number) => {
    let pushed: { msg: string; tone: "buy" | "warn" | "info" } | null = null;
    updateProgress((cc, pp) => {
      const next = chooseFork(cc, pp, i);
      if (next === pp || next.pendingEvent) return next;
      const e = next.exploreLog?.[0], fresh = e && e !== pp.exploreLog?.[0];
      const line = next.log[next.log.length - 1];
      if (fresh) {
        lastLogRef.current = e;
        const cleanText = e.text.replace(/^Thu:\s*/i, "").trim();
        pushed = {
          msg: `${e.title} — ${cleanText}`,
          tone: e.tone === "good" ? "buy" : e.tone === "bad" ? "warn" : "info",
        };
      } else {
        const fallback = line !== pp.log[pp.log.length - 1] ? line.replace(/^[^:·]*· /, "") : "Yên bình, không gặp gì.";
        pushed = { msg: `Đi tiếp — ${fallback}`, tone: "info" };
      }
      return next;
    });
    if (pushed) {
      const p0 = pushed as { msg: string; tone: "buy" | "warn" | "info" };
      pushToast(p0.msg, p0.tone);
    }
  }; // ngăn "đi khu khác / cất đồ / tỉ lệ rơi" ở thanh dưới
  const exploring = p.activity === "tham-hiem";
  const maxSta = maxStaminaOf(p);
  const ev = pendingDef(p);
  const hint = exploreHint(c, p);
  const enemy = p.pendingEvent?.enemyId ? encounterEnemy(p.pendingEvent) : null;

  const weights = resourceWeights(c);
  const zone = currentZone(p);
  const gatherW = zoneGatherWeights(zone, weights).sort((a, b) => b[1] - a[1]);
  const lootTotal = gatherW.reduce((s, [, w]) => s + w, 0);
  const forageTotal = Object.values(zone.forage).reduce((s, w) => s + w, 0);
  const beastTotal = Object.values(zone.beasts).reduce((s, w) => s + w, 0);
  const evTotal = EXPLORE_EVENTS.filter((e) => (e.minRank ?? 1) <= p.rank).reduce((s, e) => s + zoneEventWeight(zone, e), 0);
  const evPct = (id: string) => { const e = EXPLORE_EVENTS.find((x) => x.id === id); return e && (e.minRank ?? 1) <= p.rank ? (zoneEventWeight(zone, e) / evTotal) * 100 : 0; };

  /** Trận đang diễn: tự thao tác ("danh-tay") hoặc tự đánh (đánh / thu phục) — cả hai đều xem diễn biến rồi mới tổng kết */
  const [fight, setFight] = useState<{ choice: string; enemy: EnemyDef } | null>(null);
  useEffect(() => {
    const top = p.exploreLog?.[0] ?? null;
    if (!top || top === lastLogRef.current) return;
    lastLogRef.current = top;
    // Khi tự đi (autoExplore) tự nhặt vật liệu / hái lượm: cũng hiện thông báo thu thập nổi bật
    if (p.autoExplore && !fight) {
      const cleanText = top.text.replace(/^Thu:\s*/i, "").trim();
      pushToast(`${top.title} — ${cleanText}`, top.tone === "good" ? "buy" : top.tone === "bad" ? "warn" : "info");
    }
  }, [p.exploreLog, p.autoExplore, fight]);
  // Bật "Tự chiến": gặp dã thú thì tự vào trận đánh tự động luôn (không dừng chờ bấm "Chiến đấu")
  useEffect(() => {
    if (!p.autoFight || fight || p.injured) return;
    if (p.pendingEvent?.id !== "da-thu" || !enemy) return;
    setFight({ choice: "danh", enemy });
  }, [p.autoFight, p.pendingEvent, enemy, fight, p.injured]);
  // gặp thú là tải sẵn hình sân đấu, để bấm "Tự né đòn" vào trận ngay
  useEffect(() => { if (enemy) warmFight(stripOf(groundOf(c, p, enemy.id)), enemy.id); }, [enemy?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (choiceId: string) => {
    if (["danh-tay", "ne-don", "ban-co"].includes(choiceId) && enemy) { setFight({ choice: choiceId, enemy }); return; }
    const auto = eventBattle(p, choiceId);
    if (auto) { setFight({ choice: choiceId, enemy: auto }); return; }
    let msg = "";
    let tone: "buy" | "warn" | "info" = "info";
    updateProgress((cc, pp) => {
      const res = resolveEvent(cc, pp, choiceId);
      const e = res.progress.exploreLog?.[0], fresh = e && e !== pp.exploreLog?.[0];
      if (fresh) {
        lastLogRef.current = e;
        const cleanText = e.text.replace(/^Thu:\s*/i, "").trim();
        msg = `${e.title} — ${cleanText}`;
        tone = e.tone === "good" ? "buy" : e.tone === "bad" ? "warn" : "info";
      } else if (res.message) {
        msg = res.message;
        tone = /thu|nhận|bắt được|nhặt|đạt/i.test(res.message) ? "buy" : /bị thương|mất|thất bại/i.test(res.message) ? "warn" : "info";
      }
      if (hasPanel(pp, res.progress)) msg = "";
      return res.progress;
    });
    if (msg) pushToast(msg, tone);
  };

  /** Trận xem / tự đánh xong: áp kết quả vào sự kiện đang chờ */
  const finishFight = (r: BattleResult) => {
    let lootMsg = "";
    updateProgress((cc, pp) => {
      const res = resolveEvent(cc, pp, fight!.choice, Math.random, r);
      if (res.progress.exploreLog?.[0]) lastLogRef.current = res.progress.exploreLog[0];
      lootMsg = hasPanel(pp, res.progress) ? "" : res.message;
      return res.progress;
    });
    if (lootMsg) {
      pushToast(lootMsg, r.outcome === "win" ? "buy" : r.outcome === "death" ? "warn" : "info");
    }
    setFight(null);
  };

  const startLabel = p.injured ? "Đang trọng thương" : p.stamina < zone.stamina ? "Thiếu thể lực" : "Lên đường";
  const outing = outingHere(p);
  /** Tiến độ chuyến đi (mục tiêu, chặng) */
  const outingChip = outing && (
    <span className="xgoal-chip" title="Mục tiêu chuyến đi">
      <UiIcon name="flag" />{goalName(outing.goal)} · {Math.min(outing.got, outing.goal.need)}/{outing.goal.need} · chặng {Math.min(outing.step, OUTING_STEPS + outing.extra)}/{OUTING_STEPS + outing.extra}
    </span>
  );
  const go = (fn: (pp: Progress) => Progress) => { updateProgress((_c, pp) => setActivity(fn(pp), "tham-hiem")); setGoalOpen(false); };
  /** Bảng chọn mục tiêu + bẫy ở nơi đang đứng */
  const goalCard = goalOpen && (
    <OutingPicker p={p} onClose={() => setGoalOpen(false)} onGoal={(g) => go((pp) => startOuting(pp, g))}
      onToggleAuto={(on) => updateProgress((_c, pp) => ({ ...pp, autoExplore: on }))}
      onToggleAutoFight={(on) => updateProgress((_c, pp) => ({ ...pp, autoFight: on }))}
      onTrap={(target) => { updateProgress((_c, pp) => placeTrap(pp, target, Date.now())); setGoalOpen(false); }} />
  );

  const bagDrawer = bagOpen && <BagDrawer p={p} onClose={() => setBagOpen(false)} />;

  const sight = scoutSight(p);
  // bản đồ lớn nằm dưới mọi thứ; nhân vật chỉ là dấu ấn, không còn cảnh đi bộ
  // thông báo từ bản đồ (bắt / nhặt được, lý do chưa đi được) hiện ở hộp giữa màn hình (người chơi chốt 2026-12-18)
  const map = <WorldMap c={c} p={p} locked={!!(ev || fight)} onMsg={(text, tone) => pushToast(text, tone ?? "warn")} />;
  const warn = hint && WARN_HINTS.has(hint.id) && !(hint.id === "stamina" && (exploring || p.resumeExplore)) ? hint : null; // đang tự đi thì đã có bảng hồi thể lực
  // cảnh báo vì sao chưa đi được (trọng thương, bận, hết thể lực…): báo một lần ở hộp giữa màn hình khi vừa xuất hiện
  useEffect(() => { if (warn) pushToast(warn.text, "warn"); }, [warn?.id]); // eslint-disable-line react-hooks/exhaustive-deps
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
  /** Đang đi đường: thanh thể lực đổi thành thời gian còn lại tới nơi (ngắn dần); chỗ nút Lên đường thành nút Dừng chân */
  const trip = p.travel;
  const tripStop = trip && (() => {
    // dừng ở chặng gần nhất (journey.ts): quá nửa đoạn thì đi nốt tới chặng kế; chặng kế là đích thì cứ đi tiếp
    const { i, f } = journeyLeg(trip), k = f >= 0.5 ? i + 1 : i, nearEnd = k >= trip.path.length - 1;
    const name = (id: string) => ZONE_BY_ID[id]?.name ?? (id === "__village__" ? "Sơn trại" : id);
    const stopAt = nearEnd ? "Sắp tới nơi" : k > i ? `Đi nốt tới ${name(trip.path[k])} rồi dừng` : k > 0 ? `Dừng chân ở ${name(trip.path[k])}` : "Dừng chân, quay lại";
    return (
      <button type="button" className="btn xctl-go" title={stopAt} aria-label={stopAt} disabled={nearEnd}
        onClick={() => updateProgress((cc, pp) => stopJourney(cc, pp))}>{nearEnd ? "Sắp tới nơi" : k > 0 ? "Dừng chân" : "Dừng chân, quay lại"}</button>
    );
  })();
  const tripBar = trip && (() => {
    const left = journeyLeft(trip), total = journeySec(trip), dest = trip.path[trip.path.length - 1];
    // đi về trại: chặng cuối là nút sơn trại (không phải địa danh), hiện tên trại
    const destName = dest === VILLAGE_NODE ? faction?.name ?? "Sơn trại" : ZONE_BY_ID[dest]?.name ?? dest;
    return (
      <div className="xctl-sta is-trip" title={`${trip.mode === "bay" ? "Bay" : "Đi"} tới ${destName} · còn ${tripTime(left)}`}>
        <div className="xsta-head">
          <span className="xsta-seal" aria-hidden="true"><UiIcon name="clock" /></span>
          <b className="xsta-name">Tới {destName}</b>
          <span className="xsta-num">còn <b>{tripTime(left)}</b></span>
        </div>
        <div className="xsta-track" style={{ "--seg": "100%" } as CSSProperties} role="progressbar" aria-label="Thời gian còn lại"
          aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(left)}>
          <div className="xsta-fill" style={{ width: `${(left / total) * 100}%` }} />
        </div>
      </div>
    );
  })();
  const autoTog = (
    <label className="xctl-tog xctl-auto" title={autoTip}>
      <input type="checkbox" checked={p.autoExplore} aria-label={autoTip}
        onChange={(e) => {
          const on = e.target.checked;
          updateProgress((_c, pp) => ({ ...pp, autoExplore: on, resumeExplore: on ? pp.resumeExplore : false }));
        }} />
      <UiIcon name="auto" />
      <span>Tự đi</span>
      <i className="xctl-led" aria-hidden="true" />
    </label>
  );

  const autoFightTip = "Tự chiến: gặp dã thú thì tự động giao chiến ngay, thắng tự thu chiến lợi phẩm";
  const autoFightTog = (
    <label className="xctl-tog xctl-auto" title={autoFightTip}>
      <input type="checkbox" checked={!!p.autoFight} aria-label={autoFightTip}
        onChange={(e) => updateProgress((_c, pp) => ({ ...pp, autoFight: e.target.checked }))} />
      <UiIcon name="fight" />
      <span>Tự chiến</span>
      <i className="xctl-led" aria-hidden="true" />
    </label>
  );

  // màn "đang thám hiểm": đang đi, đang gặp chuyện, đang đánh, hoặc nghỉ giữa đường chờ hồi thể lực
  if (exploring || ev || fight || (p.activity === "nghi" && p.resumeExplore) || outing?.done) return (
    <div className="tab-content">
      <div className="xfield xworld">
        <div className="xfield-map-lock" aria-hidden="true">{map}</div>
        {/* mọi thứ đè lên bản đồ: không cuộn, nhìn trọn diễn biến */}
        <div className="xfield-ov">
          <div className="xfield-head">
            <div className="xfield-top">
              <b>{placeName(c, zone.id)}</b>
              {outingChip}
              {sight > 0 && <span className="xfield-sight small" title="Cổ điều tra: thấy trước các lối">Dò trước {sight} bước</span>}
            </div>
            <div className="zov-acts xfield-acts">{questAndLogBadges}</div>
          </div>
          <div className="xfield-mid">
            {ev && !fight && createPortal(
              <div className="xchoice-lock" role="dialog" aria-modal="true" aria-label={ev.name} onClick={() => setNudge((n) => n + 1)}>
                <div key={nudge} className={`xchoice-box${nudge ? " nudge" : ""}`} onClick={(e) => e.stopPropagation()}>
                  <ExploreEventCard p={p} onChoose={choose} />
                </div>
              </div>,
              document.body,
            )}
            {/* hết chuyến: khoá khung hình buộc chọn về / đi thêm / chuyến mới */}
            {outing?.done && !ev && !fight && createPortal(
              <div className="xchoice-lock" role="dialog" aria-modal="true" aria-label="Hết chuyến" onClick={() => setNudge((n) => n + 1)}>
                <div key={nudge} className={`xchoice-box${nudge ? " nudge" : ""}`} onClick={(e) => e.stopPropagation()}>
                  <div className="card xgoal xgoal-end">
                    <b>Hết chuyến · {goalName(outing.goal)}</b>
                    <p>{outing.got >= outing.goal.need ? "Đã xong mục tiêu, được thưởng thêm (xem nhật ký)." : `Chưa xong: ${outing.got}/${outing.goal.need}.`}</p>
                    <div className="xgoal-list">
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => updateProgress((_c, pp) => endOuting(pp))}>Về</button>
                      {!outing.extra && <button type="button" className="btn btn-sm" disabled={p.stamina < zone.stamina}
                        onClick={() => updateProgress((_c, pp) => setActivity(extendOuting(pp), "tham-hiem"))}>Đi thêm {OUTING_EXTRA} chặng (dễ gặp thú mạnh, của quý)</button>}
                      <button type="button" className="btn btn-sm" disabled={p.stamina < zone.stamina}
                        onClick={() => updateProgress((_c, pp) => setActivity(startOuting(pp, outing.goal), "tham-hiem"))}>Chuyến mới</button>
                    </div>
                  </div>
                </div>
              </div>,
              document.body,
            )}
            {/* động tĩnh phía trước: chỉ hiện lựa chọn sau khi đếm ngược (3s) kết thúc */}
            {!ev && !fight && exploring && p.exploreForks?.zone === forkKey(p) && (() => {
              const t = trackHere(p), waiting = atFork(p);
              if (!waiting) {
                const leftSec = Math.max(1, Math.ceil(EXPLORE_INTERVAL - p.exploreTimer));
                const pct = Math.min(100, Math.max(0, (p.exploreTimer / EXPLORE_INTERVAL) * 100));
                return (
                  <div className="xsigns-wait" role="status" aria-live="polite">
                    <span className="xsigns-wait-seal" aria-hidden="true">
                      <i className="xsigns-wait-ring" />
                      <UiIcon name="clock" />
                    </span>
                    <div className="xsigns-wait-body">
                      <div className="xsigns-wait-top">
                        <span>Đang dò xét phía trước</span>
                        <b>{leftSec}s</b>
                      </div>
                      <div className="xsigns-wait-bar" aria-hidden="true">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <div className="xsigns" role="group" aria-label="Động tĩnh phía trước">
                  {p.exploreForks.steps[0].map((id, i) => {
                    const trail = id === TRACK_START || id === TRACK_FOLLOW, seen = trail || sight > 0;
                    const name = id === TRACK_START ? "Dấu chân thú vương" : id === TRACK_FOLLOW ? `Theo dấu · còn ${t?.left ?? 1}` : seen ? EVENT_BY_ID[id]?.name ?? OBSTACLE_BY_ID[id]?.name ?? "?" : "Động tĩnh";
                    const art = trail ? TRAIL_ART : seen ? EVENT_ART[id] ?? OBSTACLE_ART[id] : FOG_SCENE;
                    return (
                      <button key={`${p.totalExplores}-${i}`} type="button" className={`xsign${seen ? " seen" : ""}${trail ? " trail" : ""}${id === "da-thu" && seen ? " beast" : ""}`}
                        style={{ animationDelay: `${i * 90}ms` }} title={`${name} — bấm để đi về phía này`}
                        onClick={() => pickSign(i)}>
                        <i aria-hidden="true">{art ? <img src={art} alt="" draggable={false} /> : trail || id === "da-thu" ? <UiIcon name="fight" /> : "?"}</i>
                        <b>{name}</b>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
            {/* đang tạm nghỉ vì cạn thể lực (chế độ tự đi): hiện thanh hồi phục + nút đi tiếp ngay khi đủ 1 lượt */}
            {!ev && !fight && !outing?.done && p.activity === "nghi" && p.resumeExplore && (() => {
              const regen = staminaRegenOf(p);
              const fullSec = regen > 0 ? Math.ceil(Math.max(0, maxSta - p.stamina) / regen) : 0;
              const oneTurnSec = regen > 0 ? Math.ceil(Math.max(0, zone.stamina - p.stamina) / regen) : 0;
              const canGoNow = p.stamina >= zone.stamina && !p.injured;
              const pct = Math.min(100, Math.max(0, (p.stamina / Math.max(1, maxSta)) * 100));
              return (
                <div className="xsigns-rest" role="status" aria-live="polite">
                  <div className="xsigns-rest-head">
                    <span className="xsigns-rest-seal" aria-hidden="true"><UiIcon name="stamina" /></span>
                    <div className="xsigns-rest-title">
                      <b>Thể lực cạn — đang nghỉ hồi phục</b>
                      <span>
                        {canGoNow
                          ? `Đã đủ 1 lượt · Còn ~${formatDuration(fullSec)} để hồi đầy và tự đi tiếp`
                          : `Cần ~${formatDuration(oneTurnSec)} để đủ 1 lượt · ~${formatDuration(fullSec)} hồi đầy`}
                      </span>
                    </div>
                  </div>
                  <div className="xsigns-rest-meter">
                    <div className="xsigns-wait-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
                    <b>{Math.floor(p.stamina)}/{maxSta}</b>
                  </div>
                  <div className="xsigns-rest-acts">
                    <button type="button" className="btn btn-sm btn-primary" disabled={!canGoNow}
                      title={canGoNow ? "Đi tiếp ngay mà không cần đợi đầy thể lực" : `Cần ít nhất ${zone.stamina} thể lực`}
                      onClick={() => updateProgress((_c, pp) => setActivity(pp, "tham-hiem"))}>
                      Đi tiếp ngay
                    </button>
                    <button type="button" className="btn btn-sm"
                      onClick={() => updateProgress((_c, pp) => ({ ...pp, resumeExplore: false }))}>
                      Dừng hẳn
                    </button>
                  </div>
                </div>
              );
            })()}
            {fight && ev && (fight.choice === "ne-don"
              ? <DodgeBattle c={c} p={p} enemy={fight.enemy} onCancel={() => setFight(null)} onFinish={finishFight} />
              : fight.choice === "ban-co"
              ? <BoardBattle c={c} p={p} enemy={fight.enemy} onCancel={() => setFight(null)} onFinish={finishFight} />
              : <ManualBattle key={fight.choice} c={c} p={p} enemy={fight.enemy} auto={fight.choice !== "danh-tay"} onCancel={() => setFight(null)} onFinish={finishFight} />)}
          </div>
          <div className="xfield-bottom">
            {/* màn rộng: ngã rẽ + kết quả dạt sang phải đường mòn (không ép nhân vật); màn hẹp: nằm trên thanh dưới như cũ */}
            <div className="xside">
            </div>
            <div className="xctl">
              {staBar}
              {autoTog}
              {autoFightTog}
              {sight > 0 && p.autoExplore && (
                <button type="button" className="btn btn-sm xctl-mode" title="Tự đi chọn lối theo chế độ này"
                  onClick={() => updateProgress((_c, pp) => ({ ...pp, exploreMode: pp.exploreMode === "danh" ? "tranh" : "danh" }))}>
                  <UiIcon name={p.exploreMode === "danh" ? "fight" : "shield"} />{p.exploreMode === "danh" ? "Tìm thú" : "Tránh chiến"}
                </button>
              )}
              <button type="button" className={`xctl-tog xctl-bag${bagOpen ? " on" : ""}`} title="Mở túi" aria-label="Mở túi" aria-expanded={bagOpen} onClick={() => { setActiveBadge(null); setBagOpen(true); }}><UiIcon name="bag" /><span>Túi</span></button>
              <button type="button" className="btn btn-sm xctl-retreat" disabled={!!ev || !!fight}
                title="Dừng thám hiểm, trở lại bản đồ"
                onClick={() => updateProgress((_c, pp) => (pp.activity === "tham-hiem" ? setActivity(pp, "nghi") : { ...pp, resumeExplore: false }))}>
                Dừng đi
              </button>
            </div>
            {hint && hint.id !== "scene" && hint.id !== "fork" && <p className="xhint" role="status"><UiIcon name={hint.icon} />{hint.text}</p>}
          </div>
          {badgePanel}
        </div>
      </div>
      {bagDrawer}
    </div>
  );

  // màn "chọn vùng": bản đồ chiếm gần trọn màn; nút điều khiển nằm trong bản đồ (máy tính) hoặc ngay dưới (điện thoại)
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
        const seen = id in p.materials || id in p.home.materials || id in p.items || id in p.home.items;
        const path = LOOT_BY_ID[id] && "path" in LOOT_BY_ID[id] ? (LOOT_BY_ID[id] as { path?: keyof typeof PATHS }).path : undefined;
        const color = seen && path ? PATHS[path].color : "#7a7164";
        return (
          <div key={id} className="rate-row">
            <span style={{ color }}>{seen ? `${lootName(id)}${path && faction?.paths.includes(path) ? " ★" : ""}` : "???"}</span>
            <div className="bar thin"><div className="bar-fill" style={{ width: `${(w / lootTotal) * 100}%`, background: color }} /></div>
            <span className="small">{((w / lootTotal) * 100).toFixed(0)}%</span>
          </div>
        );
      })}
      {forageTotal > 0 && <>
        <h5>Hái lượm</h5>
        <p className="small">{Object.entries(zone.forage).sort((a, b) => b[1] - a[1]).map(([id, w]) => {
          const seen = id in p.items || id in p.home.items;
          return `${seen ? (ITEMS[id]?.name ?? id) : "???"} ${((w / forageTotal) * 100).toFixed(0)}%`;
        }).join(" · ")}</p>
      </>}
      <h5>Dã thú</h5>
      <ul className="beast-list small">
        {Object.entries(zone.beasts).sort((a, b) => b[1] - a[1]).map(([id, w]) => {
          const e = ENEMIES.find((x) => x.id === id);
          if (!e) return null;
          const seen = (p.beastLore?.[id] ?? 0) > 0 || p.pets.some((pt) => pt.enemyId === id);
          if (!seen) {
            return (
              <li key={id} className="muted">
                <b>???</b> · {((w / beastTotal) * 100).toFixed(0)}% · chưa từng chạm trán
              </li>
            );
          }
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
      {zone.wildGu.length > 0 && <p className="small"><b>Cổ hoang:</b> {zone.wildGu.map((g) => (p.gu.some((x) => x.defId === g) ? (GU_GAME[g]?.name ?? g) : "???")).join(", ")}</p>}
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
    <div className={`zov-acts${actsOpen ? "" : " is-collapsed"}`}>
      <button type="button" className="zov-acts-tog" aria-expanded={actsOpen} title={actsOpen ? "Thu gọn huy hiệu" : "Mở huy hiệu"} onClick={toggleActs}>
        {actsOpen ? "‹" : <><span>Huy hiệu</span> ›{anyBadgeAlert && <i className="zov-tog-dot" aria-hidden="true" />}</>}
      </button>
      {actsOpen && <>
        <ExploreActs c={c} p={p} open={activeBadge === "acts"} onToggle={() => toggleBadge("acts")} />
        <button type="button" className={`xact xact-inherit${inheritOpen ? " on" : ""}`} aria-label={inheritAlert ? "Truyền thừa — đang mở" : "Truyền thừa"} aria-expanded={inheritOpen} onClick={() => toggleBadge("inherit")}>
          <span className="xact-seal has-art">
            <img src={PLACE_ART["act-inherit"]} alt="" draggable={false} />
            {inheritAlert && !inheritOpen && <i className="xact-dot" />}
          </span>
          <small aria-hidden="true">Truyền thừa</small>
        </button>
        {questAndLogBadges}
      </>}
    </div>
    <div className="zov-bar">
      {goalCard}
      <div className="xctl">
        <span className="zov-here">
          <b>{placeName(c, zone.id)}</b>
          {!SOLO_MAP[c.regionId] && <span className="zov-here-meta">
            <small className={`zone-danger d${zone.danger}`}>{Array.from({ length: zone.danger }, (_, k) => <UiIcon key={k} name="shield" />)}</small>
            <small><UiIcon name="stamina" />−{zone.stamina}</small>
            {crossLeft(p) > 0 && <small className="zone-turns-left" title={`Phải đi đủ ${zone.cross} lượt ở đây mới đi tiếp sang đầu bên kia`}>còn {crossLeft(p)} lượt</small>}
          </span>}
        </span>
        <span className="zov-sep" aria-hidden="true" />
        {/* đang bế quan / luyện hóa / suy diễn: dừng được ngay ở đây, khỏi phải về trại mới dừng được */}
        {STOP_WORK[p.activity] && <button type="button" className="btn btn-primary xctl-go" onClick={() => updateProgress((_c, pp) => setActivity(pp, "nghi"))}>{STOP_WORK[p.activity]}</button>}
        {/* bản đồ riêng: không còn thám hiểm theo lượt, tự đi tới thú / Cổ trên bản đồ */}
        {tripStop || (!SOLO_MAP[c.regionId] && !STOP_WORK[p.activity] && <button type="button" className="btn btn-primary xctl-go" disabled={p.injured || p.stamina < zone.stamina}
          onClick={() => (outing && !outing.done ? updateProgress((_c, pp) => setActivity(pp, "tham-hiem")) : setGoalOpen(!goalOpen))}>
          {outing && !outing.done && startLabel === "Lên đường" ? `Đi tiếp · chặng ${outing.step}/${OUTING_STEPS + outing.extra}` : startLabel}
        </button>)}
        {tripBar || staBar}
        <span className="zov-sep" aria-hidden="true" />
        <div className="zov-utils">
          <button type="button" className={`xctl-tog xctl-cult${p.activity === "tu-luyen" ? " on" : ""}`} title="Tu luyện ngay tại đây" aria-haspopup="dialog" onClick={() => { setActiveBadge(null); onCultivate(); }}><UiIcon name="essence" /><span>Tu luyện</span></button>
          <button type="button" className={`xctl-tog xctl-bag${bagOpen ? " on" : ""}`} title="Mở túi" aria-label="Mở túi" aria-expanded={bagOpen} onClick={() => { setActiveBadge(null); setBagOpen(true); }}><UiIcon name="bag" /><span>Túi</span></button>
          {/* "Thêm" chỉ còn bảng tỉ lệ rơi theo lượt thám hiểm — bản đồ riêng (thú, Cổ nằm sẵn trên bản đồ) không dùng tới thì ẩn */}
          {!SOLO_MAP[c.regionId] && <button type="button" className={`btn btn-sm zov-nav-btn zov-more-btn${more ? " on" : ""}`} aria-expanded={more} onClick={() => setMore(!more)}><span>Thêm</span> ▴</button>}
        </div>
      </div>
      {more && !SOLO_MAP[c.regionId] && <div className="travel-bar zov-more">
        {/* bỏ đi theo thương đội (đi thẳng một mạch): tới khu khác bằng đường mòn trên bản đồ lớn (người chơi chốt 2026-12-16) */}
      {rates}
      </div>}
    </div>
  </>;
  return (
    <div className="tab-content">
      {/* bản đồ lớn phủ kín khung (kéo, phóng được), mọi thứ khác nằm đè trong khung */}
      <div className="xmapscreen xworld">
        {/* cùng chỗ với .xfield-map-lock ở trên: gặp chuyện / xong chuyện thì bản đồ được giữ nguyên, không dựng lại từ đầu */}
        <div>{map}</div>
        <div className="zov">
          {controls}
          {badgePanel}
        </div>
      </div>
      {bagDrawer}
    </div>
  );
}
