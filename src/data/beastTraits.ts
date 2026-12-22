/**
 * Đặc tính dã thú (game tự đặt): lưu phái, đòn đặc trưng, loài (để Nô đạo Cổ nhận diện), thú vương.
 * Nguyên tác: thú vương dẫn đàn (bách thú vương, thiên thú vương…); Nô đạo Cổ theo loài và theo chuyển —
 * Nô Lang Cổ tam chuyển nô dịch được thiên lang vương, tứ chuyển nô dịch được vạn lang vương.
 */
import type { PathId } from "./paths";
import type { OnHit } from "./pathTraits";

export type Species = "lang" | "khuyen" | "tru" | "hung" | "dieu" | "xa" | "tho" | "huou" | "doi" | "thiem" | "giai" | "hau" | "nguu" | "ngac" | "hat" | "man" | "ma" | "bao" | "chuot";

export interface BeastTrait {
  species: Species;
  path: PathId | null;
  skill: string;           // tên đòn đặc trưng
  onHit?: OnHit;           // thay cho hiệu ứng mặc định của lưu phái (nếu muốn khác)
  crit?: number;
}

export const BEAST_TRAITS: Record<string, BeastTrait> = {
  "da-lang":        { species: "lang",  path: null,   skill: "Cắn xé" },
  "cho-hoang":      { species: "khuyen",path: null,   skill: "Cắn" },
  "heo-rung":       { species: "tru",   path: "luc",  skill: "Húc nanh sắt" },
  "tho-nui":        { species: "tho",   path: "phong",skill: "Đạp" },
  "huou-nui":       { species: "huou",  path: "phong",skill: "Húc sừng" },
  "doi-hang":       { species: "doi",   path: "am",   skill: "Sóng âm" },
  "ran-rung":       { species: "xa",    path: "doc",  skill: "Cắn độc" },
  "chim-ung":       { species: "dieu",  path: "phong",skill: "Bổ nhào", crit: 0.1 },
  "coc-dam":        { species: "thiem", path: "doc",  skill: "Phun độc" },
  "cua-dam":        { species: "giai",  path: "tho",  skill: "Kẹp càng" },
  "thach-hau":      { species: "hau",   path: "tho",  skill: "Ném đá" },
  "dien-lang":      { species: "lang",  path: "loi",  skill: "Điện nanh" },
  "dung-dien-lang": { species: "lang",  path: "loi",  skill: "Điện nanh" },
  "loi-quan-lang":  { species: "lang",  path: "loi",  skill: "Lôi quan" },
  "cuong-dien-lang":{ species: "lang",  path: "loi",  skill: "Cuồng lôi" },
  "gau-nui":        { species: "hung",  path: "luc",  skill: "Tát gấu" },
  "phi-hung":       { species: "hung",  path: "luc",  skill: "Vồ từ trên cao" },
  "tho-ma":         { species: "ma",    path: "tho",  skill: "Đá hậu" },
  "da-nguu":        { species: "nguu",  path: "luc",  skill: "Húc" },
  "ca-sau":         { species: "ngac",  path: "thuy", skill: "Đớp xoay" },
  "hong-cham-hat":  { species: "hat",   path: "doc",  skill: "Châm đỏ" },
  "loi-man":        { species: "man",   path: "loi",  skill: "Quật điện" },
  "da-tru-vuong":   { species: "tru",   path: "luc",  skill: "Xung phong" },
  "anh-bao":        { species: "bao",   path: "anh",  skill: "Vồ trong bóng", crit: 0.12 },
  // ── tứ chuyển: Tam Xoa sơn (tên loài theo wiki Cổ Tiên Lộ; ác khuyển: bầy chó trong đất truyền thừa Tam Vương — nguyên tác) ──
  "ac-khuyen":      { species: "khuyen",path: null,   skill: "Cắn xé" },
  "soi-gio":        { species: "lang",  path: "phong",skill: "Phong trảo" },
  "soi-rau-doc":    { species: "lang",  path: "doc",  skill: "Nanh độc" },
  "qua-anh":        { species: "dieu",  path: "anh",  skill: "Mổ trong bóng", crit: 0.12 },
  "dia-thu":        { species: "chuot", path: "tho",  skill: "Đào đất vồ" },
  // ── khuyển hoàng (chân truyền cột vàng) ──
  "ung-minh":       { species: "khuyen",path: null,   skill: "Hoàng khuyển vồ", crit: 0.1 },
  "ba-hoang":       { species: "khuyen",path: null,   skill: "Hoàng khuyển nghiền" },
};
export const beastTrait = (id: string): BeastTrait => BEAST_TRAITS[id] ?? { species: "lang", path: null, skill: "Vồ cắn" };

export const SPECIES_LABEL: Record<Species, string> = {
  lang: "sói", khuyen: "chó", tru: "heo", hung: "gấu", dieu: "chim", xa: "rắn", tho: "thỏ", huou: "hươu", doi: "dơi",
  thiem: "cóc", giai: "cua", hau: "khỉ", nguu: "trâu bò", ngac: "cá sấu", hat: "bọ cạp", man: "lươn", ma: "ngựa", bao: "báo", chuot: "chuột",
};

// ── Thú vương (xuất hiện ngẫu nhiên ở vùng nguy hiểm) ──
export const KING_CHANCE: Record<number, number> = { 1: 0, 2: 0.01, 3: 0.03 };
/** Thú vương từ tam chuyển trở lên: rơi Mắt Bách Thú Vương (vật liệu Cửu Nhãn Tửu Trùng) — game */
export const KING_EYE_CHANCE = 0.5; // theo độ nguy hiểm vùng, mỗi lần gặp dã thú
export const KING_MULT = { hp: 2.5, atk: 1.4, def: 1.3, reward: 3 };
/** Thú vương được tính như cao hơn nửa chuyển khi áp chế */
export const KING_SUPPRESS_HALF = true;
/** Mức nguy hiểm để vẽ hiệu ứng cảnh báo (bản đồ, thẻ gặp thú, trong trận): thú vương, hoặc hơn chuyển mình */
export type Danger = "vuong" | "manh";
export const dangerOf = (e: { king?: boolean; rank: number }, myRank: number): Danger | null => (e.king ? "vuong" : e.rank > myRank ? "manh" : null);
export const DANGER_LABEL: Record<Danger, string> = { vuong: "Thú vương", manh: "Mạnh hơn ta" };
export const kingName = (name: string) => (name.endsWith("Vương") ? `Thú vương · ${name}` : `${name} vương`);
