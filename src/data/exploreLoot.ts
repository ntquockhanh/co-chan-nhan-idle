/**
 * Vật liệu nhặt được khi thám hiểm (phàm cấp, dùng luyện Cổ / giao nhiệm vụ).
 * id trùng Vật liệu phổ (materials.ts) để xem hình & thông tin.
 * Nguyên thạch chỉ có MỘT loại theo nguyên tác — không còn "tinh thạch" theo lưu phái.
 * value: giá trị quy đổi khi giao nhiệm vụ (game); weight: độ phổ biến; path: lưu phái (vực/phe ảnh hưởng tỉ lệ).
 */
import type { PathId } from "./paths";

export interface LootDef {
  id: string;
  name: string;
  value: number;
  weight: number;
  path?: PathId;
}

/** Nhặt được dọc đường */
export const GATHER_LOOT: LootDef[] = [
  { id: "intimate-grass", name: "Thân Mật Thảo", value: 1, weight: 10, path: "moc" },
  { id: "arrow-bamboo", name: "Tiễn Trúc", value: 1, weight: 8, path: "tinh" },
  { id: "blood-sickle-grass", name: "Huyết Liêm Thảo", value: 2, weight: 6, path: "huyet" },
  { id: "charcoal-stones", name: "Than đá", value: 2, weight: 6, path: "viem" },
  { id: "ginseng-roots", name: "Rễ nhân sâm", value: 3, weight: 4, path: "moc" },
  { id: "chaotic-sky-copper", name: "Hỗn Thiên Đồng", value: 4, weight: 3, path: "kim" },
  { id: "eagle-egg", name: "Trứng ưng", value: 6, weight: 1.5, path: "phong" },
  { id: "jade-rock", name: "Ngọc thạch", value: 8, weight: 1, path: "tho" },
];

/**
 * Vật liệu theo vùng thám hiểm (exploreZones.ts). Phần lớn id trùng Vật liệu phổ (tên nguyên tác / Saga of Gu);
 * vài món phổ thông do game tự đặt (id tiếng Việt).
 */
export const ZONE_LOOT: LootDef[] = [
  // thực vật
  { id: "spear-tip-bamboo", name: "Thương Tiêm Trúc", value: 2, weight: 5, path: "kim" },
  { id: "moonlight-mushroom", name: "Nguyệt Quang Cô", value: 3, weight: 4, path: "nguyet" },
  { id: "smelly-fly-flowers", name: "Xú Dăng Hoa", value: 2, weight: 5, path: "doc" },
  { id: "nether-grass", name: "U Minh Thảo", value: 4, weight: 2, path: "hon" },
  { id: "young-autumn-grass", name: "Thu Thảo non", value: 1, weight: 8, path: "moc" },
  { id: "wind-knot-grass", name: "Phong Kết Thảo", value: 3, weight: 4, path: "phong" },
  { id: "upstream-grass", name: "Nghịch Lưu Thảo", value: 3, weight: 4, path: "thuy" },
  { id: "red-axe-flowers", name: "Hồng Phủ Hoa", value: 2, weight: 5, path: "luc" },
  { id: "earth-roots", name: "Địa căn", value: 2, weight: 5, path: "tho" },
  { id: "underground-moss", name: "Địa Hạ Đài", value: 2, weight: 4, path: "am" },
  { id: "fire-date", name: "Hỏa Táo", value: 4, weight: 3, path: "viem" },
  { id: "white-python-grass", name: "Bạch Mãng Thảo", value: 3, weight: 3, path: "doc" },
  { id: "thao-duoc", name: "Thảo dược dại", value: 1, weight: 8, path: "moc" },
  // khoáng, đất, cát
  { id: "pragna-copper", name: "Bát Nhã Đồng", value: 5, weight: 2, path: "kim" },
  { id: "snow-flower-copper", name: "Tuyết Hoa Đồng", value: 5, weight: 2, path: "bang" },
  { id: "purple-gold-rock", name: "Tử Kim Thạch", value: 6, weight: 1.5, path: "kim" },
  { id: "bloodstone-ore", name: "Huyết Thạch Quặng", value: 5, weight: 2, path: "huyet" },
  { id: "gutstones", name: "Đảm Thạch", value: 4, weight: 2, path: "luc" },
  { id: "laughter-stones", name: "Tiếu Thạch", value: 3, weight: 3, path: "tri" },
  { id: "star-stones", name: "Tinh thạch", value: 7, weight: 1, path: "tinh" },
  { id: "skull-stones", name: "Lô Cốt Thạch", value: 6, weight: 1.5, path: "cot" },
  { id: "quang-sat", name: "Quặng sắt", value: 2, weight: 6, path: "kim" },
  { id: "yellow-mud", name: "Hoàng nê", value: 1, weight: 7, path: "tho" },
  { id: "rotten-swamp-mud", name: "Hủ Trạch Nê", value: 2, weight: 6, path: "doc" },
  { id: "green-pond-rotten-soil", name: "Thanh Đàm Hủ Thổ", value: 3, weight: 3, path: "tho" },
  { id: "mud-core", name: "Nê hạch", value: 6, weight: 1, path: "tho" },
  { id: "purple-sand", name: "Tử sa", value: 3, weight: 4, path: "tho" },
  { id: "salt-sand", name: "Diêm sa", value: 1, weight: 7, path: "thuy" },
  { id: "sand-gull-soil", name: "Sa Âu Thổ", value: 2, weight: 4, path: "tho" },
  // nước, biển, băng
  { id: "spiral-seashell", name: "Ốc xoắn", value: 1, weight: 7, path: "thuy" },
  { id: "coral-group", name: "Quần san hô", value: 4, weight: 3, path: "thuy" },
  { id: "giant-music-shell", name: "Cự Nhạc Bối", value: 7, weight: 1, path: "am" },
  { id: "ordinary-mucus", name: "Dịch ốc thường", value: 1, weight: 6, path: "thuy" },
  { id: "ice-tears", name: "Băng lệ", value: 5, weight: 2, path: "bang" },
  { id: "frost-qi", name: "Sương khí", value: 4, weight: 2, path: "bang" },
  // khác
  { id: "twelve-eagle-nests", name: "Thập Nhị Ưng Sào", value: 9, weight: 0.6, path: "phong" },
  { id: "xuong-thu-cu", name: "Xương thú cũ", value: 2, weight: 5, path: "cot" },
  // đường thương đội (tam chuyển)
  { id: "rush-thunder-stone", name: "Bôn Lôi Thạch", value: 14, weight: 0.6, path: "loi" },
  { id: "desolate-beast-bone", name: "Hoang thú cốt", value: 12, weight: 0.8, path: "cot" },
  { id: "lightning-water", name: "Lôi thủy", value: 10, weight: 1.5, path: "loi" },
];

/** Thu từ dã thú đánh bại */
export const BEAST_LOOT: Record<string, { id: string; name: string; value: number; chance: number }[]> = {
  // ── tứ chuyển (Tam Xoa sơn): vật liệu theo wiki Cổ Tiên Lộ, tỉ lệ game đặt ──
  "ac-khuyen": [{ id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.6 }, { id: "nanh-thu", name: "Nanh thú", value: 2, chance: 0.5 }],
  "soi-gio": [{ id: "long-bom-soi-gio", name: "Lông bờm sói Gió", value: 6, chance: 0.8 }, { id: "nanh-thu", name: "Nanh thú", value: 2, chance: 0.5 }],
  "soi-rau-doc": [{ id: "tui-doc-soi-rau-doc", name: "Túi độc sói Râu Độc", value: 6, chance: 0.8 }, { id: "fresh-blood", name: "Máu tươi", value: 1, chance: 0.5 }],
  "qua-anh": [{ id: "long-qua-anh", name: "Lông quạ Ảnh", value: 6, chance: 0.8 }],
  "dia-thu": [{ id: "vuot-dia-thu", name: "Vuốt Địa Thử", value: 6, chance: 0.8 }, { id: "tinh-thiet", name: "Tinh thiết", value: 6, chance: 0.3 }],
  "da-lang": [
    { id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.7 },
    { id: "fresh-blood", name: "Máu tươi", value: 1, chance: 0.5 },
  ],
  "heo-rung": [
    { id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.8 },
    { id: "fresh-blood", name: "Máu tươi", value: 1, chance: 0.6 },
  ],
  "cho-hoang": [{ id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.5 }, { id: "nanh-thu", name: "Nanh thú", value: 2, chance: 0.4 }],
  "tho-nui": [{ id: "long-tho", name: "Lông thỏ", value: 1, chance: 0.8 }],
  "huou-nui": [{ id: "sung-huou", name: "Sừng hươu", value: 4, chance: 0.5 }, { id: "fresh-blood", name: "Máu tươi", value: 1, chance: 0.6 }],
  "doi-hang": [{ id: "canh-doi", name: "Cánh dơi", value: 2, chance: 0.7 }],
  "ran-rung": [{ id: "tui-doc", name: "Túi độc", value: 4, chance: 0.5 }, { id: "vay-ran", name: "Vảy rắn", value: 2, chance: 0.6 }],
  "chim-ung": [{ id: "long-ung", name: "Lông ưng", value: 3, chance: 0.7 }, { id: "eagle-egg", name: "Trứng ưng", value: 6, chance: 0.1 }],
  "coc-dam": [{ id: "jade-toad-drool", name: "Ngọc Thiềm Tiên", value: 5, chance: 0.25 }, { id: "tui-doc", name: "Túi độc", value: 4, chance: 0.3 }],
  "cua-dam": [{ id: "swamp-crab-corpse", name: "Xác cua đầm lầy", value: 4, chance: 0.6 }],
  "thach-hau": [{ id: "jade-rock", name: "Ngọc thạch", value: 8, chance: 0.2 }, { id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.5 }],
  "dien-lang": [{ id: "long-dien-lang", name: "Lông Điện Lang", value: 4, chance: 0.6 }, { id: "fresh-blood", name: "Máu tươi", value: 1, chance: 0.5 }],
  "dung-dien-lang": [{ id: "long-dien-lang", name: "Lông Điện Lang", value: 4, chance: 0.9 }, { id: "nanh-thu", name: "Nanh thú", value: 2, chance: 0.6 }, { id: "beast-soul", name: "Thú hồn", value: 8, chance: 0.08 }],
  "gau-nui": [{ id: "mat-gau", name: "Mật gấu", value: 8, chance: 0.4 }, { id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.9 }],
  "tho-ma": [{ id: "earth-horse-tail-hair", name: "Lông đuôi thổ mã", value: 6, chance: 0.6 }, { id: "earth-horse-eyes", name: "Mắt thổ mã", value: 8, chance: 0.2 }],
  "da-nguu": [{ id: "wild-bull-eyeball", name: "Nhãn cầu dã ngưu", value: 6, chance: 0.4 }, { id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 0.9 }],
  "ca-sau": [{ id: "crocodile-flesh", name: "Thịt cá sấu", value: 5, chance: 0.8 }, { id: "vay-ran", name: "Vảy rắn", value: 2, chance: 0.3 }],
  "hong-cham-hat": [{ id: "red-needle-scorpion", name: "Hồng Châm Hạt", value: 7, chance: 0.5 }, { id: "tui-doc", name: "Túi độc", value: 4, chance: 0.5 }],
  "loi-man": [{ id: "deepsea-lightning-eels", name: "Thâm hải lôi man", value: 8, chance: 0.5 }],
  "da-tru-vuong": [{ id: "fresh-beast-skins", name: "Da thú tươi", value: 2, chance: 1 }, { id: "nanh-thu", name: "Nanh thú", value: 2, chance: 1 }, { id: "beast-soul", name: "Thú hồn", value: 8, chance: 0.3 }],
  "cuong-dien-lang": [{ id: "long-dien-lang", name: "Lông Điện Lang", value: 4, chance: 1 }, { id: "lightning-water", name: "Lôi thủy", value: 10, chance: 0.25 }, { id: "beast-soul", name: "Thú hồn", value: 8, chance: 0.3 }],
  "anh-bao": [{ id: "vanishing-shadow-leopard-fur", name: "Lông Ảnh Báo", value: 12, chance: 0.6 }, { id: "vanishing-shadow-leopard-eyes", name: "Mắt Ảnh Báo", value: 15, chance: 0.2 }],
  "phi-hung": [{ id: "flying-bear-flesh-and-blood", name: "Huyết nhục phi hùng", value: 14, chance: 0.5 }, { id: "mat-gau", name: "Mật gấu", value: 8, chance: 0.6 }],
  "loi-quan-lang": [
    { id: "thunder-crown-wolf-fur", name: "Lông Lôi Quan Lang", value: 10, chance: 0.6 },
    { id: "thunder-crown-wolf-blood", name: "Máu Lôi Quan Lang", value: 12, chance: 0.4 },
    { id: "thunder-crown-wolf-bones", name: "Xương Lôi Quan Lang", value: 12, chance: 0.3 },
    { id: "thunder-crown-wolf-eyes", name: "Mắt Lôi Quan Lang", value: 15, chance: 0.15 },
    { id: "beast-soul", name: "Thú hồn", value: 8, chance: 0.15 },
  ],
};

/**
 * Vật liệu tứ chuyển theo wiki Cổ Tiên Lộ (dùng trong cổ phương Cổ tứ chuyển — data/recipesTu.ts).
 * Tên theo wiki đó; giá trị, nơi rơi do game đặt (thú tứ chuyển, Tam Xoa sơn).
 */
export const CTL_MATS: LootDef[] = [
  { id: "tinh-thiet", name: "Tinh thiết", value: 6, weight: 3, path: "kim" },
  { id: "long-qua-anh", name: "Lông quạ Ảnh", value: 6, weight: 3, path: "anh" },
  { id: "long-bom-soi-gio", name: "Lông bờm sói Gió", value: 6, weight: 3, path: "phong" },
  { id: "tui-doc-soi-rau-doc", name: "Túi độc sói Râu Độc", value: 6, weight: 3, path: "doc" },
  { id: "vuot-dia-thu", name: "Vuốt Địa Thử", value: 6, weight: 3, path: "tho" },
  { id: "bang-tuyen-tinh", name: "Băng tuyền tinh", value: 20, weight: 0.6, path: "bang" },
  { id: "vay-thuy-mang", name: "Vảy thủy mãng", value: 12, weight: 1, path: "thuy" },
  { id: "vay-ban-long", name: "Vảy Bàn Long", value: 30, weight: 0.3, path: "bien" },
  { id: "mat-bach-thu-vuong", name: "Mắt Bách Thú Vương", value: 25, weight: 0 },
  { id: "xich-nham-hoa-tuy", name: "Xích Nham Hỏa Tủy", value: 25, weight: 0.3, path: "viem" },
  { id: "suong-truc-linh-lo", name: "Sương Trúc Linh Lộ", value: 25, weight: 0.3, path: "moc" },
  { id: "hoang-tho-tinh-sa", name: "Hoàng Thổ Tinh Sa", value: 25, weight: 0.3, path: "tho" },
  { id: "bac-phong-han-phach", name: "Bắc Phong Hàn Phách", value: 25, weight: 0.3, path: "bang" },
];

export const BEE_HIVE = { id: "frenzy-needle-bee-hives", name: "Tổ ong Cuồng Châm", value: 5 };

const ALL = [...GATHER_LOOT, ...ZONE_LOOT, ...Object.values(BEAST_LOOT).flat(), BEE_HIVE, ...CTL_MATS];
export const LOOT_BY_ID: Record<string, { id: string; name: string; value: number }> =
  Object.fromEntries(ALL.map((l) => [l.id, l]));
export const lootName = (id: string) => LOOT_BY_ID[id]?.name ?? id;
