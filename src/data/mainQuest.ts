/**
 * Nhiệm vụ chính tuyến: một chuỗi bước liên tục, dẫn người chơi từ khai khiếu tới tam chuyển sơ giai
 * và thăng luyện bản mệnh Cổ lên nhị chuyển. Lời dẫn, phần thưởng là game tự đặt.
 *
 * Mục tiêu có 2 loại:
 *  - trạng thái (kiểm tra trực tiếp từ save): có bản mệnh, cảnh giới, số Cổ đã luyện hóa, có vật phẩm…
 *  - sự kiện (đếm từ lúc bắt đầu bước): thám hiểm, săn thú, cho Cổ ăn, trả nhiệm vụ gia tộc.
 * `skipAt`: save cũ đã đạt mức cảnh giới này (chuyển × 4 + tiểu cảnh) thì bỏ qua bước (không nhận thưởng).
 * File này không import guSystem / battle để tránh vòng phụ thuộc — kiểm tra trạng thái nằm ở game/mainQuest.ts.
 */

export type MainObjective =
  // trạng thái
  | { type: "hasVital"; label: string }
  | { type: "vitalRefined"; label: string }
  | { type: "level"; rank: number; stage: number; label: string }
  | { type: "refinedGu"; n: number; label: string }
  | { type: "vitalRank"; n: number; label: string }
  | { type: "vitalRecipeReady"; label: string }
  | { type: "items"; items: Record<string, number>; label: string }
  // sự kiện
  | { type: "explore"; n: number; minDanger?: number; label: string }
  | { type: "kill"; n: number; enemies?: string[]; minRank?: number; label: string; altLabel?: string }
  | { type: "feed"; n: number; label: string }
  | { type: "family"; n: number; label: string };

export interface MainReward { stones?: number; items?: Record<string, number>; mats?: Record<string, number>; vitalFood?: number;
  /** cống hiến gia tộc, lệnh bài đặc cách (game) */
  contrib?: number; tokens?: number;
  /** học đường truyền sát chiêu ứng với bản mệnh Cổ hiện tại */
  vitalMove?: boolean }

export interface MainStep {
  id: string;
  chapter: number;
  title: string;
  story: string;
  objectives: MainObjective[];
  reward: MainReward;
  skipAt?: number;
}

export const CHAPTERS = ["", "Khai khiếu", "Thăng bản mệnh", "Lang triều"];

/** họ sói (dùng cho Lang triều); khu vực không có sói thì tính mọi dã thú từ chuyển `minRank` */
export const WOLVES = ["da-lang", "dien-lang", "dung-dien-lang", "loi-quan-lang", "cuong-dien-lang"];

const L = (rank: number, stage: number) => rank * 4 + stage;

export const MAIN_STEPS: MainStep[] = [
  // ── Chương I · Khai khiếu ──
  { id: "khai-khieu", chapter: 1, title: "Lễ khai khiếu", skipAt: L(2, 0),
    story: "Không khiếu đã mở. Trưởng lão học đường dẫn các thiếu niên vào kho gia tộc: mỗi người được chọn một con làm bản mệnh Cổ.",
    objectives: [{ type: "hasVital", label: "Chọn bản mệnh Cổ ở Gia tộc → Kho gia tộc" }],
    reward: { stones: 10 } },
  { id: "luyen-hoa", chapter: 1, title: "Luyện hóa bản mệnh", skipAt: L(2, 0),
    story: "Cổ trùng mới nhận vẫn còn ý chí riêng. Dùng chân nguyên mài mòn ý chí của nó thì mới sai khiến được.",
    objectives: [{ type: "vitalRefined", label: "Luyện hóa xong bản mệnh Cổ" }],
    reward: { stones: 10, vitalFood: 6 } },
  { id: "nuoi-co", chapter: 1, title: "Nuôi Cổ", skipAt: L(2, 0),
    story: "Cổ trùng đói sẽ chết. Cổ Sư nghèo nhất cũng phải lo cho Cổ ăn trước khi lo cho mình.",
    objectives: [{ type: "feed", n: 1, label: "Cho Cổ ăn 1 bữa (tự cho ăn cũng tính)" }],
    reward: { stones: 10 } },
  { id: "trung-giai", chapter: 1, title: "Ôn dưỡng khiếu bích", skipAt: L(2, 0),
    story: "Ngày ngày ngồi thiền, dùng chân nguyên ôn dưỡng khiếu bích. Khiếu bích dày lên thì cảnh giới mới tiến.",
    objectives: [{ type: "level", rank: 1, stage: 1, label: "Đạt Chuyển 1 Trung giai" }],
    reward: { stones: 20 } },
  { id: "ra-trai", chapter: 1, title: "Ra khỏi trại", skipAt: L(2, 0),
    story: "Nguyên thạch không tự rơi từ trời. Muốn có vật liệu nuôi Cổ, phải tự mình ra núi.",
    objectives: [{ type: "explore", n: 5, label: "Thám hiểm 5 lượt" }],
    reward: { stones: 15, items: { "sinh-co-diep": 1 } } },
  { id: "viec-toc", chapter: 1, title: "Việc trong tộc", skipAt: L(2, 0),
    story: "Gia tộc nuôi ngươi, ngươi cũng phải góp sức. Bảng nhiệm vụ gia tộc luôn có việc cần người làm.",
    objectives: [{ type: "family", n: 1, label: "Trả 1 nhiệm vụ gia tộc" }],
    reward: { stones: 20, contrib: 20 } },
  { id: "san-thu", chapter: 1, title: "Săn dã thú", skipAt: L(2, 0),
    story: "Dã thú quanh núi là mối họa, cũng là nguồn thịt và vật liệu. Thử sức với chúng. Ai làm được, học đường truyền cho một sát chiêu nhập môn hợp với bản mệnh Cổ.",
    objectives: [{ type: "kill", n: 3, label: "Hạ 3 dã thú" }],
    reward: { stones: 25, items: { "thit-thu": 3 }, vitalMove: true } },
  { id: "cao-giai", chapter: 1, title: "Cao giai", skipAt: L(2, 0),
    story: "Khiếu bích hóa thành màng nước. Thêm một bước nữa là chạm tới đỉnh phong nhất chuyển.",
    objectives: [{ type: "level", rank: 1, stage: 2, label: "Đạt Chuyển 1 Cao giai" }],
    reward: { stones: 30 } },
  { id: "phong-than", chapter: 1, title: "Phòng thân", skipAt: L(2, 0),
    story: "Một con Cổ không đủ để sống sót ngoài kia. Kiếm thêm Cổ — mua ở chợ, thương đoàn, hoặc bắt Cổ hoang.",
    objectives: [{ type: "refinedGu", n: 2, label: "Có 2 Cổ đã luyện hóa" }],
    reward: { stones: 30 } },
  { id: "dinh-phong-1", chapter: 1, title: "Đỉnh phong nhất chuyển", skipAt: L(2, 0),
    story: "Khiếu bích đã dày tới cực hạn của nhất chuyển. Tích đủ chân nguyên rồi dồn sức xung kích.",
    objectives: [{ type: "level", rank: 1, stage: 3, label: "Đạt Chuyển 1 Đỉnh phong" }],
    reward: { stones: 40 } },
  { id: "nhi-chuyen", chapter: 1, title: "Xung kích nhị chuyển", skipAt: L(2, 0),
    story: "Dồn chân nguyên đánh vỡ tinh bích. Thành công thì bước vào hàng Cổ Sư nhị chuyển, được học đường trao Cổ phương thăng luyện bản mệnh.",
    objectives: [{ type: "level", rank: 2, stage: 0, label: "Đột phá Chuyển 2" }],
    reward: { stones: 60, contrib: 30 } },

  // ── Chương II · Thăng bản mệnh ──
  { id: "nguyen-lieu", chapter: 2, title: "Chuẩn bị thăng luyện", skipAt: L(3, 0),
    story: "Cổ phương trong tay, giờ phải gom đủ Cổ phụ và vật liệu. Bấm vào từng món ở mục Hợp luyện để xem nơi kiếm.",
    objectives: [{ type: "vitalRecipeReady", label: "Đủ Cổ và vật liệu theo Cổ phương thăng luyện bản mệnh" }],
    reward: { stones: 40 } },
  { id: "thang-luyen", chapter: 2, title: "Thăng luyện bản mệnh", skipAt: L(3, 0),
    story: "Hợp luyện là canh bạc: thất bại thì mất nguyên thạch, vật liệu và Cổ phụ. Bản mệnh Cổ chỉ bị thương, không chết.",
    objectives: [{ type: "vitalRank", n: 2, label: "Bản mệnh Cổ đạt nhị chuyển" }],
    reward: { stones: 80, vitalMove: true, contrib: 30 } },
  { id: "vung-hiem", chapter: 2, title: "Vùng nguy hiểm", skipAt: L(3, 0),
    story: "Cổ mạnh hơn thì đi xa hơn. Vùng nguy hiểm có vật liệu quý nhưng dã thú cũng dữ hơn.",
    objectives: [{ type: "explore", n: 10, minDanger: 2, label: "Thám hiểm 10 lượt ở vùng Nguy hiểm trở lên" }],
    reward: { stones: 40 } },
  { id: "thu-nhi-chuyen", chapter: 2, title: "Thú nhị chuyển", skipAt: L(3, 0),
    story: "Dã thú nhị chuyển đủ sức xé xác Cổ Sư non tay. Hạ được một con thì mới coi là đứng vững.",
    objectives: [{ type: "kill", n: 1, minRank: 2, label: "Hạ 1 dã thú chuyển 2" }],
    reward: { stones: 60, mats: { "beast-soul": 1 } } },
  { id: "trung-giai-2", chapter: 2, title: "Trung giai nhị chuyển", skipAt: L(3, 0),
    story: "Chân nguyên nhị chuyển màu đỏ thẫm, ôn dưỡng khiếu bích chậm hơn nhiều. Kiên nhẫn.",
    objectives: [{ type: "level", rank: 2, stage: 1, label: "Đạt Chuyển 2 Trung giai" }],
    reward: { stones: 50 } },

  // ── Chương III · Lang triều ──
  { id: "chuan-bi", chapter: 3, title: "Chuẩn bị lang triều", skipAt: L(3, 0),
    story: "Mùa này bầy sói trong núi kéo xuống thành triều. Gia tộc lệnh mọi Cổ Sư dự trữ lương thực và thuốc men.",
    objectives: [{ type: "items", items: { "thit-thu": 10, "sinh-co-diep": 3 }, label: "Có 10 thịt thú và 3 lá sinh cơ" }],
    reward: { stones: 40 } },
  { id: "lang-trieu", chapter: 3, title: "Lang triều", skipAt: L(3, 0),
    story: "Lang triều tràn tới. Giữ vững phòng tuyến, hạ càng nhiều sói càng tốt.",
    objectives: [{ type: "kill", n: 10, enemies: WOLVES, minRank: 1, label: "Hạ 10 con sói", altLabel: "Hạ 10 dã thú" }],
    reward: { stones: 100 } },
  { id: "lang-vuong", chapter: 3, title: "Thú vương", skipAt: L(3, 0),
    story: "Phía sau bầy sói là thú vương dẫn đàn. Không hạ được nó, lang triều sẽ còn quay lại.",
    objectives: [{ type: "kill", n: 1, enemies: ["loi-quan-lang", "cuong-dien-lang"], minRank: 2, label: "Hạ Lôi Quan Lang hoặc Cuồng Điện Lang", altLabel: "Hạ 1 dã thú chuyển 2 trở lên" }],
    reward: { stones: 120, mats: { "thunder-crown-wolf-fur": 1 }, contrib: 50 } },
  { id: "dinh-phong-2", chapter: 3, title: "Đỉnh phong nhị chuyển", skipAt: L(3, 0),
    story: "Qua lang triều, Cổ Sư sống sót đều tiến bộ vượt bậc. Đẩy khiếu bích tới cực hạn nhị chuyển.",
    objectives: [{ type: "level", rank: 2, stage: 3, label: "Đạt Chuyển 2 Đỉnh phong" }],
    reward: { stones: 80 } },
  { id: "tam-chuyen", chapter: 3, title: "Tam chuyển", skipAt: L(3, 1),
    story: "Đánh vỡ tinh bích lần nữa. Cổ Sư tam chuyển đã là trụ cột của một gia tộc nhỏ.",
    objectives: [{ type: "level", rank: 3, stage: 0, label: "Đột phá Chuyển 3 Sơ giai" }],
    reward: { stones: 150, tokens: 1 } }, // qua chương Lang triều: gia tộc ban lệnh bài đặc cách (game)
];

export const levelOf = (rank: number, stage: number) => L(rank, stage);
