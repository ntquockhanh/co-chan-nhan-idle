/**
 * Cảnh chính tuyến trên bản đồ: mỗi bước một cảnh ngắn (1–3 lời, mỗi lời ≤ 2 câu), chạm để tiếp.
 * Lời thoại là game tự viết (Game:), dựa theo lời dẫn sẵn có ở data/mainQuest.ts; bối cảnh học đường
 * Cổ Nguyệt trại theo nguyên tác (Saga of Gu, arc "Gu Yue Village", ch. 1–59). Chưa có ảnh chân dung NPC:
 * tạm dùng ấn chữ Hán.
 * Biến cố nguyên tác (người chơi chứng kiến, không nhận gì): Phương Chính giáp đẳng / Phương Nguyên bính đẳng (ch. 2–3),
 * Phương Nguyên chặn cửa học đường thu nguyên thạch, Phương Nguyên có Tửu Trùng (ch. 7), thương đoàn Giả gia do Giả Phú
 * tứ chuyển dẫn đầu (ch. 39), Giả Kim Sinh mất tích và Giả Phú tra hỏi, truyền thừa Hoa Tửu Hành Giả trong khe đá (ch. 46).
 * Tự chế: người chơi tận mắt thấy / nghe đồn các việc đó, và lời phản ứng của "Ta".
 * `at`: vùng thám hiểm diễn ra cảnh; khu không có vùng đó thì dùng vùng đầu của khu (trại / chỗ vào khu).
 */

export type SpeakerId = "lao" | "ta" | "ke";
/** `tms`: biến cố ở Thanh Mao Sơn — chỉ hiện với người chơi có khu nhà là Thanh Mao Sơn */
export interface SceneLine { who: SpeakerId; text: string; tms?: true }
export interface MainScene { at: string; lines: SceneLine[] }

/** Người nói: tên theo phe (học đường Cổ Nguyệt gọi "gia lão" theo nguyên tác), ấn chữ khi chưa có chân dung */
export const SPEAKERS: Record<SpeakerId, { seal: string; name: (factionId: string) => string }> = {
  lao: { seal: "老", name: (f) => (f === "co-nguyet" ? "Học đường gia lão" : "Trưởng lão học đường") },
  ta: { seal: "我", name: () => "Ta" },
  ke: { seal: "述", name: () => "Lời kể" },
};

const TRAI = "tms-ven-trai";

/** Chương I · Khai khiếu (theo id bước trong MAIN_STEPS) */
export const MAIN_SCENES: Record<string, MainScene> = {
  "khai-khieu": { at: TRAI, lines: [
    { who: "ke", text: "Phương Chính giáp đẳng, cả trại xôn xao. Anh hắn, Phương Nguyên, chỉ bính đẳng.", tms: true },
    { who: "lao", text: "Không khiếu đã mở. Từ hôm nay các ngươi là Cổ Sư." },
    { who: "lao", text: "Vào kho Cổ học đường, mỗi người chọn một con làm bản mệnh." },
  ] },
  "luyen-hoa": { at: TRAI, lines: [
    { who: "lao", text: "Cổ mới nhận còn ý chí riêng." },
    { who: "lao", text: "Dùng chân nguyên mài mòn nó, rồi mới sai khiến được." },
  ] },
  "nuoi-co": { at: TRAI, lines: [
    { who: "lao", text: "Cổ đói thì chết. Cổ Sư nghèo nhất cũng phải lo cho Cổ ăn trước." },
    { who: "ke", text: "Phương Nguyên chặn cửa học đường, thu nguyên thạch của từng người.", tms: true },
    { who: "ta", text: "Hắn chỉ bính đẳng, vậy mà không ai dám cản.", tms: true },
  ] },
  "trung-giai": { at: TRAI, lines: [
    { who: "lao", text: "Ngày ngày ngồi thiền, ôn dưỡng khiếu bích." },
    { who: "lao", text: "Khiếu bích dày lên, cảnh giới mới tiến." },
  ] },
  "ra-trai": { at: TRAI, lines: [
    { who: "ke", text: "Nghe nói Phương Nguyên một mình ra núi, mang về một con Tửu Trùng.", tms: true },
    { who: "ta", text: "Nguyên thạch không tự rơi từ trời." },
    { who: "ta", text: "Muốn có vật liệu nuôi Cổ, phải tự mình ra núi." },
  ] },
  "viec-toc": { at: TRAI, lines: [
    { who: "lao", text: "Gia tộc nuôi ngươi, ngươi cũng phải góp sức." },
    { who: "lao", text: "Bảng nhiệm vụ gia tộc lúc nào cũng có việc." },
  ] },
  "san-thu": { at: "tms-rung-truc", lines: [
    { who: "ta", text: "Dã thú quanh núi là mối họa, cũng là thịt và vật liệu." },
    { who: "lao", text: "Hạ được chúng, học đường truyền cho ngươi một sát chiêu nhập môn." },
  ] },
  "cao-giai": { at: TRAI, lines: [
    { who: "ta", text: "Khiếu bích đã hoá thành màng nước. Thêm một bước nữa." },
    { who: "ke", text: "Thương đoàn Giả gia lên núi. Dẫn đầu là Giả Phú, Cổ Sư tứ chuyển.", tms: true },
  ] },
  "phong-than": { at: TRAI, lines: [
    { who: "ke", text: "Giả Kim Sinh, em Giả Phú, mất tích trong trại. Giả Phú ở lại tra hỏi.", tms: true },
    { who: "lao", text: "Một con Cổ không đủ để sống sót ngoài kia." },
    { who: "lao", text: "Mua ở chợ, ở thương đoàn, hoặc bắt Cổ hoang." },
  ] },
  "dinh-phong-1": { at: "tms-khe-da", lines: [
    { who: "ke", text: "Ở khe nứt hang đá, Phương Nguyên lách vào vách rồi biến mất.", tms: true },
    { who: "ta", text: "Khiếu bích đã dày tới cực hạn nhất chuyển." },
  ] },
  "nhi-chuyen": { at: TRAI, lines: [
    { who: "lao", text: "Dồn chân nguyên, đánh vỡ tinh bích." },
    { who: "lao", text: "Lên nhị chuyển, học đường trao Cổ phương thăng luyện bản mệnh." },
  ] },
};
