---
name: them-truong-save
description: Thêm trường mới vào Progress (dữ liệu save) của game Cổ Chân Nhân mà không làm hỏng save cũ.
---

# Thêm trường vào Progress

Bắt buộc đủ ba chỗ:
1. `src/game/types.ts` — khai báo trong `interface Progress` (kèm comment tiếng Việt).
2. `src/game/progression.ts` → `newProgress()` — giá trị khởi tạo.
3. `src/game/save.ts` — mặc định cho save cũ: `p.tenTruong ??= <mặc định>;`

Lưu ý:
- Không đổi tên key `ccn-save-v1`, không đổi tên trường cũ (đổi thì phải chuyển dữ liệu trong `save.ts`).
- Kiểu dữ liệu có thể chuyển lên máy chủ: object thuần, không hàm, không `Date` (dùng số giây / ms).
- Dữ liệu dùng chung nhiều người chơi (bảng xếp hạng, chân truyền…) không nằm trong `Progress` mà trong `worldStore`.
- Test: tạo save cũ thiếu trường → `loadSave()` → trường có mặc định đúng (mẫu trong `tests/bvt.test.ts`).
- File này là **file nóng** — đọc lại ngay trước khi sửa, ghi `NHAT-KY.md` sau khi sửa.
