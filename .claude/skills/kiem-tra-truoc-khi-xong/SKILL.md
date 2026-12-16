---
name: kiem-tra-truoc-khi-xong
description: Danh sách kiểm tra bắt buộc trước khi báo xong bất kỳ thay đổi nào trong repo Cổ Chân Nhân Idle — tsc, test, khung mobile, chống mua bán kiếm lời, báo cáo ngắn.
---

# Kiểm tra trước khi báo xong

1. **Kiểu:** `npx tsc --noEmit` sạch.
2. **Test:** `npm test` qua hết. Logic mới thì thêm `tests/<tên>.test.ts` (mẫu: `tests/bvt.test.ts`; chạy riêng `node tools/run-tests.mjs <tên>`). Thử trường hợp biên: save cũ, thiếu tài nguyên, giới hạn mỗi ngày.
3. **Save:** có trường `Progress` mới → đủ 3 chỗ (skill `them-truong-save`). Không đổi key `ccn-save-v1`.
4. **Giao diện:** đổi UI → `npm run dev`, mở khung 390×844 (và màn rộng), không vỡ bố cục, không lỗi console. Màn toàn màn hình thì không còn khoảng trống viền.
5. **Kinh tế:** không có cách mua rồi bán lại kiếm lời (giá bán < giá mua rẻ nhất).
6. **Cân bằng:** đổi số ảnh hưởng tỉ lệ → chạy bot (`npm run sim -- <kv|tv|bv|fs|rf>`), đưa bảng tỉ lệ cho người chơi.
7. **Nguyên tác:** mọi phần tự chế đã được chốt; con số tự đặt là hằng số có tên.
7b. **Hướng dẫn:** tính năng mới có `HelpTip` (chữ trong `data/helpTexts.ts`, số qua `vars`), thêm `FirstScene` / `Coach` nếu cần; đổi luật thì sửa chữ hướng dẫn cho khớp (xem CLAUDE.md).
8. **Song song:** cập nhật `docs/collab/BANG-VIEC.md` và `NHAT-KY.md`.
9. **Báo cáo** (tiếng Việt, ngắn):
   - file đã đổi / thêm (file cần người chơi xoá tay nếu có);
   - số liệu cân bằng mới, đánh dấu tự đặt;
   - ảnh hưởng save cũ;
   - nhắc chạy `push.bat` nếu cần.
