/** Hai ván lệch nhau: người chơi tự chọn, không chọn sẵn và không đóng bằng cách bấm ra ngoài (người chơi chốt 2026-12-27) */
import { chooseSave, cloud } from "../game/cloud";
import type { AskWhy, Brief } from "../game/cloudSync";
import { rankLabel } from "../data/realms";
import { useStore } from "../game/store";

const WHY: Record<AskWhy, string> = {
  "khac-may": "Ván trên máy này và ván trên máy chủ khác nhau. Chọn ván muốn chơi tiếp.",
  "khac-tai-khoan": "Ván trên máy này chưa thuộc tài khoản vừa đăng nhập. Chọn ván muốn dùng cho tài khoản này.",
  "da-xoa": "Nhân vật đã bị xoá ở máy khác. Bạn muốn giữ ván trên máy này hay xoá theo?",
};

function Side({ label, b, act, danger, busy, which }: { label: string; b: Brief | null; act: string; danger?: boolean; busy: boolean; which: "may" | "may-chu" }) {
  return (
    <div className="card sc-side">
      <h4>{label}</h4>
      {b ? <><b>{b.name}</b><span>{rankLabel(b.rank, b.stage)}</span><span>◆ {Math.floor(b.stones).toLocaleString("vi-VN")} nguyên thạch</span><span className="small muted">Lưu lúc {new Date(b.savedAt).toLocaleString("vi-VN")}</span></>
        : <span className="muted">Chưa có nhân vật</span>}
      <button type="button" className={`btn acc-btn${danger ? " btn-danger" : ""}`} disabled={busy} onClick={() => void chooseSave(which)}>{act}</button>
    </div>
  );
}

export default function SaveConflict() {
  const { ask, busy, err } = useStore(cloud);
  if (!ask) return null;
  return (
    <div className="modal-backdrop sc-back">
      <div className="modal sc-modal" role="alertdialog" aria-modal="true" aria-label="Chọn ván chơi">
        <h3>Chọn ván chơi</h3>
        <p className="small">{WHY[ask.why]}</p>
        <div className="sc-pair">
          <Side label="Máy này" b={ask.local} act="Giữ ván này" busy={busy} which="may" />
          <Side label="Máy chủ" b={ask.cloud} act={ask.cloud ? "Lấy ván này" : ask.why === "da-xoa" ? "Xoá theo" : "Tạo nhân vật mới"} danger={!ask.cloud} busy={busy} which="may-chu" />
        </div>
        <p className="small muted">Ván không chọn được cất một bản trên máy này.</p>
        {err && <p className="error" role="alert">{err}</p>}
      </div>
    </div>
  );
}
