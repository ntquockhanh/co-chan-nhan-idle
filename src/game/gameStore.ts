import { GU_GAME, ACADEMY_GIFT_STONES } from "../data/guGame";
import { newGu } from "./guSystem";
import { createStore } from "./store";
import { loadSave, writeSave, clearSave } from "./save";
import { newProgress, simulateOffline, type TickSummary } from "./progression";
import type { Character, Progress } from "./types";

export interface GameState {
  character: Character | null;
  progress: Progress | null;
  offline: { seconds: number; summary: TickSummary } | null; // báo cáo khi quay lại
}

function init(): GameState {
  const save = loadSave();
  if (!save) return { character: null, progress: null, offline: null };
  const elapsed = (Date.now() - save.lastSaved) / 1000;
  if (elapsed > 30) {
    const r = simulateOffline(save.character, save.progress, elapsed);
    return { character: save.character, progress: r.progress, offline: { seconds: r.seconds, summary: r.summary } };
  }
  return { character: save.character, progress: save.progress, offline: null };
}

export const game = createStore<GameState>(init());

/** Popup "cách tìm" cho vật phẩm đang thiếu */
export const itemHelp = createStore<{ kind: "item" | "mat" | "gu" | "recipe"; id: string } | null>(null);
/** Điều hướng tab từ bất kỳ đâu (vd. popup cách tìm → Giao dịch/Chợ) */
export type TradeSub = "cho" | "thuong-doan" | "dau-gia";
export const nav = createStore<{ tab: string; trade?: TradeSub; at: number } | null>(null);
export const goTo = (tab: string, trade?: TradeSub) => nav.set({ tab, trade, at: Date.now() });

/** Trận đấu đang diễn hoạt ảnh — hoãn thông báo tử vong tới khi xem xong */
export const combatAnimating = createStore(false);

export function persist() {
  const s = game.get();
  if (s.character && s.progress) {
    writeSave({ version: 1, character: s.character, progress: s.progress, lastSaved: Date.now() });
  }
}

/** Bắt đầu game: nhận Cổ chiến đấu (bản mệnh) từ học đường + nguyên thạch tặng */
export function startNewGame(c: Character, starterGu?: string) {
  const p = newProgress(c);
  if (starterGu) {
    const def = GU_GAME[starterGu];
    p.gu.push(newGu(starterGu, "hoc-duong", p.rank, true));
    p.items[def.food.item] = 12;
    p.nguyenThach += ACADEMY_GIFT_STONES;
    p.log.unshift(
      `Học đường trao ${def.name} làm bản mệnh Cổ, tặng ${ACADEMY_GIFT_STONES} khối nguyên thạch. Hãy luyện hóa nó ở tab Cổ trùng.`,
    );
  }
  game.set({ character: c, progress: p, offline: null });
  persist();
}

export function resetGame() {
  clearSave();
  game.set({ character: null, progress: null, offline: null });
}

export function updateProgress(fn: (c: Character, p: Progress) => Progress) {
  game.set((s) => (s.character && s.progress ? { ...s, progress: fn(s.character, s.progress) } : s));
}

export function dismissOffline() {
  game.set((s) => ({ ...s, offline: null }));
}
