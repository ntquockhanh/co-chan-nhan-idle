/**
 * Bảng công cụ test: chỉnh chỉ số để thử chức năng nhanh.
 * Chỉ hiện khi DEBUG_ENABLED (xem debugState.ts).
 */
import { Suspense, lazy, useState } from "react";
import { game, persist, updateProgress } from "../game/gameStore";
import { wipeGame } from "../game/cloud";
import { useStore } from "../game/store";
import { capacityOf, newProgress, resourceWeights, simulateOffline } from "../game/progression";
import { GRADES, type Grade } from "../data/aptitude";
import { MAX_MORTAL_RANK, STAGES, apertureCapacity, crackRequired, wallRequired } from "../data/realms";
import { REGIONS, REGION_IDS } from "../data/regions";
import { FACTIONS, factionsInRegion } from "../data/factions";
import { GATHER_LOOT, LOOT_BY_ID } from "../data/exploreLoot";
import { MATERIALS } from "../data/materials";
import { EXPLORE_EVENTS } from "../data/exploreEvents";
import { exploreTurn, pickEnemy } from "../game/explore";
import { loadSave } from "../game/save";
import { useFx } from "../game/fxLevel";
import { CARAVAN_PREVIEW_MS, debugCaravan, debugFreeGu, debugMapFps, debugNight, debugNoFog, debugOpenAll, debugPixiCrowd, debugSkipAwaken, debugSpeed, debugTideShow, setDebugFreeGu } from "./debugState";
import { ROUTE_AREAS, SITE_REGION, ZONE_BY_ID, areaKeyOf, zonesOf } from "../data/exploreZones";
import type { Progress } from "../game/types";
import { GU_GAME, ITEMS } from "../data/guGame";
import { newGu } from "../game/guSystem";
import { KILLER_MOVES } from "../data/killerMoves";
import { cloneMoves } from "../game/killerMoves";
import { dieAndRevive, maxHpOf, maxStaminaOf } from "../game/vitality";

/** mọi vật liệu thêm được: vật liệu rơi khi thám hiểm + vật liệu phổ (cẩm nang); trùng id thì lấy tên vật liệu rơi */
const MAT_OPTIONS: [id: string, name: string][] = [...new Map<string, string>([
  ...MATERIALS.map((m) => [m.id, m.name] as [string, string]),
  ...Object.values(LOOT_BY_ID).map((l) => [l.id, l.name] as [string, string]),
])].sort((a, b) => a[1].localeCompare(b[1], "vi"));
const MAT_NAME = new Map(MAT_OPTIONS);

const clampStage = (p: Progress): Progress => {
  const stage = Math.max(0, Math.min(STAGES.length - 1, p.stage));
  return { ...p, stage, tuVi: Math.min(p.tuVi, wallRequired(p.rank, stage)) };
};

const TrainRoom = lazy(() => import("./TrainRoom")); // chỉ tải khi mở

type DbgTab = "nhanh" | "canh-gioi" | "co-do" | "ban-do";
const DBG_TABS: { id: DbgTab; label: string }[] = [
  { id: "nhanh", label: "Chỉ số & Thời gian" },
  { id: "canh-gioi", label: "Cảnh giới & Tư chất" },
  { id: "co-do", label: "Cổ & Tài nguyên" },
  { id: "ban-do", label: "Bản đồ & Lưu" },
];

export default function DebugPanel() {
  const { character: c, progress: p } = useStore(game);
  const speed = useStore(debugSpeed);
  const noFog = useStore(debugNoFog), freeGu = useStore(debugFreeGu);
  const fxOff = useFx() === "tat", tideShow = useStore(debugTideShow), night = useStore(debugNight), crowd = useStore(debugPixiCrowd), fps = useStore(debugMapFps);
  const openBak = useStore(debugOpenAll);
  const [open, setOpen] = useState(false), [train, setTrain] = useState(false);
  const [tab, setTab] = useState<DbgTab>("nhanh");
  const [stones, setStones] = useState("1000");
  const [saveText, setSaveText] = useState("");
  const [msg, setMsg] = useState("");
  const [matId, setMatId] = useState("");
  const [matQty, setMatQty] = useState("10");
  if (!c || !p) return null;

  const cap = capacityOf(c, p);
  const wall = wallRequired(p.rank, p.stage);
  const crackReq = crackRequired(p.rank);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 1800); };
  const up = (fn: (pp: Progress) => Progress) => updateProgress((_c, pp) => fn(pp));

  const skip = (seconds: number) => {
    const s = game.get();
    if (!s.character || !s.progress) return;
    const r = simulateOffline(s.character, s.progress, seconds);
    game.set({ ...s, progress: r.progress, offline: { seconds: r.seconds, away: seconds, summary: r.summary } });
    persist();
  };

  /** Mở hết bản đồ: đánh dấu đã tới mọi vùng của khu nhà và khu thương đội, nâng chuyển đủ vào mọi vùng, bỏ lượt chặn đường farm, đầy thể lực */
  const openAll = () => {
    if (openBak) { // đang bật → tắt: trả lại đúng như trước khi mở
      up((pp) => ({ ...pp, ...openBak }));
      debugOpenAll.set(null);
      flash("Đã đóng lại các vùng như cũ");
      return;
    }
    debugOpenAll.set({ visitedZones: p.visitedZones, rank: p.rank, crack: p.crack, chanNguyen: p.chanNguyen, zoneTurns: p.zoneTurns, stamina: p.stamina });
    const areas = [areaKeyOf(c), ...Object.keys(ROUTE_AREAS)];
    const sites = Object.keys(SITE_REGION).filter((id) => SITE_REGION[id] === c.regionId);
    const zones = [...areas.flatMap((k) => zonesOf(k)), ...sites.map((id) => ({ id, minRank: ZONE_BY_ID[id]?.minRank ?? 1 }))];
    const need = Math.min(MAX_MORTAL_RANK, Math.max(...zones.map((z) => z.minRank), ...Object.values(ROUTE_AREAS).map((r) => r.minRank)));
    up((pp) => {
      const rank = Math.max(pp.rank, need);
      return clampStage({
        ...pp, rank, crack: rank === pp.rank ? pp.crack : 0,
        chanNguyen: Math.min(pp.chanNguyen, capacityOf(c, { ...pp, rank })),
        visitedZones: [...new Set([...pp.visitedZones, ...zones.map((z) => z.id)])],
        zoneTurns: 999, stamina: maxStaminaOf({ ...pp, rank }),
      });
    });
    flash(`Đã mở ${zones.length} vùng ở ${areas.length} khu${need > p.rank ? `, lên ${need} chuyển` : ""}`);
  };

  const setAptitude = (grade: Grade, percent: number) =>
    game.set((s) => (s.character ? { ...s, character: { ...s.character, aptitude: { grade, percent } } } : s));

  const setFaction = (factionId: string) => {
    const f = FACTIONS.find((x) => x.id === factionId);
    if (f) game.set((s) => (s.character ? { ...s, character: { ...s.character, factionId: f.id, regionId: f.region } } : s));
  };

  const copySave = async () => {
    persist();
    const raw = JSON.stringify(loadSave());
    setSaveText(raw);
    try { await navigator.clipboard.writeText(raw); flash("Đã sao chép bản lưu"); } catch { flash("Đã hiện bản lưu bên dưới — tự sao chép"); }
  };

  const importSave = () => {
    try {
      const data = JSON.parse(saveText);
      if (data?.version !== 1 || !data.character || !data.progress) throw new Error();
      localStorage.setItem("ccn-save-v1", JSON.stringify({ ...data, lastSaved: Date.now() }));
      game.set({ character: data.character, progress: loadSave()!.progress, offline: null });
      flash("Đã nạp bản lưu");
    } catch {
      flash("Bản lưu không hợp lệ");
    }
  };

  if (train) return <Suspense fallback={null}><TrainRoom onClose={() => setTrain(false)} /></Suspense>;
  if (!open) {
    return <button className="dbg-fab" onClick={() => setOpen(true)} aria-label="Mở công cụ test">DEV</button>;
  }

  return (
    <>
      <div className="dbg-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
      <div className="dbg-sheet" role="dialog" aria-label="Công cụ test">
        <div className="dbg-head">
          <b>Công cụ test</b>
          {msg && <span className="dbg-msg">{msg}</span>}
          <button type="button" className="btn btn-sm" style={{ marginLeft: "auto", marginRight: 8 }} onClick={() => { setOpen(false); setTrain(true); }}>
            Phòng tập chiêu
          </button>
          <button type="button" className="btn btn-sm" style={{ marginRight: 8 }} onClick={() => { setOpen(false); window.dispatchEvent(new Event("ccn:open-fx")); }}>
            Thử hiệu ứng FX
          </button>
          <button className="dbg-x" onClick={() => setOpen(false)} aria-label="Đóng">×</button>
        </div>

        <nav className="dbg-tabs" role="tablist">
          {DBG_TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        <div className="dbg-body dbg-grid">
          {tab === "nhanh" && <>
            <section>
              <h5>Thời gian</h5>
              <div className="dbg-row">
                <span>Tốc độ</span>
                {[1, 10, 100].map((v) => (
                  <button key={v} className={speed === v ? "on" : ""} onClick={() => debugSpeed.set(v)}>×{v}</button>
                ))}
              </div>
              <div className="dbg-row">
                <span>Nhảy</span>
                <button onClick={() => skip(60)}>1 phút</button>
                <button onClick={() => skip(600)}>10 phút</button>
                <button onClick={() => skip(3600)}>1 giờ</button>
                <button onClick={() => skip(8 * 3600)}>8 giờ</button>
              </div>
            </section>

            <section>
              <h5>Nguyên thạch · {Math.floor(p.nguyenThach).toLocaleString("vi-VN")}</h5>
              <div className="dbg-row">
                <button onClick={() => up((pp) => ({ ...pp, nguyenThach: pp.nguyenThach + 100 }))}>+100</button>
                <button onClick={() => up((pp) => ({ ...pp, nguyenThach: pp.nguyenThach + 1000 }))}>+1.000</button>
                <button onClick={() => up((pp) => ({ ...pp, nguyenThach: 0 }))}>Về 0</button>
              </div>
              <div className="dbg-row">
                <input type="number" inputMode="numeric" min={0} value={stones} onChange={(e) => setStones(e.target.value)} />
                <button onClick={() => up((pp) => ({ ...pp, nguyenThach: Math.max(0, Number(stones) || 0) }))}>Đặt</button>
              </div>
            </section>

            <section>
              <h5>Chân nguyên · {Math.floor(p.chanNguyen)} / {cap} (không khiếu {apertureCapacity(p.rank)})</h5>
              <div className="dbg-row">
                <button onClick={() => up((pp) => ({ ...pp, chanNguyen: 0 }))}>Cạn</button>
                <button onClick={() => up((pp) => ({ ...pp, chanNguyen: cap * 0.25 }))}>25%</button>
                <button onClick={() => up((pp) => ({ ...pp, chanNguyen: cap * 0.5 }))}>50%</button>
                <button onClick={() => up((pp) => ({ ...pp, chanNguyen: cap }))}>Đầy</button>
              </div>
            </section>

            <section>
              <h5>Khí huyết & Thể lực · {Math.floor(p.hp)}/{maxHpOf(p)}{p.injured ? " · thương" : ""} · tử {p.deathCount ?? 0}</h5>
              <div className="dbg-row">
                <button onClick={() => up((pp) => ({ ...pp, hp: maxHpOf(pp) * 0.1, injured: true }))}>10% + thương</button>
                <button onClick={() => up((pp) => ({ ...pp, hp: maxHpOf(pp) * 0.5 }))}>50%</button>
                <button onClick={() => up((pp) => ({ ...pp, hp: maxHpOf(pp), injured: false }))}>Đầy HP</button>
                <button onClick={() => up((pp) => dieAndRevive(pp, "bị công cụ test giết"))}>Chết ngay</button>
              </div>
              <div className="dbg-row">
                <span>Thể lực {Math.floor(p.stamina)}</span>
                <button onClick={() => up((pp) => ({ ...pp, stamina: 0 }))}>Cạn</button>
                <button onClick={() => up((pp) => ({ ...pp, stamina: maxStaminaOf(pp) }))}>Đầy</button>
              </div>
            </section>
          </>}

          {tab === "canh-gioi" && <>
            <section>
              <h5>Cảnh giới · Chuyển {p.rank} {STAGES[p.stage]}</h5>
              <div className="dbg-row">
                <span>Chuyển</span>
                {Array.from({ length: MAX_MORTAL_RANK }, (_, i) => i + 1).map((r) => (
                  <button key={r} className={p.rank === r ? "on" : ""}
                    onClick={() => up((pp) => clampStage({ ...pp, rank: r, crack: 0, chanNguyen: Math.min(pp.chanNguyen, capacityOf(c, { ...pp, rank: r })) }))}>{r}</button>
                ))}
              </div>
              <div className="dbg-row">
                <span>Tiểu cảnh</span>
                {STAGES.map((st, i) => (
                  <button key={st} className={p.stage === i ? "on" : ""} onClick={() => up((pp) => clampStage({ ...pp, stage: i, crack: 0 }))}>{st.replace(" giai", "")}</button>
                ))}
              </div>
              <label className="dbg-slider">
                <span>Khiếu bích {Math.round((p.tuVi / wall) * 100)}%</span>
                <input type="range" min={0} max={100} value={Math.round((p.tuVi / wall) * 100)}
                  onChange={(e) => up((pp) => ({ ...pp, tuVi: (Number(e.target.value) / 100) * wallRequired(pp.rank, pp.stage) }))} />
              </label>
              <div className="dbg-row">
                <button onClick={() => up((pp) => ({ ...pp, tuVi: wallRequired(pp.rank, pp.stage) - 1 }))}>Sắp vỡ vách</button>
                <button onClick={() => up((pp) => ({ ...pp, stage: STAGES.length - 1, tuVi: wallRequired(pp.rank, STAGES.length - 1), crack: 0 }))}>Lên đỉnh phong</button>
              </div>
              {p.stage === STAGES.length - 1 && p.tuVi >= wall && (
                <label className="dbg-slider">
                  <span>Vết nứt xung kích {Math.round((p.crack / crackReq) * 100)}%</span>
                  <input type="range" min={0} max={99} value={Math.round((p.crack / crackReq) * 100)}
                    onChange={(e) => up((pp) => ({ ...pp, crack: (Number(e.target.value) / 100) * crackRequired(pp.rank) }))} />
                </label>
              )}
            </section>

            <section>
              <h5>Tư chất · {GRADES.find((g) => g.id === c.aptitude.grade)?.name} {c.aptitude.percent}%</h5>
              <div className="dbg-row">
                {GRADES.map((g) => (
                  <button key={g.id} className={c.aptitude.grade === g.id ? "on" : ""}
                    onClick={() => setAptitude(g.id, Math.round((g.percentRange[0] + g.percentRange[1]) / 2))}>{g.name}</button>
                ))}
              </div>
              <label className="dbg-slider">
                <span>% không khiếu {c.aptitude.percent}</span>
                <input type="range" min={20} max={99} value={c.aptitude.percent}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    const g = GRADES.find((x) => v >= x.percentRange[0] && v <= x.percentRange[1]) ?? GRADES[GRADES.length - 1];
                    setAptitude(g.id, v);
                  }} />
              </label>
              <h5 style={{ marginTop: 10 }}>Phe phái</h5>
              <select value={c.factionId} onChange={(e) => setFaction(e.target.value)}>
                {REGION_IDS.map((r) => (
                  <optgroup key={r} label={REGIONS[r].name}>
                    {factionsInRegion(r).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </section>
          </>}

          {tab === "co-do" && <>
            <section>
              <h5>Cổ trùng</h5>
              <div className="dbg-row">
                <button onClick={() => {
                  const demoIds = ["moonlight-gu", "liquor-worm", "jade-skin-gu"];
                  up((pp) => ({
                    ...pp,
                    chanNguyen: cap,
                    gu: [...pp.gu, ...demoIds.map((id) => ({ ...newGu(id, "hoang", pp.rank), will: 60 }))],
                  }));
                  flash("Đã thêm 3 Cổ demo (ý chí 60) + đầy chân nguyên");
                }}>+3 Cổ demo luyện hóa</button>
                <button onClick={() => up((pp) => ({ ...pp, gu: pp.gu.map((g) => ({ ...g, satiety: 5 })) }))}>Độ no → 5</button>
                <button onClick={() => up((pp) => ({ ...pp, gu: pp.gu.map((g) => ({ ...g, durability: 5 })) }))}>Độ bền → 5</button>
                <button onClick={() => up((pp) => ({ ...pp, gu: pp.gu.map((g) => ({ ...g, will: Math.min(g.will, 50) })) }))}>Ý chí → 50</button>
                <button onClick={() => {
                  up((pp) => {
                    const moves = cloneMoves(pp.moves);
                    for (const m of KILLER_MOVES) moves.known[m.id] ??= 0;
                    return { ...pp, moves };
                  });
                  flash(`Đã học hết ${KILLER_MOVES.length} sát chiêu`);
                }}>Học hết sát chiêu</button>
                <button onClick={() => {
                  up((pp) => ({ ...pp, moves: { ...cloneMoves(pp.moves), known: Object.fromEntries(KILLER_MOVES.map((m) => [m.id, 100])) } }));
                  flash("Học hết sát chiêu, thuần thục 100");
                }}>Sát chiêu thuần thục 100</button>
              </div>
              <div className="dbg-row">
                <select defaultValue="" onChange={(e) => { const id = e.target.value; if (id) { up((pp) => ({ ...pp, gu: [...pp.gu, newGu(id, "hoang", pp.rank)] })); flash(`Đã thêm ${GU_GAME[id].name} (chưa luyện hóa)`); } e.target.value = ""; }}>
                  <option value="">+ Cổ chưa luyện hóa…</option>
                  {Object.values(GU_GAME).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <select defaultValue="" onChange={(e) => { const id = e.target.value; if (id) up((pp) => ({ ...pp, gu: [...pp.gu, { ...newGu(id, "hoc-duong", pp.rank), refined: true, will: 0 }] })); e.target.value = ""; }}>
                  <option value="">+ Cổ đã luyện hóa…</option>
                  {Object.values(GU_GAME).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            </section>

            <section>
              <h5>Vật liệu, vật phẩm & túi</h5>
              <div className="dbg-row">
                <button onClick={() => up((pp) => ({ ...pp, materials: { ...pp.materials, ...Object.fromEntries(GATHER_LOOT.map((l) => [l.id, (pp.materials[l.id] ?? 0) + 10])) } }))}>+10 vật liệu</button>
                <button onClick={() => up((pp) => ({ ...pp, items: Object.fromEntries(Object.keys(ITEMS).map((id) => [id, (pp.items[id] ?? 0) + 20])) }))}>+20 vật phẩm</button>
                <button onClick={() => up((pp) => ({ ...pp, materials: {} }))}>Xoá túi</button>
                <button onClick={() => up((pp) => ({ ...pp, log: [] }))}>Xoá nhật ký</button>
              </div>
              <div className="dbg-row">
                <button onClick={() => {
                  debugSkipAwaken.once = true;
                  setDebugFreeGu(true);
                  up((pp) => {
                    const have = new Set(pp.gu.map((g) => g.defId));
                    return {
                      ...pp,
                      // Cổ có sẵn mà chưa luyện hóa, đói hay sứt mẻ cũng dùng được luôn
                      ...(pp.refiningUid ? { refiningUid: null, activity: "nghi" as const } : {}),
                      chanNguyen: cap,
                      gu: [...pp.gu.map((g) => ({ ...g, refined: true, will: 0, satiety: 100, durability: 100 })), ...Object.keys(GU_GAME).filter((id) => !have.has(id)).map((id) => ({ ...newGu(id, "hoc-duong", pp.rank), refined: true, will: 0 }))],
                      materials: { ...pp.materials, ...Object.fromEntries(MAT_OPTIONS.map(([id]) => [id, (pp.materials[id] ?? 0) + 20])) },
                      items: { ...pp.items, ...Object.fromEntries(Object.keys(ITEMS).map((id) => [id, (pp.items[id] ?? 0) + 20])) },
                      moves: { ...cloneMoves(pp.moves), known: { ...Object.fromEntries(KILLER_MOVES.map((m) => [m.id, 0])), ...pp.moves.known } },
                    };
                  });
                  flash(`Đã có mọi Cổ và dùng được hết, học hết ${KILLER_MOVES.length} sát chiêu, +20 mỗi vật liệu và vật phẩm`);
                }}>Sở hữu tất cả</button>
                <button className={freeGu ? "on" : ""} aria-pressed={freeGu} title="Cổ cao chuyển hơn chỉ tốn chân nguyên như Cổ cùng chuyển" onClick={() => setDebugFreeGu(!freeGu)}>Dùng được mọi Cổ: {freeGu ? "bật" : "tắt"}</button>
              </div>
              <div className="dbg-row">
                <input list="dbg-mats" placeholder="Thêm vật liệu (gõ tên)…" value={matId} onChange={(e) => setMatId(e.target.value)} aria-label="Vật liệu" style={{ flex: 1, minHeight: 32 }} />
                <datalist id="dbg-mats">
                  {MAT_OPTIONS.map(([id, name]) => <option key={id} value={id} label={name} />)}
                </datalist>
                <input type="number" inputMode="numeric" min={1} value={matQty} onChange={(e) => setMatQty(e.target.value)} aria-label="Số lượng" style={{ width: 62 }} />
                <button disabled={!MAT_NAME.has(matId) || !(Number(matQty) > 0)} onClick={() => {
                  const n = Math.floor(Number(matQty));
                  up((pp) => ({ ...pp, materials: { ...pp.materials, [matId]: (pp.materials[matId] ?? 0) + n } }));
                  flash(`+${n} ${MAT_NAME.get(matId)}`);
                }}>Thêm</button>
              </div>
            </section>
          </>}

          {tab === "ban-do" && <>
            <section>
              <h5>Bản đồ & Sự kiện</h5>
              <div className="dbg-row">
                <button className={openBak ? "on" : ""} onClick={openAll}>{openBak ? "Đóng lại vùng" : "Mở hết vùng"}</button>
                <button className={noFog ? "on" : ""} onClick={() => debugNoFog.set(!noFog)}>{noFog ? "Bật lại sương" : "Tắt sương"}</button>
                <button onClick={() => { debugCaravan.set(Date.now()); flash(`Đoàn ngựa chạy thử ${CARAVAN_PREVIEW_MS / 1000} giây — đóng bảng để xem bản đồ`); }}>Thương đoàn</button>
                <button onClick={() => debugCaravan.set(null)}>Dừng đoàn</button>
              </div>
              <div className="dbg-row">
                <button className={tideShow ? "on" : ""} disabled={fxOff} onClick={() => debugTideShow.set(tideShow === null ? "bao-dong" : tideShow === "bao-dong" ? "trieu" : tideShow === "trieu" ? "boss" : null)}>{tideShow ? { "bao-dong": "Lang triều: báo động", trieu: "Lang triều: sói tràn", boss: "Lang triều: Lôi Quan Lang" }[tideShow] : "Diễn lang triều"}</button>
                <button className={night ? "on" : ""} disabled={fxOff} onClick={() => debugNight.set(night === null ? "ngay" : night === "ngay" ? "dem" : null)}>{night === null ? "Ngày đêm: theo giờ" : night === "ngay" ? "Ép ban ngày" : "Ép ban đêm"}</button>
                <button className={crowd ? "on" : ""} disabled={fxOff} onClick={() => debugPixiCrowd.set(crowd ? 0 : 300)}>{crowd ? "Bỏ thú giả" : "Thả 300 thú giả"}</button>
                <button className={fps ? "on" : ""} onClick={() => debugMapFps.set(!fps)}>Đo khung hình</button>
              </div>
              <div className="dbg-row">
                <select defaultValue="" onChange={(e) => { const id = e.target.value; if (id) up((pp) => ({ ...pp, activity: "tham-hiem", pendingEvent: { id, at: Date.now(), enemyId: id === "da-thu" ? pickEnemy(pp).id : undefined, offer: id === "thuong-nhan" ? { item: "sinh-co-diep", qty: 2, price: 6 } : undefined } })); e.target.value = ""; }}>
                  <option value="">Gây sự kiện lựa chọn…</option>
                  {EXPLORE_EVENTS.filter((x) => x.kind === "choice").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                <select defaultValue="" onChange={(e) => { const id = e.target.value; if (id) updateProgress((cc, pp) => {
                  const n = { ...pp, materials: { ...pp.materials }, items: { ...pp.items }, gu: [...pp.gu], log: [...pp.log], stamina: Math.max(pp.stamina, 30) };
                  exploreTurn(cc, n, null, resourceWeights(cc), true, id); return n; }); e.target.value = ""; }}>
                  <option value="">Gây sự kiện thường…</option>
                  {EXPLORE_EVENTS.filter((x) => x.kind !== "choice").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </div>
            </section>

            <section>
              <h5>Bản lưu</h5>
              <div className="dbg-row">
                <button onClick={copySave}>Sao chép</button>
                <button onClick={importSave} disabled={!saveText.trim()}>Nạp từ ô dưới</button>
                <button onClick={() => { up(() => newProgress(c)); debugOpenAll.set(null); debugNoFog.set(false); flash("Đã về mặc định: tiến độ như nhân vật mới tạo"); }}>Về mặc định</button>
                <button className="danger" onClick={() => { wipeGame(); setOpen(false); }}>Xoá, chơi lại</button>
              </div>
              <textarea rows={3} placeholder="Dán bản lưu (JSON) vào đây để nạp" value={saveText} onChange={(e) => setSaveText(e.target.value)} />
            </section>
          </>}
        </div>
      </div>
    </>
  );
}
