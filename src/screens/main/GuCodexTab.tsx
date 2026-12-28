import { useEffect, useMemo, useState } from "react";
import CodexArt from "./CodexArt";
import GuGameFacts from "./GuGameFacts";
import { GU, GU_KIND_LABEL, RANK_NAMES, guArtUrl, guPageUrl, type GuDef, type GuKind } from "../../data/gu";
import { PATHS, type PathId } from "../../data/paths";
import { ESSENCE_COLORS, essenceInk } from "../../data/realms";

/** Cẩm nang Cổ trùng: tìm, lọc theo chuyển / loại / lưu phái, xem chi tiết */

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const KINDS = Object.keys(GU_KIND_LABEL) as GuKind[];
const PATHS_USED = [...new Set(GU.map((g) => g.path).filter(Boolean))] as PathId[];
PATHS_USED.sort((a, b) => PATHS[a].name.localeCompare(PATHS[b].name, "vi"));

function GuArt({ g, big }: { g: GuDef; big?: boolean }) {
  return <CodexArt src={guArtUrl(g)} alt={g.name} color={ESSENCE_COLORS[g.rank - 1]} big={big} animated noGlyph />;
}

function RankBadge({ rank }: { rank: number }) {
  return (
    <span className="gu-rank" style={{ background: ESSENCE_COLORS[rank - 1], color: rank === 3 ? "#17150f" : "#fff" }}>
      {rank}
    </span>
  );
}

export default function GuCodexTab() {
  const [q, setQ] = useState("");
  const [rank, setRank] = useState(0);
  const [kind, setKind] = useState<GuKind | "">("");
  const [path, setPath] = useState<PathId | "">("");
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return GU.filter((g) =>
      (!rank || g.rank === rank) &&
      (!kind || g.kind === kind) &&
      (!path || g.path === path) &&
      (!nq || norm(g.name).includes(nq) || g.en.toLowerCase().includes(nq) || norm(g.desc).includes(nq) ||
        (g.owners ?? []).some((o) => norm(o).includes(nq))),
    ).sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "vi"));
  }, [q, rank, kind, path]);

  const idx = openId ? list.findIndex((g) => g.id === openId) : -1;
  const open = idx >= 0 ? list[idx] : openId ? GU.find((g) => g.id === openId) ?? null : null;
  const go = (d: number) => { if (idx >= 0) setOpenId(list[(idx + d + list.length) % list.length].id); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="gu-codex">
      <div className="card gu-filters">
        <input className="gu-search" type="search" placeholder="Tìm theo tên, tên gốc, công dụng hoặc người sở hữu…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="segmented gu-ranks">
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <button key={r} className={rank === r ? "on" : ""} onClick={() => setRank(r)}>{r ? `${r} chuyển` : "Tất cả"}</button>
          ))}
        </div>
        <div className="gu-selects">
          <select value={kind} onChange={(e) => setKind(e.target.value as GuKind | "")} aria-label="Loại">
            <option value="">Mọi loại</option>
            {KINDS.map((k) => <option key={k} value={k}>{GU_KIND_LABEL[k]}</option>)}
          </select>
          <select value={path} onChange={(e) => setPath(e.target.value as PathId | "")} aria-label="Lưu phái">
            <option value="">Mọi lưu phái</option>
            {PATHS_USED.map((p) => <option key={p} value={p}>{PATHS[p].name}</option>)}
          </select>
        </div>
        <small className="muted">{list.length} / {GU.length} Cổ trùng</small>
      </div>

      {list.length === 0 && <p className="center muted">Không có Cổ nào khớp bộ lọc.</p>}

      <div className="gu-grid">
        {list.map((g) => (
          <button key={g.id} className="gu-card" onClick={() => setOpenId(g.id)}>
            <GuArt g={g} />
            <RankBadge rank={g.rank} />
            <b className="gu-name">{g.name}</b>
            <small className="gu-sub">{GU_KIND_LABEL[g.kind]}{g.path ? ` · ${PATHS[g.path].name}` : ""}</small>
          </button>
        ))}
      </div>

      <p className="gu-credit muted">
        Dữ liệu và hình ảnh: <a href="https://sagaofgu.com/gu/" target="_blank" rel="noreferrer">Saga of Gu</a>. Tên, chuyển và lưu phái bổ sung: <a href="https://cotienlo.com/wiki/co.html" target="_blank" rel="noreferrer">wiki Cổ Tiên Lộ</a>. Tên Hán Việt của Cổ ít gặp là bản dịch tạm của game.
      </p>

      {open && (
        <div className="modal-backdrop gu-backdrop" onClick={() => setOpenId(null)}>
          <div className="modal gu-detail" role="dialog" aria-label={open.name} onClick={(e) => e.stopPropagation()}>
            <button className="gu-close" onClick={() => setOpenId(null)} aria-label="Đóng">✕</button>
            <GuArt g={open} big />
            <h3>{open.name}</h3>
            {(open.en || open.han) && <p className="gu-en">{[open.han, open.en].filter(Boolean).join(" · ")}</p>}
            <dl className="gu-facts">
              <dt>Chuyển</dt>
              <dd><span style={{ color: essenceInk(open.rank), fontWeight: 700 }}>{RANK_NAMES[open.rank]}</span></dd>
              <dt>Loại</dt>
              <dd>{GU_KIND_LABEL[open.kind]}</dd>
              <dt>Lưu phái</dt>
              <dd>
                {open.path ? (
                  <>
                    <span style={{ color: PATHS[open.path].color, fontWeight: 700 }}>{PATHS[open.path].name}</span>
                    {open.paths2?.map((p) => <span key={p} style={{ color: PATHS[p].color, fontWeight: 700 }}> · {PATHS[p].name}</span>)}{" "}
                    <span className={`chip ${open.pathSrc === "sog" ? "" : "muted"}`}>
                      {open.pathSrc === "sog" ? "nguồn ghi rõ" : open.pathSrc === "ctl" ? "theo wiki Cổ Tiên Lộ" : "suy theo tên/công dụng"}
                    </span>
                  </>
                ) : <span className="muted">Chưa rõ</span>}
              </dd>
              {open.rankNote && <><dt>Các mức chuyển</dt><dd>{open.rankNote}</dd></>}
              {open.effect && <><dt>Hiệu quả</dt><dd>{open.effect}</dd></>}
              {open.owners && <><dt>Người sở hữu</dt><dd>{open.owners.join(", ")}</dd></>}
              {open.chapter && <><dt>Xuất hiện</dt><dd>Chương {open.chapter}</dd></>}
              {open.aka && <><dt>Tên khác</dt><dd>{open.aka.join(" · ")}</dd></>}
            </dl>
            <h4>Công dụng</h4>
            <p className="gu-desc">{open.desc || <span className="muted">Chưa có mô tả — Cổ này mới có tên, chuyển và lưu phái.</span>}</p>
            <GuGameFacts id={open.id} />
            {open.src === "sog" ? (
              <>
                <a className="btn btn-block" href={guPageUrl(open)} target="_blank" rel="noreferrer">Xem đầy đủ trên Saga of Gu ↗</a>
                <small className="muted center gu-more">Chủ sở hữu, thức ăn, cách kích hoạt, chương xuất hiện, công thức luyện…</small>
              </>
            ) : (
              <a className="btn btn-block" href={guPageUrl(open)} target="_blank" rel="noreferrer">Xem danh sách trên wiki Cổ Tiên Lộ ↗</a>
            )}
            {idx >= 0 && list.length > 1 && (
              <div className="gu-nav">
                <button className="btn" onClick={() => go(-1)}>‹ Trước</button>
                <small className="muted">{idx + 1} / {list.length}</small>
                <button className="btn" onClick={() => go(1)}>Sau ›</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
