/**
 * Thư quà admin gửi cho một người chơi (bảng `gifts`, docs/supabase-admin.sql): cộng / trừ đồ, cho Cổ, đặt cảnh giới, đổi tư chất.
 * Game của người đó tự nhận rồi ghi id vào `giftsGot`, nên mỗi thư chỉ nhận một lần dù mất mạng hay đổi máy.
 */
import { GRADES } from "../data/aptitude";
import { GU_GAME, ITEMS } from "../data/guGame";
import { LOOT_BY_ID } from "../data/exploreLoot";
import { MATERIALS } from "../data/materials";
import { MAX_MORTAL_RANK, STAGES, rankLabel, wallRequired } from "../data/realms";
import { newGu } from "./guSystem";
import { capacityOf } from "./progression";
import type { Character, Progress } from "./types";

export interface AdminGift {
  stones?: number;                    // âm = trừ bớt, không xuống dưới 0
  items?: Record<string, number>;
  materials?: Record<string, number>;
  gu?: string[];                      // Cổ chưa luyện hóa
  rank?: number;
  stage?: number;
  aptitude?: number;                  // tư chất mới (%), đẳng suy ra từ số này
}
export interface GiftRow { id: number; gift: AdminGift; note: string; created_at: string }

/** Tên mọi vật liệu: vật liệu phổ + vật liệu rơi khi thám hiểm */
export const MAT_NAMES: Record<string, string> = Object.fromEntries([
  ...MATERIALS.map((m) => [m.id, m.name]), ...Object.values(LOOT_BY_ID).map((l) => [l.id, l.name]),
]);

const int = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : 0);
const signed = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n).toLocaleString("vi-VN")}`;

/** Tư chất thấp nhất / cao nhất đặt được: hai đầu bảng GRADES (Thập Tuyệt Thể chưa làm) */
export const APT_MIN = Math.min(...GRADES.map((g) => g.percentRange[0])), APT_MAX = Math.max(...GRADES.map((g) => g.percentRange[1]));
export const gradeOf = (percent: number) => GRADES.find((g) => percent >= g.percentRange[0] && percent <= g.percentRange[1])!;
const clampApt = (v: unknown) => Math.min(APT_MAX, Math.max(APT_MIN, int(v)));

/** Các dòng mô tả một thư quà (dùng cho cả game và trang admin) */
export function giftLines(g: AdminGift): string[] {
  const list = (bag: Record<string, number> | undefined, name: (id: string) => string | undefined) =>
    Object.entries(bag ?? {}).filter(([id, n]) => name(id) && int(n)).map(([id, n]) => `${name(id)} ${signed(int(n))}`);
  return [
    ...(int(g.stones) ? [`Nguyên thạch ${signed(int(g.stones))}`] : []),
    ...list(g.items, (id) => ITEMS[id]?.name),
    ...list(g.materials, (id) => MAT_NAMES[id]),
    ...(g.gu ?? []).filter((id) => GU_GAME[id]).map((id) => `${GU_GAME[id].name} (chưa luyện hóa)`),
    ...(g.rank ? [`Cảnh giới: ${rankLabel(clampRank(g.rank), clampStage(g.stage))}`] : []),
    ...(int(g.aptitude) ? [`Tư chất: ${gradeOf(clampApt(g.aptitude)).name} đẳng ${clampApt(g.aptitude)}%`] : []),
  ];
}
const clampRank = (v: unknown) => Math.min(MAX_MORTAL_RANK, Math.max(1, int(v)));
const clampStage = (v: unknown) => Math.min(STAGES.length - 1, Math.max(0, int(v)));

const add = (bag: Record<string, number>, more: Record<string, number> | undefined, known: (id: string) => unknown) => {
  const out = { ...bag };
  for (const [id, n] of Object.entries(more ?? {})) if (known(id) && int(n)) {
    out[id] = Math.max(0, (out[id] ?? 0) + int(n));
    if (!out[id]) delete out[id];
  }
  return out;
};

interface Hero { c: Character; p: Progress }

function applyOne({ c: old, p }: Hero, { id, gift: g, note }: GiftRow): Hero {
  const apt = int(g.aptitude) && clampApt(g.aptitude);
  const c = apt ? { ...old, aptitude: { grade: gradeOf(apt).id, percent: apt } } : old;
  const next: Progress = {
    ...p,
    giftsGot: [...p.giftsGot, id],
    nguyenThach: Math.max(0, p.nguyenThach + int(g.stones)),
    items: add(p.items, g.items, (x) => ITEMS[x]),
    materials: add(p.materials, g.materials, (x) => MAT_NAMES[x]),
    gu: [...p.gu, ...(g.gu ?? []).filter((x) => GU_GAME[x]).map((x) => newGu(x, "mua", p.rank))],
    log: [`Thư của quản trị${note ? `: ${note}` : ""} (${giftLines(g).join(", ") || "không có quà"}).`, ...p.log].slice(0, 40),
  };
  if (g.rank) {
    const rank = clampRank(g.rank), stage = clampStage(g.stage);
    Object.assign(next, { rank, stage, crack: 0, tuVi: Math.min(next.tuVi, wallRequired(rank, stage)) });
  }
  if (g.rank || apt) next.chanNguyen = Math.min(next.chanNguyen, capacityOf(c, next));
  return { c, p: next };
}

/** Nhận mọi thư chưa nhận. Thư gửi trước khi tạo nhân vật này (đã xoá, chơi lại) thì bỏ qua */
export function takeGifts(c: Character, p: Progress, rows: GiftRow[]): Hero & { got: GiftRow[] } {
  const got = rows.filter((r) => !p.giftsGot.includes(r.id) && Date.parse(r.created_at) >= c.createdAt).sort((a, b) => a.id - b.id);
  return { ...got.reduce(applyOne, { c, p }), got };
}
