/**
 * Trang thử nghiệm hiệu ứng pixelfx:
 * - Tab 1: 29 hiệu ứng đang tích hợp trong Cổ Chân Nhân Idle.
 * - Tab 2: Toàn bộ kho 244 hiệu ứng của repo pixelfx (lazy-load, có tìm kiếm & lọc 21 danh mục).
 * Mở trực tiếp qua URL `?fx=1` hoặc từ nút trong bảng DEV.
 */
import { useEffect, useMemo, useState } from "react";
import type { PixelFxModule } from "pixelfx";
import { FX_CATALOG, type FxId } from "../art/pixelFx";
import PixelFxCanvas from "./PixelFxCanvas";
import ShanshuiCanvas, { SHANSHUI_SCENES, exportShanshuiLoop, type ShanshuiSceneKey } from "./ShanshuiCanvas";
import ShanshuiLibGallery from "./ShanshuiLibGallery";
import { shanshuiMediaOf } from "../data/shanshuiMedia";
import { playAncientSfx, type AncientSfxKind } from "../game/ancientSfx";
import { playBattleSfx, type SfxKind } from "../combat/battleSfx";

interface FxItem {
  id: FxId;
  label: string;
  usage: string;
  defaultLoop?: boolean;
  frontOnly?: boolean;
}

const GROUPS: { title: string; subtitle: string; items: FxItem[] }[] = [
  {
    title: "1. Chiến đấu — Chiêu thức theo lưu phái",
    subtitle: "Chạy trên sân đấu khi Cổ sư hoặc dã thú xuất chiêu, dùng sát chiêu, hộ thể, trị liệu.",
    items: [
      { id: "double-slash", label: "Nguyệt / Kiếm / Kim đạo", usage: "Nguyệt Quang Cổ, chém kiếm" },
      { id: "claw-swipe", label: "Trảo kích dã thú", usage: "Đòn đánh thường của dã thú" },
      { id: "crit-hit", label: "Bạo kích", usage: "Khi gây sát thương chí mạng" },
      { id: "blunt-hit", label: "Đánh thường / Lực đạo", usage: "Đòn công vật lý mặc định" },
      { id: "lightning-strike", label: "Lôi đạo", usage: "Chiêu thức hệ Lôi / Sét" },
      { id: "fire-ring", label: "Viêm đạo", usage: "Chiêu thức hệ Hỏa / Viêm" },
      { id: "frost-nova", label: "Băng / Tuyết đạo", usage: "Chiêu thức hệ Băng / Tuyết" },
      { id: "geyser", label: "Thủy đạo", usage: "Chiêu thức hệ Thủy / Nước" },
      { id: "leaf-storm", label: "Mộc đạo", usage: "Chiêu thức hệ Mộc / Lá" },
      { id: "earth-spike", label: "Thổ / Cốt đạo", usage: "Chiêu thức hệ Thổ / Cốt" },
      { id: "acid-splash", label: "Độc đạo", usage: "Chiêu thức hệ Độc" },
      { id: "dark-explosion", label: "Ám / Hồn / Huyết đạo", usage: "Chiêu thức hệ Ám, Hồn, Huyết" },
      { id: "arcane-missiles", label: "Tinh / Quang / Phong / Vũ đạo", usage: "Chiêu thức hệ Tinh, Quang, Phong" },
      { id: "divine-shield", label: "Hộ thể", usage: "Sát chiêu / Cổ tạo giáp hộ thể" },
      { id: "healing-bloom", label: "Trị liệu", usage: "Sát chiêu / Cổ hồi khí huyết" },
    ],
  },
  {
    title: "2. Chiến đấu — Trạng thái trực tiếp trên nhân vật",
    subtitle: "Chạy lặp quanh hình nhân vật / đối thủ khi đang dính hiệu ứng bất lợi.",
    items: [
      { id: "burning", label: "Thiêu đốt", usage: "Trạng thái burn", defaultLoop: true },
      { id: "bleeding", label: "Chảy máu", usage: "Trạng thái bleed", defaultLoop: true },
      { id: "frozen", label: "Đóng băng", usage: "Trạng thái freeze", defaultLoop: true },
      { id: "electrified", label: "Choáng / Tê liệt", usage: "Trạng thái stun", defaultLoop: true },
      { id: "cursed", label: "Trúng độc / Hồn chấn / Suy yếu", usage: "poison, soulShock, defDown, slow", defaultLoop: true },
    ],
  },
  {
    title: "3. Thời tiết Ngũ Vực (La bàn Thiên Cơ)",
    subtitle: "Hiển thị trong mặt kính La bàn Thiên Cơ theo vực đang đứng hoặc đang xem trên bản đồ.",
    items: [
      { id: "falling-leaves", label: "Nam Cương — Lá rừng rơi", usage: "Vực Nam Cương", defaultLoop: true, frontOnly: true },
      { id: "snow", label: "Bắc Nguyên — Tuyết bay", usage: "Vực Bắc Nguyên", defaultLoop: true, frontOnly: true },
      { id: "cherry-blossoms", label: "Trung Châu — Hoa đào bay", usage: "Vực Trung Châu", defaultLoop: true, frontOnly: true },
      { id: "rain", label: "Đông Hải — Mưa biển", usage: "Vực Đông Hải", defaultLoop: true, frontOnly: true },
      { id: "fireflies", label: "Tây Mạc — Đom đóm cát", usage: "Vực Tây Mạc", defaultLoop: true, frontOnly: true },
    ],
  },
  {
    title: "4. Nhặt chiến lợi phẩm & Thông báo thưởng",
    subtitle: "Lóe sáng quanh con dấu thông báo khi nhặt vật phẩm, bắt Cổ hoặc nhận thưởng.",
    items: [
      { id: "collect-burst", label: "Nhặt đồ / Nhận thưởng", usage: "Con dấu thông báo (toast) loại thu hoạch" },
    ],
  },
];

const USED_IDS = new Set<string>(Object.keys(FX_CATALOG));

type CatalogState = {
  categories: { id: string; name: string; blurb: string }[];
  effects: Record<string, PixelFxModule>;
};

const ANCIENT_SFX_ITEMS: { id: AncientSfxKind; label: string; desc: string }[] = [
  { id: "cloud", label: "Gió mây chuyển cảnh", desc: "Gió mây dịu + 1 nốt cổ tranh thanh thoát (Veil)" },
  { id: "breakthrough", label: "Đột phá cảnh giới", desc: "Rải dây ngũ cung cổ tranh + chuông đồng ngân vang" },
  { id: "awaken", label: "Luyện hóa thành công Cổ", desc: "3 nốt cổ tranh + tiếng khánh ngọc trong trẻo" },
  { id: "loot", label: "Nhặt đồ / Thu hoạch", desc: "2 nốt cổ tranh cao êm tai khi nhận vật phẩm" },
];

const BATTLE_SFX_ITEMS: { id: SfxKind; label: string; desc: string }[] = [
  { id: "gu", label: "Thúc giục Cổ", desc: "Tiếng phóng chiêu thức Cổ trùng" },
  { id: "move", label: "Thi triển Sát chiêu", desc: "Âm vực nặng khi tung sát chiêu" },
  { id: "impact", label: "Đánh trúng", desc: "Âm va chạm vật lý / dã thú" },
  { id: "shield", label: "Hộ thể", desc: "Âm vòng giáp ngọc bích" },
  { id: "heal", label: "Trị liệu", desc: "Âm hồi phục khí huyết" },
  { id: "victory", label: "Chiến thắng", desc: "Nhạc báo thắng trận" },
  { id: "defeat", label: "Thất bại", desc: "Âm trầm khi bại trận" },
];

type VeilDemoKind = "cloud" | "ink" | "scroll";

export default function PixelFxShowcase({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<"game" | "all" | "shanshui" | "extra">("shanshui");
  const [shanshuiId, setShanshuiId] = useState<ShanshuiSceneKey>("s07");
  const [exportState, setExportState] = useState<{ busy: boolean; pct: number; msg: string }>({ busy: false, pct: 0, msg: "" });
  const [veilDemo, setVeilDemo] = useState<{ kind: VeilDemoKind; phase: "in" | "out" } | null>(null);
  const [darkBg, setDarkBg] = useState(true);
  const [loopAll, setLoopAll] = useState(true);
  const [weatherFrontOnly, setWeatherFrontOnly] = useState(false);
  const [keys, setKeys] = useState<Record<string, number>>({});
  const [catalog, setCatalog] = useState<CatalogState | null>(null);
  const [loading, setLoading] = useState(false);
  const [catFilter, setCatFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (tab !== "all" || catalog || loading) return;
    setLoading(true);
    import("pixelfx/fx/index")
      .then((m) => setCatalog({ categories: m.categories, effects: m.effects }))
      .finally(() => setLoading(false));
  }, [tab, catalog, loading]);

  const replay = (id: string) => setKeys((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  const replayAll = () => {
    setKeys((prev) => {
      const next: Record<string, number> = { ...prev };
      if (tab === "game") {
        for (const g of GROUPS) for (const it of g.items) next[it.id] = (prev[it.id] ?? 0) + 1;
      } else if (catalog) {
        for (const id of Object.keys(catalog.effects)) next[id] = (prev[id] ?? 0) + 1;
      }
      return next;
    });
  };

  const allEntries = useMemo(() => {
    if (!catalog) return [];
    const q = search.trim().toLowerCase();
    return Object.entries(catalog.effects)
      .map(([fullId, mod]) => {
        const [cat, slug] = fullId.split("/");
        return { fullId, cat, slug, mod, used: USED_IDS.has(slug) };
      })
      .filter((e) => {
        if (catFilter !== "all" && e.cat !== catFilter) return false;
        if (!q) return true;
        const name = (e.mod.meta?.name ?? "").toLowerCase();
        return e.fullId.toLowerCase().includes(q) || name.includes(q);
      });
  }, [catalog, catFilter, search]);

  const triggerVeilDemo = (kind: VeilDemoKind) => {
    if (veilDemo) return;
    playAncientSfx("cloud");
    setVeilDemo({ kind, phase: "in" });
    window.setTimeout(() => setVeilDemo((v) => (v ? { ...v, phase: "out" } : null)), 1000);
    window.setTimeout(() => setVeilDemo(null), 2100);
  };

  return (
    <div className="fx-page">
      <header className="fx-head">
        <div>
          <h1>Phòng thử hiệu ứng PixelFX</h1>
          <p className="muted small">
            {tab === "game"
              ? "26 hiệu ứng đang dùng trong game · Bấm vào từng ô để chạy lại ngay."
              : tab === "shanshui"
                ? "10 cảnh sơn thủy thủy mặc động WebGL2 (Leonxlnx/shanshui) — hỗ trợ xuất video 1440×810 không lag."
                : tab === "extra"
                  ? "Thử trực tiếp 3 kiểu chuyển cảnh, toàn bộ âm thanh cổ phong + chiến đấu, và 13 module thủy mặc."
                  : `Toàn bộ kho repo pixelfx (${catalog ? Object.keys(catalog.effects).length : 244} hiệu ứng) · Tự dừng khi cuộn ngoài màn hình.`}
          </p>
        </div>
        <div className="fx-controls">
          <button type="button" className={`btn${darkBg ? " btn-primary" : ""}`} onClick={() => setDarkBg((v) => !v)}>
            Nền: {darkBg ? "Tối" : "Giấy sáng"}
          </button>
          <button type="button" className={`btn${loopAll ? " btn-primary" : ""}`} onClick={() => setLoopAll((v) => !v)}>
            {loopAll ? "Đang lặp tất cả" : "Chạy 1 lần"}
          </button>
          {tab === "game" && (
            <button type="button" className={`btn${weatherFrontOnly ? " btn-primary" : ""}`} onClick={() => setWeatherFrontOnly((v) => !v)}>
              Thời tiết: {weatherFrontOnly ? "Chỉ hạt" : "Đủ nền"}
            </button>
          )}
          <button type="button" className="btn" onClick={replayAll}>Chạy lại tất cả</button>
          <button type="button" className="btn btn-primary" onClick={onBack}>← Quay lại game</button>
        </div>

        <nav className="fx-tabs" role="tablist" aria-label="Chọn nguồn hiệu ứng">
          <button type="button" role="tab" aria-selected={tab === "shanshui"} className={tab === "shanshui" ? "is-on" : ""} onClick={() => setTab("shanshui")}>
            Sơn thủy Shanshui (10)
          </button>
          <button type="button" role="tab" aria-selected={tab === "extra"} className={tab === "extra" ? "is-on" : ""} onClick={() => setTab("extra")}>
            Chuyển cảnh & Âm thanh
          </button>
          <button type="button" role="tab" aria-selected={tab === "game"} className={tab === "game" ? "is-on" : ""} onClick={() => setTab("game")}>
            Đang dùng trong game (26)
          </button>
          <button type="button" role="tab" aria-selected={tab === "all"} className={tab === "all" ? "is-on" : ""} onClick={() => setTab("all")}>
            Toàn bộ kho PixelFX ({catalog ? Object.keys(catalog.effects).length : 244})
          </button>
        </nav>
      </header>

      <main className="fx-main">
        {tab === "shanshui" ? (
          <section className="fx-group">
            <div className="shanshui-viewer">
              <ShanshuiCanvas sceneId={shanshuiId} scale={0.44} speed={0.6} className="shanshui-viewer-canvas" />
              <div className="shanshui-viewer-caption">
                <b>{SHANSHUI_SCENES.find((s) => s.id === shanshuiId)?.name}</b>
                <span>
                  {shanshuiId} · {SHANSHUI_SCENES.find((s) => s.id === shanshuiId)?.fit}
                  {" · "}
                  {shanshuiMediaOf(shanshuiId).video ? "Đang phát video lưu sẵn (0% lag)" : "Đang chạy WebGL2 trực tiếp"}
                </span>
              </div>
              <div className="shanshui-export-bar">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={exportState.busy}
                  onClick={async () => {
                    setExportState({ busy: true, pct: 2, msg: "Đang chuẩn bị…" });
                    try {
                      const out = await exportShanshuiLoop(shanshuiId, (pct, msg) => setExportState({ busy: true, pct, msg }));
                      setExportState({
                        busy: false,
                        pct: 100,
                        msg: `Đã tải ${out.videoName} & ${out.posterName} — chép 2 file này vào src/assets/art/shanshui/ để game tự phát video 60fps không lag!`,
                      });
                    } catch (err) {
                      setExportState({ busy: false, pct: 0, msg: `Lỗi xuất video: ${err instanceof Error ? err.message : String(err)}` });
                    }
                  }}
                >
                  {exportState.busy ? `Đang xuất ${exportState.pct}%…` : `Xuất video ${shanshuiId} (1080p chậm, 1 chiều) + poster`}
                </button>
              </div>
            </div>
            {exportState.msg && (
              <p className="shanshui-export-msg" role="status">{exportState.msg}</p>
            )}
            <div className="shanshui-picker" role="group" aria-label="Chọn cảnh sơn thủy">
              {SHANSHUI_SCENES.map((s) => {
                const hasVid = !!shanshuiMediaOf(s.id).video;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`shanshui-pick-btn${shanshuiId === s.id ? " is-on" : ""}`}
                    onClick={() => setShanshuiId(s.id)}
                  >
                    <div className="shanshui-pick-top">
                      <code>{s.id}</code>
                      {hasVid && <span className="shanshui-vid-badge">Video 60fps</span>}
                    </div>
                    <b>{s.name}</b>
                    <small>{s.fit}</small>
                  </button>
                );
              })}
            </div>
          </section>
        ) : tab === "extra" ? (
          <>
            <section className="fx-group">
              <div className="fx-group-head">
                <h2>1. Chuyển cảnh toàn màn hình (Veil)</h2>
                <p className="muted small">Bấm vào từng kiểu để chạy thử chuyển cảnh ngay trên màn hình.</p>
              </div>
              <div className="fx-extra-grid">
                <button type="button" className="fx-extra-card is-active" onClick={() => triggerVeilDemo("cloud")}>
                  <div className="shanshui-pick-top"><code>cloud-rise</code><span className="shanshui-vid-badge">Đang dùng</span></div>
                  <b>Mây Phủ (Cloud Rise)</b>
                  <span>4 lớp mây thủy mặc dâng lên phủ màn rồi rẽ sang hai bên.</span>
                </button>
                <button type="button" className="fx-extra-card" onClick={() => triggerVeilDemo("ink")}>
                  <div className="shanshui-pick-top"><code>ink-bloom</code></div>
                  <b>Mực Loang (Ink Bloom)</b>
                  <span>Vòng mực thấm loang từ giữa giấy tuyên chỉ kèm sương mực.</span>
                </button>
                <button type="button" className="fx-extra-card" onClick={() => triggerVeilDemo("scroll")}>
                  <div className="shanshui-pick-top"><code>handscroll</code></div>
                  <b>Cuộn Tranh Thủ Quyển</b>
                  <span>Hai trục gỗ cuộn tranh thủy mặc khép vào giữa rồi mở ngang.</span>
                </button>
              </div>
            </section>

            <section className="fx-group">
              <div className="fx-group-head">
                <h2>2. Âm thanh cổ phong tổng hợp (Web Audio · 0 KB)</h2>
                <p className="muted small">Bấm từng ô để nghe thử tiếng cổ tranh (guzheng), chuông đồng, gió mây.</p>
              </div>
              <div className="fx-extra-grid">
                {ANCIENT_SFX_ITEMS.map((s) => (
                  <button key={s.id} type="button" className="fx-extra-card" onClick={() => playAncientSfx(s.id)}>
                    <code>ancient:{s.id}</code>
                    <b>{s.label}</b>
                    <span>{s.desc}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="fx-group">
              <div className="fx-group-head">
                <h2>3. Âm thanh chiến đấu (Web Audio)</h2>
                <p className="muted small">Bấm để nghe thử từng hiệu ứng âm thanh trong trận đấu.</p>
              </div>
              <div className="fx-extra-grid">
                {BATTLE_SFX_ITEMS.map((s) => (
                  <button key={s.id} type="button" className="fx-extra-card" onClick={() => playBattleSfx(s.id, true)}>
                    <code>battle:{s.id}</code>
                    <b>{s.label}</b>
                    <span>{s.desc}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="fx-group">
              <div className="fx-group-head">
                <h2>4. 12 Module vẽ Thủy Mặc trực tiếp (Shanshui Lib)</h2>
                <p className="muted small">Vẽ thật bằng Canvas2D (đàn hạc & lá phong có chuyển động) · Bấm vào từng ô để vẽ lại biến thể mới.</p>
              </div>
              <ShanshuiLibGallery />
            </section>
          </>
        ) : tab === "game" ? (
          GROUPS.map((g) => (
            <section key={g.title} className="fx-group">
              <div className="fx-group-head">
                <h2>{g.title}</h2>
                <p className="muted small">{g.subtitle}</p>
              </div>
              <div className="fx-grid">
                {g.items.map((it) => {
                  const isLoop = loopAll || !!it.defaultLoop;
                  const playKey = keys[it.id] ?? 0;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      className="fx-card"
                      onClick={() => replay(it.id)}
                      title="Bấm để chạy lại hiệu ứng"
                    >
                      <div className={`fx-stage${darkBg ? " is-dark" : " is-paper"}`}>
                        <PixelFxCanvas
                          key={`${it.id}-${playKey}-${isLoop ? "l" : "o"}-${it.frontOnly && weatherFrontOnly ? "f" : "a"}`}
                          fx={it.id}
                          playKey={playKey}
                          loop={isLoop}
                          frontOnly={it.frontOnly ? weatherFrontOnly : false}
                          pauseOffscreen
                          className="fx-stage-canvas"
                          fps={24}
                          lightK={0.9}
                        />
                      </div>
                      <div className="fx-meta">
                        <b>{it.label}</b>
                        <code>{it.id}</code>
                        <span>{it.usage}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        ) : (
          <section className="fx-group">
            <div className="fx-filter-bar">
              <input
                type="search"
                className="fx-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên hoặc mã (vd: slash, fire, dragon, portal, rain...)"
                aria-label="Tìm hiệu ứng pixelfx"
              />
              <span className="muted small">Hiển thị {allEntries.length} hiệu ứng</span>
            </div>

            {catalog && (
              <div className="fx-cats" role="group" aria-label="Lọc theo danh mục">
                <button type="button" className={catFilter === "all" ? "is-on" : ""} onClick={() => setCatFilter("all")}>
                  Tất cả ({Object.keys(catalog.effects).length})
                </button>
                {catalog.categories.map((c) => (
                  <button key={c.id} type="button" className={catFilter === c.id ? "is-on" : ""} onClick={() => setCatFilter(c.id)} title={c.blurb}>
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <p className="muted">Đang tải toàn bộ 244 hiệu ứng từ kho pixelfx…</p>
            ) : (
              <div className="fx-grid">
                {allEntries.map((e) => {
                  const isLoop = loopAll || !!e.mod.meta?.loop;
                  const playKey = keys[e.fullId] ?? 0;
                  return (
                    <button
                      key={e.fullId}
                      type="button"
                      className={`fx-card${e.used ? " is-used" : ""}`}
                      onClick={() => replay(e.fullId)}
                      title="Bấm để chạy lại hiệu ứng"
                    >
                      <div className={`fx-stage${darkBg ? " is-dark" : " is-paper"}`}>
                        <PixelFxCanvas
                          key={`${e.fullId}-${playKey}-${isLoop ? "l" : "o"}`}
                          mod={e.mod}
                          playKey={playKey}
                          loop={isLoop}
                          pauseOffscreen
                          className="fx-stage-canvas"
                          fps={22}
                          lightK={0.9}
                        />
                        {e.used && <span className="fx-used-badge">Đang dùng</span>}
                      </div>
                      <div className="fx-meta">
                        <b>{e.mod.meta?.name ?? e.slug}</b>
                        <code>{e.fullId}</code>
                        <span>{e.mod.meta?.size ? `${e.mod.meta.size[0]}×${e.mod.meta.size[1]}px` : ""}{e.mod.meta?.duration ? ` · ${e.mod.meta.duration}s` : ""}{e.mod.meta?.loop ? " · lặp" : ""}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {veilDemo && (
        <div
          className={`boot veil ${veilDemo.kind === "cloud" ? "veil-cloud" : veilDemo.kind === "ink" ? "veil-ink-demo" : "veil-scroll-demo"} ${veilDemo.phase === "out" ? "done" : ""}`}
          role="status"
        >
          {veilDemo.kind === "cloud" && <>
            <span className="vcloud vcloud-back" aria-hidden="true" />
            <span className="vcloud vcloud-left" aria-hidden="true" />
            <span className="vcloud vcloud-right" aria-hidden="true" />
            <span className="vcloud vcloud-front" aria-hidden="true" />
          </>}
          {veilDemo.kind === "ink" && <span className="veil-bloom-demo" aria-hidden="true" />}
          {veilDemo.kind === "scroll" && <>
            <span className="vscroll-wing is-l" aria-hidden="true" />
            <span className="vscroll-wing is-r" aria-hidden="true" />
          </>}
          <b className="veil-seal" aria-hidden="true">蠱</b>
          <small>{veilDemo.kind === "cloud" ? "Cổ đạo mịt mờ, đạp vân nhi hành…" : veilDemo.kind === "ink" ? "Đang mài mực…" : "Mở thủ quyển…"}</small>
        </div>
      )}
    </div>
  );
}
