/**
 * Vùng thám hiểm lân cận: mỗi khu vực (Thanh Mao Sơn, hoặc vực của phe chưa có khu riêng) có vài vùng nhỏ.
 * Mỗi vùng có bảng rơi vật liệu, đồ hái lượm, dã thú, Cổ hoang và hệ số sự kiện riêng.
 *  - src "nguyen-tac": địa danh / sinh vật có trong nguyên tác; "tu-che": game tự đặt.
 *  - danger 1–3: ảnh hưởng tần suất gặp dã thú và tai nạn; stamina: thể lực mỗi lượt.
 * Tỉ lệ, chỉ số là game tự đặt.
 */
import type { Character } from "../game/types";
import { areaOfFaction } from "./localAreas";
import { GU_GAME } from "./guGame";
import type { PathId } from "./paths";
import { WORLD_SITES, type SiteTerrain } from "./worldSites";
import type { RegionId } from "./regions";

/** Cổ tam chuyển hoang (sinh theo khuôn) thuộc các lưu phái này — dùng cho vùng đường thương đội */
const tamWild = (...paths: PathId[]) => Object.values(GU_GAME).filter((g) => g.rank === 3 && g.path && paths.includes(g.path) && !g.util?.brood).map((g) => g.id);


export interface ExploreZone {
  id: string;
  name: string;
  desc: string;
  src: "nguyen-tac" | "tu-che";
  minRank: number;
  danger: 1 | 2 | 3;
  stamina: number;
  /** id vật liệu (exploreLoot) → trọng số */
  gather: Record<string, number>;
  /** id đồ ăn (ITEMS) → trọng số */
  forage: Record<string, number>;
  /** id dã thú (ENEMIES) → trọng số */
  beasts: Record<string, number>;
  wildGu: string[];
  /** id sự kiện → hệ số nhân trọng số (0 = không xảy ra) */
  events?: Record<string, number>;
  /** vị trí trên bản đồ khu vực (0–1 theo chiều ngang/dọc ảnh zoneMaps, hoặc sơ đồ SVG khi chưa có ảnh) */
  pos: [number, number];
  /** "diem": địa điểm lớn (nguyên tác), ra vào tự do · "duong": đường farm nối hai điểm, phải đi đủ `cross` lượt mới ra đầu bên kia */
  kind: "diem" | "duong";
  /** số lượt phải đi trong đường này mới sang được đầu bên kia (người chơi chốt khoảng 10–15) */
  cross?: number;
}

/** Số lượt vượt một đường farm theo độ dài (người chơi chốt 10–15 lượt; chia ba mức là game đặt) */
export const CROSS_TURNS = { ngan: 10, vua: 12, dai: 15 } as const;

const Z = (z: Omit<ExploreZone, "stamina" | "kind"> & { stamina?: number; kind?: ExploreZone["kind"] }): ExploreZone => ({ stamina: [10, 12, 15][z.danger - 1], kind: "diem", ...z });
/** Đường farm (tự chế được): vượt hết `cross` lượt mới ra đầu bên kia */
const D = (cross: number, z: Omit<ExploreZone, "stamina" | "kind" | "cross"> & { stamina?: number }): ExploreZone => Z({ ...z, kind: "duong", cross });
const { ngan, vua, dai } = CROSS_TURNS;

/** Sự kiện chỉ hợp vùng có khỉ / ong */
const NO_MONKEY = { "ruou-khi": 0.2 };

export const EXPLORE_ZONES: Record<string, ExploreZone[]> = {
  // ── Thanh Mao Sơn (Cổ Nguyệt · Hùng · Bạch) ──
  "thanh-mao-son": [
    Z({ id: "tms-ven-trai", name: "Cổng sơn trại", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.44, 0.82],
      desc: "Cổng trại và ruộng nguyệt lan quanh sơn trại trên Thanh Mao sơn. Yên bình, hay gặp đồng tộc.",
      gather: { "intimate-grass": 10, "thao-duoc": 8, "young-autumn-grass": 6, "ginseng-roots": 1.5, "charcoal-stones": 2 },
      forage: { "nguyet-lan": 5, "qua-dai": 3, "sua": 1, "ruou-gao": 1 },
      beasts: { "tho-nui": 4, "cho-hoang": 3, "da-lang": 1 },
      wildGu: ["little-light-gu", "moonlight-gu"],
      events: { "yen-binh": 1.5, "dong-toc": 2.5, "thuong-nhan": 1.5, "tan-tu": 0.3, "hang-toi": 0.3, ...NO_MONKEY } }),
    D(ngan, { id: "tms-rung-truc", name: "Rừng trúc tiền sơn", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.18, 0.68],
      desc: "Rừng tre tên dưới chân núi, gần trại Hùng gia. Nhiều tre, heo rừng và rắn.",
      gather: { "arrow-bamboo": 12, "spear-tip-bamboo": 5, "intimate-grass": 4, "moonlight-mushroom": 2, "blood-sickle-grass": 3 },
      forage: { "tre-ten": 5, "nam-rung": 3, "thit-thu": 2 },
      beasts: { "heo-rung": 4, "huou-nui": 3, "ran-rung": 3, "da-lang": 2 },
      wildGu: ["star-dart-gu", "white-boar-gu"],
      events: { "to-ong": 1.5, ...NO_MONKEY } }),
    D(ngan, { id: "tms-thac-nuoc", name: "Thác nước sau núi", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.71, 0.71],
      desc: "Thác và suối sau núi, gần trại Bạch gia. Cá, ốc, đá ngọc dưới lòng suối.",
      gather: { "upstream-grass": 6, "ordinary-mucus": 6, "jade-rock": 1.5, "earth-roots": 3, "gutstones": 1 },
      forage: { "nuoc-suoi": 5, "ca-suoi": 4, "qua-dai": 1 },
      beasts: { "coc-dam": 4, "ran-rung": 2, "huou-nui": 2 },
      wildGu: ["stream-gu", "liquor-worm"],
      events: { "mua-rung": 1.5, "truot-doc": 1.3, ...NO_MONKEY } }),
    Z({ id: "tms-vach-hau", name: "Vách đá bầy khỉ", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.12, 0.47],
      desc: "Vách núi nơi Ngọc Nhãn Thạch Hầu sinh sống. Có hầu nhi tửu và đá ngọc, nhưng khỉ rất hung.",
      gather: { "jade-rock": 4, "laughter-stones": 4, "charcoal-stones": 3, "earth-roots": 3 },
      forage: { "qua-dai": 4, "hau-nhi-tuu": 1 },
      beasts: { "thach-hau": 6, "chim-ung": 2 },
      wildGu: ["jade-skin-gu", "liquor-worm"],
      events: { "ruou-khi": 4, "truot-doc": 1.5 } }),
    Z({ id: "tms-khe-da", name: "Khe nứt hang đá", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.44, 0.35],
      desc: "Những khe nứt và hang tối sâu trong núi — đồn rằng có di tích Cổ Sư đời trước.",
      gather: { "charcoal-stones": 5, "gutstones": 3, "underground-moss": 4, "bloodstone-ore": 2, "xuong-thu-cu": 4, "skull-stones": 0.8 },
      forage: { "nam-rung": 3, "nuoc-suoi": 1 },
      beasts: { "doi-hang": 6, "ran-rung": 2 },
      wildGu: ["bone-spear-gu", "beast-skin-gu"],
      events: { "hang-toi": 4, "thi-the-co-su": 2.5, "tui-nguyen-thach": 1.5, "hai-luom": 0.4, ...NO_MONKEY } }),
    Z({ id: "tms-dinh-nui", name: "Đỉnh Thanh Mao", src: "nguyen-tac", minRank: 2, danger: 2, pos: [0.58, 0.06],
      desc: "Đỉnh núi lộng gió, tổ chim ưng trên vách cao. Đường hiểm, dễ trượt chân.",
      gather: { "eagle-egg": 3, "wind-knot-grass": 6, "twelve-eagle-nests": 0.8, "frost-qi": 2, "star-stones": 0.6 },
      forage: { "qua-dai": 2, "nuoc-suoi": 2 },
      beasts: { "chim-ung": 6, "dien-lang": 2 },
      wildGu: ["bear-strength-gu"],
      events: { "truot-doc": 2.5, "mua-rung": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "tms-lang-coc", name: "Lang Cốc thâm sơn", src: "tu-che", minRank: 2, danger: 3, pos: [0.73, 0.36],
      desc: "Thung lũng sâu nơi bầy Điện Lang tụ tập — nguồn gốc những đợt lang triều tràn xuống trại.",
      gather: { "fresh-blood": 4, "xuong-thu-cu": 5, "bloodstone-ore": 2, "frenzy-needle-bee-hives": 1 },
      forage: { "thit-thu": 4 },
      beasts: { "dien-lang": 6, "dung-dien-lang": 3, "loi-quan-lang": 1, "cuong-dien-lang": 0.6, "da-tru-vuong": 0.4 },
      wildGu: ["black-boar-gu", "bear-strength-gu"],
      events: { "yen-binh": 0.5, "dong-toc": 0.5, ...NO_MONKEY } }),
    // điểm lớn nguyên tác thêm 2026-12-15
    Z({ id: "tms-doc-lien-minh", name: "Dốc Liên Minh", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.81, 0.51],
      desc: "Con dốc trống nơi Cổ Nguyệt, Bạch, Hùng gia hội họp; cũng là chỗ ba nhà cùng chặn lang triều.",
      gather: { "intimate-grass": 4, "young-autumn-grass": 5, "earth-roots": 3, "xuong-thu-cu": 3, "fresh-blood": 1 },
      forage: { "qua-dai": 2, "thit-thu": 2 },
      beasts: { "da-lang": 4, "dien-lang": 2, "cho-hoang": 2 },
      wildGu: ["moonlight-gu", "white-boar-gu"],
      events: { "dong-toc": 2, "tan-tu": 0.8, ...NO_MONKEY } }),
    Z({ id: "tms-thach-lam", name: "Thạch lâm", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.09, 0.2],
      desc: "Rừng đá lộn ngược trong lòng núi, nối với đường hầm truyền thừa của Hoa Tửu Hành Giả.",
      gather: { "charcoal-stones": 5, "gutstones": 4, "jade-rock": 2, "underground-moss": 4, "laughter-stones": 2 },
      forage: { "nam-rung": 3, "nuoc-suoi": 2 },
      beasts: { "doi-hang": 5, "ran-rung": 2 },
      wildGu: ["jade-skin-gu", "bone-spear-gu"],
      events: { "hang-toi": 3, "thi-the-co-su": 2, "tui-nguyen-thach": 1.5, ...NO_MONKEY } }),
    Z({ id: "tms-dong-ngo-cong", name: "Động Kim Ngô Công", src: "nguyen-tac", minRank: 2, danger: 3, pos: [0.89, 0.18],
      desc: "Ổ rết sau cánh cửa đá chạm khắc dưới lòng Thanh Mao sơn.",
      gather: { "underground-moss": 4, "bloodstone-ore": 3, "xuong-thu-cu": 4, "gutstones": 3 },
      forage: { "nam-rung": 2 },
      beasts: { "doi-hang": 4, "ran-rung": 4 },
      wildGu: ["bone-spear-gu", "beast-skin-gu"],
      events: { "hang-toi": 3, "thi-the-co-su": 2, ...NO_MONKEY } }),
    // đường farm tự chế
    D(vua, { id: "tms-loi-vach", name: "Lối mòn men vách", src: "tu-che", minRank: 1, danger: 2, pos: [0.3, 0.38],
      desc: "Lối mòn hẹp men theo vách đá giữa bầy khỉ và các khe nứt.",
      gather: { "jade-rock": 2, "laughter-stones": 2, "charcoal-stones": 4, "earth-roots": 3 },
      forage: { "qua-dai": 3 },
      beasts: { "thach-hau": 3, "chim-ung": 2, "ran-rung": 2 },
      wildGu: ["jade-skin-gu"],
      events: { "truot-doc": 1.6, "ruou-khi": 1.5 } }),
    D(vua, { id: "tms-ham-ngam", name: "Đường hầm ngầm", src: "tu-che", minRank: 1, danger: 2, pos: [0.29, 0.21],
      desc: "Đường hầm tối dưới chân núi, ẩm và lạnh, dẫn xuống Thạch lâm.",
      gather: { "underground-moss": 5, "gutstones": 3, "charcoal-stones": 4, "xuong-thu-cu": 3 },
      forage: { "nam-rung": 3 },
      beasts: { "doi-hang": 6 },
      wildGu: ["bone-spear-gu"],
      events: { "hang-toi": 2.5, ...NO_MONKEY } }),
    D(dai, { id: "tms-suon-gio", name: "Sườn núi lộng gió", src: "tu-che", minRank: 2, danger: 2, pos: [0.43, 0.16],
      desc: "Sườn đá trơ trọi dẫn lên đỉnh, gió quật từng cơn.",
      gather: { "wind-knot-grass": 5, "frost-qi": 2, "eagle-egg": 1, "charcoal-stones": 3 },
      forage: { "nuoc-suoi": 2 },
      beasts: { "chim-ung": 4, "da-lang": 2 },
      wildGu: ["bear-strength-gu"],
      events: { "truot-doc": 2, "mua-rung": 1.3, ...NO_MONKEY } }),
  ],

  // ── Đường thương đội Thương gia (tam chuyển). Nguyên tác: Phương Nguyên rời Thanh Mao sơn, qua Bạch Cốt sơn,
  //    theo thương đội Thương gia qua các núi trên đường tới thành Thương gia. Địa danh nguyên tác; thú, vật liệu, tỉ lệ game đặt. ──
  "thuong-doi": [
    Z({ id: "td-thanh-ngoai", name: "Ngoại ô thành Thương gia", src: "nguyen-tac", minRank: 3, danger: 1, pos: [0.81, 0.83],
      desc: "Ruộng vườn, quán trọ quanh thành buôn bán lớn nhất Nam Cương. Đông người, ít thú dữ.",
      gather: { "quang-sat": 5, "chaotic-sky-copper": 3, "thao-duoc": 5, "ginseng-roots": 2, "purple-sand": 2 },
      forage: { "qua-dai": 3, "mat-ong": 2, "nam-rung": 2 },
      beasts: { "cho-hoang": 3, "tho-ma": 4, "gau-nui": 1 },
      wildGu: [],
      events: { "thuong-nhan": 3, "tan-tu": 1.5, "da-thu": 0.6, ...NO_MONKEY } }),
    Z({ id: "td-hoang-kim-son", name: "Hoàng Kim sơn", src: "nguyen-tac", minRank: 3, danger: 2, pos: [0.51, 0.47],
      desc: "Núi nhiều vàng trên đường thương đội; mạch khoáng lộ thiên, thú núi lớn.",
      gather: { "pragna-copper": 4, "snow-flower-copper": 3, "purple-gold-rock": 3, "chaotic-sky-copper": 4, "quang-sat": 5, "gutstones": 2 },
      forage: { "qua-dai": 2, "nam-rung": 2 },
      beasts: { "gau-nui": 3, "thach-hau": 3, "phi-hung": 2, "da-nguu": 2 },
      wildGu: tamWild("kim", "tho"),
      events: { "truot-doc": 1.5 } }),
    Z({ id: "td-tuyet-loi-son", name: "Tuyết Lôi sơn", src: "nguyen-tac", minRank: 3, danger: 3, pos: [0.16, 0.27],
      desc: "Trạm dừng của thương đội trên núi tuyết sấm sét. Bầy Điện Lang do Lôi Quan Lang dẫn lảng vảng quanh trạm.",
      gather: { "lightning-water": 2, "rush-thunder-stone": 0.6, "frost-qi": 4, "snow-flower-copper": 3, "ice-tears": 2 },
      forage: { "thit-thu": 3, "nuoc-suoi": 2 },
      beasts: { "loi-quan-lang": 3, "dung-dien-lang": 3, "cuong-dien-lang": 2, "dien-lang": 2 },
      wildGu: tamWild("loi", "bang"),
      events: { "mua-rung": 1.5, "yen-binh": 0.6, ...NO_MONKEY } }),
    Z({ id: "td-bach-cot-son", name: "Bạch Cốt sơn", src: "nguyen-tac", minRank: 3, danger: 3, pos: [0.48, 0.09],
      desc: "Núi đá xương trắng đứng lẻ loi, có động Loa Toàn Cốt đầy gai xương xoắn; nơi Phương Nguyên luyện Cốt Nhục Đoàn Viên Cổ.",
      gather: { "skull-stones": 3, "xuong-thu-cu": 6, "desolate-beast-bone": 1, "bloodstone-ore": 2 },
      forage: { "thit-thu": 2 },
      beasts: { "anh-bao": 2, "phi-hung": 2, "da-tru-vuong": 2, "cuong-dien-lang": 1 },
      wildGu: tamWild("cot", "huyet"),
      events: { "thi-the-co-su": 1.5, "hang-toi": 1.5, ...NO_MONKEY } }),
    // đường farm tự chế nối các núi trên đường thương đội
    D(ngan, { id: "td-quan-dao", name: "Quan đạo ngoài thành", src: "tu-che", minRank: 3, danger: 1, pos: [0.66, 0.64],
      desc: "Đường cái thương đội đi về thành, quán trà ven đường, thỉnh thoảng có cướp.",
      gather: { "quang-sat": 4, "thao-duoc": 4, "chaotic-sky-copper": 2, "ginseng-roots": 1 },
      forage: { "qua-dai": 3, "mat-ong": 1 },
      beasts: { "cho-hoang": 3, "tho-ma": 3, "gau-nui": 1 },
      wildGu: [],
      events: { "thuong-nhan": 2.5, "tan-tu": 2, ...NO_MONKEY } }),
    D(dai, { id: "td-deo-tuyet", name: "Đèo tuyết", src: "tu-che", minRank: 3, danger: 2, pos: [0.34, 0.42],
      desc: "Con đèo đóng băng giữa Hoàng Kim sơn và Tuyết Lôi sơn, gió tuyết mịt mù.",
      gather: { "frost-qi": 4, "snow-flower-copper": 3, "ice-tears": 1.5, "quang-sat": 2 },
      forage: { "thit-thu": 2, "nuoc-suoi": 1 },
      beasts: { "dien-lang": 3, "dung-dien-lang": 2, "gau-nui": 2 },
      wildGu: tamWild("bang", "loi"),
      events: { "mua-rung": 1.5, "truot-doc": 1.5, ...NO_MONKEY } }),
    D(vua, { id: "td-doc-xuong", name: "Dốc đá xương", src: "tu-che", minRank: 3, danger: 3, pos: [0.38, 0.21],
      desc: "Dốc đá trắng lổn nhổn xương thú, dẫn tới Bạch Cốt sơn.",
      gather: { "xuong-thu-cu": 6, "skull-stones": 2, "bloodstone-ore": 2 },
      forage: { "thit-thu": 2 },
      beasts: { "anh-bao": 2, "phi-hung": 2, "cuong-dien-lang": 1 },
      wildGu: tamWild("cot"),
      events: { "thi-the-co-su": 1.5, ...NO_MONKEY } }),
  ],

  // ── Tam Xoa sơn (tứ chuyển). Nguyên tác: núi có phúc địa truyền thừa Tam Vương, Cổ Sư chính tà đổ về tranh truyền thừa;
  //    trong đất truyền thừa có bầy chó tấn công. Thú tứ chuyển theo wiki Cổ Tiên Lộ; vật liệu, tỉ lệ game đặt. ──
  "tam-xoa": [
    Z({ id: "tx-chan-nui", name: "Chân núi Tam Xoa", src: "nguyen-tac", minRank: 3, danger: 2, pos: [0.5, 0.86],
      desc: "Trại tạm của Cổ Sư chính tà kéo về chờ truyền thừa mở. Đông người, bầy ác khuyển lảng vảng.",
      gather: { "charcoal-stones": 5, "tinh-thiet": 3, "quang-sat": 4, "thao-duoc": 4, "chaotic-sky-copper": 2 },
      forage: { "thit-thu": 3, "qua-dai": 2 },
      beasts: { "ac-khuyen": 5, "soi-gio": 1 },
      wildGu: tamWild("phong", "anh"),
      events: { "thuong-nhan": 1.5, "tan-tu": 2, "thi-the-co-su": 1.5, ...NO_MONKEY } }),
    D(vua, { id: "tx-son-coc", name: "Sơn cốc gió hú", src: "tu-che", minRank: 3, danger: 3, pos: [0.49, 0.58],
      desc: "Hẻm núi gió rít suốt ngày đêm — đất của Sói Gió và Quạ Ảnh.",
      gather: { "long-bom-soi-gio": 2, "long-qua-anh": 2, "tinh-thiet": 3, "bang-tuyen-tinh": 0.4 },
      forage: { "thit-thu": 3 },
      beasts: { "soi-gio": 4, "qua-anh": 3, "ac-khuyen": 2 },
      wildGu: tamWild("phong", "anh", "bang"),
      events: { "truot-doc": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "tx-dam-doc", name: "Đầm độc sau núi", src: "tu-che", minRank: 4, danger: 3, pos: [0.2, 0.5],
      desc: "Đầm lầy hơi độc bốc lên, Sói Râu Độc săn mồi, Chuột Địa Thử đào hang dưới bùn.",
      gather: { "tui-doc-soi-rau-doc": 2, "vuot-dia-thu": 2, "vay-thuy-mang": 0.6, "rotten-swamp-mud": 4, "hoang-tho-tinh-sa": 0.2 },
      forage: { "nam-rung": 2 },
      beasts: { "soi-rau-doc": 4, "dia-thu": 3, "ac-khuyen": 1 },
      wildGu: tamWild("doc", "tho"),
      events: { "ran-doc": 1.5, "hang-toi": 1.5, ...NO_MONKEY } }),
    // điểm lớn nguyên tác thêm 2026-12-15
    Z({ id: "tx-phuc-dia", name: "Cửa đất truyền thừa Tam Vương", src: "nguyen-tac", minRank: 3, danger: 2, pos: [0.55, 0.23],
      desc: "Lối vào phúc địa cổ trên Tam Xoa sơn; Cổ Sư chính tà chen chúc chờ truyền thừa mở.",
      gather: { "tinh-thiet": 3, "charcoal-stones": 4, "star-stones": 0.6, "chaotic-sky-copper": 2 },
      forage: { "thit-thu": 2, "qua-dai": 2 },
      beasts: { "ac-khuyen": 5, "soi-gio": 1 },
      wildGu: tamWild("phong", "anh"),
      events: { "tan-tu": 2.5, "thi-the-co-su": 2, ...NO_MONKEY } }),
    Z({ id: "tx-hoa-than", name: "Hỏa Thán sơn", src: "nguyen-tac", minRank: 4, danger: 3, pos: [0.16, 0.23],
      desc: "Núi lửa ngủ giữa Thương Lương sơn và Tam Xoa sơn, đất nóng bỏng, than đá lộ thiên.",
      gather: { "charcoal-stones": 6, "bloodstone-ore": 3, "purple-gold-rock": 1.5, "hoang-tho-tinh-sa": 0.3 },
      forage: { "nuoc-suoi": 1 },
      beasts: { "soi-rau-doc": 2, "dia-thu": 3, "ac-khuyen": 2 },
      wildGu: tamWild("tho", "kim"),
      events: { "truot-doc": 1.5, "hang-toi": 1.5, ...NO_MONKEY } }),
    Z({ id: "tx-phi-lai", name: "Phi Lai sơn", src: "nguyen-tac", minRank: 3, danger: 2, pos: [0.82, 0.39],
      desc: "Núi cạnh Tam Xoa nơi Xa gia đóng quân; đường lên có trạm gác.",
      gather: { "tinh-thiet": 3, "quang-sat": 4, "thao-duoc": 3, "ginseng-roots": 1.5 },
      forage: { "qua-dai": 2, "thit-thu": 2 },
      beasts: { "ac-khuyen": 3, "qua-anh": 2, "gau-nui": 1 },
      wildGu: tamWild("phong"),
      events: { "thuong-nhan": 1.5, "tan-tu": 1.5, ...NO_MONKEY } }),
    D(vua, { id: "tx-deo-phi-lai", name: "Đèo đá sang Phi Lai", src: "tu-che", minRank: 3, danger: 2, pos: [0.8, 0.6],
      desc: "Đèo đá nối chân Tam Xoa với Phi Lai sơn, quạ ảnh đậu kín cành khô.",
      gather: { "long-qua-anh": 1.5, "tinh-thiet": 3, "charcoal-stones": 3 },
      forage: { "thit-thu": 2 },
      beasts: { "qua-anh": 3, "ac-khuyen": 3 },
      wildGu: tamWild("anh"),
      events: { "truot-doc": 1.3, ...NO_MONKEY } }),
  ],

  // ── Nam Cương (phe chưa có khu riêng) ──
  "nam-cuong": [
    // vùng đầu = chỗ vào khu
    Z({ id: "nc-ven-trai", name: "Cổng trại gia tộc", src: "tu-che", minRank: 1, danger: 1, pos: [0.44, 0.82],
      desc: "Cổng trại và nương rẫy của gia tộc. Yên bình, đồng tộc qua lại.",
      gather: { "intimate-grass": 8, "thao-duoc": 6, "young-autumn-grass": 5, "earth-roots": 3 },
      forage: { "qua-dai": 3, "nam-rung": 2, "sua": 1 },
      beasts: { "tho-nui": 4, "cho-hoang": 3 },
      wildGu: ["little-light-gu", "liquor-worm"],
      events: { "yen-binh": 1.5, "dong-toc": 2.5, "thuong-nhan": 1.5, ...NO_MONKEY } }),
    D(ngan, { id: "nc-rung-chuong", name: "Rừng chướng khí", src: "tu-che", minRank: 1, danger: 1, pos: [0.3, 0.52],
      desc: "Rừng nhiệt đới ẩm, sương độc lởn vởn. Cỏ thuốc nhiều, rắn cũng nhiều.",
      gather: { "thao-duoc": 8, "smelly-fly-flowers": 5, "white-python-grass": 3, "intimate-grass": 4, "blood-sickle-grass": 3 },
      forage: { "nam-rung": 4, "qua-dai": 3, "thit-thu": 2 },
      beasts: { "ran-rung": 5, "cho-hoang": 3, "heo-rung": 2 },
      wildGu: ["liquor-worm", "beast-skin-gu"],
      events: { "ran-doc": 1.8, ...NO_MONKEY } }),
    D(vua, { id: "nc-dam-doc", name: "Đầm lầy độc", src: "tu-che", minRank: 1, danger: 2, pos: [0.73, 0.7],
      desc: "Bùn thối, nước tù. Đất hủ nê luyện Cổ quý, nhưng đi lại hao sức.",
      gather: { "rotten-swamp-mud": 8, "green-pond-rotten-soil": 4, "mud-core": 1, "smelly-fly-flowers": 3 },
      forage: { "ca-suoi": 2, "nam-rung": 2 },
      beasts: { "coc-dam": 5, "cua-dam": 3, "ran-rung": 3, "ca-sau": 0.8 },
      wildGu: ["stream-gu"],
      events: { "ran-doc": 2, "mua-rung": 1.5, ...NO_MONKEY } }),
    D(vua, { id: "nc-hang-doi", name: "Hang dơi đá vôi", src: "tu-che", minRank: 1, danger: 2, pos: [0.7, 0.43],
      desc: "Hang đá vôi chằng chịt, dơi bay rợp trần.",
      gather: { "charcoal-stones": 5, "gutstones": 3, "bloodstone-ore": 3, "underground-moss": 4, "xuong-thu-cu": 3 },
      forage: { "nam-rung": 3 },
      beasts: { "doi-hang": 7, "ran-rung": 2 },
      wildGu: ["bone-spear-gu"],
      events: { "hang-toi": 3, "thi-the-co-su": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "nc-van-thu", name: "Thâm sơn vạn thú", src: "tu-che", minRank: 2, danger: 3, pos: [0.3, 0.27],
      desc: "Núi rừng nguyên sinh, dã thú cường tráng, thú vương chiếm cứ.",
      gather: { "ginseng-roots": 4, "blood-sickle-grass": 4, "fresh-blood": 4, "nether-grass": 1.5 },
      forage: { "thit-thu": 4, "mat-ong": 2 },
      beasts: { "gau-nui": 4, "heo-rung": 3, "da-tru-vuong": 1, "anh-bao": 0.6, "phi-hung": 0.4 },
      wildGu: ["bear-strength-gu", "black-boar-gu"],
      events: { "to-ong": 1.5, "yen-binh": 0.6 } }),
    // điểm lớn: địa danh Nam Cương trong nguyên tác, thêm 2026-12-15
    Z({ id: "nc-phi-hau-son", name: "Phi Hầu sơn", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.18, 0.39],
      desc: "Dãy núi sương mù dày đặc, có trạm cướp khỉ chặn đường thương đội.",
      gather: { "jade-rock": 2, "laughter-stones": 3, "earth-roots": 3, "charcoal-stones": 3 },
      forage: { "qua-dai": 4, "hau-nhi-tuu": 1 },
      beasts: { "thach-hau": 5, "chim-ung": 2, "ran-rung": 2 },
      wildGu: ["jade-skin-gu", "liquor-worm"],
      events: { "ruou-khi": 3, "tan-tu": 1.5, "mua-rung": 1.3 } }),
    Z({ id: "nc-thac-doc", name: "Thác độc", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.83, 0.46],
      desc: "Thác nước mang độc, điểm tài nguyên độc đạo của Vũ gia; cỏ độc mọc kín bờ.",
      gather: { "smelly-fly-flowers": 5, "white-python-grass": 3, "green-pond-rotten-soil": 3, "upstream-grass": 3 },
      forage: { "ca-suoi": 2, "nuoc-suoi": 1 },
      beasts: { "ran-rung": 5, "coc-dam": 3 },
      wildGu: ["stream-gu"],
      events: { "ran-doc": 2, ...NO_MONKEY } }),
    Z({ id: "nc-hu-ne-son", name: "Hủ Nê sơn", src: "nguyen-tac", minRank: 2, danger: 3, pos: [0.56, 0.1],
      desc: "Núi đen cao, bùn thối phủ sườn; thỉnh thoảng có thú triều quái bùn tràn xuống.",
      gather: { "rotten-swamp-mud": 6, "mud-core": 1.5, "green-pond-rotten-soil": 3, "fresh-blood": 2 },
      forage: { "thit-thu": 3 },
      beasts: { "gau-nui": 3, "heo-rung": 3, "ca-sau": 1, "da-tru-vuong": 0.6 },
      wildGu: ["black-boar-gu", "bear-strength-gu"],
      events: { "mua-rung": 1.5, ...NO_MONKEY } }),
  ],

  // ── Trung Châu ──
  "trung-chau": [
    Z({ id: "tc-dong-ruong", name: "Đồng ruộng ven thành", src: "tu-che", minRank: 1, danger: 1, pos: [0.49, 0.8],
      desc: "Ruộng đồng quanh môn phái, thương nhân qua lại tấp nập.",
      gather: { "intimate-grass": 8, "red-axe-flowers": 5, "young-autumn-grass": 6, "yellow-mud": 5 },
      forage: { "ruou-gao": 3, "sua": 2, "qua-dai": 3 },
      beasts: { "tho-nui": 5, "cho-hoang": 4 },
      wildGu: ["little-light-gu", "liquor-worm"],
      events: { "thuong-nhan": 2.5, "dong-toc": 2, "yen-binh": 1.3, ...NO_MONKEY } }),
    D(ngan, { id: "tc-truc-lam", name: "Trúc lâm sương mù", src: "tu-che", minRank: 1, danger: 1, pos: [0.25, 0.69],
      desc: "Rừng trúc phủ sương quanh năm, nấm Nguyệt Quang mọc dưới gốc.",
      gather: { "arrow-bamboo": 8, "spear-tip-bamboo": 6, "moonlight-mushroom": 4, "frost-qi": 1 },
      forage: { "tre-ten": 4, "nam-rung": 4 },
      beasts: { "huou-nui": 4, "ran-rung": 3, "da-lang": 2 },
      wildGu: ["moonlight-gu", "star-dart-gu"],
      events: { "mua-rung": 1.4, ...NO_MONKEY } }),
    D(vua, { id: "tc-mo-dong", name: "Mỏ đồng bỏ hoang", src: "tu-che", minRank: 1, danger: 2, pos: [0.73, 0.67],
      desc: "Mỏ cũ đã cạn, vẫn còn sót quặng đồng và đá quý trong vách.",
      gather: { "chaotic-sky-copper": 6, "pragna-copper": 3, "quang-sat": 6, "purple-gold-rock": 1.5, "charcoal-stones": 5 },
      forage: { "nuoc-suoi": 1 },
      beasts: { "doi-hang": 5, "cho-hoang": 2 },
      wildGu: ["jade-skin-gu"],
      events: { "hang-toi": 2.5, "truot-doc": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "tc-co-chien-truong", name: "Cổ chiến trường hoang sơn", src: "tu-che", minRank: 2, danger: 3, pos: [0.73, 0.16],
      desc: "Nơi các môn phái từng giao tranh, xương cốt và di vật Cổ Sư còn vùi trong đất.",
      gather: { "xuong-thu-cu": 6, "skull-stones": 2, "star-stones": 1, "beast-soul": 0.6, "bloodstone-ore": 2 },
      forage: { "thit-thu": 1 },
      beasts: { "gau-nui": 3, "dung-dien-lang": 2, "phi-hung": 0.6 },
      wildGu: ["bone-spear-gu", "bear-strength-gu"],
      events: { "thi-the-co-su": 3, "tui-nguyen-thach": 2, "tan-tu": 2, ...NO_MONKEY } }),
    // điểm lớn nguyên tác thêm 2026-12-15
    Z({ id: "tc-linh-diep-coc", name: "Linh Điệp cốc", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.23, 0.45],
      desc: "Thung lũng hoa, bướm bay từng đàn; cỏ thuốc nhiều, khí hậu ôn hoà.",
      gather: { "intimate-grass": 6, "red-axe-flowers": 5, "young-autumn-grass": 4, "moonlight-mushroom": 2 },
      forage: { "mat-ong": 3, "qua-dai": 3 },
      beasts: { "huou-nui": 4, "tho-nui": 3, "ran-rung": 2 },
      wildGu: ["little-light-gu", "moonlight-gu"],
      events: { "yen-binh": 1.3, "to-ong": 1.5, ...NO_MONKEY } }),
    Z({ id: "tc-thien-the-son", name: "Thiên Thê sơn", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.83, 0.39],
      desc: "Núi bậc đá dựng như thang lên trời, đệ tử môn phái hay lên luyện tập.",
      gather: { "quang-sat": 4, "chaotic-sky-copper": 3, "jade-rock": 2, "wind-knot-grass": 3 },
      forage: { "nuoc-suoi": 2, "qua-dai": 2 },
      beasts: { "chim-ung": 3, "gau-nui": 2, "da-lang": 2 },
      wildGu: ["jade-skin-gu", "star-dart-gu"],
      events: { "truot-doc": 1.5, "dong-toc": 1.5, ...NO_MONKEY } }),
    Z({ id: "tc-lac-phach-coc", name: "Lạc Phách cốc", src: "nguyen-tac", minRank: 2, danger: 3, pos: [0.52, 0.08],
      desc: "Thung lũng gió âm thổi lạc hồn phách, người yếu bước vào dễ mất trí.",
      gather: { "beast-soul": 0.8, "nether-grass": 2, "skull-stones": 2, "xuong-thu-cu": 4 },
      forage: { "nuoc-suoi": 1 },
      beasts: { "gau-nui": 2, "dung-dien-lang": 2, "phi-hung": 0.6 },
      wildGu: ["bone-spear-gu"],
      events: { "thi-the-co-su": 2.5, "tui-nguyen-thach": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "tc-duong-may", name: "Đường mây núi", src: "tu-che", minRank: 2, danger: 2, pos: [0.34, 0.2],
      desc: "Đường núi chìm trong mây nối Linh Điệp cốc với Lạc Phách cốc.",
      gather: { "wind-knot-grass": 4, "frost-qi": 2, "moonlight-mushroom": 2, "earth-roots": 3 },
      forage: { "nam-rung": 2 },
      beasts: { "chim-ung": 3, "da-lang": 3 },
      wildGu: ["star-dart-gu"],
      events: { "mua-rung": 1.5, "truot-doc": 1.3, ...NO_MONKEY } }),
  ],

  // ── Bắc Nguyên ──
  "bac-nguyen": [
    Z({ id: "bn-thao-nguyen", name: "Thảo nguyên cỏ biếc", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.6, 0.86],
      desc: "Đồng cỏ mênh mông quanh bộ tộc, đàn gia súc thả rông.",
      gather: { "young-autumn-grass": 10, "wind-knot-grass": 4, "earth-roots": 3, "intimate-grass": 3 },
      forage: { "sua": 4, "thit-thu": 3, "qua-dai": 1 },
      beasts: { "tho-nui": 4, "da-lang": 4, "chim-ung": 2 },
      wildGu: ["liquor-worm", "beast-skin-gu"],
      events: { "dong-toc": 2, "thuong-nhan": 1.5, ...NO_MONKEY } }),
    Z({ id: "bn-ho-nuoc", name: "Nguyệt Nha hồ", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.25, 0.54],
      desc: "Hồ hình trăng khuyết giữa thảo nguyên, muông thú và bộ tộc đều tìm tới lấy nước.",
      gather: { "upstream-grass": 6, "ordinary-mucus": 4, "salt-sand": 3, "earth-roots": 3 },
      forage: { "ca-suoi": 5, "nuoc-suoi": 3 },
      beasts: { "coc-dam": 3, "huou-nui": 3, "heo-rung": 0.8 },
      wildGu: ["stream-gu"],
      events: { ...NO_MONKEY } }),
    D(vua, { id: "bn-doi-cat", name: "Đồi cát gió bắc", src: "tu-che", minRank: 1, danger: 2, pos: [0.68, 0.66],
      desc: "Gò cát hoàng thổ chạy dài, đàn Thổ Mã phi qua cuốn bụi mù.",
      gather: { "yellow-mud": 8, "earth-roots": 4, "sand-gull-soil": 3, "purple-sand": 2 },
      forage: { "thit-thu": 2 },
      beasts: { "cho-hoang": 3, "tho-ma": 2, "da-nguu": 2 },
      wildGu: ["white-boar-gu"],
      events: { "mua-rung": 0.5, "truot-doc": 1.3, "tan-tu": 1.5, ...NO_MONKEY } }),
    Z({ id: "bn-tuyet-nguyen", name: "Tuyết nguyên", src: "nguyen-tac", minRank: 2, danger: 3, pos: [0.55, 0.2],
      desc: "Vùng băng tuyết phía bắc, lãnh địa của bầy Lôi Quan Lang.",
      gather: { "snow-flower-copper": 4, "ice-tears": 3, "frost-qi": 5, "thunder-crown-wolf-fur": 0.6 },
      forage: { "thit-thu": 3 },
      beasts: { "dien-lang": 3, "dung-dien-lang": 3, "loi-quan-lang": 3, "cuong-dien-lang": 1 },
      wildGu: ["bear-strength-gu"],
      events: { "mua-rung": 2, "yen-binh": 0.6, ...NO_MONKEY } }),
    // đường farm tự chế + điểm lớn nguyên tác thêm 2026-12-15
    D(ngan, { id: "bn-dong-co", name: "Đồng cỏ cao", src: "tu-che", minRank: 1, danger: 1, pos: [0.22, 0.74],
      desc: "Cỏ cao ngang ngực, thỏ và sói ẩn mình trong cỏ.",
      gather: { "young-autumn-grass": 8, "wind-knot-grass": 3, "intimate-grass": 3 },
      forage: { "thit-thu": 2, "sua": 1 },
      beasts: { "tho-nui": 4, "da-lang": 4 },
      wildGu: ["beast-skin-gu"],
      events: { ...NO_MONKEY } }),
    Z({ id: "bn-doc-thao", name: "Độc thảo nguyên", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.82, 0.45],
      desc: "Thảo nguyên cỏ độc, gia súc không dám gặm; Cổ Sư độc đạo hay tới hái.",
      gather: { "smelly-fly-flowers": 5, "white-python-grass": 3, "young-autumn-grass": 3, "earth-roots": 2 },
      forage: { "thit-thu": 1 },
      beasts: { "ran-rung": 4, "da-lang": 3, "cho-hoang": 2 },
      wildGu: ["beast-skin-gu"],
      events: { "ran-doc": 2, ...NO_MONKEY } }),
    D(dai, { id: "bn-gio-bac", name: "Đồng gió bấc", src: "tu-che", minRank: 2, danger: 2, pos: [0.3, 0.34],
      desc: "Đồng trống gió bấc thổi rát mặt, càng đi càng lạnh.",
      gather: { "frost-qi": 4, "wind-knot-grass": 4, "snow-flower-copper": 1.5 },
      forage: { "thit-thu": 2 },
      beasts: { "dien-lang": 3, "da-lang": 3, "chim-ung": 2 },
      wildGu: ["bear-strength-gu"],
      events: { "mua-rung": 1.5, ...NO_MONKEY } }),
  ],

  // ── Đông Hải ──
  "dong-hai": [
    Z({ id: "dh-bai-cat", name: "Bãi cát ven biển", src: "tu-che", minRank: 1, danger: 1, pos: [0.4, 0.84],
      desc: "Bãi cát trắng, sò ốc dạt vào theo con nước.",
      gather: { "spiral-seashell": 10, "salt-sand": 6, "sand-gull-soil": 4, "ordinary-mucus": 4 },
      forage: { "hai-san": 5, "nuoc-suoi": 1 },
      beasts: { "cua-dam": 5, "chim-ung": 2 },
      wildGu: ["stream-gu", "liquor-worm"],
      events: { "thuong-nhan": 1.5, ...NO_MONKEY } }),
    D(ngan, { id: "dh-ngap-man", name: "Rừng ngập mặn", src: "tu-che", minRank: 1, danger: 2, pos: [0.22, 0.58],
      desc: "Rễ cây chằng chịt, bùn sâu tới gối, ngạc ngư rình dưới nước.",
      gather: { "rotten-swamp-mud": 6, "ordinary-mucus": 4, "spiral-seashell": 3, "mud-core": 0.8 },
      forage: { "hai-san": 3, "ca-suoi": 2 },
      beasts: { "coc-dam": 3, "ran-rung": 3, "cua-dam": 3, "ca-sau": 1 },
      wildGu: ["stream-gu"],
      events: { "ran-doc": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "dh-ran-san-ho", name: "Rạn san hô nông", src: "tu-che", minRank: 1, danger: 2, pos: [0.66, 0.58],
      desc: "Rạn san hô lúc triều rút, đá ngầm sắc như dao.",
      gather: { "coral-group": 6, "spiral-seashell": 5, "giant-music-shell": 1, "salt-sand": 3 },
      forage: { "hai-san": 5 },
      beasts: { "cua-dam": 4, "loi-man": 1 },
      wildGu: ["stream-gu", "jade-skin-gu"],
      events: { "truot-doc": 1.6, ...NO_MONKEY } }),
    Z({ id: "dh-dao-hoang", name: "Thiên Tỉnh đảo", src: "nguyen-tac", minRank: 2, danger: 3, pos: [0.75, 0.2],
      desc: "Đảo đá ngoài khơi có đài lửa canh biển; chim ưng làm tổ trên vách, lôi man quẫy dưới chân sóng.",
      gather: { "eagle-egg": 3, "twelve-eagle-nests": 1, "coral-group": 3, "giant-music-shell": 1.5 },
      forage: { "hai-san": 3, "qua-dai": 2 },
      beasts: { "chim-ung": 3, "loi-man": 3, "ca-sau": 2 },
      wildGu: ["bear-strength-gu"],
      events: { "thi-the-co-su": 1.5, "tui-nguyen-thach": 1.5, ...NO_MONKEY } }),
    // điểm lớn nguyên tác thêm 2026-12-15
    Z({ id: "dh-phong-hoa", name: "Đài lửa Thiên Tỉnh", src: "nguyen-tac", minRank: 1, danger: 2, pos: [0.27, 0.24],
      desc: "Đài lửa trên mỏm đá ven bờ, đốt lên khi có biến ngoài biển.",
      gather: { "spiral-seashell": 4, "salt-sand": 4, "charcoal-stones": 3, "coral-group": 1.5 },
      forage: { "hai-san": 3 },
      beasts: { "chim-ung": 3, "cua-dam": 3 },
      wildGu: ["stream-gu"],
      events: { "thuong-nhan": 1.3, "tan-tu": 1.2, ...NO_MONKEY } }),
  ],

  // ── Tây Mạc ──
  "tay-mac": [
    Z({ id: "tm-oc-dao", name: "Ốc đảo Sa Tỉnh", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.42, 0.84],
      desc: "Ốc đảo có giếng cát, nước và chà là — nơi các thế lực Tây Mạc tranh giành.",
      gather: { "fire-date": 3, "purple-sand": 4, "upstream-grass": 4, "intimate-grass": 4 },
      forage: { "cha-la": 5, "nuoc-suoi": 3 },
      beasts: { "cho-hoang": 3, "ran-rung": 3, "tho-nui": 2 },
      wildGu: ["liquor-worm", "stream-gu"],
      events: { "thuong-nhan": 2.5, "dong-toc": 1.5, ...NO_MONKEY } }),
    D(dai, { id: "tm-sa-mac", name: "Sa mạc cát vàng", src: "tu-che", minRank: 1, danger: 2, pos: [0.2, 0.5],
      desc: "Cồn cát nối tiếp, nắng thiêu đốt — nhanh mất sức.",
      gather: { "salt-sand": 6, "purple-sand": 5, "yellow-mud": 4, "xuong-thu-cu": 3, "fire-date": 1 },
      forage: { "cha-la": 1 },
      beasts: { "ran-rung": 4, "hong-cham-hat": 2, "cho-hoang": 2 },
      wildGu: ["beast-skin-gu"],
      events: { "mua-rung": 0.2, "tan-tu": 1.5, ...NO_MONKEY }, stamina: 14 }),
    D(vua, { id: "tm-xich-nham", name: "Hẻm đá đỏ", src: "tu-che", minRank: 1, danger: 2, pos: [0.73, 0.64],
      desc: "Hẻm núi đá đỏ hun nóng, quặng huyết thạch lộ thiên.",
      gather: { "bloodstone-ore": 5, "purple-gold-rock": 1.5, "charcoal-stones": 4, "gutstones": 3 },
      forage: { "nam-rung": 1 },
      beasts: { "doi-hang": 3, "hong-cham-hat": 3 },
      wildGu: ["jade-skin-gu"],
      events: { "hang-toi": 2, "truot-doc": 1.5, ...NO_MONKEY } }),
    Z({ id: "tm-phe-tich", name: "Sa mạc Vạn Tượng", src: "nguyen-tac", minRank: 2, danger: 3, pos: [0.24, 0.13],
      desc: "Sa mạc đầy tượng đá vùi nửa thân trong cát, bên dưới còn di tích Cổ Sư thượng cổ — và thứ canh giữ nó.",
      gather: { "skull-stones": 3, "xuong-thu-cu": 5, "star-stones": 1, "beast-soul": 0.6 },
      forage: { "cha-la": 1 },
      beasts: { "hong-cham-hat": 3, "anh-bao": 1.2, "doi-hang": 3 },
      wildGu: ["bone-spear-gu"],
      events: { "hang-toi": 3, "thi-the-co-su": 3, "tui-nguyen-thach": 2, ...NO_MONKEY } }),
    // điểm lớn nguyên tác thêm 2026-12-15
    Z({ id: "tm-han-thon", name: "Hàn thôn", src: "nguyen-tac", minRank: 1, danger: 1, pos: [0.81, 0.36],
      desc: "Thôn nhỏ giữa sa mạc gần ốc đảo Sa Tỉnh, nhà đất thấp, giếng sâu.",
      gather: { "purple-sand": 4, "salt-sand": 4, "fire-date": 2, "yellow-mud": 3 },
      forage: { "cha-la": 3, "nuoc-suoi": 2 },
      beasts: { "cho-hoang": 3, "ran-rung": 2 },
      wildGu: ["liquor-worm"],
      events: { "thuong-nhan": 2, "dong-toc": 1.5, ...NO_MONKEY } }),
  ],
};

/** Khu vực thám hiểm của nhân vật: khu riêng của phe (nếu có) hoặc vực xuất phát */
export function areaKeyOf(c: Pick<Character, "factionId" | "regionId">): string {
  const a = areaOfFaction(c.factionId);
  return EXPLORE_ZONES[a.id] ? a.id : EXPLORE_ZONES[c.regionId] ? c.regionId : "thanh-mao-son";
}

export const zonesOf = (areaKey: string) => EXPLORE_ZONES[areaKey] ?? EXPLORE_ZONES["thanh-mao-son"];
export const defaultZoneId = (areaKey: string) => zonesOf(areaKey)[0].id;

/** Khu chứa mọi địa danh nguyên tác trên bản đồ lớn (worldSites.ts); tới nơi bằng cách chạm trên bản đồ (game/worldTravel.ts) */
export const SITE_AREA = "vien-dia";
/**
 * Game: chuyển tối thiểu để vào một địa danh, theo chương nó xuất hiện đầu tiên — mốc là các chặng truyện của Phương Nguyên
 * (Cổ Nguyệt trại 1–59 · Thanh Mao sơn 60–199 · Bạch Cốt sơn / thành Thương gia / Tam Vương 200–364 · phúc địa Hồ Tiên 365–498 · Vương Đình 499+).
 */
const CHAPTER_RANK: [chapter: number, rank: number][] = [[499, 5], [365, 4], [200, 3], [60, 2], [1, 1]];
export const chapterRank = (ch: number) => CHAPTER_RANK.find(([c]) => ch >= c)![1];
/** Game: độ hiểm theo địa hình (1 an toàn · 2 nguy hiểm · 3 hiểm địa) */
const TERRAIN_DANGER: Record<SiteTerrain, 1 | 2 | 3> = {
  thanh: 1, oc: 1, nuoc: 1, nguyen: 2, nui: 2, rung: 2, hang: 2, tuyet: 2, bien: 2, dao: 2, sa: 2, phuc: 3, chien: 3,
};
/** Game: địa danh mượn bảng hái lượm / dã thú / Cổ hoang / biến cố của vùng cùng kiểu trong cùng vực (thiếu thì lấy mục đầu) */
const SITE_TEMPLATE: Record<RegionId, Partial<Record<SiteTerrain, string>>> = {
  "nam-cuong": { nui: "nc-van-thu", rung: "nc-rung-chuong", nuoc: "nc-dam-doc", hang: "nc-hang-doi", thanh: "nc-ven-trai", phuc: "tx-phuc-dia", chien: "tc-co-chien-truong" },
  "bac-nguyen": { nguyen: "bn-thao-nguyen", tuyet: "bn-tuyet-nguyen", nui: "bn-gio-bac", nuoc: "bn-ho-nuoc", hang: "bn-gio-bac", thanh: "bn-dong-co", rung: "bn-dong-co", phuc: "bn-tuyet-nguyen", chien: "bn-tuyet-nguyen" },
  "trung-chau": { nui: "tc-thien-the-son", rung: "tc-truc-lam", nuoc: "tc-linh-diep-coc", hang: "tc-mo-dong", thanh: "tc-dong-ruong", phuc: "tc-lac-phach-coc", chien: "tc-co-chien-truong" },
  "dong-hai": { bien: "dh-ran-san-ho", dao: "dh-dao-hoang", nguyen: "dh-bai-cat", phuc: "dh-dao-hoang", nuoc: "dh-ngap-man" },
  "tay-mac": { sa: "tm-sa-mac", oc: "tm-oc-dao", nui: "tm-xich-nham", thanh: "tm-han-thon", phuc: "tm-phe-tich" },
};
const REGION_NAME: Record<RegionId, string> = { "nam-cuong": "Nam Cương", "bac-nguyen": "Bắc Nguyên", "trung-chau": "Trung Châu", "dong-hai": "Đông Hải", "tay-mac": "Tây Mạc" };
const TERRAIN_NAME: Record<SiteTerrain, string> = {
  nui: "Núi non", rung: "Rừng", nuoc: "Sông hồ", hang: "Hang hố", thanh: "Nơi người ở", phuc: "Phúc địa, bí cảnh", nguyen: "Đồng bằng, thảo nguyên",
  tuyet: "Đồng tuyết", chien: "Chiến trường", bien: "Hải vực", dao: "Đảo", sa: "Sa mạc", oc: "Ốc đảo",
};
/** Vực của từng địa danh */
export const SITE_REGION: Record<string, RegionId> = Object.fromEntries(WORLD_SITES.map(([id, , region]) => [id, region]));
/** Toạ độ địa danh trên tranh Ngũ Vực (pixel) */
export const SITE_AT: Record<string, [number, number]> = Object.fromEntries(WORLD_SITES.map(([id, , , , , at]) => [id, at]));
{
  const all = Object.values(EXPLORE_ZONES).flat();
  const tpl = (id: string) => all.find((z) => z.id === id)!;
  EXPLORE_ZONES[SITE_AREA] = WORLD_SITES.map(([id, name, region, terrain, ch, at, note]) => {
    const t = tpl(SITE_TEMPLATE[region][terrain] ?? Object.values(SITE_TEMPLATE[region])[0]!);
    return Z({
      id, name, src: "nguyen-tac", minRank: chapterRank(ch), danger: TERRAIN_DANGER[terrain],
      desc: `${note ? note + " " : ""}${TERRAIN_NAME[terrain]} ở ${REGION_NAME[region]} (nguyên tác, chương ${ch}). Game: sản vật, dã thú như ${t.name}.`,
      gather: t.gather, forage: t.forage, beasts: t.beasts, wildGu: t.wildGu, events: t.events,
      // toạ độ theo cả tranh Ngũ Vực (khung khu = cả tranh, xem areaRect)
      pos: [at[0] / 1536, at[1] / 1024],
    });
  });
}

export const ZONE_BY_ID: Record<string, ExploreZone> =
  Object.fromEntries(Object.values(EXPLORE_ZONES).flat().map((z) => [z.id, z]));

/** Vùng đang chọn (rơi về vùng đầu nếu không hợp lệ) */
export function zoneOf(areaKey: string, zoneId: string | undefined): ExploreZone {
  const list = zonesOf(areaKey);
  return list.find((z) => z.id === zoneId) ?? list[0];
}

/**
 * Vùng đi xa (không phải vùng lân cận của phe): tới bằng cách theo thương đội. Game: tốn thể lực mỗi lần đi / về.
 */
export const ROUTE_AREAS: Record<string, { name: string; desc: string; minRank: number; src: "nguyen-tac" | "tu-che" }> = {
  "thuong-doi": {
    name: "Đường thương đội Thương gia", minRank: 3, src: "nguyen-tac",
    desc: "Theo thương đội Thương gia rời núi nhà, qua Bạch Cốt sơn, Tuyết Lôi sơn, Hoàng Kim sơn tới thành Thương gia — đường Phương Nguyên đã đi ở tam chuyển.",
  },
};
ROUTE_AREAS["tam-xoa"] = {
  name: "Tam Xoa sơn", minRank: 3, src: "nguyen-tac",
  desc: "Ngọn núi ba chạc gần thành Thương gia, nơi có phúc địa truyền thừa Tam Vương — Cổ Sư chính tà từ khắp nơi kéo về; Phương Nguyên lên tứ chuyển ở đây.",
};
export const TRAVEL_STAMINA = 30; // game: theo thương đội đi hoặc về

export const DANGER_LABEL = ["", "An toàn", "Nguy hiểm", "Hiểm địa"] as const;
