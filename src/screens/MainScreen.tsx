import { maxTamLuc } from "../game/noDao";
import { useEffect, useState, useRef } from "react";
import { stepReady } from "../game/mainQuest";
import { dismissOffline, dismissToast, game, nav, persist, pushToast, spendAsk, toasts, updateProgress } from "../game/gameStore";
import { useStore } from "../game/store";
import { ACTIVITY_LABEL, OFFLINE_CAP, OFFLINE_CULTIVATE_MULT, capacityOf, formatDuration, isMaxed, tick } from "../game/progression";
import { DEBUG_ENABLED, debugSkipAwaken, debugSpeed } from "../debug/debugState";
import DebugPanel from "../debug/DebugPanel";
import { lootName } from "../data/exploreLoot";
import { EVENT_BY_ID } from "../data/exploreEvents";
import { questReady } from "../game/questBoard";
import { STAGES, WALLS, essenceInk, rankLabel } from "../data/realms";
import { factionById } from "../data/factions";
import CultivationTab from "./main/CultivationTab";
import ExploreTab from "./main/ExploreTab";
import LootPicker from "./main/LootPicker";
import PetDock from "./main/PetDock";
import { dismissDeduce } from "../game/killerMoves";
import CharacterTab from "./main/CharacterTab";
import InnCard from "./main/InnCard";
import QuestTab from "./main/QuestTab";
import CodexTab from "./main/CodexTab";
import ClanVault from "./main/ClanVault";
import MedicineHall from "./main/MedicineHall";
import SecretGround from "./main/SecretGround";
import LectureHall from "./main/LectureHall";
import ArenaHall from "./main/ArenaHall";
import GreatHall from "./main/GreatHall";
import { canBecomeElder, incensedToday, salaryReady } from "../game/greatHall";
import { lectureToday } from "../game/academyLecture";
import { examOf, examOpen, examPrize, sparLeft, sparOpen } from "../game/arena";
import { QUIZ_N } from "../data/academyLecture";
import GuTab from "./main/GuTab";
import TradeTab from "./main/TradeTab";
import ItemHelpModal from "./main/ItemHelpModal";
import PartyRoomDock from "./main/PartyRoomDock";
import { caravanState } from "../game/trade";
import { ITEMS, type GuGameDef } from "../data/guGame";
import { defOf, hasVital } from "../game/guSystem";
import { areaKeyOf, defaultZoneId } from "../data/exploreZones";
import GuRefinedModal from "./main/GuRefinedModal";
import { DEATH_GU_LOSS, DEATH_STONE_LOSS, markDeathSeen, maxHpOf, maxStaminaOf, staminaRegenOf } from "../game/vitality";
import { atVillage } from "../game/home";
import { zoneStamina } from "../game/explore";
import { findItemNameSpan } from "../data/itemRarity";
import { playAncientSfx } from "../game/ancientSfx";
import { UiIcon } from "../art/uiIcons";
import { NAV_PLACES, spotOf, subSpotOf, type NavPlace, type NavTab, type SubSpot } from "../data/navMap";
import NavMap from "./main/NavMap";
import PlaceMap from "./main/PlaceMap";
import HomeCard, { HomePart } from "./main/HomeCard";
import BagDrawer from "./main/BagDrawer";
import CharacterDrawer from "./main/CharacterDrawer";
import PixelFxCanvas from "./PixelFxCanvas";
import { useVeil } from "./Veil";
import { CHAR_ART } from "../data/charArt";
import { wearFight } from "../data/fightArt";

// Chiến đấu tạm ẩn (CombatTab.tsx vẫn giữ); dã thú gặp khi thám hiểm được đánh tự động
type Tab = NavTab;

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
  if (c) wearFight(c); // dáng trong sân đấu theo vực và giới tính
  const toastList = useStore(toasts);
  const ask = useStore(spendAsk);
  // vào sơn trại phải đứng ở Cổng sơn trại: F5 ở nơi khác thì mở bản đồ lớn, không tự đưa vào trại / nhà
  const atHomeGate = !!p && !!c && p.areaKey === areaKeyOf(c) && p.exploreZone === defaultZoneId(areaKeyOf(c));
  const [tab, setTab] = useState<Tab>(() => (atHomeGate ? "tu-luyen" : "tham-hiem"));
  const go = useStore(nav);
  // bản đồ sơn trại là màn chính; chọn một nơi thì chuyển cảnh vào nơi đó
  // bản đồ lớn (Thám hiểm) là màn chính; chưa có bản mệnh Cổ thì mở thẳng bản đồ sơn trại để tới Kho gia tộc
  const [onMap, setOnMap] = useState(() => !!p && !hasVital(p) && atHomeGate);
  // nơi có bản đồ con (Gia tộc, Nhà) đang mở bản đồ con
  const [sub, setSub] = useState<"gia-toc" | "nha" | null>(null);
  // trang con mở gần nhất của mỗi nơi (Nhà, Gia tộc), để quay lại đúng chỗ
  const [lastTab, setLastTab] = useState<Partial<Record<NavPlace, Tab>>>({});
  const [bagOpen, setBagOpen] = useState(false);
  const [charOpen, setCharOpen] = useState(false);
  const [awakened, setAwakened] = useState<GuGameDef[]>([]);
  const { veiled, node: veil } = useVeil();
  const prevRefined = useRef<Set<string> | null>(null);
  const prevToastId = useRef<number>(0);
  useEffect(() => {
    const last = toastList[toastList.length - 1];
    if (!last || last.id <= prevToastId.current) return;
    prevToastId.current = last.id;
    if (last.tone === "buy") playAncientSfx("loot");
  }, [toastList]);
  const prevCult = useRef<{ activity: string; rank: number; stage: number; resumeExplore: boolean } | null>(null);
  useEffect(() => {
    if (!p) { prevRefined.current = null; prevCult.current = null; return; }
    const prevC = prevCult.current;
    prevCult.current = { activity: p.activity, rank: p.rank, stage: p.stage, resumeExplore: p.resumeExplore };
    if (prevC) {
      if (p.rank > prevC.rank) {
        playAncientSfx("breakthrough");
        pushToast(`Tu luyện đột phá! Đạt Cổ Sư chuyển ${p.rank} · ${STAGES[p.stage]}!`, "buy");
      } else if (p.stage > prevC.stage) {
        playAncientSfx("breakthrough");
        pushToast(`Tu luyện đột phá! Đạt chuyển ${p.rank} ${STAGES[p.stage]} (${WALLS[p.stage]}).`, "buy");
      }
      if (prevC.activity === "tu-luyen" && p.activity !== "tu-luyen") {
        if (isMaxed(p)) pushToast("Tu luyện viên mãn — đã đạt cực hạn Cổ Sư phàm nhân!", "buy");
        else pushToast("Tu luyện kết thúc — đã xuất quan.", "info");
      }
      if (prevC.activity === "tham-hiem" && p.activity === "nghi" && p.stamina < zoneStamina(p)) {
        const regen = staminaRegenOf(p);
        if (p.autoExplore && p.resumeExplore) {
          const fullSec = regen > 0 ? Math.ceil(Math.max(0, maxStaminaOf(p) - p.stamina) / regen) : 0;
          pushToast(`Thể lực cạn — tạm nghỉ hồi phục\nHồi đầy sẽ tự động thám hiểm tiếp${fullSec > 0 ? `\nƯớc tính hồi đầy: ~${formatDuration(fullSec)}` : ""}`, "info");
        } else {
          const turnSec = regen > 0 ? Math.ceil(Math.max(0, zoneStamina(p) - p.stamina) / regen) : 0;
          pushToast(`Thể lực cạn — đã dừng thám hiểm\nTự chuyển sang nghỉ ngơi hồi thể lực${turnSec > 0 ? `\nĐủ 1 lượt sau: ~${formatDuration(turnSec)}` : ""}`, "info");
        }
      } else if (prevC.activity === "nghi" && prevC.resumeExplore && p.activity === "tham-hiem") {
        pushToast("Thể lực đã hồi đầy — tự động thám hiểm tiếp!", "buy");
      }
    }
    const nowRefined = p.gu.filter((g) => g.refined);
    if (prevRefined.current === null) {
      prevRefined.current = new Set(nowRefined.map((g) => g.uid));
      return;
    }
    const newly = nowRefined.filter((g) => !prevRefined.current!.has(g.uid));
    prevRefined.current = new Set(nowRefined.map((g) => g.uid));
    if (debugSkipAwaken.once) { debugSkipAwaken.once = false; return; }
    if (newly.length > 0) {
      const defs = newly.map((g) => defOf(g));
      playAncientSfx("awaken");
      defs.forEach((d) => pushToast(`Luyện hóa thành công ${d.name}!`, "buy"));
      setAwakened((q) => [...q, ...defs]);
    }
  }, [p]);
  useEffect(() => { setLastTab((m) => ({ ...m, [spotOf(tab).id]: tab })); }, [tab]);
  useEffect(() => {
    if (!go) return;
    if (go.tab !== "tham-hiem" && c && p && !atVillage(c, p)) {
      pushToast("Cần về sơn trại gia tộc mới mở được mục này.", "warn");
      return;
    }
    setTab(go.tab as Tab); setOnMap(false); setSub(null); window.scrollTo({ top: 0 });
  }, [go]);
  // đi bộ tới sơn trại (kể cả lúc đang mở màn khác hoặc tắt máy): mở màn trại qua hiệu ứng mây phủ
  useEffect(() => {
    if (!p?.villageArrived) return;
    updateProgress((_, pp) => ({ ...pp, villageArrived: false }));
    veiled(() => { setSub(null); setOnMap(true); });
  }, [p?.villageArrived]); // eslint-disable-line react-hooks/exhaustive-deps
  // Thám hiểm: bản đồ / cảnh phủ cả màn, thanh trên nằm đè; đo chiều cao thanh để nút trong bản đồ lùi xuống
  const immersive = !onMap && !sub && tab === "tham-hiem";
  // màn gốc là bản đồ lớn: không cần đường dẫn
  const atWorld = immersive;
  const layout = useRef<HTMLDivElement>(null), chrome = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = chrome.current, box = layout.current;
    if (!el || !box || !immersive) return;
    const ro = new ResizeObserver(() => box.style.setProperty("--chrome-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [immersive]);
  if (!c || !p) return null;
  const faction = factionById(c.factionId);
  // chấm báo trên từng điểm bản đồ
  const alerts: Partial<Record<Tab, boolean>> = {
    "tham-hiem": !!p.pendingEvent,
    "thuong-doan": caravanState().here,
    "dau-gia": Object.keys(p.trade.bids).length > 0,
    "nhiem-vu": stepReady(p) || p.quests.board.some((q) => questReady(p, q)),
    "co-trung": (p.gu ?? []).some((g) => g.refined && g.satiety < 25),
    "kho-gia-toc": !hasVital(p),
    "duoc-duong": p.injured,
    "bi-dia": p.clan.tokens > 0,
    "dai-dien": !incensedToday(p) || canBecomeElder(p) || salaryReady(p),
    "san-dau": (sparOpen(p) && sparLeft(p) > 0) || (examOpen(p) && (!examOf(p) || (examPrize(examOf(p)!.place) != null && !examOf(p)!.claimed))),
    "giang-duong": !lectureToday(p).heard || lectureToday(p).answers.length < QUIZ_N,
  };
  const here = sub ? NAV_PLACES.find((s) => s.id === sub)! : spotOf(tab);
  // trang cùng công trình (bản đồ con) hoặc cùng nơi
  const siblings = subSpotOf(tab)?.tabs ?? here.tabs;
  const hasSub = (id: NavPlace): id is "gia-toc" | "nha" => id === "gia-toc" || id === "nha";
  // chặng cuối của đường dẫn: công trình đang mở trong Gia tộc / Nhà (bỏ khi trùng tên nơi, như Nhà › Nhà)
  const subSpot = !sub && hasSub(here.id) ? subSpotOf(tab) : undefined;
  const building = subSpot && subSpot.label !== here.label ? subSpot.label : null;
  const mapTitle = faction?.name ?? "";
  // chỉ đường cho người mới: chưa có bản mệnh Cổ thì nhắc tới Gia tộc → Kho gia tộc
  const noVital = !hasVital(p);
  /** chọn nơi trên bản đồ: rời bản đồ, mở trang con gần nhất của nơi đó qua mây phủ */
  const pick = (place: NavPlace) => {
    veiled(() => {
      setOnMap(false); window.scrollTo({ top: 0 });
      if (hasSub(place)) { setSub(place); return; }
      setSub(null);
      const spot = NAV_PLACES.find((s) => s.id === place)!;
      setTab(lastTab[place] ?? spot.tabs[0].tab);
    });
  };
  /** bấm công trình trên bản đồ con: mở trang gần nhất của công trình đó qua mây phủ */
  const pickSub = (spot: SubSpot) => {
    veiled(() => {
      const last = sub && lastTab[sub];
      setTab(spot.tabs.some((x) => x.tab === last) ? last! : spot.tabs[0].tab); setSub(null); window.scrollTo({ top: 0 });
    });
  };


  return (
    <div ref={layout} className={`main-layout${immersive ? " is-immersive" : ""}${atWorld ? "" : " has-crumbs"}${!onMap && !sub && !immersive ? " crumbs-pad" : ""}`}>
      {/* thanh trên: bình thường xếp như cũ (display: contents); ở Thám hiểm thì nằm đè trong suốt lên bản đồ */}
      <div ref={chrome} className="chrome">
      <header className="top-bar">
        <div className="top-bar-left">
          <button type="button" className={`top-char-btn${charOpen ? " on" : ""}`} aria-label="Thông tin nhân vật" aria-expanded={charOpen} onClick={() => setCharOpen((o) => !o)}>
            <span className="top-char-seal">
              <span className="xact-char-crop">
                {CHAR_ART[c.gender]?.stand.src ? <img src={CHAR_ART[c.gender]!.stand.src} alt="" draggable={false} /> : <UiIcon name="clan" />}
              </span>
              {p.injured && <i className="xact-dot" />}
            </span>
            <span className="top-char-info">
              <span className="char-line">
                <span className="char-name">{c.name}</span>
                {/* màn chưa đủ rộng cho một hàng: việc đang làm và trọng thương nằm cạnh tên (CSS ẩn bản bên phải) */}
                <span className={`activity-now char-state act-${p.activity}`}><span>{ACTIVITY_LABEL[p.activity]}</span></span>
              </span>
              <span className="char-sub">
                {p.injured && <b className="char-hurt">Trọng thương · </b>}
                <span style={{ color: essenceInk(p.rank) }}>{rankLabel(p.rank, p.stage)}</span>
                {" · "}{faction?.name}
              </span>
            </span>
          </button>
          <span className="stat-row small" aria-live="polite">
            {p.injured && <span className="badge-injured">Trọng thương</span>}
            {([
              ["hp", "Khí huyết", Math.min(p.hp, maxHpOf(p)), maxHpOf(p)],
              ["stamina", "Thể lực", p.stamina, maxStaminaOf(p)],
              ["essence", "Chân nguyên", p.chanNguyen, capacityOf(c, p)],
              ["mind", "Tâm lực", p.tamLuc, maxTamLuc(p)],
            ] as const).map(([icon, name, v, max]) => {
              const pct = Math.min(100, (v / Math.max(max, 1)) * 100);
              return (
                <span key={icon} className={`stat s-${icon}${pct <= 20 ? " is-low" : ""}${max >= 1000 ? " is-big" : ""}`} title={`${name} ${Math.floor(v)}/${Math.floor(max)}`}>
                  <span className="stat-ico" aria-hidden="true"><UiIcon name={icon} /></span>
                  <span className="stat-body">
                    <span className="stat-val">
                      <span className="sr-only">{name} </span>
                      <b>{Math.floor(v)}</b>
                      <small>/{Math.floor(max)}</small>
                    </span>
                    <i className="stat-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></i>
                  </span>
                </span>
              );
            })}
          </span>
        </div>
        <div className="top-bar-right">
          {!immersive && <span className={`activity-now act-${p.activity}`}>{ACTIVITY_LABEL[p.activity]}</span>}
          {!immersive && (
            <button type="button" className={`top-bag-btn${bagOpen ? " on" : ""}`} aria-label="Mở túi đồ" aria-expanded={bagOpen} onClick={() => setBagOpen(true)}>
              <UiIcon name="bag" />
              <span>Túi</span>
            </button>
          )}
          <div className="stone-count" title="Nguyên thạch">◆ {Math.floor(p.nguyenThach).toLocaleString("vi-VN")}</div>
        </div>
      </header>

      </div>

      {onMap ? (
        <main className="nav-map-view">
          <NavMap alerts={alerts} title={mapTitle} onPick={pick} guide={noVital ? { id: "gia-toc", text: "Nhận bản mệnh Cổ" } : null} />
        </main>
      ) : sub ? (
        <main className="nav-map-view scene-in" key={sub}>
          <PlaceMap place={sub} p={p} alerts={alerts} onPick={pickSub} guide={noVital && sub === "gia-toc" ? { id: "kho", text: "Chọn bản mệnh Cổ" } : null} />
        </main>
      ) : sub ? (
        <main className="nav-map-view scene-in" key={sub}>
          <PlaceMap place={sub} p={p} alerts={alerts} onPick={pickSub} />
        </main>
      ) : (
        <>
          {/* key theo nơi: mỗi lần vào nơi mới thì chạy lại hoạt ảnh vào cảnh; đổi trang con thì không */}
          <main className="tab-body scene-in" key={here.id}>
            {siblings.length > 1 && (
              <div className="place-tabs segmented" role="group" aria-label={here.label}>
                {siblings.map((x) => (
                  <button key={x.tab} className={tab === x.tab ? "on" : ""} aria-pressed={tab === x.tab} onClick={() => setTab(x.tab)}>
                    {x.label}{alerts[x.tab] && <><i className="seg-dot" /><span className="sr-only"> — đang có việc</span></>}
                  </button>
                ))}
              </div>
            )}
            {tab === "tu-luyen" && <CultivationTab c={c} p={p} />}
            {tab === "tham-hiem" && <ExploreTab c={c} p={p} />}
            {tab === "nhiem-vu" && <QuestTab c={c} p={p} />}
            {tab === "co-trung" && <GuTab c={c} p={p} />}
            {tab === "giao-dich" && <TradeTab sub="cho" c={c} p={p} />}
            {tab === "thuong-doan" && <TradeTab sub="thuong-doan" c={c} p={p} />}
            {tab === "dau-gia" && <TradeTab sub="dau-gia" c={c} p={p} />}
            {tab === "co-pho" && <CodexTab />}
            {tab === "kho-gia-toc" && <ClanVault c={c} p={p} />}
            {tab === "duoc-duong" && <MedicineHall c={c} p={p} />}
            {tab === "bi-dia" && <SecretGround c={c} p={p} />}
            {tab === "giang-duong" && <LectureHall c={c} p={p} />}
            {tab === "san-dau" && <ArenaHall c={c} p={p} />}
            {tab === "dai-dien" && <GreatHall c={c} p={p} />}
            {tab === "nhan-vat" && <CharacterTab c={c} p={p} />}
            {tab === "nha-o" && <div className="tab-content"><HomeCard c={c} p={p} /></div>}
            {tab === "khach-diem" && <InnCard c={c} p={p} />}
            {tab === "nha-nom" && <HomePart c={c} p={p} part="nom" />}
            {tab === "nha-vuon" && <HomePart c={c} p={p} part="vuon" />}
            {tab === "nha-rao" && <HomePart c={c} p={p} part="rao" />}
          </main>
        </>
      )}

      {bagOpen && <BagDrawer p={p} onClose={() => setBagOpen(false)} />}
      {charOpen && <CharacterDrawer c={c} p={p} onClose={() => setCharOpen(false)} />}

      {/* đường dẫn ở đáy màn: từ Sơn trại trở lên (Sơn trại › nơi › công trình); bấm một chặng để lùi về chặng đó */}
      {!atWorld && (
        <nav className="crumbs" aria-label="Đang ở">
          <ol>
            <li>
              {onMap
                ? <span className="crumb" aria-current="page"><UiIcon name="clan" />Sơn trại</span>
                : <button type="button" className="crumb" onClick={() => veiled(() => { setSub(null); setOnMap(true); })}>
                    <UiIcon name="clan" />Sơn trại
                    {Object.entries(alerts).some(([k, v]) => v && k !== "tham-hiem") && <><i className="nmap-dot" /><span className="sr-only"> — có nơi đang có việc</span></>}
                  </button>}
            </li>
            {!onMap && here.id !== "tham-hiem" && <li>
              {!sub && hasSub(here.id)
                ? <button type="button" className="crumb" onClick={() => veiled(() => { const id = here.id; if (hasSub(id)) setSub(id); })}><UiIcon name={here.icon} />{here.label}</button>
                : <span className="crumb" aria-current="page"><UiIcon name={here.icon} />{here.label}</span>}
            </li>}
            {!onMap && building && <li><span className="crumb" aria-current="page">{building}</span></li>}
          </ol>
        </nav>
      )}

      <PartyRoomDock c={c} p={p} />

      {DEBUG_ENABLED && <DebugPanel />}

      <ItemHelpModal />

      {awakened.length > 0 && (
        <GuRefinedModal
          def={awakened[0]}
          left={awakened.length - 1}
          onClose={() => setAwakened((q) => q.slice(1))}
        />
      )}

      {toastList.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toastList.map((t) => {
            const tone = t.tone ?? "info";
            const glyph = tone === "buy" ? "✦" : tone === "sell" ? "◆" : tone === "warn" ? "!" : "☾";
            // Tự tách thông báo dạng "Tiêu đề. Thu: a, b, c." hoặc có " — " / "\n" thành tiêu đề + danh sách liệt kê dọc
            let title = t.text;
            let lines = t.items ?? [];
            if (!lines.length) {
              const thuMatch = t.text.match(/^(.+?)\.\s*Thu:\s*(.+?)\.?$/);
              if (thuMatch) {
                title = thuMatch[1];
                lines = thuMatch[2].split(/,\s*/).map((s) => s.trim()).filter(Boolean);
              } else if (t.text.includes("\n")) {
                const parts = t.text.split("\n").map((s) => s.trim()).filter(Boolean);
                title = parts[0] ?? t.text;
                lines = parts.slice(1);
              } else if (t.text.includes(" — ")) {
                const [head, ...rest] = t.text.split(" — ");
                title = head.trim();
                lines = rest.join(" — ").split(/,\s*/).map((s) => s.trim().replace(/\.$/, "")).filter(Boolean);
              }
            }
            return (
              <button key={t.id} type="button" className={`toast-item t-${tone}`} onClick={() => dismissToast(t.id)} title="Bấm để đóng thông báo">
                <span className="toast-seal" aria-hidden="true">
                  {glyph}
                  {tone === "buy" && <PixelFxCanvas fx="collect-burst" playKey={t.id} className="pfx-toast-burst" fps={24} lightK={0.85} />}
                </span>
                <div className="toast-content">
                  <div className="toast-text">{title}</div>
                  {lines.length > 0 && (
                    <ul className="toast-list">
                      {lines.map((line, idx) => {
                        const hit = findItemNameSpan(line);
                        if (!hit) return <li key={idx}>{line}</li>;
                        const cls = hit.meta ? `rarity-name rarity-${hit.meta.tier}` : "rarity-stone";
                        return (
                          <li key={idx}>
                            {line.slice(0, hit.start)}
                            <span className={cls}>{line.slice(hit.start, hit.end)}</span>
                            {line.slice(hit.end)}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                <i className="toast-prog" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      {p.lastDeath && !p.lastDeath.seen && (
        <div className="modal-backdrop">
          <div className="modal death-modal modal-fit" role="alertdialog" aria-label="Tử vong">
            <h3>Tử vong</h3>
            <p>{c.name} {p.lastDeath.cause}. Hồn phách được kéo về, nhưng cái giá phải trả:</p>
            <ul className="reward-list modal-scroll">
              <li>{p.lastDeath.stageLost ? <>Rơi khỏi <b>{p.lastDeath.stageLost}</b>, tu vi tiểu cảnh giới tiêu tán</> : <>Tu vi tiểu cảnh giới tiêu tán</>}</li>
              {p.lastDeath.carriedLost != null
                ? <li>Chết khi thám hiểm: mất sạch đồ mang theo — <b>{p.lastDeath.stonesLost.toLocaleString("vi-VN")}</b> nguyên thạch và <b>{p.lastDeath.carriedLost}</b> món vật phẩm, vật liệu (đồ cất ở nhà vẫn còn)</li>
                : <li>Mất <b>{p.lastDeath.stonesLost.toLocaleString("vi-VN")}</b> nguyên thạch ({Math.round(DEATH_STONE_LOSS * 100)}%)</li>}
              <li>Hồi sinh trong trạng thái <b>trọng thương</b>, chân nguyên cạn kiệt</li>
              <li>{p.lastDeath.guLost.length ? <>Thất lạc <b>{p.lastDeath.guLost.length}</b> Cổ: <b>{p.lastDeath.guLost.join(", ")}</b></> : <>Không mất Cổ nào (bản mệnh Cổ luôn đi theo; Cổ khác mất ~{Math.round(DEATH_GU_LOSS * 100)}%)</>}</li>
            </ul>
            <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => markDeathSeen(pp))}>Hồi sinh</button>
          </div>
        </div>
      )}

      {offline && offline.seconds > 0 && (
        <div className="modal-backdrop" onClick={dismissOffline}>
          <div className="modal modal-fit" onClick={(e) => e.stopPropagation()}>
            <h3>Xuất quan</h3>
            <div className="modal-scroll">
            <p>
              Ngươi vắng mặt <b>{formatDuration(offline.away)}</b>
              {offline.away > OFFLINE_CAP ? <>, chỉ tính tối đa <b>{formatDuration(OFFLINE_CAP)}</b></> : null}.
              Thời gian vắng được tính là bế quan tu luyện, tốc độ bằng {Math.round(OFFLINE_CULTIVATE_MULT * 100)}% lúc online, không nhận bổng lộc.
            </p>
            <ul className="reward-list">
              {offline.summary.nurtured > 0 && <li>Chân nguyên ôn dưỡng khiếu bích <b>{Math.floor(offline.summary.nurtured).toLocaleString("vi-VN")}</b></li>}
              {offline.summary.ranksGained > 0 && <li>Đột phá <b>{offline.summary.ranksGained}</b> đại cảnh giới</li>}
              {offline.summary.stagesGained > 0 && <li>Tăng <b>{offline.summary.stagesGained}</b> tiểu cảnh giới</li>}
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
            <p className="small muted">Mọi thứ trên đã được cộng sẵn.</p>
            </div>
            <button className="btn btn-primary btn-block" onClick={dismissOffline}>Tiếp tục</button>
          </div>
        </div>
      )}
      <PetDock p={p} />
      {p.lootDrop && <LootPicker key={p.lootDrop.from} p={p} />}
      {p.moves.lastDeduce && (
        <div className="modal-backdrop" onClick={() => updateProgress((_c, pp) => dismissDeduce(pp))}>
          <div className="modal" role="dialog" aria-label="Kết quả suy diễn" onClick={(e) => e.stopPropagation()}>
            <h3>{p.moves.lastDeduce.learned ? "Suy diễn thành công" : "Suy diễn chưa thành"}</h3>
            <p>{p.moves.lastDeduce.hint}</p>
            <button className="btn btn-primary btn-block" onClick={() => updateProgress((_c, pp) => dismissDeduce(pp))}>Đóng</button>
          </div>
        </div>
      )}
      {ask && (
        <div className="modal-backdrop" onClick={() => spendAsk.set(null)}>
          <div className="modal" role="alertdialog" aria-label="Xác nhận chi nguyên thạch" onClick={(e) => e.stopPropagation()}>
            <h3>Chi nguyên thạch?</h3>
            <p>{ask.what}: <b>◆{ask.cost.toLocaleString("vi-VN")}</b></p>
            <p className="small muted">Đang mang ◆{Math.floor(p.nguyenThach).toLocaleString("vi-VN")}{p.home?.stones ? ` · cất ở nhà ◆${p.home.stones.toLocaleString("vi-VN")}` : ""}</p>
            <div className="confirm-btns">
              <button className="btn btn-block" onClick={() => spendAsk.set(null)}>Hủy</button>
              <button className="btn btn-primary btn-block" autoFocus onClick={() => { const a = ask; spendAsk.set(null); a.onOk(); }}>Đồng ý</button>
            </div>
          </div>
        </div>
      )}
      {veil}
    </div>
  );
}
