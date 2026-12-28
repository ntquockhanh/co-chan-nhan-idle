import { ACADEMY_GIFT_STONES } from "../data/guGame";
import { createStore } from "./store";
import { clearSave, dropOldSave, loadSave, writeSave } from "./save";
import { newProgress, simulateOffline, type TickSummary } from "./progression";
import type { Character, Progress } from "./types";
import type { NavPart } from "./activityPlace";

export interface GameState {
  character: Character | null;
  progress: Progress | null;
  offline: { seconds: number; away: number; summary: TickSummary } | null; // báo cáo khi quay lại (away: thời gian vắng thật)
}

/** Lần mở này vừa bỏ save của đợt chơi cũ (màn tiêu đề báo cho người chơi biết) */
export const wasReset = dropOldSave();

function init(): GameState {
  const save = loadSave();
  if (!save) return { character: null, progress: null, offline: null };
  const elapsed = (Date.now() - save.lastSaved) / 1000;
  if (elapsed > 30) {
    const r = simulateOffline(save.character, save.progress, elapsed);
    return { character: save.character, progress: r.progress, offline: { seconds: r.seconds, away: elapsed, summary: r.summary } };
  }
  return { character: save.character, progress: save.progress, offline: null };
}

export const game = createStore<GameState>(init());

/** Tăng mỗi lần thay cả ván (tải từ máy chủ): màn chính dựng lại từ đầu theo ván mới */
export const saveLoads = createStore(0);
/** Nạp lại từ save trên máy, đi đúng đường nâng cấp và tính vắng mặt như lúc mở game. false = không có save dùng được */
export function reloadSave(): boolean {
  dropOldSave();
  const s = init();
  game.set(s);
  saveLoads.set((n) => n + 1);
  return !!s.character;
}

/** Popup "cách tìm" cho vật phẩm đang thiếu */
export const itemHelp = createStore<{ kind: "item" | "mat" | "gu" | "recipe"; id: string } | null>(null);
/** Điều hướng tab từ bất kỳ đâu (vd. popup cách tìm → Giao dịch/Chợ) */
export const nav = createStore<{ tab: string; part?: NavPart; at: number } | null>(null);
export const goTo = (tab: string, part?: NavPart) => nav.set({ tab, part, at: Date.now() });

/** Thông báo nhanh (toast) xác nhận giao dịch mua / bán / đổi / đặt giá */
export interface ToastItem {
  id: number;
  text: string;
  items?: string[];
  tone?: "buy" | "sell" | "info" | "warn";
}
/** Hỏi lại trước mọi khoản chi nguyên thạch (người chơi chốt 2026-12-20): hiện hộp xác nhận, đồng ý mới chạy `onOk` */
export interface SpendAsk { cost: number; what: string; onOk: () => void }
export const spendAsk = createStore<SpendAsk | null>(null);
export function confirmSpend(cost: number, what: string, onOk: () => void) {
  spendAsk.set({ cost, what, onOk });
}
export const TOAST_MS = 4500;
export const toasts = createStore<ToastItem[]>([]);
let nextToastId = 1;
export function dismissToast(id: number) {
  toasts.set((list) => list.filter((t) => t.id !== id));
}
export function pushToast(text: string, tone: ToastItem["tone"] = "info", items?: string[]) {
  const id = nextToastId++;
  toasts.set((list) => [...list.slice(-3), { id, text, items, tone }]);
  setTimeout(() => {
    dismissToast(id);
  }, TOAST_MS);
}

export function persist() {
  const s = game.get();
  if (s.character && s.progress) {
    writeSave({ version: 1, character: s.character, progress: s.progress, lastSaved: Date.now() });
  }
}

/** Bắt đầu game: học đường tặng nguyên thạch; bản mệnh Cổ thì tự tới Kho gia tộc chọn (claimVital) */
export function startNewGame(c: Character) {
  const p = newProgress(c);
  p.nguyenThach += ACADEMY_GIFT_STONES;
  p.log.unshift(`Khai khiếu xong, học đường tặng ${ACADEMY_GIFT_STONES} khối nguyên thạch. Tới Gia tộc → Kho gia tộc chọn bản mệnh Cổ.`);
  game.set({ character: c, progress: p, offline: null });
  persist();
}

/** Đổi tên hiển thị; mã người chơi giữ theo tên lúc tạo */
export const renamed = (c: Character, name: string): Character => ({ ...c, firstName: c.firstName ?? c.name, name });
export function renameCharacter(name: string) {
  game.set((s) => (s.character ? { ...s, character: renamed(s.character, name) } : s));
  persist();
}

export function resetGame() {
  clearSave();
  game.set({ character: null, progress: null, offline: null });
}

export function updateProgress(fn: (c: Character, p: Progress) => Progress) {
  game.set((s) => (s.character && s.progress ? { ...s, progress: fn(s.character, s.progress) } : s));
}
