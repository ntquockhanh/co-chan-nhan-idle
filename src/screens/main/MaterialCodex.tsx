import { useEffect, useMemo, useState } from "react";
import CodexArt from "./CodexArt";
import {
  MATERIALS, MATERIAL_CAP_LABEL, MATERIAL_GROUPS, materialArtUrl, materialPageUrl,
  type MaterialCap, type MaterialDef, type MaterialGroup,
} from "../../data/materials";
import { PATHS } from "../../data/paths";
import { RANK_NAMES } from "../../data/gu";

/** Vật liệu phổ: tìm, lọc theo cấp / nhóm / lưu phái, xem chi tiết */

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const GROUP_COLOR: Record<MaterialGroup, string> = {
  "Thú": "#a0463a", "Thực vật": "#3f7a4a", "Khoáng thạch": "#6b665d", "Nước": "#2f5f9a", "Khí": "#3f8a86",
  "Đất & cát": "#9a6a2a", "Rượu & thức ăn": "#8c7236", "Hồn": "#7b4fa8", "Lửa": "#ad4336", "Băng tuyết": "#5f8fb0", "Khác": "#6e695e",
};
const CAP_ORDER: Record<MaterialCap, number> = { pham: 0, chua: 1, tien: 2 };
const CAP_COLOR: Record<MaterialCap, string> = { pham: "#4d6a5c", tien: "#7b4fa8", chua: "#6e695e" };

/** Màu lưu phái: lấy theo PATHS nếu trùng tên ("Thủy" ↔ "Thủy đạo") */
const pathColor = (p: string) => Object.values(PATHS).find((d) => d.name === `${p} đạo` || d.name === p)?.color ?? "var(--ink-2)";
const PATHS_USED = [...new Set(MATERIALS.flatMap((m) => m.paths))].sort((a, b) => a.localeCompare(b, "vi"));

const rankLabel = (r: number) => (r <= 5 ? RANK_NAMES[r] : ["", "", "", "", "", "", "Lục chuyển", "Thất chuyển", "Bát chuyển", "Cửu chuyển"][r]);
const glyphOf = (m: MaterialDef) => m.name.replace(/^(Máu|Xương|Mắt|Lông|Da|Vảy|Xác|Hồn|Trứng|Vỏ|Ngà|Sừng|Ruột|Phân|Cánh)\s+/i, "").split(" ")[0];

function MatArt({ m, big }: { m: MaterialDef; big?: boolean }) {
  return <CodexArt src={materialArtUrl(m)} alt={m.name} glyph={glyphOf(m)} color={GROUP_COLOR[m.group]} big={big} />;
}

export default function MaterialCodex() {
  const [q, setQ] = useState("");
  const [cap, setCap] = useState<MaterialCap | "">("");
  const [group, setGroup] = useState<MaterialGroup | "">("");
  const [path, setPath] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return MATERIALS.filter((m) =>
      (!cap || m.cap === cap) &&
      (!group || m.group === group) &&
      (!path || m.paths.includes(path)) &&
      (!nq || norm(m.name).includes(nq) || m.en.toLowerCase().includes(nq) || norm(m.desc).includes(nq)),
    ).sort((a, b) => CAP_ORDER[a.cap] - CAP_ORDER[b.cap] || a.rank - b.rank || a.name.localeCompare(b.name, "vi"));
  }, [q, cap, group, path]);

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

  return (
    <div className="gu-codex">
      <div className="card gu-filters">
        <input className="gu-search" type="search" placeholder="Tìm theo tên, tên gốc hoặc công dụng…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="segmented gu-ranks">
          {(["", "pham", "chua", "tien"] as const).map((c) => (
            <button key={c} className={cap === c ? "on" : ""} onClick={() => setCap(c)}>{c ? MATERIAL_CAP_LABEL[c] : "Tất cả"}</button>
          ))}
        </div>
        <div className="gu-selects">
          <select value={group} onChange={(e) => setGroup(e.target.value as MaterialGroup | "")} aria-label="Nhóm">
            <option value="">Mọi nhóm</option>
            {MATERIAL_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={path} onChange={(e) => setPath(e.target.value)} aria-label="Lưu phái">
            <option value="">Mọi lưu phái</option>
            {PATHS_USED.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <small className="muted">{list.length} / {MATERIALS.length} vật liệu</small>
      </div>

      {list.length === 0 && <p className="center muted">Không có vật liệu nào khớp bộ lọc.</p>}

      <div className="gu-grid">
        {list.map((m) => (
          <button key={m.id} className="gu-card" onClick={() => setOpenId(m.id)}>
            <MatArt m={m} />
            {m.rank > 0 && <span className="gu-rank" style={{ background: CAP_COLOR[m.cap], color: "#fff" }}>{m.rank}</span>}
            <b className="gu-name">{m.name}</b>
            <small className="gu-sub">{m.group}{m.paths.length ? ` · ${m.paths.join(", ")}` : ""}</small>
          </button>
        ))}
      </div>

      <p className="gu-credit muted">
        Dữ liệu và hình ảnh: <a href="https://sagaofgu.com/materials/" target="_blank" rel="noreferrer">Saga of Gu</a>. Phần lớn tên Hán Việt, nhóm và lưu phái là game tạm dịch / suy luận.
      </p>

      {open && (
        <div className="modal-backdrop gu-backdrop" onClick={() => setOpenId(null)}>
          <div className="modal gu-detail" role="dialog" aria-label={open.name} onClick={(e) => e.stopPropagation()}>
            <button className="gu-close" onClick={() => setOpenId(null)} aria-label="Đóng">✕</button>
            <MatArt m={open} big />
            <h3>{open.name}</h3>
            <p className="gu-en">{open.en}</p>
            <dl className="gu-facts">
              <dt>Cấp</dt>
              <dd><span style={{ color: CAP_COLOR[open.cap], fontWeight: 700 }}>{MATERIAL_CAP_LABEL[open.cap]}</span>
                {open.rank > 0 && <> · {rankLabel(open.rank)}</>}</dd>
              <dt>Nhóm</dt>
              <dd><span style={{ color: GROUP_COLOR[open.group], fontWeight: 700 }}>{open.group}</span></dd>
              <dt>Lưu phái</dt>
              <dd>
                {open.paths.length ? open.paths.map((p, i) => (
                  <span key={p}>{i > 0 && ", "}<span style={{ color: pathColor(p), fontWeight: 700 }}>{p}</span></span>
                )) : <span className="muted">Chưa rõ</span>}
              </dd>
            </dl>
            <h4>Công dụng / nguồn gốc</h4>
            <p className="gu-desc">{open.desc}</p>
            <a className="btn btn-block" href={materialPageUrl(open)} target="_blank" rel="noreferrer">
              Xem đầy đủ trên Saga of Gu ↗
            </a>
            <small className="muted center gu-more">Tên khác, nguồn gốc, chương xuất hiện…</small>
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
