import { useEffect, useMemo, useState } from "react";
import CodexArt from "./CodexArt";
import { MOVE_CODEX, type MoveCodexEntry } from "../../data/moveCodex";
import { MOVE_BY_ID } from "../../data/killerMoves";
import { GU_GAME } from "../../data/guGame";
import { guArtSrcs } from "../../data/art";
import { PATHS, type PathId } from "../../data/paths";
import { effectText } from "./KillerMovesCard";

/** Sát chiêu phổ: tìm, lọc theo nguồn / bậc / lưu phái, xem chi tiết */

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

type Filter = "" | "sog-pham" | "sog-chua" | "ctl" | "choi";
const FILTERS: [Filter, string][] = [["", "Tất cả"], ["sog-pham", "Phàm"], ["sog-chua", "Chưa ghi bậc"], ["ctl", "Ngoài nguyên tác"], ["choi", "Học được"]];
const PATHS_USED = [...new Set(MOVE_CODEX.flatMap((m) => m.paths))].sort((a, b) => PATHS[a].name.localeCompare(PATHS[b].name, "vi"));
const SRC_COLOR = { sog: "#7a1f12", ctl: "#6e695e" };

const pass = (m: MoveCodexEntry, f: Filter) =>
  !f || (f === "ctl" ? m.src === "ctl" : f === "choi" ? !!m.playable : m.src === "sog" && m.tier === (f === "sog-pham" ? "pham" : "chua"));

function MoveArt({ m, big }: { m: MoveCodexEntry; big?: boolean }) {
  const color = m.paths[0] ? PATHS[m.paths[0]].color : SRC_COLOR[m.src];
  const coreId = m.playable ? MOVE_BY_ID[m.playable]?.core : undefined;
  const src = coreId ? guArtSrcs(coreId, GU_GAME[coreId]?.path) : guArtSrcs(m.id, m.paths[0]);
  return <CodexArt src={src} alt={m.name} color={color} big={big} animated noGlyph />;
}

export default function MoveCodex() {
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filter>("");
  const [path, setPath] = useState<PathId | "">("");
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return MOVE_CODEX.filter((m) =>
      pass(m, f) && (!path || m.paths.includes(path)) &&
      (!nq || [m.name, m.en ?? "", m.desc ?? "", ...m.gu, ...(m.users ?? []), ...(m.aka ?? [])].some((s) => norm(s).includes(nq))),
    ).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }, [q, f, path]);

  const idx = openId ? list.findIndex((m) => m.id === openId) : -1;
  const open = idx >= 0 ? list[idx] : null;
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

  const play = open?.playable ? MOVE_BY_ID[open.playable] : undefined;

  return (
    <div className="gu-codex">
      <div className="card gu-filters">
        <input className="gu-search" type="search" placeholder="Tìm theo tên, Cổ thành phần, người dùng…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="segmented gu-ranks">
          {FILTERS.map(([k, label]) => (
            <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{label}</button>
          ))}
        </div>
        <div className="gu-selects">
          <select value={path} onChange={(e) => setPath(e.target.value as PathId | "")} aria-label="Lưu phái">
            <option value="">Mọi lưu phái</option>
            {PATHS_USED.map((p) => <option key={p} value={p}>{PATHS[p].name}</option>)}
          </select>
        </div>
        <small className="muted">{list.length} / {MOVE_CODEX.length} sát chiêu</small>
      </div>

      {list.length === 0 && <p className="center muted">Không có sát chiêu nào khớp bộ lọc.</p>}

      <div className="gu-grid">
        {list.map((m) => (
          <button key={m.id} className="gu-card" onClick={() => setOpenId(m.id)}>
            <MoveArt m={m} />
            {(m.rank ?? m.ctlRank) && <span className="gu-rank" style={{ background: SRC_COLOR.ctl, color: "#fff" }}>{m.rank ?? m.ctlRank}</span>}
            <b className="gu-name">{m.name}</b>
            <small className="gu-sub">
              {m.src === "sog" ? (m.tier === "pham" ? "Phàm" : "Chưa ghi bậc") : "Ngoài nguyên tác"}
              {m.paths[0] ? ` · ${PATHS[m.paths[0]].name}` : ""}{m.playable ? " · học được" : ""}
            </small>
          </button>
        ))}
      </div>


      {open && (
        <div className="modal-backdrop gu-backdrop" onClick={() => setOpenId(null)}>
          <div className="modal gu-detail" role="dialog" aria-label={open.name} onClick={(e) => e.stopPropagation()}>
            <button className="gu-close" onClick={() => setOpenId(null)} aria-label="Đóng">✕</button>
            <MoveArt m={open} big />
            <h3>{open.name}</h3>
            {open.en && <p className="gu-en">{open.en}</p>}
            <dl className="gu-facts">
              <dt>Nguồn</dt>
              <dd>{open.src === "sog" ? "Nguyên tác" : "Ngoài nguyên tác (chỉ lấy tên, bậc, Cổ thành phần)"}</dd>
              <dt>Bậc</dt>
              <dd>
                {open.src === "sog" ? (open.tier === "pham" ? "Phàm cấp" : <span className="muted">Trang không ghi</span>) : `Bậc ${open.rank ?? "?"}`}
                {open.ctlRank ? ` · tham khảo: bậc ${open.ctlRank}` : ""}
              </dd>
              <dt>Lưu phái</dt>
              <dd>
                {open.paths.length ? open.paths.map((p, i) => (
                  <span key={p}>{i > 0 && ", "}<span style={{ color: PATHS[p].color, fontWeight: 700 }}>{PATHS[p].name}</span></span>
                )) : <span className="muted">Chưa rõ</span>}
              </dd>
              {open.role && <><dt>Vai</dt><dd>{open.role}</dd></>}
              <dt>Cổ thành phần</dt>
              <dd>{open.gu.length ? open.gu.join(", ") : <span className="muted">Chưa rõ</span>}</dd>
              {open.ctlGu && <><dt>Thành phần tham khảo</dt><dd>{open.ctlGu.join(", ")}</dd></>}
              {open.users && <><dt>Người dùng</dt><dd>{open.users.join(", ")}</dd></>}
              {open.derived && <><dt>Gốc từ</dt><dd>{open.derived.join(", ")}</dd></>}
              {open.chapter && <><dt>Xuất hiện</dt><dd>Chương {open.chapter}</dd></>}
              {open.aka && <><dt>Tên khác</dt><dd>{open.aka.join(" · ")}</dd></>}
            </dl>
            {open.desc && <><h4>Công dụng</h4><p className="gu-desc">{open.desc}</p></>}
            {play && (
              <>
                <h4>Trong game</h4>
                <p className="gu-desc">
                  <b>{play.name}</b> — {play.desc}<br />
                  <small className="muted">{effectText(play.effect)} · hồi {play.cooldown} lượt · {play.deduceOnly ? "chỉ học bằng suy diễn" : "có chiêu thư"}</small>
                </p>
              </>
            )}
            {list.length > 1 && (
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
