/**
 * Ảnh dã thú (ChatGPT tạo theo prompt TH-xx; đã khử viền / lớp mờ, cắt sát, cạnh dài 360px, webp trong suốt).
 * `w`: bề rộng hiển thị trong cảnh thám hiểm (px, cảnh cao 200px) · `fly`: bay lơ lửng thay vì đứng trên đất.
 * Thú chưa có ảnh dùng hình vẽ bằng code (art/ink.ts beastParts).
 */
import b_da_lang from "../assets/art/beasts/da-lang.webp";
import b_heo_rung from "../assets/art/beasts/heo-rung.webp";
import b_cho_hoang from "../assets/art/beasts/cho-hoang.webp";
import b_tho_nui from "../assets/art/beasts/tho-nui.webp";
import b_huou_nui from "../assets/art/beasts/huou-nui.webp";
import b_doi_hang from "../assets/art/beasts/doi-hang.webp";
import b_ran_rung from "../assets/art/beasts/ran-rung.webp";
import b_chim_ung from "../assets/art/beasts/chim-ung.webp";
import b_coc_dam from "../assets/art/beasts/coc-dam.webp";
import b_cua_dam from "../assets/art/beasts/cua-dam.webp";
import b_thach_hau from "../assets/art/beasts/thach-hau.webp";
import b_dien_lang from "../assets/art/beasts/dien-lang.webp";

export interface BeastArt { src: string; w: number; fly?: boolean }

export const BEAST_ART: Record<string, BeastArt> = {
  "da-lang": { src: b_da_lang, w: 150 },
  "heo-rung": { src: b_heo_rung, w: 140 },
  "cho-hoang": { src: b_cho_hoang, w: 135 },
  "tho-nui": { src: b_tho_nui, w: 72 },
  "huou-nui": { src: b_huou_nui, w: 150 },
  "doi-hang": { src: b_doi_hang, w: 125, fly: true },
  "ran-rung": { src: b_ran_rung, w: 88 },
  "chim-ung": { src: b_chim_ung, w: 108, fly: true },
  "coc-dam": { src: b_coc_dam, w: 82 },
  "cua-dam": { src: b_cua_dam, w: 100 },
  "thach-hau": { src: b_thach_hau, w: 124 },
  "dien-lang": { src: b_dien_lang, w: 132 },
};
