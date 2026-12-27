/**
 * Sự kiện ngẫu nhiên khi thám hiểm. Mỗi lượt thám hiểm rút 1 sự kiện theo trọng số.
 * - auto: tự xử lý ngay.
 * - choice: thám hiểm tạm dừng tới khi người chơi chọn (offline cũng dừng chờ).
 * Logic từng sự kiện ở src/game/explore.ts; số liệu ở đây là game tự đặt (trừ phần ghi nguyên tác).
 * Nguyên thạch KHÔNG rơi mỗi lượt — chỉ có ở vài sự kiện bất ngờ (đánh dấu ◆).
 */
import { OBSTACLES, type ObstacleNeed } from "./obstacles";

export type EventKind = "auto" | "choice";

export interface ExploreEventDef {
  id: string;
  name: string;
  kind: EventKind;
  weight: number;
  minRank?: number;
  text: string;                              // lời dẫn
  choices?: { id: string; label: string; outcome: string; need?: ObstacleNeed }[];
  outcome?: string;                          // kết quả (sự kiện tự động)
  stones?: boolean;                          // có thể nhận nguyên thạch
  canon?: string;                            // liên hệ nguyên tác
  obstacle?: boolean;                        // chướng ngại vật (data/obstacles.ts)
  hint?: boolean;                            // chỉ gặp khi đi theo ô và còn chỗ để chỉ (game/soloHint.ts)
}

export const EXPLORE_EVENTS: ExploreEventDef[] = [
  { id: "yen-binh", name: "Đường núi yên bình", kind: "auto", weight: 18,
    text: "Gió núi thổi qua rừng trúc, chẳng có gì đáng chú ý.", outcome: "Không có gì." },
  { id: "nhat-vat-lieu", name: "Nhặt vật liệu", kind: "auto", weight: 30,
    text: "Ven đường có vật liệu luyện Cổ.", outcome: "+1–2 vật liệu phàm cấp (tỉ lệ theo vực và phe)." },
  { id: "hai-luom", name: "Hái lượm", kind: "auto", weight: 16,
    text: "Hái được thức ăn quanh vùng.", outcome: "+1–3 thức ăn của khu vực (nuôi Cổ / hồi khí huyết)." },
  { id: "bui-sinh-co", name: "Bụi cỏ sinh cơ", kind: "auto", weight: 3,
    text: "Một bụi Cửu Diệp Sinh Cơ Thảo hoang rụng lá.", outcome: "+1 lá sinh cơ.",
    canon: "Lá sinh cơ dùng trị thương trong nguyên tác." },
  { id: "tui-nguyen-thach", name: "Túi nguyên thạch rơi", kind: "auto", weight: 2.5, stones: true,
    text: "Một túi vải cũ lấp dưới lá khô.", outcome: "◆ +1–3 × chuyển nguyên thạch." },
  { id: "thi-the-co-su", name: "Thi thể Cổ Sư", kind: "auto", weight: 1.2, stones: true,
    text: "Hài cốt một Cổ Sư bỏ mạng trong núi.", outcome: "◆ +3–8 × chuyển nguyên thạch, 1 vật liệu." },
  { id: "co-hoang", name: "Cổ hoang", kind: "auto", weight: 3,
    text: "Một con Cổ hoang bò ra từ khe đá.", outcome: "+1 Cổ hoang (cần luyện hóa, ý chí gấp đôi Cổ mua)." },
  { id: "truot-doc", name: "Trượt dốc đá", kind: "auto", weight: 5,
    text: "Đá vụn lở dưới chân.", outcome: "−10–20% khí huyết." },
  { id: "mua-rung", name: "Mưa rừng", kind: "auto", weight: 5,
    text: "Mưa lớn bất chợt, đường trơn khó đi.", outcome: "−15 thể lực." },
  { id: "ran-doc", name: "Rắn độc", kind: "auto", weight: 2.5,
    text: "Một con rắn độc lao ra từ bụi cỏ.", outcome: "−15% khí huyết, −10 thể lực." },

  { id: "da-thu", name: "Gặp dã thú", kind: "choice", weight: 10,
    text: "Một con dã thú chắn đường, mắt đỏ ngầu.",
    choices: [
      { id: "danh", label: "Chiến đấu", outcome: "Đánh tự động bằng Cổ chiến đấu. Thắng: thịt thú + vật liệu thú. Thua: thoát thân và trọng thương, hoặc tử vong." },
      { id: "ne-don", label: "Tự né đòn", outcome: "Tự chạy né đòn của thú; đứng yên thì tự thôi động Cổ, bấm nút để ra sát chiêu. Thắng, thua như Chiến đấu." },
      { id: "ban-co", label: "Trận bàn cờ", outcome: "Sân lục giác, mỗi lượt 10 nhịp: xếp trước đường đi và chiêu, rồi hai bên cùng ra tay. Đang thử nghiệm. Thắng, thua như Chiến đấu." },
      { id: "danh-tay", label: "Tự thao tác", outcome: "Tự chọn từng lượt: đơn chiêu, sát chiêu công / thủ, ăn đồ hồi khí huyết, bỏ chạy." },
      { id: "chay", label: "Bỏ chạy", outcome: "Tỉ lệ thoát theo tốc độ (30–90%). Thất bại: trúng một đòn, −10 thể lực." },
      { id: "thu-phuc", label: "Thu phục", outcome: "Cần Nô đạo Cổ hợp loài và đủ hồn lực. Đánh gục rồi nô dịch (60% + 15% mỗi chuyển Cổ dư); Cổ trói buộc với con thú." },
    ],
    canon: "Dã lang, heo rừng nanh sắt, Lôi Quan Lang ở vùng Thanh Mao Sơn." },
  { id: "to-ong", name: "Tổ ong Cuồng Châm", kind: "choice", weight: 4,
    text: "Tổ ong vàng sẫm treo trên cành, ong vo ve canh giữ.",
    choices: [
      { id: "lay", label: "Lấy tổ ong", outcome: "+1 Tổ ong Cuồng Châm; 50% bị đốt −20% khí huyết." },
      { id: "bo-qua", label: "Bỏ qua", outcome: "Không có gì." },
    ] },
  { id: "hang-toi", name: "Hang động tối", kind: "choice", weight: 4, stones: true,
    text: "Cửa hang khuất sau thác nước nhỏ, hơi lạnh phả ra.",
    choices: [
      { id: "vao", label: "Vào thám thính", outcome: "60%: ◆ 2–5 × chuyển nguyên thạch + 2 vật liệu · 25%: lạc đường −20 thể lực · 15%: bẫy đá −30% khí huyết." },
      { id: "di-tiep", label: "Đi tiếp", outcome: "Không có gì." },
    ] },
  { id: "thuong-nhan", name: "Thương nhân dạo", kind: "choice", weight: 3,
    text: "Đoàn thương nhân nhỏ dừng chân, bày hàng bên đường.",
    choices: [
      { id: "mua", label: "Mua hàng", outcome: "Mua món được chào với giá bằng một nửa chợ." },
      { id: "tu-choi", label: "Từ chối", outcome: "Không có gì." },
    ],
    canon: "Đoàn thương nhân Giả gia ghé các trại trên Thanh Mao Sơn." },
  { id: "dong-toc", name: "Đồng tộc bị thương", kind: "choice", weight: 3, stones: true,
    text: "Một Cổ Sư cùng phe nằm bên đường, thương thế nặng.",
    choices: [
      { id: "giup", label: "Chia đồ trị thương", outcome: "Mất 1 món hồi khí huyết. ◆ Được cảm tạ 4–8 × chuyển nguyên thạch." },
      { id: "mac-ke", label: "Mặc kệ", outcome: "Không có gì." },
    ] },
  // tự chế (người chơi chốt 2026-12-22), trọng số tự đặt
  { id: "co-su-chi-duong", name: "Cổ Sư qua đường", kind: "choice", weight: 3, hint: true,
    text: "Một tán tu tự xưng Phù Vân Tử ngồi nghỉ bên đường, mắt không rời túi của bạn.",
    choices: [
      { id: "bat-chuyen", label: "Bắt chuyện", outcome: "Được chỉ một chỗ chưa tới, hay có đồ hợp tu vi: tan sương quanh đó và đánh dấu trên bản đồ." },
      { id: "di-tiep", label: "Đi tiếp", outcome: "Không có gì." },
    ] },
  { id: "ruou-khi", name: "Rượu khỉ", kind: "choice", weight: 2.5,
    text: "Bầy khỉ giấu hũ rượu trái cây trong hốc cây.",
    choices: [
      { id: "trom", label: "Trộm rượu", outcome: "60%: +1–2 Hầu nhi tửu · 40%: bị bầy khỉ đánh −15% khí huyết." },
      { id: "bo-di", label: "Bỏ đi", outcome: "Không có gì." },
    ],
    canon: "Hầu nhi tửu do bầy khỉ ủ — nuôi Tửu Trùng." },
  { id: "tan-tu", name: "Tán tu chặn đường", kind: "choice", weight: 1.5,
    text: "Một tán tu Cổ Sư chặn đường đòi lộ phí.",
    choices: [
      { id: "nop", label: "Nộp lộ phí", outcome: "Mất 20% nguyên thạch (tối đa 30 × chuyển)." },
      { id: "chay", label: "Liều mình bỏ chạy", outcome: "50%: thoát · 50%: trúng đòn −40% khí huyết (có thể tử vong)." },
    ] },
];

/** Chướng ngại vật dưới dạng sự kiện lựa chọn (không nằm trong bảng rút thường; rút riêng theo vùng) */
export const OBSTACLE_EVENTS: ExploreEventDef[] = OBSTACLES.map((o) => ({
  id: o.id, name: o.name, kind: "choice", weight: 0, text: o.text, canon: o.canon, obstacle: true,
  choices: o.choices.map((ch) => ({ id: ch.id, label: ch.label, outcome: ch.ok, need: ch.need })),
}));

export const EVENT_BY_ID: Record<string, ExploreEventDef> = Object.fromEntries([...EXPLORE_EVENTS, ...OBSTACLE_EVENTS].map((e) => [e.id, e]));
