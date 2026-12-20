// Chiến lợi phẩm sau trận với thú: rơi ra một chỗ, người chơi chọn lấy món nào hoặc lấy hết (người chơi chốt 2026-12-20).
// Nguyên thạch vẫn vào túi ngay; vật phẩm, vật liệu, dã Cổ bắt được thì chờ chọn. Đang có đồ chờ chọn thì tự thám hiểm dừng lại.
import { GU_GAME, ITEMS } from "../data/guGame";
import { lootName } from "../data/exploreLoot";
import { newGu } from "./guSystem";
import type { LootDrop, Progress } from "./types";

export const hasLoot = (p: Progress) => !!p.lootDrop;

/** Thêm đồ rơi (đột biến p — bản sao trong hàm áp trận). Đồ chưa chọn của trận trước thì gộp chung */
export function dropLoot(p: Progress, from: string, add: { items?: Record<string, number>; materials?: Record<string, number>; gu?: string[] }) {
  const d: LootDrop = p.lootDrop ? { ...p.lootDrop, items: { ...p.lootDrop.items }, materials: { ...p.lootDrop.materials }, gu: [...p.lootDrop.gu] } : { from, items: {}, materials: {}, gu: [] };
  for (const [id, n] of Object.entries(add.items ?? {})) if (n > 0) d.items[id] = (d.items[id] ?? 0) + n;
  for (const [id, n] of Object.entries(add.materials ?? {})) if (n > 0) d.materials[id] = (d.materials[id] ?? 0) + n;
  d.gu.push(...(add.gu ?? []));
  if (!Object.keys(d.items).length && !Object.keys(d.materials).length && !d.gu.length) return;
  p.lootDrop = d;
}

/** Một dòng trong bảng chọn: key = "item:id" | "mat:id" | "gu:index" */
export interface LootLine { key: string; kind: "item" | "mat" | "gu"; id: string; qty: number; name: string }
export function lootLines(d: LootDrop): LootLine[] {
  return [
    ...Object.entries(d.items).map(([id, qty]) => ({ key: `item:${id}`, kind: "item" as const, id, qty, name: ITEMS[id]?.name ?? id })),
    ...Object.entries(d.materials).map(([id, qty]) => ({ key: `mat:${id}`, kind: "mat" as const, id, qty, name: lootName(id) })),
    ...d.gu.map((id, i) => ({ key: `gu:${i}`, kind: "gu" as const, id, qty: 1, name: `dã Cổ ${GU_GAME[id]?.name ?? id}` })),
  ];
}

/** Lấy các dòng đã chọn ("all" = lấy hết), phần còn lại bỏ lại. Trả Progress mới */
export function takeLoot(p: Progress, keys: string[] | "all"): Progress {
  const d = p.lootDrop;
  if (!d) return p;
  const lines = lootLines(d);
  const pick = keys === "all" ? lines : lines.filter((l) => keys.includes(l.key));
  const next: Progress = { ...p, items: { ...p.items }, materials: { ...p.materials }, gu: [...p.gu], lootDrop: null };
  for (const l of pick) {
    if (l.kind === "item") next.items[l.id] = (next.items[l.id] ?? 0) + l.qty;
    else if (l.kind === "mat") next.materials[l.id] = (next.materials[l.id] ?? 0) + l.qty;
    else next.gu.push(newGu(l.id, "hoang", p.rank));
  }
  const left = lines.length - pick.length;
  const text = pick.length ? `Nhặt ${pick.map((l) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ""}`).join(", ")}` : "Không nhặt gì";
  next.log = [`${d.from}: ${text}${left && pick.length ? `, bỏ lại ${left} món` : ""}.`, ...p.log].slice(0, 40);
  return next;
}
