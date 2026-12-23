/**
 * Trạng thái công cụ test (DEV).
 * Bật khi: chạy `npm run dev`, hoặc link có `#debug`, hoặc localStorage "ccn-debug" = "1".
 * Bản build cho người chơi không có #debug → bảng công cụ không hiện.
 */
import { createStore } from "../game/store";
import type { Progress } from "../game/types";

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

/** DEV: "Mở hết vùng" đang bật thì giữ số cũ ở đây để tắt là trả lại (chỉ trong phiên) */
export const debugOpenAll = createStore<Pick<Progress, "visitedZones" | "rank" | "crack" | "chanNguyen" | "zoneTurns" | "stamina"> | null>(null);

/** DEV: bỏ hết sương trên bản đồ lớn (chỉ trong phiên, không vào save) */
export const debugNoFog = createStore<boolean>(false);

/** DEV: ép cảnh lang triều trên bản đồ (null = theo lịch thật), chỉ đổi hình vẽ; và ép ban ngày / ban đêm */
export const debugTideShow = createStore<"bao-dong" | "trieu" | "boss" | null>(null);
export const debugNight = createStore<"ngay" | "dem" | null>(null);
/** DEV: số thú giả thả thêm để thử tải, và ô đo khung hình */
export const debugPixiCrowd = createStore<number>(0);
export const debugMapFps = createStore<boolean>(false);

/** DEV: Cổ cao chuyển hơn chỉ tốn chân nguyên như Cổ cùng chuyển, để dùng thử được mọi Cổ. Nhớ qua lần tải lại trang */
const FREE_GU_KEY = "ccn-debug-free-gu";
export const debugFreeGu = createStore<boolean>(DEBUG_ENABLED && globalThis.localStorage?.getItem(FREE_GU_KEY) === "1");
export const setDebugFreeGu = (on: boolean) => { debugFreeGu.set(on); try { localStorage.setItem(FREE_GU_KEY, on ? "1" : "0"); } catch { /* trình duyệt chặn lưu: chỉ bật trong phiên này */ } };

/** DEV: lần đổi save kế tiếp không bật bảng "Luyện hóa thành công" (nút Sở hữu tất cả) */
export const debugSkipAwaken = { once: false };
