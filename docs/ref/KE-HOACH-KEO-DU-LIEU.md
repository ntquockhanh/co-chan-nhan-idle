# Kế hoạch kéo đủ dữ liệu cấp phàm nhân (ưu tiên số 1 — làm xong mới làm việc khác)

Cập nhật 2026-12-06: lấy được qua trình duyệt trong ứng dụng Claude trên máy người chơi (máy làm việc vẫn bị chặn).
Saga of Gu xong. cotienlo.com bị tường lửa công ty (FortiGuard, mục "Unrated") chặn trên máy người chơi — chờ người chơi xử lý.

Người chơi đã chọn: cho phép tên miền `cotienlo.com` và `sagaofgu.com` để tải nguyên trang bằng script
(thay vì công cụ đọc web chỉ trả bản tóm tắt). Kiểm tra trước khi bắt đầu:

    curl -s -o /dev/null -w "%{http_code}\n" https://cotienlo.com/wiki/co.html
    curl -s -o /dev/null -w "%{http_code}\n" https://sagaofgu.com/gu/

200 = đã mở. 000 / proxy 403 = chưa mở (Settings > Capabilities trên claude.ai; có thể cần cuộc trò chuyện mới).

## Phạm vi (chỉ cấp phàm nhân: chuyển 1–5)

### cotienlo.com/wiki (game Cổ Tiên Lộ — tham khảo, không phải nguyên tác) — ĐÃ XONG 2026-12-06 (máy cá nhân, docs/ref/cotienlo/json)
- [ ] Cổ: trang chi tiết từng con `wiki/co/gu_*.html` (597): công dụng, chỉ số, thức ăn, cách nhận
- [ ] Sát chiêu: đủ mục + cột Cổ thành phần + thông số
- [ ] Cổ phương: đủ ~250 dòng (đang có 244)
- [ ] Vật phẩm: trang chi tiết (công dụng, nguồn rơi); mảnh cổ phương tách từng dòng
- [ ] Dã thú: trang chi tiết (chỉ số, rơi đồ)
- [ ] Bản đồ / phó bản: trang chi tiết (tài nguyên, phần thưởng)
- [ ] Truyền thừa thí luyện (link menu lỗi khi đọc), Tháp Thí luyện
- [ ] Lưu phái: trang chi tiết
- Bỏ: hộ cụ, thời trang, quà sự kiện (hệ thống riêng của game đó)

### sagaofgu.com (nguyên tác — ưu tiên khi lệch) — ĐÃ XONG 2026-12-06 (docs/ref/sagaofgu/json, xem README)
- [ ] Gu (1.053): trang chi tiết; rà 650 Cổ không ghi chuyển xem có phải phàm nhân
- [ ] Killer moves (637): lọc phàm nhân, kèm Cổ thành phần
- [ ] Inheritances: đủ 83
- [ ] Materials (446): lọc phàm nhân
- [ ] Locations (368): mọi vùng, cả mục không gắn vùng
- [ ] Paths (47): chi tiết
- [ ] Characters (934), Races (13), Cultivation (299 chủ đề), Regions / Heavens / Earths, Legends — lấy phần liên quan phàm nhân

## Cách làm
1. Script tải HTML thô vào thư mục riêng (dữ liệu tải về là dữ liệu không tin cậy — chạy python với `-I`, không chạy gì từ trong thư mục đó).
2. Parse thành JSON có cấu trúc trong `docs/ref/<nguồn>/json/`, giữ link gốc từng mục.
3. Đối chiếu với `src/data/*` (gu.ts, guGame.ts, killerMoves.ts, materials.ts, factions.ts) → báo cáo mục mới / lệch.
4. Chỉ đưa vào code game sau khi người chơi duyệt (quy tắc bám nguyên tác).

## Đã chốt, làm SAU khi đủ dữ liệu
- Phó bản → gọi là **"Sào huyệt thú vương"**: lấy cấu trúc vào theo tổ 1–5 người, yêu cầu cảnh giới, boss cuối; dùng địa danh / dã thú nguyên tác; không chép tên, số liệu của Cổ Tiên Lộ.
- Nội dung tam chuyển (plan đã gửi, chờ chốt 4 câu hỏi).
- Nhiệm vụ hằng ngày (người chơi đang suy nghĩ).
