import { useEffect, useState } from "react";
import { markAnnouncementSeen, watchAnnouncements, type Announcement } from "../game/announcements";

/** Khung hiển thị thông báo chung toàn máy chủ (từ Supabase `announcements`) */
export default function AnnouncementDock() {
  const [queue, setQueue] = useState<Announcement[]>([]);

  useEffect(() => watchAnnouncements((fresh) => {
    setQueue((prev) => {
      const ids = new Set(prev.map((x) => String(x.id)));
      const next = [...prev];
      for (const a of fresh) {
        if (!ids.has(String(a.id))) next.push(a);
      }
      return next;
    });
  }), []);

  if (queue.length === 0) return null;
  const cur = queue[0];
  const tone = cur.tone ?? "info";

  const dismiss = () => {
    markAnnouncementSeen(cur.id);
    setQueue((prev) => prev.slice(1));
  };

  return (
    <div className="ann-dock" role="alert" aria-live="polite">
      <div className={`ann-card t-${tone}`}>
        <span className="ann-seal" aria-hidden="true">告</span>
        <div className="ann-body">
          <b>{cur.title}</b>
          <p>{cur.message}</p>
        </div>
        <button type="button" className="btn btn-sm ann-close" onClick={dismiss}>
          Đã rõ
        </button>
      </div>
    </div>
  );
}
