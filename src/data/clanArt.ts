// Tranh trong các công trình Gia tộc (Gemini GT-NOI-1, tờ lưới 3×3, kiểu 1: thuỷ mặc đen trắng, mỗi tranh một điểm đỏ).
// Nền trắng: hiển thị bằng lớp .clan-scene (multiply + mép tan) trong styles.css.
import tuDuong from "../assets/art/clan/tu-duong.webp";
import duocDuong from "../assets/art/clan/duoc-duong.webp";
import hamCo from "../assets/art/clan/ham-co.webp";
import tangPhuong from "../assets/art/clan/tang-phuong.webp";
import nguyenTuyen from "../assets/art/clan/nguyen-tuyen.webp";
import giangDuong from "../assets/art/clan/giang-duong.webp";
import sanVo from "../assets/art/clan/san-vo.webp";
import kho from "../assets/art/clan/kho.webp";
import truongLao from "../assets/art/clan/truong-lao.webp";

export const CLAN_ART = {
  tuDuong, duocDuong, hamCo, tangPhuong, nguyenTuyen, giangDuong, sanVo, kho, truongLao,
} as const;

/**
 * Chỗ vẽ nhang và nến lên tranh Từ đường (% của ảnh vuông, đo trên tu-duong.webp).
 * Lư hương để trống trong tranh; ba nén nhang cắm vào miệng lư, hai ngọn nến trên bàn thờ.
 */
export const SHRINE_SPOTS = {
  /** gốc ba nén nhang (trên mặt tro) và đầu nhang */
  sticks: [
    { base: [45.5, 74.5], tip: [44, 57] },
    { base: [50, 74], tip: [50, 55.5] },
    { base: [54.5, 74.5], tip: [56, 57] },
  ],
  /** bấc hai cây nến */
  candles: [[38.6, 46.6], [63.6, 46.6]],
} as const;
