/**
 * Bảng tin gập / mở được: gom các thẻ thông tin hiện đè lên bản đồ (Tam Vương truyền thừa…) để người chơi đóng lại khi vướng.
 * Thẻ nào không có gì để hiện (trả null) thì bảng tự ẩn hẳn (CSS :has(:empty)). Nhớ trạng thái gập trên máy (không vào save).
 */
import { useState, type ReactNode } from "react";
import { UiIcon } from "../../art/uiIcons";

const KEY = "ccn-info-closed";

export default function InfoPanel({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== "1");
  const toggle = () => { localStorage.setItem(KEY, open ? "1" : "0"); setOpen(!open); };
  return (
    <section className={`xinfo${open ? " open" : ""}`} aria-label={title}>
      <button type="button" className="xinfo-head" aria-expanded={open} onClick={toggle}>
        <UiIcon name="hint" /><b>{title}</b><span>{open ? "Thu gọn ✕" : "Mở ▾"}</span>
      </button>
      <div className="xinfo-body" hidden={!open}>{children}</div>
    </section>
  );
}
