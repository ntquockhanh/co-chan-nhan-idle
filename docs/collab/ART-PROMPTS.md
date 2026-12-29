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
| Chân dung NPC (cảnh chính tuyến) | CD-xx | `src/assets/art/npc/<id>.webp` | cao 520px, nửa người, cắt sát | trong suốt | `src/data/npcArt.ts` |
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

## Icon vật phẩm / vật liệu cho chợ, thương đoàn, đấu giá, túi, nhà (2026-12-13, nhờ [B])
Từ 2026-12-13 mỗi món đồ có hình nhỏ cạnh tên (`src/screens/main/GoodThumb.tsx`). Chưa có hình thì hiện ấn mực chữ đầu tên. Vẽ **kiểu 3** (icon vẽ tay bán thực tế), nền trong suốt, vuông, webp. Thả file đúng tên là game tự nhận, không cần khai báo.
- Vật phẩm → `public/art/items/<id>.webp`. Bốn hình dùng chung: `_chieu-thu` (mọi chiêu thư), `_chan-truyen` (chân truyền các lưu phái), `_mong-canh` (mộng cảnh), `_bi-phap` (bí pháp trộn lưu phái).
- Vật liệu → `public/art/materials/<id>.webp`. Cổ → `public/art/gu/<id>.webp`.
- Hình Cổ / vật liệu hiện lấy từ Saga of Gu (cần mạng, chưa có giấy phép) — vẽ lại dần sẽ thay luôn.

Còn thiếu hẳn hình (không có cả bên Saga of Gu), ưu tiên đồ bán ở chợ:
- Vật phẩm (14 + 4 hình chung): hau-nhi-tuu (Hầu nhi tửu), thit-thu (Thịt thú), nuoc-suoi (Nước thác linh), sinh-co-diep (Lá sinh cơ), ca-suoi (Cá suối), mat-ong (Mật ong rừng), nam-rung (Nấm rừng), qua-dai (Quả dại), hai-san (Hải sản), gao (Bao gạo 500g), mat-dien-lang (Mắt Điện Lang), mat-dung-dien-lang (Mắt Dũng Điện Lang), tieu-loi-tho-dau (Tiêu Lôi Thổ Đậu), cha-la (Chà là ốc đảo).
- Vật liệu thám hiểm (25): thao-duoc (Thảo dược dại), quang-sat (Quặng sắt), xuong-thu-cu (Xương thú cũ), nanh-thu (Nanh thú), long-bom-soi-gio (Lông bờm sói Gió), tui-doc-soi-rau-doc (Túi độc sói Râu Độc), long-qua-anh (Lông quạ Ảnh), vuot-dia-thu (Vuốt Địa Thử), tinh-thiet (Tinh thiết), long-tho (Lông thỏ), sung-huou (Sừng hươu), canh-doi (Cánh dơi), tui-doc (Túi độc), vay-ran (Vảy rắn), long-ung (Lông ưng), long-dien-lang (Lông Điện Lang), mat-gau (Mật gấu), bang-tuyen-tinh (Băng tuyền tinh), vay-thuy-mang (Vảy thủy mãng), vay-ban-long (Vảy Bàn Long), mat-bach-thu-vuong (Mắt Bách Thú Vương), xich-nham-hoa-tuy (Xích Nham Hỏa Tủy), suong-truc-linh-lo (Sương Trúc Linh Lộ), hoang-tho-tinh-sa (Hoàng Thổ Tinh Sa), bac-phong-han-phach (Bắc Phong Hàn Phách).

## Sòng đổ thạch (2026-12-14, nhờ [B])
Hiện đá vẽ bằng CSS (`.den-rock` trong `styles.css`). Cần kiểu 3 (icon vẽ tay bán thực tế), nền trong suốt, webp:
- 3 viên đá: đá thường (xám), tử kim hóa thạch (tím ánh vàng), đá quầy cao giá (đen có vân vàng) → `public/art/den/<thuong|tu-kim|cao>.webp`. Khi có ảnh thì nhờ [A] đổi `.den-rock` sang ảnh.
- Nê Bì Thiềm (Cổ, `public/art/gu/mudskin-toad.webp`): Cổ cóc bùn nhị chuyển, da như bùn vàng khô (nguyên tác: viên bùn vàng sần sùi trong tử kim hóa thạch).
- Đất vàng (vật phẩm, `public/art/items/dat-vang.webp`).
- (Tuỳ chọn) lều xám sòng đổ thạch cho cảnh lần đầu.

## Dược đường, Bí địa (2026-12-15) — xong (GT-MAP-2, DD-TO-6)
Ảnh Gia tộc (GT-MAP ngang + GT-MAP-DOC dọc) cần vẽ thêm, giữ nguyên các công trình cũ:
- **Dược đường**: nhà thấp mái ngói có sân phơi thảo dược, vài nong lá, khói thuốc nhẹ; đặt ở dãy nhà dưới học đường (ngang khoảng 17%, 57%; dọc khoảng 16%, 56%).
- **Cửa hầm Bí địa**: cửa đá thấp khoét vào thềm đá dưới sân Đại điện, hai Cổ Sư canh, đèn lồng (ngang khoảng 63%, 58%; dọc khoảng 57%, 53%).
- (Tuỳ chọn) icon thay cho icon vẽ tay `herb` / `lair`.

## Tranh khu cho địa danh bản đồ lớn (2026-12-15) — xong (đã ghép 2026-12-15)
16 tranh kiểu 2, file việc `art-jobs/BD-VD-*.md`: Nam Cương 6 (NC-1…6), Bắc Nguyên 4, Trung Châu 2, Đông Hải 2, Tây Mạc 2. Mỗi vực chia lưới ô 3:2 không chồng nhau; mỗi tranh vẽ các địa danh nằm trong ô, vị trí % khớp `src/data/worldSites.ts`. Khung trên Ngũ Vực ghi trong từng file.
- Sau khi có ảnh: lưu `src/assets/art/vien-dia/bd-vd-*.jpg` 1536×1024, khai báo một bảng ô (khung + ảnh), vẽ trong `WorldMap.tsx` như tranh khu nhưng **cắt theo ranh giới vực** (`worldMapShapes.ts`) vì ô lấn sang vực bên cạnh; vẽ dưới tranh khu Thanh Mao / thương đội / Tam Xoa. Khi đủ tranh thì bỏ tranh khu vực (`zones/<vực>.jpg` đặt giữa vực, cách 1).
- Hình dáng từng nơi là tự chế theo tên / loại nơi (nguyên tác không tả); ghi chú nguyên tác có hình (thành đá đen Thiết gia, làng người trứng…) thì dùng.

## Danh sách prompt
| Mã | Nội dung | File đích | Trạng thái | Ghi chú |
|---|---|---|---|---|
| CD-01 (kiểu 1) | Chân dung Học đường gia lão (Cổ Nguyệt) cho hộp thoại cảnh chính tuyến; điểm đỏ ở dây tua ngọc bài. Prompt: `docs/collab/prompt-chan-dung.md` | `src/assets/art/npc/hoc-duong-gia-lao.webp` | xong (2026-12-10) | Nguyên tác không tả ngoại hình → dáng, tóc, áo là tự chế |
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
| BD-ST-D (kiểu 2) | Bản đồ Cổ Nguyệt sơn trại, **dọc 9:16** (điện thoại): đỉnh núi trên cùng, cổng trại dưới đáy, 4 nơi theo `NAV_SPOTS` (`src/data/navMap.ts`) | `src/assets/art/maps/son-trai-doc.jpg` → `NAV_MAP_ART.tall` | xong (2026-12-10, v5) | Prompt ở mục "Bản đồ sơn trại" bên dưới. Khi có ảnh phải đặt lại `x,y` các điểm theo hình |
| BD-ST-N (kiểu 2) | Như trên, **ngang 16:9** (máy tính) | `src/assets/art/maps/son-trai-ngang.jpg` → `NAV_MAP_ART.wide` | xong (2026-12-10, v5) | Khi có ảnh phải đặt lại `wx,wy` |
| BD-ST-X (kiểu 2, sửa ảnh) | Sửa cả 2 ảnh BD-ST v5: xoá đoàn xe ngựa vẽ sẵn ở góc trái dưới (ngoài cổng chợ), để trống con đường đất | ghi đè `son-trai-doc.jpg` / `son-trai-ngang.jpg` | xong (ngang 2026-12-10, dọc 2026-12-15) | Toạ độ 4 nơi và `CARAVAN_PATH` giữ nguyên nếu bố cục không đổi |
| BD-NV-HD (kiểu 2) | Bản đồ Ngũ Vực hoàn chỉnh một tranh, chi tiết cao, sửa trên `ban-do-ngu-vuc.jpg` giữ nguyên bố cục; thay tranh ghép (16 ô vien-dia + tranh khu). File việc `art-jobs/BD-NV-HD.md` | `src/assets/art/ban-do-ngu-vuc.jpg` | xong | Người chơi không thích bản đồ ghép (2026-12-15). Gemini 4:3 2336×1752 → cắt 3:2 2336×1557; bố cục khớp tranh cũ. Bản đồ lớn bỏ lớp 16 ô vien-dia và tranh khu |
| TD-01 (kiểu 2, tách nền) | Đoàn ngựa thương đoàn chạy trên bản đồ sơn trại: xe mui bạt + ngựa, nhìn ngang quay trái | `src/assets/art/maps/thuong-doan.webp` → `CARAVAN_ART` (`src/data/navMap.ts`) | xong (2026-12-10) | Tách nền, cắt sát, cạnh dài ~360px |
| TD-02 (kiểu 2, tách nền) | Thương đoàn có Bảo Đồng Thiềm và Giả Phú dẫn đầu (ch. 39), quay trái, thay TD-01. Prompt: `docs/collab/prompt-thuong-doan.md` | ghi đè `src/assets/art/maps/thuong-doan.webp` | xong (2026-12-15) | |
| EV-TD (kiểu 1) | Thương đoàn tiến vào sơn trại, dân làng ra đón (ch. 39). Prompt: `docs/collab/prompt-thuong-doan.md` | `src/assets/art/events/ev-thuong-doan.webp` | xong (2026-12-15, đặt ở đầu trang Thương đoàn) | Điểm màu vàng cam của cóc (không phải đỏ): chờ người chơi chốt |

### Bản đồ sơn trại (BD-ST-D / BD-ST-N) — bản 2026-12-10, 4 nơi
Bốn nơi (khớp `NAV_SPOTS`): **Thám hiểm** = đường mòn lên núi (trên cùng); **Gia tộc** = nghị sự đường có sân đá (Nhiệm vụ + Cẩm nang); **Nhà** = nhà trúc của nhân vật (Nhân vật + Tu luyện + Cổ trùng); **Giao dịch** = chợ trong cổng trại (dưới cùng).
Nguyên tác: Cổ Nguyệt sơn trại trên sườn Thanh Mao sơn ở Nam Cương, tộc nhân ở nhà tre / gỗ, thương đoàn ghé trại. Tự chế: nghị sự đường, chợ cổng trại, bố cục. Không vẽ chữ, icon, người: điểm bấm do code vẽ.

**Dọc 9:16 (BD-ST-D)**
```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: vertical 9:16 aerial landscape painting seen from high above at a three-quarter angle. A small mountain clan village on the terraced slope of a tall forested mountain in a humid southern frontier, bamboo groves and mist all around. Four clearly separated places, linked by one winding dirt path that zigzags down the slope:
1. Top center (about 13% from the top): the path leaves the village and climbs into misty forested peaks, a few stone steps and a small wooden archway at the edge of the wild.
2. Upper left (about 37% from the top): the clan meeting hall, the largest building, dark timber with a tiled roof and a wide flat stone courtyard in front, a few old trees beside it.
3. Lower right (about 60% from the top): one modest bamboo house on stilts with a small fenced yard and a few bamboo stalks, quiet and homely, slightly apart from the other houses.
4. Bottom center (about 87% from the top): a wooden village gate in a palisade wall, with a small open market square just inside it, a few simple stalls with faded cloth awnings and carts.
Smaller clusters of bamboo and timber houses fill the slope between these places, painted lighter so the four places stand out. Leave soft open space around each of the four places. Everything small at this scale, no people. No diorama, no miniature, no box.
```

**Ngang 16:9 (BD-ST-N)**: dùng cùng khối Style, thay phần Composition:
```
Composition: wide 16:9 aerial landscape painting seen from high above at a three-quarter angle. A small mountain clan village spread across the terraced slope of a tall forested mountain in a humid southern frontier, bamboo groves and mist all around. Four clearly separated places, linked by one winding dirt path:
1. Top center (about 16% from the top, middle of the width): the path climbs out of the village into misty forested peaks, a few stone steps and a small wooden archway at the edge of the wild.
2. Left side (about a quarter of the width from the left, a little above the middle): the clan meeting hall, the largest building, dark timber with a tiled roof and a wide flat stone courtyard in front, a few old trees beside it.
3. Right side (about three quarters of the width from the left, at the middle height): one modest bamboo house on stilts with a small fenced yard and a few bamboo stalks, quiet and homely, slightly apart from the other houses.
4. Bottom center: a wooden village gate in a palisade wall, with a small open market square just inside it, a few simple stalls with faded cloth awnings and carts.
Smaller clusters of bamboo and timber houses fill the slope between these places, painted lighter so the four places stand out. Leave soft open space around each of the four places. Everything small at this scale, no people. No diorama, no miniature, no box.
```

### BD-ST v2 (2026-12-10) — sửa sau ảnh ngang v1
Ảnh v1 (ngang) bị loại: vẽ kiểu tranh minh hoạ màu xanh tươi, không phải sơn thủy; nhà quá thưa; cổng đầu đường vẽ thành cổng torii kiểu Nhật. Người chơi chốt: sơn trại là **một tòa thành đông đúc** (tự chế: có tường thành, nhà san sát).
Sửa: **đính kèm `src/assets/art/maps/nam-cuong.jpg` để Gemini học nét vẽ và màu** (cách đã đúng với bản đồ 5 vực); tả thành dày đặc mái nhà; bỏ các chi tiết lẻ dễ thành minh hoạ (mái che sạp hàng, xe đẩy, vườn rau); thêm câu chặn kiến trúc Nhật và màu xanh tươi.

**Ngang 16:9 (BD-ST-N v2)**: gửi kèm ảnh `nam-cuong.jpg`.
```
Use the attached image ONLY as a reference for brushwork, palette and paper texture: grey-black ink with fine linework, desaturated grey-green and pale umber washes, cream aged silk, heavy drifting mist. Do not copy its content or layout.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, mostly grey and black ink with only faint washes of color, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots, large areas of mist and unpainted silk, deep atmospheric perspective. NOT a digital painting, NOT a game concept art illustration, NOT cartoon, NOT anime, no bright or saturated green, no glossy colors, no thick outlines, no glow, no 3D render. No Japanese architecture, no torii gates, no thatched Japanese farmhouses. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: wide 16:9 aerial landscape painting seen from very high above at a three-quarter angle. A large, crowded walled mountain town of an ancient southern Chinese clan, built in tiers on the slope of a tall misty mountain. Hundreds of grey-tiled and bamboo rooftops packed tightly together, narrow lanes and stone stairways winding between them, a long stone town wall with watchtowers curving around the whole town. Four landmarks stand out, each surrounded by a little open space:
1. Top center: above the town, a stone stairway leaves through a small gate in the upper wall and climbs into forested misty peaks.
2. Left, a little above the middle: the clan hall compound, the largest buildings in town, layered dark tiled roofs inside their own walled courtyard with a wide stone square in front.
3. Right, at the middle height: a quiet bamboo house on stilts with a small yard, half hidden by a bamboo grove, at the edge of a dense residential quarter.
4. Bottom center: the main town gate, a tall wooden gate tower in the town wall, and just inside it a busy market street crowded with rows of low shop roofs.
Everything small at this scale, the town fills most of the picture, mist drifting between the tiers. No people visible. No diorama, no miniature, no box.
```

**Dọc 9:16 (BD-ST-D v2)**: dùng y hệt, chỉ thay câu đầu Composition thành `vertical 9:16 aerial landscape painting …` và bố cục: 1 trên cùng giữa; 2 bên trái khoảng 1/3 từ trên xuống; 3 bên phải khoảng 3/5 từ trên xuống; 4 dưới cùng giữa.

### BD-ST v3 (2026-12-10) — theo ảnh ví dụ người chơi gửi
Người chơi gửi một ảnh thành trì nhìn từ trên cao làm ví dụ: nét mực mảnh, màu nước nhạt trên giấy kem, tường thành có chòi canh bao quanh, mái ngói xám san sát theo đường phố, cờ đỏ và đèn lồng làm điểm son, mép tranh tan vào sương. **Chỉ học kiểu vẽ và bố cục chung bằng lời, không gửi ảnh đó cho Gemini** (chưa rõ nguồn ảnh; xem luật "chỉ học kiểu vẽ, không bắt chước ảnh").
Khác ảnh ví dụ: thành của mình dựng trên sườn núi Nam Cương (không phải đồng bằng), không cung điện vàng, không hoa anh đào, không sư tử đá, không cầu lớn. Bỏ đính kèm `nam-cuong.jpg` của v2, vì kiểu màu nhạt có xanh và son của ảnh ví dụ đã khác bản đồ vực.
**Ngang 16:9 (BD-ST-N v3):**
```
Style: traditional Chinese ink line drawing with light watercolor wash on cream rice paper, very fine and precise brown-black ink outlines, soft muted washes (grey roof tiles, pale ochre ground and walls, soft sage and pine green trees, pale blue-grey water), small accents of vermilion on banners and lanterns only, large areas of unpainted cream paper, the edges of the picture dissolving into soft white mist and clouds. Calm, detailed, hand-painted look. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no saturated colors, no glow, no 3D render, no thick outlines. No Japanese architecture, no torii, no cherry blossoms. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: wide 16:9 bird's-eye view from high above at a three-quarter angle, the whole town visible inside the frame. A crowded walled mountain town of an ancient southern Chinese clan, built in rising tiers on the lower slope of a forested misty mountain, the mountain peaks and pine-covered cliffs behind it at the top of the picture. A grey stone town wall with square watchtowers and small red banners encloses the whole town. Inside, dense rows of grey-tiled roofs and a few bamboo stilt houses packed along stone streets and stairways climbing the slope, small trees between the houses, red lanterns along the main street. Four landmarks stand out, each with a little open space around it:
1. Top center: at the back of the town, a small gate in the upper wall opens onto a stone stairway that climbs up into the misty mountain forest.
2. Left, a little above the middle: the clan hall compound, the largest building complex in town, layered dark tiled roofs with a walled courtyard and a wide stone square in front, red banners at its entrance.
3. Right, at the middle height: a modest bamboo house on stilts with a small fenced yard, half hidden by a bamboo grove, at the edge of the residential quarter.
4. Bottom center: the main town gate, a gate tower with a tiled roof over an arched passage in the front wall, a stone road leading out, and just inside the gate a busy market street lined with rows of shop roofs and cloth-covered stalls.
A small stream winds past the outside of the wall. Everything small and detailed, no people visible.
```
**Dọc 9:16 (BD-ST-D v3):** như trên, đổi `wide 16:9` thành `vertical 9:16`; vị trí: 1 trên cùng giữa, 2 bên trái khoảng 1/3 từ trên xuống, 3 bên phải khoảng 3/5 từ trên xuống, 4 dưới cùng giữa.

### BD-ST v4 (2026-12-10) — bố cục khác hẳn ảnh mẫu
Ảnh v3 Gemini ra gần như chép ảnh ví dụ (trục đường giữa, cung điện vàng trên cùng, cổng có sư tử đá, cầu vòm, thác) → loại. v4 đổi hẳn bố cục: núi bên phải, thành leo chéo từ dưới trái lên trên phải trên ruộng bậc thang, hàng rào đá-gỗ thay tường thành, và câu chặn các chi tiết của ảnh mẫu. Bốn nơi khớp `NAV_SPOTS` (toạ độ đã đổi theo bố cục này): Thám hiểm trên phải (cổng gác + đường mòn vào rừng, cầu treo); Gia tộc giữa trái phía trên (nghị sự đường trên nền đá cao, sân rộng, cột cờ); Nhà giữa phải (nhà sàn tre hai tầng, sân nhỏ, giếng, rặng tre); Giao dịch dưới trái (cổng chính, chợ phiên, thương đoàn đóng xe ngoài cổng — thương đoàn ghé trại là nguyên tác). **Mở cuộc trò chuyện Gemini mới, không gửi kèm ảnh nào.**

**Ngang 16:9 (BD-ST-N v4):**
```
Style: traditional Chinese ink line drawing with light watercolor wash on cream rice paper, very fine brown-black ink outlines, soft muted washes (grey roof tiles, pale ochre earth, sage and pine green trees, pale blue-grey mist), tiny vermilion accents on a few flags and lanterns only, large areas of unpainted cream paper, edges dissolving into white mist. Hand-painted, calm and detailed. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no saturated colors, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: wide 16:9 bird's-eye view at a three-quarter angle, strongly ASYMMETRIC. A steep forested mountain rises on the RIGHT side of the picture; a crowded clan town of the southern frontier climbs DIAGONALLY up its slope, from the lower left corner to the upper right. The town is built on narrow stepped terraces held by rough stone retaining walls, with hundreds of small grey-tiled and bamboo roofs packed close together, crooked lanes and long stone stairways zigzagging uphill. Instead of a palace or a grand wall, the town is enclosed by a low rough stone-and-timber palisade that follows the terrain. Bamboo groves and old pines grow between the terraces, mist lies in the hollows. Four places stand out clearly, each with a little open space around it:
1. EXPLORE, upper right: at the highest edge of the town a small wooden watch-gate with a lookout platform opens onto a narrow trail that climbs into wild dense forest, jagged cliffs and a deep misty gorge crossed by a rope bridge.
2. CLAN, upper middle-left: the clan's ancestral meeting hall, the biggest building in town, a long hall with heavy dark tiled roof on a high stone terrace, a wide flat stone courtyard in front with a tall flagpole, reached by a broad stairway.
3. HOME, middle right: one modest two-storey bamboo house on stilts with a small yard, a woodpile and a stone well, half hidden in its own bamboo grove at the quiet edge of the houses.
4. TRADE, lower left: the town's main gate, a simple wooden gate tower in the palisade, and around it a lively open market square full of tents, stalls and goods, with a merchant caravan of covered wagons and pack animals camped just outside the gate along the road.
Everything small and detailed, no people visible.
Do NOT use: a straight central avenue, symmetrical layout, a palace or golden roofs at the top, a ring-shaped city wall, an arched stone bridge, stone lions, waterfalls, willows by a river, cherry blossoms, Japanese architecture or torii.
```
**Dọc 9:16 (BD-ST-D v4):** đổi `wide 16:9` thành `vertical 9:16`; núi ở phía trên, thành leo từ dưới lên; vị trí: 1 trên cùng bên phải, 2 bên trái khoảng 1/3 từ trên xuống, 3 bên phải khoảng 3/5 từ trên xuống, 4 dưới cùng bên trái.

### BD-ST v5 (2026-12-10) — sau ảnh v4
Ảnh v4 (ngang): người chơi thấy hợp làm sơn trại, nhưng màu còn sáng và khu gia tộc còn nhỏ. Hai cách:
**Cách A, sửa ảnh v4** (gửi lại ảnh v4 cho Gemini, đây là ảnh của mình nên được):
```
Edit this image. Keep the same composition, viewpoint, the palisade, the houses, the watch-gate with the rope bridge, the bamboo house with the well and the market at the lower-left gate exactly where they are. Change only two things:
1. Make the whole picture darker and more muted, like an old ink painting on aged silk: mostly grey and brown-black ink, desaturated grey-green trees, pale umber earth, aged yellowed cream paper, slightly heavier mist in the hollows. No bright greens, no clean white paper, only the small red flag stays as the single vermilion accent.
2. Make the clan compound in the upper middle-left much larger and grander, about twice its current size, taking space from the houses around it: a walled compound on two high stone terraces with a roofed main gate at the top of the broad stairway, a big main hall with a double-eave dark tiled roof, two long side halls framing a wide paved courtyard, a smaller hall behind it, a tall flagpole and a pair of stone lanterns in the courtyard.
No text, no labels, no signature, no watermark, no frame.
```
**Cách B, tạo mới** (cuộc trò chuyện mới, không kèm ảnh):
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (grey roof tiles, pale umber earth and walls, muted grey-green trees, grey-blue mist), one tiny vermilion accent on the clan flag, aged cream paper showing through, heavy soft mist in the hollows and along the edges. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: wide 16:9 bird's-eye view at a three-quarter angle, asymmetric. A steep forested mountain with cliffs rises on the RIGHT; a crowded clan mountain village climbs DIAGONALLY up its slope from the lower left to the upper right, on stepped terraces held by rough stone retaining walls, enclosed by a stone-and-timber palisade that follows the terrain. Many grey-tiled and thatched houses packed close together along a long stone stairway street and crooked lanes, bamboo groves and old pines between them. Four places stand out:
1. EXPLORE, upper right: at the top of the village a wooden watch-gate with a lookout platform opens onto a trail into wild forest; a rope bridge crosses a deep misty gorge beside it.
2. CLAN, upper middle-left, the LARGEST and grandest part of the village, about a quarter of the picture: a walled compound on two high stone terraces reached by a broad stairway with a roofed main gate; a big main hall with a double-eave dark tiled roof, two long side halls framing a wide paved courtyard, a smaller ancestral hall behind, a tall flagpole and stone lanterns in the courtyard.
3. HOME, middle right: one modest two-storey bamboo house on stilts with a small fenced yard, a woodpile and a stone well, half hidden in a bamboo grove at the quiet edge of the houses.
4. TRADE, lower left: the main wooden gate tower in the palisade, a busy market square with stalls and goods inside it, and a small merchant caravan of covered wagons and pack animals stopped on the road outside the gate.
Everything small and detailed, no people visible. Do NOT use: a central straight avenue, symmetry, golden roofs, a ring-shaped city wall, arched stone bridges, stone lions, willows, cherry blossoms, Japanese architecture or torii.
```
Dọc 9:16: đổi `wide 16:9` thành `vertical 9:16`, núi ở phía trên; vị trí: 1 trên cùng bên phải, 2 bên trái khoảng 1/3 từ trên xuống, 3 bên phải khoảng 3/5 từ trên xuống, 4 dưới cùng bên trái.

### BD-ST-X và TD-01 (2026-12-10) — đoàn ngựa thương đoàn chạy trên bản đồ
**BD-ST-X** (gửi kèm từng ảnh, mỗi ảnh một lần, chat mới): xem prompt trong tin nhắn bàn giao; ý chính: chỉ xoá đoàn xe ngựa + người ở góc trái dưới, vẽ lại con đường đất trống, giữ nguyên mọi thứ khác (tỉ lệ, màu, vị trí nhà).
**TD-01**: đoàn buôn nhỏ (2 xe mui bạt, 2 ngựa, 2 người dắt), nhìn ngang quay sang trái, nét sơn thủy mảnh như bản đồ, nền trắng phẳng. Tự chế: số xe, số ngựa, mui bạt (nguyên tác chỉ nói thương đoàn Giả gia ghé sơn trại, không tả xe).

### GT-MAP, NH-MAP-0…4, NH-RAO-1…2, NH-NOM, NH-VUON-CC (2026-12-14) — xong
Công trình gia tộc và nhà, kiểu 2, mỗi ảnh một công trình trên nền trắng. Prompt và danh sách nguyên tác / tự chế: `prompt-gia-toc-nha.md`.

### NH-RAO-1, NH-RAO-2 có cổng (2026-12-14) — xong
Dải rào đặt đè, thêm cổng hai cánh mở hé ở giữa. Bỏ hướng vẽ rào thẳng vào cảnh (người chơi chọn).

### Từ 2026-12-14: tạo ảnh bằng Antigravity (từ 2026-12-16 thay bằng Gemini web, Claude điều khiển Chrome — xem `art-jobs/README.md`)
Prompt mới nằm trong `art-jobs/<MÃ>.md` (xem `art-jobs/README.md`); ảnh gốc về `art-inbox/`. Đã xong: NH-VUON-CC (`nha/vuon.jpg`), GT-MAP-DOC (`maps/gia-toc-doc.jpg`).

### TT-*, SH-*, BD-* (2026-12-14)
Thú triều (3), sào huyệt (5), bản đồ khu vực (7). Prompt trong `art-jobs/`.
- Xong: TT-TRIEU, TT-BAO-DONG, TT-VUONG; SH-THACH-HAU, SH-DA-TRU, SH-SOI-GIO, SH-ANH-BAO, SH-LOI-QUAN. Tất cả cắt 960×480 webp ở `scenes/`, khai báo trong `sceneArt.ts`.
- Xong: BD-THUONG-DOI (`zones/thuong-doi.jpg`), `pos` 4 vùng Thương đội đo lại trên ảnh.
- Xong: BD-BAC-NGUYEN, BD-DONG-HAI, BD-NAM-CUONG, BD-TAM-XOA, BD-TAY-MAC, BD-TRUNG-CHAU (`zones/<khu>.jpg`), `pos` đo lại trên ảnh. Hết việc chờ.


### BD-*-2, DN-*, CN-*, NV-RIG-* (2026-12-15) — xong
Thám hiểm theo tuyến. Prompt trong `art-jobs/`.
- BD-THANH-MAO-2, BD-THUONG-DOI-2, BD-TAM-XOA-2, BD-NAM-CUONG-2, BD-TRUNG-CHAU-2, BD-BAC-NGUYEN-2, BD-DONG-HAI-2, BD-TAY-MAC-2: kiểu 2, 3:2, vẽ lại theo vị trí điểm–đường mới → `zones/<khu>.jpg`, đo lại `pos`.
- DN-TO-1, DN-TO-2: kiểu 2, 4:3, mỗi tờ lưới 4×2 ô 2:3 gộp 8 + 6 nền đường dọc (tiết kiệm quota) → cắt 480×720, tự trộn mép trên–dưới cho liền, `paths/<kind>.webp`, `pathArt.ts`.
- CN-TO-1, CN-TO-2: kiểu 1, 1:1, mỗi tờ lưới 3×3 gộp 9 + 8 chướng ngại (tiết kiệm quota), mỗi ô một điểm đỏ → cắt ra `obstacles/<id>.webp`, `obstacleArt.ts`.
- NV-RIG-LUNG, NV-RIG-NGANG: kiểu 1, tờ mảnh rời nhân vật chính (đầu, thân, tay trên / dưới, đùi / cẳng) → tách mảnh ghép vào `inkRig.tsx`.
- Xong 2026-12-15 (tạo trên Gemini web qua Chrome, lấy ảnh bằng nút Sao chép): 8 bản đồ (`zones/*.jpg`, cắt 4:3 → 3:2, che dấu ✦, đo lại `pos`), 17 chướng ngại (`obstacles/*.webp`, giấy trắng → trong suốt), 14 nền dọc (`paths/*.webp`, trộn mép trên–dưới; DN-TO-1 vẽ lại lần 2 vì lần đầu nhìn phối cảnh có trời), 20 mảnh nhân vật (`rig/back-*`, `rig/side-*`, khai báo `rigArt.ts`).
- Xong 2026-12-15 (Gemini web qua Chrome, nút Sao chép): NV-DANH-TO (6 dáng chiến đấu nhìn nghiêng → `fight/*.webp`, `fightArt.ts`, thay `rig/side-*` trong sân đấu); NV-THAM-HIEM (12 dáng thám hiểm nhìn sau lưng → `walk/*.webp`, `walkArt.ts`, thay InkRig trong màn lên đường; căn khung theo dải buộc tóc đỏ); DD-TO-1…4 (huy hiệu tròn địa điểm → `places/<id>.webp`, `placeArt.ts`, 58/60 vùng; bỏ `dh-dao-hoang` và `tm-phe-tich` vì Gemini vẽ hải đăng kiểu Tây / tượng Ai Cập — cần vẽ lại nếu muốn); DD-TO-5 (huy hiệu cho các điểm bấm: bản đồ thị trấn `st-*`, gia tộc `gt-*`, nhà `nha-*`, cột Hoạt động `act-*`); DD-NGA-RE (sương mù → `fork/suong-*.webp`; ô ngã rẽ nhìn từ trên đã bỏ); DD-NGA-TRUC (cảnh ngã rẽ nhìn ngang tầm mắt, 14 địa hình → `fork/<loại nền>.webp`, `forkArt.ts`).
- Xong 2026-12-22 (Gemini web qua Chrome, nút Sao chép): NV-DANH-TO-2 (12 dáng ra đòn nhìn nghiêng), NV-DANH-TO-3 (12 dáng nhìn sau lưng) → `fight/*.webp`, `fightArt.ts`; ảnh mẫu NV-DANH-TO. Tư thế tự chế theo kiểu hiệu ứng.
- Xong 2026-12-24 (Gemini web qua Chrome, nút Sao chép): HU-TO-1, HU-TO-2, HU-TO-3 (27 hiệu ứng chiêu, ảnh mẫu là tờ `fx/spells.webp`) → `fx/spells2.webp`, `skillMotif.ts`. Hình cụ thể tự chế, loại chiêu theo `skillForms.ts`.
- Xong 2026-12-24 (Gemini web qua Chrome, nút Sao chép): HU-TO-4 (9 hình ánh sáng) → `fx/light.webp`, `skillLight.ts`.
- Xong 2026-12-29 (Gemini web qua Chrome, nút Sao chép): HU-TO-5 (thân rồng, rắn, rết duỗi thẳng), HU-TO-6 (cánh, mình, cổ, chân hạc; mình chim; chân rồng), nền xanh lá để tách → `fx/xuong.webp`, `skillSerpent.ts`, `skillBird.ts`.
- Xong 2026-12-29 (Gemini web qua Chrome, nút Sao chép): HU-TO-7 (gấu, heo, trâu, ngựa, sói), HU-TO-8 (hổ, voi, rùa, cá sấu, cóc), HU-TO-9 (vượn lửa, báo, dơi, chuột, ong, kiến), nền xanh lá → `fx/thu.webp`, `skillBeast.ts`, `skillSwarm.ts`; HU-TO-10 (tay, vuốt, hàm), HU-TO-11 (18 binh khí), HU-TO-14 (giáp, cánh, vòng mây) → `fx/vat.webp`. HU-TO-12 bỏ (dây, gai vẽ bằng nét). HU-TO-13 (lửa, khói, mặt quỷ) còn chờ; khói nay vẽ bằng phép tính (`smoke.ts`), chỉ còn cần lửa và mặt quỷ.
- Xong 2026-12-29: HU-TO-15 (8 mặt quỷ trắng bệch, 3 bóng ma, nền đen, một lượt đạt ngay) → `fx/quy.webp`, cắt bằng `tools/cat-quy.py` (độ sáng làm độ đặc của khói, trong lòng mặt để đặc), dùng ở `src/art/skillGhost.ts`.
- Xong 2026-12-28 (Gemini web qua Chrome, nút Sao chép): NV-NGOI-NAM, NV-NGOI-NU (10 nhân vật chuẩn ngồi xếp bằng nhìn thẳng, mỗi tờ 5 người) → `fight/<vực>-<giới>/ngoi.webp` bằng `tools/cat-nhan-vat.py`, `fightArt("ngoi")`. Mỗi tờ một lượt là đạt: ảnh mẫu ghép hai dáng của từng người cho kết quả giữ đúng mặt và y phục.
- Xong 2026-12-29 (Gemini web qua Chrome, nút Sao chép): SDV-NEN (nền sân đấu võ nhìn ngang tầm mắt, mẫu là chỗ sân đấu cắt từ bản đồ gia tộc) → `arena/san-dau.webp`; SDV-HV (ba học viên × 6 thế, lưới 6×3 ở 16:9, mẫu là sáu thế của bộ chuẩn) → `arena/<người>/<thế>.webp`, `data/arenaArt.ts`. Cả hai một lượt là đạt.
- Xong 2026-12-30 (Gemini web qua Chrome, nút Sao chép): NV-THE-NC-NAM-1, NV-THE-NC-NAM-2, NV-THE-NC-NU-1, NV-THE-NC-NU-2 (12 dáng vẽ thêm cho khớp chiêu × nhìn nghiêng, nhìn từ sau lưng × nam, nữ Nam Cương; ảnh mẫu ghép 6 dáng có sẵn của chính nhân vật) → `fight/nam-cuong-<giới>/{,s-}<dáng>.webp` bằng `tools/cat-nhan-vat.py`, chỗ tay ở `data/fightTips.json`. Còn 8 nhân vật vực khác chưa vẽ (16 ảnh), đang mượn dáng cũ. Lưu ý khi vẽ tiếp: đừng viết "face is not visible" cho tờ sau lưng, Gemini để mặt trống ở dáng quay nửa người; máy chủ báo UNAVAILABLE hay "tool call limit" thì mở cuộc trò chuyện mới gửi lại.
