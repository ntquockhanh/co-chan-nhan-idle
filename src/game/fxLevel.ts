/**
 * Mức hiệu ứng hình ảnh (bản đồ PixiJS, trận, không khiếu, luyện Cổ, giao diện). Là lựa chọn theo máy nên nằm ở localStorage, không vào save.
 * Chưa chọn thì tự chỉnh: bắt đầu ở Đầy đủ, máy chậm thì tự hạ (chỉ trong phiên). Đã tự tay chọn thì giữ đúng mức đó.
 */
import { debugNewFx } from "../debug/debugState";
import { createStore, useStore } from "./store";

export type FxLevel = "day-du" | "nhe" | "tat";
export const FX_NAME: Record<FxLevel, string> = { "day-du": "Đầy đủ", nhe: "Nhẹ", tat: "Tắt" };
const KEY = "ccn-hieu-ung";
/** Tự hạ một mức khi dưới ngần này hình / giây suốt ngần này lần đo liên tiếp, mỗi lần đo dài FX_WINDOW_MS (tự đặt, chờ chốt) */
export const FX_SLOW_FPS = 32, FX_SLOW_RUNS = 2, FX_WINDOW_MS = 3000;

export const parseLevel = (v: string | null): FxLevel | null => (v === "day-du" || v === "nhe" || v === "tat" ? v : null);
const stored = () => { try { return parseLevel(localStorage.getItem(KEY)); } catch { return null; } };
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** null = tự chỉnh theo máy */
export const fxChoice = createStore<FxLevel | null>(stored());
export const fxAuto = createStore<FxLevel>(calm() ? "tat" : "day-du");
export function chooseFx(v: FxLevel | null) {
  try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* chặn lưu trữ: chỉ giữ trong phiên */ }
  if (!v) fxAuto.set(calm() ? "tat" : "day-du");
  fxChoice.set(v);
}

/** Chưa mở công tắc duyệt (bảng debug) thì coi như tắt: người chơi vẫn thấy bản cũ */
export const fxResolve = (open: boolean, choice: FxLevel | null, auto: FxLevel): FxLevel => (open ? choice ?? auto : "tat");
export const lowerFx = (v: FxLevel): FxLevel => (v === "day-du" ? "nhe" : "tat");
/** Một lần đo xong: số lần chậm liên tiếp mới, và có hạ mức không */
export function fxJudge(slow: number, fps: number): { slow: number; lower: boolean } {
  const n = fps < FX_SLOW_FPS ? slow + 1 : 0;
  return n >= FX_SLOW_RUNS ? { slow: 0, lower: true } : { slow: n, lower: false };
}
export const useFx = (): FxLevel => fxResolve(useStore(debugNewFx), useStore(fxChoice), useStore(fxAuto));
