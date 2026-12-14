# Việc tạo ảnh cho Antigravity

Thư mục này chứa các việc tạo ảnh cho game Cổ Chân Nhân Idle, mỗi ảnh một file `<MÃ>.md`. Claude (repo này) viết file việc; Antigravity đọc và tạo ảnh.

## Antigravity làm gì
1. Mở từng file `art-jobs/<MÃ>.md` có dòng `Trạng thái: chờ`. Bỏ qua file khác trạng thái.
2. Tạo **một** ảnh bằng công cụ tạo ảnh, dùng **nguyên văn** đoạn trong khối `Prompt` (không thêm, bớt, dịch hay "cải thiện" chữ nào).
   - Đúng tỉ lệ ghi ở dòng `Tỉ lệ`.
   - Có dòng `Ảnh mẫu` thì gửi kèm đúng ảnh đó làm ảnh tham chiếu (prompt dạng "Edit this image" là sửa trên ảnh mẫu). Công cụ không nhận ảnh mẫu thì dừng, ghi lý do vào file, không tạo.
3. Lưu ảnh gốc vào đường dẫn ở dòng `Lưu ảnh` (thư mục `art-inbox/`), định dạng PNG, không cắt, không chỉnh, không nén.
4. Sửa dòng trạng thái thành `Trạng thái: đã tạo` và thêm dòng `Tạo lúc: <ngày giờ>`.
5. Không sửa file nào khác trong repo (code, dữ liệu, ảnh trong `src/`). Tách nền, cắt, đưa vào game là việc của Claude.

## Trạng thái
`chờ` → Antigravity tạo → `đã tạo` → Claude xử lý, đưa vào game → `xong` (hoặc `làm lại` kèm lý do, prompt mới ghi đè trong file).
