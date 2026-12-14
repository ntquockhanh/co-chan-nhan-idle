# Kế hoạch: tuổi thọ và pháp môn tăng thọ (CHƯA CHỐT — tạm lưu 2026-12-12)

Trạng thái: người chơi bảo tạm lưu, chưa trả lời 7 câu hỏi cuối file. Không code khi chưa chốt.

## Nguyên tác (Saga of Gu)
- Người thường sống khoảng 100 năm. Saga of Gu không nói lên chuyển là tăng thọ; ở cấp phàm nhân tăng thọ phải nhờ Cổ. Thọ nguyên của Cổ Sư thực chất là đạo ngân thiên đạo.
- **Thọ Cổ** (Lifespan Gu): chỉ trời đất sinh ra, số lượng có hạn, ở địa điểm cố định; phàm nhân Cổ Sư hay nhặt được trước. Thiên đạo, con người không luyện được → không có cổ phương. Ý chí thiên đạo làm sinh ra ngày càng ít.
  - Ăn vào để tăng thọ cho chính mình, "cách chính đạo, tăng từ gốc".
  - Các loại: 10, 15, 60, 80, 100, 300, 500, 1000 năm — mỗi con cộng đúng số năm. Là phàm Cổ (không phải Tiên Cổ).
  - Là một trong những "tiền tệ" mạnh nhất; nhiều người chỉ nhận Thọ Cổ, không nhận tiên nguyên thạch.
  - Bách Niên Thọ Cổ: cực hiếm, ai cũng săn; sống lâu nhưng không bất tử; là vật liệu nâng Mộc Mị Cổ tam → tứ chuyển (ch. 126).
  - Saga of Gu không nói có giới hạn số con dùng được.
- **Ma đạo / tà thuật**:
  - Du Thi Cổ (nhị chuyển, ch. 125–185): dùng lâu hoá thi hoàn toàn, hút máu định kỳ thì sống vô hạn; sợ lửa, sấm, ánh sáng, ban ngày yếu hơn; Huyết Tinh Cổ giảm tác dụng phụ.
  - Hồi Đồng Cổ (Return to Childhood Gu, ch. 367, 599): Bách Tuế Đồng Tử dùng thay Thọ Cổ, giữ thân trẻ con, tích sinh lực rồi nhả dần. Nguyên tác coi là cách phàm nhân, kém xa thuật Cổ Tiên.
  - Nhân Dược Cổ (tam chuyển, ch. 676): dùng một lần tăng thọ, hậu quả nặng; vật liệu chính là một đứa trẻ nuôi luyện nhiều năm.
- **Tiêu hao thọ**:
  - Tam Canh Cổ (ngũ chuyển, dùng một lần, ch. 211): thời gian người dùng ×3 (tu luyện, hồi chân nguyên ×3), thọ còn 1/3.
  - Nhất Xúc Nhi Tựu Cổ (tứ chuyển, ch. 297): kích ngắn mất 3 tháng thọ, kích hết mất nửa năm.

## Đề xuất (★ = tự chế, cần chốt)
- Tuổi bắt đầu 15, thọ gốc 100, Thọ Cổ cộng thẳng vào thọ tối đa, lên chuyển không tăng thọ.
- ★ Tốc độ già theo thời gian thật (cả offline): a) 1 năm = 1 ngày (~3 tháng tới 100 tuổi); **b) 1 năm = 2 ngày (~5,5 tháng) — đề xuất**; c) 1 năm = 1 tuần (~1,6 năm).
- ★ Hết thọ = chết hẳn (không hồi sinh). Cần chốt: làm lại từ đầu hay giữ một phần cho đời sau.
- ★ Cảnh báo khi còn 20 / 10 / 3 năm. Không giảm chỉ số khi già (nguyên tác không nói).
- ★ Linh địa sinh Thọ Cổ cố định trong vùng thám hiểm, mỗi khoảng thời gian sinh một con, **dùng chung cả máy chủ**, ai tới trước lấy (kiểu ghi chân truyền). ⚠ ảnh hưởng nhiều người chơi.
- ★ 10 / 15 năm thường hơn; 60–100 năm cực hiếm; 300 / 500 / 1000 năm chỉ trong cổ phổ. Không cổ phương. Đấu giá tỉ lệ cực thấp.
- ★ Cho gửi bán Thọ Cổ giữa người chơi, giá rất cao; NPC thu mua dưới giá mua. ⚠ kinh tế chung.
- ★ Tam Canh Cổ: X giờ tu luyện / hồi chân nguyên ×3, già ×3.
- ★ Nhất Xúc Nhi Tựu Cổ: xong ngay một việc dài, trừ 0,25 / 0,5 năm.
- ★ Du Thi Cổ: hoá thi ngưng già; phải uống máu định kỳ (giết thú / vật liệu máu), lỡ thì mất máu có thể chết; yếu lửa / sấm / quang, ban ngày yếu; Huyết Tinh Cổ giảm tác dụng phụ.
- ★ Hồi Đồng Cổ: còn nuôi thì tốc độ già giảm (ví dụ ×0,5).
- Nhân Dược Cổ: chỉ để trong cổ phổ, không cho luyện / dùng.
- Mộc Mị Cổ tam → tứ chuyển bằng Bách Niên Thọ Cổ (cổ phương nguyên tác), có thể làm sau.

## Triển khai (sau khi chốt)
1. `src/data/thoNguyen.ts`: hằng số tốc độ già, thọ gốc, mốc cảnh báo, linh địa, chu kỳ. Thọ Cổ vào cổ phổ + `GU_GAME` (`nguyen-tac`), số tự đặt đánh dấu `tu-che`.
2. `src/game/thoNguyen.ts` (hàm thuần): `tickAge(p, dt)` (hệ số Tam Canh / Hồi Đồng / Du Thi), `useLifespanGu(p, id)`, `checkOldAge(p)`, linh địa qua `worldStore`.
3. Save: `age`, `lifespanMax`, trạng thái `duThi` / `hoiDong` / `tamCanh` — đủ 3 chỗ; save cũ 15 tuổi, thọ 100.
4. Giao diện: tuổi / thọ trong Nhân vật, nút Phục dụng, cảnh báo, màn hết thọ.
5. Test: già theo thời gian (cả offline), dùng Thọ Cổ, hết thọ, save cũ, hai người giành linh địa; khung 390×844; không mua bán kiếm lời.

## Câu hỏi chờ người chơi
1. Tốc độ già a / b / c?
2. Hết thọ: chết hẳn làm lại, hay giữ một phần cho đời sau (giữ gì)?
3. Linh địa Thọ Cổ dùng chung máy chủ, ai tới trước lấy — làm không?
4. Cho gửi bán Thọ Cổ giữa người chơi?
5. Làm Cổ nào trong Tam Canh / Nhất Xúc / Du Thi / Hồi Đồng?
6. Nhân Dược Cổ chỉ trong cổ phổ — đồng ý?
7. Mộc Mị Cổ thăng cấp làm luôn hay để sau?
