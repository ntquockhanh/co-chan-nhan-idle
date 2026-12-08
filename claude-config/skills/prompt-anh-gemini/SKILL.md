---
name: prompt-anh-gemini
description: Viết prompt ảnh cho Gemini đúng phong cách game Cổ Chân Nhân (nhân vật, dã thú, sự kiện, dải nền, bản đồ, hình Cổ), rồi xử lý ảnh và khai báo vào game. Dùng khi người chơi cần ảnh mới hoặc vừa gửi ảnh Gemini tạo.
---

# Prompt ảnh cho Gemini

## Phong cách chung (giữ y nguyên để ảnh mới khớp ảnh cũ)
Ảnh hiện có là **tranh mực nước kết hợp màu nước nhạt**: nét mực mảnh, tô màu loang, tông đất trầm (nâu, xám, xanh rêu, vàng giấy), nền giấy Tuyên cũ có vân. Không bóng bẩy, không 3D, không anime sáng màu.

Khối phong cách dán vào cuối mọi prompt (tiếng Anh cho Gemini hiểu tốt nhất):

```
Style: traditional Chinese ink-and-wash illustration with light watercolor washes, fine expressive ink linework, muted earthy palette (charcoal grey, umber, moss green, pale ochre), aged Xuan rice-paper texture, soft bleeding edges, hand-painted look. No text, no letters, no signature, no seal stamp, no watermark, no frame.
```

Nhân vật chính (đã chốt qua bộ NV-01…06): thiếu niên ~16 tuổi, tóc đen búi cao, dải buộc tóc và đai lưng **màu xanh rêu**, áo giao lĩnh vải thô xám đen rách gấu, quần ống rộng, giày vải đen. Bộ nữ giữ cùng trang phục, đổi dáng người và tóc.

## Theo loại ảnh

| Loại | Câu cần có trong prompt | Sau khi tạo |
|---|---|---|
| Nhân vật / thú (nền trong suốt) | `full body, single subject, centered, whole body visible with margin, plain flat pure white background, no ground shadow, side view facing left` (thú) hoặc `front three-quarter view` (người) | Tách nền, khử viền trắng, cắt sát; người cao 520px, thú cạnh dài 360px; webp có alpha |
| Sự kiện | `square composition 1:1, scene illustration, the protagonist (as described) …, irregular faded paper edges` | 560×560 webp |
| Dải nền vùng | `wide panoramic landscape 8:3, flat ground strip along the bottom third for characters to walk on, no characters, left and right edges must continue seamlessly` | Cắt 904×338, làm liền mép (ghép thử hai bản cạnh nhau xem có vết nối), webp |
| Bản đồ khu vực / vực | `top-down illustrated map 3:2, mountains rivers forests drawn in ink, no labels, no text, no compass` | 1536×1024 jpg; vị trí vùng đặt bằng `pos` trong `exploreZones.ts` |
| Hình Cổ / vật liệu | `single insect-like Gu worm (or material) icon, centered, plain flat pure white background` + mô tả hình dáng | Tách nền, vuông, webp có alpha, đặt tên `<id>.webp` |

Gemini thường không xuất nền trong suốt → luôn xin **nền trắng phẳng** rồi tự tách. Nếu ảnh có dấu watermark ở góc thì cắt bỏ; vì vậy dặn chủ thể không chạm mép.

## Nội dung phải đúng nguyên tác
- Mô tả hình dáng Cổ, thú, địa danh lấy từ dữ liệu trong `src/data/` và `docs/ref/` (Saga of Gu ưu tiên). Không chắc hình dáng → hỏi người chơi, đừng bịa chi tiết dễ thấy.
- Màu sắc theo lưu phái / chuyển số khi nguyên tác có nói (ví dụ chân nguyên mỗi chuyển một màu).
- **Không** đưa vào prompt: tên manhua, tên hoạ sĩ, ảnh bìa, nhân vật cụ thể của bản chuyển thể. Không bảo AI "vẽ theo" tranh có bản quyền.

## Quy trình
1. Lấy mã kế tiếp trong `docs/collab/ART-PROMPTS.md`, ghi dòng mới trạng thái `chờ`.
2. Viết prompt: chủ thể + tư thế/cảnh + câu theo loại ảnh + khối phong cách. Một prompt một ảnh. Gửi người chơi trong khối code để dễ chép.
3. Người chơi tạo ảnh, gửi lại. Xem ảnh: đúng nguyên tác? khớp phong cách ảnh cũ (đặt cạnh nhau mà so)? có chữ / watermark? Không đạt → sửa prompt, nói rõ sửa gì.
4. Xử lý (Python + Pillow): tách nền, khử viền, cắt, đổi cỡ, lưu webp (`quality≈85`). Ghi lại công cụ và mức chỉnh tay vào `CREDITS.md` (mục Bổ sung: "Ảnh tạo bằng Gemini, đã tách nền / cắt / chỉnh màu").
5. Khai báo trong file map tương ứng (bảng trong `ART-PROMPTS.md`). Không import ảnh rải rác ở chỗ khác.
6. Mở game khung 390×844 xem ảnh hiện đúng chỗ, đúng cỡ (`w` trong `beastArt.ts`, `h` trong `charArt.ts`).
7. Chuyển trạng thái `xong`, ghi `NHAT-KY.md`.
