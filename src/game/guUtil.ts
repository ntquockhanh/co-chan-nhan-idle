/**
 * Hiệu quả của Cổ tiện ích tam chuyển (nhóm A–K, data/guTam.ts) đang có trong khiếu (đã luyện hóa).
 * Module nhẹ, không import guSystem / home để tránh vòng import.
 */
import { GU_GAME } from "../data/guGame";
import type { GuInstance, Progress } from "./types";

export interface GuUtil {
  vault: number;        // A: nguyên thạch giữ an toàn khi chết
  storage: number;      // B: chỗ chứa thêm ở nhà
  houseRegen: number;   // C: hồi khí huyết khi thám hiểm (tỉ lệ so với lúc nghỉ)
  stealth: number;      // D: giảm gặp thú mạnh hơn mình
  deduce: { speed: number; chance: number; uid: string; oneUse: boolean } | null; // F
  soulClue: number;     // J
  light: boolean;       // K
  scoutFind: number; scoutAvoid: number;
  brood: GuInstance[];  // G: Cổ mẹ kết quả
}

export function guUtil(p: Progress): GuUtil {
  const u: GuUtil = { vault: 0, storage: 0, houseRegen: 0, stealth: 0, deduce: null, soulClue: 0, light: false, scoutFind: 0, scoutAvoid: 0, brood: [] };
  const seen = new Set<string>(); // mỗi loài tính một lần
  for (const g of p.gu ?? []) {
    const x = g.refined ? GU_GAME[g.defId]?.util : undefined;
    if (!x) continue;
    if (x.brood) u.brood.push(g);
    if (x.deduce && (!u.deduce || (u.deduce.oneUse && !x.deduce.oneUse))) u.deduce = { ...x.deduce, uid: g.uid, oneUse: !!x.deduce.oneUse };
    if (seen.has(g.defId)) continue;
    seen.add(g.defId);
    u.vault += x.vault ?? 0;
    u.storage += x.storage ?? 0;
    u.houseRegen = Math.max(u.houseRegen, x.houseRegen ?? 0);
    u.stealth = Math.max(u.stealth, x.stealth ?? 0);
    u.soulClue = Math.max(u.soulClue, x.soulClue ?? 0);
    u.light ||= !!x.light;
    u.scoutFind = Math.max(u.scoutFind, x.scout?.find ?? 0);
    u.scoutAvoid = Math.max(u.scoutAvoid, x.scout?.avoid ?? 0);
  }
  return u;
}
