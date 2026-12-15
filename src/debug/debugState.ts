/**
 * Trạng thái công cụ test (DEV).
 * Bật khi: chạy `npm run dev`, hoặc link có `#debug`, hoặc localStorage "ccn-debug" = "1".
 * Bản build cho người chơi không có #debug → bảng công cụ không hiện.
 */
import { createStore } from "../game/store";

function detect(): boolean {
  try {
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) return true;
    if (location.hash === "#debug") return true;
    return localStorage.getItem("ccn-debug") === "1";
  } catch {
    return false;
  }
}

export const DEBUG_ENABLED = detect();

/** Hệ số tua thời gian của vòng lặp game (1 = bình thường) */
export const debugSpeed = createStore<number>(1);

/** DEV: lúc bắt đầu chạy thử đoàn ngựa thương đoàn trên bản đồ (null = theo giờ thật) */
export const debugCaravan = createStore<number | null>(null);
/** DEV: chạy thử cả quãng đường thương đoàn (20 phút thật) gói trong 40 giây, mỗi khúc đi 4 giây */
export const CARAVAN_PREVIEW_MS = 40_000;
export const CARAVAN_PREVIEW_MOVE_MS = 4_000;

/** DEV: bỏ hết sương trên bản đồ lớn (chỉ trong phiên, không vào save) */
export const debugNoFog = createStore<boolean>(false);

/** DEV: lần đổi save kế tiếp không bật bảng "Luyện hóa thành công" (nút Sở hữu tất cả) */
export const debugSkipAwaken = { once: false };
