/** Hướng dẫn lần đầu (cảnh thoại / hướng dẫn tương tác): đánh dấu đã xem trong save — đi theo tài khoản. Hàm thuần. */
import type { Progress } from "./types";

export const hasSeenHelp = (p: Progress, id: string) => p.seenHelp.includes(id);

export function markHelpSeen(p: Progress, id: string): Progress {
  return p.seenHelp.includes(id) ? p : { ...p, seenHelp: [...p.seenHelp, id] };
}
