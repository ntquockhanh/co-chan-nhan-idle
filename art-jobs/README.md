# Việc tạo ảnh

Thư mục này chứa các việc tạo ảnh cho game Cổ Chân Nhân Idle, mỗi ảnh một file `<MÃ>.md`. Claude viết file việc, rồi tự tạo ảnh trên Gemini web bằng cách điều khiển trình duyệt.

## Tạo ảnh (từ 2026-12-16)
1. Mở Gemini web trong Chrome (Claude in Chrome), đăng nhập **tài khoản Gemini người chơi chỉ định**. Chưa biết tài khoản nào hoặc chưa đăng nhập được thì hỏi người chơi, không tự chọn tài khoản khác.
2. Với từng file `art-jobs/<MÃ>.md` có dòng `Trạng thái: chờ`: mở cuộc trò chuyện mới, dán **nguyên văn** khối `Prompt` (không thêm, bớt, dịch hay "cải thiện" chữ nào), bấm tạo.
   - Đúng tỉ lệ ghi ở dòng `Tỉ lệ` (Gemini không có 3:2 thì tạo 4:3, ghi lại để cắt sau).
   - Có dòng `Ảnh mẫu` thì tải đúng ảnh đó lên kèm prompt (prompt dạng "Edit this image" là sửa trên ảnh mẫu).
3. Lấy ảnh về bằng nút **Sao chép ảnh** rồi lưu từ clipboard (Gemini chặn tải nhiều file liên tiếp) vào đường dẫn ở dòng `Lưu ảnh` (thư mục `art-inbox/`, không lên git), PNG, chưa cắt, chưa chỉnh.
4. Sửa dòng trạng thái thành `Trạng thái: đã tạo` và thêm dòng `Tạo lúc: <ngày giờ>`.
5. Xem ảnh, xử lý, đưa vào game theo skill `prompt-anh-gemini`. Ảnh có dấu sao Gemini ở góc phải dưới thì cắt / che khi đưa vào.

## Gom ảnh nhỏ
Ảnh nhỏ cùng kiểu (huy hiệu, icon, ô cảnh…) gom vào một tờ lưới trong một file việc, một lần tạo. File việc ghi thứ tự ô → tên file; Claude cắt ra sau. Chỉ tạo riêng ảnh lớn hoặc ảnh sửa trên ảnh mẫu.

## Trạng thái
`chờ` → tạo trên Gemini → `đã tạo` → xử lý, đưa vào game → `xong` (hoặc `làm lại` kèm lý do, prompt mới ghi đè trong file; `bỏ` nếu người chơi không cần nữa). File `xong` / `bỏ` xoá đi được (còn trong lịch sử git).
