/**
 * Hình cho hoạt ảnh thám hiểm.
 *  - EVENT_GLYPH: chữ ấn tạm (vẽ bằng code) cho từng sự kiện.
 *  - EVENT_ART: tranh minh hoạ sự kiện (ev-*.jpg, 1024×1024) — khi có ảnh, thêm import vào đây,
 *    bong bóng sự kiện sẽ tự dùng tranh thay cho chữ ấn.
 *  - ZONE_STRIP: dải nền vùng (vung-*.jpg, 1536×512, lặp ngang) — khi có, cảnh dùng dải này thay cho ảnh bản đồ.
 */
import ev_yen_binh from "../assets/art/events/ev-yen-binh.webp";
import ev_nhat_vat_lieu from "../assets/art/events/ev-nhat-vat-lieu.webp";
import ev_hai_luom from "../assets/art/events/ev-hai-luom.webp";
import ev_truot_doc from "../assets/art/events/ev-truot-doc.webp";
import ev_mua_rung from "../assets/art/events/ev-mua-rung.webp";
import ev_da_thu from "../assets/art/events/ev-da-thu.webp";
import ev_bui_sinh_co from "../assets/art/events/ev-bui-sinh-co.webp";
import ev_tui_nguyen_thach from "../assets/art/events/ev-tui-nguyen-thach.webp";
import ev_thi_the_co_su from "../assets/art/events/ev-thi-the-co-su.webp";
import ev_co_hoang from "../assets/art/events/ev-co-hoang.webp";
import ev_ran_doc from "../assets/art/events/ev-ran-doc.webp";
import ev_to_ong from "../assets/art/events/ev-to-ong.webp";
import ev_hang_toi from "../assets/art/events/ev-hang-toi.webp";
import ev_thuong_nhan from "../assets/art/events/ev-thuong-nhan.webp";
import ev_dong_toc from "../assets/art/events/ev-dong-toc.webp";
import ev_ruou_khi from "../assets/art/events/ev-ruou-khi.webp";
import ev_tan_tu from "../assets/art/events/ev-tan-tu.webp";
import st_ven_trai from "../assets/art/strips/vung-ven-trai.webp";
import st_rung_truc from "../assets/art/strips/vung-rung-truc.webp";
import st_thac_nuoc from "../assets/art/strips/vung-thac-nuoc.webp";
import st_vach_hau from "../assets/art/strips/vung-vach-hau.webp";
import st_khe_da from "../assets/art/strips/vung-khe-da.webp";
import st_dinh_nui from "../assets/art/strips/vung-dinh-nui.webp";
import st_lang_coc from "../assets/art/strips/vung-lang-coc.webp";
import type { UiIconName } from "../art/uiIcons";

export const EVENT_GLYPH: Record<string, string> = {
  "yen-binh": "安", "nhat-vat-lieu": "拾", "hai-luom": "採", "bui-sinh-co": "生", "tui-nguyen-thach": "石",
  "thi-the-co-su": "骨", "co-hoang": "蠱", "truot-doc": "滑", "mua-rung": "雨", "ran-doc": "蛇",
  "da-thu": "獸", "to-ong": "蜂", "hang-toi": "洞", "thuong-nhan": "商", "dong-toc": "族", "ruou-khi": "酒", "tan-tu": "修",
};

/** Icon cho nút lựa chọn của sự kiện (thay cho chữ dài; tên icon trong art/uiIcons.tsx) */
export const CHOICE_ICON: Record<string, UiIconName> = {
  danh: "fight", "danh-tay": "manual", "thu-phuc": "tame", chay: "flee", lay: "take", mua: "buy", nop: "give", trom: "steal", vao: "enter", giup: "help",
  "bo-qua": "leave", "bo-di": "leave", "mac-ke": "leave", "di-tiep": "leave", "tu-choi": "leave",
};

export const EVENT_ART: Record<string, string> = {
  "yen-binh": ev_yen_binh,
  "nhat-vat-lieu": ev_nhat_vat_lieu,
  "hai-luom": ev_hai_luom,
  "truot-doc": ev_truot_doc,
  "mua-rung": ev_mua_rung,
  "da-thu": ev_da_thu,
  "bui-sinh-co": ev_bui_sinh_co,
  "tui-nguyen-thach": ev_tui_nguyen_thach,
  "thi-the-co-su": ev_thi_the_co_su,
  "co-hoang": ev_co_hoang,
  "ran-doc": ev_ran_doc,
  "to-ong": ev_to_ong,
  "hang-toi": ev_hang_toi,
  "thuong-nhan": ev_thuong_nhan,
  "dong-toc": ev_dong_toc,
  "ruou-khi": ev_ruou_khi,
  "tan-tu": ev_tan_tu,
};

/** dải nền đã làm liền mép (904×338): lặp ngang khi đi */
export const ZONE_STRIP: Record<string, string> = {
  "tms-ven-trai": st_ven_trai,
  "tms-rung-truc": st_rung_truc,
  "tms-thac-nuoc": st_thac_nuoc,
  "tms-vach-hau": st_vach_hau,
  "tms-khe-da": st_khe_da,
  "tms-dinh-nui": st_dinh_nui,
  "tms-lang-coc": st_lang_coc,
};
export const STRIP_RATIO = 904 / 338;
/** vùng tối: thêm quầng sáng quanh nhân vật */
export const DARK_ZONES = new Set(["tms-khe-da", "tms-lang-coc"]);
