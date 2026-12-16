/**
 * Thông báo chung toàn máy chủ (đọc từ bảng `announcements` trên Supabase).
 * Kiểm tra định kỳ mỗi 15 giây và ngay khi người chơi quay lại tab;
 * ghi nhớ các `id` đã xem trong localStorage để mỗi thông báo chỉ hiện 1 lần.
 */
import { SUPABASE_ENABLED, sbSelect } from "./supabase";

export interface Announcement {
  id: string | number;
  title: string;
  message: string;
  tone?: "info" | "buy" | "warn";
  created_at?: string;
}

const SEEN_KEY = "ccn-seen-ann-v1";
const POLL_MS = 15_000;

function getSeen(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

export function markAnnouncementSeen(id: string | number) {
  try {
    const s = getSeen();
    s.add(String(id));
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-50)));
  } catch {
    // Bỏ qua nếu đầy localStorage
  }
}

/** Theo dõi thông báo mới từ Supabase; gọi `onNew` cho từng thông báo chưa xem */
export function watchAnnouncements(onNew: (list: Announcement[]) => void): () => void {
  if (!SUPABASE_ENABLED) return () => {};
  let alive = true;

  const check = async () => {
    const rows = await sbSelect<Announcement>(
      "announcements",
      "select=id,title,message,tone,created_at&active=eq.true&order=created_at.desc&limit=5",
    );
    if (!alive || !rows) return;
    const seen = getSeen();
    const fresh = rows.filter((r) => r && r.id != null && !seen.has(String(r.id)));
    if (fresh.length > 0) onNew(fresh);
  };

  void check();
  const timer = window.setInterval(() => { if (!document.hidden) void check(); }, POLL_MS);
  const onVis = () => { if (!document.hidden) void check(); };
  document.addEventListener("visibilitychange", onVis);

  return () => {
    alive = false;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVis);
  };
}
