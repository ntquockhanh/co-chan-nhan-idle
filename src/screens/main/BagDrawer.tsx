/**
 * Ngăn kéo túi đồ trượt từ cạnh phải màn hình (dùng chung cho bản đồ lớn và trong Nhà).
 */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { Progress } from "../../game/types";
import { UiIcon } from "../../art/uiIcons";
import BagCard from "./BagCard";

export default function BagDrawer({ p, onClose }: { p: Progress; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="xbag-backdrop" onClick={onClose}>
      <aside className="xbag-panel" role="dialog" aria-modal="true" aria-label="Túi đồ" onClick={(e) => e.stopPropagation()}>
        <div className="xbag-head">
          <span className="xbag-title"><UiIcon name="bag" /><b>Túi đồ</b></span>
          <button type="button" className="xpick-x" aria-label="Đóng túi" onClick={onClose}>✕</button>
        </div>
        <div className="xbag-body">
          <BagCard p={p} />
        </div>
      </aside>
    </div>,
    document.body,
  );
}
