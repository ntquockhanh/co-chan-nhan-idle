/**
 * Ảnh dã thú (31 loài: toàn bộ ENEMIES trong combat/battle.ts — vẽ thủy mặc đồng bộ, hướng trái, tách nền trong suốt).
 * `w`: bề rộng hiển thị chuẩn theo nhân vật (px) · `fly`: bay lơ lửng thay vì đứng trên đất.
 */
import b_da_lang from "../assets/art/beasts/da-lang.png";
import b_heo_rung from "../assets/art/beasts/heo-rung.png";
import b_cho_hoang from "../assets/art/beasts/cho-hoang.png";
import b_tho_nui from "../assets/art/beasts/tho-nui.png";
import b_huou_nui from "../assets/art/beasts/huou-nui.png";
import b_doi_hang from "../assets/art/beasts/doi-hang.png";
import b_ran_rung from "../assets/art/beasts/ran-rung.png";
import b_chim_ung from "../assets/art/beasts/chim-ung.png";
import b_coc_dam from "../assets/art/beasts/coc-dam.png";
import b_cua_dam from "../assets/art/beasts/cua-dam.png";
import b_thach_hau from "../assets/art/beasts/thach-hau.png";
import b_dien_lang from "../assets/art/beasts/dien-lang.png";
import b_loi_quan_lang from "../assets/art/beasts/loi-quan-lang.png";
import b_dung_dien_lang from "../assets/art/beasts/dung-dien-lang.png";
import b_gau_nui from "../assets/art/beasts/gau-nui.png";
import b_tho_ma from "../assets/art/beasts/tho-ma.png";
import b_da_nguu from "../assets/art/beasts/da-nguu.png";
import b_ca_sau from "../assets/art/beasts/ca-sau.png";
import b_hong_cham_hat from "../assets/art/beasts/hong-cham-hat.png";
import b_loi_man from "../assets/art/beasts/loi-man.png";
import b_da_tru_vuong from "../assets/art/beasts/da-tru-vuong.png";
import b_cuong_dien_lang from "../assets/art/beasts/cuong-dien-lang.png";
import b_anh_bao from "../assets/art/beasts/anh-bao.png";
import b_ac_khuyen from "../assets/art/beasts/ac-khuyen.png";
import b_phi_hung from "../assets/art/beasts/phi-hung.png";
import b_soi_gio from "../assets/art/beasts/soi-gio.png";
import b_soi_rau_doc from "../assets/art/beasts/soi-rau-doc.png";
import b_qua_anh from "../assets/art/beasts/qua-anh.png";
import b_dia_thu from "../assets/art/beasts/dia-thu.png";
import b_ung_minh from "../assets/art/beasts/ung-minh.png";
import b_ba_hoang from "../assets/art/beasts/ba-hoang.png";

export interface BeastArt { src: string; w: number; fly?: boolean }

export const BEAST_ART: Record<string, BeastArt> = {
  "da-lang": { src: b_da_lang, w: 148 },
  "heo-rung": { src: b_heo_rung, w: 144 },
  "cho-hoang": { src: b_cho_hoang, w: 132 },
  "tho-nui": { src: b_tho_nui, w: 78 },
  "huou-nui": { src: b_huou_nui, w: 148 },
  "doi-hang": { src: b_doi_hang, w: 124, fly: true },
  "ran-rung": { src: b_ran_rung, w: 100 },
  "chim-ung": { src: b_chim_ung, w: 122, fly: true },
  "coc-dam": { src: b_coc_dam, w: 88 },
  "cua-dam": { src: b_cua_dam, w: 108 },
  "thach-hau": { src: b_thach_hau, w: 130 },
  "dien-lang": { src: b_dien_lang, w: 142 },
  "loi-quan-lang": { src: b_loi_quan_lang, w: 162 },
  "dung-dien-lang": { src: b_dung_dien_lang, w: 152 },
  "gau-nui": { src: b_gau_nui, w: 166 },
  "tho-ma": { src: b_tho_ma, w: 156 },
  "da-nguu": { src: b_da_nguu, w: 164 },
  "ca-sau": { src: b_ca_sau, w: 162 },
  "hong-cham-hat": { src: b_hong_cham_hat, w: 132 },
  "loi-man": { src: b_loi_man, w: 136, fly: true },
  "da-tru-vuong": { src: b_da_tru_vuong, w: 174 },
  "cuong-dien-lang": { src: b_cuong_dien_lang, w: 164 },
  "anh-bao": { src: b_anh_bao, w: 152 },
  "ac-khuyen": { src: b_ac_khuyen, w: 142 },
  "phi-hung": { src: b_phi_hung, w: 174, fly: true },
  "soi-gio": { src: b_soi_gio, w: 156 },
  "soi-rau-doc": { src: b_soi_rau_doc, w: 154 },
  "qua-anh": { src: b_qua_anh, w: 136, fly: true },
  "dia-thu": { src: b_dia_thu, w: 144 },
  "ung-minh": { src: b_ung_minh, w: 172 },
  "ba-hoang": { src: b_ba_hoang, w: 180 },
};
