import type { PathId } from "./paths";
import type { RegionId } from "./regions";

/**
 * Phe phái theo nguyên tác — đối chiếu với Saga of Gu (https://sagaofgu.com/factions/).
 * - tier: "nho" = thế lực nhỏ (khởi đầu), "sieu" = siêu thế lực, "thap-dai" = Thập Đại Cổ Phái / top 10 Trung Châu
 * - paths + bonus: lưu phái sở trường → tăng tỉ lệ tìm tài nguyên lưu phái đó (ảnh hưởng nhỏ)
 * - canon: true = lưu phái có căn cứ (trang Saga of Gu ghi rõ, hoặc theo Cổ/thành viên tiêu biểu);
 *          false = nguồn không nêu lưu phái → TẠM GÁN cho gameplay
 * - ref: trang nguồn để đối chiếu
 */
export type FactionTier = "nho" | "sieu" | "thap-dai";

export interface FactionDef {
  id: string;
  name: string;
  region: RegionId;
  tier: FactionTier;
  paths: PathId[];
  bonus: { resourceFindRate: number };
  desc: string;
  canon: boolean;
  ref: string;
}

const B = { resourceFindRate: 0.2 }; // +20% — chỉnh chung ở đây
const SOG = "https://sagaofgu.com/factions/";

export const FACTIONS: FactionDef[] = [
  // ───── Trung Châu: môn phái ─────
  { id: "linh-duyen", name: "Linh Duyên Trai", region: "trung-chau", tier: "thap-dai", paths: ["thuy", "luyen"], bonus: B, canon: true,
    ref: SOG + "spirit-affinity-house/",
    desc: "Một trong mười đại phái hàng đầu Trung Châu. Tổ sư Thủy Ni khai sáng thủy đạo; Mặc Dao nổi danh luyện đạo. Phong Cửu Ca xuất thân từ đây." },
  { id: "thien-lien", name: "Thiên Liên Phái", region: "trung-chau", tier: "thap-dai", paths: ["moc"], bonus: B, canon: false,
    ref: SOG + "heavenly-lotus-sect/",
    desc: "Thập Đại Cổ Phái, do Nguyên Liên Tiên Tôn sáng lập, căn cơ ở Thiên Trì. Đại trưởng lão Trần Y giữ chân truyền Nguyên Liên." },
  { id: "tien-hac", name: "Tiên Hạc Môn", region: "trung-chau", tier: "thap-dai", paths: ["phong"], bonus: B, canon: false,
    ref: SOG + "immortal-crane-sect/",
    desc: "Thập Đại Cổ Phái, mạnh hơn cả siêu gia tộc Nam Cương. Phương Chính bái nhập nơi đây." },
  { id: "chien-tien", name: "Chiến Tiên Môn", region: "trung-chau", tier: "thap-dai", paths: ["tho"], bonus: B, canon: false,
    ref: SOG + "combat-immortal-sect/",
    desc: "Thập Đại Cổ Phái. Thạch Lôi của môn là cao thủ thổ đạo kiêm biến hóa đạo." },
  { id: "phong-van", name: "Phong Vân Trang", region: "trung-chau", tier: "thap-dai", paths: ["phong", "van"], bonus: B, canon: false,
    ref: SOG + "wind-cloud-manor/",
    desc: "Thập Đại Cổ Phái, đồng thời là một tiên Cổ ốc." },
  { id: "co-hon", name: "Cổ Hồn Môn", region: "trung-chau", tier: "thap-dai", paths: ["hon"], bonus: B, canon: false,
    ref: SOG + "ancient-soul-sect/",
    desc: "Được nhắc tên cùng các đại phái hàng đầu Trung Châu." },
  { id: "thien-do", name: "Thiên Đố Phái", region: "trung-chau", tier: "thap-dai", paths: ["quang"], bonus: B, canon: false,
    ref: SOG + "heavens-envy-sect/",
    desc: "Được nhắc tên cùng các đại phái hàng đầu Trung Châu." },
  { id: "son-xuyen", name: "Sơn Xuyên Đường", region: "trung-chau", tier: "nho", paths: ["luyen"], bonus: B, canon: true,
    ref: SOG + "shan-chuan-hall/",
    desc: "Thế lực nhỏ ở Trung Châu, chuyên về luyện đạo." },

  // ───── Nam Cương: gia tộc ─────
  { id: "co-nguyet", name: "Cổ Nguyệt gia", region: "nam-cuong", tier: "nho", paths: ["nguyet"], bonus: B, canon: true,
    ref: SOG + "gu-yue-clan/",
    desc: "Một trong ba gia tộc trên Thanh Mao Sơn, Cổ đặc trưng là Nguyệt Quang Cổ hình trăng lưỡi liềm. Quê hương của Phương Nguyên." },
  { id: "bach", name: "Bạch gia", region: "nam-cuong", tier: "nho", paths: ["thuy"], bonus: B, canon: true,
    ref: SOG + "bai-clan/",
    desc: "Gia tộc cỡ vừa ở thác nước sau núi Thanh Mao Sơn, Cổ đặc trưng là Khê Lưu Cổ. Quê của Bạch Ngưng Băng." },
  { id: "hung", name: "Hùng gia", region: "nam-cuong", tier: "nho", paths: ["luc"], bonus: B, canon: true,
    ref: SOG + "xiong-clan/",
    desc: "Gia tộc ở tiền sơn Thanh Mao Sơn, Cổ đặc trưng là Hùng Lực Cổ. Hùng Lực từng là đệ nhất lực sĩ trên núi." },
  { id: "vo", name: "Võ gia", region: "nam-cuong", tier: "sieu", paths: ["luc", "phong"], bonus: B, canon: true,
    ref: SOG + "wu-clan/",
    desc: "Siêu thế lực đứng đầu Nam Cương. Có truyền thừa lực đạo cổ xưa của Võ Cơ nương nương; Võ Dung tu phong đạo." },
  { id: "thuong", name: "Thương gia", region: "nam-cuong", tier: "sieu", paths: ["tin"], bonus: B, canon: false,
    ref: SOG + "shang-clan/",
    desc: "Siêu gia tộc giàu nhất Nam Cương, chỉ đứng sau Võ gia. Thương gia thành phủ trọn núi Thương Lương với hơn vạn cửa tiệm." },
  { id: "ha-nc", name: "Hạ gia", region: "nam-cuong", tier: "sieu", paths: ["quang", "tri"], bonus: B, canon: true,
    ref: SOG + "xia-clan/",
    desc: "Siêu gia tộc chính đạo, mạnh về quang đạo và trí đạo; có năm Cổ Tiên trí đạo, dẫn đầu Nam Cương về trí đạo." },
  { id: "thiet", name: "Thiết gia", region: "nam-cuong", tier: "sieu", paths: ["kim"], bonus: B, canon: false,
    ref: SOG + "tie-clan/",
    desc: "Siêu gia tộc nhất lưu, trụ cột truy bắt ma đạo. Tháp Trấn Ma là biểu tượng chính đạo; có tiên Cổ ốc Phong Hỏa Đài." },
  { id: "ba", name: "Ba gia", region: "nam-cuong", tier: "sieu", paths: ["luc"], bonus: B, canon: false,
    ref: SOG + "ba-clan/",
    desc: "Một trong mười ba siêu gia tộc chính đạo, gia tộc duy nhất có thể sánh với Võ gia." },
  { id: "kieu", name: "Kiều gia", region: "nam-cuong", tier: "sieu", paths: ["moc"], bonus: B, canon: false,
    ref: SOG + "qiao-clan/",
    desc: "Siêu gia tộc chính đạo, nổi tiếng với Mị Hoặc Trà; liên hôn với Võ gia hàng vạn năm." },

  // ───── Bắc Nguyên: bộ tộc ─────
  { id: "cat", name: "Cát tộc", region: "bac-nguyen", tier: "nho", paths: ["no"], bonus: B, canon: false,
    ref: SOG + "ge-tribe/",
    desc: "Từng là bộ tộc lớn nhưng bị buộc phải di cư, suy yếu đến mức không nuôi nổi bầy sói khổng lồ." },
  { id: "yen", name: "Yến tộc", region: "bac-nguyen", tier: "nho", paths: ["phong"], bonus: B, canon: true,
    ref: SOG + "yan-tribe/",
    desc: "Nổi tiếng phòng thủ ở Bắc Nguyên, dùng Phong Chướng Cổ ngũ chuyển làm lớp vỏ bảo hộ." },
  { id: "dong-phuong", name: "Đông Phương tộc", region: "bac-nguyen", tier: "sieu", paths: ["tri"], bonus: B, canon: true,
    ref: SOG + "dong-fang-tribe/",
    desc: "Siêu bộ tộc có nhiều Cổ Tiên; tộc trưởng Đông Phương Vũ Lượng là Cổ Sư trí đạo, có truyền thừa trí đạo của Đông Phương Trường Phàm." },
  { id: "luu", name: "Lưu tộc", region: "bac-nguyen", tier: "sieu", paths: ["luc"], bonus: B, canon: false,
    ref: SOG + "liu-tribe/",
    desc: "Siêu bộ tộc, tinh binh Bạch Giáp Quân đi bộ mà nhanh hơn cả kỵ binh Hắc Kỳ." },
  { id: "hac", name: "Hắc tộc", region: "bac-nguyen", tier: "sieu", paths: ["luc"], bonus: B, canon: false,
    ref: SOG + "hei-tribe/",
    desc: "Bộ tộc huyết mạch Hoàng Kim, có nhiều Cổ Tiên; tộc trưởng Hắc Lâu Lan. Về sau bị Bạch Túc tộc thôn tính." },
  { id: "ma", name: "Mã tộc", region: "bac-nguyen", tier: "sieu", paths: ["no"], bonus: B, canon: false,
    ref: SOG + "ma-tribe/",
    desc: "Bộ tộc huyết mạch Hoàng Kim, không ngừng thu nạp các bộ tộc khác để tranh Vương Đình. Có Mã Hồng Vận, Mã Tôn." },

  // ───── Đông Hải: gia tộc ─────
  { id: "tham", name: "Thẩm gia", region: "dong-hai", tier: "sieu", paths: ["am"], bonus: B, canon: true,
    ref: SOG + "shen-clan/",
    desc: "Siêu thế lực, tổng bộ trên Tử Đàn Vạn Tước Đảo. Lục Âm Trà đặc trưng cần cao thủ luyện Cổ, nguyên liệu thuộc âm đạo." },
  { id: "tong", name: "Tống gia", region: "dong-hai", tier: "sieu", paths: ["tri", "thuy"], bonus: B, canon: true,
    ref: SOG + "song-clan/",
    desc: "Cự đầu trấn giữ Đông Hải hàng trăm năm, top 10 siêu thế lực. Tống Giai Đan là một trong ba cao thủ trí đạo hàng đầu Đông Hải." },
  { id: "to", name: "Tô gia", region: "dong-hai", tier: "sieu", paths: ["thuy"], bonus: B, canon: true,
    ref: SOG + "su-clan/",
    desc: "Siêu thế lực chính đạo, buôn tài nguyên thủy đạo; Tô Thần là Cổ Tiên thất chuyển chuyên trị liệu." },
  { id: "nam-cung", name: "Nam Cung gia", region: "dong-hai", tier: "sieu", paths: ["tri"], bonus: B, canon: true,
    ref: SOG + "nan-gong-clan/",
    desc: "Siêu thế lực chính đạo, mạnh về trí đạo; Cổ Tiên trí đạo Hoa An nương nhờ nơi đây." },
  { id: "hoa", name: "Hoa gia", region: "dong-hai", tier: "sieu", paths: ["van"], bonus: B, canon: true,
    ref: SOG + "hua-clan/",
    desc: "Siêu thế lực chính đạo, tinh thông vân đạo, giỏi thám hiểm Hắc Bạch Thiên; có chiến hạm bát chuyển Thanh Vân Hỏa Tinh." },

  // ───── Tây Mạc: gia tộc ─────
  { id: "hoang", name: "Hoàng gia", region: "tay-mac", tier: "nho", paths: ["tho"], bonus: B, canon: false,
    ref: SOG + "huang-clan-western-desert/",
    desc: "Thế lực thượng tầng hàng trăm năm ở ốc đảo Sa Tỉnh, chiếm tài nguyên trung tâm; các thế lực nhỏ vùng rìa đều thần phục." },
  { id: "phuong", name: "Phương gia", region: "tay-mac", tier: "sieu", paths: ["tri"], bonus: B, canon: true,
    ref: SOG + "fang-clan/",
    desc: "Siêu thế lực nổi danh về Cổ ốc; nhị thái thượng trưởng lão Phương Địa Trường là cao thủ trí đạo." },
  { id: "duong", name: "Đường gia", region: "tay-mac", tier: "sieu", paths: ["mong"], bonus: B, canon: true,
    ref: SOG + "tang-clan/",
    desc: "Siêu thế lực, sáu mươi năm thám hiểm mộng cảnh của Đạo Thiên Ma Tôn; nền tảng mộng đạo sâu nhất Ngũ Vực." },
  { id: "dong", name: "Đổng gia", region: "tay-mac", tier: "sieu", paths: ["tho"], bonus: B, canon: true,
    ref: SOG + "dong-clan/",
    desc: "Siêu gia tộc chính đạo, chuyên thổ đạo; có tiên Cổ ốc thất chuyển Xích Hà Luân." },
  { id: "tich", name: "Tích gia", region: "tay-mac", tier: "sieu", paths: ["phong"], bonus: B, canon: false,
    ref: SOG + "xi-clan/",
    desc: "Lão tổ bát chuyển Tích Kiến Bình xuất quan trấn áp cao thủ khắp Đại Mạc, đoạt Thiên Nguyện Thụ." },
];

export const TIER_LABEL: Record<FactionTier, string> = {
  "nho": "Thế lực nhỏ",
  "sieu": "Siêu thế lực",
  "thap-dai": "Thập Đại Cổ Phái",
};

/**
 * Chữ Hán trên triện của thế lực (gia tộc: họ; môn phái: hai chữ chính).
 * Chuyển từ tên Hán Việt + tên pinyin ở trang sagaofgu. Tự chuyển, chưa đối chiếu bản gốc chữ Hán:
 * Cát 葛, Yến 燕, Hoa 華, Tích 席, Thiên Liên 天蓮 — chờ người chơi chốt.
 */
export const FACTION_HAN: Record<string, string> = {
  "linh-duyen": "靈緣", "thien-lien": "天蓮", "tien-hac": "仙鶴", "chien-tien": "戰仙", "phong-van": "風雲",
  "co-hon": "古魂", "thien-do": "天妒", "son-xuyen": "山川",
  "co-nguyet": "古月", "bach": "白", "hung": "熊", "vo": "武", "thuong": "商", "ha-nc": "夏", "thiet": "鐵", "ba": "巴", "kieu": "喬",
  "cat": "葛", "yen": "燕", "dong-phuong": "東方", "luu": "劉", "hac": "黑", "ma": "馬",
  "tham": "沈", "tong": "宋", "to": "蘇", "nam-cung": "南宮", "hoa": "華",
  "hoang": "黃", "phuong": "方", "duong": "唐", "dong": "董", "tich": "席",
};

export const factionById = (id: string) => FACTIONS.find((f) => f.id === id);
export const factionsInRegion = (r: RegionId) => FACTIONS.filter((f) => f.region === r);
