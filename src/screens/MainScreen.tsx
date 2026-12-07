import { maxTamLuc } from "../game/noDao";
import { useEffect, useState } from "react";
import { stepReady } from "../game/mainQuest";
import { combatAnimating, dismissOffline, game, nav, persist, updateProgress } from "../game/gameStore";
import { useStore } from "../game/store";
import { ACTIVITY_LABEL, capacityOf, formatDuration, tick } from "../game/progression";
import { DEBUG_ENABLED, debugSpeed } from "../debug/debugState";
import DebugPanel from "../debug/DebugPanel";
import { lootName } from "../data/exploreLoot";
import { EVENT_BY_ID } from "../data/exploreEvents";
import { questReady } from "../game/questBoard";
import { essenceInk, rankLabel } from "../data/realms";
import { factionById } from "../data/factions";
import CultivationTab from "./main/CultivationTab";
import ExploreTab from "./main/ExploreTab";
import CharacterTab from "./main/CharacterTab";
import QuestTab from "./main/QuestTab";
import CodexTab from "./main/CodexTab";
import GuTab from "./main/GuTab";
import TradeTab from "./main/TradeTab";
import ItemHelpModal from "./main/ItemHelpModal";
import PartyRoomDock from "./main/PartyRoomDock";
import { caravanState } from "../game/trade";
import { ITEMS } from "../data/guGame";
import { hasVital } from "../game/guSystem";
import { DEATH_GU_LOSS, DEATH_STONE_LOSS, markDeathSeen, maxHpOf, maxStaminaOf } from "../game/vitality";

// Chiến đấu tạm ẩn (CombatTab.tsx vẫn giữ); dã thú gặp khi thám hiểm được đánh tự động
type Tab = "tu-luyen" | "tham-hiem" | "nhiem-vu" | "co-trung" | "giao-dich" | "co-pho" | "nhan-vat";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "tu-luyen", label: "Tu luyện", icon: "☯" },
  { id: "tham-hiem", label: "Thám hiểm", icon: "⛰" },
  { id: "nhiem-vu", label: "Nhiệm vụ", icon: "✎" },
  { id: "co-trung", label: "Cổ trùng", icon: "◉" },
  { id: "giao-dich", label: "Giao dịch", icon: "⚖" },
  { id: "co-pho", label: "Cẩm nang", icon: "❀" },
  { id: "nhan-vat", label: "Nhân vật", icon: "☰" },
];

/** Vòng lặp game: tick mỗi giây theo thời gian thực, lưu mỗi 10 giây */
function useGameLoop() {
  useEffect(() => {
    let last = Date.now();
    const loop = setInterval(() => {
      const now = Date.now();
      const dt = Math.min((now - last) / 1000, 5); // tab ngủ lâu sẽ tính bằng offline khi load lại
      last = now;
      // tua nhanh (công cụ test): chia thành các bước 1 giây để mô phỏng chính xác
      const total = dt * debugSpeed.get();
      const steps = Math.max(1, Math.ceil(total));
      updateProgress((c, p) => {
        let next = p;
        for (let i = 0; i < steps; i++) next = tick(c, next, total / steps);
        return next;
      });
    }, 1000);
    const saver = setInterval(persist, 10_000);
    const onHide = () => document.visibilityState === "hidden" && persist();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", persist);
    return () => {
      clearInterval(loop);
      clearInterval(saver);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", persist);
      persist();
    };
  }, []);
}

export default function MainScreen() {
  useGameLoop();
  const { character: c, progress: p, offline } = useStore(game);
  const animating = useStore(combatAnimating);
  const [tab, setTab] = useState<Tab>("tu-luyen");
  const go = useStore(nav);
  useEffect(() => { if (go) { setTab(go.tab as Tab); window.scrollTo({ top: 0 }); } }, [go]);
  if (!c || !p) return null;
  const faction = factionById(c.factionId);

  return (
    <div className="main-layout">
      <header className="top-bar">
        <div>
          <div className="char-name">{c.name}</div>
          <div className="char-sub">
            <span style={{ color: essenceInk(p.rank) }}>{rankLabel(p.rank, p.stage)}</span>
            {" · "}{faction?.name}
          </div>
        </div>
        <div className="stone-count" title="Nguyên thạch">◆ {Math.floor(p.nguyenThach).toLocaleString("vi-VN")}</div>
      </header>

      <div className="activity-bar" aria-live="polite">
        <span className={`activity-now act-${p.activity}`}>{ACTIVITY_LABEL[p.activity]}</span>
        <span className="small muted">
          {p.injured && <span className="badge-injured">Trọng thương</span>}
          {" "}Khí huyết {Math.floor(Math.min(p.hp, maxHpOf(p)))}/{maxHpOf(p)}
          {" · "}Thể lực {Math.floor(p.stamina)}/{maxStaminaOf(p)}
          {" · "}Chân nguyên {Math.floor(p.chanNguyen)}/{Math.floor(capacityOf(c, p))}
          {" · "}Tâm lực {Math.floor(p.tamLuc)}/{maxTamLuc(p)}
        </span>
      </div>

      <main className="tab-body">
        {tab === "tu-luyen" && <CultivationTab c={c} p={p} />}
        {tab === "tham-hiem" && <ExploreTab c={c} p={p} />}
        {tab === "nhiem-vu" && <QuestTab c={c} p={p} />}
        {tab === "co-trung" && <GuTab c={c} p={p} />}
        {tab === "giao-dich" && <TradeTab c={c} p={p} />}
        {tab === "co-pho" && <CodexTab />}
        {tab === "nhan-vat" && <CharacterTab c={c} p={p} />}
      </main>

      <nav className="tab-bar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
            {t.id === "tham-hiem" && p.pendingEvent && <span className="tab-dot" />}
            {t.id === "giao-dich" && (caravanState().here || Object.keys(p.trade.bids).length > 0) && <span className="tab-dot" />}
            {t.id === "nhiem-vu" && (stepReady(p) || p.quests.board.some((q) => questReady(p, q))) && <span className="tab-dot" />}
            {t.id === "co-trung" && (!hasVital(p) || (p.gu ?? []).some((g) => g.refined && g.satiety < 25)) && <span className="tab-dot" />}
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <PartyRoomDock c={c} p={p} />

      {DEBUG_ENABLED && <DebugPanel />}

      <ItemHelpModal />

      {p.lastDeath && !p.lastDeath.seen && !animating && (
        <div className="modal-backdrop">
          <div className="modal death-modal" role="alertdialog" aria-label="Tử vong">
            <h3>Tử vong</h3>
            <p>{c.name} {p.lastDeath.cause}. Hồn phách được kéo về, nhưng cái giá phải trả:</p>
            <ul className="reward-list">
              <li>{p.lastDeath.stageLost ? <>Rơi khỏi <b>{p.lastDeath.stageLost}</b>, tu vi tiểu cảnh giới tiêu tán</> : <>Tu vi tiểu cảnh giới tiêu tán</>}</li>
              {p.lastDeath.carriedLost != null
                ? <li>Chết khi thám hiểm: mất sạch đồ mang theo — <b>{p.lastDeath.stonesLost.toLocaleString("vi-VN")}</b> nguyên thạch và <b>{p.lastDeath.carriedLost}</b> món vật phẩm, vật liệu (đồ cất ở nhà vẫn còn)</li>
                : <li>Mất <b>{p.lastDeath.stonesLost.toLocaleString("vi-VN")}</b> nguyên thạch ({Math.round(DEATH_STONE_LOSS * 100)}%)</li>}
              <li>{p.lastDeath.guLost.length ? <>Thất lạc Cổ: <b>{p.lastDeath.guLost.join(", ")}</b></> : <>Không mất Cổ nào (bản mệnh Cổ luôn đi theo; Cổ khác mất ~{Math.round(DEATH_GU_LOSS * 100)}%)</>}</li>
              <li>Hồi sinh trong trạng thái <b>trọng thương</b>, chân nguyên cạn kiệt</li>
            </ul>
            <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => markDeathSeen(pp))}>Hồi sinh</button>
          </div>
        </div>
      )}

      {offline && offline.seconds > 0 && (
        <div className="modal-backdrop" onClick={dismissOffline}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{p.activity === "tu-luyen" ? "Xuất quan" : "Trở về"}</h3>
            <p>Ngươi đã {ACTIVITY_LABEL[p.activity].toLowerCase()} <b>{formatDuration(offline.seconds)}</b>.</p>
            <ul className="reward-list">
              {offline.summary.nurtured > 0 && <li>Chân nguyên ôn dưỡng khiếu bích <b>{Math.floor(offline.summary.nurtured).toLocaleString("vi-VN")}</b></li>}
              {offline.summary.ranksGained > 0 && <li>Đột phá <b>{offline.summary.ranksGained}</b> đại cảnh giới</li>}
              {offline.summary.stagesGained > 0 && <li>Tăng <b>{offline.summary.stagesGained}</b> tiểu cảnh giới</li>}
              {offline.summary.stonesUsed > 0 && <li>Hấp thu <b>{offline.summary.stonesUsed}</b> nguyên thạch</li>}
              {offline.summary.nguyenThach > 0 && <li>Nhận <b>+{offline.summary.nguyenThach.toLocaleString("vi-VN")}</b> nguyên thạch</li>}
              {offline.summary.explores > 0 && <li>Thám hiểm <b>{offline.summary.explores}</b> lượt</li>}
              {offline.summary.wildGu > 0 && <li>Bắt được <b>{offline.summary.wildGu}</b> Cổ hoang</li>}
              {(offline.summary.clues ?? 0) > 0 && <li>Gặp <b>{offline.summary.clues}</b> manh mối truyền thừa</li>}
              {Object.keys(offline.summary.items).length > 0 && (
                <li>Thu được {Object.entries(offline.summary.items).map(([id, n]) => `${ITEMS[id]?.name ?? id} ×${n}`).join(", ")}</li>
              )}
            </ul>
            {Object.keys(offline.summary.materials).length > 0 && (
              <div className="chips reward-chips">
                {Object.entries(offline.summary.materials)
                  .sort((a, b) => b[1] - a[1])
                  .map(([id, n]) => <span key={id} className="chip">{lootName(id)} ×{n}</span>)}
              </div>
            )}
            {offline.summary.pendingEvent && (
              <p className="small error">Gặp sự kiện "{EVENT_BY_ID[offline.summary.pendingEvent]?.name}" — thám hiểm đang dừng chờ ngươi quyết định.</p>
            )}
            <button className="btn btn-primary btn-block" onClick={dismissOffline}>Nhận</button>
          </div>
        </div>
      )}
    </div>
  );
}
