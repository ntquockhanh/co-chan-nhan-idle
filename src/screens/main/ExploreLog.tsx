/**
 * Nhật ký đường đi: gom các dòng kết quả (gỡ bẫy, nhặt đồ, đánh thú…) vào một chỗ.
 * Thu gọn: chỉ dòng mới nhất; chạm để bung danh sách kèm giờ (giữ EXPLORE_LOG_MAX dòng, lưu theo save).
 */
import { useState } from "react";
import type { Progress } from "../../game/types";

const pad = (n: number) => String(n).padStart(2, "0");
/** Hôm nay: giờ:phút; ngày khác: thêm ngày/tháng */
function stamp(at: number, now = Date.now()) {
  const d = new Date(at), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === new Date(now).toDateString() ? hm : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${hm}`;
}

export default function ExploreLog({ p, onClose }: { p: Progress; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const list = p.exploreLog ?? [];
  if (onClose) {
    return (
      <section className="xinfo xlog-panel open" aria-label="Nhật ký đường đi">
        <div className="xinfo-body xlog-panel-body">
          {list.length === 0 ? (
            <p className="xlog-empty">Chưa có ghi chép đường đi nào.</p>
          ) : (
            <ol className="xlog-list">
              {list.map((e, i) => (
                <li key={`${e.at}-${i}`} className={`tone-${e.tone}`}>
                  <time>{stamp(e.at)}</time>
                  <i className="xlog-dot" aria-hidden="true" />
                  <div className="xlog-entry">
                    <b>{e.title}</b>
                    {e.text && <span>{e.text}</span>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    );
  }
  if (!list.length) return null;
  const [top] = list;
  return (
    <div className={`xlog ${open ? "is-open" : ""}`}>
      <button type="button" className="xlog-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <span className="xlog-one"><b>Nhật ký đường đi</b></span> : <>
          <time>{stamp(top.at)}</time>
          <span className="xlog-one"><b>{top.title}</b> {top.text}</span>
        </>}
        <span className="xlog-n" aria-label={`Nhật ký ${list.length} dòng`}>{list.length} {open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ol className="xlog-list">
          {list.map((e, i) => (
            <li key={`${e.at}-${i}`} className={`tone-${e.tone}`}>
              <time>{stamp(e.at)}</time>
              <span><b>{e.title}</b> {e.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
