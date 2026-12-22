# Ghi công tài nguyên (Credits)

Mỗi khi đưa tài nguyên của người khác vào game, thêm một dòng vào bảng bên dưới **và** hiển thị nội dung này trong game (màn Nhân vật › Ghi công).
Không dùng tài nguyên có giấy phép "phi thương mại" (NC) nếu game có thể kiếm tiền sau này.

## Đang dùng

| Tài nguyên | Tác giả | Nguồn | Giấy phép | Dùng ở đâu |
|---|---|---|---|---|
| Toàn bộ art thủy mặc tạm (núi, nhân vật, yêu thú, hiệu ứng) | Tự vẽ bằng code | `src/art/ink.ts` | Thuộc dự án | Mọi màn |
| Phông Noto Serif | Google | fonts.google.com | SIL Open Font License | Tiêu đề, chữ trong combat |
| Phông Ma Shan Zheng | Ma Shan Zheng | fonts.google.com | SIL Open Font License | Chữ Hán trang trí |
| Phaser 4 | Phaser Studio | phaser.io | MIT | Engine combat |

## Mẫu dòng ghi công thường gặp

- **game-icons.net** (CC BY 3.0): `Icon "<tên>" by <tác giả>, https://game-icons.net, CC BY 3.0`
- **OpenGameArt** (CC0): không bắt buộc ghi công, nhưng nên ghi.
- **itch.io (LinXueLian, CC BY 4.0)**: `"<tên gói>" by LinXueLian, https://linxuelian.itch.io, CC BY 4.0`
- **CC BY-SA**: phải ghi công **và** phần đã chỉnh sửa từ tài nguyên đó cũng phải phát hành theo CC BY-SA.

## Lưu ý

- Không dùng hình từ manhua / ảnh bìa Cổ Chân Nhân, kể cả để AI "vẽ theo".
- Ảnh tạo bằng AI: ghi lại công cụ và mức độ chỉnh sửa tay để chứng minh phần sáng tạo của con người.
- Spine: dùng runtime Spine trong game thì người làm game phải có license Spine (Essential/Professional).

## Bổ sung

| Tài nguyên | Tác giả | Nguồn | Giấy phép | Dùng ở đâu |
|---|---|---|---|---|
| Tranh Cổ Sư ngồi thiền (`src/assets/art/tu-luyen.jpg`) | Do chủ dự án cung cấp | — | Chủ dự án tự xác nhận quyền sử dụng | Màn tu luyện |
| Bản đồ Ngũ Vực (`src/assets/art/ban-do-ngu-vuc.jpg`, bản 2026-12-09) | Chủ dự án tạo bằng Gemini theo prompt BD-NV v7 | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đã đổi cỡ 1248×832 → 1536×1024, không chỉnh tay | Màn chọn vực |
| Bản đồ vực Nam Cương (`src/assets/art/maps/nam-cuong.jpg`, bản 2026-12-09) | Chủ dự án tạo bằng Gemini theo prompt BD-NC v2 (đính kèm bản đồ cũ của game làm khung) | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đã đổi cỡ 1248×832 → 1536×1024, không chỉnh tay | Màn chọn thế lực |
| Bản đồ sơn trại (`src/assets/art/maps/son-trai-doc.jpg` 756×1344, `son-trai-ngang.jpg` 1344×756, bản 2026-12-10) | Chủ dự án tạo bằng Gemini theo prompt BD-ST v5 (sửa từ ảnh v4 của chính mình) | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đổi sang jpg, bản ngang đã xoá dấu lấp lánh của Gemini bằng một mảng mờ; bản ngang (2026-12-10) và bản dọc (2026-12-15) đã xoá đoàn xe vẽ sẵn (BD-ST-X, chỉ ghép phần góc trái dưới của ảnh sửa) |
| Thương đoàn có Bảo Đồng Thiềm (`src/assets/art/maps/thuong-doan.webp` 493×200, bản 2026-12-15, thay TD-01) | Chủ dự án tạo bằng Gemini theo prompt TD-02 (đính kèm TD-01 làm mẫu nét) | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đã tách nền trắng, cắt sát, đổi sang webp |
| Tranh thương đoàn vào sơn trại (`src/assets/art/events/ev-thuong-doan.webp` 560×560, 2026-12-15) | Chủ dự án tạo bằng Gemini theo prompt EV-TD | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đổi cỡ 2048 → 560, webp | Trang Thương đoàn |
| Bản đồ Gia tộc thêm Dược đường và cửa hầm Bí địa (`maps/gia-toc-ngang.jpg`, `gia-toc-doc.jpg`, 2026-12-15) và huy hiệu `places/gt-duoc-duong.webp`, `gt-bi-dia.webp` | Chủ dự án tạo bằng Gemini theo prompt GT-MAP-2, DD-TO-6 | — | Chủ dự án tự xác nhận quyền sử dụng; bản đồ: chỉ ghép hai vùng có công trình mới lên ảnh cũ (mép mềm); huy hiệu: cắt tròn 256×256 từ tờ lưới | Bản đồ Gia tộc |
| Tranh trong 9 công trình Gia tộc (`src/assets/art/clan/*.webp` 480×480, 2026-12-15) | Chủ dự án tạo bằng Gemini theo prompt GT-NOI-1 (tờ lưới 3×3, đính kèm EV-TD làm mẫu nét) | — | Chủ dự án tự xác nhận quyền sử dụng; cắt từng ô theo khung mực, đổi cỡ, webp; nhang, nến, khói Từ đường vẽ bằng code | Đại điện, Dược đường, Bí địa, Giảng đường, Sân đấu võ, Kho gia tộc |
| Bản đồ vực Trung Châu (`src/assets/art/maps/trung-chau.jpg`, bản mực 2026-12-09) | Chủ dự án tạo bằng Gemini theo prompt bản đồ MD v2 (đính kèm bản đồ cũ làm khung) | — | Chủ dự án tự xác nhận quyền sử dụng; xoá dấu Gemini, chuyển màu bằng `tools/inkify.py` (giữ 35% màu), đổi cỡ 1312×816 → 1536×1024 | Màn chọn thế lực |
| Bản mực các tranh 4 màn đầu (`maps/bac-nguyen|nam-cuong|dong-hai|tay-mac.jpg`, `ban-do-ngu-vuc.jpg`, `ngu-vuc/*.webp`, 2026-12-09) | Ảnh cũ của dự án (nguồn như các dòng gốc) | — | Chỉ chuyển màu bằng `tools/inkify.py` (giữ 35% màu, gamma 1.2), giữ cỡ và lớp trong suốt | Màn tạo nhân vật, chọn vực / thế lực, khai khiếu |
| Bản đồ Ngũ Vực bản chi tiết (`src/assets/art/ban-do-ngu-vuc.jpg`, BD-NV-HD, 2026-12-15) | Chủ dự án tạo bằng Gemini, sửa trên bản đồ Ngũ Vực cũ | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, cắt 4:3 → 3:2 (2336×1557), vá dấu sao Gemini ở góc | Bản đồ lớn, màn chọn vực |
| Ô tranh Ngũ Vực phóng nét (`src/assets/art/world-tiles/`, 317 ô webp, 2026-12-15) | Phóng ×4 từ `ban-do-ngu-vuc.jpg` bằng Real-ESRGAN (model x4plus, công cụ mã nguồn mở BSD-3-Clause, chạy trên máy), cắt ô 512 px hai tầng ×2, ×4 | — | Ảnh gốc như dòng trên; chỉ phóng / cắt, không vẽ thêm tay | Bản đồ lớn khi phóng sát |
| Nền tạo nhân vật (`src/assets/art/nen-tao-nhan-vat.jpg`, 2026-12-09) | Chủ dự án tạo bằng Gemini (tháp mái cong giữa núi sương, thuỷ mặc) | — | Chủ dự án tự xác nhận quyền sử dụng; xoá dấu Gemini, đổi cỡ 1376×768 → 1290×720 | Màn tạo nhân vật |
| Nền hang lễ khai khiếu (`src/assets/art/bien-hoa-nguyet-lan.jpg`, KK-03a, 2026-12-09) | Chủ dự án tạo bằng Gemini (hang ngầm tối, thảm sương lam hồng, linh tuyền, sông ngầm) | — | Chủ dự án tự xác nhận quyền sử dụng; xoá dấu Gemini, đổi cỡ 1377×768 → 1290×720 | Màn khai khiếu |
| Hoa nguyệt lan rời (`src/assets/art/nguyet-lan/hoa-1..6.webp`, KK-03b, 2026-12-09) | Chủ dự án tạo bằng Gemini (6 bông trên nền đen) | — | Chủ dự án tự xác nhận quyền sử dụng; xoá dấu Gemini, cắt từng bông, nền đen → trong suốt, cao 300px | Màn khai khiếu (code trồng biển hoa) |
| Bản đồ vực Tây Mạc (`src/assets/art/maps/tay-mac.jpg`, bản 2026-12-09) | Chủ dự án tạo bằng Gemini theo prompt BD-TM v2 (đính kèm bản đồ cũ của game làm khung) | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đã đổi cỡ 1248×832 → 1536×1024, không chỉnh tay | Màn chọn thế lực |
| Bản đồ vực Đông Hải (`src/assets/art/maps/dong-hai.jpg`, bản 2026-12-09) | Chủ dự án tạo bằng Gemini theo prompt BD-DH v2 (đính kèm bản đồ cũ của game làm khung) | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đã đổi cỡ 1248×832 → 1536×1024, không chỉnh tay | Màn chọn thế lực |
| Bản đồ vực Bắc Nguyên (`src/assets/art/maps/bac-nguyen.jpg`, bản 2026-12-09) | Chủ dự án tạo bằng Gemini theo prompt BD-BN v7 (đính kèm bản đồ cũ của game làm khung) | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh tạo bằng Gemini, đã đổi cỡ 1248×832 → 1536×1024, không chỉnh tay | Màn chọn thế lực |
| Biển hoa nguyệt lan (`src/assets/art/bien-hoa-nguyet-lan.jpg`) | Ảnh tạo bằng Gemini (KK-01, 2026-12-09), đổi cỡ 1290×720 jpg | — | Chủ dự án tự xác nhận quyền sử dụng | Lễ khai khiếu |
| Nền màn tiêu đề (`src/assets/art/nen-tieu-de.jpg`) | Chủ dự án tạo bằng Gemini theo prompt MD-TD v2 (2026-12-09) | — | Chủ dự án tự xác nhận quyền sử dụng; đã xoá dấu Gemini ở góc, đổi cỡ 1376×768 → 1290×720 | Màn tiêu đề |
| Nền màn tạo nhân vật (`src/assets/art/nen-tao-nhan-vat.jpg`) | Chủ dự án tạo bằng Gemini theo prompt TN-01 (2026-12-09) | — | Chủ dự án tự xác nhận quyền sử dụng; đã xoá dấu Gemini ở góc, đổi cỡ 1376×768 → 1290×720 | Màn tạo nhân vật |
| Cuộn giấy treo (`src/assets/art/ui/cuon-giay.webp`) | Chủ dự án tạo bằng Gemini theo prompt CG-01 v2 (2026-12-09) | — | Chủ dự án tự xác nhận quyền sử dụng; tách nền trắng, đổi cỡ một nửa | Cuộn giấy bản đồ vực, khung tạo nhân vật |
| Nhân vật bước vào biển hoa (`src/assets/art/char/di-nam.webp`, `di-nu.webp`) | Chủ dự án tạo bằng Gemini theo prompt NV-DI (2026-12-09) | — | Chủ dự án tự xác nhận quyền sử dụng; đã tách nền trắng (giữ alpha mềm), cắt sát, cao 360px, webp | Lễ khai khiếu |
| Khung bước ghép (`src/assets/art/char/di-nam-b1..b8.webp`, 2026-12-09) | Phái sinh từ `di-nam-1..4.webp` (Gemini, chủ dự án) | — | Thân trên: ảnh vung tay X (Gemini NV-DI-D, chủ dự án), khung 1, và Y dựng từ X (lật cẳng tay); phần chân của khung 1–4 và bản lật ngang, hoà mép 26px | Lễ khai khiếu |
| Chân dung Học đường gia lão (`src/assets/art/npc/hoc-duong-gia-lao.webp`, CD-01, 2026-12-10) | Chủ dự án tạo bằng Gemini theo prompt CD-01 | — | Chủ dự án tự xác nhận quyền sử dụng; đã tách nền trắng (độ đậm mực → độ trong), cắt sát, cao 520px, webp | Hộp thoại cảnh chính tuyến |
| Icon "Wolf howl", "Scroll unfurled" (Lorc) và "Cave entrance" (Delapouite) — ô Thú triều, Truyền thừa, Sào huyệt (`src/art/uiIcons.tsx`) | Lorc, Delapouite | https://game-icons.net | CC BY 3.0 | Ô hoạt động tab Thám hiểm |
| Bản đồ gia tộc và nhà (`src/assets/art/maps/gia-toc-ngang.jpg`, `nha-0..4.jpg`), hình nộm và hàng rào (`src/assets/art/nha/*.webp`), 2026-12-14 | Chủ dự án tạo bằng Gemini theo prompt GT-MAP, NH-MAP, NH-NOM, NH-RAO | — | Chủ dự án tự xác nhận quyền sử dụng; đã xoá dấu sao Gemini (chép mảng nền bên cạnh); hình nộm và hàng rào đã tách nền giấy, cắt sát, webp |
| Bản đồ gia tộc dọc (`src/assets/art/maps/gia-toc-doc.jpg`), cảnh vườn (`src/assets/art/nha/vuon.jpg`), 2026-12-14 | Chủ dự án tạo bằng Antigravity (Gemini) theo file việc GT-MAP-DOC, NH-VUON-CC | — | Chủ dự án tự xác nhận quyền sử dụng; chỉ đổi sang jpg, không chỉnh tay |
| Ảnh cảnh Thú triều, Sào huyệt (`src/assets/art/scenes/*.webp`), bản đồ 7 khu vực thám hiểm (`src/assets/art/zones/*.jpg`, trừ thanh-mao-son), 2026-12-14 | Chủ dự án tạo bằng Antigravity (Gemini) theo file việc TT-*, SH-*, BD-* | — | Chủ dự án tự xác nhận quyền sử dụng; ảnh cảnh cắt giữa về 2:1, 960×480 webp; bản đồ phóng lên 1536×1024 jpg; không chỉnh tay |
| Bản đồ 8 khu vực vẽ lại (`src/assets/art/zones/*.jpg`), chướng ngại (`obstacles/*.webp`), nền đường dọc (`paths/*.webp`), mảnh nhân vật (`rig/*.webp`), 2026-12-15 | Antigravity (BD-DONG-HAI-2, BD-BAC-NGUYEN-2) và Gemini web tài khoản chủ dự án theo file việc BD-*-2, CN-TO-*, DN-TO-*, NV-RIG-* | — | Chủ dự án tự xác nhận quyền sử dụng; bản đồ cắt 4:3 → 3:2 và che dấu sao Gemini; tờ chướng ngại / nền / nhân vật cắt từng ô, tách nền, trộn mép trên–dưới (nền dọc), webp |
| Dáng nhân vật chiến đấu (`src/assets/art/fight/*.webp`), dáng thám hiểm (`walk/*.webp`), huy hiệu địa điểm (`places/*.webp`), cảnh ngã rẽ 14 địa hình / sương (`fork/*.webp`), 2026-12-15 | Gemini web tài khoản chủ dự án theo file việc NV-DANH-TO, NV-THAM-HIEM, DD-TO-1…5, DD-NGA-RE, DD-NGA-TRUC (13 lượt tạo) | — | Chủ dự án tự xác nhận quyền sử dụng; cắt lưới từng ô, nền trắng → trong suốt, che dấu sao Gemini, dáng nhân vật cùng khung chân ở đáy; huy hiệu cắt tròn 256×256; webp |
| 24 dáng ra đòn trận Tự né đòn (`src/assets/art/fight/`: chem … tu, s-*), 2026-12-22 | Gemini web tài khoản chủ dự án theo file việc NV-DANH-TO-2, NV-DANH-TO-3 (2 lượt tạo) | — | Chủ dự án tự xác nhận quyền sử dụng; cắt lưới từng ô, nền trắng → trong suốt, che dấu sao Gemini, dáng nhân vật cùng khung chân ở đáy; huy hiệu cắt tròn 256×256; webp |
| Tranh ô địa danh bản đồ lớn (`src/assets/art/vien-dia/*.jpg`, 16 tranh), 2026-12-15 | Gemini web tài khoản chủ dự án theo file việc BD-VD-* | — | Chủ dự án tự xác nhận quyền sử dụng; cắt giữa 4:3 → 3:2, 1536×1024 jpg, che dấu sao Gemini (tô màu vành quanh) |

| Từ đường vẽ lại + 3 nén nhang (`src/assets/art/clan/tu-duong.jpg`, `nhang.png`, GT-TD-2), 2026-12-16 | Antigravity tạo 1 ảnh gộp 2 ô (16:9) | — | Chủ dự án tự xác nhận quyền sử dụng; cắt ô trái về 480×480 jpg (lư hương trên bàn thờ), cắt ô phải tách nền trắng → trong suốt 135×280 png |

| Tranh Tu luyện & Luyện hoá Cổ trùng mới (`src/assets/art/tu-luyen.jpg`, `luyen-hoa.jpg`, TL-LH-1), 2026-12-16 | Antigravity tạo 1 ảnh gộp 2 ô (16:9) | — | Chủ dự án tự xác nhận quyền sử dụng; cắt ô trái về 810×810 jpg (ngồi thiền, lòng bàn tay chừa trống đặt Không Khiếu động), cắt ô phải về 640×640 jpg (vận chân nguyên hai tay, khoảng giữa đặt con Cổ) |

| Vẽ lại 31 dã thú (`src/assets/art/beasts/*.png`), sự kiện gặp dã thú (`events/ev-da-thu.jpg`), tranh Tu luyện / Luyện hoá (`tu-luyen.jpg`, `luyen-hoa.jpg`), 2026-12-16 | Gemini web tài khoản chủ dự án theo file việc TH-TO-1…8 (tờ 2×2), SK-DA-THU, TL-LH-2, TL-LH-3 (11 lượt tạo) | — | Chủ dự án tự xác nhận quyền sử dụng; tờ thú cắt 4 ô, nền trắng → trong suốt (tách màu khỏi nền), cắt sát, cạnh dài 360 png (Ứng Minh lấp trắng trong thân); sự kiện 560×560 jpg; tu luyện 810, luyện hoá 640 jpg |
| Bản đồ khu vực 5 khu lớn mới (`src/assets/art/zones/thuong-gia-thanh.jpg`, `nghia-thien.jpg`, `thiet-gia-thanh.jpg`, `ho-tien.jpg`, `vuong-dinh.jpg`), 2026-12-16 | Gemini web tài khoản chủ dự án theo file việc BD-THUONG-THANH, BD-NGHIA-THIEN, BD-THIET-THANH, BD-HO-TIEN, BD-VUONG-DINH (5 lượt tạo, 16:9) | — | Chủ dự án tự xác nhận quyền sử dụng; cắt giữa về 3:2, 1536×1024 jpg |
| Cảnh sơn thủy động s09 "Đỉnh núi giữa biển mây" (`src/assets/art/s09.webm`, `s09-poster.jpg`), video xuất sẵn từ cảnh s09 | Leonxlnx (Copyright (c) 2026) | https://github.com/Leonxlnx/shanshui | MIT | Nền màn tiêu đề và lúc bế quan tu luyện; đã bỏ mã nguồn engine và các cảnh khác (2026-12-18) |
