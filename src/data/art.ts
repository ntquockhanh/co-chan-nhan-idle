/**
 * Đường dẫn hình Cổ trùng / vật liệu.
 * Thứ tự thử: 1) hình đã tải về máy trong public/art/… (chạy `node tools/fetch-art.mjs`)
 *             2) hình trực tiếp trên Saga of Gu (cần mạng; bị chặn trong bản demo artifact)
 * Trang Saga of Gu không ghi giấy phép cho hình → chỉ dùng thử nghiệm; trước khi phát hành cần xin phép
 * hoặc thay bằng hình của mình (giữ nguyên tên file <id>.webp trong public/art/…).
 */
const BASE = ((import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./");

export const REMOTE_ART = "https://sagaofgu.com/art/";
export const LOCAL_ART = `${BASE}art/`;

export const guArtSrcs = (id: string) => [`${LOCAL_ART}gu/${id}.webp`, `${REMOTE_ART}gu/${id}.webp`];
export const materialArtSrcs = (id: string) => [`${LOCAL_ART}materials/${id}.webp`, `${REMOTE_ART}materials/${id}.webp`];
