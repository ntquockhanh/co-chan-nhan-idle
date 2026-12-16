/**
 * Sổ ghi nhận người chơi đã bấm vào 6 mỹ nữ trong Khách điếm.
 * - Khi có Supabase (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`): đồng bộ trực tiếp bảng `inn_logs` giữa mọi người chơi.
 * - Khi chưa cấu hình Supabase: tự lui về `worldStore()` (kho chung hoặc localStorage cục bộ).
 */
import type { Character, Progress } from "./types";
import { SUPABASE_ENABLED, sbInsert, sbSelect } from "./supabase";
import { playerTag, worldStore } from "./worldStore";

export type InnAction = "xem" | "ven-man" | "nha-gian" | "nap-vip";

export interface InnClickEntry {
  who: string;      // tên nhân vật
  tag: string;      // định danh nhân vật#máy
  rank: number;     // chuyển của nhân vật
  beauty: string;   // tên mỹ nữ đã bấm
  action: InnAction;
  at: number;       // timestamp ms
}

interface SbInnRow {
  who: string;
  tag: string;
  rank: number;
  beauty: string;
  action: InnAction;
  created_at: string;
}

const COL = "inn-logs";
const DOC_ID = "beauties";
const MAX_LOGS = 120;
const SB_POLL_MS = 6_000;

export const INN_ACTION_LABEL: Record<InnAction, string> = {
  xem: "ghé nhìn",
  "ven-man": "đòi vén màn",
  "nha-gian": "bị bắt quả tang mở Nhã Gian VIP với",
  "nap-vip": "cố bấm nạp ◆ 999.999.999 vì",
};

const listeners = new Set<() => void>();

/** Ghi một lượt bấm vào sổ khách (an toàn, không chặn UI) */
export async function recordInnClick(c: Character, p: Progress, beauty: string, action: InnAction): Promise<void> {
  if (SUPABASE_ENABLED) {
    const ok = await sbInsert("inn_logs", {
      who: c.name.slice(0, 40),
      tag: playerTag(c.name).slice(0, 60),
      rank: p.rank,
      beauty: beauty.slice(0, 40),
      action,
    });
    if (ok) {
      listeners.forEach((fn) => fn());
      return;
    }
  }
  try {
    const store = await worldStore();
    const entry: InnClickEntry = {
      who: c.name,
      tag: playerTag(c.name),
      rank: p.rank,
      beauty,
      action,
      at: Date.now(),
    };
    await store.mutate(COL, DOC_ID, (prev) => {
      const list = Array.isArray(prev?.entries) ? (prev.entries as InnClickEntry[]) : [];
      return { entries: [entry, ...list].slice(0, MAX_LOGS) };
    });
  } catch {
    // Bỏ qua nếu kho bận / offline
  }
}

/** Theo dõi sổ khách theo thời gian thực; trả hàm hủy */
export function watchInnLogs(cb: (entries: InnClickEntry[], isShared: boolean) => void): () => void {
  if (SUPABASE_ENABLED) {
    let alive = true;
    const pull = async () => {
      const rows = await sbSelect<SbInnRow>(
        "inn_logs",
        `select=who,tag,rank,beauty,action,created_at&order=created_at.desc&limit=${MAX_LOGS}`,
      );
      if (!alive || !rows) return;
      cb(
        rows.map((r) => ({
          who: r.who,
          tag: r.tag,
          rank: Number(r.rank) || 1,
          beauty: r.beauty,
          action: r.action,
          at: Date.parse(r.created_at) || Date.now(),
        })),
        true,
      );
    };
    void pull();
    listeners.add(pull);
    const timer = window.setInterval(() => { if (!document.hidden) void pull(); }, SB_POLL_MS);
    return () => {
      alive = false;
      listeners.delete(pull);
      window.clearInterval(timer);
    };
  }

  let stop = () => {};
  let alive = true;
  void worldStore().then((store) => {
    if (!alive) return;
    const isShared = store.kind === "chung";
    stop = store.watch(COL, DOC_ID, (doc) => {
      const list = Array.isArray(doc?.entries) ? (doc.entries as InnClickEntry[]) : [];
      cb(list, isShared);
    });
  });
  return () => {
    alive = false;
    stop();
  };
}
