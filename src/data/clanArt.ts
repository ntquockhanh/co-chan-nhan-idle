// Tranh trong các công trình Gia tộc (GT-NOI-1 & GT-TD-2, kiểu 1: thuỷ mặc đen trắng, mỗi tranh một điểm đỏ).
// Nền trắng: hiển thị bằng lớp .clan-scene (multiply + mép tan) trong styles.css.
import tuDuong from "../assets/art/clan/tu-duong.jpg";
import nhang from "../assets/art/clan/nhang.png";
import duocDuong from "../assets/art/clan/duoc-duong.webp";
import hamCo from "../assets/art/clan/ham-co.webp";
import tangPhuong from "../assets/art/clan/tang-phuong.webp";
import nguyenTuyen from "../assets/art/clan/nguyen-tuyen.webp";
import giangDuong from "../assets/art/clan/giang-duong.webp";
import sanVo from "../assets/art/clan/san-vo.webp";
import kho from "../assets/art/clan/kho.webp";
import truongLao from "../assets/art/clan/truong-lao.webp";

export const CLAN_ART = {
  tuDuong, nhang, duocDuong, hamCo, tangPhuong, nguyenTuyen, giangDuong, sanVo, kho, truongLao,
} as const;

/**
 * Chỗ ghép nhang và hiệu ứng lửa/khói/nến lên tranh Từ đường (% của ảnh vuông, đo trên tu-duong.jpg).
 * Lư hương đặt giữa mặt bàn thờ, để trống; ảnh 3 nén nhang (nhang.png) cắm vào miệng lư, hai ngọn nến hai bên.
 */
export const SHRINE_SPOTS = {
  /** khung đặt ảnh 3 nén nhang (nhang.png, tỉ lệ 135×280) và mép miệng lư hương để cắt phần chân cắm xuống tro */
  incenseBox: { x: 46.78, y: 34.2, w: 8.44, h: 17.5, rimY: 51.1 },
  /** đầu 3 nén nhang (trái, giữa, phải) để vẽ đốm than hồng và làn khói */
  tips: [
    [47.18, 35.19],
    [50.99, 34.4],
    [54.79, 35.13],
  ],
  /** tâm khu vực lư hương (đặt vòng gợi ý / tiến trình nhấn giữ) */
  burner: [51, 49.5],
  /** bấc hai cây nến trên bàn thờ */
  candles: [[39.2, 46.5], [63.2, 46.5]],
} as const;
