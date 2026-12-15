# Quyết định người chơi đã chốt

Chỉ ghi điều người chơi đã đồng ý. Con số nằm trong code là nguồn chính xác; bảng này giúp biết **vì sao** và **ai chốt**, để không hỏi lại hay lỡ tay đổi.
Đổi điều gì ở đây → phải hỏi người chơi trước, rồi ghi dòng mới kèm ngày (giữ dòng cũ, gạch đi).

## Định hướng chung
- ~~Game idle web (mobile + desktop), cốt truyện Cổ Chân Nhân, mốc thời gian **sau** nguyên tác.~~
- **(2026-12-10) Đổi mốc: TRƯỚC / theo nguyên tác.** Người chơi đi theo cốt truyện nguyên tác, chứng kiến các biến cố (Lang triều, truyền thừa Hoa Tửu Hành Giả, Bạch gia đánh Cổ Nguyệt…). Những chỗ đã làm theo mốc "sau nguyên tác" (ví dụ bản đồ Ngũ Vực không vẽ Phi Hạc Sơn) cần soát lại, hỏi người chơi trước khi sửa.
- **Ít chữ, nhiều tương tác (2026-12-10)**: kể chuyện bằng cảnh ngắn (chân dung + 1–2 câu thoại, chạm để tiếp), số liệu chi tiết giấu sau nút. Bản đồ khu vực dạng icon (mỗi nơi một icon, icon đơn giản dùng chung được); chạm nút nào cũng đi, nhân vật tự đi qua các nút giữa; đi đường tốn thể lực theo độ dài + vài giây hoạt ảnh + có thể gặp biến cố giữa đường. Vùng chưa tới phủ sương, vùng đã tới có ấn son. Làm trước Thanh Mao Sơn. Số đi đường đã chốt: 10 thể lực / đơn vị đường, 2,4 giây / đơn vị, biến cố dọc đường 8% / 15% / 22% mỗi đoạn. Bỏ đoạn mô tả thương đội, chỉ còn nút.
- **Giảm chữ (2026-12-13)**, theo `docs/ke-hoach/GIAM-CHU.md`: luật và lời dẫn nguyên tác cất vào nút `?`; mỗi tính năng có cảnh thoại hướng dẫn lần đầu; hợp luyện / luyện hoá có hướng dẫn tương tác lần đầu (trò chơi tạm dừng) thay đoạn văn; "đã xem hướng dẫn" lưu trong save (đi theo tài khoản, trường `seenHelp`); mục tiêu ≤ 40 từ chữ thường nhìn thấy mỗi màn (không tính tên, nhãn, danh sách dữ liệu); chia việc [A] / [B] như kế hoạch.
- **Nhà ở (2026-12-13)**: mới vào được cấp sẵn một **nhà nhỏ miễn phí, chỉ để chứa đồ** (thay cho ở tạm học đường suốt nhất chuyển); là một bậc riêng, vẫn phải mua Trúc lâu nhỏ như cũ để rộng hơn / có thêm chức năng. Nhà nhỏ dựng được hàng rào. Sức chứa nhà nhỏ 30 món (game đặt, bằng chỗ học đường cũ).
- **Thám hiểm theo tuyến (2026-12-15)**, người chơi chốt: bản đồ khu vực làm lại đúng nguyên tác hơn, icon khớp hình. Địa điểm lớn theo nguyên tác; điểm farm nhỏ được tự chế. Mỗi điểm farm đi 10–15 lượt: muốn từ A qua C phải đi qua B và đủ số lượt mới ra khỏi B; **lần nào cũng phải đi đủ** (không đi tắt sau lần đầu). Chướng ngại vật vẽ theo nguyên tác, đi tới đâu gặp tới đó, gặp thì có lựa chọn. Màn lên đường: **màn dọc, nhân vật quay lưng đi lên, cảnh cuộn xuống**. Hoạt ảnh nhân vật (đi, đánh, tung chiêu) theo phong cách thủy mặc, **tách mảnh rồi động bằng code**. Làm cả 8 khu một lần. Thay luật cũ "chạm nút nào cũng đi, nhân vật tự đi qua các nút giữa": vẫn tự đi qua các điểm lớn, nhưng gặp đường farm thì dừng lại vượt đủ lượt.
- **Giảng đường, Sân đấu võ, Đại điện (2026-12-15):** Giảng đường (trong Học đường): mỗi ngày giảng một lưu phái (seed theo ngày, lưu phái chính nặng ×3), nghe 10 phút (hoạt động "nghe-giang") +60 lĩnh ngộ; vấn đáp 3 câu bằng hình dựng từ dữ liệu Cổ (Cổ nào thuộc lưu phái / Cổ ăn gì / mấy chuyển), +30 mỗi câu đúng, đúng hết +30; Cổ kinh 50 cống hiến → +100 lĩnh ngộ lưu phái tự chọn, 3 lần/tuần; vẫn chỉ tới Chuẩn đại sư. Sân đấu võ: Giờ võ (nhất, nhị chuyển; quyền cước trong vòng tròn, Đánh thắng Xô, Xô thắng Đỡ, Đỡ thắng Đánh; thua thế lùi 1, Đỡ thua lùi 2; cùng Đánh / cùng Xô mỗi bên lùi 1; cách mép 3, tối đa 10 hiệp; đối thủ có thói quen + 30% đoán thế; 5 trận/ngày; thắng +2 cống hiến, đủ 10 trận thắng liền +20). Khảo hạch tuần (tới tứ chuyển): 8 người cùng chuyển, 3 vòng đấu Cổ, đối thủ là người = trung bình thú cùng chuyển × 0,8 / 0,95 / 1,1 ± 6%; được chữa lành, đầy chân nguyên trước mỗi vòng, thua không chết, Cổ vẫn hao bền; giải nhất 150◆ + 30, nhì 80◆ + 15, ba–tư 40◆ + 8 cống hiến. Đại điện: Từ đường giữ nút thắp hương 1 lần/ngày +3 cống hiến, 7 ngày liền +15, hiện một dữ kiện nguyên tác về gia tộc; phong trưởng lão khi lên tam chuyển (một lần 200◆ + 1 lệnh bài); bổng lộc trưởng lão 100◆/tuần (từ tuần sau khi phong). Để sau: Lôi đài (đấu người chơi), Trấn thủ lang triều, phe phái.
- **Dược đường và Bí địa (2026-12-15):** Dược đường: trị thương hồi đầy khí huyết, hết trọng thương; phí = phần khí huyết mất × 10/25/60/150 theo chuyển (từ tứ chuyển dùng 150), trả nguyên thạch hoặc cống hiến; lang triều phí ×2. Trưng thu thảo dược, lá sinh cơ, Cửu Diệp Sinh Cơ Thảo lấy cống hiến (40% giá gốc, món rẻ ít nhất 1; lang triều ×1,5; chung hạn mức ngày với Nộp cho tộc). Bí địa: Hầm Cổ chuyển từ Kho sang (lệnh bài; 5 Cổ tam chuyển/tuần, từ tam chuyển thêm 1 Cổ tứ chuyển giá trị 6000–9000); Tàng phương thất (Cổ phương chuyển từ quầy Kho sang; nhất, nhị chuyển nộp 20 cống hiến được vào 30 phút; trưởng lão từ tam chuyển vào tự do; xem tới chuyển max(2, chuyển hiện tại); giá chép = giá chợ, Cổ phương tứ chuyển tối thiểu 2000; trả nguyên thạch hoặc cống hiến); Nguyên tuyền (trưởng lão, tu luyện và hồi chân nguyên ×1,5, 1 giờ/ngày, thôi tu luyện là rời). Kho không còn mở bằng lệnh bài. Bỏ Sử thất.
- **Kho gia tộc, cống hiến, lệnh bài (2026-12-14):** kho luôn khoá, chỉ vào khi chọn Cổ thưởng (chưa có bản mệnh), có lệnh bài đặc cách, hoặc đủ cống hiến đổi một món. Cống hiến tách riêng với công trạng Lang triều; 1 cống hiến ≈ 1 nguyên thạch. Nguồn: nhiệm vụ gia tộc +50% thưởng, nộp Cổ / vật liệu (40% giá gốc; 3 Cổ, 20 vật liệu mỗi loại mỗi ngày), chính tuyến (Việc trong tộc 20, Nhị chuyển 30, Thăng luyện 30, Thú vương 50). Quầy: giá = giá chợ gốc, Cổ đặc trưng không đổi, Nguyệt Mang chỉ phe Cổ Nguyệt, Cổ nhị chuyển chung 1 con/tuần, Cổ phương mỗi loại 1 lần. Lệnh bài (bám Thưởng lệnh ch. 158): qua chương Lang triều, tổ top 3 công trạng mỗi đợt, mỗi 2000 cống hiến tích luỹ; mỗi lệnh xuống hầm chọn 1 trong 5 Cổ tam chuyển của tuần (giá trị 1400–2200, bỏ Cổ chỉ có ở wiki Cổ Tiên Lộ). Chưa cho giao dịch lệnh bài.
- **Chọn bản mệnh Cổ (2026-12-14):** bỏ màn học đường lúc tạo nhân vật; vào game (đã nhận 10 nguyên thạch học đường tặng) rồi tự tới Gia tộc → Kho gia tộc chọn. Bản đồ có bong bóng chỉ đường tới đó; nhận Cổ kèm 12 thức ăn, không kèm nguyên thạch (tránh nhận lại nhiều lần).
- **Tự hấp thu nguyên thạch (2026-12-14):** mặc định tắt cho nhân vật mới; có nút ? giải thích cạnh công tắc. Save đang bật thì giữ nguyên.
- **Chỗ nghỉ (2026-12-14):** khách điếm thành một nơi riêng trên bản đồ sơn trại (thuê phòng 2◆ / 1 giờ, thể lực hồi ×2); ở nhà có nút Nghỉ ngơi (miễn phí, ×1,5, tự tắt khi làm việc khác); bỏ phòng trọ và mục thuê chỗ nghỉ trong Nhân vật. Hai hệ số không cộng dồn, lấy cái cao hơn.
- **Đổ thạch (2026-12-14)**, giai đoạn 1 (sòng nhỏ ở làng): sòng chỉ mở khi thương đoàn ghé làng; quầy 5 / 10 / 20◆ (nguyên tác); 90% đá đặc / 6% Cổ chết / 4% Cổ sống; sòng luôn có lời (giá trị kỳ vọng một viên khoảng 50–60% giá mua); nhờ sòng mở thì chủ quán trả giá mua lại Cổ sống (bán hay giữ tùy người chơi); tự mài cần Cổ chiến đấu, tốn chân nguyên, tử kim hóa thạch đôi khi cho bột Tử Kim Thạch; Cổ chết bỏ đi. Sòng lớn ở Thương gia thành để giai đoạn 2.
- Đồ hoạ: nền và màn tu luyện thủy mặc; nhân vật, thú dạng ảnh (trước đây pixel). Không dùng hình manhua / bìa truyện, kể cả để AI vẽ theo.
- Hướng tới nhiều người chơi. Ý tưởng không ảnh hưởng nhiều người chơi → làm luôn; có ảnh hưởng (kinh tế chung, giao dịch, xếp hạng) → nêu trước.
- Mọi cập nhật bám sát nguyên tác; tự chế phải hỏi trước. Báo rõ mọi con số tự đặt.
- Độ khó **vừa đến cao**, theo nguyên tác. Đồ hiếm (mộng cảnh, bí pháp…) phải **cực hiếm**. Từ tứ chuyển trở lên, gom đủ bộ Cổ phải rất khó; Cổ tứ chuyển hiếm đến từ truyền thừa và thú vương, đấu giá chỉ ở tỉ lệ cực thấp.
- Nguyên thạch chỉ một loại. Thám hiểm không cho nguyên thạch trực tiếp (trừ vài sự kiện bất ngờ); bảng nhiệm vụ là nguồn kiếm thêm.
- Chết → hồi sinh kèm phạt: mất một tiểu cảnh giới, một phần nguyên thạch, một số Cổ.

## Dữ liệu
- Ưu tiên Saga of Gu (nguyên tác). Cổ Tiên Lộ chỉ tham khảo tên Hán Việt, chuyển, lưu phái.
- Lấy càng nhiều Cổ / sát chiêu càng tốt. Trùng tên và trùng công dụng → giữ một. Trùng tên khác công dụng → đổi tên, giữ thành mục riêng.
- Đánh dấu nguồn mỗi mục: `nguyen-tac` / `ctl` / `tu-che`.
- Tam chuyển: Bạch / Hắc Thỉ Cổ tăng sức vĩnh viễn theo nguyên tác; Lôi Quan Lang là thú riêng, đi cùng và chỉ huy bầy sói; thêm vùng mới dựa trên nguyên tác; đủ Cổ tam chuyển.
- Tứ chuyển: đủ Cổ tứ chuyển; cổ phương theo nguyên tác / Cổ Tiên Lộ / Saga of Gu.

## Tổ đội
- Đánh theo thời gian thực; ai vắng thì không tham gia. Số người không đổi chỉ số thú vương.
- Sát chiêu phối hợp (Tam Tâm Hợp Hồn…) đúng nguyên tác: đúng 3 người, cùng lượt, mỗi người dùng Cổ của mình; thiếu hoặc hết giờ lượt → thất bại.

## Tam Vương truyền thừa (2026-12)
- Mỗi trụ 100 màn. Lịch: mùa 4 tuần, 4 đợt, mỗi đợt **mở 4 ngày, đóng 3 ngày**.
- **Chân truyền** chỉ cho người đầu tiên trong mùa qua màn 100 của trụ đó (cách (b): ghi ai về đích trước trên máy chủ).
  - Khuyển Vương → một con **khuyển hoàng** làm thú nô dịch (Ứng Minh / Bá Hoàng, thú độc nhất). Không cho đản nhân đi theo người chơi.
  - Tín Vương → **Bách Chiến Bất Bại Cổ** (dùng một lần, luyện chắc thành công).
  - Bạo Vương → **Tuyền Noãn Cổ**: chôn xuống sinh một **suối linh**, cứ mỗi khoảng thời gian cho nguyên thạch (đang đặt 50 viên / giờ, tối đa 1 suối).
- Tín Vương đã giảm độ khó (hệ số tầng 1.455). Tỉ lệ Khuyển / Tín "tạm thời ổn".
- Bạo Vương: ba chiến thuật xa / giữ / dụ; có Nữ hoàng đản nhân ở các màn 11, 22 … 88; người chơi đã xem tỉ lệ từng chiến thuật và đồng ý.

## Luyện Cổ (2026-12)
- **Hợp luyện** thay mini game cũ bằng mô phỏng có áp lực đúng nguyên tác; thất bại không có thời gian hồi.
- Có bước **xử lý vật liệu** và **thả vật liệu vào**. Độ tinh khiết giảm dần mỗi 2% (100 / 98 / 96 / …), không cố định ba mốc. Mỗi thành phẩm ảnh hưởng một phần tỉ lệ → càng nhiều vật liệu càng khó.
- Tỉ lệ thành công phải theo nguyên tác: chuẩn tông sư không được kẹt dưới ~50% (bảng `FS_TARGET`). "Tạm thời giữ" bảng hiện tại.
- **Luyện hoá**: giữ song song hai chế độ (tự động và chủ động). Chủ động nhanh hơn **×2.5**; Cổ phản kích **không mất máu**.
- **Nghịch luyện: tạm thời không làm.** Bình luyện để sau khi có Niên Cổ.

## Đồ hoạ / giao diện
- Màn tiêu đề và mọi bước tạo nhân vật phủ toàn màn hình (đã làm 2026-12).
- Kiểm tra giao diện ở khung mobile 390×844.
- **Phong cách ảnh mới (2026-12-09)**: kiểu 1, thủy mặc đen trắng, một điểm màu đỏ (nhân vật chính: dải buộc tóc và đai lưng đỏ, thay cho xanh rêu), cho nhân vật, thú, sự kiện. Kiểu 2, tranh lụa sơn thủy màu nhạt, cho dải nền và bản đồ. Kiểu 3, icon vẽ tay bán thực tế, cho Cổ và vật liệu. Chi tiết ở skill `prompt-anh-gemini`. Chỉ học kiểu vẽ, không bắt chước ảnh của game làm mẫu. Ảnh cũ để nguyên, vẽ lại dần. Nhân vật chính: 15 tuổi (tuổi khai khiếu), giữ tóc búi cao, không vẽ vết trăng khuyết (ảnh dùng chung mọi gia tộc). Prompt ảnh phải tra nguyên tác Saga of Gu trước khi viết.
- **Bản đồ Ngũ Vực (2026-12-09)**: theo mốc sau nguyên tác nên **không vẽ Phi Hạc Sơn** (đã bay vào Thiên Đình, chương 2324–2332) và không vẽ Thiên Đình (bị che giấu). Lạc Thiên Hà: thác ở tây bắc Trung Châu, chảy về Thiên Thê (vị trí tự chế, người chơi đồng ý). Năm bản đồ vực sẽ vẽ lại theo kiểu 2 và sửa luôn chỗ sai nguyên tác.
- **Hình hoà vào nền (2026-12-09)**: mọi hình trong game (bản đồ, cảnh, tranh) nằm chung với nền giấy, **không viền, không bóng, không bo góc**, mép tan dần. Dùng luật chung cuối `src/styles.css` (thêm lớp mới vào danh sách đó). Ngũ Vực: bản đồ thu vừa trọn màn, không có hàng nút tên vực; rê chuột hiện tên vực ở giữa vực (không có dòng phụ như "Môn phái").
- **Tông tranh: mực chủ đạo (2026-12-09)**: tranh / ảnh lấy **màu mực (đen / nâu đen) làm chủ đạo**, các màu khác chỉ loang nhẹ đủ nhận ra, trên nền giấy sáng (bản u tối nền đen bị loại vì quá tối). Tham khảo phong cách chung của bản đồ Vạn Kiếp Tu Tiên (nét mực vẽ tay trên giấy cũ, gần đơn sắc, điểm son); không chép bản đồ / biểu tượng của game đó. Phạm vi: chỉ tranh / ảnh, giao diện giữ nguyên. Vẽ lại bằng Gemini, đính kèm ảnh cũ để giữ bố cục (`docs/collab/prompt-u-toi.md`). Nhân vật kiểu 1 giữ nguyên.

- **Nền lễ khai khiếu KK-02 (2026-12-09)**: ngoại lệ của "tông tranh mực chủ đạo": hang ngầm mực đen, biển hoa nguyệt lan **phát sáng** (cánh lam pha hồng hình trăng khuyết, thân như ngọc, nhụy sáng như ngọc trai, đốm sáng Hy Vọng Cổ), không chuyển `inkify`. Người chơi chốt các phần tự đặt: sông ngầm ngang dải đáy ảnh; không có đường mòn (lội thẳng giữa hoa); linh tuyền là quầng sáng ở điểm tụ cuối hang. Phải ra **biển hoa** phủ kín nền hang, không phải một hàng hoa.
- **Hình nộm ở nhà (2026-12-14)**: hình nộm gỗ đơn giản (không phải Cổ), có sẵn từ đầu, không mở theo bậc nhà (trước: trúc lâu hai gian). Trên bản đồ nhà là ảnh đặt đè như hàng rào.
- **Bản đồ gia tộc và nhà (2026-12-14)**: gia tộc là một bản đồ chung có 5 điểm bấm (đại điện, học đường, sân đấu võ, bảng nhiệm vụ, kho); nhà là một bản đồ đổi ảnh theo bậc, hàng rào và hình nộm đặt đè, bấm vườn mở ảnh cận cảnh.
- **Tạo ảnh bằng Antigravity (2026-12-14)**: prompt ảnh ghi thành file việc `art-jobs/<MÃ>.md`; Antigravity mở repo, tạo ảnh vào `art-inbox/` (không lên git), Claude xử lý và đưa vào game. Không dán prompt vào chat nữa.
- **Thám hiểm theo ngã rẽ (2026-12-14)**: mỗi bước có 2–3 lối, mỗi lối dẫn tới một sự kiện đã rút trước. Không có Cổ điều tra thì mọi lối phủ sương (chọn mù); có thì thấy trước: nhị chuyển 1 bước, tam chuyển trở lên 2 bước. Tự đi: không có Cổ thì chọn bừa; có Cổ thì theo công tắc Tránh chiến / Tìm thú. Tách hai màn: chọn vùng (bản đồ, lên đường) và đang thám hiểm (cảnh to, ngã rẽ, sự kiện, Rút về). Số lối, tầm nhìn, bảng điểm tự chọn: tự chế.

## Repo
- GitHub: `cuongcao0798/co-chan-nhan`, nhánh `main`. Người chơi tự đẩy bằng `push.bat`. `node_modules` không đưa lên.
- Không đổi key save `ccn-save-v1`.
