/**
 * Phân cấp màu sắc mọi vật phẩm, vật liệu, Cổ trùng, Cổ phương theo 5 bậc chân nguyên phàm nhân trong nguyên tác Cổ Chân Nhân:
 *  - Bậc 1: Thanh Đồng (Thông dụng)
 *  - Bậc 2: Xích Thiết (Khá)
 *  - Bậc 3: Bạch Ngân (Hiếm)
 *  - Bậc 4: Hoàng Kim (Rất hiếm)
 *  - Bậc 5: Tử Tinh (Cực hiếm / Tiên tài)
 */
import { GU_GAME, ITEMS, RECIPES } from "./guGame";
import { LOOT_BY_ID } from "./exploreLoot";
import { moveOfBook } from "./killerMoves";
import { materialById } from "./materials";
import { ESSENCE_NAMES } from "./realms";
import type { GoodKind, Rarity } from "../game/trade";

export interface RarityMeta {
  tier: Rarity;
  essence: string; // Thanh Đồng · Xích Thiết · Bạch Ngân · Hoàng Kim · Tử Tinh
  label: string;   // Thông dụng · Khá · Hiếm · Rất hiếm · Cực hiếm
  color: string;   // màu viền / ấn sắc
  ink: string;     // màu chữ đọc rõ trên nền giấy tuyên
}

export const RARITY_TIERS: Record<Rarity, RarityMeta> = {
  1: { tier: 1, essence: ESSENCE_NAMES[0], label: "Thông dụng", color: "#2d6a5e", ink: "#24544a" },
  2: { tier: 2, essence: ESSENCE_NAMES[1], label: "Khá",        color: "#9a3b2c", ink: "#7c2c20" },
  3: { tier: 3, essence: ESSENCE_NAMES[2], label: "Hiếm",       color: "#7b8794", ink: "#4a5662" },
  4: { tier: 4, essence: ESSENCE_NAMES[3], label: "Rất hiếm",   color: "#b8871e", ink: "#7f5a0a" },
  5: { tier: 5, essence: ESSENCE_NAMES[4], label: "Cực hiếm",   color: "#6d3fa0", ink: "#51297d" },
};

const clampTier = (n: number): Rarity => (n <= 1 ? 1 : n >= 5 ? 5 : (Math.round(n) as Rarity));

const ITEM_TIER_OVERRIDE: Record<string, Rarity> = {
  "bi-phap-tron-4": 5,
  "bi-phap-tron-3": 4,
  "bi-phap-tron-2": 3,
  "tieu-loi-tho-dau": 3,
  "mat-tuu": 3,
  "kho-tuu": 3,
  "hong-mau-tuu": 3,
  "bach-coc-dich": 3,
  "ngoc-thach": 2,
  "hau-nhi-tuu": 2,
  "sinh-co-diep": 2,
  "thit-heo": 2,
  "mat-dung-dien-lang": 2,
};

/** Xác định bậc hiếm (1–5) của bất kỳ món đồ nào dựa theo chuyển, tiên/phàm nguyên tác và độ quý */
export function goodRarity(kind: GoodKind, id: string): Rarity {
  if (kind === "gu") {
    return clampTier(GU_GAME[id]?.rank ?? 1);
  }
  if (kind === "recipe") {
    const r = RECIPES.find((x) => x.id === id);
    const resRank = r ? GU_GAME[r.result]?.rank : undefined;
    return clampTier(resRank ?? 2);
  }
  if (kind === "item") {
    if (ITEM_TIER_OVERRIDE[id]) return ITEM_TIER_OVERRIDE[id];
    if (id.startsWith("chan-truyen-")) return 5;
    if (id.startsWith("mong-canh-")) return 4;
    const book = moveOfBook(id);
    if (book) return clampTier(book.minRank);
    const price = ITEMS[id]?.price ?? 1;
    if (price >= 2500) return 5;
    if (price >= 1000) return 4;
    if (price >= 15) return 3;
    if (price >= 5) return 2;
    return 1;
  }
  // mat: ưu tiên cấp tiên/chuyển ghi trong Vật liệu phổ (nguyên tác), sau đó tới giá trị nhặt được
  const m = materialById(id);
  if (m) {
    if (m.cap === "tien" || m.rank >= 6) return 5;
    if (m.rank >= 1) return clampTier(m.rank);
  }
  const v = LOOT_BY_ID[id]?.value ?? 1;
  if (v >= 14) return 5;
  if (v >= 9) return 4;
  if (v >= 6) return 3;
  if (v >= 3) return 2;
  return 1;
}

export const rarityMeta = (kind: GoodKind, id: string): RarityMeta => RARITY_TIERS[goodRarity(kind, id)];

let nameMapCache: Map<string, RarityMeta> | null = null;
let sortedNamesCache: [string, RarityMeta][] | null = null;
function getNameMap(): Map<string, RarityMeta> {
  if (nameMapCache) return nameMapCache;
  const map = new Map<string, RarityMeta>();
  const put = (name: string, meta: RarityMeta) => {
    const k = name.trim().toLowerCase();
    const prev = map.get(k);
    if (!prev || meta.tier > prev.tier) map.set(k, meta);
  };
  for (const id of Object.keys(ITEMS)) put(ITEMS[id].name, rarityMeta("item", id));
  for (const id of Object.keys(LOOT_BY_ID)) put(LOOT_BY_ID[id].name, rarityMeta("mat", id));
  for (const id of Object.keys(GU_GAME)) put(GU_GAME[id].name, rarityMeta("gu", id));
  for (const r of RECIPES) {
    const m = rarityMeta("recipe", r.id);
    put(r.name, m);
    put(`Cổ phương: ${r.name}`, m);
  }
  nameMapCache = map;
  sortedNamesCache = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
  return map;
}

/** Kiểm tra chuỗi có phải dòng nguyên thạch (vd "68 nguyên thạch", "+12 nguyên thạch", "◆68") */
export function isStoneText(text: string): boolean {
  return /nguyên thạch|◆\s*\d/i.test(text);
}

const isBoundary = (ch: string | undefined) => !ch || /[\s.,;:!?()\[\]•·×x+\-—/]/i.test(ch);

export interface NameHighlight {
  start: number;
  end: number;
  meta?: RarityMeta;
  stone?: boolean;
}

/** Tìm đúng vị trí tên vật phẩm / Cổ trùng / vật liệu / nguyên thạch trong một câu để chỉ tô màu đúng phần tên */
export function findItemNameSpan(text: string): NameHighlight | null {
  getNameMap();
  const lower = text.toLowerCase();
  for (const [k, meta] of sortedNamesCache!) {
    if (k.length < 2) continue;
    let from = 0;
    while (from < lower.length) {
      const idx = lower.indexOf(k, from);
      if (idx === -1) break;
      const before = idx > 0 ? lower[idx - 1] : undefined;
      const after = idx + k.length < lower.length ? lower[idx + k.length] : undefined;
      if (isBoundary(before) && isBoundary(after)) {
        return { start: idx, end: idx + k.length, meta };
      }
      from = idx + 1;
    }
  }
  const sm = /nguyên thạch/i.exec(text);
  if (sm) return { start: sm.index, end: sm.index + sm[0].length, stone: true };
  return null;
}

/** Tra phẩm cấp từ chuỗi hiển thị (vd "Ngọc thạch ×1", "bắt được dã Cổ Loa Toàn Cốt Thương Cổ") */
export function rarityByDisplayName(text: string): RarityMeta | null {
  return findItemNameSpan(text)?.meta ?? null;
}
