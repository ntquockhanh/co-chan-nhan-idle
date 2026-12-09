#`src/assets/art/maps/tay-mac.jpg``src/assets/art/maps/trung-chau.jpg``src/assets/art/maps/dong-hai.jpg` | xong | Đã thay vào game 2026-12-09, người chơi duyệt; tên địa danh vẽ bằng code (`regionLabels.ts`). | xong | Đã thay vào game 2026-12-09, người chơi duyệt; tên địa danh vẽ bằng code (`regionLabels.ts`). | xong | Đã thay vào game 2026-12-09, người chơi duyệt; tên địa danh vẽ bằng code (`regionLabels.ts`). Sổ prompt ảnh

Cách viết prompt: skill `.claude/skills/prompt-anh-gemini/SKILL.md`. File này chỉ giữ **mã ảnh, file đích, trạng thái** để hai bên không làm trùng.

Trạng thái: `chờ` (đã có prompt, chưa tạo) · `tạo` (người chơi đang tạo) · `xử lý` (đã có ảnh, đang cắt / đổi webp) · `xong` (đã khai báo trong file map).

## Quy cách đã dùng (giữ nguyên để đồng bộ)

Từ 2026-12-09, mỗi loại ảnh vẽ theo một kiểu: **kiểu 1** (thủy mặc đen trắng, một điểm màu) cho nhân vật, thú, sự kiện; **kiểu 2** (tranh lụa sơn thủy màu nhạt) cho dải nền và bản đồ; **kiểu 3** (icon vẽ tay bán thực tế) cho Cổ và vật liệu. Khối prompt nằm trong skill `prompt-anh-gemini`. Kích thước và nơi khai báo giữ như bảng dưới.

| Loại | Mã | File đích | Kích thước sau xử lý | Nền | Khai báo ở |
|---|---|---|---|---|---|
| Nhân vật chính | NV-xx | `src/assets/art/char/nv-xx.webp` | cao 520px, cắt sát | trong suốt | `src/data/charArt.ts` |
| Dã thú | TH-xx | `src/assets/art/beasts/<id thú>.webp` | cạnh dài 360px, cắt sát | trong suốt | `src/data/beastArt.ts` |
| Sự kiện thám hiểm | EV-xx | `src/assets/art/events/ev-<id>.webp` | 560×560 | tranh kín khung, viền giấy loang | `EVENT_ART` trong `src/data/exploreArt.ts` |
| Dải nền vùng | VG-xx | `src/assets/art/strips/vung-<tên>.webp` | 904×338, liền mép trái–phải | tranh kín | `ZONE_STRIP` trong `src/data/exploreArt.ts` |
| Bản đồ khu vực | BD-xx | `src/assets/art/zones/<id khu>.jpg` | 1536×1024, không chữ | tranh kín | `src/data/zoneMaps.ts` |
| Bản đồ vực | — | `src/assets/art/maps/<vực>.jpg` | 1536×1024 | tranh kín | `src/data/regionMaps.ts` |
| Hình Cổ / vật liệu | CO-xx / VL-xx | `public/art/gu/<id>.webp`, `public/art/materials/<id>.webp` | vuông, nền trong suốt | trong suốt | tự nhận theo id (`src/data/art.ts`) |

## Đã có
- Toàn bộ ảnh dưới đây vẽ theo **kiểu cũ** (mực nước tô màu loang, trước 2026-12-09).
- NV-01 đứng · NV-02 đi · NV-03 thiền · NV-04 ngồi nghỉ · NV-05 bị thương · NV-06 thế đánh — **bộ nam**. Chưa có bộ nữ.
- Thú (12): da-lang, heo-rung, cho-hoang, tho-nui, huou-nui, doi-hang, ran-rung, chim-ung, coc-dam, cua-dam, thach-hau, dien-lang.
- Sự kiện (17): đủ cho mọi sự kiện thám hiểm hiện có.
- Dải nền (7): các vùng Thanh Mao Sơn.
- Bản đồ khu vực: thanh-mao-son. Bản đồ năm vực: đủ.

## Còn thiếu (ưu tiên từ trên xuống — người chơi có thể đổi thứ tự)
1. Bộ nhân vật **nữ** NV-07…12 (sáu tư thế như bộ nam).
2. Thú chưa có ảnh: loi-quan-lang (Lôi Quan Lang), dung-dien-lang, cuong-dien-lang, gau-nui, tho-ma, da-nguu, ca-sau (Ngạc ngư), hong-cham-hat, loi-man, da-tru-vuong, anh-bao, ac-khuyen, phi-hung, soi-gio, soi-rau-doc, qua-anh, dia-thu, ung-minh & ba-hoang (khuyển hoàng, chuyển 5).
3. Dải nền cho 27 vùng ngoài Thanh Mao Sơn (Thương gia thành, Tam Xoa sơn, Nam Cương, Trung Châu, Bắc Nguyên, Đông Hải, Tây Mạc).
4. Bản đồ khu vực: thuong-doi, tam-xoa, nam-cuong, trung-chau, bac-nguyen, dong-hai, tay-mac.
5. Hình Cổ và vật liệu tự vẽ thay hình Saga of Gu (chưa có giấy phép) — làm dần, ưu tiên Cổ người chơi hay thấy.
6. Vẽ lại dần ảnh kiểu cũ sang kiểu mới (NV-01…06 đổi dải buộc tóc và đai lưng sang đỏ, 12 thú, 17 sự kiện, 7 dải nền). Làm sau các mục trên, trừ khi người chơi đổi thứ tự.
7. Vẽ lại năm bản đồ vực (`maps/*.jpg`) theo kiểu 2, sửa chỗ sai nguyên tác: Trung Châu đang vẽ Phi Hạc Sơn ở tây bắc và Thiên Đình lộ ra. Toạ độ cờ trong `regionMaps.ts` phải chỉnh lại theo ảnh mới (nhờ [A]).

## Danh sách prompt
| Mã | Nội dung | File đích | Trạng thái | Ghi chú |
|---|---|---|---|---|
| NV-DI-B nam / nữ (kiểu 1) | Bốn khung chu kỳ bước nhìn sau lưng (đính kèm ảnh NV-DI làm mẫu), để nhân vật lễ khai khiếu bước chân như người thật. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/char/di-nam-1..4.webp`, `di-nu-1..4.webp` | nam: xong · nữ: chờ | Nam: Gemini cho 4 khung chạm gót (2 phải, 2 trái), không có khung chuyển chân; vẫn dùng được |
| TD-01 (kiểu 2) | Nền phủ trọn màn tiêu đề: Thanh Mao Sơn chạng vạng mưa xuân, dải đèn sơn trại dọc sườn (ch. 1). Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/nen-tieu-de.jpg` | xong | Chừa trời sương giữa phía trên cho chữ |
| TN-01 (kiểu 2) | Nền phủ trọn màn tạo nhân vật: quảng trường trước lầu gia tộc năm tầng buổi sớm (ch. 4), không người. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/nen-tao-nhan-vat.jpg` | xong | Cảnh Cổ Nguyệt nhưng vẽ chung chung (chưa chọn vực ở bước này) |
| CG-01 (kiểu 2, giao diện) | Nền cuộn giấy treo cạnh bản đồ vực và khung tạo nhân vật (nam / nữ, tên): thân giấy ngà trơn, hai trục gỗ sẫm, nền trắng để tách. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/ui/cuon-giay.webp` | xong (v2) | v1 kiểu ảnh chụp, người chơi loại; v2 vẽ tay, viền lụa bồi, người chơi chốt giữ màu. Thân giấy phải trơn ở giữa để kéo giãn 9 ô |
| MD-* (thuỷ mặc tả ý, mực chủ đạo) | Vẽ lại tranh 4 màn đầu theo prompt MD-TD v2 người chơi ưng: MD-TD (xong), MD-TN, MD-KK (vẽ mới), MD-NV + 5 bản đồ vực (đính kèm ảnh cũ). Prompt: `docs/collab/prompt-u-toi.md` | đè file cũ cùng tên | Xong (TD, TC vẽ mới; còn lại chuyển màu ảnh cũ bằng `inkify.py` 0.35/1.2, không cần vẽ lại) | Bản đồ: prompt v2 + `tools/inkify.py` 0.35. MD-KK: đo lại đường mòn; Ngũ Vực: cắt lại lớp tô `ngu-vuc/*.webp` |
| NV-DI-C nam (kiểu 1) | Bốn khung chen giữa 4 khung NV-DI-B để bước mượt (8 khung / 2 bước); mỗi khung đính kèm 2 khung kề. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/char/di-nam-b1..b8.webp` | xong (không dùng ảnh Gemini) | Gemini lặp lại 2 dáng cũ, không ra dáng chen giữa. Thay bằng lật ngang riêng phần chân 4 khung cũ (code, giữ thân + dải tóc) → 4 dáng thật: 1, 2, 3-lat, 4-lat, 1-lat, 2-lat, 3, 4; thân trên chung của khung 1 để tay không giật |
| KK-02 (thuỷ mặc nền tối) | Nền lễ khai khiếu theo nguyên tác: hang ngầm tối, sông ngầm ở đáy, biển hoa nguyệt lan cánh lam pha hồng, thân ngọc, nhụy sáng như ngọc trai, đốm sáng Hy Vọng Cổ, linh tuyền ở điểm tụ. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/bien-hoa-nguyet-lan.jpg` (nền hang KK-03a) + `src/assets/art/nguyet-lan/hoa-1..6.webp` (KK-03b) | xong (KK-03) | v2–v5 sửa ảnh không ra biển hoa đẹp → tách nền hang + 6 bông rời, code trồng hoa (`art/flowerSea.ts`) |
| NV-DI-D nam (kiểu 1) | Hai dáng vung tay (X: tay trái ảnh ra trước, Y: tay phải ảnh ra trước) cho bước 8 khung; đính kèm `di-nam-1.webp`. Prompt: `docs/collab/prompt-khai-khieu.md` | ghép lại `char/di-nam-b1..b8.webp` | X xong; Y tạm | X đạt. Y Gemini gần như giữ dáng gốc → Y dựng từ X (lật cẳng tay sang phía kia, y 132–248), đuôi đai lưng hơi lem; tạo lại Y thì thay |
| NV-DI nam / nữ (kiểu 1) | Nhân vật nhìn sau lưng bước vào biển hoa (thay sprite pixel lễ khai khiếu), dải tóc và đai lưng đỏ. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/char/di-nam.webp`, `di-nu.webp` | xong | Một ảnh, code lật ngang xen kẽ giả bước chân; tóc nữ tự đặt |
| KK-01 (kiểu 2) | Nền lễ khai khiếu: biển hoa nguyệt lan trong hang ngầm cạnh linh tuyền (nguyên tác ch. 4, 15), cánh lam hồng hình trăng khuyết. Prompt: `docs/collab/prompt-khai-khieu.md` | `src/assets/art/bien-hoa-nguyet-lan.jpg` | xong | Vào game 2026-12-09. Lệch nhỏ: cánh hình sao chưa ra trăng khuyết, lối đi thành đường đất, thiếu hồ linh tuyền |
| NV-01 (thử kiểu 1) | Nhân vật chính đứng, vẽ lại theo kiểu 1, dải tóc và đai lưng đỏ | `src/assets/art/char/nv-01.webp` (chưa thay, chờ người chơi duyệt) | chờ | Mẫu thử phong cách |
| BD-NV (kiểu 2) | Bản đồ tổng thể Ngũ Vực, vẽ lại theo kiểu 2, giữ bố cục cũ để toạ độ vùng chạm còn khớp | `src/assets/art/ban-do-ngu-vuc.jpg` (chưa thay) | xong | Đã thay vào game 2026-12-09, vùng chạm khớp, không có chữ. Người chơi duyệt v7. Ảnh mới không có chữ; cần chèn nhãn sau. v7 (2026-12-09): v6 ra sa bàn, vực bích thành vách kính; v7 tầm nhìn rộng hơn, thủy mặc có màu nước loang, vực bích là sương màu. v6: bỏ Phi Hạc Sơn. v5: sửa Trung Châu theo nguyên tác (Thiên Thê ở chính giữa, phía nam là đồi thấp, có đồng bằng sông, Lạc Thiên Hà, không vẽ Thiên Đình). v4: mỗi vực có vực bích riêng (Trung Châu: thánh vực bích; Bắc Nguyên: cam thảo; Đông Hải: lam thủy; Nam Cương: chướng khí; Tây Mạc: lửa cuồng); bỏ Địa Uyên (nằm dưới lòng đất); Tây Mạc là cồn cát, Bắc Nguyên phẳng |
| BD-NC v2 (kiểu 2) | Bản đồ vực Nam Cương vẽ lại theo kiểu 2, **gửi kèm ảnh cũ `maps/nam-cuong.jpg` làm khung bố cục** (giữ vị trí mọi địa danh, bỏ hết chữ, la bàn, hiệu ứng phát sáng). Bản v1 chỉ mô tả bằng chữ nên Gemini vẽ khác hẳn bố cục cũ. Prompt đầy đủ: `docs/collab/prompt-bd-nc-v2.md` | `src/assets/art/maps/nam-cuong.jpg` | xong | Đã thay vào game 2026-12-09, người chơi duyệt. Ảnh cũ giữ ở `docs/ref/ban-do-vuc-cu/`. Tên địa danh vẽ bằng code (`src/data/regionLabels.ts`). Giữ bố cục → toạ độ cờ trong `regionMaps.ts` vẫn dùng được; tên địa danh phải vẽ bằng code vì ảnh mới không có chữ |
| BD-BN v7 (kiểu 2) | Bắc Nguyên: đính kèm bản đồ cũ `docs/ref/ban-do-vuc-cu/bac-nguyen.jpg` làm khung (cách đã đúng ở 4 vực), vẽ lại kiểu 2; bỏ chỗ sai nguyên tác (đảo bay Lang Gia, lâu đài Ám Lưu, Thư Sơn, vách pha lê, cung vàng, Dao Trì, rừng cổ thụ, dãy núi mép dưới) thay bằng đồng cỏ; thêm Khô Mộc Sơn, sông có vật trôi, vực bích mép nam. Prompt: `docs/collab/prompt-bd-vuc-v2.md` | `src/assets/art/maps/bac-nguyen.jpg` | xong | v3–v6 (minh hoạ màu nước) người chơi không dùng: trẻ con, lệch phong cách |
| BD-BN v6 (kiểu 2) | Bắc Nguyên: gửi 2 ảnh trong một tin nhắn: ảnh 1 = bản minh hoạ màu nước người chơi ưng bố cục, ảnh 2 = `maps/tay-mac.jpg` làm mẫu phong cách; Gemini vẽ lại ảnh 1 theo ảnh 2 (cách đã đúng ở 4 vực kia). Sửa luôn hồ trăng khuyết, Khô Mộc Sơn to bằng núi, sông có vật trôi, vực bích mép nam. Prompt: `docs/collab/prompt-bd-vuc-v2.md` | `src/assets/art/maps/bac-nguyen.jpg` (chưa thay) | chờ | v5 (một ảnh mẫu, nội dung mới) Gemini bỏ qua mẫu |
| BD-BN v5 (kiểu 2) | Bắc Nguyên vẽ mới theo nguyên tác, **đính kèm `maps/tay-mac.jpg` làm mẫu phong cách** (chỉ học cách vẽ) để khớp 4 vực kia; v3, v4 chỉ có chữ nên ra lối minh hoạ màu nước lệch phong cách. Prompt: `docs/collab/prompt-bd-vuc-v2.md` (file chỉ còn prompt này) | `src/assets/art/maps/bac-nguyen.jpg` (chưa thay) | chờ | Thay cho v3, v4 |
| BD-BN v4 (kiểu 2) | Bản gọn của v3, khung theo mẫu người chơi gửi (bố cục 8 vùng rõ ràng rồi mới tới phong cách). Prompt: `docs/collab/prompt-bd-vuc-v2.md` mục BD-BN v4 | `src/assets/art/maps/bac-nguyen.jpg` (chưa thay) | chờ | Dùng thay v3 |
| BD-BN v3 (kiểu 2) | Bản đồ vực Bắc Nguyên vẽ mới theo nguyên tác, không đính kèm ảnh cũ (người chơi chưa ưng v2). Bỏ những thứ sai nguyên tác của ảnh cũ: Lang Gia bay trên mây, Ám Lưu Cự Thành trên mặt đất, Thư Sơn, rừng cổ thụ. Prompt: `docs/collab/prompt-bd-vuc-v2.md` | `src/assets/art/maps/bac-nguyen.jpg` (chưa thay) | chờ | Vị trí địa danh phần lớn tự đặt (nguyên tác không ghi); có ảnh thì đặt lại cờ thế lực và tên |
| BD-TM v2 (kiểu 2) | Bản đồ vực Tây Mạc, như trên (ảnh cũ `tay-mac.jpg`). Vực bích phía đông vẽ thành sương cam nhạt | `src/assets/art/maps/tay-mac.jpg` | xong | Đã thay vào game 2026-12-09, người chơi duyệt; tên địa danh vẽ bằng code (`regionLabels.ts`). Cách làm như BD-NC v2 |
| BD-TC v2 (kiểu 2) | Bản đồ vực Trung Châu, như trên (ảnh cũ `trung-chau.jpg`). Sửa nguyên tác theo QUYET-DINH: bỏ Thiên Đình trên đỉnh Thiên Thê, bỏ Phi Hạc Sơn (thành núi thường) | `src/assets/art/maps/trung-chau.jpg` | xong | Đã thay vào game 2026-12-09, người chơi duyệt; tên địa danh vẽ bằng code (`regionLabels.ts`). Cờ Tiên Hạc Môn đang ở chỗ Phi Hạc Sơn cũ, chờ chốt trụ sở mới |
| BD-DH v2 (kiểu 2) | Bản đồ vực Đông Hải, như trên (ảnh cũ `dong-hai.jpg`). Vực bích phía tây vẽ thành sương nước xanh xám | `src/assets/art/maps/dong-hai.jpg` | xong | Đã thay vào game 2026-12-09, người chơi duyệt; tên địa danh vẽ bằng code (`regionLabels.ts`). Cách làm như BD-NC v2 |
