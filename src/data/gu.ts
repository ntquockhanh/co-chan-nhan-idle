import { guArtSrcs } from "./art";
import type { PathId } from "./paths";
import { CTL_GU, guNameKey } from "./guCtl";
import { GU_HAN, SOG_GU_INFO } from "./guSog";

/**
 * Cổ phổ — Cổ trùng chuyển 1–5 (Cổ Sư phàm nhân), tổng hợp từ Saga of Gu (https://sagaofgu.com/gu/).
 *
 * - Chỉ lấy Cổ mà trang ghi rõ chuyển số 1–5 (trang có 1.053 Cổ, 650 Cổ chưa ghi chuyển).
 * - en: tên tiếng Anh trên trang để tra cứu: https://sagaofgu.com/gu/ → tìm theo tên.
 * - name: tên Hán Việt. Cổ nổi tiếng theo bản dịch quen thuộc; Cổ ít gặp là tên game tạm dịch.
 * - path + pathSrc: "sog" = trang ghi rõ lưu phái; "suy" = game suy theo tên/công dụng; null = chưa rõ.
 * - desc: tóm tắt công dụng (diễn đạt lại, không trích nguyên văn).
 * Danh sách này chưa đầy đủ 100%: trang không phải Cổ nào cũng có chuyển số/công dụng.
 */
export type GuKind =
  | "cong"   // tấn công
  | "thu"    // phòng ngự
  | "dong"   // di chuyển / phi hành
  | "tri"    // trị liệu
  | "tham"   // trinh sát / dò xét
  | "tru"    // trữ vật / Cổ ốc
  | "tang"   // tăng cường / biến thân chiến đấu
  | "tu"     // tu luyện (xá lợi, tửu trùng…)
  | "no"     // nô dịch / khống thú
  | "phu"    // phụ trợ khác
  | "chua";  // chưa phân loại (Cổ bổ sung từ wiki Cổ Tiên Lộ, chưa có mô tả)

export const GU_KIND_LABEL: Record<GuKind, string> = {
  cong: "Tấn công", thu: "Phòng ngự", dong: "Di chuyển", tri: "Trị liệu", tham: "Trinh sát",
  tru: "Trữ vật", tang: "Tăng cường", tu: "Tu luyện", no: "Nô dịch", phu: "Phụ trợ", chua: "Chưa phân loại",
};

export interface GuDef {
  id: string;
  name: string;
  en: string;
  rank: 1 | 2 | 3 | 4 | 5;
  kind: GuKind;
  path: PathId | null;
  /** sog = Saga of Gu ghi rõ · suy = game suy · ctl = theo wiki Cổ Tiên Lộ */
  pathSrc: "sog" | "suy" | "ctl" | null;
  /** lưu phái phụ (Cổ đa lưu phái, theo wiki Cổ Tiên Lộ) */
  paths2?: PathId[];
  desc: string;
  /** nguồn mục: sog = Saga of Gu (đầy đủ) · ctl = chỉ tên/chuyển/lưu phái từ wiki Cổ Tiên Lộ */
  src: "sog" | "ctl";
  /** tên Hán tự (theo wiki Cổ Tiên Lộ) */
  han?: string;
  /** dữ kiện Saga of Gu: người sở hữu, chương đầu, loại hiệu quả, tên gốc khác, chuyển theo thời điểm */
  owners?: string[];
  chapter?: number;
  effect?: string;
  aka?: string[];
  rankNote?: string;
}

// [tên Anh, tên Hán Việt, chuyển, loại, lưu phái, 1 = trang ghi rõ lưu phái, công dụng]
type Row = [string, string, GuDef["rank"], GuKind, PathId | "", 0 | 1, string];

const ROWS: Row[] = [
  // ───────── Nhất chuyển ─────────
  ["Moonlight Gu", "Nguyệt Quang Cổ", 1, "cong", "nguyet", 0, "Cổ đặc trưng của Cổ Nguyệt gia, phóng nguyệt nhận xanh nhạt."],
  ["Little Light Gu", "Tiểu Quang Cổ", 1, "phu", "quang", 0, "Phụ trợ Nguyệt Quang Cổ, gần gấp đôi uy lực nguyệt nhận."],
  ["Liquor Worm", "Tửu Trùng", 1, "tu", "", 0, "Tinh luyện chân nguyên, đẩy tu vi lên một tiểu cảnh giới."],
  ["Green Copper Relic Gu", "Thanh Đồng Xá Lợi Cổ", 1, "tu", "", 0, "Giúp Cổ Sư nhất chuyển tăng tu vi trong đại cảnh giới."],
  ["Jade Skin Gu", "Ngọc Bì Cổ", 1, "thu", "", 0, "Màng ngọc bảo vệ thân, liên tục tiêu chân nguyên khi bật."],
  ["Beast Skin Gu", "Thú Bì Cổ", 1, "thu", "", 0, "Cổ phòng ngự dòng da phổ biến nhất, rẻ hơn Thạch Bì Cổ."],
  ["Bronze Skin Gu", "Đồng Bì Cổ", 1, "thu", "", 0, "Da ánh vàng đồng, tăng mạnh phòng ngự."],
  ["Black Boar Gu", "Hắc Thỉ Cổ", 1, "tang", "luc", 0, "Vĩnh viễn tăng sức lực, cộng dồn với Bạch Thỉ Cổ."],
  ["White Boar Gu", "Bạch Thỉ Cổ", 1, "tang", "luc", 0, "Vĩnh viễn tăng sức lực lên ngang một con heo rừng."],
  ["Flower Boar Gu", "Hoa Thỉ Cổ", 1, "tang", "luc", 0, "Tạm thêm sức một con heo, lâu hơn Man Lực Thiên Ngưu Cổ."],
  ["Brute Force Longhorn Beetle Gu", "Man Lực Thiên Ngưu Cổ", 1, "tang", "luc", 0, "Chốc lát có sức trâu, tốn nhiều chân nguyên."],
  ["Yellow Camel Longhorn Beetle Gu", "Hoàng Đà Thiên Ngưu Cổ", 1, "tang", "luc", 0, "Cổ trong kho học đường, từng bị Phương Nguyên bỏ lại."],
  ["Jin Strength Gu", "Cân Lực Cổ", 1, "tang", "luc", 1, "Vĩnh viễn tăng một cân sức lực."],
  ["Bone Spear Gu", "Cốt Thương Cổ", 1, "cong", "cot", 0, "Cổ tấn công nền của truyền thừa bạch cốt."],
  ["Clear Wind Wheel Gu", "Thanh Phong Luân Cổ", 1, "dong", "phong", 1, "Lốc xanh dưới chân, tăng tốc di chuyển."],
  ["Green Silk Gu", "Thanh Ti Cổ", 1, "thu", "", 0, "Mọc tóc thành áo tơi che cả người lẫn tọa kỵ."],
  ["Inch of Time Gu", "Thốn Âm Cổ", 1, "phu", "tru", 1, "Tăng tốc thời gian cho vật khác, không dùng lên người."],
  ["Flash Blink Gu", "Thiểm Quang Cổ", 1, "phu", "quang", 0, "Tiêu hao; chớp sáng gây lóa, khắc chế Ảnh Tùy Cổ."],
  ["Sandpit Gu", "Sa Khanh Cổ", 1, "phu", "tho", 0, "Tạo hố cát tức thì trên sa mạc."],
  ["Scarecrow Gu", "Thảo Nhân Cổ", 1, "phu", "moc", 0, "Bù nhìn cỏ làm bia tập, tự hồi phục."],
  ["Signal Gu", "Tín Hiệu Cổ", 1, "phu", "", 0, "Bay lên nổ sáng, nhìn thấy từ rất xa."],
  ["Star Dart Gu", "Tinh Phiêu Cổ", 1, "cong", "tinh", 0, "Tinh Cổ phổ biến, thường kèm hóa thạch hình phi tiêu."],
  ["Stealth Rock Gu", "Ẩn Thạch Cổ", 1, "phu", "", 0, "Ẩn thân thể, nhưng quần áo và máu vẫn lộ."],
  ["Formation Heart Gu", "Trận Tâm Cổ", 1, "phu", "", 0, "Lõi cơ bản khi bày Cổ trận."],
  ["Dog Enslavement Gu", "Nô Khuyển Cổ", 1, "no", "no", 0, "Nô dịch chó."],
  ["Fish Enslavement Gu", "Nô Ngư Cổ", 1, "no", "no", 0, "Nô dịch cá; có các bản nhất tới tam chuyển."],
  ["Bookworm", "Thư Trùng", 1, "phu", "", 0, "Hiếm, vừa ra chợ là bị mua sạch."],
  ["Chimney Smoke Gu", "Xuy Yên Cổ", 1, "phu", "", 0, "Hun khói thức ăn, cũng dùng được khi chiến đấu."],
  ["Exploding Egg Gu", "Bạo Đản Cổ", 1, "phu", "", 0, "Chìa mở cột đỏ của một truyền thừa trên Tam Xoa Sơn."],
  ["Swimword Gu", "Du Tự Cổ", 1, "phu", "tin", 0, "Tạo và đổi chữ trên cờ, bảng hiệu."],
  ["Vine Information Gu", "Đằng Tín Cổ", 1, "phu", "tin", 0, "Thương gia thành cho đấu sĩ thuê để ghi thứ hạng."],
  ["Lurking Soul Coat Gu", "Tiềm Hồn Y Cổ", 1, "phu", "hon", 0, "Che dao động linh hồn; công thức trải từ nhất tới ngũ chuyển."],
  ["Life Force Boosting Gu", "Tăng Sinh Cơ Cổ", 1, "tri", "", 0, "Giữ ổn định quá trình biến thành thi vương."],
  ["Life Breath Grass", "Sinh Tức Thảo", 1, "phu", "moc", 0, "Nguyên liệu luyện Tình Sinh Biệt Ly."],

  // ───────── Nhị chuyển ─────────
  ["Moonglow Gu", "Nguyệt Mang Cổ", 2, "cong", "nguyet", 0, "Hợp từ Nguyệt Quang Cổ và hai Tiểu Quang Cổ, nguyệt nhận mạnh hơn."],
  ["Moon Raiment", "Nguyệt Y Cổ", 2, "thu", "nguyet", 0, "Hợp luyện từ Ngọc Bì Cổ và Nguyệt Quang Cổ."],
  ["Four Flavors Liquor Worm", "Tứ Vị Tửu Trùng", 2, "tu", "", 0, "Tửu Trùng thăng cấp, tinh luyện chân nguyên nhị chuyển."],
  ["Red Steel Relic Gu", "Xích Thiết Xá Lợi Cổ", 2, "tu", "", 0, "Dùng một lần, tu vi nhị chuyển tăng một tiểu cảnh giới."],
  ["White Jade Gu", "Bạch Ngọc Cổ", 2, "thu", "", 0, "Phủ ánh bạch ngọc quanh thân khi còn chân nguyên."],
  ["Black Mane Gu", "Hắc Tông Cổ", 2, "thu", "", 0, "Hợp từ Thanh Ti và Hắc Thỉ, lông bờm phủ thân làm giáp."],
  ["Spiral Bone Spear Gu", "Loa Toàn Cốt Thương Cổ", 2, "cong", "cot", 0, "Cốt Thương Cổ tiến hóa, xuyên thấu mạnh hơn."],
  ["Strength of Ten Jin Gu", "Thập Cân Chi Lực Cổ", 2, "tang", "luc", 1, "Tăng mười cân sức lực."],
  ["Crocodile Strength Gu", "Ngạc Lực Cổ", 2, "tang", "luc", 0, "Vĩnh viễn tăng sức lên ngang một con cá sấu."],
  ["Bear Palm Gu", "Hùng Chưởng Cổ", 2, "cong", "luc", 0, "Biến tay chân thành bàn tay gấu dày."],
  ["Carapace Gu", "Giáp Xác Cổ", 2, "thu", "", 0, "Tăng phòng ngự phần lưng."],
  ["Jade Wind Wheel Gu", "Bích Phong Luân Cổ", 2, "tang", "phong", 1, "Lốc xanh quanh cánh tay, tăng tốc độ ra quyền."],
  ["Eating Wind Gu", "Thực Phong Cổ", 2, "phu", "phong", 0, "Đặc sản phong hệ, từng được đấu giá ở Thương gia thành."],
  ["Ice Blade Gu", "Băng Nhận Cổ", 2, "cong", "bang", 0, "Tạo lưỡi băng để cận chiến."],
  ["Icicle Gu", "Băng Trùy Cổ", 2, "cong", "bang", 0, "Bắn trùy băng tầm xa."],
  ["Water Drill Gu", "Thủy Toản Cổ", 2, "cong", "thuy", 0, "Mũi khoan nước xoáy trên nắm tay, xuyên đá thép."],
  ["Water Shell Gu", "Thủy Xác Cổ", 2, "thu", "thuy", 0, "Vỏ nước chịu được áp lực biển sâu tới sáu dặm."],
  ["Plasma Gu", "Điện Tương Cổ", 2, "cong", "loi", 0, "Bắn điện tương xanh, chiếm giữ địa hình một lúc."],
  ["Charred Thunder Potato Gu", "Tiêu Lôi Đậu Cổ", 2, "cong", "loi", 0, "Cổ cỏ tự nổ khi mặt đất gần đó rung động."],
  ["Onion Explosion Gu", "Bạo Thông Cổ", 2, "cong", "", 0, "Cổ nổi tiếng mọc ở thung lũng hành."],
  ["Earth Mound Gu", "Thổ Khâu Cổ", 2, "thu", "tho", 0, "Nhiều con hợp lại dựng tường đá như Thổ Tường Cổ."],
  ["Earth Communication Ear Grass", "Địa Thính Nhĩ Thảo", 2, "tham", "tho", 0, "Nghe xuyên lòng đất qua rễ cỏ để do thám."],
  ["Snake Tongue Gu", "Xà Tín Cổ", 2, "tham", "", 0, "Cảm nhận nhiệt, tìm Cổ Sư đang ẩn thân."],
  ["Stealth Scales Gu", "Ẩn Lân Cổ", 2, "phu", "", 0, "Ẩn cả thân lẫn quần áo khỏi mắt thường."],
  ["Shadow Follower Gu", "Ảnh Tùy Cổ", 2, "dong", "", 0, "Bọc người trong bóng tối, di chuyển qua bóng cây."],
  ["Sneak Attack Gu", "Ám Tập Cổ", 2, "cong", "", 0, "Hư ảnh hài nhi xanh đánh từ bên trong phòng ngự, tốn ít."],
  ["Clearing Heat Gu", "Thanh Nhiệt Cổ", 2, "tri", "", 0, "Cổ trị liệu giải độc."],
  ["Defecate Gu", "Bài Tiết Cổ", 2, "tri", "", 0, "Cổ y dùng gây tiêu chảy để giải độc."],
  ["Nine Leaf Vitality Grass", "Cửu Diệp Sinh Cơ Thảo", 2, "tri", "moc", 0, "Mọc lá sinh cơ nhất chuyển, dùng trị thương."],
  ["Love Separation Gu", "Tình Biệt Ly Cổ", 2, "cong", "", 0, "Độc mạnh nhất nhị chuyển, vết thương kháng cả trị liệu tam chuyển."],
  ["Love Life Separation", "Tình Sinh Biệt Ly", 2, "cong", "", 0, "Độc nguy hiểm nhất trong Cổ nhị chuyển."],
  ["Rewind Gu", "Hồi Tố Cổ", 2, "phu", "tru", 1, "Đưa Cổ của địch về trạng thái trước khi kích hoạt."],
  ["Flowerbud Gu", "Hoa Bao Cổ", 2, "tru", "", 0, "Cổ trữ vật hình hoa pha lê xanh."],
  ["Golden Needle Gu", "Kim Châm Cổ", 2, "cong", "kim", 0, "Kim châm vàng mảnh do Thiết gia tạo ra."],
  ["Paper Crane Gu", "Chỉ Hạc Cổ", 2, "phu", "tin", 0, "Cổ đưa thư phổ biến."],
  ["Heart Sound Gu", "Tâm Âm Cổ", 2, "phu", "am", 0, "Cặp Cổ cho hai người mật đàm trong vòng trăm bước."],
  ["Harmony Gu", "Hòa Âm Cổ", 2, "phu", "am", 0, "Hòa hợp tâm và tiếng; một trong sáu Cổ của Tam Tâm Hợp Hồn."],
  ["Big Soul Worm", "Đại Hồn Trùng", 2, "phu", "hon", 0, "Mang ý chí rời thân tới mục tiêu ở xa."],
  ["Digital Shade Gu", "Số Ảnh Cổ", 2, "phu", "tin", 0, "Lưu công thức hợp luyện, chiếu ra thành chữ."],
  ["Double Orifice Stove Gu", "Song Khiếu Lô Cổ", 2, "phu", "viem", 0, "Trữ nhiệt trong người để công kích và giữ ấm."],
  ["Dog Guts Gu", "Cẩu Đảm Cổ", 2, "phu", "", 0, "Phần thưởng truyền thừa Khuyển Vương, khởi đầu dòng Cẩu Đảm."],
  ["House Lizard Gu", "Tích Dịch Ốc Cổ", 2, "tru", "", 0, "Cổ ốc thằn lằn nhiều màu, di chuyển theo trại Bắc Nguyên."],
  ["Bear Enslavement Gu", "Nô Hùng Cổ", 2, "no", "no", 0, "Điều khiển một con gấu, không nô dịch được gấu vương."],
  ["Wolf Enslavement Gu", "Nô Lang Cổ", 2, "no", "no", 1, "Tiêu hao, thuần phục sói, tan sau mỗi lần dùng."],
  ["Scorpion Faeces Gu", "Hạt Phẩn Cổ", 2, "no", "", 0, "Do độc hạt sinh ra, dùng để khống chế nô lệ."],
  ["Roaming Zombie Gu", "Du Thi Cổ", 2, "tang", "bien", 0, "Hóa du thi: thịt cứng, tự hồi phục, nhưng sợ nguyên tố."],
  ["Running Corpse Gu", "Tẩu Thi Cổ", 2, "phu", "bien", 0, "Dùng lên xác chết để tạo cương thi."],
  ["Mudskin Toad", "Nê Bì Thiềm", 2, "phu", "tho", 0, "Ăn đất vàng; nền để luyện Bảo Đồng Thiềm."],

  // ───────── Tam chuyển ─────────
  ["Seven Fragrances Liquor Worm", "Thất Hương Tửu Trùng", 3, "tu", "", 0, "Tửu Trùng tam chuyển, tinh luyện chân nguyên."],
  ["Stone Aperture Gu", "Thạch Khiếu Cổ", 3, "tu", "", 0, "Dùng một lần, làm cứng khiếu bích, đẩy tu vi lên đỉnh phong."],
  ["Golden Moon Gu", "Kim Nguyệt Cổ", 3, "cong", "nguyet", 0, "Dòng Nguyệt Mang, nguyệt nhận lớn và mạnh hơn."],
  ["Blood Moon Gu", "Huyết Nguyệt Cổ", 3, "cong", "huyet", 0, "Nguyệt nhận đỏ máu, vết thương chảy máu không ngừng."],
  ["Frost Moon Gu", "Sương Nguyệt Cổ", 3, "cong", "nguyet", 0, "Nguyệt nhận băng, làm chậm mục tiêu."],
  ["Illusory Moon Gu", "Huyễn Nguyệt Cổ", 3, "phu", "nguyet", 0, "Tạo phân thân hút đòn, gây rối địch."],
  ["Moon Poison Gu", "Nguyệt Độc Cổ", 3, "cong", "nguyet", 0, "Biến nguyệt nhận thành chướng khí độc."],
  ["Accumulating Ash Gu", "Tích Hôi Cổ", 3, "tri", "", 0, "Cổ trị liệu, dễ nuôi bằng tro."],
  ["Airsac Gu", "Khí Nang Cổ", 3, "tru", "", 0, "Chứa Đảm Thức Cổ để mang ra khỏi Đãng Hồn Sơn."],
  ["All-out Effort Gu", "Toàn Lực Dĩ Phó Cổ", 3, "cong", "luc", 1, "Gần tuyệt chủng; gọi hư ảnh thú để điều khiển."],
  ["Galloping Horse Strength Gu", "Bôn Mã Lực Cổ", 3, "cong", "luc", 1, "Phóng hư ảnh sức ngựa từ thân."],
  ["Jun Strength Gu", "Quân Lực Cổ", 3, "tang", "luc", 1, "Tăng sức lực theo đơn vị quân (ba mươi cân)."],
  ["Stone Turtle Strength Gu", "Thạch Quy Lực Cổ", 3, "tang", "luc", 1, "Gieo sức thạch quy vào thân Cổ Sư."],
  ["Arm Bone Wings Gu", "Tí Cốt Dực Cổ", 3, "dong", "cot", 0, "Mọc cánh xương ở cẳng tay, tăng tốc di chuyển và ra đòn."],
  ["Bone Spike Gu", "Cốt Thứ Cổ", 3, "cong", "cot", 0, "Cổ trong truyền thừa bạch cốt."],
  ["Iron Bone Gu", "Thiết Cốt Cổ", 3, "thu", "cot", 0, "Tiêu hao, cải tạo xương cứng như sắt."],
  ["Ribcage Shield Gu", "Lặc Cốt Thuẫn Cổ", 3, "thu", "cot", 0, "Mọc lồng xương sườn che ngực."],
  ["Blue Bird Ice Coffin Gu", "Lam Điểu Băng Quan Cổ", 3, "cong", "bang", 0, "Chim băng khóa mục tiêu, phong ấn hoặc giết."],
  ["Frost Breath Gu", "Sương Tức Cổ", 3, "cong", "bang", 0, "Thở khí lạnh làm tê cóng, làm chậm địch."],
  ["Frost Demon Gu", "Sương Yêu Cổ", 3, "tang", "bang", 0, "Hóa sương yêu, đánh đổi bằng sinh cơ."],
  ["Ice Crystal Gu", "Băng Tinh Cổ", 3, "tang", "bang", 1, "Hóa thân băng tinh cứng rắn, hợp với nam giới."],
  ["Ice Edge Gu", "Băng Phong Cổ", 3, "cong", "bang", 0, "Cổ cận chiến của Bạch Ngưng Băng."],
  ["Ice Explosion Gu", "Băng Bạo Cổ", 3, "cong", "bang", 0, "Kích nổ băng, sát thương bất ngờ."],
  ["Ice Muscles Gu", "Băng Cơ Cổ", 3, "thu", "bang", 0, "Biến cơ thịt thành cơ băng, phòng ngự lâu dài."],
  ["Blue Face Gu", "Lam Diện Cổ", 3, "phu", "bien", 1, "Đổi dung mạo nam Cổ Sư."],
  ["Blue Farm Slug Gu", "Lam Điền Du Cổ", 3, "tru", "", 0, "Chở hàng trong thân, không có sức công kích."],
  ["Bladewing Blood Bat Gu", "Đao Sí Huyết Bức Cổ", 3, "cong", "huyet", 1, "Cổ bầy đàn; khống chế dơi đực là điều được cả đàn."],
  ["Blood Steps Gu", "Huyết Bộ Cổ", 3, "dong", "huyet", 1, "Cổ di chuyển huyết đạo."],
  ["Body Spirit Gu", "Thể Linh Cổ", 3, "tu", "hon", 1, "Luyện hồn, có bán ở chợ Bắc Nguyên."],
  ["Flying Soul Gu", "Phi Hồn Cổ", 3, "phu", "hon", 1, "Cho linh hồn rời khỏi thân."],
  ["Ghost Cry Gu", "Quỷ Khốc Cổ", 3, "cong", "hon", 1, "Tiếng than thê lương chấn động linh hồn."],
  ["Sight Blow Gu", "Mục Kích Cổ", 3, "cong", "hon", 0, "Ánh mắt vượt phòng ngự đánh thẳng vào linh hồn."],
  ["Soul Chain Gu", "Hồn Tỏa Cổ", 3, "phu", "hon", 0, "Liên kết các linh hồn với nhau."],
  ["Soul Search Gu", "Sưu Hồn Cổ", 3, "tham", "hon", 0, "Trích một phần ký ức trong hồn, hạn chế nghiêm ngặt."],
  ["Wolf Soul Gu", "Lang Hồn Cổ", 3, "tu", "hon", 0, "Luyện hồn theo hướng lang nhân, cộng dồn qua nhiều lần."],
  ["Breath Concealment Gu", "Liễm Tức Cổ", 3, "phu", "", 0, "Cỏ đeo tai, che khí tức và tu vi."],
  ["Broadsword Light Gu", "Đao Quang Cổ", 3, "cong", "quang", 0, "Tạo đại đao ánh sáng trong tay."],
  ["Light Fences Gu", "Quang Lan Cổ", 3, "phu", "quang", 1, "Dựng rào ánh sáng trói mục tiêu."],
  ["Rainbow Light Gu", "Hồng Quang Cổ", 3, "dong", "quang", 0, "Hóa ánh sáng chạy trốn, Cổ di chuyển nhanh nhất tam chuyển."],
  ["Therapy Light Gu", "Liệu Quang Cổ", 3, "tri", "quang", 0, "Trị liệu diện rộng: cầm máu, chữa thương nhẹ, giảm thương nặng."],
  ["Cactus Pointer", "Tiên Nhân Chưởng Bút", 3, "phu", "moc", 0, "Hạt mọc thành xương rồng, nụ hoa thành ngòi bút mang thư."],
  ["Chainsaw Golden Centipede", "Cứ Xỉ Kim Ngô", 3, "cong", "", 0, "Rết răng cưa hai bên, từng là trùng vương hoang."],
  ["Dog Guts Above Mountain Gu", "Cẩu Đảm Thượng Sơn Cổ", 3, "phu", "", 0, "Dòng Cẩu Đảm tam chuyển của truyền thừa Khuyển Vương."],
  ["Earth Wall Gu", "Thổ Tường Cổ", 3, "thu", "tho", 0, "Dựng tường đá chắn công kích."],
  ["Mountain Back Toad", "Bối Sơn Thiềm", 3, "cong", "tho", 0, "Cóc cõng đồi đá, nhảy lên đè xuống."],
  ["Eagle Wings Gu", "Ưng Dực Cổ", 3, "dong", "", 1, "Cổ phi hành tam chuyển."],
  ["Thunderwings Gu", "Lôi Dực Cổ", 3, "dong", "loi", 0, "Cánh sét, bay trong thời gian ngắn."],
  ["Muffled Thunder Potato Gu", "Muộn Lôi Đậu Cổ", 3, "cong", "loi", 0, "Chôn dưới ruộng khoai làm phòng tuyến."],
  ["Fiery Claw Gu", "Hỏa Trảo Cổ", 3, "cong", "viem", 0, "Dấu bàn tay hóa móng lửa khổng lồ."],
  ["Fire Eye Gu", "Hỏa Nhãn Cổ", 3, "tham", "viem", 0, "Dùng một lần; mắt lửa nhìn xuyên sương mù."],
  ["Fire Pellet Gu", "Hỏa Đạn Cổ", 3, "cong", "viem", 0, "Bắn đạn lửa."],
  ["Flame Heart Gu", "Viêm Tâm Cổ", 3, "tang", "viem", 0, "Cổ hình núi lửa trong tim, tăng hỏa công."],
  ["Flame Stomach Gu", "Hỏa Vị Cổ", 3, "thu", "viem", 0, "Cổ phòng ngự tìm thấy trong dung nham ngạc vương."],
  ["Lava Explosion Gu", "Dung Nham Bạo Cổ", 3, "cong", "viem", 0, "Bắn cầu lửa dung nham."],
  ["Self-ignition Gu", "Tự Phần Cổ", 3, "thu", "viem", 0, "Lửa đỏ quanh thân, chặn khói Nô Lang bám vào."],
  ["Flesh-bone Gu", "Nhục Cốt Cổ", 3, "tri", "", 0, "Cổ trị liệu giúp Bạch Hoa thành danh y."],
  ["Self-reliance Gu", "Tự Lực Cánh Sinh Cổ", 3, "tri", "", 0, "Hồi phục theo sức lực của chính người dùng."],
  ["Flying Sword Letter Gu", "Phi Kiếm Truyền Thư Cổ", 3, "phu", "tin", 1, "Cổ thư tín hình thanh kiếm."],
  ["Lightning Symbol Paper Crane Gu", "Lôi Phù Chỉ Hạc Cổ", 3, "phu", "tin", 1, "Cổ thư tín hình hạc giấy."],
  ["Fog Sparrow Gu", "Vụ Tước Cổ", 3, "tham", "", 0, "Cổ trinh sát của Cát Dao ở đồng cỏ độc."],
  ["Frenzy Needle Bee Gu", "Cuồng Châm Phong Cổ", 3, "cong", "", 0, "Sinh trong bầy ong kim, xuyên thấu mạnh."],
  ["Gold Cup Gu", "Kim Bôi Cổ", 3, "tru", "", 0, "Chứa chất lỏng."],
  ["Silver Cup Gu", "Ngân Bôi Cổ", 3, "tru", "", 0, "Đựng chất lỏng hoặc chứa Cổ trùng."],
  ["Gold Eating Flying Ant Gu", "Thực Kim Phi Nghĩ Cổ", 3, "cong", "kim", 0, "Khối kiến có cánh, phá sập được Thiết Quỹ Cổ."],
  ["Golden Back Wolf Skin Gu", "Kim Bối Lang Bì Cổ", 3, "thu", "", 0, "Luyện tiếp thành Thương Lang Bì Cổ tứ chuyển."],
  ["Golden Shield Gu", "Kim Thuẫn Cổ", 3, "thu", "kim", 0, "Giáp ánh vàng phủ thân."],
  ["Golden Silkworm Gu", "Kim Tàm Cổ", 3, "phu", "kim", 0, "Kim gia luyện hàng loạt bằng cỏ kim tàm."],
  ["Iron Hand Gu", "Thiết Thủ Cổ", 3, "cong", "kim", 0, "Biến hai tay thành sắt."],
  ["Hand Blade Gu", "Thủ Đao Cổ", 3, "cong", "", 0, "Biến cạnh bàn tay thành lưỡi đao."],
  ["Hairy Zombie Gu", "Mao Thi Cổ", 3, "tang", "bien", 0, "Dòng cương thi kinh điển, bản tam chuyển."],
  ["Heavenly Mugwort Gu", "Thiên Bồng Cổ", 3, "thu", "", 0, "Bạch Ngọc Cổ thăng cấp, thân cứng như ngọc."],
  ["Sky Canopy Gu", "Thiên Cái Cổ", 3, "thu", "", 0, "Giáp ánh trắng phủ thân."],
  ["Steel Mane Gu", "Cương Tông Cổ", 3, "thu", "", 0, "Hắc Tông Cổ thăng tam chuyển."],
  ["Steel Tendon Gu", "Cương Cân Cổ", 3, "thu", "", 0, "Dùng lâu làm gân cứng như thép."],
  ["Human Medicine Gu", "Nhân Dược Cổ", 3, "tri", "", 0, "Ma đạo; dùng một lần tăng thọ, hậu quả nặng nề."],
  ["Large Lizard House Gu", "Đại Tích Dịch Ốc Cổ", 3, "tru", "", 0, "Cổ ốc thằn lằn hai tầng di động."],
  ["Poison Vow Gu", "Độc Thệ Cổ", 3, "phu", "", 0, "Khế ước bằng máu tim; kẻ bội thệ chết."],
  ["Primeval Elder Gu", "Nguyên Lão Cổ", 3, "tru", "", 0, "Chứa nguyên thạch, bên trong có lão nhân hình mây."],
  ["Sky Granary Gu", "Thiên Thương Cổ", 3, "tru", "", 0, "Nguyên liệu hợp luyện Lam Thiên Cổ tứ chuyển."],
  ["Tusita Flower", "Đâu Suất Hoa", 3, "tru", "", 0, "Cổ trữ vật đựng thức ăn và nguyên thạch."],
  ["Three Star Cave", "Tam Tinh Động", 3, "tru", "moc", 0, "Cổ thực vật mọc thành cây rỗng ba tầng phòng."],
  ["Sword Shadow Gu", "Kiếm Ảnh Cổ", 3, "cong", "kiem", 0, "Phóng kiếm ảnh."],
  ["Spiral Water Arrow Gu", "Loa Toàn Thủy Tiễn Cổ", 3, "cong", "thuy", 1, "Bắn mũi tên nước xoắn ốc."],
  ["Water Prison Gu", "Thủy Lao Cổ", 3, "cong", "thuy", 0, "Giam mục tiêu trong cầu nước xanh nở rộng."],
  ["Water Trace Gu", "Thủy Tích Cổ", 3, "dong", "thuy", 0, "Tăng tốc nhưng để lại dấu chân ướt dễ lần theo."],
  ["Star Shoot Gu", "Tinh Xạ Cổ", 3, "cong", "tinh", 1, "Tiêu hao; một phần của sát chiêu Xuân Tinh Vũ."],
  ["Swimming Dragon Butterfly Gu", "Du Long Điệp Cổ", 3, "phu", "", 0, "Cổ hoang bắt được trong cuộc săn của Bạch gia."],
  ["Tornado Gu", "Long Quyển Phong Cổ", 3, "cong", "phong", 0, "Bạch Ngưng Băng mua được ở hội đấu giá."],
  ["Vagrant Warrior Gu", "Du Hiệp Cổ", 3, "tang", "nhan", 1, "Hóa thành dũng sĩ để chiến đấu cơ động."],
  ["Vertical Crash Gu", "Trực Chàng Cổ", 3, "dong", "", 0, "Lao thẳng một đường."],
  ["Wood Charm Gu", "Mộc Mị Cổ", 3, "tang", "moc", 0, "Hóa mộc tinh, hấp thu tinh khí tự nhiên."],
  ["Yin Yang Dual Cloud Gu", "Âm Dương Song Vân Cổ", 3, "cong", "van", 0, "Cặp Cổ mây hợp lực tụ sét."],
  ["Zombie Heart Gu", "Thi Tâm Cổ", 3, "phu", "bien", 0, "Sinh ra Tẩu Thi Cổ, lấy cương thi làm thức ăn."],
  ["Battle Thought Gu", "Chiến Niệm Cổ", 3, "phu", "tri", 1, "Niệm chiến đấu của trí đạo (có bản sao tam – tứ chuyển)."],

  // ───────── Tứ chuyển ─────────
  ["Nine Eyes Liquor Worm", "Cửu Nhãn Tửu Trùng", 4, "tu", "", 0, "Tinh luyện chân nguyên hoàng kim một tiểu cảnh giới."],
  ["Yellow Gold Relic Gu", "Hoàng Kim Xá Lợi Cổ", 4, "tu", "", 0, "Dùng một lần, tu vi tứ chuyển tăng một tiểu cảnh giới."],
  ["Blood Skull Gu", "Huyết Lô Cổ", 4, "tu", "huyet", 0, "Ma đạo; tăng tư chất bằng máu thân nhân bị giết."],
  ["Moonshadow Gu", "Nguyệt Ảnh Cổ", 4, "phu", "nguyet", 0, "Ẩn rất tốt nhưng hạn chế chân nguyên người dùng."],
  ["Moonwhirl Gu", "Nguyệt Toàn Cổ", 4, "cong", "nguyet", 0, "Nguyệt nhận xanh lục bay theo vòng cung."],
  ["Bitter Strength Gu", "Khổ Lực Cổ", 4, "tang", "luc", 1, "Càng bị thương, càng đau thì sức càng tăng."],
  ["Dragon-elephant Huge Strength Gu", "Long Tượng Cự Lực Cổ", 4, "cong", "luc", 1, "Gọi hư ảnh long tượng chiến đấu."],
  ["Habitual Strength Gu", "Quán Lực Cổ", 4, "tang", "luc", 1, "Sức lực tích dần khi còn di chuyển."],
  ["Tyrant Strength Gu", "Bá Lực Cổ", 4, "tang", "luc", 1, "Cổ lực đạo thượng cổ của Thiết Bá Tú."],
  ["Strength of Ten Jun Gu", "Thập Quân Chi Lực Cổ", 4, "tang", "luc", 1, "Tăng mười quân sức lực."],
  ["Brave Fight Gu", "Dũng Chiến Cổ", 4, "tang", "", 0, "Tăng chiến ý, sức lực gần gấp đôi trong chốc lát."],
  ["Berserk Gu", "Cuồng Bạo Cổ", 4, "tang", "", 0, "Gấp đôi chỉ số chiến đấu (Lôi Quan Lang dùng)."],
  ["Azure Wolf Skin Gu", "Thương Lang Bì Cổ", 4, "thu", "", 0, "Luyện từ Kim Bối Lang Bì Cổ."],
  ["Ancient Bronze Skin Gu", "Cổ Đồng Bì Cổ", 4, "thu", "", 0, "Bản nâng cấp của dòng Đồng Bì."],
  ["Golden Bell Shield Gu", "Kim Chung Thuẫn Cổ", 4, "thu", "kim", 0, "Kim Thuẫn Cổ thăng cấp."],
  ["Golden Coat Gu", "Kim Y Cổ", 4, "thu", "kim", 0, "Giáp như áo lưới vàng, phòng ngự mạnh."],
  ["Ivory Armor Gu", "Tượng Nha Giáp Cổ", 4, "thu", "", 0, "Vỏ ngà cứng, dày lên chậm, kém linh hoạt."],
  ["Essence Iron Bone Gu", "Tinh Thiết Cốt Cổ", 4, "thu", "cot", 0, "Xương cứng vượt xa Thiết Cốt Cổ."],
  ["Impermanence Bone Gu", "Vô Thường Cốt Cổ", 4, "thu", "cot", 0, "Biến xương thành vô thường cốt, củng cố thân chứa hồn."],
  ["Bone Wings Gu", "Cốt Dực Cổ", 4, "dong", "cot", 0, "Xương mọc từ lưng thành đôi cánh."],
  ["Water Curtain Skyflower Gu", "Thủy Mạc Thiên Hoa Cổ", 4, "thu", "thuy", 0, "Khiên nước khổng lồ phong kín hai bên, bất động."],
  ["Water Image Gu", "Thủy Ảnh Cổ", 4, "phu", "thuy", 0, "Tạo hình nước đứng thay người dùng."],
  ["Dried Pond Gu", "Kiệt Trạch Cổ", 4, "tang", "thuy", 1, "Tăng hiệu quả Cổ khác, đổi lại bị tổn hại."],
  ["Overturn River", "Phiên Giang Cổ", 4, "cong", "luc", 1, "Từng xuất hiện ở hội đấu giá Bắc Nguyên."],
  ["Chasing Wind Gu", "Truy Phong Cổ", 4, "dong", "phong", 0, "Tốc độ đủ đuổi kịp gió."],
  ["Fairy Wind Gu", "Tiên Phong Cổ", 4, "phu", "phong", 0, "Một khâu trong chuỗi luyện Định Tiên Du."],
  ["Golden Breeze Gu", "Kim Phong Cổ", 4, "tri", "phong", 0, "Lốc vàng trị thương với lực ngang ngũ chuyển."],
  ["Eagle Rise Gu", "Ưng Dương Cổ", 4, "dong", "", 1, "Luyện từ Ưng Dực Cổ."],
  ["Swallow Wings Gu", "Yến Dực Cổ", 4, "dong", "", 1, "Mọc cánh để bay ngắn."],
  ["Flying Cloud Gu", "Phi Vân Cổ", 4, "dong", "van", 0, "Cổ phi hành của cha Cát Dao."],
  ["Awaken Cloud Gu", "Tỉnh Vân Cổ", 4, "phu", "van", 0, "Hóa mây trắng giữ đầu óc tỉnh táo."],
  ["Golden Aurora Gu", "Kim Hà Cổ", 4, "dong", "quang", 0, "Phủ ánh vàng đỏ, cho phép bay."],
  ["Gather Light Gu", "Tụ Quang Cổ", 4, "cong", "quang", 0, "Gom ánh mặt trời thành cầu trước khi công kích."],
  ["Rainbow Transformation Gu", "Hồng Hóa Cổ", 4, "cong", "quang", 0, "Hóa thân thành vầng sáng vàng để công kích."],
  ["Wolf Sprint Gu", "Lang Bôn Cổ", 4, "dong", "", 1, "Cổ di chuyển, tốn nhiều chân nguyên."],
  ["Dragon Travel Tiger Steps Gu", "Long Hành Hổ Bộ Cổ", 4, "dong", "", 0, "Di chuyển nhanh, phóng ra lực tích trữ."],
  ["Location Swap Gu", "Hoán Vị Cổ", 4, "dong", "vu", 0, "Đổi chỗ với đối tượng sau khi chạm."],
  ["Moving Form Gu", "Di Hình Cổ", 4, "dong", "", 0, "Cổ thường gặp."],
  ["Fiery Snake Gu", "Hỏa Xà Cổ", 4, "cong", "viem", 0, "Phóng rắn lửa từ mũi, điều khiển từ xa."],
  ["Fire Dragon Gu", "Hỏa Long Cổ", 4, "cong", "viem", 0, "Ngọn lửa lớn dần thành rồng lửa khổng lồ."],
  ["Fire Pupil Gu", "Hỏa Đồng Cổ", 4, "cong", "viem", 1, "Đốt cháy mọi mục tiêu người dùng nhìn vào."],
  ["Human Torch Gu", "Nhân Hỏa Cự Cổ", 4, "cong", "viem", 0, "Đốt toàn thân tới khi cạn sinh cơ."],
  ["Nine Feet Flame Gu", "Cửu Xích Diễm Cổ", 4, "phu", "viem", 0, "Cổ phụ trợ dùng khi mở truyền thừa Địa Khâu."],
  ["Swallow Fire Gu", "Thôn Hỏa Cổ", 4, "tru", "viem", 0, "Trữ lửa để dùng khi chiến đấu."],
  ["Frost Arrow Gu", "Sương Tiễn Cổ", 4, "cong", "bang", 1, "Bắn tên băng, tốn ít chân nguyên."],
  ["Golden Dragon Gu", "Kim Long Cổ", 4, "cong", "kim", 0, "Hiện rồng vàng bốn móng trong chiến đấu."],
  ["Grass Tree Army Gu", "Thảo Mộc Giai Binh Cổ", 4, "cong", "moc", 0, "Biến cây cỏ xung quanh thành binh khí."],
  ["Thunderclap Potato Gu", "Phích Lịch Đậu Cổ", 4, "cong", "loi", 0, "Mọc trong ruộng khoai chôn của bộ tộc."],
  ["Tiger Roar Gu", "Hổ Khiếu Cổ", 4, "cong", "am", 0, "Phát sóng âm (dùng khi hóa hổ)."],
  ["Multiple Sword Shadow Gu", "Đa Trọng Kiếm Ảnh Cổ", 4, "cong", "kiem", 0, "Phóng nhiều kiếm ảnh cùng lúc."],
  ["Overlapping Shadow Gu", "Trùng Ảnh Cổ", 4, "cong", "kiem", 0, "Hợp kiếm ảnh thành một đòn nặng."],
  ["Blood Frenzy Gu", "Huyết Cuồng Cổ", 4, "cong", "huyet", 1, "Cầu huyết tinh hút chân nguyên của Cổ bị nhiễm."],
  ["Chainsaw Killer Centipede", "Cứ Xỉ Sát Ngô", 4, "cong", "", 0, "Rết của Cứ Xỉ Cuồng Ma."],
  ["Oil Dragon Gu", "Du Long Cổ", 4, "cong", "", 0, "Rồng dầu đen không có thân thật."],
  ["Immobilization Gu", "Định Thân Cổ", 4, "phu", "", 0, "Trúng đòn thì không cử động được."],
  ["Ghost Face Gu", "Quỷ Diện Cổ", 4, "cong", "hon", 1, "Đòn nặng nề vào linh hồn."],
  ["Refine Essence Spirit Gu", "Luyện Tinh Linh Cổ", 4, "tri", "hon", 0, "Chuyển sinh cơ thể xác thành năng lượng chữa hồn."],
  ["Soul Burial Toad", "Táng Hồn Thiềm", 4, "tru", "hon", 0, "Cổ trữ vật chỉ chứa linh hồn."],
  ["Soul Combination Gu", "Hợp Hồn Cổ", 4, "phu", "hon", 0, "Liên kết và hợp ba hồn làm một."],
  ["Nauseous Crying Baby Gu", "Phiền Khốc Anh Cổ", 4, "phu", "hon", 0, "Khắc chế sát chiêu Tam Tâm Hợp Hồn."],
  ["Nether Ant Gu", "Minh Nghĩ Cổ", 4, "no", "hon", 0, "Đàn kiến dẫn dụ đại quân hồn thú."],
  ["Clear Mind Gu", "Thanh Tâm Cổ", 4, "phu", "", 0, "Hóa gió mát giúp tâm trí tỉnh táo."],
  ["Another Perspective Gu", "Dị Thị Cổ", 4, "tham", "", 0, "Cho góc nhìn khác; từng được tìm ở Hồ Tiên phúc địa."],
  ["Bamboo Gentleman", "Trúc Quân Tử", 4, "tham", "", 0, "Phát hiện lời nói dối; chỉ người thật thà luyện được."],
  ["Atmosphere Gu", "Khí Phân Cổ", 4, "phu", "", 0, "Cổ tự nhiên, Phương Nguyên mua ở hội đấu giá Thương gia."],
  ["Earth Refinement Gu", "Địa Luyện Cổ", 4, "phu", "luyen", 1, "Gia công bạch ngọc từ bên ngoài."],
  ["Green Mountain Remains", "Thanh Sơn Tại", 4, "phu", "luyen", 0, "Giữ Cổ chính an toàn khi luyện Cổ thất bại."],
  ["East Window Gu", "Đông Song Cổ", 4, "tru", "tin", 1, "Cổ hình bọ rùa lưu trữ thông tin."],
  ["Star Letter Gu", "Tinh Tín Cổ", 4, "phu", "tinh", 1, "Cổ thư tín hồi đáp nhanh."],
  ["Blue Sky Gu", "Lam Thiên Cổ", 4, "tru", "", 0, "Cổ trữ vật Đông Hải dung lượng lớn."],
  ["Gold and Silver Cup Gu", "Kim Ngân Bôi Cổ", 4, "tru", "", 0, "Luyện từ Kim Bôi Cổ và Ngân Bôi Cổ."],
  ["Tusita Lantern Gu", "Đâu Suất Đăng Cổ", 4, "tru", "", 1, "Đâu Suất Hoa thăng cấp."],
  ["Wolf Swallow Gu", "Lang Thôn Cổ", 4, "tru", "", 1, "Cổ trữ vật đầu sói bụng cá."],
  ["Wolf Howl Gu", "Lang Khiếu Cổ", 4, "tang", "no", 0, "Tăng chiến lực bầy sói."],
  ["Wolf Smoke Gu", "Lang Yên Cổ", 4, "tri", "no", 0, "Trị thương cho sói, tỏa sương đen diện rộng."],
  ["Poison Swallowing Toad", "Thôn Độc Thiềm", 4, "tri", "", 0, "Hút độc để chữa cho người trúng độc."],
  ["Rising Dead Gu", "Khởi Tử Cổ", 4, "tri", "", 0, "Hồi sinh nếu thân nguyên vẹn trong mười bốn canh giờ."],
  ["Hopping Zombie Gu", "Khiêu Thi Cổ", 4, "tang", "bien", 0, "Dòng cương thi kinh điển, bản tứ chuyển."],
  ["Old Earth Chief Zombie Gu", "Lão Địa Thủ Thi Cổ", 5, "tang", "bien", 0, "Cổ phi thi trong phần thưởng thi vương bị hạ cấp."],
  ["Djinn Body Gu", "Ma Thần Thể Cổ", 4, "tang", "bien", 0, "Một trong ba Cổ biến thân của Cự Khải Bi."],
  ["Djinn Mind Gu", "Ma Thần Tâm Cổ", 4, "tang", "bien", 0, "Một trong ba Cổ biến thân của Cự Khải Bi."],
  ["Yang Gu", "Dương Cổ", 4, "phu", "bien", 0, "Chuyển âm thành dương, biến nữ thành nam."],
  ["Yin Gu", "Âm Cổ", 4, "phu", "bien", 0, "Chuyển dương thành âm; có thể hồi sinh người chết."],
  ["Yin Yang Rotation Gu", "Âm Dương Chuyển Thân Cổ", 4, "phu", "bien", 0, "Cặp Cổ tạo thành cầu Thái Cực đen trắng."],
  ["Sleep Lurk Gu", "Miên Tiềm Cổ", 4, "phu", "", 1, "Ngủ sâu để ẩn mình càng tốt."],
  ["Dog Guts Above Sea Gu", "Cẩu Đảm Thượng Hải Cổ", 4, "phu", "", 0, "Dòng Cẩu Đảm tứ chuyển."],

  // ───────── Ngũ chuyển ─────────
  ["Moonlight Treasure King Gu", "Nguyệt Quang Bảo Vương Cổ", 5, "cong", "nguyet", 0, "Đỉnh dòng hợp luyện nguyệt quang của Cổ Nguyệt gia."],
  ["Man Triumphing Heaven Gu", "Nhân Định Thắng Thiên Cổ", 5, "tu", "nhan", 0, "Cưỡng ép khai khiếu cho phàm nhân không có tư chất."],
  ["Small Family Qi Gu", "Tiểu Gia Khí Cổ", 5, "tu", "khi", 1, "Hấp thu, tích trữ khí trời đất, có thể thăng tiếp."],
  ["Do or Die Gu", "Tử Chiến Cổ", 5, "tang", "", 0, "Lấp đầy chân nguyên tức thì, đổi lại tụt tu vi."],
  ["Dragon Strength Gu", "Long Lực Cổ", 5, "tang", "luc", 0, "Võ Cơ nương nương mất mười một năm mới luyện thành."],
  ["Group Strength Gu", "Quần Lực Cổ", 5, "tang", "luc", 1, "Hội tụ sức cả nhóm vào một người."],
  ["Backwater Battle Gu", "Bối Thủy Nhất Chiến Cổ", 5, "tang", "thuy", 0, "Hiếm, tăng mạnh Cổ thủy đạo."],
  ["Current Charge Gu", "Thủy Lưu Xung Cổ", 5, "dong", "thuy", 0, "Hóa dòng nước lao tới trong thoáng chốc."],
  ["River Swallowing Toad", "Thôn Giang Thiềm", 5, "tru", "thuy", 0, "Chứa cả con sông, phun lũ, thích ngủ."],
  ["Spring Egg Gu", "Tuyền Noãn Cổ", 5, "tru", "thuy", 0, "Trứng mọc thành suối linh nhỏ dưới đất."],
  ["Wind Barrier Gu", "Phong Chướng Cổ", 5, "thu", "phong", 0, "Lụa gió lớn bao bọc cả một nhóm (Yến tộc)."],
  ["Wind Tiger Cloud Dragon Gu", "Phong Hổ Vân Long Cổ", 5, "cong", "phong", 0, "Cổ trên hư ảnh phi hùng ở Bát Thập Bát Giác Chân Dương Lâu."],
  ["Treacherous Cloud Wave Gu", "Ba Vân Quỷ Quyệt Cổ", 5, "phu", "van", 0, "Mây xám làm rối phương hướng và suy nghĩ."],
  ["Heaven Blazing Spark Gu", "Thiên Diễm Tinh Hỏa Cổ", 5, "cong", "quang", 1, "Cổ công kích Phương Nguyên dùng khi mở truyền thừa Địa Khâu."],
  ["Extreme Light Gu", "Cực Quang Cổ", 5, "cong", "quang", 0, "Phóng ánh sáng vinh quang thời viễn cổ."],
  ["River Under the Sun Gu", "Nhật Hạ Trường Hà Cổ", 5, "cong", "quang", 0, "Biến cầu sáng thành dòng sông ánh sáng."],
  ["Unlimited Spring Light Gu", "Xuân Quang Vô Hạn Cổ", 5, "tri", "quang", 1, "Cổ trị liệu dùng khi mở truyền thừa Địa Khâu."],
  ["Fire Cape Gu", "Hỏa Phi Phong Cổ", 5, "phu", "viem", 0, "Bọc thân trong lửa để phô trương, không gây hại."],
  ["Purple Smoke Cicada", "Tử Yên Thiền", 5, "phu", "viem", 1, "Tỏa khói tím che khuất một vùng trời đất."],
  ["Flying Snow Gu", "Phi Tuyết Cổ", 5, "cong", "bang", 0, "Cổ của một Cổ Sư băng đạo."],
  ["Build a Mountain Gu", "Tích Thổ Thành Sơn Cổ", 5, "phu", "tho", 1, "Tăng tỉ lệ luyện Cổ thành công."],
  ["Earth Escape Gu", "Độn Thổ Cổ", 5, "dong", "tho", 0, "Cổ thoát thân, nguyên liệu chính là móng thổ mã."],
  ["Earth Overlord Gu", "Địa Bá Cổ", 5, "cong", "tho", 0, "Cổ làm nên danh bá chủ đương đại của Thiết Bá Tú."],
  ["Hole Earth Gu", "Động Địa Cổ", 5, "dong", "tho", 0, "Cặp Cổ mẹ con mở đường hầm giữa hai nơi."],
  ["Thousand Li Earthwolf Spider", "Thiên Lý Địa Lang Chu", 5, "dong", "tho", 0, "Tọa kỵ lớn đào đất chở người."],
  ["Golden Lion Fur Gu", "Kim Sư Mao Cổ", 5, "thu", "kim", 0, "Mọc lông sư tử vàng, kháng công kích kim đạo."],
  ["Ironfist Grappling Gu", "Thiết Quyền Cầm Nã Cổ", 5, "cong", "kim", 0, "Hiện bàn tay sắt đen khổng lồ."],
  ["Liquid Metal Gu", "Dịch Kim Cổ", 5, "cong", "kim", 0, "Thiết Mộ Bạch dùng đối phó cao thủ ma đạo."],
  ["Turn Gold Gu", "Điểm Kim Cổ", 5, "cong", "kim", 0, "Biến mục tiêu thành tượng vàng, hút sinh cơ."],
  ["Grass Skirt Gu", "Thảo Quần Cổ", 5, "thu", "moc", 0, "Cổ của Hoạt Bảo Môn."],
  ["Battle Bone Wheel", "Chiến Cốt Xa Luân", 5, "cong", "cot", 0, "Từng là Cổ chủ lực của một cường giả, nay thành Cổ hoang."],
  ["Soft Bones Gu", "Nhuyễn Cốt Cổ", 5, "cong", "cot", 0, "Làm mềm xương diện rộng thành bùn."],
  ["Blood Curtain Skyflower Gu", "Huyết Mạc Thiên Hoa Cổ", 5, "thu", "huyet", 0, "Khiên máu có thời hạn, chỉ chủ nhân ra vào được."],
  ["Blood Guillotine Gu", "Huyết Trảm Cổ", 5, "cong", "huyet", 1, "Sinh sôi bằng huyết bản nguyên; xả cả bầy làm phòng thủ cuối."],
  ["Blood Handprint Gu", "Huyết Thủ Ấn Cổ", 5, "cong", "huyet", 0, "Tạo bàn tay đỏ rực."],
  ["Blood Sense Gu", "Huyết Cảm Cổ", 5, "tham", "huyet", 1, "Dò người cùng huyết mạch."],
  ["Blood Wight Gu", "Huyết Thi Cổ", 5, "tang", "huyet", 0, "Du Thi Cổ thăng cấp, hóa huyết thi."],
  ["Heaven Earth Magnificent Sound Gu", "Thiên Địa Hồng Âm Cổ", 5, "cong", "am", 1, "Sóng âm công kích diện rộng."],
  ["Fixed Sound Gu", "Định Âm Cổ", 5, "phu", "am", 0, "Sóng âm vô hình khóa chặt mục tiêu."],
  ["Hundred Ghost Night Travel Gu", "Bách Quỷ Dạ Hành Cổ", 5, "cong", "hon", 0, "Chưa rõ công dụng."],
  ["Vajra Stare Gu", "Kim Cương Nộ Mục Cổ", 5, "cong", "hon", 0, "Đánh vào hồn qua ánh mắt, cần kim nhãn."],
  ["Battle Space Gu", "Chiến Không Cổ", 5, "phu", "vu", 1, "Nhốt hai bên trong không gian kín tới khi phân thắng bại."],
  ["Space Thought Gu", "Vũ Niệm Cổ", 5, "phu", "vu", 0, "Tạo niệm trong suốt như bong bóng."],
  ["Warp Gu", "Thuấn Di Cổ", 5, "dong", "vu", 0, "Cổ di chuyển lấy từ khiếu của Sửu Cửu."],
  ["Flash Bug Gu", "Thiểm Trùng Cổ", 5, "dong", "", 0, "Mỗi lần dịch chuyển năm trăm bước, tốn rất nhiều."],
  ["Flying Smoke Gu", "Phi Yên Cổ", 5, "dong", "", 0, "Bay lượn, để lại vệt khói đen dày."],
  ["Backtrack Gu", "Truy Tố Cổ", 5, "tham", "tru", 1, "Hiếm; xem lại sự việc đã xảy ra trong phạm vi."],
  ["Man as Before Gu", "Nhân Như Cố Cổ", 5, "tri", "tru", 1, "Đưa thân thể về trạng thái trước đó."],
  ["Mountain as Before Gu", "Sơn Như Cố Cổ", 5, "phu", "tru", 1, "Khôi phục đồi núi, thung lũng về dạng cũ."],
  ["River As Before Gu", "Hà Như Cố Cổ", 5, "phu", "tru", 1, "Khôi phục sông hồ, suối về dạng cũ."],
  ["Third Watch Gu", "Tam Canh Cổ", 5, "tang", "tru", 0, "Thời gian của người dùng trôi nhanh gấp ba."],
  ["Starshine Fake Eye Gu", "Tinh Quang Giả Nhãn Cổ", 5, "tham", "tinh", 0, "Cảm nhận năm dặm quanh mình, không thấy được ẩn thân."],
  ["Sword Sheath Gu", "Kiếm Sao Cổ", 5, "phu", "kiem", 1, "Vỏ kiếm sắt đen thu nhỏ của kiếm đạo."],
  ["Commanding Leader Gu", "Thống Soái Cổ", 5, "no", "nhan", 1, "Cổ nô dịch lừng danh một thời rồi tuyệt chủng."],
  ["Hero Gu", "Anh Hùng Cổ", 5, "tang", "nhan", 1, "Hóa thân thành anh hùng."],
  ["Scholar Gu", "Thư Sinh Cổ", 5, "tang", "nhan", 1, "Hóa thân thành thư sinh."],
  ["Crane Enslavement Gu", "Nô Hạc Cổ", 5, "no", "no", 0, "Thống lĩnh cả bầy vạn hạc."],
  ["Five Hole Jade Flute Gu", "Ngũ Khổng Ngọc Địch Cổ", 5, "no", "no", 0, "Phần thưởng của Tiên Hạc Môn, tăng khống chế bầy hạc."],
  ["Wolf Totem Gu", "Lang Đồ Đằng Cổ", 5, "no", "no", 1, "Giữ sói tinh nhuệ trong thân."],
  ["Divine Sense Gu", "Thần Niệm Cổ", 5, "phu", "tri", 0, "Phát thần niệm, giao dịch như Cổ Tiên."],
  ["Malicious Thought Gu", "Ác Niệm Cổ", 5, "phu", "tri", 1, "Sinh niệm mưu tính, suy diễn."],
  ["Memory Thought Gu", "Ký Ức Niệm Cổ", 5, "phu", "tri", 1, "Tăng khả năng ghi nhớ."],
  ["Self Will Gu", "Tự Ý Cổ", 5, "phu", "tri", 1, "Dùng một lần, sinh ý chí tự thân chống ảnh hưởng của trời."],
  ["Luck Inspection Gu", "Khán Vận Cổ", 5, "tham", "vandao", 1, "Nhìn thấu khí vận của người khác."],
  ["Dream Pillow Gu", "Mộng Chẩm Cổ", 5, "tham", "mong", 0, "Gối đầu lên để tiến vào mộng cảnh."],
  ["Poison Heart Gu", "Độc Tâm Cổ", 5, "cong", "doc", 0, "Hương vô sắc vô hình, làm say rồi ăn mòn tim."],
  ["Undefeated Hundred Battles Gu", "Bách Chiến Bất Bại Cổ", 5, "phu", "luyen", 0, "Luyện Cổ thành công trăm phần trăm."],
  ["Letter Sending Green Bird Gu", "Thanh Điểu Truyền Thư Cổ", 5, "phu", "tin", 1, "Chim xanh hóa thành lá thư."],
  ["Mortal Letter Gu", "Phàm Tín Cổ", 5, "tru", "tin", 1, "Ý thức nhập vào để đọc tin nhắn, truyền thừa."],
  ["Poetry Gu", "Thi Cổ", 5, "phu", "tin", 1, "Bản mệnh Cổ của Lý Tiểu Bạch."],
  ["Asura Zombie Gu", "Tu La Thi Cổ", 5, "tang", "bien", 0, "Phi thi, từng dùng trong cuộc thi Vương Đình."],
  ["Earth Chief Zombie Gu", "Địa Thủ Thi Cổ", 5, "dong", "bien", 0, "Bay theo từ trường tự nhiên, không cần cánh."],
  ["Six Flying Zombie Gu", "Lục Phi Thi Cổ", 5, "tang", "bien", 0, "Phi thi trong Lục Tí Thiên Thi Vương."],
  ["Fox Skin Gu", "Hồ Bì Cổ", 5, "thu", "", 0, "Phòng ngự phổ biến, hiệu quả trước phong và thủy đạo."],
  ["Turtle Jade Wolf Skin Gu", "Quy Ngọc Lang Bì Cổ", 5, "thu", "", 0, "Phòng ngự rất cao."],
  ["Indestructible Steel Mane Gu", "Bất Hoại Cương Tông Cổ", 5, "thu", "", 0, "Cổ chủ của sát chiêu giáp lông."],
  ["Five Element Bear Skin Gu", "Ngũ Hành Hùng Bì Cổ", 5, "thu", "", 0, "Cổ trên hư ảnh phi hùng ở Bát Thập Bát Giác Chân Dương Lâu."],
  ["Grand Chaotic Dance Gu", "Đại Loạn Vũ Cổ", 5, "cong", "", 0, "Cổ trên hư ảnh phi hùng ở Bát Thập Bát Giác Chân Dương Lâu."],
  ["Shine Back Spike Gu", "Phản Quang Thứ Cổ", 5, "thu", "", 0, "Cổ phòng ngự dùng khi mở truyền thừa Địa Khâu."],
  ["Pitch Black Gu", "Tất Hắc Cổ", 5, "cong", "", 0, "Cổ của Ngô Quỷ."],
  ["Invisibility Gu", "Ẩn Hình Cổ", 5, "phu", "", 0, "Hiếm; cần Cổ trinh sát ngũ chuyển đặc thù mới phát hiện."],
  ["Remnant Life Gu", "Dư Sinh Cổ", 5, "tri", "", 0, "Tiêu hao; hồi sinh chủ nhân nếu thân còn nguyên vẹn."],
  ["Hints and Clues Gu", "Châu Ti Mã Tích Cổ", 5, "tham", "", 0, "Đánh dấu và lần theo dấu vết."],
  ["Search and Lock Gu", "Sưu Tỏa Cổ", 5, "tham", "", 0, "Cổ truy tung, cần bốn trưởng lão Thiết gia hợp sức."],
  ["Thread Trace Gu", "Ti Tích Cổ", 5, "tham", "", 0, "Làm hiện đạo ngân mờ còn sót lại."],
  ["Moving Perspective Cup Gu", "Di Cảnh Bôi Cổ", 5, "tham", "", 0, "Phương Nguyên luyện trước khi rời Hồ Tiên phúc địa."],
  ["Blue Sky Well Gu", "Lam Thiên Tỉnh Cổ", 5, "tru", "", 0, "Hợp từ Lam Thiên Cổ và Thiên Tỉnh Cổ."],
  ["Gourmet Food Box Gu", "Mỹ Thực Hạp Cổ", 5, "tru", "", 0, "Chứa sơn hào hải vị, đổ ra thành tiệc."],
  ["Large Cave Toad Gu", "Đại Động Thiềm Cổ", 5, "tru", "", 0, "Nuôi ở Ngọc Trì phúc địa của Đông Phương tộc."],
  ["Gather Oil Gu", "Tụ Du Cổ", 5, "phu", "", 0, "Hút dầu đen, tiêu tủy xương thay chân nguyên."],
  ["Good Deeds Gu", "Công Đức Cổ", 5, "phu", "", 0, "Đổi bằng năm mươi điểm công đức trên Công Đức Bia."],
  ["Open Door Gu", "Khai Môn Cổ", 5, "phu", "", 0, "Cho người hữu duyên vào Lạc Phách Cốc sau khi bị phong."],
  ["Dog Guts Above Heaven Gu", "Cẩu Đảm Thượng Thiên Cổ", 5, "phu", "", 0, "Đỉnh dòng Cẩu Đảm của truyền thừa Khuyển Vương."],
  // ───────── Bổ sung 2026-12 theo Saga of Gu (đối chiếu docs/ref; mô tả tự viết) ─────────
  ["Black and White Boar Gu", "Hắc Bạch Thỉ Cổ", 1, "tang", "luc", 0, "Thỉ Cổ hai màu, vĩnh viễn tăng sức lực như Bạch Thỉ và Hắc Thỉ."],
  ["Bone Bamboo Gu", "Cốt Trúc Cổ", 1, "phu", "", 0, "Cổ hình đốt trúc bằng xương, bày bán ở chợ bộ tộc Bắc Nguyên."],
  ["Cleansing Water Gu", "Tịnh Thủy Cổ", 1, "phu", "", 0, "Nước trong dùng gột rửa; từng được rao bán trên Thanh Mao sơn."],
  ["Ghost Fire Gu", "Quỷ Hỏa Cổ", 1, "cong", "", 0, "Lửa ma, có bản nhất tới tam chuyển; Phương Nguyên dùng khi vây đánh Bùi bộ."],
  ["Grass Puppet Gu", "Thảo Khôi Cổ", 1, "phu", "moc", 0, "Tạo con rối cỏ đánh thay người; có bản nhiều chuyển, Bắc bộ dùng làm thảo kiếm binh."],
  ["Moonlight Crawling Mountain Tiger", "Nguyệt Quang Ba Sơn Hổ", 1, "chua", "", 0, "Saga of Gu xếp vào mục Cổ, ghi nhất chuyển; trang chưa có thêm thông tin."],
  ["Second Aperture Gu", "Nhị Khiếu Cổ", 1, "tu", "", 0, "Cổ mở không khiếu thứ hai; cổ phương tìm thấy ở Tam Xoa sơn."],
  ["Slavery Gu", "Nô Dịch Cổ", 1, "no", "no", 0, "Gieo vào người để khống chế; có bản nhất, tam và ngũ chuyển."],
  ["Beggar Moth", "Khất Cái Nga", 2, "tru", "", 0, "Ngài chứa đồ, có bản nhị tới ngũ chuyển."],
  ["Brown Bear Innate Strength Gu", "Tông Hùng Bản Lực Cổ", 2, "tang", "luc", 0, "Cho sức lực một con gấu nâu; Hùng Lực của Hùng gia từng dùng."],
  ["Earth Treasury Flower Gu", "Địa Tạng Hoa Cổ", 2, "tru", "tho", 0, "Hoa chôn dưới đất làm kho cất đồ; Hoa Tửu Hành Giả dùng giấu truyền thừa."],
  ["Monolith Gu", "Bia Thạch Cổ", 2, "thu", "tho", 0, "Cổ phòng ngự dòng da đá của Cổ Nguyệt Man Thạch, mất trong lang triều."],
  ["Plunder Gu", "Cướp Đoạt Cổ", 2, "phu", "", 0, "Cổ của Hùng gia trên Thanh Mao sơn; Phương Nguyên luyện được và dùng đối phó Bạch Ngưng Băng."],
  ["Star Arrow Gu", "Tinh Tiễn Cổ", 2, "cong", "tinh", 0, "Bắn tên sao; thường gặp kèm đá có tinh văn."],
  ["Bone Flesh Unity Gu", "Cốt Nhục Đoàn Viên Cổ", 3, "tu", "", 0, "Phương Nguyên và Bạch Ngưng Băng luyện ở Bạch Cốt sơn; hai người dùng chung để cùng tu luyện."],
  ["Charred Thunder Potato Mother Gu", "Tiêu Lôi Thổ Đậu Mẫu Cổ", 3, "phu", "", 0, "Cổ mẹ kết ra quả Tiêu Lôi Thổ Đậu; của Trần Thúy Hoa."],
  ["Flash of Inspiration Gu", "Linh Quang Nhất Hiện Cổ", 3, "phu", "quang", 1, "Lóe lên linh cảm trong chốc lát; Phương Nguyên mua để suy diễn."],
  ["Flying Bone Shield Gu", "Phi Cốt Thuẫn Cổ", 3, "thu", "cot", 0, "Khiên xương bay quanh người; gọi được ba khiên ghép thành tường chắn."],
  ["Footless Bird", "Vô Túc Điểu", 3, "dong", "", 0, "Chim không chân, chở người bay mãi không đáp; Phương Nguyên dùng thoát khỏi Bạch Cốt sơn."],
  ["Green Bull Labor Gu", "Thanh Ngưu Lao Lực Cổ", 3, "cong", "luc", 0, "Gọi hư ảnh trâu xanh rắn chắc lao vào địch; mất khi dung luyện."],
  ["Heavenly Essence Treasure Lotus", "Thiên Nguyên Bảo Liên", 3, "tu", "", 0, "Sen sinh nguyên thạch, như suối nguyên thạch mang theo người; về sau tiến hóa tới cửu chuyển."],
  ["Horizontal Charge Gu", "Hoành Trùng Cổ", 3, "dong", "", 0, "Lao ngang một đoạn rất nhanh; dung luyện thành Hoành Trùng Trực Xung Cổ."],
  ["Iron Thorn Thistle Gu", "Thiết Thứ Kế Cổ", 3, "thu", "moc", 0, "Bản mệnh Cổ của Trần Thúy Hoa, hóa thành áo gai sắt."],
  ["Lightning Eye Gu", "Điện Nhãn Cổ", 3, "tham", "loi", 0, "Mắt sét nhìn xuyên sương mù; Bạch Ngưng Băng dùng."],
  ["Man-beast Burial Gu", "Nhân Thú Táng Sinh Cổ", 3, "tu", "", 0, "Cổ giúp đột phá cảnh giới, đổi bằng tổn hại tư chất."],
  ["Photo-audio Gu", "Lưu Ảnh Tồn Thanh Cổ", 3, "phu", "", 0, "Ghi lại hình và tiếng; Hoa Tửu Hành Giả để lại, Cổ Nguyệt Bác giữ."],
  ["Snowball Gu", "Tuyết Cầu Cổ", 3, "cong", "bang", 0, "Ném cầu tuyết; Bạch Ngưng Băng dùng."],
  ["Starlight Firefly Gu", "Tinh Huỳnh Cổ", 3, "phu", "tinh", 0, "Đom đóm ánh sao; Phương Nguyên có được rồi đem trao đổi."],
  ["Strength Qi Gu", "Lực Khí Cổ", 3, "cong", "luc", 0, "Đẩy sức lực thành khí đánh từ xa; hiếm ở Bắc Nguyên."],
  ["Thunder Shield Gu", "Lôi Thuẫn Cổ", 3, "thu", "loi", 0, "Khiên sét chắn đòn."],
  ["White Silver Relic Gu", "Bạch Ngân Xá Lợi Cổ", 3, "tu", "nhan", 0, "Giúp Cổ Sư tam chuyển tăng tu vi trong đại cảnh giới; dòng xá lợi sau Xích Thiết."],
  ["Brain Explosion Gu", "Bạo Não Cổ", 4, "cong", "", 0, "Làm nổ đầu óc mục tiêu; Biện Tư Huyền đặt làm bẫy."],
  ["Bright Pearl Gu", "Minh Châu Cổ", 4, "tru", "", 0, "Viên ngọc sáng dùng phong ấn và cất giữ."],
  ["Charging Crash Gu", "Hoành Trùng Trực Xung Cổ", 4, "dong", "", 0, "Dung luyện từ Hoành Trùng Cổ; lao thẳng đâm địch."],
  ["Djinn Heart Gu", "Thần Đăng Tâm Cổ", 4, "phu", "", 0, "Cổ Hoàng đình Bắc Nguyên dùng; có bản tứ và tam chuyển."],
  ["Emotion Poetry Gu", "Tình Thi Cổ", 4, "phu", "tri", 1, "Dòng tình của trí đạo; Lý Tiểu Bạch định dùng để tu luyện."],
  ["Expend Strength Gu", "Phí Lực Cổ", 4, "cong", "luc", 1, "Đốt sức lực để tăng uy; về sau thành tiên Cổ thất chuyển."],
  ["Instant Success Gu", "Nhất Xúc Nhi Tựu Cổ", 4, "phu", "", 0, "Một lần là thành, đổi bằng thọ nguyên; Phương Nguyên mua ở đấu giá."],
  ["Problem Nipped in the Bud Gu", "Phòng Hoạn Vị Nhiên Cổ", 4, "tham", "", 0, "Cảnh báo hiểm họa trước khi xảy ra; của Thiết Huyết Lãnh."],
  ["Snow Wash Gu", "Tuyết Tẩy Cổ", 4, "phu", "bang", 0, "Cổ băng tuyết Phương Nguyên bắt được."],
  ["Sole Blade Gu", "Đan Đao Cổ", 4, "cong", "dao", 0, "Một lưỡi đao duy nhất; Đao Ma, Phan Bình từng dùng."],
  ["Sword Qi Gu", "Kiếm Khí Cổ", 4, "cong", "kiem", 0, "Phóng kiếm khí; về sau có bản tiên Cổ."],
  ["Amplify Effect Gu", "Tăng Hiệu Cổ", 5, "phu", "", 0, "Khuếch đại hiệu quả Cổ khác; Cổ cốt lõi của Tứ Tý Địa Vương."],
  ["Beast Strength Placenta Gu", "Thú Lực Thai Bàn Cổ", 5, "tang", "luc", 0, "Nhau thai nuôi thú lực, luyện thêm ở Tam Xoa sơn."],
  ["Borrow Strength Gu", "Tá Lực Cổ", 5, "tang", "luc", 1, "Mượn sức ngoại vật; dùng làm lõi sát chiêu lực đạo."],
  ["Close Door Gu", "Bế Môn Cổ", 5, "phu", "", 0, "Đóng lối vào chân truyền Lạc Phách Cốc, cặp với Khai Môn Cổ."],
  ["Connecting Heaven Gu", "Thông Thiên Cổ", 5, "phu", "", 0, "Nối tới thiên lực; đổi được ở Lang Gia."],
  ["Earth Treasury Flower King Gu", "Địa Tạng Hoa Vương Cổ", 5, "tru", "tho", 0, "Bản vương của Địa Tạng Hoa Cổ, chôn giữ được nhiều hơn."],
  ["Jade Sky Gu", "Bích Không Cổ", 5, "phu", "", 0, "Cổ của Long Thanh Thiên; về sau Phương Nguyên đoạt được."],
  ["Justice Gu", "Công Đạo Cổ", 5, "phu", "", 0, "Cổ ngũ chuyển xuất hiện ở hồi rất muộn."],
  ["Kinship Bloodworm", "Huyết Thân Trùng", 5, "tham", "huyet", 0, "Truy tìm người cùng huyết thống; Thiên Hạc Thượng Nhân luyện."],
  ["Life-burial Jade Gu", "Táng Sinh Ngọc Cổ", 5, "tri", "", 0, "Quan tài ngọc giữ mạng người sắp chết; của Thiên Hạc Thượng Nhân."],
  ["Purple Crystal Relic Gu", "Tử Tinh Xá Lợi Cổ", 5, "tu", "nhan", 0, "Xá lợi giúp Cổ Sư ngũ chuyển tăng tu vi."],
  ["Soul Explosion Gu", "Hồn Bạo Cổ", 5, "cong", "hon", 0, "Nổ hồn phách gây trọng thương; Biện Tư Huyền dùng."],
  ["Spirit Peach Gu", "Linh Đào Cổ", 5, "phu", "moc", 0, "Cổ của Đào Tử."],
  ["Stargate Gu", "Tinh Môn Cổ", 5, "dong", "tinh", 0, "Mở cổng sao dịch chuyển; địa linh Lang Gia mời Phương Nguyên luyện."],
  ["White Form Immortal Snake", "Bạch Tướng Tiên Xà", 5, "tang", "", 0, "Rắn trắng được gọi là Đại Tiên trong truyền thừa, gắn với huyết mạch Bạch Ngưng Băng."],
  // ───────── Cổ thành phần sát chiêu nguyên tác (thêm 2026-12-17) ─────────
  // Tên tiếng Anh theo Saga of Gu; trang không ghi chuyển / tên Việt → tên Hán Việt và chuyển do game đặt (người chơi duyệt 2026-12-17).
  ["Clear Water Gu", "Thanh Thủy Cổ", 1, "phu", "thuy", 0, "Một trong ba Cổ nhất chuyển của Hôi Mông Nhãn. Game: chuyển do game đặt."],
  ["Revolving Gu", "Hồi Chuyển Cổ", 2, "dong", "phong", 0, "Cổ phụ của Băng Nhận Phong Bạo (Bạch Ngưng Băng). Game: chuyển do game đặt."],
  ["Swirl Gu", "Toàn Qua Cổ", 2, "dong", "phong", 0, "Cổ di chuyển, xoay người nhanh hơn; một trong các Cổ của Băng Nhận Phong Bạo. Game: chuyển do game đặt."],
  ["Accumulate Virtue Gu", "Tích Đức Cổ", 2, "phu", "nhan", 0, "Tích đức; tiêu hết để thi triển Dĩ Đức Phục Nhân."],
  ["Star Thought Gu", "Tinh Niệm Cổ", 3, "cong", "tri", 1, "Niệm như sao kết thành mây tinh niệm đánh vào tâm trí; lõi Thất Tinh Quang (Đông Phương Dư Lượng). Game: chuyển do game đặt."],
  ["Lightning Spear Gu", "Lôi Thương Cổ", 3, "cong", "loi", 0, "Phóng thương sét; Cổ Sư Trịnh bộ cùng dùng để hợp thành Kim Ngân Lôi Long. Game: chuyển do game đặt."],
  ["Eagle Claw Gu", "Ưng Trảo Cổ", 3, "tang", "bien", 0, "Móng ưng; thành phần Kim Ngân Lôi Long. Game: chuyển do game đặt."],
  ["Rhino Horn Gu", "Tê Giác Cổ", 3, "tang", "bien", 0, "Sừng tê; thành phần Kim Ngân Lôi Long. Game: chuyển do game đặt."],
  ["Silver Scales Gu", "Ngân Lân Cổ", 3, "thu", "", 0, "Vảy bạc; thành phần Kim Ngân Lôi Long. Game: chuyển do game đặt."],
  ["Rolling Meat Gu", "Cổn Nhục Cổ", 3, "cong", "luc", 0, "Cuộn thân thành khối thịt lăn nghiền địch (Chu Bá). Game: chuyển do game đặt."],
  ["Blade Aura Gu", "Đao Mang Cổ", 3, "cong", "dao", 0, "Bọc thân bằng đao mang; ghép với Cổn Nhục Cổ thành Cổn Đao Nhục. Game: chuyển do game đặt."],
  ["Fuel Oil Gu", "Nhiên Du Cổ", 3, "phu", "viem", 0, "Tạo biển dầu cháy; thành phần Hỏa Hải Song Long Sát (Viêm Đồ). Game: chuyển do game đặt."],
  ["Fixed Star Gu", "Định Tinh Cổ", 3, "tham", "tinh", 0, "Cổ định vị cài lên người bị truy; ghép với Sưu Tỏa Cổ. Game: chuyển do game đặt."],
  ["Swift Shadow Gu", "Tật Ảnh Cổ", 3, "dong", "anh", 0, "Thân ảnh lướt nhanh; thành phần Tốc Chiến Phong (Thiết Đao Khổ). Game: chuyển do game đặt."],
  ["Consecutive Slash Gu", "Liên Trảm Cổ", 3, "cong", "dao", 0, "Chém liên tiếp; thành phần Tốc Chiến Phong. Game: chuyển do game đặt."],
  ["Starlight Gu", "Tinh Quang Cổ", 3, "thu", "tinh", 0, "Ánh sao; dùng số lượng lớn kết Huyễn Tinh Giáp. Game: chuyển do game đặt."],
  ["Bane Star Gu", "Tai Tinh Cổ", 3, "thu", "tinh", 0, "Sao tai họa; đi cùng Huyễn Tinh Giáp. Game: chuyển do game đặt."],
  ["Star Shield Gu", "Tinh Thuẫn Cổ", 3, "thu", "tinh", 0, "Khiên sao; đi cùng Huyễn Tinh Giáp. Game: chuyển do game đặt."],
  ["Empty Fist Gu", "Không Quyền Cổ", 4, "cong", "luc", 0, "Quyền không; thành phần Thái Cổ Quang Quyền (Tiêu Mang). Game: chuyển do game đặt."],
  ["My Will Gu", "Ngã Ý Cổ", 4, "phu", "quang", 0, "Ý chí của ta; thành phần Ngã Vinh Thương (Tiêu Mang). Game: chuyển do game đặt."],
  ["Bright Spear Gu", "Minh Thương Cổ", 4, "cong", "quang", 0, "Giáo ánh sáng; thành phần Ngã Vinh Thương. Game: chuyển do game đặt."],
  ["Dark Toss Gu", "Ám Đầu Cổ", 4, "phu", "am", 0, "Bọc vật vào bóng tối, giấu khí tức; ghép với Minh Châu Cổ. Game: chuyển do game đặt."],
  ["Heaven's Will Gu", "Thiên Ý Cổ", 5, "phu", "quang", 0, "Thuận thiên ý; thành phần Thái Cổ Quang Quyền. Game: chuyển do game đặt."],
  ["Wind Overlord Gu", "Phong Bá Cổ", 5, "tang", "phong", 0, "Bá chủ gió; ghép với Bá Lực Cổ thành Tứ Tý Phong Vương. Game: chuyển đặt bằng Địa Bá Cổ."],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const CTL_BY_KEY = new Map(CTL_GU.map((g) => [guNameKey(g.name), g]));

const SOG_GU: GuDef[] = ROWS.map(([en, name, rank, kind, path, stated, desc]) => {
  const ctl = CTL_BY_KEY.get(guNameKey(name));
  // chưa rõ lưu phái → lấy theo wiki Cổ Tiên Lộ nếu có
  const usePath = (path || ctl?.paths[0] || null) as PathId | null;
  return {
    id: slug(en), name, en, rank, kind, desc, src: "sog",
    path: usePath,
    pathSrc: path ? (stated ? "sog" : "suy") : usePath ? "ctl" : null,
    paths2: ctl && ctl.paths.length > 1 ? ctl.paths.filter((p) => p !== usePath) : undefined,
    han: GU_HAN[guNameKey(name)],
    ...SOG_GU_INFO[en],
  };
});

const vnSlug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const SOG_KEYS = new Set(ROWS.map((r) => guNameKey(r[1])));
/** Cổ chỉ có trong wiki Cổ Tiên Lộ: thêm vào Cổ phổ với tên, chuyển, lưu phái */
const CTL_ONLY: GuDef[] = CTL_GU.filter((g) => !SOG_KEYS.has(guNameKey(g.name))).map((g) => ({
  id: `ctl-${vnSlug(g.name)}`, name: g.name, en: "", rank: g.rank, kind: "chua" as GuKind, desc: "", src: "ctl",
  path: g.paths[0] ?? null, pathSrc: g.paths[0] ? "ctl" : null,
  paths2: g.paths.length > 1 ? g.paths.slice(1) : undefined,
  han: GU_HAN[guNameKey(g.name)],
}));

// tên khác dấu có thể trùng slug (Diệp Dực / Điệp Dực) → thêm hậu tố
const usedIds = new Set(SOG_GU.map((g) => g.id));
for (const g of CTL_ONLY) {
  let id = g.id, n = 2;
  while (usedIds.has(id)) id = `${g.id}-${n++}`;
  g.id = id;
  usedIds.add(id);
}

export const GU: GuDef[] = [...SOG_GU, ...CTL_ONLY].sort((a, b) => a.rank - b.rank);

/**
 * Hình Cổ trùng: tải trực tiếp từ Saga of Gu (https://sagaofgu.com/art/gu/<id>.webp).
 * Trang không ghi giấy phép cho hình → chỉ dùng thử nghiệm; trước khi phát hành cần xin phép
 * hoặc thay GU_ART_BASE bằng thư mục hình của mình (cùng tên file <id>.webp).
 */
export const guArtUrl = (g: GuDef) => guArtSrcs(g.id, g.path);
/** Trang đầy đủ (chủ sở hữu, thức ăn, chương xuất hiện, công thức…) */
export const guPageUrl = (g: GuDef) =>
  g.src === "ctl" ? "https://cotienlo.com/wiki/co.html" : `https://sagaofgu.com/gu/${g.id}/`;

export const RANK_NAMES = ["", "Nhất chuyển", "Nhị chuyển", "Tam chuyển", "Tứ chuyển", "Ngũ chuyển"];

export const guById = (id: string) => GU.find((g) => g.id === id);
export const guByRank = (rank: number) => GU.filter((g) => g.rank === rank);
