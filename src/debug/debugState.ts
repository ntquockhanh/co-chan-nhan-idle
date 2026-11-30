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
