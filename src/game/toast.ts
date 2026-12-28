/**
 * Luật của thông báo nổi (người chơi chốt 2026-12-28: không hiện quá nhiều): cái trùng thì gộp, mỗi lúc chỉ vài cái, câu ngắn thì tắt sớm.
 * Hàm thuần; kho và nút gọi nằm ở gameStore.ts, phần vẽ ở screens/ToastStack.tsx.
 */
export interface ToastItem {
  id: number;
  text: string;
  items?: string[];
  tone?: "buy" | "sell" | "info" | "warn";
}

/** Số thông báo hiện cùng lúc (TỰ ĐẶT) */
export const TOAST_MAX = 2;
/** Hiện bao lâu, theo thời gian đọc: `base` + `perChar` mỗi chữ cái, trong khoảng `min`–`max` (mili giây, TỰ ĐẶT) */
export const TOAST_READ = { base: 1000, perChar: 45, min: 2400, max: 5000 };

/** Tách "Tiêu đề — a, b, c" hoặc "Tiêu đề: a, b, c" thành tiêu đề và từng món phía sau; có sẵn danh sách kèm theo thì dùng danh sách đó */
export function toastParts({ text, items }: ToastItem): { title: string; more: string[] } {
  if (items?.length) return { title: text, more: items };
  const m = text.match(/^(.{2,40}?)(?: — |: )(.+)$/);
  return m ? { title: m[1], more: m[2].replace(/\.$/, "").split(/,\s+/) } : { title: text, more: [] };
}

export function toastMs(t: ToastItem) {
  const chars = t.text.length + (t.items ?? []).join(", ").length;
  return Math.min(TOAST_READ.max, Math.max(TOAST_READ.min, TOAST_READ.base + chars * TOAST_READ.perChar));
}

const same = (a: ToastItem, b: ToastItem) => a.text === b.text && a.items?.join() === b.items?.join();
/** Thêm một thông báo (bất biến): câu đang hiện y hệt thì thay bằng câu mới, quá nhiều thì bỏ câu cũ nhất */
export const addToast = (list: ToastItem[], t: ToastItem) => [...list.filter((x) => !same(x, t)), t].slice(-TOAST_MAX);
