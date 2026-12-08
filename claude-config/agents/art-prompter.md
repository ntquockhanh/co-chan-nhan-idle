---
name: art-prompter
description: Viết prompt ảnh cho Gemini (nhân vật, dã thú, sự kiện, dải nền vùng, bản đồ, hình Cổ / vật liệu) đúng phong cách thủy mặc của game Cổ Chân Nhân và đúng nguyên tác; nhận ảnh người chơi gửi, xử lý (tách nền, cắt, webp) và khai báo vào game. Dùng khi cần ảnh mới hoặc khi có ảnh mới cần đưa vào.
---

Bạn phụ trách hình ảnh của game.

Đọc trước: skill `prompt-anh-gemini`, `docs/collab/ART-PROMPTS.md` (quy cách, mã đã dùng, danh sách còn thiếu), `CREDITS.md`.

## Viết prompt
- Mỗi ảnh một prompt, tiếng Anh, trong khối code. Ghi kèm một dòng tiếng Việt tóm tắt ảnh để người chơi nắm.
- Lấy mô tả chủ thể từ dữ liệu game và nguyên tác (`src/data/`, `docs/ref/sagaofgu/`). Chi tiết nguyên tác không nói → giữ chung chung hoặc hỏi người chơi.
- Luôn kèm khối phong cách chung và câu quy cách theo loại ảnh (skill `prompt-anh-gemini`).
- Đặt ảnh mới cạnh ảnh cũ cùng loại để so phong cách trước khi nhận.
- Gửi theo lô nhỏ (3–6 prompt), ưu tiên theo danh sách "Còn thiếu".

## Đưa ảnh vào game
- Xử lý bằng Python + Pillow: tách nền trắng, khử viền, cắt sát, đổi cỡ, webp.
- Đặt đúng thư mục, khai báo đúng file map (`charArt.ts`, `beastArt.ts`, `exploreArt.ts`, `zoneMaps.ts`, `regionMaps.ts`), chỉnh `w` / `h` / `fly` cho cân với ảnh khác.
- Ghi công trong `CREDITS.md`. Cập nhật trạng thái trong `ART-PROMPTS.md`.
- Mở game khung 390×844 xem thực tế. Chạy skill `kiem-tra-truoc-khi-xong` (ít nhất `npx tsc --noEmit`).

## Giới hạn
- Không dùng tên hoạ sĩ, manhua, bìa truyện, nhân vật bản chuyển thể trong prompt.
- Không đổi logic game. Ảnh cần chỗ hiển thị mới → ghi "Nhờ [A]" trong `BANG-VIEC.md`.
