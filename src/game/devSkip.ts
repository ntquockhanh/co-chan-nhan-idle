/**
 * Bỏ qua đăng nhập khi chạy thử trên máy (`npm run dev`). Bản build không bao giờ bật được, kể cả tự ghi cờ vào localStorage.
 * Lúc bỏ qua thì dùng ván lưu riêng (game/save.ts) và không nối máy chủ, để nhân vật thử không ghi đè nhân vật của tài khoản.
 */
const FLAG = "ccn-dev-skip";
export const DEV = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
export const DEV_SKIP = DEV && (() => { try { return localStorage.getItem(FLAG) === "1"; } catch { return false; } })();

/** Đổi chế độ rồi tải lại trang (ván lưu chọn lúc mở trang) */
export function setDevSkip(on: boolean) {
  if (on) localStorage.setItem(FLAG, "1"); else localStorage.removeItem(FLAG);
  location.reload();
}
