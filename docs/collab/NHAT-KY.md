# Nhật ký bàn giao

Mới nhất ở dưới cùng. Mỗi phiên 1–3 dòng: đã làm gì, còn dở gì, bên kia cần biết gì.
Mẫu: `- 2026-12-08 [A] …`

- 2026-12-08 [A] Tạo `docs/collab/`, `.claude/agents/`, `.claude/skills/`. Test logic chuyển từ máy của [A] vào `tests/` (15 file, chạy `npm test`), bot cân bằng vào `tests/sim/` (`npm run sim -- <kv|tv|bv|fs|rf>`).
- 2026-12-08 [A] Gần đây đã làm: hợp luyện mô phỏng (`fusionSim`), luyện hoá chủ động (`refineSim`), Bạo Vương, suối linh, chân truyền ba trụ, màn tiêu đề và các bước tạo nhân vật toàn màn hình (`StepScreen.tsx`). Ảnh hiện có: nhân vật nam NV-01…06 (chưa có bộ nữ), 12 thú, 17 sự kiện, 2 dải vùng, 1 bản đồ khu vực (Thanh Mao Sơn), 5 bản đồ vực. Hình Cổ / vật liệu vẫn lấy từ Saga of Gu (chưa có giấy phép) — cần thay dần.
- 2026-12-09 [B] Người chơi chọn phong cách ảnh mới, đã ghi vào skill `prompt-anh-gemini` và agent `art-prompter`. Có ba kiểu: thủy mặc đen trắng có một điểm màu (nhân vật, thú, sự kiện), tranh lụa sơn thủy (dải nền, bản đồ), icon vẽ tay (Cổ, vật liệu). Ảnh cũ chưa làm lại. Lưu ý [A]: ảnh kiểu 1 có nền trắng, có thể lộ thành ô vuông trên nền giấy.
- 2026-12-09 [B] Người chơi chốt thêm: nhân vật chính kiểu 1 dùng màu nhấn đỏ (dải buộc tóc và đai lưng), ảnh cũ vẽ lại dần, sự kiện theo kiểu 1. Chỉ học kiểu vẽ, không bắt chước ảnh của game làm mẫu.
- 2026-12-09 [B] Skill `prompt-anh-gemini` có thêm bước tra nguyên tác trước khi viết prompt: tra Saga of Gu, tách chi tiết nguyên tác và tự chế, đưa chi tiết nguyên tác vào đoạn `Canon details`. Prompt NV-01 thử đang chờ người chơi chốt vết trăng khuyết và tuổi.
- 2026-12-09 [B] Người chơi chốt: nhân vật chính 15 tuổi, giữ tóc búi cao, không vẽ vết trăng khuyết. Prompt NV-01 bản thử đã sẵn sàng gửi Gemini.
- 2026-12-09 [B] Bản đồ Ngũ Vực v2 Gemini vẽ ra kiểu hoạt hình. Đã sửa khối kiểu 2 trong skill: sơn thủy chân thực, mực và màu nhạt; đặt phong cách lên đầu prompt; vực bích tả như hiện tượng khí quyển. Gửi người chơi prompt v3.
- 2026-12-09 [B] Ngũ Vực v3 đã đúng kiểu tranh. v4 sửa theo nguyên tác (trang Regional Walls): mỗi vực có vực bích riêng, chỗ hai vực giáp nhau có hai lớp; Đông Hải là lam thủy vực bích; bỏ Địa Uyên. Màu vực bích Trung Châu và Bắc Nguyên là tự chế, chờ người chơi chốt.
- 2026-12-09 [B] Soát Trung Châu trên bản đồ Ngũ Vực. Lưu ý [A]: `regionMaps.ts` và ảnh `maps/trung-chau.jpg` đặt Phi Hạc Sơn ở tây bắc, nhưng nguyên tác ghi là phía nam (chương 334). Ảnh đó cũng vẽ Thiên Đình lộ ra, trong khi nguyên tác nói Thiên Đình bị che giấu. Chưa sửa, chờ người chơi.
- 2026-12-09 [B] Người chơi chốt: bản đồ không vẽ Phi Hạc Sơn (đã bay vào Thiên Đình). Lưu ý [A]: Tiên Hạc Môn trong `factions.ts` và `regionMaps.ts` vẫn ghi trụ sở là Phi Hạc Sơn, lệch mốc thời gian, cần người chơi quyết. Năm bản đồ vực sẽ vẽ lại theo kiểu 2; khi đó cần chỉnh lại toạ độ cờ.
- 2026-12-09 [B] Người chơi duyệt bản đồ Ngũ Vực v7 (chưa đưa vào game). Đã gửi prompt bản đồ Nam Cương (BD-NC); bố cục theo các vị trí nguyên tác tra được, phần còn lại tự chế.
- 2026-12-09 [B] Đã thay `src/assets/art/ban-do-ngu-vuc.jpg` bằng bản v7 (kiểu 2, 1536×1024, không có chữ). Vùng chạm trong `WorldMapPicker.tsx` vẫn khớp, không sửa code.
- 2026-12-09 [B] Đã sửa `styles.css` (file nóng), chỉ khối bản đồ dòng 114–143, thêm `.step-screen.step-map { --step-w: 100% }`, và bỏ tô màu khi rê chuột ở `.map-hit` vì đã có hiệu ứng mới. File mới `src/screens/WorldMapFx.tsx`. Sửa nhỏ `WorldMapPicker.tsx` (khung cuộn, trạng thái rê chuột) và `RegionMapPicker.tsx` (cuộn ra giữa khi mở).
- 2026-12-09 [B] Hiệu ứng rê chuột trên Ngũ Vực vẽ lại bằng canvas 2D (`WorldMapFx.tsx`): bản cũ dùng bộ lọc SVG nhiễu cỡ lớn, Chrome thật không vẽ, chỉ Tây Mạc còn thấy. Nay chỉ có sương màu vực bích trôi chậm, mép tan dần, không hạt, không phóng, không làm tối khi rê chuột (theo người chơi). `HOTSPOTS` trong `WorldMapPicker.tsx` vẽ lại: năm vực chia kín bản đồ tới mép tranh, cạnh chung trùng nhau, bám vực bích trên tranh. Trên điện thoại, chạm vào vực thì giữ hiệu ứng. `styles.css` (file nóng) chỉ thêm 1 dòng `.map-frame > .map-fx`.
- 2026-12-09 [B] Người chơi bỏ hiệu ứng sương vì rê chuột qua lại giữa các vực rất chậm. Đã xoá `WorldMapFx.tsx` và trạng thái rê chuột trong `WorldMapPicker.tsx`; rê chuột chỉ còn tô nhạt màu vực bích (`.map-region:hover .map-hit` trong `styles.css`, như trước). Giữ ranh giới vực mới.
- 2026-12-09 [B] `HOTSPOTS` trong `WorldMapPicker.tsx` dò lại theo vành phần đất vẽ trên tranh (chỗ màu tan vào giấy), không kéo ra mép khung nữa; cạnh chung giữa các vực vẫn trùng nhau. Đã đối chiếu bằng ảnh chồng lưới 50px.
- 2026-12-09 [B] Vực trên Ngũ Vực vẽ bằng `<path>` bo tròn (cắt góc Chaikin, `ROUND`); phần tô khi rê chuột, làm tối và viền chọn lùi vào trong `INSET` = 16px ảnh gốc (lớp mới `.map-fill`), vùng bấm `.map-hit` giữ theo ranh giới. `styles.css`: chuyển luật hover / focus từ `.map-hit` sang `.map-fill`.
- 2026-12-09 [B] Người chơi muốn phần tô phủ kín tới vành đai: bỏ cắt góc Chaikin, thay bằng bo góc bán kính cố định `RADIUS` = 22; `INSET` = 5 chỉ ở cạnh giáp vực khác, cạnh trên mép tranh không lùi. Nam Cương mép trái kéo tới (0,760).
- 2026-12-09 [B] Ngũ Vực: ranh giới và lớp tô mép loang tách từ màu tranh bằng `tools/ngu-vuc-mask.mjs` (Edge chạy ngầm, canvas), sinh `src/screens/worldMapShapes.ts` + `src/assets/art/ngu-vuc/*.webp`. Đổi tranh thì chạy lại công cụ. `WorldMapPicker.tsx` bỏ HOTSPOTS / bo góc; tô khi rê chuột = ảnh mặt nạ + `mix-blend-mode: multiply` (tạm, chờ người chơi chọn kiểu). Bỏ viền trắng / quầng khi chọn, làm tối dùng mặt nạ loang. `styles.css`: thay `.map-fill/.map-glow/.map-edge` bằng `.map-tint`; `.map-hit` có nét trong suốt 8px lấp khe. `npm test` thỉnh thoảng lỗi 1/15 rồi tự qua, chưa bắt được file nào.
- 2026-12-09 [B] Ngũ Vực: bỏ hàng nút tên vực; rê chuột hiện tên vực ở trọng tâm vực (chỉ tên, không dòng phụ); màn cảm ứng hiện tên mờ sẵn. Bản đồ thu vừa trọn màn, mép tan vào nền (`.step-world` trong `styles.css`; `RegionSelect.tsx` thêm lớp `step-world` / `map-hint`). Người chơi chốt quy tắc **hình hoà vào nền, không viền** (QUYET-DINH, skill giao-dien): luật chung ở cuối `styles.css` cho `.map-frame, .flower-sea, .xstage`. Lưu ý [A]: `.phaser-host` (màn chiến đấu đang ẩn) vẫn còn viền, chưa đụng.
- 2026-12-09 [B] Tên vực Ngũ Vực: Tây Mạc – Trung Châu – Đông Hải cùng hàng ngang (độ cao tâm Trung Châu), mỗi tên ở giữa bề ngang vực tại hàng đó; Bắc Nguyên, Nam Cương ở trọng tâm vực (`LABEL_AT` trong `WorldMapPicker.tsx`, tính từ `worldMapShapes.ts`).
- 2026-12-09 [B] Nhờ [A]: `npm test` lỗi chập chờn (~1/3 lần chạy) ở `tests/util.test.ts`, hai ca "bom ném mở màn" và "E: Quang Lan trói chân" — có vẻ phụ thuộc ngẫu nhiên (chưa truyền `rand` cố định). [B] không sửa vì thuộc phần chiến đấu.
- 2026-12-09 [B] Bản đồ Nam Cương v1 Gemini vẽ khác hẳn bố cục cũ. Viết BD-NC v2 (`docs/collab/prompt-bd-nc-v2.md`): đính kèm ảnh cũ làm khung, giữ vị trí địa danh, bỏ chữ / la bàn / hiệu ứng phát sáng. Khi thay ảnh: giữ bản cũ để đọc toạ độ tên địa danh (ảnh mới không có chữ, cần vẽ tên bằng code).
- 2026-12-09 [B] Thay bản đồ Nam Cương bằng bản BD-NC v2 (người chơi duyệt), đổi cỡ 1536×1024. Ảnh cũ năm vực chép sang `docs/ref/ban-do-vuc-cu/` để đọc toạ độ tên. Tên địa danh vẽ bằng code: dữ liệu `src/data/regionLabels.ts` (63 tên Nam Cương, `big` = chữ to), lớp SVG `.region-labels` trong `RegionMapPicker.tsx` (vực chưa khai báo thì không vẽ). `styles.css`: thêm 3 dòng `.region-labels` sau `.region-map`. Dời nhẹ 5 tên để khỏi bị thẻ cờ thế lực che. Cờ thế lực giữ nguyên toạ độ, đã soát khớp ảnh mới. Viết prompt BD-BN / TM / TC / DH v2 (`docs/collab/prompt-bd-vuc-v2.md`); Trung Châu bỏ Thiên Đình và Phi Hạc Sơn theo QUYET-DINH.
- 2026-12-09 [B] Màn bản đồ vực: bản đồ ra giữa, thu vừa phần cao còn lại (`--map-rest` trong `.region-layout`, `styles.css`); bỏ nút Phóng to (`.region-map-bar`, `.zoomed`); bỏ bảng thông tin bên phải (`.region-side`): thông tin thế lực + nút Gia nhập nằm trong thẻ `.pin-card` ngay dưới cờ đang chọn (cờ ở nửa dưới thì thẻ lên trên). `RegionMapPicker.tsx` thêm prop `detail`; `RegionSelect.tsx` bỏ cột phải. Mô tả vực (`R.desc`) tạm không hiện.
- 2026-12-09 [B] Thẻ thế lực trên bản đồ vực đổi sang kiểu cuộn giấy Tuyên (người chơi chọn cách 1): `src/screens/FactionScroll.tsx` (mới) — hai trục gỗ, giấy trải xuống, triện đỏ chữ Hán của thế lực, nút Gia nhập nét mực kèm triện 入, bấm thì đóng dấu (700ms, bỏ qua khi giảm chuyển động) rồi mới chuyển bước. `factions.ts` thêm `FACTION_HAN` (chữ Hán tự chuyển; Cát 葛, Yến 燕, Hoa 華, Tích 席, Thiên Liên 天蓮 chờ chốt). Mô tả vực hiện thành dòng nhỏ dưới tên vực (`.region-desc`). `styles.css`: thay `.pin-card .faction-detail`/`.faction-detail` bằng nhóm `.faction-scroll`/`.fs-*`; `--map-rest` 215px (dọc 300px). Chuẩn hoá xuống dòng `styles.css` về CRLF (có lẫn LF do sửa trước đó).
- 2026-12-09 [B] Bản đồ vực: người chơi chọn thẻ kiểu mực loang (`LOOK = "muc"` trong `FactionScroll.tsx`; kiểu cuộn giấy còn giữ để so, chốt hẳn thì xoá). Quầng giấy phủ đều, mép tan bốn phía (`.ink .fs-*` trong `styles.css`). Chọn thế lực bằng rê chuột (rời cờ / thẻ 350ms thì ẩn; cảm ứng vẫn chạm), bỏ hàng nút chọn nhanh và CSS `.map-chips`. `.region-map-scroll` không cắt tràn trừ màn dọc; màn ngang thấp bỏ dòng mô tả, thẻ đứng cạnh cờ. Tách lại dòng `.map-name` / `.map-region:hover .map-name` bị dính.
- 2026-12-09 [B] Nút gia nhập trên thẻ thế lực: đang thử 3 kiểu (`FactionScroll.tsx`, `JoinLook`): triện son 入門 ở góc / chữ mực gạch nét cọ / thẻ tre treo. Hàng "Thử nút: 1 2 3" chỉ hiện khi `npm run dev` (nhớ trong localStorage `ccn-thu-nut`). Thay CSS `.fs-join` cũ (dải nền) bằng `.fs-join.trien/.but/.the`. Chốt xong: xoá hai kiểu còn lại, hàng thử và key localStorage.
- 2026-12-09 [B] Chốt nút gia nhập kiểu chữ mực gạch nét cọ; xoá kiểu triện / thẻ tre, hàng thử nút, key `ccn-thu-nut`, và kiểu thẻ cuộn giấy (CSS gộp thành một nhóm `.fs-*`, bỏ lớp `.ink`). Thay bản đồ Trung Châu, Tây Mạc, Đông Hải bằng bản v2 kiểu 2 (người chơi duyệt), thêm tên địa danh vào `regionLabels.ts` (Trung Châu bỏ Thiên Đình, Phi Hạc Sơn; Lạc Thiên Hà tạm giữ ở thác phía nam). Cờ thế lực giữ toạ độ, đã soát khớp. Mô tả vực tối đa 2 dòng (`.region-desc`), `--map-rest` 175px. Prompt BD-BN v3 vẽ mới theo nguyên tác (Saga of Gu), vị trí phần lớn tự đặt.
- 2026-12-09 [B] Bản đồ vực tối giản (`RegionMapPicker.tsx`, `styles.css`): địa danh lớn chữ mực nhạt luôn hiện, địa danh nhỏ ẩn và hiện dần khi chuột tới gần (`NEAR_R`). Cờ thế lực đổi thành triện son nhỏ khắc chữ Hán (`FACTION_HAN`), vòng mực loang lệch nhịp (`pin-ripple`, tắt khi giảm chuyển động); rê chuột chỉ hiện tên, bấm mới mở thẻ; thẻ đóng khi bấm ra ngoài / bấm lại triện / Esc; thẻ chọn phía (dưới / trên / phải / trái) ít tràn và ít che triện nhất. Bỏ CSS `.pin-tag`, `.pin-leader`, `.pin-flag`, `.pin-card.side`.
- 2026-12-09 [B] Soát ảnh Bắc Nguyên v4 lần đầu với Saga of Gu. Đúng: đồng cỏ mênh mông, băng nguyên cực bắc, đại doanh. Sai: hồ chưa hình trăng khuyết, Khô Mộc Sơn quá nhỏ, cảnh quá gần, sông thiếu vật trôi, thiếu vực bích mép nam, lệch phong cách. Ghi lời sửa gửi tiếp trong `prompt-bd-vuc-v2.md`; chưa thay ảnh vào game.
- 2026-12-09 [B] Bắc Nguyên v4 sửa vẫn lệch phong cách với 4 vực (người chơi nhận xét). Nguyên nhân: 4 vực kia có ảnh đính kèm, Bắc Nguyên chỉ có chữ. Viết BD-BN v5: đính kèm `maps/tay-mac.jpg` làm mẫu phong cách, nội dung theo nguyên tác (hồ trăng khuyết, Khô Mộc Sơn to bằng núi, Nghịch Lưu Hà có vật trôi, vực bích mép nam). `prompt-bd-vuc-v2.md` dọn chỉ còn prompt này.
- 2026-12-09 [B] BD-BN v5 Gemini bỏ qua ảnh mẫu phong cách. Viết v6: gửi 2 ảnh (ảnh 1 bố cục = bản minh hoạ người chơi ưng, ảnh 2 = `maps/tay-mac.jpg` phong cách), Gemini vẽ lại ảnh 1 theo ảnh 2.
- 2026-12-09 [B] Người chơi không dùng ảnh minh hoạ màu nước làm khung (trẻ con). Viết BD-BN v7: đính kèm bản đồ Bắc Nguyên cũ làm khung, vẽ lại kiểu 2, thay chỗ sai nguyên tác bằng đồng cỏ, thêm Khô Mộc Sơn.

### 2026-12-09 [B] Bản đồ Bắc Nguyên kiểu 2 vào game
- Ảnh BD-BN v7 (Gemini) đổi cỡ 1536×1024, đè `src/assets/art/maps/bac-nguyen.jpg`; ghi CREDITS; ART-PROMPTS → xong.
- `regionMaps.ts`: dời triện hac → [1030,265] (đại doanh trên ảnh mới), ma → [400,330], dong-phuong → [600,640] (ma, dong-phuong vẫn tạm đặt).
- `regionLabels.ts`: thêm nhãn bac-nguyen (11 lớn, 29 nhỏ); bỏ tên chỗ đã xoá khỏi ảnh và Vương Đình (trùng triện Hắc tộc); Khô Mộc Sơn dời về cây chết.
- Lệch nhỏ so với prompt: hồ trên chưa rõ hình trăng khuyết, cây Khô Mộc chưa to bằng núi, mép nam còn dãy núi, sông không có vật trôi. Chờ người chơi quyết có vẽ lại không.
- tsc sạch, npm test 15/15, chụp 1366×768 và 390×844 không lỗi console.
- 2026-12-09 [B] Người chơi chốt bỏ Vương Đình khỏi bản đồ Bắc Nguyên. Bỏ luôn nhãn Nghịch Lưu Hà: theo sagaofgu đó là bí cảnh (ải thứ ba của đường sống, sau Đãng Hồn Sơn, Lạc Phách Cốc), chỉ lộ ra quanh Tuyết Sơn phúc địa (ch.1271), sau bị Phương Nguyên thu vào tiên khiếu (ch.1285–1292); không phải sông chảy ngang đồng cỏ. Sông trên ảnh giữ, không tên.
- 2026-12-09 [B] Soát tên địa danh 5 bản đồ vực với sagaofgu (locations.json + 13 trang). Đa số khớp; danh sách chỗ chưa chắc đã gửi người chơi chốt (Huyết Hồ, Cự Hắc Vân, Lạc Phách Cốc, Hồ Tiên Phúc Địa, Nhánh Sông Thời Gian, Ngư Nhân Vương Đình, Long Lân Hải Vực, 5 tên không nguồn ở TM/DH, chính sách tên phúc địa/bí cảnh, triện tạm đặt). Chưa sửa code.
- 2026-12-09 [B] UI 4 màn đầu (người chơi chọn): `.screen-head` gạch chân bằng nét cọ (`--brush-line` trong `:root`), "1/4" thay bằng `StepDots` (4 chấm mực, bước hiện tại là triện son; Ngũ Vực bỏ nét cọ như trước bỏ viền); nút quay lại cao 44px. Nền `.title-screen/.step-screen`: `::before` tối nhẹ ở mép, `::after` sương trôi 40s trên tranh núi (tắt khi giảm chuyển động, ẩn ở Ngũ Vực). `.btn-primary` trong 4 màn đầu thành vệt cọ mực (`--brush-blob`, rê chuột / focus chuyển son). Màn loading trong `index.html` (`#boot`, chữ 蠱 mực thấm), `main.tsx` cho tan khi `document.fonts.ready`. Lưu ý: ảnh biển hoa nguyệt lan lệch nguyên tác (nguyên tác ở hang ngầm, ch. 4) — prompt KK-01 chờ người chơi tạo ảnh.
- 2026-12-09 [B] KK-01 vào game (`bien-hoa-nguyet-lan.jpg`, hang ngầm theo nguyên tác ch. 4). `styles.css` khối `.flower-sea`: bỏ nền đêm và quầng tím `::after`, cánh rơi lam / hồng không phát sáng, vòng bước chân thành gợn mực, số bước chữ mực. Sprite pixel người đi bộ còn lệch phong cách: prompt NV-DI nam / nữ (kiểu 1) chờ người chơi tạo ảnh.
- 2026-12-09 [B] Khai khiếu: biển hoa phủ trọn màn (`.flower-sea` fixed), tiêu đề / số bước / thẻ nổi trên tranh; nhân vật xuất phát trên thẻ (`WALK_START` 22%, `HORIZON` 45% trong `Awakening.tsx`). Màn chờ giữa mọi bước tạo nhân vật (người chơi yêu cầu): `src/screens/Veil.tsx` (`useVeil`, chờ ảnh màn mới giải mã, tối thiểu 900ms, tối đa 4s), `App.tsx` mọi `setStep` đi qua `go()`, `RegionSelect` thêm prop `veiled` (Ngũ Vực ↔ vực). Lớp `#boot` trong `index.html` đổi thành `.boot` để dùng chung.
- 2026-12-09 [B] NV-DI nam / nữ vào game (`char/di-nam.webp`, `di-nu.webp`, khai báo `WALK_IN_ART` trong `charArt.ts`), thay sprite pixel ở lễ khai khiếu; lật ngang xen kẽ mỗi bước + nhún 3px (`walker-stride`). `sprites/walker-*.png` không còn dùng nhưng `tools/gen-sprites.mjs` vẫn sinh ra, chưa xoá. Người chơi chốt: `WALK_START` 22%, màn chờ tối thiểu 0,9s / tối đa 4s.
- 2026-12-09 [B] Nút tạm "Xoá save" (DEV, góc trái dưới, `App.tsx` `restart()`: xoá cả lúc rời trang để MainScreen không ghi lại). Bản đồ vực phủ kín màn (`.step-map > .region-layout` fixed, cuộn hai chiều, `RegionMapPicker` cuộn ra giữa và tới cờ cả hai chiều; bỏ `--map-rest`). Khai khiếu: ảnh nằm trong `.sea-stage` (cover theo tỉ lệ ảnh), nhân vật đặt theo toạ độ ảnh trên đường mòn đo được, phối cảnh thật (đầu chạm chân trời, `SCALE_AT_50`), dáng đi vẽ bằng rAF (trượt liền, nhún, đung đưa) thay cho lật ảnh. Prompt TD-01 / TN-01 cho nền màn tiêu đề và tạo nhân vật.
- 2026-12-09 [B] TD-01, TN-01 vào game (`nen-tieu-de.jpg`, `nen-tao-nhan-vat.jpg`, đã xoá dấu Gemini): `StepScreen` thêm prop `bg`/`bgPos` (lớp `.scene-bg`, thêm vào luật mép tan cuối `styles.css`), màn tiêu đề bỏ tranh núi code, màn rộng dời khối chữ sang phải (`translate: 22vw`). Người chơi chốt **khu vực chọn không cuộn**: Ngũ Vực thu vừa trọn ở mọi hướng màn (bỏ cuộn ngang màn dọc, bỏ effect cuộn trong `WorldMapPicker`); bản đồ vực do `RegionMapPicker` tính cỡ: rộng hết bề ngang nếu dải có cờ (± `PIN_PAD` 90px) lọt chiều cao, không thì thu vừa dải cờ; trời / biển trống tràn ra ngoài; thẻ chọn phía trong phần thấy được; màn dọc thẻ nằm dưới bản đồ. Mô tả vực ẩn khi mở thẻ.
- 2026-12-09 [B] Người chơi không ưng màn chọn vực hai cột, chọn **tranh phủ màn + cuộn giấy**. `RegionMapPicker` viết lại:
  - tranh phủ kín màn; độ phóng giảm khi cần để mọi triện lọt vùng an toàn (trừ tiêu đề `HEAD_H` 64, cuộn giấy `SCROLL_W` 356px màn ngang / `SCROLL_H` 42% màn dọc, lề `PIN_PAD` 56);
  - triện dời ra ngoài `.map-frame`;
  - cuộn giấy `.region-scroll` (hai trục gỗ mực) chứa mô tả vực + danh sách thế lực; chọn thì hiện `FactionScroll` kèm nút "← Các thế lực";
  - tên triện luôn hiện (chữ mực, quầng giấy), ẩn trên tranh nhỏ (màn dọc, màn ngang ≤520px);
  - bỏ `.pin-card`, `.region-note`, `--map-top`; `overflow: clip` để trình duyệt không tự cuộn lệch tranh.
- 2026-12-09 [B] NV-DI-B nam vào game (`char/di-nam-1..4.webp`, cắt chung một khung, bỏ `di-nam.webp`). `WALK_IN_ART` thành mảng khung; `Awakening.tsx` đổi khung theo pha bước (4 khung / 2 bước): khung đang hiện giữ đậm, khung kế hiện dần đè lên, để không nhấp nháy. Nữ vẫn một ảnh, chờ NV-DI-B nữ.
- 2026-12-09 [B] Người chơi muốn **thấy trọn bản đồ vực**: `RegionMapPicker` bỏ phủ màn / `PIN_PAD` / `offset()`; bản đồ thu vừa trọn trong phần dưới tiêu đề (`HEAD_H` 64), trừ cột cuộn giấy (`SCROLL_W` 356, màn ngang) hoặc 42% đáy (màn dọc), đặt giữa phần đó. Cuộn giấy giữ nguyên.
- 2026-12-09 [B] Cuộn giấy bản đồ vực: rê chuột / tập trung một thế lực trong danh sách thì triện trên bản đồ nổi lên (`.faction-pin.lit`: phóng 1.5, quầng son, tên hiện cả trên tranh nhỏ). Prompt CG-01 (nền cuộn giấy, cắt 9 ô) chờ người chơi tạo ảnh.
- 2026-12-09 [B] CG-01 v1 (Gemini) bị loại vì nhìn hiện đại (kiểu ảnh chụp, trục sơn mài). Script tách nền + xoá dấu Gemini đã thử được (lật góc đối xứng). Prompt v2 vẽ tay kiểu 2, viền lụa bồi, đang chờ ảnh. Chưa đổi CSS cuộn giấy.
- 2026-12-09 [B] CG-01 v2 vào game (`ui/cuon-giay.webp`, 298×572, nửa cỡ gốc). `styles.css`: `.rs-body` và `.step-create .card:not(.soft)` dùng `border-image` cắt 9 ô (106 50 112 44, hiện 64%), bỏ nền gradient / trục CSS. Màn tạo nhân vật: đoạn dẫn truyện bỏ khung viền đứt thành chữ nghiêng trên tranh; nút Nam / Nữ đang chọn thành triện son. Người chơi chốt giữ màu ảnh.
- 2026-12-09 [B] Người chơi chốt tông u tối cho tranh (QUYET-DINH). Prompt chung + ghi chú 10 ảnh trong `docs/collab/prompt-u-toi.md` (đính kèm ảnh cũ để giữ toạ độ). Chưa đổi code; khi có ảnh sẽ đổi chữ 4 màn đầu sang ngà.
- 2026-12-09 [B] Người chơi thấy tông u tối quá tối, đưa tham khảo Vạn Kiếp Tu Tiên (bản đồ nét mực vẽ tay, gần đơn sắc). Viết lại `prompt-u-toi.md` thành MD-* (mực chủ đạo, màu loang nhẹ, nền giấy sáng; 2 prompt chung: bản đồ / tranh nền); sửa QUYET-DINH và ART-PROMPTS. Chưa đổi code.
- 2026-12-09 [B] Nền tiêu đề vẽ bằng code: `TitleScreen.tsx` thêm `TitleInk` (SVG): 5 lớp núi mực đậm dần (tất định, mép loang `feTurbulence`), sương trôi giữa các lớp, trăng son mờ, dải đèn sơn trại trên sườn Thanh Mao Sơn (ch. 1). Bỏ dùng `nen-tieu-de.jpg` (file còn giữ, không còn import). CSS `.title-ink` (sương trôi 28s, đèn chập chờn, tắt khi giảm chuyển động; không mép tan).
- 2026-12-09 [B] Người chơi muốn giữ ảnh Gemini cho nền tiêu đề: gỡ `TitleInk` (SVG) khỏi `TitleScreen.tsx` và CSS `.title-ink`, trở lại `nen-tieu-de.jpg`. Prompt MD-TD v2 (thuỷ mặc tả ý, vẽ mới, không đính kèm ảnh) trong `prompt-u-toi.md`.
- 2026-12-09 [B] MD-TD v2 vào game (`nen-tieu-de.jpg`, xoá dấu sao Gemini bằng tính ngược lớp phủ + lấp viền; `objectPosition` 28% để màn dọc thấy núi chính). Người chơi ưng prompt này: viết lại `prompt-u-toi.md` — phong cách chung = Style của MD-TD v2; MD-TN, MD-KK vẽ mới (KK phải đo lại đường mòn); bản đồ đính kèm ảnh cũ.
- 2026-12-09 [B] MD-TC lần 1 (Gemini) bỏ trống nhiều địa danh: prompt bản đồ v2 trong `prompt-u-toi.md` (Style bản đồ riêng, bỏ "Generous empty paper", vẽ kín; danh sách 12 địa danh Trung Châu theo ảnh cũ). Chưa thay ảnh.
- 2026-12-09 [B] Bản đồ Trung Châu mực vào game: Gemini (prompt bản đồ v2, đủ địa danh nhưng nhiều màu) → `tools/unstar.py` → `tools/inkify.py` 0.35 / 1.2 → 1536×1024. Chồng ảnh cũ: khớp, triện / nhãn đúng chỗ. Hai script xử lý ảnh đưa vào `tools/` (cần Pillow + numpy).
- 2026-12-09 [B] Người chơi chốt cách làm mực: chuyển màu toàn bộ tranh 4 màn đầu còn lại bằng `tools/inkify.py` 0.35 / 1.2 (4 bản đồ vực, Ngũ Vực + 5 lớp tô giữ alpha, nền tạo nhân vật, biển hoa nguyệt lan). Không đổi cỡ → ghim, vùng hover, đường mòn khai khiếu giữ nguyên toạ độ. MD-TN / MD-KK / bản đồ khác không cần vẽ lại bằng Gemini nữa.
- 2026-12-09 [B] Font + màu theo tranh mực: `--serif` = Spectral (Google Fonts, có tiếng Việt; thay Noto Serif, giữ làm dự phòng), các màn mở đầu (`.step-screen`) dùng serif toàn bộ. Bảng màu `:root` lấy mẫu từ ảnh MD: giấy #f3ecdb, mực #17150f, son #ad4336 (nhạt hơn), ngọc #4d6a5c, vàng #8c7236, muted #6e695e; theme-color + manifest + màn boot đổi theo. Màu mã cứng rải trong `styles.css` (vd #b8382a) chưa đổi.
- 2026-12-09 [B] Đổi hết mã màu cứng cũ sang bảng màu mới trong `src` (22 file: css, ink.ts, CombatScene, data màu lưu phái / cảnh giới / vực…) và `tools/gen-sprites.mjs`: #b8382a→#ad4336, #1c1a17→#17150f, #efe6d2→#f3ecdb, #2f6f5e→#4d6a5c, #a87a12→#8c7236, #776f62→#6e695e (kể cả dạng rgba / 0x). Nền tạo nhân vật thay bằng ảnh Gemini tháp mái cong của người chơi (xoá dấu sao, 1290×720, `bgPos` 50% 50%).
- 2026-12-09 [B] Nền biển hoa (khai khiếu) thay bằng ảnh Gemini của người chơi (xoá dấu sao, 1290×720). Đo lại đường mòn trong `Awakening.tsx`: HORIZON_Y 0.545, PATH_NEAR_X 0.528, PATH_FAR_X 0.537 (cũ 0.547 / 0.515 / 0.534). Đã xem nhân vật đi giữa đường mòn ở bước 0 và 13.
- 2026-12-09 [B] Sửa thanh cuộn chớp lên khi bấm "Gia nhập": dấu đỏ `.fs-stamp` phóng từ 2.2 lần làm `.rs-body` (overflow auto) tràn ~0.1s. Thêm `.rs-body:has(.fs-stamp) { overflow: hidden; }` trong `styles.css`.
- 2026-12-09 [B] Nhân vật đi ở khai khiếu: bỏ hoà khung (gây bóng mờ hai dáng chồng nhau), đổi sang cắt khung dứt khoát; các khung nạp sẵn xếp chồng nên không chớp (`Awakening.tsx`). Gợi ý cho người chơi: 8 khung / chu kỳ để mượt hơn.
- 2026-12-09 [B] Bước đi 8 khung: 4 ảnh NV-DI-C Gemini người chơi gửi chỉ lặp lại 2 dáng cũ (đo đáy hai bàn chân: nhóm A 1/2/18/19, nhóm B 3/4/16/17), không dùng. Thay bằng `di-nam-1..4-lat.webp`: lật ngang riêng phần chân (từ y 222, hoà 28px, trục = giữa thân đo được), giữ thân + dải tóc. `WALK_IN_ART.nam` = 1, 2, 3-lat, 4-lat, 1-lat, 2-lat, 3, 4 (bước phải → co trái → bước trái → co phải). Đo trong game: đổi khung ~75ms, đủ vòng 0→7.
- 2026-12-09 [B] Tay giật khi đi 8 khung (thân trên A,A,B,B,A,A,B,B đổi 4 lần / chu kỳ): ghép sẵn `char/di-nam-b1..b8.webp` = thân trên chung của khung 1 (y < 232, hoà tới 258) + chân của 1, 2, 3-lật, 4-lật, 1-lật, 2-lật, 3, 4. Bỏ `di-nam-?-lat.webp`; `di-nam-1..4.webp` giữ làm nguồn, không còn import. Tay chỉ đung đưa theo nhịp lắc người trong `Awakening.tsx`.
- 2026-12-09 [B] Trang thử bước đi `walk-test.html` + `src/debug/walkTest.ts` (chỉ dev, không vào build): chạy WALK_IN_ART tại chỗ cùng công thức pha / nhún / lắc của Awakening, nút dừng, tua khung, chỉnh nhịp bước, nền biển hoa, dải 8 khung. Xoá viền mờ quanh `di-nam-b1..b8` (≈20k điểm alpha 1–8 sót từ lúc tách nền). Prompt NV-DI-D (2 dáng vung tay) trong `prompt-khai-khieu.md`.
- 2026-12-09 [B] NV-DI-D: ảnh X (tay trái ảnh ra trước) đạt; ảnh Y Gemini gần như dáng gốc (đo + xem) → Y dựng từ X: lật cẳng tay hai bên qua trục giữa thân (|x−cx|>40–52, y 132–248), giữ thân + dải tóc. Ghép lại `di-nam-b1..b8`: thân trên X, X, giữa, giữa, Y, Y, giữa, giữa trên chân 1, 2, 3-lật, 4-lật, 1-lật, 2-lật, 3, 4. Y tạm: đuôi đai lưng hơi lem, chờ người chơi tạo lại Y.
- 2026-12-09 [B] Bỏ nhún / lắc bằng code khi đi (`Awakening.tsx`, `walkTest.ts`): transform chỉ còn `translate(-50%, -100%)`. Dừng thì pha chỉ tiến tới thế đứng kế (trước đây lùi về thế gần nhất → chân bước ngược) và chốt hẳn khi còn < 0.02 (trước đây kẹt ở khung trước thế đứng). Đo trong game: không lần đổi khung nào lùi, dừng ở khung 1. Giữ `walker-breath` (thở 0.8% khi đứng yên).
- 2026-12-09 [B] Khai khiếu hết khựng: bỏ hẹn giờ tăng bước (trễ → người tới bước kế phải đứng chờ), vòng rAF tự đẩy `pos` và `setSteps` khi qua bước; `stepDelay` nhận vị trí liên tục nên 6 bước cuối chậm dần đều (không nhảy nấc 120ms). Bỏ `walker-breath`. Đo trong game: 17 bước / 7,2s, 0 lần đứng khựng, 0 lần tốc độ nhảy. `util.test.ts` chập chờn (1/6 lần: "bom ném mở màn", "E: Quang Lan trói chân") — có từ trước, không liên quan.
- 2026-12-09 [B] KK-03 vào game: nền hang `bien-hoa-nguyet-lan.jpg` (Gemini, không hoa) + 6 bông `nguyet-lan/hoa-1..6.webp` (cắt từ tấm nền đen, khoá đen → alpha). `src/art/flowerSea.ts`: `plantFlowers` (thuần, hạt giống cố định) trồng ~7500 bông theo phối cảnh, mép xa / hai bên nhạt dần; hoa xa vẽ một lần (canvas `.far`), hoa gần + dọc đường đi (~600) vẽ lại mỗi khung: lay gió, ngả khi người lội qua, bông gần hơn chân người vẽ lên canvas `.front` che chân. `Awakening.tsx`: HORIZON_Y 0.455, PATH_NEAR_X 0.5, PATH_FAR_X 0.545, thêm PERSON_H 0.75 (đứng bờ cao nhìn xuống). CSS nền tối cho màn khai khiếu (chữ, chấm bước, số bước, gợn chân màu giấy; nền màn #0b0c0e). Test `tests/sea.test.ts`. Đo: máy tính 60 khung/giây ổn định; điện thoại 390×844 hiển thị đúng (chưa đo tốc độ máy thật).

### [A] Biển hoa khai khiếu: thưa hơn, thật hơn
- `src/art/flowerSea.ts`: `SEA.spacing` 0.5 → 0.7 (thưa hơn); cỡ bông dao động `SEA.size` [0.6, 1.3] (trước 0.75–1.25); mỗi bông một sắc (`FLOWER_TONES`: 40% gốc, 20% lam hơn, 20% hồng hơn, 20% tối hơn; ảnh phủ sẵn qua `toneSprites`, không tốn thêm mỗi khung); `hazeOver` phủ sương lam lên hoa xa (đậm .7 ở chân trời, hết ở chỗ người dừng). Tất cả là số tự đặt (Game:), chờ người chơi chốt.
- `Awakening.tsx`: tải ảnh gốc → `toneSprites` → vẽ; `tests/sea.test.ts`: ngưỡng "bông quá nhỏ" lấy theo `SEA.size[0]`.
- Bỏ nhóm bông tối theo yêu cầu: sắc còn 50% gốc, 25% lam hơn, 25% hồng hơn.
- Nhân vật to hơn 20% (`PERSON_H` 0.75 → 0.9, Awakening.tsx), hoa nhỏ đi ~15% (`SEA.heightOfPerson` 0.42 → 0.3) cho khớp khung hình. Số tự đặt.

### [A+B] 2026-12-10 Bản đồ khu vực dạng icon (bước 1)
- Người chơi đổi mốc truyện sang **theo nguyên tác** (QUYET-DINH): các chỗ làm theo mốc "sau nguyên tác" (Phi Hạc Sơn trên Ngũ Vực…) cần soát lại, hỏi trước khi sửa.
- Thám hiểm: bỏ sơ đồ ghim + danh sách vùng nhiều chữ, thay bằng `ZoneWalkMap` (icon mực `art/zoneIcons.ts`, đường nối `data/zoneLinks.ts`; Thanh Mao Sơn vẽ theo đường mòn trong tranh, khu khác nối hình sao từ vùng đầu). Logic thuần `game/zoneWalk.ts` (`planWalk` → hoạt ảnh → `commitWalk`). Bỏ `selectZone` (không còn ai gọi), export `clone` (progression) và `log` (explore).
- Save: thêm `visitedZones` (types / newProgress / save `??= [p.exploreZone]`).
- Số tự đặt chờ chốt: `WALK_STAMINA_PER` 10, `WALK_SEC_PER` 2.4s, `WALK_MIN_SEC` 0.6s, `ROAD_EVENT_CHANCE` 8% / 15% / 22% mỗi đoạn. Biến cố dọc đường = một lượt thám hiểm (trừ "yên bình") ở vùng vừa tới, không tốn thêm thể lực lượt.
- Bước tiếp theo đã chốt: cảnh chính tuyến chương I trên bản đồ (chân dung + 1–2 câu thoại), sự kiện dạng thẻ hình + nút biểu tượng, tranh cho các khu còn lại.

### [A+B] 2026-12-10 Cảnh chính tuyến trên bản đồ (bước 2) + rút gọn thương đội
- Người chơi chốt số đi đường của bước 1 (`WALK_STAMINA_PER` 10, `WALK_SEC_PER` 2.4s, `ROAD_EVENT_CHANCE` 8/15/22%).
- `data/mainScenes.ts`: cảnh chương I (11 bước), 1–3 lời, mỗi lời ≤ 2 câu, lời thoại tự viết (Game:) theo lời dẫn cũ; người nói "Học đường gia lão" (Cổ Nguyệt) / "Trưởng lão học đường" (phe khác) / "Ta". Chưa có chân dung NPC → ấn chữ 老.
- `game/mainQuest.ts`: `currentScene`, `questZone`, `markSceneSeen`. Save: `MainQuestState.seen?` (types / newProgress `seen: false` / save `??= false`); `claimMainStep` tạo state mới nên tự về chưa xem.
- `QuestMarker.tsx` trên bản đồ: 話 (cảnh mới) / 賞 (đủ mục tiêu, chạm nhận thưởng, chữ thưởng bay lên); chưa ở vùng đó thì chạm = đi tới, tới nơi tự mở cảnh. `SceneDialog.tsx` (`<dialog>` showModal, chữ hiện dần, lời cuối có mục tiêu + nút tới tab). `MainQuestCard`: đoạn văn → nút "Xem cảnh" (bước có cảnh); export `GO`.
- Thương đội trong tab Thám hiểm: bỏ đoạn mô tả (chuyển vào `title`), chỉ còn nút ngắn dưới bản đồ.
- Test `tests/scene.test.ts`. Còn: chân dung gia lão (prompt Gemini), biến cố nguyên tác chương I (tửu trùng, thương đoàn…) chờ người chơi chốt.


### [A+B] 2026-12-10 Biến cố nguyên tác chương I, thẻ sự kiện, tab Thám hiểm một màn hình
- `mainScenes.ts`: thêm lời `tms: true` (Phương Chính giáp đẳng / Phương Nguyên bính đẳng, chặn cửa học đường, tin Tửu Trùng, thương đoàn Giả gia, Giả Kim Sinh mất tích, Phương Nguyên lách vào khe đá). Người chơi là người chứng kiến (tự đặt), chỉ hiện ở Thanh Mao Sơn; phe khác vẫn còn lời thường.
- Prompt CD-01 (Học đường gia lão, kiểu 1, điểm đỏ ở dây thẻ ngọc) trong `prompt-chan-dung.md`; dáng người tự chế vì nguyên tác không tả. Trạng thái: chờ.
- `ExploreEventCard.tsx`: hình lớn + tên đè lên, chip chỉ số, nút ấn chữ (`CHOICE_GLYPH` trong `exploreArt.ts`, tự đặt).
- `ExploreActs.tsx`: 4 ô 潮 / 隊 / 巢 / 傳 mở thẻ tương ứng. Chưa có huy hiệu báo thú triều / tổ đội đang chạy.
- `ExploreTab.tsx`: bản đồ lên đầu, cảnh đi bộ thu thành ô nhỏ ở góc ít vùng nhất, bỏ các đoạn giải thích / danh sách vùng; tỉ lệ rơi gói trong `<details>`. Desktop ≥1024px: 2 cột (`.xgrid` / `.xside`), 1280×800 và 1920×1030 vừa một màn hình. Mobile có sự kiện vẫn phải cuộn xuống thẻ sự kiện.
- Thanh cuộn ngang: lớp người đi cỡ 0×0, dịch bằng đơn vị `cqw/cqh` (`.zmap` có `container-type: size`). Khu chưa có tranh bản đồ: nền sơn thủy vẽ bằng code, mờ 35%.
- CSS mồ côi đã xoá: `.zone-map/node/list/row…`, `.event-kicker`, `.event-choices*`, `.event-hero*`.

### [A+B] 2026-12-10 Chấm báo, ô cảnh góc, icon thay chữ, gợi ý, chân dung gia lão
- `game/exploreHints.ts` (hàm thuần): `exploreHint` trả một gợi ý ưu tiên nhất (sự kiện → trọng thương → đang bận → hết thể lực → khí huyết thấp → chân nguyên cạn → cảnh / thưởng chính tuyến → vùng mờ → lên đường → bật tự đi). Ngưỡng tự đặt: `HINT_LOW_HP` 50%, `HINT_LOW_ESSENCE` 20%. `actAlerts`: thú triều đang báo động / công, đang trong tổ, có sào huyệt gần / đang dở, truyền thừa riêng tới giờ hoặc truyền thừa chung đang mở hợp cảnh giới.
- `art/uiIcons.tsx`: bộ icon nét mực tự vẽ 24×24 (`UiIcon`), thay chữ Hán trên ô hoạt động, nút tự đi / túi, dấu cảnh / thưởng, nút lựa chọn sự kiện (`CHOICE_GLYPH` → `CHOICE_ICON`); dòng chỉ số đầu trang thành icon + số + thanh mảnh (tên ở title + chữ ẩn); mức nguy = số khiên; khoá cảnh giới = ổ khoá + số. Người chơi đang xem bảng so sánh với game-icons / Lucide / Tabler / Phosphor — nếu chọn thư viện thì chỉ đổi phần vẽ bên trong `UiIcon`, tên icon giữ nguyên.
- Ô cảnh góc: cỡ theo bề ngang bản đồ bằng `@container` (hệ số .46 / .6 / .8 / 1 của khung 320×200), chạm để phóng to ×1,7; nằm dưới các vùng để tên vùng luôn đọc được.
- CD-01 vào game: `data/npcArt.ts`, `SceneDialog` dùng ảnh khi người nói có chân dung.
- Người chơi chốt: giữ bộ icon tự vẽ; riêng ô Thú triều / Sào huyệt / Truyền thừa dùng game-icons.net (Wolf howl, Scroll unfurled — Lorc; Cave entrance — Delapouite; CC BY 3.0, đã ghi công trong CREDITS.md). Dữ liệu path nhúng thẳng trong `GAME_ICONS` (`art/uiIcons.tsx`), không thêm gói npm.

## 2026-12-10 — Bản đồ sơn trại thay thanh tab [A]
- Thanh tab (cột trái máy tính / thanh đáy điện thoại) bỏ; màn chính là **bản đồ sơn trại phủ màn hình** (`src/screens/main/NavMap.tsx`, dữ liệu `src/data/navMap.ts`). Bấm một nơi → phóng vào nơi đó (0,42s) rồi vào trang; thanh đáy có nút "圖 Bản đồ" để quay lại. Tôn trọng giảm chuyển động.
- Khung tự đổi dọc 9:16 / ngang 16:9 theo chỗ trống (container query), mỗi nơi có hai bộ toạ độ. Gán nơi cho tab là tự chế (người chơi chọn "Sơn trại gia tộc").
- Nền đang vẽ tạm bằng SVG; chờ ảnh Gemini BD-ST-D / BD-ST-N (ART-PROMPTS.md). Có ảnh thì đặt lại toạ độ điểm.
- Không thêm trường save. `.xmap-card .zmap-wrap` trừ 470px thay 410px (vì có thanh đáy trên máy tính).
- (cùng ngày) Gom còn 4 nơi theo người chơi: Thám hiểm; **Gia tộc** (Nhiệm vụ, Cẩm nang); **Nhà** (Nhân vật, Tu luyện, Cổ trùng); Giao dịch. Nơi nhiều trang có thanh chọn trang con, nhớ trang con mở gần nhất (chỉ trong phiên, không lưu save). Prompt BD-ST viết lại cho 4 nơi.
- (cùng ngày) Ảnh bản đồ sơn trại BD-ST v5 đã vào game: `maps/son-trai-doc.jpg` (dọc) và `son-trai-ngang.jpg` (ngang, đã xoá dấu Gemini). Đặt lại toạ độ 4 điểm theo ảnh; ảnh có sẵn đường đi nên bỏ đường mòn vẽ tạm; nhãn tên nơi có nền giấy mờ cho dễ đọc. Người chơi gửi 3 ảnh, dùng ảnh dọc + ảnh ngang tối màu; bản ngang sáng màu không dùng.
- Thanh điều hướng (nơi đang ở + nút Bản đồ) chuyển từ đáy lên **trên cùng, trên header** theo yêu cầu.
- Thanh điều hướng chuyển xuống **dưới activity bar** (người chơi đổi ý).
- Bản đồ phủ kín vùng nội dung (kiểu cover, căn giữa, mép tan nhẹ); phóng tối đa 1,2 lần so với vừa khít (`--nmap-max-zoom`) để không cắt mất điểm ở máy tính bảng dọc / điện thoại xoay ngang (hai cỡ này còn dải giấy mỏng hai bên). Tên gia tộc đặt ngoài khung ảnh.
- Điểm bấm: tâm ấn (không phải cả cụm ấn + tên) đặt đúng toạ độ; đo lại toạ độ theo tâm công trình trong ảnh.
- Dời ấn Gia tộc vào giữa sân khu nghị sự đường, ấn Giao dịch sang khu sạp chợ (người chơi báo lệch / sai).
- Ấn Gia tộc đặt ngay cửa chính điện (cửa bên trong sân), theo người chơi.
- Ấn chữ Hán trên bản đồ thay bằng icon tròn nhỏ (uiIcons: mountain, clan = cờ tộc, home, scale = cái cân); bỏ dòng mô tả nơi (trường `place` bỏ khỏi NAV_SPOTS); Thám hiểm dời lên đường núi phía trên chòi canh.
- Icon Gia tộc đổi thành chính điện hai tầng mái cong (người chơi chọn); Nhà giữ ngôi nhà.
- Icon trên bản đồ to hơn: 36–48px (trước 30–40px), hình bên trong 66%.
- Tên địa điểm trên bản đồ to hơn: 16–20px (trước 14–17px).
- DEV: thêm ô "Thêm vật liệu" (gõ tên lọc trong 449 vật liệu: vật liệu rơi + vật liệu phổ, nhập số lượng, bấm Thêm) trong mục Tài nguyên.
- nav-mini đảo vị trí: nút "圖 Bản đồ" bên trái, nơi đang ở bên phải.
- Bản đồ: rê chuột không còn phóng to icon (làm icon nhích lệch), thay bằng sáng nền + viền mờ; bỏ tô đỏ nơi vừa rời khi quay về bản đồ (bỏ prop `tab` / aria-current của NavMap).
- Chuyển cảnh nhanh hơn: phóng vào nơi 0,24s (trước 0,42s), vào trang 0,22s (trước 0,38s), về bản đồ 0,24s (trước 0,4s).
- Bản đồ sơn trại: đoàn ngựa thương đoàn đi dọc tường trái lên núi trong lúc thương đoàn ghé (20 phút đầu mỗi giờ). Vị trí tính từ thời gian đã ở lại (`src/game/caravanTrip.ts`, hàm thuần theo `now`), đường đi `CARAVAN_PATH` trong `src/data/navMap.ts`. Tự đặt: tới rìa khi còn 5% thời gian (`CARAVAN_EXIT_AT = 0.95`), hiện dần 2% đầu, mờ dần 8% cuối. Hình tạm SVG mực (`CaravanSprite`), chờ ảnh Gemini BD-ST-X (xoá đoàn xe vẽ sẵn) và TD-01 (sprite). Test: `tests/caravanTrip.test.ts`.
- Thương đoàn: đưa ảnh TD-01 (`thuong-doan.webp`, thay hình tạm SVG) và bản đồ ngang đã xoá đoàn xe (ghép góc trái dưới lên ảnh cũ để giữ phần đã khử watermark). Bản đồ dọc còn đoàn xe vẽ sẵn, chờ ảnh BD-ST-X dọc. Cỡ đoàn ngựa: 15% khung dọc, 9% khung ngang. DEV: mục "Thương đoàn trên bản đồ" → Chạy thử (đi hết đường trong 40 giây, `debugCaravan` trong `debugState.ts`, chỉ đổi hình, không đổi lịch/hàng).
- Thương đoàn trên bản đồ (sửa theo người chơi, thay dòng trên về đường đi): đi lối TRONG thành, không đi liên tục mà dừng ở 6 trạm (ngoài cổng → bãi chợ → giữa phố → đầu dốc → chòi canh → rời trại), dữ liệu `CARAVAN_LEGS` trong `navMap.ts`; 19 phút chia đều 5 mốc (~3 phút 48 giây), mỗi mốc đi một khúc trong 8 giây cuối (`CARAVAN_MOVE_MS`, tự đặt). Vị trí cập nhật theo khung hình nên không giật. Đoàn ngựa là nút có nhãn "Thương đoàn", viền trắng, bấm vào mở Giao dịch → Thương đoàn. Tách nền lại `thuong-doan.webp` cho đặc hơn. DEV chạy thử: mỗi khúc đi 4 giây.
- Giao dịch tách ba nơi theo người chơi: **Giao dịch** chỉ còn Chợ; **Đấu giá** có điểm riêng cạnh chợ (icon `gavel`, vị trí tự đặt); **Thương đoàn** là nơi riêng, vào bằng xe ngựa (`CARAVAN_PLACE` trong `navMap.ts`, không có điểm cố định) hoặc nút "Xem Thương đoàn" ở popup cách tìm. Bỏ `TradeSub` và tham số thứ hai của `goTo` (nay là `goTo("dau-gia")`, `goTo("thuong-doan")`). Trạm bãi chợ bản dọc dời sang (49, 75.5) để nhãn Giao dịch không che xe.
- Thương đoàn ra tới rìa bản đồ đúng phút 20 (bỏ `CARAVAN_EXIT_AT`): 5 mốc × 4 phút.
- 2026-12-13 [A] Giảm chữ phần [A] (xem BANG-VIEC). Thành phần chung ở `src/screens/main/Help.tsx`: `HelpTip id` (nút ?, chữ trong `data/helpTexts.ts`, hỗ trợ `{biến}` qua `vars`), `FirstScene id` (cảnh lần đầu, mỗi lúc một cảnh, lưu `p.seenHelp`), `Stat` / `Countdown` (chip), `Coach` (hướng dẫn tương tác; trò chơi phải tạm dừng khi đang chạy). Lớp CSS chip là `.chip-row` / `.stat-chip` — `.stat-row` đã có người dùng (header, CharacterTab) nên KHÔNG dùng lại. Icon mới: `clock`, `flag`, `peak`.
- 2026-12-13 [A] Sửa hai lỗi nhỏ ảnh hưởng mọi màn: `.scene-in` đổi `both` → `backwards` (hoạt ảnh giữ transform làm modal `position: fixed` trong tab không phủ cả màn, header lộ ra trên nền tối); `SceneDialog` chạm để hiện hết chữ bị nhịp chữ kéo lùi → nay giữ giá trị lớn hơn. Số đếm chữ (390×844, trước → sau): ba cột Tam Vương 181/125/128 → 26/22/21; Thú triều 368 → 170 (còn lại là bảng chiến công + bảng đổi); Sào huyệt 107 → 35; Truyền thừa 162 → 64; Cổ trùng 644 → 291; Luyện hoá chủ động 91 → 20.
- 2026-12-13 [A] Nhà ở: bỏ "ở tạm học đường"; ai cũng có nhà nhỏ cấp sẵn (`STARTER_HOUSE` trong `game/home.ts`, house = 0, chứa 30), chỉ chứa đồ, dựng được hàng rào. Bỏ `hasStorage` / `inDorm` / `DORM_*` (ExploreTab nút "Cất" luôn bật). Không đổi save. Test `tests/home.test.ts`.
- 2026-12-13 [A] Hình nhỏ cạnh tên món đồ: `GoodThumb` (chạm mở popup cách tìm) ở Chợ, Bán cho chợ, Đấu giá, Hàng ký gửi, Thương đoàn (dùng chung hàng chợ), popup cách tìm (hình to), Túi, Nhà (cất / lấy), nhiệm vụ giao đồ. Nguồn: `public/art/{items,materials,gu}/<id>.webp` → Saga of Gu → ấn mực. Bỏ CSS `.inv-glyph` (không còn dùng). Danh sách icon cần vẽ ở `ART-PROMPTS.md`.
- 2026-12-13 [A] Tự đánh xem diễn biến: "Chiến đấu" / "Thu phục" (dã thú khi thám hiểm) và "Giao chiến" (sào huyệt) không tổng kết ngay nữa mà mở `ManualBattle` với `auto` — trận y như mô phỏng tự động (`createBattle(..., manual = false)`), diễn mỗi lượt 0,6 giây, có nút "Xem kết quả ngay". `eventBattle(p, choice)` trong `game/explore.ts` cho biết lựa chọn nào dẫn tới trận. Test `tests/autofight.test.ts`.
- 2026-12-14 [A] Đổ thạch giai đoạn 1: `data/doThach.ts` (quầy, tỉ lệ, hằng số), `game/doThach.ts` (mua / mở / mài / bán cho chủ quán, hàm thuần), save `rocks` + `denOffer`, `DoThachCard.tsx` ở Thương đoàn (khi thương đoàn ghé) và ở Cổ trùng (khi còn đá chưa mở / đang có giá trả). Thêm Cổ `mudskin-toad` (Nê Bì Thiềm, nhị chuyển, 500◆, chưa có tác dụng) và vật phẩm `dat-vang` (Đất vàng, thức ăn của nó, bán ở chợ). Kỳ vọng mỗi viên: 51% / 59% / 51% giá mua. Test `tests/dothach.test.ts`.
- 2026-12-14 [A] Khách điếm thành nơi riêng trên bản đồ (`navMap.ts` spot "khach-diem", `InnCard.tsx`, icon `inn`); Nhà có nút Nghỉ ngơi ×1,5 (`home.ts`: `restAtHome`, `HOME_REST_MULT`; save `home.rest`); bỏ phòng trọ (save cũ đang thuê phòng trọ thì xoá lượt thuê). Test `tests/rest.test.ts`.
- 2026-12-14 [A] Tự hấp thu nguyên thạch khi bế quan: mặc định tắt (`newProgress`, save rất cũ thiếu trường), thêm HelpTip "tu-hap-thu" ở `CultivationTab.tsx`. Test thêm trong `help.test.ts`.

### [B] Prompt ảnh gia tộc và nhà (GT-, NH-)
- Viết `docs/collab/prompt-gia-toc-nha.md` (13 prompt kiểu 2), dòng `chờ` trong ART-PROMPTS. Đã tra nguyên tác trang Gu Yue Village / Gu Yue Clan: lâu các 5 tầng mái cong nhọn + quảng trường, nhà tre xanh thẫm, học đường + ký túc xá. Bảng nhiệm vụ, sân đấu, kho, hình nộm, vườn, rào bậc 0–1 là tự chế.
- Thêm NH-00 (nhà nhỏ ban đầu) và NH-04 (trúc lâu ba tầng) vào `prompt-gia-toc-nha.md`; cả hai tự chế.
- Gia tộc đổi từ 5 ảnh rời GT-01…05 sang một bản đồ chung GT-MAP (ngang + dọc, phong cách BD-ST v5, 5 điểm bấm như navMap). Chưa làm code điểm bấm, chờ ảnh.
- Nhà đổi sang bản đồ chung NH-MAP-0…4 (mỗi bậc một ảnh, tạo bằng Gemini sửa ảnh bậc trước; hình nộm từ bậc 2, vườn 4 luống bậc 3, 6 luống bậc 4). Hàng rào là dải ảnh đặt đè NH-RAO-1/2 lên mảng đất trống 1/6 dưới. Chưa làm code.
- Thêm 2 ảnh cận cảnh khi bấm trên bản đồ nhà: NH-NOM-CC (hình nộm), NH-VUON-CC (6 luống đất trống để game đặt cây lên). Tự chế.
- Người chơi chốt: hình nộm = Thảo Nhân Cổ (gu.ts), có sẵn từ đầu, không theo bậc nhà. `FEATURE_LEVEL["bu-nhin"]` 2 → 0, đổi tên hiển thị "Bù nhìn cỏ" → "Thảo Nhân Cổ" (home.ts, HomeCard.tsx, comment killerMoves.ts), test home thêm 1 dòng. Prompt NH-MAP-0 có Thảo Nhân Cổ (người cỏ, theo ch.22), NH-MAP-2 bỏ phần thêm hình nộm, NH-NOM-CC vẽ lại.
- Đổi lại: hình nộm không phải Cổ, chỉ là hình nộm gỗ đơn giản, có từ đầu. Tên hiển thị "Hình nộm". Trên bản đồ là ảnh đặt đè NH-NOM (như hàng rào); 5 cảnh nhà chừa mảng đất trái; bỏ NH-NOM-CC.

### [A+B] Bản đồ con Gia tộc và Nhà (2026-12-14)
- Ảnh: `maps/gia-toc-ngang.jpg`, `maps/nha-0..4.jpg`, `nha/hinh-nom.webp`, `nha/rao-tre.webp`, `nha/rao-tre-thuong.webp` (xoá sao, tách nền giấy).
- `navMap.ts`: `CLAN_MAP` (5 điểm: Học đường → Cẩm nang, Bảng nhiệm vụ → Nhiệm vụ; Đại điện, Sân đấu võ, Kho "chưa mở"), `homeMap(house, garden)` (Nhà → Nhân vật/Tu luyện/Cổ trùng, Hình nộm, Vườn khi đã mở, Hàng rào), `subSpotOf`. Thêm trang `nha-nom`, `nha-vuon`, `nha-rao` vào nơi Nhà.
- `PlaceMap.tsx` (mới): bản đồ con; gia tộc kéo ngang trên điện thoại, nhà vừa khung; hình nộm và hàng rào đặt đè theo bậc rào.
- `MainScreen.tsx`: chọn Gia tộc / Nhà mở bản đồ con; bấm tên nơi trên thanh điều hướng để quay lại bản đồ con; thanh trang con chỉ hiện các trang cùng công trình.
- `HomeCard.tsx`: tách `HomePart` (rào / hình nộm / vườn) khỏi thẻ Nhà ở trang Nhân vật.
- Chưa có: ảnh cận cảnh vườn NH-VUON-CC, bản dọc GT-MAP.
- Hàng rào tự nhiên hơn: chân rào tan dần vào đất của cảnh (bỏ mảng đất cắt cứng), tre bớt tươi (rào tre 15%, thương xanh 20%), rào nâng lên 97.5% để không bị viền mờ khung che.
- Prompt vẽ rào thẳng vào cảnh: NH-MAP-k-R1 (sửa từ ảnh chưa rào), NH-MAP-k-R2 (sửa từ R1, giữ đường rào). 10 ảnh. Có ảnh thì đổi code: ảnh nền chọn theo [bậc nhà][bậc rào], bỏ lớp rào đặt đè.
- Người chơi bỏ hướng vẽ rào vào cảnh, giữ dải rào đặt đè và thêm cổng: viết lại prompt NH-RAO-1/2 (cổng hai cánh mở hé, rào thương xanh có xà ngang nặng).
- Thay ảnh rào có cổng (NH-RAO-1/2): xoá sao, tách nền, chân rào tan vào đất. Điểm bấm Hàng rào dời sang (78%, 87%) để không che cổng. Bản đồ nhà trên khung hẹp to hơn khung 35% (mở ở giữa, kéo ngang được).

### [B] Chuyển tạo ảnh sang Antigravity (2026-12-14)
- Thêm `art-jobs/` (README hướng dẫn Antigravity + file việc NH-VUON-CC, GT-MAP-DOC), `art-inbox/` vào .gitignore. Sửa skill prompt-anh-gemini (bước 2–3, 7) ở cả `claude-config/` và `.claude/`, mô tả agent art-prompter. Ghi QUYET-DINH.
- Thêm `tools/agy-chat.sh`: giao việc cho agent Antigravity IDE (`antigravity-ide chat -m agent`) rồi tự bấm Enter bằng osascript. Cách chạy được: bật app, Cmd+L mở khung agent, dán, Enter (`antigravity-ide chat` không điền vào khung agent). Cần quyền Accessibility.
- Antigravity đã tạo xong NH-VUON-CC và GT-MAP-DOC (tự đổi trạng thái `đã tạo`; mình chuyển `xong`).
- `navMap.ts`: `CLAN_MAP_TALL` (ảnh dọc, cùng 5 công trình, vị trí đo lại), `GARDEN_ART`, `GARDEN_BEDS` (6 luống, mở theo thứ tự hàng trước rồi hàng sau). `PlaceMap.tsx`: màn đứng dùng ảnh gia tộc dọc (thay cho kéo ngang). `HomeCard.tsx`: trang Vườn hiện cảnh vườn, mỗi luống ghi cây đang trồng / trống / khoá (luống quá `plotCount`).

### [A] Thám hiểm theo ngã rẽ (2026-12-14)
- `game/exploreForks.ts` (mới): rút sẵn 2 bước, mỗi bước 2–3 lối (`FORK_SIZE`, `FORK_AHEAD`); `scoutSight` (Cổ có `util.scout` đã luyện hoá: nhị chuyển 1 bước, tam chuyển trở lên 2); `autoForkIndex` theo `FORK_SCORE` + `FORK_BEAST_SCORE` (tránh −10 / đánh +10). Mọi số là tự chế.
- `explore.ts`: tách `rollEventId` (cùng trọng số cũ) để rút trước; `exploreTurn` dùng nó khi không có `forceId`. Chọn bừa vẫn ra đúng phân bố cũ.
- `progression.ts`: tắt tự đi thì đi hết một lượt là đứng ở ngã rẽ (`atFork`), chờ `chooseFork`; bật tự đi thì tự chọn lối. Save: `exploreForks` (null), `exploreMode` ("tranh").
- Giao diện: `ExploreTab` tách hai màn — chọn vùng (bản đồ không còn ô cảnh góc) và đang thám hiểm (cảnh to, thẻ lối lật / sương trôi, hàng "Bước sau", nút Tránh chiến / Tìm thú, ‹ Rút về). `ExploreStage` đứng lại ở ngã rẽ, vẽ ba vệt đường + chữ 岔.
- Còn thiếu: chưa có Cổ điều tra nhị chuyển nào lấy được trong game (Cổ có tác dụng trinh sát đều từ tam chuyển). Ứng viên nguyên tác: Địa Thính Nhĩ Thảo (nhị chuyển).
- Thêm **Địa Thính Nhĩ Thảo** (`earth-communication-ear-grass`, nhị chuyển, Cổ điều tra thấy 1 bước): ăn rễ nhân sâm (vật liệu — `takeForUse` / `usableCount` trong `home.ts` nay lấy được vật liệu khi id không phải vật phẩm), bán ở chợ làng 450 ◆ (tự chế; nguyên tác Phương Nguyên lấy trong động truyền thừa, ch. 128). Test trong `forks.test.ts`.

### [B] Ảnh thú triều, sào huyệt, bản đồ khu vực (2026-12-14)
- File việc: TT-BAO-DONG, TT-TRIEU, TT-VUONG (giữ), SH-THACH-HAU, SH-DA-TRU, SH-LOI-QUAN (giữ), SH-ANH-BAO, SH-SOI-GIO (kiểu 1, 2:1); BD-THUONG-DOI, BD-TAM-XOA, BD-NAM-CUONG, BD-TRUNG-CHAU, BD-BAC-NGUYEN, BD-DONG-HAI, BD-TAY-MAC (kiểu 2, 3:2).
- TT-VUONG, SH-LOI-QUAN giữ lại: nguyên tác Lôi Quan Lang vảy xanh lam, lông vàng — trái kiểu 1, chờ người chơi chốt.


### 2026-12-14 — [A] Màn bản đồ thám hiểm toàn màn
- Thanh trên thu gọn (2 hàng) nằm đè lên bản đồ; bản đồ phủ kín, giữ chuột kéo / vuốt để di, mở ra tự canh vùng đang đứng.
- Nhân vật trên bản đồ thành quân cờ tròn (khung đầu), đứng yên đậu góc trên trái vùng.
- Bỏ đường mòn đen; trỏ chuột / focus vào vùng nào thì hiện đường son tới đó (đi thì vẫn vẽ đường son).
- Bỏ ô gợi ý trên bản đồ; 4 nút Thú triều / Tổ đội / Sào huyệt / Truyền thừa gom vào nút "事 Hoạt động"; đi khu khác, cất đồ, tỉ lệ rơi gom vào ngăn "Khu khác".
- File: ExploreTab.tsx, ExploreActs.tsx, ZoneWalkMap.tsx, MainScreen.tsx, styles.css. Không đổi save.

### 2026-12-14 — [A] Hoạt ảnh trận đấu
- `BattleStage.tsx` (mới): sân diễn trong hộp thoại trận (ManualBattle, cả tự đánh lẫn tự thao tác). Mỗi sự kiện: bên đánh lao tới, bên trúng rung + loé đỏ, né thì lùi; số sát thương / "Bạo kích" / "Né" / trạng thái bay lên; sát chiêu loang mực + tên chiêu; bỏ chạy; kết trận ngã xuống + chữ 勝 / 敗 / 走 / 和.
- Sự kiện xếp hàng diễn ~0,5 s mỗi cái, dồn nhiều thì 0,22 s. Nhật ký chữ giữ lại, thu thấp hơn. Không đổi save.
- Bản đồ thám hiểm: hiện lại cảnh báo vì sao chưa đi được (trọng thương ~N phút, đang bế quan / luyện hoá, hết thể lực, khí huyết / chân nguyên thấp); chạm vùng không đi được thì lý do hiện ở góc trên trái (trước đây nằm dưới đáy bản đồ, bị thanh dưới che); nút đi khu khác bị khoá có title ghi lý do.
- Cảnh báo trên bản đồ: bỏ dòng trùng (chạm vùng khi đang trọng thương / thiếu thể lực thì chỉ rung cảnh báo); lý do khác (cần N chuyển…) hiện 3,5 s rồi tự ẩn. Hiệu ứng: trượt vào, viền son nhịp, rung + loé hồng khi chạm vùng bị chặn (tắt khi giảm chuyển động).
- Sửa: khung thông báo trên bản đồ hiện thanh cuộn khi cảnh báo trượt / rung (tràn ngang) — chừa lề, ẩn tràn ngang và thanh cuộn.
- Màn đang thám hiểm: thông báo nhặt được / mất gì chuyển ra giữa màn (chữ 17px, khung nền, viền màu tốt / xấu, bật lên), hiện 4 s thay vì nhãn nhỏ ở mép phải 3,2 s; một hàng: nhãn tên sự kiện (nền xanh / đỏ / xám) + câu đầy đủ, không cắt chữ. Đã soát khung 390×844: bản đồ, Khu khác, Hoạt động, ngã rẽ, trận đấu — không vỡ, không cuộn trang, không lỗi console.
- 2026-12-14 [A] Chọn bản mệnh Cổ chuyển vào game: bỏ bước Học đường lúc tạo nhân vật (`App.tsx`, `Academy.tsx` → `main/ClanVault.tsx`), Kho gia tộc trên bản đồ Gia tộc đã mở (trang `kho-gia-toc`), bong bóng chỉ đường trên bản đồ sơn trại và bản đồ Gia tộc khi chưa có bản mệnh, hàm thuần `claimVital` (`guSystem.ts`), hằng `VITAL_START_FOOD`. Cổ trùng không còn kho riêng, chỉ có nút tới Kho gia tộc. Test `tests/vault.test.ts`.
- 2026-12-14 [A] Kho gia tộc khoá + cống hiến + lệnh bài đặc cách: `data/clanVault.ts` (nguyên tác + hằng số), `game/contrib.ts` (cộng cống hiến, ban lệnh bài theo mốc), `game/clanVault.ts` (quyền vào kho, quầy đổi, hầm Cổ, nộp đồ, lệnh bài top 3 lang triều), save `clan`, `ClanVault.tsx` (khoá / quầy / hầm), `QuestTab.tsx` (tab Nộp cho tộc, thưởng cống hiến), `TideCard.tsx` (nhận lệnh bài khi tổ top 3), chính tuyến thêm `contrib` / `tokens`. Test trong `tests/vault.test.ts`.
- 2026-12-14 [A] Ảnh Antigravity đợt 2: TT-BAO-DONG, TT-VUONG, SH-ANH-BAO, SH-LOI-QUAN → `scenes/*.webp` (960×480), khai báo `TIDE_ART` (bao-dong, vuong), `LAIR_ART` (anh-bao-vuong, loi-quan-lang). BD-THUONG-DOI → `zones/thuong-doi.jpg`, khai báo `ZONE_MAPS`; `pos` 4 vùng Thương đội đo lại trên ảnh (thành Thương gia 0.81/0.33, Hoàng Kim 0.52/0.56, Tuyết Lôi = trạm thương đội 0.17/0.39, Bạch Cốt = trên cửa động 0.22/0.76, thấp hơn bị khung dưới che trên điện thoại). Còn chờ 6 bản đồ BD-*. Không đổi save.
- 2026-12-15 [A] 6 bản đồ khu vực còn lại (Bắc Nguyên, Đông Hải, Nam Cương, Tam Xoa, Tây Mạc, Trung Châu) → `zones/<khu>.jpg` 1536×1024, khai báo `ZONE_MAPS`. Sửa `pos` cho khớp ảnh: bn-ho-nuoc, bn-tuyet-nguyen, dh-dao-hoang, nc-hang-doi, tx-dam-doc, tm-phe-tich, tc-dong-ruong (về ruộng bậc thang). Hết file việc ảnh chờ. Không đổi save.

### 2026-12-15 — [A] Thám hiểm theo tuyến, chướng ngại, màn lên đường dọc
- Mỗi khu: điểm lớn (`kind: "diem"`, nguyên tác) xen kẽ đường farm (`kind: "duong"`, tự chế, `cross` = 10 / 12 / 15 lượt theo `CROSS_TURNS`). Muốn từ A sang C phải qua đường B, đi đủ `cross` lượt mới ra đầu bên kia; quay về đầu đã vào thì tự do; lần nào vào lại cũng phải đi lại từ đầu. Thêm 16 điểm lớn và 10 đường mới cho cả 8 khu; điểm vào khu ở dưới đáy bản đồ.
- Save: `zoneTurns`, `zoneFrom` (save cũ mặc định 0 / null; `zoneFrom` null coi như ra tự do để không kẹt).
- Chướng ngại (`data/obstacles.ts`, 17 loại, 5 nguyên tác): tung theo địa hình (`OBSTACLE_CHANCE` đường 0,3 / điểm 0,08), là sự kiện có lựa chọn; lựa chọn cần Cổ chiếu sáng, Cổ trinh sát hoặc sức lực ≥ `OBSTACLE_STR` 14. Tự động thám hiểm thì chọn cách rẻ nhất (`autoObstacleChoice`).
- Màn lên đường dọc, nền cuộn từ dưới lên (`pathTile.ts` vẽ bằng code đến khi có ảnh DN-*), chướng ngại hiện phía trước, nhân vật `InkRig` nhìn từ sau lưng; trận đấu dùng `InkRig` nhìn ngang, có đạn chiêu, vết cào, loé màu theo lưu phái.
- Prompt ảnh: BD-*-2 (8 bản đồ vẽ lại theo bố cục mới — bản đồ cũ hiện chưa khớp vị trí), DN-* (14 nền dọc), CN-* (17 chướng ngại), NV-RIG-LUNG / NV-RIG-NGANG.
- Test: `tests/walk.test.ts` viết lại, `tests/obstacles.test.ts` mới; `npm test` 28 file qua, tsc sạch.
- 2026-12-15 [A] Ảnh đợt "theo tuyến" vào game: 8 bản đồ khu vực mới (đo lại `pos` mọi vùng), 17 chướng ngại (`obstacleArt.ts` nạp theo thư mục), 14 nền đường dọc (`pathArt.ts`, loại vùng chưa có nền riêng mượn nền gần giống), nhân vật ghép từ mảnh vẽ tay (`rigArt.ts` + `inkRig.tsx` Painted) cho cả màn đi đường (sau lưng) và trận (nhìn ngang). Bố cục màn lên đường: ExploreTab đo `--scene-top` / `--scene-low`, cảnh xếp tiến độ → vật cản / thú → chữ kết quả → nhân vật theo khoảng trống thật; màn rộng thẻ sự kiện dạt phải; màn hẹp thẻ dã thú bỏ ảnh minh hoạ. Sửa: tên thú thành cột đỏ (đặt cả top lẫn bottom), bong bóng trùng tên khi đang chờ chọn. Không đổi save.

### 2026-12-15 — Nhân vật tự nhiên, tỉ lệ thật (lên đường dọc)
- `inkRig.tsx`: thêm góc nghỉ `REST` cho từng chi (ảnh mảnh vẽ dang tay ~35° → xoay về buông sát thân).
- `styles.css`: viết lại động tác quay lưng: đi 1,1s, hông lắc, đầu giữ thẳng, tay đung đưa, khớp dưới trễ nhịp; cảnh giác hạ cẳng tay; leo tay phải xoay đúng chiều. Nhìn nghiêng: tay vung khi chạy, thủ thế thở, thắng thả lỏng (bỏ giơ tay thẳng lên).
- Thú trên đường cỡ theo `w` trong beastArt (so với chiều cao người), đứng xa hơn; đường mòn rộng theo nhân vật; chướng ngại tối đa 1,8× người; ảnh thẻ sự kiện trên mobile thành dải 4:1; nhân vật 58% khoảng trống.
- Số tự đặt: REST góc tay, `--depth` .8, chân thú ở 0,85× chiều cao người, đường rộng 2,6× người.

### 2026-12-15 — Khớp nhân vật, sân đấu, đường hẹp, bỏ chữ Hán
- `inkRig.tsx`: khít khung theo đế giày (GROUND) → hết lơ lửng/lún; đốt trên–dưới hoà mờ ở khớp (`FadedImage`, `JOINT_BLEND`); thứ tự nghiêng vẽ đùi trước dưới vạt áo; bỏ khớp hông xám trong `rig/side-torso.webp`; cổ nghiêng hạ xuống .15.
- Động tác: thế thủ khép khuỷu, tung chiêu đẩy ra trước (không vung qua đầu), dạng chân hạ hông; vượt chướng ngại theo loại (`OBSTACLE_POSE`: leo / lội / che mặt / dò dẫm).
- Sân đấu: hai bên chung mặt đất, thú cỡ theo `w`, co theo bề rộng sân (cqw); chữ sát thương ở dải trên.
- Lên đường: đường mòn hẹp `--col-w` (người chơi chốt), màn rộng: tiến độ bên trái, thông báo bên phải; đo lại bố cục khi thẻ/trận hiện-ẩn (MutationObserver).
- Bỏ chữ Hán trong thám hiểm / bản đồ / thẻ Hoạt động: ấn kết quả chữ Việt, cuối lối rẽ là ảnh sự kiện, "Bước sau" ghi tên, nút Hoạt động / Bản đồ dùng icon; xoá EVENT_GLYPH, OBSTACLE_GLYPH.
- Trang thử `rig-test.html` (+ `src/debug/rigTest.tsx`) xem mọi động tác.

## 2026-12-15 [A] — Dáng ảnh trọn người, huy hiệu địa điểm, đường son bám lối
- Sân đấu: `BattleStage` dùng 6 dáng ảnh (`data/fightArt.ts`) thay InkRig nghiêng (người chơi thấy tay chân rời rạc).
- Màn lên đường: `ExploreStage` dùng 12 dáng ảnh nhìn sau lưng (`data/walkArt.ts`): đứng, đi (2 khung), thủ thế khi gặp thú, leo (2 khung) / lội / chống gió / dò dẫm khi vượt chướng ngại, cúi nhặt sau sự kiện được đồ (`PICKUP_MS` 1,4 giây), bị thương, ngồi nghỉ. CSS cuối `styles.css` (`.xv-pose`).
- InkRig (`art/inkRig.tsx`, `data/rigArt.ts`, `rig/*.webp`) giờ chỉ còn dùng ở trang thử `rig-test.html` — chờ người chơi quyết xoá hay giữ.
- Bản đồ vùng: huy hiệu tranh tròn cho 58/60 địa điểm (`data/placeArt.ts`), bỏ chữ Hán ở các thẻ / dấu (thay bằng chữ Việt hoặc icon).
- Đường son trên bản đồ vùng mảnh lại (.9 → .35) và đi theo lối vẽ trong tranh: điểm uốn `ROAD_VIA` + `roadPts()` trong `zoneLinks.ts`, `legCurve()` / `along()` trong `ZoneWalkMap.tsx` (hình nhân vật đi bản đồ cũng chạy theo đường cong). Độ dài / thể lực / thời gian vẫn tính theo đường thẳng như cũ.
- Không đổi save. tsc sạch, 28 file test qua.
- Sửa (người chơi báo "không thấy nhân vật"): dáng thám hiểm cắt lại theo chiều cao thật so với dáng đứng (Gemini vẽ dáng cúi / ngồi to bằng dáng đứng → cúi nhặt từng to gấp rưỡi); thêm viền giấy sáng quanh nhân vật (`.xv-pose` drop-shadow) để không chìm vào nền đường; màn rộng: thẻ ngã rẽ + dòng kết quả gom vào `.xside` dạt sang phải đường mòn (trước nằm giữa, ép nhân vật còn ~50px). Màn hẹp giữ như cũ (`.xside { display: contents }`).
- Người chơi chốt: nhân vật thám hiểm có viền trắng kiểu nhãn dán. Vẽ sẵn vào `walk/*.webp` (lấp kín bóng người bằng trắng → áo không còn trong suốt, nới viền 6px, bỏ chấm mực lẻ); CSS chỉ còn bóng đổ nhẹ. Nhánh ngã rẽ dừng trên đầu nhân vật (`.xv-fork` cao `avail − hero-h × 1,12`).
- Viền trắng nhãn dán cho 6 dáng chiến đấu (`fight/*.webp`, cùng cách làm), `FIGHT_FRAME` 439/396, bóng đổ nhẹ ở `.bfig-pose`.
- Thanh thể lực thám hiểm vẽ lại (`ExploreTab` staBar, CSS `.xsta-*` cuối `styles.css`): ấn tròn + số + "còn N lượt", rãnh nét cọ, ô chia theo thể lực mỗi lượt của vùng, dưới `STA_LOW_TURNS` (2) lượt thì chuyển son nhấp nháy; màn ≤520px ẩn chữ "Thể lực".
- Thanh "Vượt đường" cùng kiểu thanh thể lực (`.xv-cross.is-cross`); nút đường trên bản đồ vùng có vòng chia ô theo số lượt vượt.
- Huy hiệu tranh tròn (DD-TO-5) cho mọi điểm bấm: bản đồ thị trấn (`NavMap`), gia tộc / nhà (`PlaceMap`, điểm khoá xám + ổ khoá), cột Hoạt động (`ExploreActs`). Id trong `placeArt.ts`; `st-thuong-doan` vẽ sẵn chưa dùng.
- Ngã rẽ vẽ tay (DD-NGA-RE): `ExploreStage` dùng `fork/nga-re-2|3.webp` thay nét svg (svg còn làm dự phòng khi >3 nhánh), dấu chưa dò dùng huy hiệu sương `suong-tron`, thẻ lối "Sương mù" dùng `suong-loi` (`ExploreForks`). Màn hẹp hạ ngã rẽ 28px cho thanh Vượt đường khỏi che dấu.
- Không đổi save. tsc sạch, 28 file test qua.
- Người chơi chê ngã rẽ nhìn từ trên "không khớp hình với các lối đi" → chốt đổi sang cảnh nhìn ngang tầm mắt khi gặp ngã rẽ, đủ 14 địa hình (DD-NGA-TRUC). `ExploreStage` hiện `.xv-scene` theo `pathKind(loại vùng)` (`pathArt.ts`), dấu lối đặt ở cuối nhánh theo `FORK_SCENE[...].ends` (2 lối dùng nhánh trái / phải, `sceneLane`). Màn hẹp: cảnh treo dưới thanh Vượt đường. Bỏ `fork/nga-re-2|3.webp`; svg cũ chỉ còn làm dự phòng.
- Người chơi báo huy hiệu "không cân đối": viền giấy kem dày mỏng khác nhau, tranh lệch tâm. Cắt lại 68/78 ảnh `places/*.webp` (đo bề ngang + đáy tranh, phóng cho tranh kín vòng tròn); 10 ảnh đo không chắc giữ nguyên (vốn đã kín khung). Bản gốc lưu tạm ngoài repo.
- Không đổi save. tsc sạch, 28 file test qua.
- Soát trong game đủ 14 cảnh ngã rẽ; dời dấu giữa cảnh đồng cỏ (`co`) lên chân trời.
- Dấu cuối lối trên cảnh ngã rẽ bấm được để chọn lối (`ExploreStage` `laneMark` → `chooseFork`); thẻ lối vẫn giữ cho bàn phím / trình đọc màn hình.
- Hoạt động gom vào một nút: bấm mở bảng 4 dòng (Thú triều, Tổ đội, Sào huyệt, Truyền thừa) kèm mốc thời gian, chạm dòng mở thẻ, có nút quay lại. Hàm thuần `actStatus(c, p, now)` trong `exploreHints.ts` (thú triều: báo động / đang công / báo động sau; tổ đội: người thuê còn bao lâu; sào huyệt: số hang vào được hôm nay / mở lại sau nửa đêm / đang ở tầng mấy; truyền thừa: bí cảnh chung gần nhất + truyền thừa riêng vào lại sau). Test thêm trong `tests/hints.test.ts`. Không đổi save; tsc sạch, 28 file test qua.
- Nhật ký đường đi có giờ: trường save mới `exploreLog` (types / newProgress / save.ts), ghi trong `explore.ts` (`keepLog`, `EXPLORE_LOG_MAX` = 30 dòng). `ExploreLog.tsx` thay dòng kết quả đơn lẻ: thu gọn một dòng mới nhất, chạm bung danh sách (giờ:phút, ngày khác thêm ngày/tháng). Test `tests/exploreLog.test.ts`.
- Người chơi: bỏ hàng thẻ Lối trái / giữa / phải khi đứng ở ngã rẽ, tên lối ghi ngay dưới dấu trên cảnh (`.xv-lane`); dấu là nút chọn lối duy nhất (có aria-label, lớp cảnh không còn aria-hidden lúc ở ngã rẽ). Dấu nằm ở lớp trên nhân vật. Tự đi có Cổ điều tra (chưa tới ngã rẽ) vẫn xem trước bằng thẻ như cũ. Màn hẹp: cảnh co theo khoảng trống.
- 2026-12-15 [A] Dược đường + Bí địa: `data/medicineHall.ts`, `data/secretGround.ts`, `game/medicineHall.ts` (phí trị thương, trị), `game/secretGround.ts` (hầm Cổ, Tàng phương, lượt vào), `game/spring.ts` (nguyên tuyền, đếm giờ trong tick), save `secret`, `MedicineHall.tsx`, `SecretGround.tsx`, 2 điểm mới trên bản đồ Gia tộc (vị trí tạm), icon `herb`. Kho gia tộc bỏ ngăn Hầm Cổ và Cổ phương; `donate` nhận thêm vật phẩm và hệ số trưng thu. Test `tests/bidia.test.ts`, sửa `tests/vault.test.ts`.
- 2026-12-15 [A] Hầm Cổ khi chưa có lệnh bài chỉ hiện thẻ khoá, không lộ danh sách Cổ (`SecretGround.tsx`, `helpTexts.ts`).
- 2026-12-15 [A] Giảng đường: `data/academyLecture.ts`, `game/academyLecture.ts` (lưu phái hôm nay, nghe giảng trong tick, vấn đáp, Cổ kinh), hoạt động mới `nghe-giang`, save `lecture`, `LectureHall.tsx` (tab trong Học đường). Test `tests/lecture.test.ts`.
- 2026-12-15 [A] Sân đấu võ: `data/arena.ts`, `game/arena.ts` (Giờ võ theo lượt, Khảo hạch tuần), save `arena`, `ArenaHall.tsx`. `EnemyDef.human` để vẽ đối thủ là người (ảnh nhân vật lật ngang) trong `BattleStage.tsx`, đòn "Quyền cước" trong `battle.ts`. Test `tests/arena.test.ts`.
- 2026-12-15 [A] Đại điện: `data/greatHall.ts` (dữ kiện Từ đường viết lại bằng lời game), `game/greatHall.ts`, save `hall`, `GreatHall.tsx` (nút giữ để thắp hương). Bản đồ Gia tộc: Đại điện, Sân đấu võ đã mở. Test `tests/hall.test.ts`. Đã soát 390×844, không lỗi console.
- 2026-12-15 Tạo ảnh qua Gemini web (Chrome, tài khoản người chơi chọn); ảnh gốc ở `art-inbox/` (không vào git). Lấy ảnh bằng nút "Copy image" rồi lưu từ clipboard (Gemini chặn tải nhiều file liên tiếp).
  - DD-TO-6 xong: huy hiệu `places/gt-duoc-duong.webp`, `gt-bi-dia.webp` (tờ lưới 2×2 có 2 ô neo kho / học đường để khớp nét DD-TO-5). `PlaceMap` tự dùng theo tên, không sửa code.
  - (đã đưa vào game ngay sau đó, xem dòng dưới) Đã tạo: TD-02 (sprite thương đoàn có cóc), EV-TD (sự kiện, màu nhấn vàng cam của cóc), BD-ST-X-DOC (bản đồ dọc đã xoá đoàn xe; góc phải dưới có dấu sao Gemini → chỉ ghép phần góc trái dưới lên ảnh cũ), GT-MAP-2-NGANG / GT-MAP-2-DOC (Gia tộc thêm Dược đường + cửa hầm; đưa vào thì đo lại vị trí `duoc-duong`, `bi-dia`, kiểm dấu sao góc phải dưới).
  - Luật mới (người chơi chốt): ảnh nhỏ cùng kiểu gom thành một tờ lưới lớn cho đỡ tốn lượt tạo — ghi trong skill `prompt-anh-gemini` và `art-jobs/README.md`.
  - Đưa vào game: `son-trai-doc.jpg` (ghép góc trái dưới của BD-ST-X-DOC, hết đoàn xe vẽ sẵn); `gia-toc-ngang.jpg` / `gia-toc-doc.jpg` (chỉ ghép hai vùng Dược đường + cửa hầm lên ảnh cũ, các điểm cũ giữ nguyên); đo lại `duoc-duong` (ngang 20,69 · dọc 14.5,64) và `bi-dia` (ngang 68,55 · dọc 60,47) trong `navMap.ts`; `thuong-doan.webp` = TD-02 tách nền (493×200); `events/ev-thuong-doan.webp` (EV-TD) hiện ở đầu trang Thương đoàn (`CARAVAN_SCENE` trong `navMap.ts`, lớp `.caravan-scene` multiply + mép tan), thay ký hiệu ◈ (bỏ `.caravan-glyph`).

## 2026-12-15 — [A] Tân trang Gia tộc: tranh thay chữ, thắp nhang có hình
- Ảnh GT-NOI-1 (Gemini, tờ lưới 3×3 kiểu 1) cắt thành `src/assets/art/clan/*.webp`, khai báo trong `data/clanArt.ts` (`CLAN_ART`, `SHRINE_SPOTS` = toạ độ lư hương / nến đo trên tranh).
- Từ đường (`GreatHall.tsx`): tranh bàn thờ, ba nén nhang + hai ngọn nến + khói vẽ bằng SVG đè lên; giữ nút (hoặc giữ lên tranh) thì nhang bắt lửa lần lượt; chuỗi ngày thành 7 chấm mực (chấm cuối ấn son +15) — hàm thuần `incenseMarks` trong `game/greatHall.ts`, có test. Bỏ CSS `.incense` cũ.
- Tranh đầu trang (`ClanScene.tsx`, lớp `.clan-scene` / `.clan-banner` / `.clan-cap`): Trưởng lão, Dược đường, Giảng đường, Sân đấu võ, Kho. Bí địa: ba gian thành ba tranh chạm được (`.bidia-zones`), câu giải thích khi khoá rút thành chú thích có khoá. Chữ giải thích đầy đủ vẫn ở nút `?`.
- Không đổi save, không đổi số liệu. `tests/util.test.ts` chập chờn (ca trận ngẫu nhiên "bom ném mở màn", "Quang Lan trói chân"), có từ trước, chưa sửa.

## 2026-12-15 — [A] Bỏ thanh nav-mini ở đầu, thay bằng đường dẫn ở đáy
- `MainScreen.tsx`: bỏ `.nav-mini` (nút Bản đồ + tên nơi). Thay bằng `nav.crumbs` ở đáy màn: Bản đồ › nơi › công trình (vd. Bản đồ › Gia tộc › Đại điện), chặng trước là nút để lùi về, chặng cuối `aria-current`. Chấm báo "có việc" nằm trên chặng Bản đồ.
- Đường dẫn nằm đè lên bản đồ (nền giấy nhạt dần lên trên), bản đồ Gia tộc / Nhà / Thám hiểm chạy xuống tới đáy; Thám hiểm: `.zov-bar`, `.xmap-pan` lùi lên trên đường dẫn. Trang chữ có `crumbs-pad` chừa chỗ để không che dòng cuối.
- Nút debug "Xoá save" dời lên cho khỏi đè đường dẫn.
- Đường dẫn căn giữa màn (người chơi yêu cầu).
- Cảnh đang đi (Thám hiểm): .xfield-ov chừa đáy cho đường dẫn, thanh thể lực không còn bị đè.

## 2026-12-15 — [A] Bản đồ lớn Ngũ Vực thay cảnh đi bộ
- Người chơi chốt: bản đồ cả Ngũ Vực; Sơn trại là một điểm (chạm vào mở bản đồ làng cũ); tới đâu tan sương tới đó; giữ cơ chế thám hiểm (lượt, thể lực, biến cố, ngã rẽ) nhưng bỏ cảnh đi bộ, nhân vật chỉ là dấu ảnh chân dung.
- `data/worldMap.ts`: mọi toạ độ theo pixel tranh Ngũ Vực (1536×1024). Tranh vực đặt trong khung vực (`REGION_BBOX`, giữ tỉ lệ, căn giữa); tranh khu rộng `AREA_W` = 200 px-tranh-vực, đặt tại `AREA_AT`. Phóng to thì tranh sâu hơn hiện dần (`REGION_FADE`, `AREA_FADE`). Tất cả là số tự đặt, chờ người chơi chốt.
- `game/worldFog.ts` (hàm thuần): điểm tan sương = làng, vùng đã tới, vùng kề đi được, các khu thương đội chưa tới (mờ). `WorldFog.tsx` vẽ sương bằng canvas.
- `WorldMap.tsx` + `useWorldCamera.ts`: kéo, lăn chuột, chụm hai ngón, nút +/−/về chỗ đang đứng/xem cả Ngũ Vực. Chạm vùng trong khu đang ở thì đi ngay (`planWalk` + `commitWalk`), khung nhìn bay theo dấu nhân vật; chạm khu khác thì hỏi theo thương đội.
- `MainScreen.tsx`: bản đồ lớn là màn chính; người mới chưa có bản mệnh Cổ thì vẫn mở ở Sơn trại. Đường dẫn: Bản đồ › Sơn trại › …
- `ExploreForks.tsx`: hàng chọn lối luôn hiện (không còn lối vẽ trên cảnh).
- Không đổi save. `ExploreStage.tsx`, `ZoneWalkMap.tsx` và CSS `.xmap-pan` không còn được dùng, chưa xoá (chờ người chơi xem có quay lại cảnh đi bộ không).
- Soát 390×844 và 1440×900: không lỗi console; tsc sạch; 34 file test qua.

## 2026-12-15 — [A] Bản đồ lớn: địa danh nguyên tác khắp Ngũ Vực + công cụ DEV
- DEV (bảng công cụ, mục "Bản đồ lớn"): "Mở hết vùng" (đánh dấu đã tới mọi vùng khu nhà + khu thương đội, nâng chuyển đủ vào, bỏ lượt chặn đường farm, đầy thể lực); "Tắt sương" (`debugNoFog`, chỉ trong phiên).
- Người chơi chốt: mọi địa danh đều thám hiểm được; làm cả Ngũ Vực một lần; vực khác thấy dấu nhưng khoá theo chuyển.
- `data/worldSites.ts`: 164 địa danh từ `docs/ref/sagaofgu` (Nam Cương 50, Bắc Nguyên 58, Trung Châu 31, Đông Hải 17, Tây Mạc 9), toạ độ trên tranh Ngũ Vực xếp tự động trong ranh giới vực (`worldMapShapes.ts`), tránh tranh khu cũ; sửa tay được. Bỏ: nơi đã có trong game, nơi trong thành (quán, sòng, thanh lâu, phòng, điện), nơi không phải đất (thiên, kết giới, mộng cảnh, sinh vật). Tên Hán Việt chuyển từ phiên âm, chưa đối chiếu chữ Hán.
- `exploreZones.ts`: khu `vien-dia` (`SITE_AREA`) chứa mọi địa danh. Tự đặt: `chapterRank` (chương đầu → chuyển tối thiểu: <60 → 1, <200 → 2, <365 → 3, <499 → 4, còn lại 5), `TERRAIN_DANGER`, `SITE_TEMPLATE` (mượn bảng hái lượm / dã thú / Cổ hoang / biến cố của vùng cùng địa hình trong vực).
- `game/worldTravel.ts` (hàm thuần): `siteCost` (`SITE_STAMINA` 10 + 1 mỗi 40 px, trần 40), `siteLock` (chuyển; vực khác cần `REGION_GATE_RANK` = 5), `siteBlock`, `travelToSite`.
- `WorldMap.tsx`: dấu địa danh hiện khi phóng vào vực (tên hiện từ mức phóng 1.5), khoá thì mờ có ổ khoá; chạm mở thẻ (vực, độ hiểm, chuyển, lời tả, "Đi tới · −thể lực"). Đứng ở địa danh: dấu chân dung ở đó, "Lên đường" thám hiểm như vùng thường; về núi nhà qua "Khu khác".
- Không thêm trường save (areaKey = "vien-dia", exploreZone = id địa danh). Test `tests/worldmap.test.ts` (thêm 17 ca), `tests/walk.test.ts` bỏ khu `vien-dia` khỏi ca "tới được mọi vùng".

## 2026-12-15 — [A] Dọn cảnh đi bộ cũ (người chơi yêu cầu)
- Xoá `ExploreStage.tsx`, `ZoneWalkMap.tsx` và phần chỉ chúng dùng: `data/pathArt.ts`, `data/walkArt.ts`, `art/pathTile.ts`, `DARK_ZONES` (exploreArt), `FORK_SCENE` / `sceneLane` / `FOG_BADGE` (forkArt, giữ `FOG_SCENE`), `ROAD_VIA` + `roadPts`, `legSeconds`, `WALK_SEC_PER` / `WALK_MIN_SEC`.
- `styles.css`: bỏ 224 quy tắc và 24 `@keyframes` của `xv-*`, `xstage*`, `xbubble*`, `xseal*`, `xfloat*`, `xsplash`, `xmap-pan`, phần vẽ đường của `zmap-*` (giữ `.zmap-node`, `.zmap-place` bản đồ lớn còn dùng).
- Chưa xoá ảnh không còn dùng: `assets/art/paths/`, ảnh dáng đi (walkArt), các cảnh ngã rẽ `assets/art/fork/*` trừ `suong-loi.webp`. Có từ trước, không đụng: `ZONE_STRIP`, `STRIP_RATIO` trong `exploreArt.ts` không ai dùng.
- tsc sạch, 34 file test qua, soát lại 390×844.

## 2026-12-15 — [A] Tranh khu khắp Ngũ Vực
- Cách 1 (người chơi chọn): `WorldMap.tsx` vẽ tranh khu của cả năm vực (`zones/<vực>.jpg`) cho mọi người chơi (`paintAreas`), đặt giữa tranh vực (người vực đó thấy ở cờ thế lực như cũ). Chỉ là tranh, không thêm dấu khu / vùng.
- Cách 2: viết 16 file việc `art-jobs/BD-VD-*.md` (kiểu 2) — tranh cho từng ô lưới địa danh, vị trí % khớp `worldSites.ts`. Ghi ở `ART-PROMPTS.md`, `BANG-VIEC.md`.

- Đã tạo đủ 16 tranh BD-VD bằng Gemini (ảnh 4:3, 2336×1752, lưu `art-inbox/BD-VD-*.png`, không vào git). Gemini không có 3:2 nên vị trí dọc trong prompt quy sang 4:3 (`v' ≈ 5.6 + 0.889·v`) và thêm dải sương mép trên / dưới để cắt giữa về 3:2. Mọi ảnh có dấu sao Gemini nhỏ ở góc phải dưới, cần cắt khi ghép. Chưa ghép vào game.

## 2026-12-15 — [A] Ghép 16 tranh ô địa danh vào bản đồ lớn
- Ảnh: `src/assets/art/vien-dia/bd-vd-*.jpg` (cắt giữa 4:3 → 3:2, 1536×1024, che dấu sao Gemini), khai báo ở `src/data/vienDiaArt.ts` (`SITE_TILES`: vực, ảnh, khung trên Ngũ Vực).
- `WorldMap.tsx`: mỗi vực một lớp có mặt nạ theo ranh giới (`worldMapShapes.ts`, loang mép `REGION_EDGE_BLUR` = 6 px) chứa các ô của vực; ô hiện dần theo `AREA_FADE` tính trên cỡ ô, ngoài khung nhìn thì không vẽ; vẽ dưới tranh khu. Mỗi ô loang mép ~3–6% (CSS `.wmap-vd-tile`). Bỏ cách 1 (tranh khu vực đặt giữa vực cho mọi người chơi) vì ô đã phủ kín.
- Soát 1440×900 và 390×844 năm vực, không lỗi console. Chỗ hai ô kề nhau hiện thành dải sương mỏng.

## 2026-12-15 — [A] Bản đồ lớn: sương trắng, phóng mượt, bớt chồng tranh
- `WorldFog.tsx`: sương màu trắng (`FOG_RGB` 255,255,255), bỏ vân mây nâu. Vẽ một lần lên canvas 1536×1024 theo toạ độ Ngũ Vực, đặt trong `.wmap-world` (đi theo phép phóng); chỉ vẽ lại khi điểm tan sương đổi, không vẽ lại mỗi lần kéo / phóng.
- `useWorldCamera.ts`: cuộn chuột cộng dồn vào mức đích rồi đuổi dần theo mỗi khung hình (`WHEEL_EASE_MS` = 90, tự đặt); thêm `zoomTo` (bay mượt) cho nút +/−. Đo: 60 khung/giây, không rớt khung.
- `WorldMap.tsx`: bỏ lớp tranh vực (`REGION_MAPS`) vì 16 ô địa danh đã phủ kín, vẽ hai lớp là lệch địa hình. Cả lớp ô hiện cùng một độ rõ theo `TILE_FADE` [1.15, 1.6] × mức cả Ngũ Vực vừa khung (trước đây mỗi ô tính theo cỡ riêng nên ô đậm ô nhạt). Chỉ vẽ tranh khu đang ở (không vẽ tranh khu thương đội / Tam Xoa chồng lên ô), hiện theo `AREA_ART_FADE` [0.5, 0.8] (tự đặt). Hai hằng số này chờ người chơi chốt.
- tsc sạch, 34 file test qua, soát 1440×900 và 390×844, không lỗi console.

## 2026-12-15 — [A] Săn ở đây, đi xa mất thời gian, dấu biến cố trên bản đồ (người chơi chọn A + C + D)
- A: nút "Lên đường" → "Săn ở đây" (lõi lượt 10 giây giữ nguyên). Thẻ địa danh ghi dã thú, dã Cổ, sản vật (lấy từ `beasts` / `wildGu` / `gather` của vùng); thẻ tự lật xuống khi địa danh ở nửa trên, không tràn mép.
- C: `worldTravel.ts` — địa danh xa hơn `TRIP_NEAR_PX` 150 px thì đi mất giờ thật theo `TRIP_BANDS` (≤450 px: 1 giờ / 30 thể lực; ≤900: 4 giờ / 60; xa hơn: 8 giờ / 100). Trên đường không nhận gì (người chơi sẽ thêm biến cố đường đi sau), không săn / tu luyện; `settleTrip` trong `tick` và `simulateOffline`; "Bỏ chuyến" ở lại chỗ cũ, không hoàn thể lực. Bản đồ vẽ nét đứt và dấu nhân vật trượt theo giờ. Nguyên tác: đi giữa các núi Nam Cương theo thương đội nhiều ngày (ch. ~228–250).
- D: `game/siteBoons.ts` — mỗi khung 2 giờ, mỗi vực 3 dấu bốc theo giờ (mọi người cùng thấy): "Bầy thú lớn" vật liệu ×1,5 trong 30 lượt săn đầu; "Dã Cổ lộ diện" sự kiện gặp dã Cổ ×2 (chỉ nơi có dã Cổ). Áp trong `explore.ts` (`gather`, hái lượm, `rollEventId`). Thú triều / sào huyệt / truyền thừa đang mở: dấu cạnh sơn trại (theo `actStatus`).
- Save mới: `trip`, `boonTurns` (types, newProgress, save.ts). Test `tests/siteTrip.test.ts`.
- Ảnh hưởng nhiều người chơi: dấu D bốc theo khung giờ, sau này máy chủ chốt.
- tsc sạch, 35 file test qua, soát 1440×900 và 390×844, không lỗi console.

## 2026-12-15 — [A] Bản đồ Ngũ Vực một tranh (BD-NV-HD), bỏ tranh ghép
- Người chơi không thích bản đồ ghép. Antigravity không nhận được lệnh (đang có cửa sổ khác trên cùng) nên tạo bằng Gemini web /u/5: sửa trên tranh cũ (kê dải sương thành 4:3), ra 2336×1752, cắt về 3:2 2336×1557, vá dấu sao; đè `ban-do-ngu-vuc.jpg`. Bố cục khớp tranh cũ nên `worldMapShapes.ts`, toạ độ địa danh giữ nguyên (không chạy lại `ngu-vuc-mask.mjs`).
- `WorldMap.tsx`: bỏ lớp 16 tranh ô vien-dia (cùng `REGION_MASK`, `TILE_FADE`) và lớp tranh khu (`AREA_ART_FADE`); CSS `.wmap-soft`, `.wmap-vd*` bỏ theo. `src/data/vienDiaArt.ts`, `assets/art/vien-dia/*.jpg`, `zoneMaps` còn trong repo nhưng bản đồ lớn không dùng nữa (chờ người chơi quyết xoá hay giữ).
- Phóng sát tầm khu (Thanh Mao Sơn) tranh mờ vì một tranh 2336 px phủ cả Ngũ Vực.
- tsc sạch, 35 file test qua, soát 1440×900, không lỗi console.
- Người chơi chọn: giới hạn phóng + giữ tranh khu đang đứng + xoá tranh ô. `WorldMap.tsx`: `WORLD_SHARP_Z` = 2.5 (tự đặt; tranh 2336 px còn nét), sát hơn chỉ khi tâm nhìn trong khu đang đứng có tranh khu (`limit` truyền vào `useWorldCamera`: phóng vào chỗ khác dừng ở mức nét, đang sát mà kéo ra ngoài thì giữ tâm trong khu). Tranh khu hiện theo `AREA_ART_FADE` [1, 1.3] × `WORLD_SHARP_Z` (tự đặt), CSS `.wmap-soft` giữ lại. Đứng ở địa danh nguyên tác: tối đa 2.5. Con lăn dừng đuổi khi chạm giới hạn.
- Xoá `src/data/vienDiaArt.ts` và 16 ảnh `src/assets/art/vien-dia/` (git rm). `zoneMaps.ts` giữ vì tranh khu cần.
- tsc sạch, 35 file test qua, soát 1440×900 và 390×844, không lỗi console.
- Sửa phóng: kẹt ở 2.5 khi phóng vào Thanh Mao Sơn bằng con lăn (luật cũ đòi tâm khung nằm trong khu) và bản đồ trôi khi chạm giới hạn. Luật mới: phóng sát được khi tâm tranh khu còn trong `DEEP_VIEW` = 0.9 khung nhìn (tự đặt); `zoomAt` tính lại tâm theo độ phóng thật để điểm dưới tay đứng yên. Rê chuột vào địa danh: bảng thông tin ở góc trái (`.wmap-hover`, ẩn trên máy cảm ứng), dùng chung `siteInfo` với thẻ chạm.

### 2026-12-15 [A] Bản đồ lớn: lớp nét mực chi tiết (phương án 1)
- Mới `src/art/inkDetail.ts` (hàm thuần): `traceEdges` dò mép đậm nhạt của tranh Ngũ Vực, đặt nét ngắn dọc sống núi / bờ nước; `scatterInk` rải hình rừng / cồn cát / sóng / cỏ theo màu tranh và vực. Test `tests/inkDetail.test.ts`.
- Mới `src/screens/main/WorldInk.tsx`: SVG trong `.wmap-world`, chỉ vẽ ô 128px trong khung nhìn, mép gom thành một path mỗi ô. Hiện dần khi phóng (INK_FADE 1.6→2.6).
- `WORLD_SHARP_Z` 2.5 → 6. Đo: 60fps khi zoom, không cần thư viện (PixiJS là phương án dự phòng nếu máy yếu giật).
- Số tự đặt chờ chốt: EDGE_STEP 3.5, EDGE_MIN 34, EDGE_STRONG 60, INK_STEP 7, tỉ lệ giữ hình 0.45 (rừng) / 0.3 (khác), màu nét trong WorldInk.
- (cùng ngày) Người chơi chê nét mực xấu → **bỏ hẳn** lớp nét (xoá inkDetail.ts, WorldInk.tsx, test, CSS). Bỏ luôn giới hạn "chỉ phóng sát trong khu đang đứng" (WORLD_SHARP_Z, DEEP_VIEW, tham số `limit` của useWorldCamera) vì làm zoom kẹt ở chỗ khác: giờ phóng tối đa như nhau ở mọi nơi.
- (cùng ngày) Sửa kẹt zoom ở mức tối đa / tối thiểu: mốc giờ khung hình rAF sớm hơn lúc ghi cú cuộn → bước đầu phóng ngược chiều, bị kẹp, vòng đuổi tưởng chạm giới hạn mà dừng. Kẹp dt ≥ 0, chỉ dừng khi tới mức đích (useWorldCamera).

### 2026-12-15 [A] Đi bộ tự do trên bản đồ lớn (thay chuyến đi xa 1/4/8 giờ)
- Bấm chỗ trống hoặc "Đi tới" ở thẻ địa danh: đi bộ tới đúng điểm đó theo thời gian thật (`walkTo`, `tickWalk` trong `worldTravel.ts`, chạy trong `tickMut` nên offline cũng đi). Vừa đi vừa săn: chỗ săn = địa danh / vùng khu nhà gần nhất (đã mở khoá), tan sương dọc đường. Tới nơi đứng đúng chỗ bấm, săn tiếp. "Dừng lại" đứng giữa đường.
- Đi bộ không tốn thể lực; hết thể lực thì vẫn đi, nghỉ chờ hồi rồi tự săn. Đang đi chỉ săn hoặc nghỉ (không tu luyện).
- Số tự đặt (người chơi chốt hướng 2026-12-15): `WALK_CROSS_MS` 2 giờ (nhất chuyển đi ngang Nam Cương), `WALK_RANK_MULT` 1,5 mỗi chuyển. Bỏ `TRIP_NEAR_PX`, `TRIP_BANDS`, `SITE_STAMINA`.
- Save: `SiteTrip` đổi thành {site, from, to, ms, done}; thêm `pos` (chỗ dừng chân lẻ). Save cũ đang đi chuyến kiểu cũ → chuyển sang đi bộ, giữ phần đường đã đi.
- Giữ nguyên: đi trong khu nhà (bấm vùng), theo thương đội.

### 2026-12-15 [A] Săn trên bản đồ: dấu động tĩnh, lần dấu thú vương, hiểu biết loài, tổ dã Cổ
- Thẻ ngã rẽ (Lối trái / phải) → **dấu động tĩnh** quanh nhân vật trên bản đồ (`WorldMap.tsx`, CSS `.wmap-sign`); xoá `ExploreForks.tsx` + CSS `.xfork*`. Logic ngã rẽ giữ nguyên (`exploreForks.ts`). Ảnh sương cũ dùng cho dấu chưa rõ.
- **Lần dấu thú vương** (`exploreForks.ts`): vùng độ hiểm ≥2, lối dã thú có `TRACK_CHANCE` 0,15 thành "Dấu chân thú vương"; lần `TRACK_STEPS` 4 bước (−1 mỗi bậc Cổ điều tra, −1 mỗi mốc hiểu biết loài `LORE_TIERS` [10, 30], ít nhất 1) thì gặp đúng con thú vương đó. Mỗi bước tốn thể lực như một lượt.
- **Hiểu biết loài** `beastLore`: +1 mỗi lần thắng một loài (`resolveEvent`).
- **Tổ dã Cổ** (`siteBoons.ts`): mỗi vực `NEST_COUNT` 2 tổ, dời chỗ sau `NEST_WINDOW_MS` 3 ngày (seeded, mọi người chơi thấy như nhau — ảnh hưởng nhiều người chơi), dã Cổ ×`NEST_WILD_MULT` 3 và đúng loài của tổ. Dấu trên bản đồ + dòng trong thẻ địa danh.
- Camera hai tầng: lên đường thì lùi ra thấy cả đường; tới nơi thì phóng vào khu.
- Save: thêm `track`, `beastLore` (types, newProgress, save). Test `tests/hunt.test.ts`.
- Chưa làm: kỳ ngộ ẩn trên đường (chờ chốt nội dung — lưu ý `inheritance.ts` đã quyết không dùng truyền thừa Hoa Tửu Hành Giả).

### 2026-12-15 [A] Bản đồ lớn phóng nét: ô tranh Real-ESRGAN (phương án A)
- Phóng `ban-do-ngu-vuc.jpg` ×4 (9344×6228) bằng Real-ESRGAN ncnn (x4plus, chạy trên máy; công cụ không đưa vào repo), cắt ô 512 px hai tầng ×2 (70 ô), ×4 (247 ô) → `src/assets/art/world-tiles/` (3 MB webp q70). Khai báo `src/data/worldTiles.ts` (glob).
- `WorldTiles.tsx`: chọn tầng theo `cam.z × devicePixelRatio`, chỉ vẽ ô trong khung nhìn, đè lên tranh gốc. Ô đặt theo toạ độ pixel ô trong lớp `.wmap-tiles` thu nhỏ — đặt theo đơn vị Ngũ Vực thì Chrome làm tròn vị trí trước khi phóng, lệch ~4 px màn thành vết kẻ.
- Đo: zoom 60 khung/giây, 0 khung chậm; build qua. Chi tiết thêm là AI đoán (hơi bệt), không có nét vẽ thật.

## 2026-12-15 [A] Đi đường mòn + bay bằng Cổ cánh; bỏ đi bộ tự do; động tĩnh thành thẻ
- Bỏ đi bộ tự do thời gian thật (trường `trip`, `pos`; `walkTo/tickWalk/cancelTrip`). Save cũ đang đi → coi như đã tới nơi (`save.ts`).
- `worldTravel.ts`: mạng đường mòn (3 láng giềng gần + cây khung mỗi vực; cửa ải giữa hai vực nếu cặp địa danh gần nhất ≤ 200px; cổng khu nhà nối 3 địa danh gần). `planTravel` (đi bộ: Dijkstra theo thể lực, tung biến cố từng chặng, thiếu sức dừng giữa đường; bay: thẳng, tốn chân nguyên) + `commitTravel` (bất biến).
- Cổ cánh nguyên tác (Lôi Dực, Ưng Dực, Tí Cốt Dực, Cốt Dực, Yến Dực, Ưng Dương) cho bay; Cổ bộ pháp (Huyết Bộ, Hồng Quang, Lang Bôn, Truy Phong) giảm thể lực đi bộ.
- `WorldMap`: chạm địa danh / vùng khu nhà → thẻ xem trước tuyến (nét son) + nút Đi bộ / Bay; dấu nhân vật chạy theo đường ≤ 2,5 giây. Bấm chỗ trống chỉ đóng thẻ. Nét đường mòn mờ trên tranh.
- Động tĩnh khi săn: bỏ dấu tròn quanh nhân vật, thành hàng thẻ to ở giữa màn thám hiểm (`.xsign` trong `ExploreTab`).
- Số tự đặt chờ chốt: ROAD_K 3, GATE_MAX_PX 200, ROAD_PX_PER_STAMINA 8, ROAD_DANGER_COST [1; 1,25; 1,5], FLY_RANGE_PX {3: 600, 4: 1000, 5: 1500}, RUN_STAMINA_MULT 0,5, LEG_MS 350, TRAVEL_MAX_MS 2500.
- 2026-12-15 [A] Bỏ nét đường mòn luôn hiện; tuyến chỉ hiện khi rê chuột vào địa danh hoặc khi thẻ đang mở (điện thoại), nét son mảnh 1,5px.
- 2026-12-15 [A] Địa danh đã tới: ô son viền giấy + quầng sáng, chữ tên màu son (trước là ô mực đậm, chìm vào tranh).
- 2026-12-15 [A] Sơn trại của thế lực chưa có VILLAGE_AT (trùng vùng đầu) đè lên tên vùng / dấu nhân vật: WorldMap đẩy dấu sơn trại lên trên vùng sát nhất khi cách dưới VILLAGE_GAP = 90px màn.

## 2026-12-15 [A] "Lên đường": chuyến đi có mục tiêu + bẫy (thay "Săn ở đây")
- `outingRules.ts` (luật, không import explore) + `outing.ts` (goalsOf, startOuting, extendOuting, endOuting, stepOuting, settleOuting; baitOf, placeTrap, trapBlock, collectTrap). Móc vào `explore.ts` (gather / pickEnemy / co-hoang / thắng trận đếm mục tiêu; rollEventId × outingEventMult), `exploreForks.takeFork` (đếm chặng), `tickMut` (đổi chỗ bỏ chuyến; kết thúc khi xong sự kiện).
- Save: `outing: Outing | null`, `traps: Trap[]` (types, newProgress, save.ts). Test: `tests/outing.test.ts`.
- UI: nút "Lên đường" mở thẻ chọn mục tiêu + đặt bẫy; chip tiến độ trên màn thám hiểm; thẻ hết chuyến (Về / Đi thêm 3 chặng / Chuyến mới); nút "Thu bẫy"; dấu bẫy trên bản đồ (chín thì viền son).
- Số người chơi đã chốt: 5 chặng, +3 đi thêm, thẻ khớp ×2, thưởng ×1,5, gom 8, mồi ×2 phần ăn, bẫy 4 giờ, 60/25/15%, tối đa 3, hỏng sau 24 giờ.
- Số mình thêm (chờ chốt): GOAL_GATHER_MULT ×2 (nhặt đúng vật liệu đang tìm gấp đôi), EXTRA_MULT ×1,5 (chặng đi thêm), bẫy thú mồi 2 thịt thú, mỗi nơi 1 bẫy.
- 2026-12-15 [A] Người chơi chốt cả 4 số thêm (×2 nhặt đúng vật liệu, ×1,5 chặng đi thêm, 2 thịt thú mồi, 1 bẫy mỗi nơi) và giữ gom 8. Ghi vào QUYET-DINH.md.
- 2026-12-15 [A] Thẻ Tam Vương (Khuyển / Tín / Bạo) trên bản đồ không đóng được → gom vào InfoPanel ('Bảng tin', gập / mở, nhớ trạng thái ở localStorage 'ccn-info-closed', tự ẩn khi không có thẻ). Thẻ thông tin tương tự sau này bỏ vào đây.
- 2026-12-16 [A] Dòng nhật ký (ExploreLog) trên bản đồ bị Bảng tin che → gom vào đầu Bảng tin.
- 2026-12-16 [A] Bảng tin trên bản đồ: đầu bảng đứng yên, chỉ thân bảng cuộn (trước cả khung zov-cards cuộn, mất đầu bảng).
- 2026-12-16 [A] Nhật ký đường đi chuyển lên giữa thanh trên (MainScreen, chỉ ở Thám hiểm; bung ra thả xuống đè bản đồ); bỏ khỏi Bảng tin và màn đang đi. Bảng tin: khung zov-cards không cuộn nữa (:has(.xinfo)), chỉ thân bảng cuộn — sửa lỗi mất đầu bảng ở cửa sổ thấp.
- 2026-12-16 [A] Bảng 'Lên đường' làm lại (OutingPicker.tsx): bảng giữa màn (portal), tab Bắt Cổ / Gom / Săn / Đặt bẫy có đếm, lưới ô tranh (GoodThumb cho Cổ / vật liệu, BEAST_ART cho thú), chấm màu chuyển, mồi có/cần; cuộn bên trong, ✕ / chạm nền để đóng. Thay thẻ chữ dài cũ.
- 2026-12-16 [A] Màn thám hiểm: thẻ động tĩnh ra giữa (ngay dưới nhân vật), to hơn, nền trong suốt; thẻ sự kiện và trận đánh cũng ra giữa (cả màn rộng), lớp thám hiểm z-index 6 trên nút phóng; `.xfield-mid > *` bỏ áp cho .modal-backdrop (trận đánh từng bị bóp thành cột trái). Bấm động tĩnh hiện thông báo kết quả 3 giây (`.xtoast`, TOAST_MS). Bảng rê chuột địa danh chuyển sang phải (dưới Hoạt động), khỏi đè nút Rút về / Bảng tin.

## 2026-12-16 · [A] Bỏ farm Cổ, bẫy chỉ làm thú mất máu, thẻ địa danh gọn
- `outing.ts` / `outingRules.ts` / `types.ts`: bỏ mục tiêu "co" và bẫy dã Cổ; bỏ `collectTrap`, `TRAP_ODDS`, `baitOf`. Bẫy chín → `springTrap` ở lượt gặp dã thú: thú mồi dụ tới, `pendingEvent.trapped`, `encounterEnemy` trừ `TRAP_HP_CUT` = 0,3 khí huyết (tự đặt, chờ chốt).
- `save.ts`: save cũ có chuyến bắt Cổ → bỏ chuyến; bẫy dã Cổ → bỏ.
- UI: OutingPicker còn Gom / Săn / Đặt bẫy; bỏ nút "Thu bẫy"; dấu bẫy trên bản đồ chỉ mở thẻ đi. Thẻ bấm địa danh chỉ tên + nút đi (thông tin chỉ hiện khi máy không có hover).
- Còn giữ (chờ người chơi): sự kiện ngẫu nhiên "Cổ hoang", tổ dã Cổ, phúc địa "Dã Cổ lộ diện".

## 2026-12-16 · [Antigravity] Vẽ lại Từ đường (lư hương trên bàn) + nhang vẽ tay + bỏ nút giữ
- Tạo 1 ảnh gộp 2 ô (`art-inbox/GT-TD-2.png`) để tiết kiệm quota: cắt ra `src/assets/art/clan/tu-duong.jpg` (lư hương đặt trên mặt bàn thờ, bỏ `tu-duong.webp` cũ) và `src/assets/art/clan/nhang.png` (3 nén nhang thủy mặc tách nền trong suốt).
- `src/data/clanArt.ts`, `src/screens/main/GreatHall.tsx`, `src/styles.css`: ghép `nhang.png` trực tiếp vào miệng lư hương, nâng cấp đốm than / ngọn nến / khói mờ; bỏ nút `.hold-btn`, thay bằng vòng gợi ý nhịp thở + vòng tiến trình nhấn giữ quanh lư hương và dòng gợi ý "Nhấn giữ vào hình để thắp hương · +3".
- `npx tsc --noEmit`, `npm test` (37/37), `npm run build` đều qua; đã dựng ảnh ghép preview kiểm tra khớp toạ độ. (Chưa mở được Chrome tự động do macOS chặn `DevToolsActivePort`).
- Tiếp tục bỏ các nút bấm/nhấn giữ dư thừa sang tương tác trực tiếp trên hình kèm vòng gợi ý ấn son: `DoThachCard.tsx` (nhấn giữ viên đá tự mài), `FusionSim.tsx` (nhấn giữ hình vật liệu để nung), `RefineSim.tsx` (nhấn giữ hình Cổ để rót chân nguyên), `ClanScene.tsx` + `GreatHall.tsx` (chạm hình Trưởng lão nhận phong/bổng lộc) + `LectureHall.tsx` (chạm hình Giảng đường nghe giảng); dùng chung style vòng gợi ý/tiến trình trong `styles.css`. `tsc`, `npm test` (37/37), `npm run build` qua hết.

## 2026-12-16 · [A] Vẽ lại ảnh thú, sự kiện dã thú, Tu luyện / Luyện hoá (Gemini web)
- Người chơi thấy ảnh Antigravity tạo (31 thú kiểu truyện tranh nhiều màu; ev-da-thu không có thú, tô màu, đai xanh; tu-luyen / luyen-hoa áo trắng sạch, mặt anime) lệch nguyên tác và kiểu 1 → vẽ lại bằng Gemini web: 8 tờ thú 2×2 (TH-TO-1…8), SK-DA-THU, TL-LH-2, TL-LH-3 = 11 lượt tạo.
- Nguyên tác dùng: Lôi Quan Lang vảy + lông đầu dựng thành vương miện (ch. 163), Dã Trư Vương to như voi lông đen bụng trắng nanh như dao (ch. 68–77), Ứng Minh cỡ chó thường da trắng hoa văn anh đào, mây dưới chân (ch. 394), Bá Hoàng to như đồi đầu như sư tử bờm như mặt trời (ch. 394), Thạch Hầu (ch. 114–116), áo quần nhân vật cũ lôi thôi. Màu nguyên tác ngoài đỏ (vảy lam / lông vàng Lôi Quan Lang, lông vàng Bá Hoàng) bỏ theo quyết định 2026-12-14; hoa văn anh đào Ứng Minh tô đỏ.
- Ghi đè đúng tên file đang dùng (beasts/*.png, events/ev-da-thu.jpg, tu-luyen.jpg, luyen-hoa.jpg), không đổi beastArt/exploreArt. `MeditationView`: AX/AY/AR 407/506/47 → 405/534/34 cho khớp khoảng trống giữa hai tay trên tranh mới. Luyện hoá giữ GU_X/GU_Y 50/54 (khớp).
- 2026-12-16 [A] Thẻ gặp dã thú: thú có tranh riêng thì khung chỉ vẽ con thú đó giữa nền giấy (bỏ tranh cảnh sói phía sau — lệch loài, bị cắt phóng to); bỏ hẳn tranh ev-da-thu (exploreArt); ô động tĩnh "Dã thú" khi soi được hiện biểu tượng giao đấu. Ô thú trong bảng Lên đường: ảnh cố định 56×56, hết đè tên.

### 2026-12-16 · [A] Nút "Sở hữu tất cả" không bật bảng luyện hóa
- `debugState.ts`: thêm cờ một lần `debugSkipAwaken`; `DebugPanel.tsx` bật cờ trước khi thêm Cổ; `MainScreen.tsx` gặp cờ thì bỏ qua cả bảng "Luyện hóa thành công" lẫn toast cho lần đổi đó.
- Đã thử bằng playwright: bấm nút → save có 485 Cổ, không hiện bảng, không lỗi console.

### 2026-12-16 · [A] Dọn art-jobs, sửa tài liệu làm song song
- Xoá 73 file việc đã `xong` / `bỏ` trong `art-jobs/` (còn trong lịch sử git). Còn lại BD-BAC-NGUYEN-2, BD-DONG-HAI-2 (`đã tạo`, chưa đưa vào game).
- `BAT-DAU.md`: bỏ đường dẫn cứng `E:\co-chan-nhan` (repo clone nhiều máy, đường dẫn tính từ gốc repo; khác máy thì pull trước, đẩy sau). [A] = Claude, [B] = Gemini (cả mục C `CLAUDE.md`). Chờ người chơi chốt lại việc của [B].
- 2026-12-16 [A] Tạo ảnh: bỏ Antigravity, Claude điều khiển Chrome tạo trên Gemini web (tài khoản người chơi chỉ định) — `art-jobs/README.md`, skill `prompt-anh-gemini`, agent `art-prompter`, `QUYET-DINH.md`. Thêm `GEMINI.md` cho [B]; `BAT-DAU.md` ghi chú phần chỉ dành cho Claude. Xoá `tools/agy-chat.sh` (không còn dùng).

### 2026-12-16 · [A] Đi đường tốn thời gian thật
- `game/journey.ts` (mới, không import progression): `tickJourney` (vòng tick, cả offline), `stopJourney` (Dừng chân), `journeyLeg` / `journeyLeft`. Trường save mới `travel: Journey | null` (types / newProgress / save.ts), hoạt động mới `"di-duong"` (thể lực không hồi; `setActivity` chặn khi đang đi).
- `worldTravel.ts`: `commitTravel` → `startTravel` + `startWalk` (khởi hành, trừ chi phí lúc đi), `planSec`, `FLY_SPEED`; `zoneWalk.ts` bỏ `commitWalk`; `explore.travelTo` (thương đội) cũng thành chuyến 30 phút. `TRAVEL_SEC_PER_STAMINA` = 60 ở `data/zoneLinks.ts`.
- `WorldMap.tsx`: bỏ hoạt cảnh vài giây; dấu nhân vật đi theo thời gian thật, thẻ "Đi tới … · Còn …", nút đi có thời gian. Người chơi yêu cầu: thanh đáy (`ExploreTab`) khi đang đi: thanh thể lực thành thời gian còn lại (ngắn dần, tên nơi đến rút gọn "…"), chỗ nút Lên đường thành nút Dừng chân; bỏ nút trên thẻ bản đồ. Màn ≤640px: cụm nút phóng bản đồ nâng lên `bottom: 176px` (trước đè nút Lên đường). Sửa thêm (người chơi yêu cầu): khổ ≥900px thanh đáy được xuống hàng (`.xctl` wrap, ô thể lực co 220 → tối thiểu 150px, cụm Tự đi / Túi / Khu khác dạt phải) thay vì tràn; khổ 641–1279px cụm nút phóng dời sang góc trái, `bottom: 120px`. Soát 390, 900, 1024, 1440: không chồng nhau. Test `tests/journey.test.ts`; test cũ dùng hàm bọc "khởi hành rồi tua đủ giờ". Soát 390×844 bằng Edge headless (Chrome không mở được dev server trên máy này), không lỗi console.
- 2026-12-16 [A] Rê chuột vào điểm trong khu đang đứng (đã tới / đang ở) cũng hiện bảng thông tin như địa danh: dã thú, dã Cổ, sản vật, lời tả, đi mất bao lâu (`WorldMap.tsx`). Điểm còn sương không hiện. Bảng rê chuột dời `right: 64px → 96px` cho khỏi đè cột nút bên phải.
- 2026-12-16 [A] Người chơi yêu cầu: chỉ về sơn trại khi đang đứng ở nơi xuất phát (Cổng sơn trại của núi nhà) và không đang đi đường. `explore.villageBlock`; nút sơn trại ở `ExploreTab` mờ khi ở xa, bấm thì báo "Phải về tới Cổng sơn trại…" (thêm dòng hiện chữ của `setBlock` khi không có cảnh báo khác — trước đây chữ này không được in ra). Thương đội "Về núi nhà" giữ nguyên (30 phút, tới Cổng sơn trại). Test `tests/village.test.ts`.

### 2026-12-16 · [A] Đường chỉ đỏ trên bản đồ đi qua đúng từng điểm
- `WorldMap.tsx`, chỉ sửa hàm `routePathGeom`: thay cong bậc hai (lấy điểm làm điểm kéo, chỉ đi qua trung điểm) bằng Catmull-Rom → Bézier bậc ba, đi qua đúng mọi điểm. Thêm hằng `ROUTE_TENSION = 6`. Đường xem trước và đường đang đi đều dùng hàm này.
- (áp lại) Bản sửa `routePathGeom` bị ghi đè khi [B] lưu `WorldMap.tsx` từ bản cũ, nay đã áp lại. **[B] nhớ đọc lại file trước khi ghi**, đừng thay lại hàm này.

### 2026-12-16 · [A] Bản đồ lớn: đường chỉ đỏ khi rê huy hiệu khu, khi đang đi, Dừng chân ở chặng gần nhất
- `WorldMap.tsx`: rê chuột / chạm huy hiệu khu lớn (Thanh Mao, Thương đội, Tam Xoa, Nam Cương…) thì vẽ tuyến tới cổng khu, kết thúc ở viền huy hiệu (`AREA_SEAL_DY/R`). Đường chỉ đỏ thành Catmull-Rom (`routeSeg`/`segTail`/`routeAt`): nhân vật đang đi chạy đúng trên đường đã xem trước, phần còn lại là khúc sau của chính đường đó (trước đây chạy thẳng và vẽ lại từ chỗ đứng nên đổi hình). Bỏ kiểu uốn cong cho tuyến hai điểm.
- `journey.ts` `stopJourney`: quá nửa đoạn thì đi nốt tới chặng kế rồi dừng (vẫn mất đủ thời gian đoạn đó, không thành mẹo đi tắt), trả thể lực các đoạn sau; chặng kế là đích thì không đổi. Chưa quá nửa: như cũ. Nút trong `ExploreTab.tsx` đổi chữ theo đó ("Sắp tới nơi" thì khoá). Test thêm trong `tests/journey.test.ts`.
- Chỉnh thêm: đi tới vùng của khu khác (vùng bị ẩn khi đang ở khu khác, ví dụ "Cổng sơn trại") thì đường chỉ đỏ và dấu nhân vật đi tới huy hiệu khu đó (`inBadge` / `routeNodeAt`). Rê huy hiệu khu giờ vẽ một đoạn thẳng tới huy hiệu, khớp với đi theo thương đội (`travelTo`, 2 điểm), không vẽ đường mòn nữa.

### 2026-12-16 · [A] F5 không tự đưa vào sơn trại khi đang ở ngoài
- `MainScreen.tsx`: trước đây F5 luôn mở tab Tu luyện (nằm trong Sơn trại › Nhà), chưa có bản mệnh Cổ thì mở bản đồ sơn trại, bất kể đang đứng đâu. Nay chỉ khi đứng ở Cổng sơn trại (`atHomeGate`) mới mở như cũ; ở nơi khác mở bản đồ lớn (tab Thám hiểm). Đã thử F5 ở Cự Nhân sơn, Tam Xoa (→ bản đồ lớn) và Cổng trại (→ như cũ).
- Đổi tiếp (người chơi yêu cầu): bấm huy hiệu khu lớn trên bản đồ giờ **đi bộ theo đường mòn** qua các địa danh tới cổng khu (`travel(gate, "bo")`, thể lực / thời gian như đi địa danh), không còn đi thẳng một mạch theo thương đội (`travelTo`, 30 thể lực). Khoá vực bích / chuyển của khu vẫn giữ. Rê huy hiệu vẽ tuyến đường mòn, điểm cuối ở huy hiệu. Nút "Khu khác" ở thanh đáy (`ExploreTab.tsx`) vẫn dùng `travelTo`: chưa đổi, chờ người chơi chốt.
- Bỏ nút "Khu khác" (người chơi chốt): `ExploreTab.tsx` bỏ các nút đi theo thương đội (Về núi nhà / Thương đội… −30 thể lực); nút đổi tên "Thêm", chỉ còn Cất ◆ + vật liệu và Tỉ lệ rơi. Tới khu khác chỉ còn đường mòn trên bản đồ lớn. `travelTo` trong `explore.ts` không còn chỗ nào trên giao diện gọi (test journey vẫn dùng), để nguyên.

### 2026-12-16 · [A] Tranh bản đồ 5 khu lớn mới (Gemini web)
- File việc `art-jobs/BD-THUONG-THANH`, `BD-NGHIA-THIEN`, `BD-THIET-THANH`, `BD-HO-TIEN`, `BD-VUONG-DINH` (kiểu 2, dữ kiện nguyên tác đọc từ sagaofgu, ghi chương trong mục Nguồn). Ảnh gốc ở `art-inbox/`, đã cắt 16:9 → 3:2, 1536×1024 vào `src/assets/art/zones/` (thuong-gia-thanh, nghia-thien, thiet-gia-thanh, ho-tien, vuong-dinh).
- **Chưa đưa vào game**: chưa có khu (EXPLORE_ZONES, vùng con, `pos`, thú / vật liệu, ZONE_MAPS, huy hiệu). Vị trí các vùng trong prompt (% trái / trên) dùng làm `pos` khi dựng khu.

### 2026-12-16 [A] Claude — dựng 5 khu lớn nguyên tác
- Thêm khu thành Thương gia, Nghĩa Thiên sơn, thành Thiết gia (Nam Cương), phúc địa Hồ Tiên (Trung Châu), Vương Đình (Bắc Nguyên): `exploreZones.ts` (vùng mượn bảng rơi của vùng sẵn có cùng kiểu qua `as`, `ROUTE_AREAS`, `MOVED_SITES`), `zoneLinks.ts` (đường nối điểm lớn ↔ đường farm, icon), `worldMap.ts` (`AREA_AT`), `zoneMaps.ts`, huy hiệu `places/khu-*.webp`, `WorldMap.tsx` (`AREA_SHORT`, `AREA_BADGE`).
- Bỏ 7 địa danh nhỏ trùng trong `worldSites.ts`; `save.ts` chuyển save cũ đang đứng / đã tới / đang đi qua chỗ cũ sang vùng của khu mới.
- `worldTravel.ts`: cổng khu nối thêm ra các địa danh gần nhất không đòi chuyển cao hơn cổng (thành Thiết gia, Nghĩa Thiên trước đó bị kẹt sau địa danh tứ chuyển).
- Vẽ lại tranh Hồ Tiên (núi pha lê) và Vương Đình (màn gió không hoa văn). Test mới ở `tests/worldmap.test.ts`.

### 2026-12-16 · [A] Sửa lỗi đi bộ tới sơn trại mà không mở màn trại
- Nguyên nhân: `WorldMap.tsx` đoán "đã tới" theo tick trước còn ≤ 2 giây, trong khi một tick nhảy tới 5 giây (tab chạy nền) hoặc hơn (DEV tua nhanh). Trượt thì đứng lại ở cổng, phải đi lại từ đầu.
- Sửa: `arrive()` trong `journey.ts` ghi cờ `Progress.villageArrived` (types, newProgress, save mặc định false); `MainScreen.tsx` thấy cờ thì mở màn trại rồi xoá cờ. Bỏ `Journey.enterVillage` và prop `onVillage`. Test ở `tests/journey.test.ts`.
- `tools/run-tests.mjs`: thay `import.meta.glob` (dùng trong `guArt.ts` / `itemArt.ts` / `placeArt.ts`) bằng hàm rỗng khi test, vì esbuild không có hàm này (trước đó cả 39 file test lỗi).

### 2026-12-16 · [B] Tinh chỉnh sắc phẩm cấp, khóa hành động khi lên đường/ngoài trại và thêm Tự chiến
- Tinh chỉnh bảng màu 5 bậc phẩm cấp theo sắc khoáng thạch nguyên tác trên nền giấy Tuyên (`itemRarity.ts`, `styles.css`).
- Khóa di chuyển bản đồ & hoạt động xung đột khi đang lên đường/bận (`ExploreTab.tsx`, `worldTravel.ts`, `zoneWalk.ts`, `inheritance.ts`, `lair.ts`, Tam Vương); thêm nút `Tự chiến` khi gặp dã thú (`OutingPicker.tsx`, `ExploreTab.tsx`).
- Bắt buộc ở sơn trại mới được nhận/trả nhiệm vụ và khóa mọi nút `goTo` đi tắt vào trại khi đang ở ngoài (`home.ts`, `questBoard.ts`, `mainQuest.ts`, `MainScreen.tsx`, `QuestTracker.tsx`, `QuestTab.tsx`, `MainQuestCard.tsx`, `ItemHelpModal.tsx`, `SceneDialog.tsx`).

### 2026-12-16 · [B] Nâng cấp chiến đấu, Khách điếm 6 mỹ nữ và nhạc nền toàn game
- Chiến đấu (`killerMoves.ts`, `battle.ts`, `ManualBattle.tsx`): sát chiêu hỏng phản phệ 8% khí huyết + 50% chân nguyên; thêm bộ lọc Công/Thủ/Phụ trợ, ô tìm tên Cổ/sát chiêu và chú thích hiệu ứng có lợi/bất lợi cho 2 bên.
- Khách điếm (`InnCard.tsx`, `src/assets/art/inn/my-nu-1..6.png`, `meduko-healed.mp3`): tạo hình 6 mỹ nữ che mặt (6 khuôn mặt, 6 kiểu tóc, 6 y phục khác nhau) kèm tương tác troll Nhã Gian VIP.
- Nhạc nền chung (`BgmPlayer.tsx`, `App.tsx`, `src/assets/audio/bgm.mp3`): luôn tự động phát và lặp lại xuyên suốt game kèm nút tắt/mở và chỉnh âm lượng.

### 2026-12-16 · [B] Tích hợp Supabase (Thông báo toàn máy chủ & Sổ khách Nhã Gian) và chặn kéo thả hình
- Tích hợp Supabase PostgREST (`supabase.ts`, `announcements.ts`, `AnnouncementDock.tsx`, `innLog.ts`, `docs/supabase-setup.sql`, `.github/workflows/deploy.yml`): phát thông báo chung tới mọi người đang chơi và đồng bộ Sổ khách Nhã Gian nhiều máy.
- Chặn kéo thả mọi hình ảnh toàn game (`main.tsx`, `styles.css`).

### 2026-12-17 · [B] Tích hợp PixelFX, La bàn Thiên Cơ, cải thiện chiến đấu và sửa lỗi di chuyển
- Tích hợp `pixelfx` cho chiêu thức theo lưu phái, trạng thái chiến đấu, thông báo thu thập (`pixelFx.ts`, `PixelFxCanvas.tsx`, `BattleStage.tsx`, `ManualBattle.tsx`, `MainScreen.tsx`) và thêm trang thử 244 hiệu ứng (`PixelFxShowcase.tsx`, `?fx=1` / nút trong DEV).
- Thêm La bàn Thiên Cơ cổ phong hiển thị thời tiết theo vực trên bản đồ (`WorldMap.tsx`, `styles.css`); đồng bộ thông báo nhặt vật liệu giống thông báo thu thập (`ExploreTab.tsx`).
- Chỉnh nhịp chiến đấu trọn vẹn hiệu ứng kèm tốc độ `1×/2×`, thêm hiệu ứng triệu hồi hình Cổ trùng khi xuất chiêu, giữ nhân vật đứng yên đổi tư thế (`BattleStage.tsx`, `ManualBattle.tsx`).
- Sửa lỗi `roadPath` chặn điểm sau đường farm (`worldTravel.ts`), sửa `tripTime` theo giây (`journey.ts`), chỉnh `TRAVEL_SEC_PER_STAMINA = 5` (`zoneLinks.ts`) và cho huy hiệu nhân vật trượt mượt bám sát đường chỉ đỏ (`WorldMap.tsx`).

### 2026-12-17 · [B] Tích hợp sơn thủy động Shanshui, chuyển cảnh Mây Phủ & âm thanh cổ phong
- Tích hợp 10 cảnh sơn thủy thủy mặc động từ `Leonxlnx/shanshui` (MIT) vào `src/art/shanshui/`, tối ưu `texSubImage2D` và hỗ trợ phát video vòng lặp giải mã phần cứng (`shanshuiMedia.ts`, `ShanshuiCanvas.tsx`); xuất và gắn video `s09.webm` + `s09-poster.jpg` cho Màn hình Tiêu đề (`TitleScreen.tsx`) và nền Bế quan tu luyện (`CultivationTab.tsx`), cùng nền sân đấu theo Ngũ Vực (`BattleStage.tsx`).
- Nâng cấp chuyển cảnh `Veil.tsx` sang hiệu ứng Mây Phủ (4 tầng mây + 15 câu tu tiên/tu ma nguyên tác), gắn cho chuyển cảnh trong `MainScreen.tsx`, bỏ màn chờ boot trong `index.html`.
- Thêm âm thanh cổ phong tổng hợp Web Audio (`ancientSfx.ts`: gió mây, cổ tranh, chuông đồng) và mở rộng trang `?fx=1` (`PixelFxShowcase.tsx`, `ShanshuiLibGallery.tsx`) với 4 tab: 10 cảnh sơn thủy (kèm xuất video), chuyển cảnh & âm thanh + 12 module vẽ trực tiếp, 26 FX đang dùng và 244 FX của `pixelfx`.

### 2026-12-18 · [A] Thử nghiệm: người chơi Nam Cương dùng riêng tranh vực làm bản đồ lớn
- `maps/nam-cuong.jpg`: ảnh 2:1 của người chơi, thu vào khung 1536×1024 (dải mây trên dưới), đã xoá dấu Gemini.
- `worldMap.ts`: `SOLO_MAP` (tranh, khung nhìn), `SOLO_SITE_AT` + `siteAt()` (18 địa danh đặt lại theo ghi chú người chơi, chỉ cho người chơi vực đó); `areaRect` dùng tranh riêng cho khu của vực nhà. Thanh Mao Sơn chuyển về thác nước góc đông nam; ghim thế lực, khu, nhãn (`regionMaps.ts`, `regionLabels.ts` có `on`) theo ghi chú.
- `WorldMap.tsx`: bản đồ riêng thay tranh Ngũ Vực / tranh khu, ẩn vực khác, ghi tên chưa có điểm đến; `useWorldCamera` nhận khung `bounds`; la bàn lấy vực nhà.
- `worldTravel.ts`: cổng khu nối thêm tới địa danh gần nhất có chuyển thấp nhất của vực (không có thì tam / tứ chuyển Nam Cương kẹt hết đường). Test: nâng thể lực mẫu siteTrip 200 → 400, journey chọn nơi tam chuyển.
- Bỏ lớp "khu" trên bản đồ riêng (người chơi chọn "rải vùng ra bản đồ"): mọi vùng của các khu trong vực vẽ như địa danh, có tên; không còn huy hiệu khu, không còn nút Cổng sơn trại (cổng gộp vào huy hiệu sơn trại, luôn hiện). Vùng rải rộng hơn (`SOLO_AREA_W = 240`); thể lực đi giữa hai vùng cùng khu vẫn tính theo cỡ khu thường (`areaBaseW`), vực khác không đổi.
- Cổng khu nhà gộp hẳn vào sơn trại: huy hiệu sơn trại đặt đúng chỗ cổng (`villageLocalPos`), thanh đáy ghi tên gia tộc thay "Cổng sơn trại" (`placeName` trong `worldMap.ts`, dùng ở `ExploreTab.tsx`). Đã xem khung 390×844 với save Cổ Nguyệt và Võ gia, không lỗi console.
- Thú và Cổ trên bản đồ (người chơi chốt: bỏ chấm nhỏ, ai tới trước được trước, giới hạn = khung giờ + thể lực + chuyển, bỏ thám hiểm theo lượt ở bản đồ riêng): `game/spawns.ts` (hàm thuần, hạt giống vực + khung 2 giờ, bản ghi `SpawnClaim`), trường save `spawnClaims`, `reachableNodes` (chỉ hiện chỗ có đường), ảnh dã thú / Cổ / vật liệu trên bản đồ, thẻ Đi tới / Săn / Bắt / Nhặt, HelpTip `thu-co-ban-do`; ẩn nút Lên đường, tắt luật vượt đường farm trên bản đồ riêng. Test `tests/spawns.test.ts`.
- CLAUDE.md: bỏ chữ "idle" theo yêu cầu người chơi.
- Chờ người chơi chốt: 27 địa danh nguyên tác chưa ghi chú vẫn ở toạ độ cũ; Cự Vũ Sơn ghép với Tụ Vũ sơn.
- Bản đồ riêng Nam Cương, đợt sau:
  - Thú / vật phẩm rải theo lưới khắp tranh, chừa lề viền (`SPAWN_CELL` 55, `SPAWN_REACH` 200, `SPAWN_EDGE` 90, `SPAWN_BEAST_SHARE` 0.5, trong `spawns.ts`). Mỗi con gắn với chỗ gần nhất có vị trí cố định; khu nhà chung nc-* thì bỏ.
  - Tầm nhìn nhỏ: dùng `soloSight` (`worldTravel.ts`) và `SOLO_SIGHT` / `SOLO_FRONTIER` (`worldMap.ts`). Mỗi chỗ đã tới hé thêm 2 chỗ gần nhất chưa tới nên không bị kẹt.
  - Bỏ đường nối: đi thẳng một đoạn tới chỗ đã thấy. Chỗ còn sương thì chặn.
  - Chỉ hiện con nằm ở chỗ đã hết sương và đủ điều kiện, không còn hình khoá.
  - Phóng to tối đa bằng mức tranh khu vừa khung; thu nhỏ vẫn được.
  - Bảng dev: "Mở hết vùng" thành nút bật/tắt (tắt thì trả lại số cũ). Khi bật, mở thêm các địa danh trong vực.
  - Test journey / siteTrip tắt bản đồ riêng để thử luật đường nhiều chặng. Test worldmap coi như đã đi khắp vực.
  - Sửa lỗi "mới vào xung quanh không có gì":
    - Vị trí thú / vật phẩm tính theo nhân vật, nên khu nhà chung nằm ở ấn của từng người. Id kèm tên chỗ.
    - Chỗ nào lưới chưa phủ thì được bù 1 món (`SPAWN_PAD` 24).
    - Chỗ hé ra chỉ chọn trong chỗ có món.
    - Hiện con thuộc chỗ đã thấy. `SPAWN_REACH` 200 → 120.
  - Bảng dev có thêm nút "Về mặc định": `newProgress(c)`, giữ nhân vật, tắt các nút dev đang bật.
  - Thời gian đi trên bản đồ riêng tính thẳng theo quãng đường: `SOLO_WALK_SEC_PER_PX` 1.5, tối thiểu `SOLO_WALK_MIN_SEC` 10 giây. Thể lực vẫn tính như cũ.
  - Hình thú / vật phẩm bỏ nền tròn, chỉ để hình với viền trắng ôm theo dáng.
  - Sửa lag khi mở hết vùng (khoảng 246 hình):
    - Hình thú / vật phẩm nằm trong lớp `.wmap-spawns`. Lớp chỉ dời theo máy quay; mỗi hình đặt chỗ bằng transform theo `--z`. Danh sách nút được ghi nhớ.
    - Đo được: kéo 60 khung hình/giây, cuộn phóng khoảng 58 khung hình/giây.
  - Bày theo bầy và bãi, theo địa hình (người chơi chọn, có tham khảo kiểu bố trí chung của game thế giới mở):
    - Lưới cụm `SPAWN_CELL` 100.
    - Bầy thú `SPAWN_PACK` 2–4 con cùng loài; bãi `SPAWN_PATCH` 2–3 món cùng loại; dã Cổ đi lẻ.
    - Bán kính cụm `SPAWN_CLUSTER_R` 16.
    - Cả cụm lấy từ bảng của chỗ nó nằm.
  - Đi tới đúng hình:
    - Thêm trường save `soloAt` (types / newProgress / save `??= null`). Journey có thêm `from` / `to`, TravelPlan có `to`.
    - Thể lực và thời gian tính từ chỗ đứng tới hình. Tới nơi thì đứng tại hình. Săn / nhặt được trong vòng `SPAWN_NEAR` 40.
    - Đường chỉ và dấu nhân vật vẽ theo đúng các điểm đó.
  - Sửa lỗi không bấm được hình: lớp `.wmap-ov` tắt chạm, nút món phải bật lại `pointer-events`.
  - Không đặt thú / vật phẩm trong thành, trại (`SPAWN_TOWN_R` 45 quanh ấn thế lực và cổng khu). Không đè nhau (`SPAWN_GAP` 16). Lùi vào trong viền tranh (`SPAWN_INSET` 54).
  - Nhiều thú hơn: `SPAWN_BEAST_SHARE` 0.65, `SPAWN_CELL` 85. Mỗi chỗ được bù một bầy nhỏ và một món.
  - Đứng tại hình thì thẻ món đặt bên dưới để không che dấu nhân vật.
  - util.test.ts có test chiến đấu lúc qua lúc lỗi ("bom ném mở màn", "Quang Lan trói chân"); chạy lại thì qua. Chưa sửa.
  - Tầm nhìn đi theo người: điểm tan sương đặt tại `herePos`, kể cả khi đứng ở hình.
    - `soloSees` (`worldTravel.ts`): món trong vòng `SOLO_SIGHT.here.r` (100) quanh chỗ đứng thì hiện và đi tới được, dù chỗ gắn với nó chưa được hé.
    - Đo lưới 60px: 230/253 điểm có món trong vòng 70px. 13 điểm (chủ yếu hàng trên, sát mép) xa mọi chỗ đứng hơn 120px nên trống.
  - Thẻ thú / vật phẩm: chạm vào chỉ còn nút (Đi bộ tới, hoặc Săn / Bắt / Nhặt); tên, loại, chỗ chuyển sang thẻ nhỏ khi rê chuột (`.wmap-spawn-tip`). Nút "?" của thẻ bị bỏ theo, chờ người chơi chọn chỗ đặt lại (`HELP["thu-co-ban-do"]` vẫn giữ).
  - Thời gian đi bộ trên bản đồ riêng còn 1/4: `SOLO_WALK_SEC_PER_PX` 1.5 → 0.375, `SOLO_WALK_MIN_SEC` 10 → 3 (3 = 10/4 làm tròn lên, tự đặt).
  - Bỏ đoạn đi bộ vào trại trên bản đồ riêng: `villageLegCost` trả 0, đứng ở cửa trại bấm "Vào trại" là vào ngay, không tốn thể lực. Test trong `spawns.test.ts`.
  - Người chơi chốt: `SOLO_WALK_SEC_PER_PX` = 0.175. Nút "?" của `thu-co-ban-do` đặt cạnh la bàn (`.wmap-compass-row`, chỉ hiện trên bản đồ riêng). Đã viết lại chữ hướng dẫn: bầy / bãi, không có trong thành, rê chuột xem tên, vào trại ngay.
  - Chống kẹt trên bản đồ riêng (người chơi báo: tới Thác độc thì hết chỗ đi). Có hai nguyên nhân:
    - Ở 1 chuyển chỉ 41–42/466 món lấy được. Vét quanh rồi thì sương không hé món nào.
    - Món còn lại ở xa hơn 100 thể lực.
  - Cách sửa:
    - `soloGuide` (`worldTravel.ts`) luôn hé `SOLO_GUIDE` = 3 cụm gần nhất lấy được (mỗi cụm một món, cách nhau ≥ `SOLO_GUIDE_GAP` = 60px, tự đặt). `travelBlock` / `planTravel` nhận thêm `now`.
    - Không đủ thể lực thì `planTravel` trả chuyến "đi một đoạn" (`aim` = đích thật, `to` = điểm dừng, tiêu hết thể lực đang có).
    - `startTravel` trừ đúng `plan.cost`.
    - Vét sạch mọi món hợp tu vi trong khung giờ thì hiện dòng báo `.wmap-empty` kèm giờ làm mới.
  - Test `spawns.test.ts`: mô phỏng vét sạch rồi đi tiếp, thể lực tối đa 100. Không có dẫn đường thì kẹt ở bước 1; có thì qua.
  - Thú yếu ở vùng cao chuyển (người chơi yêu cầu):
    - Ô lưới thuộc chỗ có `minRank` > 1 có `SPAWN_WEAK_SHARE` = 0.35 (tự đặt) là bầy thú 1 chuyển. Bầy lấy từ bảng của chỗ 1 chuyển gần nhất và gắn vào chỗ đó; mã có dạng `:w…`.
    - Không đổi khoá chuyển: người 1 chuyển đi tới và săn như ở chỗ 1 chuyển.
    - Ba gia 1 chuyển đứng ở Thác độc: trước không thấy gì bên phải, giờ thấy 51 món.
    - Test: nới hai test cụm cho bầy thú yếu (ở xa chỗ gắn) và cho cụm bị đẩy khỏi thành.

## 2026-12-18 · [A] Sương trắng hơn, chỗ chưa tới không lộ thú / vật phẩm, thông báo ra giữa màn hình
- `FOG_ALPHA` 0.55 → 0.85 (người chơi chốt).
- Bản đồ riêng: `soloView` (`worldTravel.ts`) chỉ hiện món nằm ở chỗ đã tan hẳn sương (`soloClear`: vòng tầm nhìn quanh mình, quanh chỗ đã đặt chân, quanh sơn trại). Ba món dẫn đường ngoài sương thành dấu "?" (`.wmap-spawn.is-fog`), bấm đi tới được.
- Vòng tầm nhìn luôn có chỗ để đi: không còn món nào cách 40–100px thì `ringSpawns` (`spawns.ts`) sinh một dã thú / vật phẩm lẻ trong vòng. Lưới ô `RING_CELL` = 40px, sinh trong `SOLO_RING_FILL` = 0.85 bán kính vòng (tự đặt). Cố định theo khung giờ + ô nên đi tới vẫn là món đó.
- Bỏ thanh cảnh báo `zov-warn` ở tab Thám hiểm: lý do không đi được, bắt / nhặt được, cảnh báo trạng thái (báo một lần khi vừa xuất hiện) đều đi qua `pushToast`. CSS `.zov-cards` giờ không còn dùng (để nguyên).
- Chưa xem trên khung 390×844 (Chrome chưa kết nối).

## 2026-12-18 · [A] Bỏ gói phaser
- Gỡ `phaser` khỏi package.json. Xoá phần diễn trận bằng Phaser và file chỉ nó dùng: `combat/PhaserStage.tsx`, `combat/CombatScene.ts`, `combat/rig.ts`, `assets/loader.ts`, `assets/manifest.ts`, 4 ảnh `assets/sprites/` (cultivator-nam/nu, wolf, thunder-wolf), CSS `.phaser-host`.
- `CombatTab.tsx` (đang ẩn) chỉ còn hiện trận bằng nhật ký chữ: bỏ nút Hoạt ảnh / tốc độ, nút Bỏ qua. README, CLAUDE.md bỏ phần Phaser.
- Dọn thêm: `FIGURE_FRAME`, `BEAST_FRAME` trong `art/ink.ts` thôi export (chỉ dùng nội bộ); xoá store `combatAnimating` (`gameStore.ts`) và hai điều kiện `!animating` trong `MainScreen.tsx`.

## 2026-12-18 · [A] Bỏ mã shanshui, chỉ giữ cảnh s09
- Xoá `src/art/shanshui/` (engine WebGL2 + 10 cảnh + lib), `ShanshuiCanvas.tsx`, `ShanshuiLibGallery.tsx`, `data/shanshuiMedia.ts`, thư mục `assets/art/shanshui/`; tab "Sơn thủy Shanshui" và mục "12 module thủy mặc" trong `PixelFxShowcase.tsx`; CSS shanshui.
- Giữ s09 (người chơi yêu cầu): video xuất sẵn `assets/art/s09.webm` + `s09-poster.jpg`, phát bằng `<video>` ở màn tiêu đề và nền lúc bế quan (`TitleScreen.tsx`, `CultivationTab.tsx`, CSS `.s09-bg`, `.cult-s09-bg`). Ghi công trong CREDITS.md.
- Màn chiến đấu bỏ nền sơn thủy động theo vực; gỡ prop `regionId` của `BattleStage` (chỉ dùng cho cảnh đó).

## 2026-12-18 · [A] Quái thú đứng yên khi chiến đấu
- Bỏ `animation: bIdleBob` trên `.bstage-ink .bfig-e img` (styles.css). Vẫn giữ chuyển động lúc ra đòn / trúng đòn / né / ngã; nhân vật mình vẫn nhấp nhô.
- Bổ sung: quái thú cũng không lao tới / giật / né / phóng to khi ra đòn, trúng đòn (rule `.bstage.bstage-ink .bfig.bfig-e.a-*` → `animation: none; transform: none`). Giữ loé sáng khi trúng đòn, ngã khi chết, rung cả sân khi đòn nặng.
- Bỏ rung sân đấu (cả nhẹ lẫn nặng): gỡ `shake` khỏi `stageEvent` / state trong `BattleStage.tsx`, xoá CSS `.bstage.is-shake-*` và keyframes `bShakeLight`, `bShakeHeavy`.

## 2026-12-18 · [A] Hiệu ứng chiến đấu thủy mặc (người chơi chọn 1 2 4 9 10)
- `BattleStage.tsx`: mực bắn sau lưng bên trúng đòn (vẽ trên canvas nền, `INK_FADE_MS` = 2000); bạo kích dừng khung `HITSTOP_MS` = 80 (canvas thôi vẽ + lớp `.is-hitstop` dừng hoạt ảnh CSS); đòn chém bay thì mực / dừng khung lúc chạm; thú bị hạ để lại vũng mực `INK_POOL_MS` = 3200. Số tự chế.
- Số sát thương nét cọ (`--brush`): thường mực đen 30px, bạo kích son 40px kèm nhãn "Bạo kích" chữ thường (phông Ma Shan Zheng thiếu dấu tiếng Việt).
- `ManualBattle.tsx`: thanh khí huyết hai bên có `.bdark-trail` (vệt mực, trượt sau 0,45s trong 0,6s).
- Thú bị hạ tan thành mực (`bInkDissolve` 1,4s) thay cho ngã xoay. Chưa xem trên trình duyệt (Chrome chưa kết nối).

## 2026-12-18 — [A] Dã thú tự sinh quanh người, vật liệu mọc lại, thẻ rê chuột
- Bỏ bầy thú rải khắp bản đồ (`buildSpawns` chỉ còn vật liệu / dã Cổ, giữ mật độ cũ bằng `SPAWN_ITEM_SHARE` = 0.35). Bỏ `SPAWN_PACK`, `SPAWN_BEAST_SHARE`, `SPAWN_WEAK_SHARE`, `ringSpawns`.
- `ringBeasts` (`spawns.ts`): dã thú tự sinh trong vòng tầm nhìn (bán kính `SOLO_SIGHT.here.r × SOLO_RING_FILL`). Lưới `RING_CELL` 40px, mỗi ô `BEAST_CELL_CHANCE` = 0.3; lượt `BEAST_SLOT_MS` = 10 phút (qua lượt con chưa săn bỏ đi, `Spawn.until`, `spawnBlock` báo "bỏ đi"). Chuyển thú theo chuyển nhân vật `BEAST_TIER_WEIGHT` = yếu hơn 1 chuyển 25% / ngang 60% / mạnh hơn 1 chuyển 15%. Vòng luôn có ≥1 con cách > SPAWN_NEAR; con dưới chân luôn giữ.
- Vật liệu mọc lại: nhặt xong vật liệu dưới bậc `REGROW_LIMIT_TIER` = 3 (Hiếm) thì món cùng loại mọc cách `REGROW_DIST` = 40–90px. Suy từ `spawnClaims` (id `<id>+`), không thêm trường save. Dã Cổ, vật liệu Hiếm trở lên không mọc lại.
- Thẻ rê chuột (`WorldMap.tsx`): thú → chuyển, mạnh / ngang / yếu, chỉ số, gợi ý đối phó (`beastIntel`, ngưỡng `INTEL_HEAVY_HIT` 0.2, `INTEL_TOUGH` 0.5). Vật liệu / dã Cổ → bậc hiếm, đang có, mọc lại không, cổ phương dùng (`itemIntel`). Thẻ chạm thú cũng hiện dòng mạnh / yếu.
- Help `thu-co-ban-do` cập nhật. Tất cả số trên tự chế, chờ người chơi chốt.
- (tiếp) Dã thú vẫn đi theo bầy: mỗi ổ trong vòng ra `BEAST_PACK` = 2–4 con cùng loài quanh ổ bán kính `BEAST_PACK_R` = 12px; lưới `RING_CELL` đổi 60px, ổ lệch `BEAST_DEN_SPREAD` = 0.3 ô để hai bầy kề nhau không đè. Săn từng con.
- Sương phủ lại chỗ đã đi qua: `soloSight` / `soloClear` chỉ còn tan quanh chỗ đang đứng và sơn trại; chỗ hé mờ (frontier) tính từ sơn trại + chỗ đang đứng. `seen` vẫn giữ chỗ đã tới (nhớ đường, đi lại được).
- Dấu vết "?" chỉ hiện gần người: `SOLO_GUIDE_MAX` = 200px (`worldMap.ts`).
- Không bao giờ bí: chạm chỗ trống trong vòng tầm nhìn (`spotTarget`, `worldTravel.ts`; bỏ chạm < `SPOT_MIN` = 8px) mở thẻ "Đi tới đây", đi thẳng tới điểm đó (chặng = chỗ đi tới được gần nhất). Dấu `.wmap-spot`.
- Bỏ dòng "Nhặt xong gần đó lại mọc thêm" trong thẻ rê chuột (vẫn giữ dòng "Vật phẩm giới hạn" và câu trong thông báo khi nhặt).
- Test: thêm đi thẳng lên bắc bằng chạm chỗ trống; phép thử "không kẹt" dùng chạm chỗ trống khi không có món / dấu vết gần.
- Gợi ý chạm chỗ trống (`WorldMap.tsx`): vòng son nét đứt nhấp nháy cách chỗ đứng `SPOT_HINT_DIST` = 60px (thử bắc / đông / tây / nam) kèm chữ "Chạm chỗ trống trong vùng sáng để đi tới đó"; tắt hẳn sau lần đầu đi bằng chạm chỗ trống (`seenHelp` id `cham-cho-trong`, không thêm trường save). CSS `.wmap-spot-hint`, `.wmap-spot-ghost`.
- Đổi gợi ý chạm chỗ trống (người chơi chọn): bỏ vòng son nhấp nháy + `SPOT_HINT_*`; thêm cảnh thoại lần đầu `FIRST_SCENES["cham-cho-trong"]` (hiện khi vào bản đồ riêng) và viền mực nét đứt `.wmap-reach` quanh nhân vật đúng bán kính chạm được (`SOLO_SIGHT.here.r`), chữ "Chạm trong vòng để đi" trên mép, đổi màu nhẹ (tắt khi giảm chuyển động), ẩn khi đang đi đường. Chạm trong `dialog` không mở thẻ đi tới.
- Thử gợi ý khác (người chơi chọn "bàn tay chỉ chạm"): bỏ viền `.wmap-reach`; thêm bàn tay mực SVG gõ xuống chỗ trống cách chỗ đứng `SPOT_HAND_DIST` = 60px (thử bắc / đông / tây / nam), gợn mực loang từ đầu ngón tay, chữ "Chạm chỗ trống để đi". Tắt hẳn sau lần đầu đi bằng chạm chỗ trống (`seenHelp` id `tay-cham-cho-trong`). Giữ cảnh thoại lần đầu `cham-cho-trong`.
- Đường chỉ đỏ → dấu chân mực (`WorldMap.tsx`: `routeSteps`, `InkSteps`; CSS `.ink-steps`, `.route-seal`). Lấy mẫu dọc đúng đường cong cũ, mỗi `STEP_GAP` = 24px một dấu, so le `STEP_SIDE` = 5.5px, cỡ `STEP_SCALE` = 1.6. Xem trước: dấu hiện lần lượt (45ms/dấu), đoạn thiếu thể lực mờ, đích là ấn son. Đang đi: dấu đã qua đậm rồi nhạt hết sau `STEP_TRAIL` = 10 dấu, phía trước mờ. Chạm chỗ trống giờ cũng có dấu chân xem trước. Bỏ CSS halo / base / flow / arrow cũ.
- Bỏ ấn son ở đích (người chơi yêu cầu): dấu chân kết thúc trơn, không chấm đỏ cuối.
- Con trỏ trên bản đồ: `cursor: pointer` thay `grab` / `grabbing` (người chơi yêu cầu).
- Dấu chân xem trước luôn bắt đầu ngay dưới hình nhân vật (đầu đuôi nhọn: `ME_LIFT` 34 / `ME_LIFT_SITE` 14 / `ME_TAIL` 6, khớp CSS `.wmap-me`), không từ viền huy hiệu chỗ đứng; dấu đầu đặt ngay điểm đầu tuyến. Đổi translate của `.wmap-me` thì sửa theo.
- Dã thú: mỗi ổ là một con lẻ hoặc một bầy (`BEAST_PACK_CHANCE` = 0.5, bầy `BEAST_PACK` = 2–4 con kể cả đầu đàn), một hình trên bản đồ (`Spawn.pack` = số con theo). Bỏ `BEAST_PACK_R`. Săn bầy → `pendingEvent.pack`; `encounterEnemy` (`explore.ts`) gộp bầy cùng loài bằng `groupEnemy(one, one, n, one.rank)` (giữ chuyển loài, không nâng lên PACK_RANK; luật thủ lĩnh ngã, không nô dịch). Rơi đồ bầy cùng loài lấy theo chính loài. Nhiệm vụ / đếm hạ vẫn tính 1 lần mỗi trận như bầy Lôi Quan Lang cũ.
- Loài / chuyển / số con gieo bằng hạt riêng `beast-kind:` (trước dùng chung hạt với số chọn ổ, làm ổ được chọn lệch chuyển: 31% mạnh hơn thay vì 15%).
- Ổ sát vật phẩm đang hiện thì đẩy ra (không bỏ); `soloView` thử cả vòng `SOLO_SIGHT.here.r` khi vòng nhỏ không có ổ để đi (góc / mép tranh).
- Bản đồ: bầy vẽ hai bóng cùng loài phía sau + số con (`.is-pack`, `.pack-ghost`, `.pack-count`). Thẻ rê chuột / thẻ chạm: tên "Bầy N …", chỉ số cả bầy.
- Hạ bầy: mỗi con đều tính (người chơi chốt) — `resolveEvent` (`explore.ts`) lặp đầu đàn + `pe.pack` con theo (loài `packMember` hoặc chính loài): `questOnKill`, `beastLore`, `addGoal`, `mainQuestEvent` mỗi con một lần. Áp cho mọi bầy, kể cả bầy Lôi Quan Lang khi thám hiểm (con theo tính là Điện Lang). Test trong `spawns.test.ts`.
- Thẻ đang đi đường: bỏ thanh tiến trình, giữ tên đích và "Còn … giây".
- Xoá La bàn Thiên Cơ trên bản đồ (người chơi yêu cầu): bỏ nút, bảng Thiên Khí Lục, `compassOpen`, `compassRegion`, CSS `.wmap-compass*`. Nút "?" và cảnh thoại lần đầu chuyển sang `.wmap-help` (cùng chỗ góc trên phải). `REGION_WEATHER_INFO` / `regionWeatherFx` (`art/pixelFx.ts`) giờ không còn ai dùng — để lại, chờ người chơi quyết xoá.
- Chạy thử e2e (Chrome headless 390×844) bản đồ Nam Cương: thoại lần đầu, bàn tay gợi ý, rê chuột vật liệu / thú, chạm bầy → đi → săn → đánh cả bầy → tử vong → hồi sinh, chạm chỗ trống → đi. Không lỗi console. Sửa:
  - `ExploreEventCard.tsx`: gặp bầy thì mô tả "Cả bầy dã thú chắn đường…" thay vì "Một con dã thú…".
  - Thẻ đi tới (chỗ trống / thú ở xa) đặt phía xa nhân vật (`CARD_EDGE_ROOM` = 110px sát mép trên thì đặt dưới), không che dấu nhân vật. `.wmap-site-card` `width: max-content` để sát mép phải không bị co làm nút xuống dòng.
  - Thẻ rê chuột thú / vật phẩm (`.wmap-spawn-tip`): kẹp trong khung, mẹo dài xuống dòng (max 260px).
  - Ghi nhận, chưa sửa (chờ người chơi): nhãn mạnh/yếu chỉ so chuyển (bầy 391 máu vẫn "Ngang sức" với tân thủ 77 máu); chết khi thám hiểm vẫn đứng tại chỗ dù lời kể ghi "kéo về sơn trại", trọng thương không đi được. `util.test.ts` thỉnh thoảng lỗi ngẫu nhiên (bom ném / Quang Lan), chạy lại thì qua.
- Người chơi chốt 2026-12-18:
  - Nhãn mạnh/yếu của thú (`beastIntel`, `spawns.ts`) theo `INTEL_SIMS` = 6 trận đánh thử ngầm (`simulateBattle`, seed cố định `intel:<loài>:<số con>`): thắng ≥ `INTEL_WIN_EASY` 0.8 → yếu hơn, < `INTEL_WIN_RISKY` 0.4 → mạnh hơn, còn lại ngang sức. Nhãn kèm "đánh thử thắng N/6". Thêm trường `wins`. Chữ `thu-co-ban-do` cập nhật (vars sims/easy/risky).
  - Chết khi thám hiểm → về sơn trại: `deathHome(c, p)` (`explore.ts`) đặt `areaKey` nhà, `exploreZone` cổng trại, `soloAt`/`travel` null, `villageArrived` true (mở màn trại). Áp cho trận thú và mọi `settleHp` trong `exploreTurn`/`resolveEvent`. Hang ổ (`lair.ts`) và truyền thừa (`inheritance.ts`) chưa đổi vì không có `c`.
  - Xoá `REGION_WEATHER_INFO`, `regionWeatherFx` (`art/pixelFx.ts`); hiệu ứng thời tiết trong `FX_CATALOG` vẫn còn (trang PixelFxShowcase dùng).
- Sửa viền đen mờ ở đáy bản đồ Nam Cương (màn rộng, thu nhỏ): tranh có dải mây tối trên/dưới ngoài `view`, sương (`WorldFog`) chỉ phủ tới `WORLD_H` nên dải đáy lộ ra. Ảnh vực riêng giờ có mask bỏ phần ngoài `view`, mép mờ `SOLO_EDGE_FADE` = 40px.
- Bản đồ vực riêng: tranh + sương gói trong `.wmap-solo` đúng khung `view` (bỏ dải mây tranh và dải sương phủ giấy phía trên), bốn cạnh mờ dần (`SOLO_EDGE_FADE` = 60px tranh, mask hai chiều `mask-composite: intersect`). Thu nhỏ hết thì tranh nằm giữa khung, không còn mép cứng. Thay cho mask `soloMask` trước đó.
- Thanh đi đường (`ExploreTab.tsx`) về trại hiện "Tới <tên gia tộc>" thay vì "Tới __village__".
- Giật khi phóng / thu bản đồ vực riêng: bỏ `mask-image` trên `.wmap-solo` (mask bắt vẽ lại cả tranh sang lớp riêng mỗi khung hình khi đổi độ phóng). Thay bằng `overflow: hidden` + `::after` phủ gradient màu nền `.wmap` (#efe7d6) ở bốn cạnh, nhìn như cũ. Đo CDP lúc cuộn phóng: script ~85ms / 277 khung, không có tác vụ dài; phần vẽ GPU không đo được ở headless.
- Hai mép trái / phải khung bản đồ mờ dần vào nền giấy (người chơi không muốn thấy viền): `<div className="wmap-edge">` ngay sau `.wmap-world` (trên tranh, dưới nút / hình thú), gradient cong màu --paper, rộng `min(140px, 12%)` mỗi bên. Lớp phẳng, không phóng theo tranh.
- Bản đồ riêng: đứng ở cổng trại thì vào trại ngay, không đếm thời gian (người chơi chốt). `startVillageTrip` khi `villageLegCost` = 0 trả thẳng `villageArrived` (không tạo chuyến 0 giây hiện "Còn 1 giây"); chạm huy hiệu trại lúc ở cổng là vào luôn, không mở thẻ. Vực chưa có bản đồ riêng giữ nguyên (vào trại vẫn tốn thể lực + thời gian). Test sửa trong `spawns.test.ts`.
- Chuyển cảnh lag / khựng (đo CDP 1914×1030, trại ↔ bản đồ): khung tệ nhất 400–520ms → 250–320ms (khung còn lại là lúc đổi màn, nằm dưới mây đã phủ kín), hết các tác vụ dài lặp ~61ms.
  - `sharedRun` (`inheritance.ts`) dựng lại cả đợt bí cảnh mỗi lần gọi; `actStatus`/`actAlerts` gọi 4 lần mỗi lần vẽ (cả `WorldMap` mỗi khung hình khi kéo / phóng). Giờ nhớ theo id đợt (`RUN_CACHE`, 16 đợt), trả bản sao nông.
  - `Veil.tsx`: `VEIL_IN_MS` 220 → 360 (khớp mây dâng 0.36s) để đổi màn sau khi mây phủ xong; chờ thêm 3 khung hình sau khi ảnh giải mã rồi mới rẽ mây.
  - `styles.css`: bỏ `filter: blur` trên 4 lớp `.vcloud` (to hơn màn, làm mờ lại mỗi khung hình); mây dâng 0.42/0.46s → 0.36s.
- Chạm thú / vật phẩm trên bản đồ riêng (người chơi chốt 2026-12-21): bỏ thẻ "Đi bộ tới / Săn / Nhặt". Đứng tại hình thì chạm là săn / nhặt ngay; ở xa thì đi thẳng tới (`travel`), `autoClaim` (ref) nhớ món, hết chuyến mà đứng tại hình thì tự `claimSpawn` (thú: mở thẻ trận, vẫn chọn đánh / chạy). Đi một đoạn (thiếu thể lực) thì không tự lấy. Bỏ `spawnPick`, `ME_CARD_LIFT`, CSS `.wmap-spawn.picked`, đoạn xem trước đường tới hình. Chữ `thu-co-ban-do` sửa theo. Thẻ chạm chỗ trống giữ nguyên.
- Bỏ dòng Cổ bị động (hai Cổ đầu + nút "+N Cổ" và bảng xổ) trong bảng nhân vật màn tự thao tác trận (người chơi yêu cầu 2026-12-21): gỡ JSX + `passivesOpen` (`ManualBattle.tsx`), trường `passives` của view (`battle.ts`, chỉ dùng cho phần này), CSS `.bdark-passives*`, `.bdark-pas*`. Cổ bị động vẫn có tác dụng trong trận như cũ.
- Rê chuột lên thú / vật phẩm trên bản đồ riêng (người chơi yêu cầu 2026-12-21): khung gợi ý thêm dòng "Đi bộ −X thể lực · thời gian · Săn/Nhặt thêm −2" (hoặc "Đang ở đây", thiếu thể lực chỉ đi một đoạn, hay lý do không đi được). `hoverTrip` (memo, dùng `previewRes` + `planSec`) trong `WorldMap.tsx`; CSS `.wmap-tip-trip`. Chữ `thu-co-ban-do` thêm một câu.
- Cổ bị động không còn tác dụng trong trận (người chơi chốt 2026-12-21, chọn "chỉ bỏ trong trận"): `battle.ts` bỏ cộng công / thủ / tốc từ `guBonus`, bỏ Cổ phòng ngự đỡ đòn (`guards`, `guardBlock`, `GUARD_STAGE_BONUS`), bỏ Tiểu Quang Cổ tăng Nguyệt (`boostOf`, nhãn "+% Nguyệt"), lưu phái của Cổ bị động không cộng tốc / né (`pathBonuses`), dã Cổ bị động trên thú không cộng gì (bỏ `WILD_GU_HP`, `WILD_GU_SHIELD`). `guBonus` chỉ còn `nurture` / `healRegen` / `leafPerHour`; `maxHpOf` = khí huyết thân thể. Ngoài trận giữ nguyên: trinh sát, tiện ích, Cổ cánh / Cổ chạy khi đi đường, sức tập từ Thỉ Cổ, Thỉ Cổ đẩy đá truyền thừa, 3 sát chiêu vẫn cần "1 Cổ bị động" làm Cổ phụ, dã Cổ bị động vẫn bắt được sau trận. Thẻ Cổ ghi "Bị động: không có tác dụng trong trận"; chữ thân thể (`CharacterTab`) và `CombatTab` sửa theo. Test: `loot.test.ts` thêm khối kiểm tra, `util.test.ts` / `wg.test.ts` sửa theo.
- 2026-12-22 [A] Nam Cương: tranh mới (2:1, đệm thành 3:2 nên `regionMaps.ts` có `dark: [mép, cao]` để cắt), đặt lại cờ và địa danh; đi bộ theo ô lục giác (`data/hexTerrain.ts` địa hình, `game/hexMap.ts` lưới và tìm đường, `game/hexWalk.ts` bước đi và thú bước theo, `HexLayer.tsx` lớp vẽ). File nóng đã sửa: `types.ts`, `progression.ts`, `save.ts` (trường mới `soloBeasts`), `styles.css`. Đổi tranh Nam Cương thì phải đo lại `hexTerrain.ts`. Chờ người chơi chốt con số ở QUYET-DINH.
- 2026-12-22 [A] Mô phỏng đi theo ô (`docs/ke-hoach/mo-phong-di-theo-o.html`):
  - Người chơi thấy một vùng hết sương dù chưa tới. Đó là sự kiện "Cổ Sư qua đường" → "Bắt chuyện" (hé vòng 130px ở một trong 3 chỗ cố định).
  - Người chơi chốt giữ sự kiện, cho biết rõ: camera lướt tới chỗ được chỉ trong 2,2 giây (`g.look`) rồi về nhân vật. Chỗ đó có dấu vòng chấm + chữ "Cổ Sư chỉ chỗ này" (`g.hint`), mất khi tới gần (0,6 × `SIGHT`). Câu kể ghi thêm "đã đánh dấu".
  - Thẻ thông tin tại chỗ Cổ Sư chỉ (người chơi yêu cầu). `hintInfo` cho biết:
    - địa hình ô đó;
    - khoảng mấy ngày đi bộ (`route`/`sum`), hoặc "chưa có đường bộ";
    - thú trong vòng 130px (đánh dấu con dữ);
    - đồ và số chuyện lạ trong vòng 130px.
    Thẻ cập nhật mỗi bước (`land`).
- 2026-12-22 [A] Đưa "Cổ Sư qua đường" vào game thật, chỉ ở bản đồ đi theo ô (người chơi chốt: chỉ chỗ chưa tới có đồ hợp tu vi; sự kiện tự chế):
  - `exploreEvents.ts`: `co-su-chi-duong` (`hint: true`, trọng số 3 tự đặt). `zoneEventWeight` trả 0, chỉ `roadEvent` gọi từ `hexStep` mới bốc được, khi `pickHint` tìm ra chỗ.
  - `game/soloHint.ts`: `pickHint` (chỗ chưa tới, còn sương, có đồ, có đường), `hintInfo` (địa hình, đồ, thú hay gặp, số ô, thể lực). Save mới: `soloHint`.
  - `worldTravel.ts`: `activeHint`; `soloSight` / `soloClear` / `soloSees` tính thêm vòng `SOLO_HINT` (r 130, tới trong 60px thì xoá, tự đặt).
  - `WorldMap.tsx`: `.wmap-hint` (vòng + thẻ, chạm để đi), `.wmap-hint-far` (nút chỉ hướng khi chỗ đó ngoài khung), khung nhìn lướt tới 2,6 giây rồi về.
  - `ExploreEventCard.tsx`: sự kiện chưa có tranh thì hiện tên + lời dẫn thay cho dấu "?". Sự kiện này chưa có tranh.
  - Đo ở 1 chuyển, đứng ở nhà (40 lần mỗi tộc, thể lực đi tới: ít nhất / giữa / nhiều nhất): Võ gia 26 / 128 / 154, Ba gia 26 / 72 / 94, Cổ Nguyệt 16 / 18 / 22.
- 2026-12-22 [A] Vệt sáng của nơi chưa tới trên bản đồ riêng (trước để trống) có huy hiệu "?":
  - `soloSight` trả thêm `near`; `soloUnknown` (`worldTravel.ts`) gộp các chỗ cách nhau ≤ 60px thành một huy hiệu.
  - Chạm / rê chuột hiện lời đồn mơ hồ (`rumor`, `soloHint.ts`): không lộ tên, nhưng dựa vào đồ, thú, nhiệm vụ có thật. Không có nút đi, phải tự bước tới (người chơi chốt). `hintInfo` đổi thành `spotInfo`, dùng chung với thẻ Cổ Sư.
  - Dấu "?" mất hẳn khi tới trong 60px hoặc nhặt được đồ trong 120px (`soloDone`, `worldTravel.ts`; trước phải giẫm trúng ô nên đi khỏi là hiện lại). Vật liệu mọc lại (`regrown`) không thành dấu "?" trong sương nữa.
- 2026-12-22 [A] Bản đồ riêng: nơi đã đi qua tan sương mãi (người chơi chốt, thay luật 2026-12-18 "đi khỏi thì sương phủ lại").
  - Save mới `soloSeen` (điểm đã đi qua, cách nhau ít nhất `SOLO_TRAIL_GAP` 40px); ghi lúc rời chỗ (`trod`: mỗi bước, và khi bay). Save cũ lấy các địa điểm trong `visitedZones` (`soloSeenOf`).
  - `soloDone` khi bước đổi từ 60 sang 100px (bằng tầm nhìn) để không có nơi đã tan sương mà vẫn tính là chưa tới.
- 2026-12-22 [A] Trận **Tự né đòn** (người chơi chọn từ `docs/ke-hoach/mo-phong-chien-dau.html`), nút mới ở thẻ gặp dã thú, đặt cạnh Chiến đấu / Tự thao tác. Sào huyệt, thú triều, truyền thừa, sân đấu, tổ đội chưa có.
  - `combat/dodge.ts` (mới): mô phỏng thuần theo bước 1/60 giây + `rand`. Sát thương, chân nguyên, sát chiêu, hao mòn vẫn do `createBattle` (tham số `live`, và `foeAttack(skip, hit, mult)`).
  - `screens/main/DodgeBattle.tsx` (mới), nối ở `ExploreTab.tsx` (`finishFight` dùng chung với ManualBattle); `resolveEvent` nhận `da-thu:ne-don`. Không thêm trường save.
  - Số tự đặt, chờ người chơi chốt: `TURN_SPEED` 8, `HIT_TURNS` 1,5, `HIT_RATE` 1,3, `STAGGER` 1,4 giây, `TIME_LIMIT` 120 giây, tốc độ chạy 270 + 10 × tốc độ, kiểu đòn theo loài (`SPECIES_ATTACK`).
  - Đo: `npm run sim -- ne [1|2]`. Đứng yên gần bằng tự động; bot né tốt (phản xạ 0,28 giây) thắng gần hết thú cùng chuyển, kể cả con mà tự động hay thua. Bầy Lôi Quan Lang vẫn thua ở 2 chuyển.
  - `tools/run-sim.mjs`: thêm phần thay `import.meta.glob` (trước đó bot `ne` không chạy được vì thiếu).
- 2026-12-22 [A] Bản đồ riêng: sương đặc hẳn (người chơi: chỗ còn sương thì không được thấy). Vẽ bằng `SolidFog.tsx`: mây trôi chậm hai lớp, chỗ mới mở tan loang 0,9 giây, nửa cỡ và ~15 khung/giây cho nhẹ; tên trên tranh và địa danh còn trong sương thì ẩn (`inFog`, `WorldMap.tsx`); bỏ vệt hé mờ quanh dấu "?" (dấu vẫn còn). Bản đồ Ngũ Vực chung giữ `FOG_ALPHA` 0,85.
- 2026-12-22 [A] Vật phẩm trên bản đồ riêng tự sinh ngẫu nhiên quanh người như dã thú (người chơi chốt): `ringItems` (`spawns.ts`) thay bộ rải sẵn `regionSpawns` / `visibleSpawns`.
  - Vật liệu thường đổi theo lượt 10 phút (`ITEM_CELL_CHANCE` 0,2 mỗi ô 60px). Dã Cổ và vật liệu bậc Hiếm trở lên giữ khung 2 giờ (`LIMITED_CELL_CHANCE` 0,17, bằng mật độ cũ) để không farm được bằng cách đứng chờ.
  - Bỏ: mọc lại sau khi nhặt, dấu vết "?" nhỏ trong sương (`soloGuide`, `SOLO_GUIDE*`). `soloView` trả thẳng danh sách. Lời đồn và thẻ Cổ Sư nói theo bảng của địa điểm ("hay có"). Không đổi save.
- 2026-12-22 [A] Trận Tự né đòn: sân phủ kín màn hình, thêm hiệu ứng và sân theo vùng. Luật và con số giữ nguyên.
  - `combat/dodge.ts`: `fieldFor()` tính sân theo cỡ màn hình (diện tích `FIELD_AREA` như nhau ở mọi máy); `w.cues` là danh sách việc vừa xảy ra để giao diện vẽ, không ảnh hưởng luật. Đo `ne.ts` trên khổ điện thoại và máy tính (`node … ne.ts <chuyển> pc`): độ khó như trước.
  - `art/dodgeGround.ts` (mới): sáu sân (cỏ, trúc, đỉnh núi, vách, gò hoang, hang), dùng lại dải tranh `strips/`. Sói ra gò hoang, dơi ra hang, còn lại theo địa hình ô đang đứng.
  - `art/dodgeFx.ts` (mới): mười một kiểu đòn theo lưu phái (`LOOK`); sát chiêu lấy màu theo Cổ hạch tâm nên chiêu mới tự có hiệu ứng. Máy bật giảm chuyển động thì tắt rung, khựng, chớp.
- 2026-12-22 [A] `villageEnterBlock` không còn chặn khi trọng thương (người chơi chốt).
  - Người chơi muốn hiệu ứng kĩ năng giống gói `van-dai` của mình: `art/inkVfx.ts` (mới) chép chín hiệu ứng của gói, ảnh `assets/art/fx/spells.webp` (tách nền đen thành trong suốt, 758 KB). `dodgeFx.ts` chọn họa tiết theo lưu phái (`SPELL`), nhuộm màu khi họa tiết gốc khác màu lưu phái. Sân đấu trong gói (`arena.png`) chưa dùng.
- 2026-12-22 [A] Sào huyệt / Thú triều trên bản đồ thành huy hiệu tròn dưới sơn trại, thẻ mở ngay dưới huy hiệu (`WorldMap.tsx`, `.wmap-act`, `.wmap-pick.is-under`). `PetDock.tsx`: thú nô dịch thành huy hiệu tròn ở góc trái (vành khí huyết, dấu vương, nhãn đói, chạm xem số), thay danh sách chữ. Không đổi save.
- 2026-12-22 [A] Trận Tự né đòn: thêm 24 dáng đánh (`NV-DANH-TO-2` nhìn nghiêng, `NV-DANH-TO-3` nhìn sau lưng → `fight/*.webp`, `fightArt.ts` có `FIGHT_BACK`, `FIGHT_TIP`); `art/dodgePose.ts` chọn dáng theo lưu phái và hướng thú; hiệu ứng (`dodgeFx.ts`) xuất phát từ đầu ngón tay, chạy theo đường đánh, thêm 10 kiểu chạy dọc đường (`JetKind`). Vùng chạm: `CIRCLE_R` 88 → 62 vì trước vẽ to hơn chỗ trúng thật 26 (luật không đổi, nay vòng chân đụng hình đỏ là trúng); loạt đạn / vòng nổ trừ máu ngay lúc chạm thay vì đợi cả loạt xong; thú trúng đòn chỉ ngả người, không trượt khỏi chỗ; thú che nhân vật thì mờ đi. `tests/dodge.test.ts` đo lại vùng chạm bốn kiểu đòn. Chưa có dáng nhìn thẳng mặt: đánh xuống phía dưới sân dùng dáng nghiêng.
- 2026-12-22 [A] Trận Tự né đòn, phần dã thú: `art/beastFx.ts` (mới) vẽ dấu chân, khí quanh thân, tụ lực, tên đòn, vệt lao, vuốt / nanh / húc, đạn và đá / sét rơi theo loài và lưu phái trong `beastTraits.ts`. `combat/dodge.ts` thêm đòn bất ngờ (`Trick`: đón đầu, vòng sườn, liên hoàn, tỏa khắp) và đánh trả sau sát chiêu; hằng số gom ở đầu file (`TRICK_CHANCE`, `COUNTER_CHANCE`, `LOW_HP`…), tự đặt, chờ người chơi chốt. Đo 60 trận mỗi loài, khoá ngẫu nhiên: người biết né thắng 92–100% cả trước lẫn sau (trừ Lôi Quan Lang nhất chuyển và bầy 3, 0% cả hai). Hướng dẫn `ne-don` đã thêm. Không đổi save.
- 2026-12-22 [A] Thú vương lên bản đồ: `ringBeasts` (`spawns.ts`) gieo theo ô lớn `KING_CELL` 240 px, `KING_CELL_CHANCE` 0,25 mỗi khung 2 giờ (đo: ~3,8 con cả vực mỗi khung, 8% lần nhìn quanh có một con), chỉ loài trong `HUNTERS` (dời từ `hexWalk.ts` sang `spawns.ts`), ngang chuyển người chơi, hạ rồi chờ khung mới; chỉ số, đồ rơi, dã Cổ dùng luật thú vương cũ. `Spawn.king` là trường tuỳ chọn, không đổi save. Hiệu ứng nguy hiểm: `dangerOf` (`beastTraits.ts`) dùng chung cho bản đồ, thẻ gặp thú (lớp `dg-vuong` / `dg-manh` trong `styles.css`) và trận né đòn (`beastFx.menace`). Con số tự đặt, chờ chốt. Còn thiếu: chưa có dã thú ngũ chuyển thường, người ngũ chuyển chỉ gặp thú tứ chuyển và thú vương tứ chuyển.
- 2026-12-22 [A] Trận Tự né đòn: hàng nút hết phải cuộn, và tăng độ khó phần né (người chơi yêu cầu cả hai). Không đổi save.
  - Hàng nút (`DodgeBattle.tsx`, `.dodge-acts`): tối đa `SLOTS` 6 ô trên điện thoại, `SLOTS_WIDE` 10 ô khi rộng từ 760px: sát chiêu, ít nhất một Cổ khống chế, một ô hồi máu nhanh, phần dư vào Túi (mở túi thì trận dừng, món vừa chọn được đưa ra hàng nút). Bỏ chạy chuyển lên góc trên trái. Phím: 1–9, E mở túi, 0 bỏ chạy.
  - Độ khó (`combat/dodge.ts`, số tự đặt, chờ chốt): `HIT_TURNS` 1,5 → 1,1; `HIT_GAP_MIN` 0,9 → 0,6; `HIT_RATE` 1,3 → 1,7; `TRICK_CHANCE` 0,55 → 0,7; `COUNTER_CHANCE` 0,5 → 0,65; `LOCK_AT` 0,6 → 0,66; tốc lao 880 → 1040, vồ 800 → 880; ngắm ngắn nhất 0,55 → 0,76 giây.
  - Mới: lúc ngắm dài ngắn khác nhau (`AIM_MIN`–`AIM_MAX`), cú nối đón hướng chạy (`FOLLOW_CHANCE` 0,5), liên hoàn ba cú, vòng nổ bám theo (`CHASERS`), phun 5 viên rồi 4 viên so le (`FAN`). Đòn đầu trận vẫn là đòn thường.
  - Đo (`npm run sim -- ne`, 24 trận mỗi loại, phản xạ 0,28 giây): thú cùng chuyển phần lớn vẫn thắng 92–100% nếu né; Ngọc Nhãn Thạch Hầu 1 chuyển từ 100% còn 54–88%. Đứng yên chịu đòn ở 2 chuyển thua nhiều hơn hẳn. Lôi Quan Lang ở 1 chuyển và bầy 3 con vẫn 0% như trước. Hồng Châm Hạt trên máy tính bot chỉ 42% vì chạy lố qua kẽ; bot tính sẵn chỗ đứng thì 85%.
  - Giảm bớt độ khó cùng ngày (người chơi: bản trên quá khó). Số hiện dùng, thay các số vừa ghi: `HIT_TURNS` 1,3; `HIT_GAP_MIN` 0,75; `HIT_RATE` 1,5; `TRICK_CHANCE` 0,6; `COUNTER_CHANCE` 0,5; `LOCK_AT` 0,62; `AIM_FLOOR` 0,82; `FOLLOW_CHANCE` 0,35; `LUNGE` 960; `LEAP` 840; liên hoàn hai cú; phun 3 viên rồi 2 viên so le, `SPIT_SPEED` 430 → 340.
- 2026-12-22 [A] Trận Tự né đòn: hết khựng lúc vào trận (người chơi báo chờ ~1 giây). `paintGround` đặt `filter: blur` cho từng chiếc lá viền sân nên mất ~500 ms, và bị gọi lại mỗi lần đổi trạng thái (vào trận, dừng, mở túi). Nay viền vẽ ra lớp riêng rồi nhoè một lần, nền giữ lại qua các trạng thái; bỏ `backdrop-filter` sau sân; ảnh trận tải sẵn từ lúc gặp thú (`art/fightImages.ts`, mới). Hình không đổi, không đổi luật hay save.
- 2026-12-22 [A] Trận Tự né đòn: dã thú ra đòn nhiều hơn (người chơi yêu cầu). `HIT_TURNS` 1,3 → 0,9; `HIT_GAP_MIN` 0,75 → 0,35; đòn giáng vòng nghỉ thêm `CIRCLE_REST` 0,45 giây. Sát thương mỗi đòn tự nhẹ đi theo nhịp (`hitMult`) nên đứng yên chịu đòn vẫn tổng cỡ `HIT_RATE` 1,5. Số tự đặt, chờ chốt.
- 2026-12-22 [A] Trận Tự né đòn: thú húc trượt vào rìa sân choáng ngắn hơn (người chơi yêu cầu), `STAGGER` 1,4 → 0,8 giây. Chữ hướng dẫn lấy số từ hằng số nên tự khớp.
- 2026-12-22 [A] Gộp `bec37ac` của upstream (tranh Nam Cương 3072px, toạ độ đặt tay `SOLO_ZONE_AT` / `zoneAt`): lấy tranh và toạ độ của upstream, giữ `dark` và cơ chế đi theo ô. Mọi địa điểm vẫn đi tới được. Cổ Nguyệt 1 chuyển không còn chỗ trong sương nên chưa gặp Cổ Sư qua đường tới khi lên 2 chuyển.
- 2026-12-22 [A] Reset mọi người chơi: `save.ts` có `SAVE_EPOCH` (ghi vào save), `dropOldSave()` chạy lúc mở game bỏ save đợt cũ và cất bản sao ở `ccn-save-v1-truoc-reset`; tên key save giữ nguyên. Nhân vật mới chỉ bắt đầu ở `START_REGION` (Nam Cương), `RegionSelect` bỏ bước bản đồ Ngũ Vực; `WorldMapPicker.tsx` tạm không dùng. Muốn reset lần nữa: tăng `SAVE_EPOCH`.
- 2026-12-22 [A] Popup Tử vong / Xuất quan quá dài không bấm được nút đóng: lớp `.modal-fit` + `.modal-scroll` (phần giữa cuộn, nút luôn thấy). Tử vong ghi thêm số Cổ mất.
- 2026-12-22 [A] Sửa bốn lỗi sau lượt chơi thử (người chơi yêu cầu). Không đổi save, không đổi số cân bằng.
  - Bản đồ sơn trại biến mất khi bấm lúc mây đang tan: `useVeil` (`Veil.tsx`) nhận lần chuyển cảnh kế tiếp ngay khi mây bắt đầu rẽ; `NavMap.tsx` tự trả bản đồ về sau `ZOOM_BACK_MS` nếu lệnh bị bỏ qua.
  - Chuyển cảnh chỉ chờ ảnh đang thấy, tối đa 0,9 giây (`VEIL_MAX_MS`, trước 2,2). Lúc ảnh đã có sẵn thì vẫn 0,5–0,75 giây như cũ. Đo bằng khung trình duyệt đang ẩn sẽ ra số sai (chỉ vài khung hình mỗi giây).
  - Thanh trên (`MainScreen.tsx`, `styles.css`, dưới 1200px, trừ Thám hiểm): còn hai hàng — tên, việc đang làm, trọng thương, túi, nguyên thạch; rồi bốn chỉ số.
  - Chữ: bỏ "idle" ở tên trang và màn tiêu đề; thời gian luyện hóa bản mệnh theo tư chất; mô tả Tiểu Quang Cổ khớp luật Cổ bị động (`moonBoost` hiện không nơi nào dùng).
- 2026-12-22 [A] Trận Tự né đòn thêm chiến thuật (người chơi chốt A + B, rồi thêm C). Không đổi save.
  - Thời cơ: `OPEN_MULT` 1,5, `INTERRUPT_CD` 6, `KING_DELAY` 0,5. Khoảng cách: `NEAR` 190 / `NEAR_MULT` 1,25, `FAR` 420 / `FAR_MULT` 0,8 (chỉ đòn của người, thú nô dịch không tính). `battle.ts` thêm `party.setEdge(m)`: nhân sát thương đánh vào địch, chỉ `dodge.ts` dùng.
  - Cổ chủ công: `setLead(defId)`, `LEAD_CD` 2; nút đầu hàng (phím Q) chỉ hiện khi có từ hai loại Cổ công kích. Hai loại: bấm là đổi; nhiều hơn: mở bảng, trận dừng.
  - Bầy: con nào choáng thì chiêu bay vào con đó (`w.aim`).
  - Thu nhỏ hai nấc, còn khoảng 61% cỡ đầu (người chơi yêu cầu hai lần): `HERO_R` 26 → 16, `FOE_R` 52 → 32, `HERO_H` 132 → 80, `BEAST_ZOOM` 1,28 → 0,8.
  - `npm run sim -- ne` thêm cột "tính toán" (bot áp sát và ngắt đòn).
- 2026-12-22 [A] Đánh theo lượt: sửa năm lỗi sau lượt chơi thử (người chơi yêu cầu). Không đổi save, không đổi số cân bằng.
  - Điện thoại: màn trận phủ kín màn hình, hai bảng chỉ số nằm ngang, sân diễn co trước nên thẻ chiêu luôn bấm được; màn thấp thì lưới thẻ tự cuộn. Hàng vật phẩm hết đè lên thẻ (cả máy tính). Ô lọc và tìm chỉ hiện khi có hơn một trang chiêu; điện thoại bỏ ô tìm.
  - `BattleStage.tsx`: `onLanded` báo đòn đã chạm, `ManualBattle.tsx` giữ bảng chỉ số cũ rồi trừ khí huyết theo từng đòn; nút khóa tới khi diễn xong; chạm sân thì bỏ qua phần diễn (`skip`). Thú nhanh hơn đánh trước thì đòn đó nay cũng được diễn.
  - `battle.ts`: thẻ sát chiêu có `mods` (`moveMods`): sát thương ước tính, hộ thể, hồi máu, choáng… Test đối chiếu với đòn thật trong `moveparts.test.ts`.
  - Hướng dẫn `danh-luot` (nút "?").
- 2026-12-23 [A] Đánh theo lượt thêm ý định của địch và ngắt đòn (người chơi yêu cầu A + B). Không đổi save. Chỉ đánh một mình theo lượt (kể cả tự đánh, `simulateBattle`); tổ đội và Tự né đòn không đổi.
  - `battle.ts`: `INTENT_ODDS` đòn nặng 0,3 / thủ thế 0,15; `INTENT_HIT` thường 0,85, nặng 1,7, thủ 0,4; `GUARD_TAKE` 0,6; `OPEN_TAKE` 1,5; `BRACE_CUT` 0,7. Số tự đặt, chờ chốt. Đòn nặng không ra hai lượt liền và luôn hiện trong ít nhất một lượt của ta.
  - Trói chân / đóng băng / choáng lúc địch dồn đòn nặng: địch mất lượt, lộ sơ hở tới hết lượt kế của ta; thú vương chỉ còn đòn thường. Hành động mới `brace` (Thủ thế). Cổ trinh sát: thấy sát thương ước tính và ý định lượt sau nữa.
  - Đo (200 trận mỗi loại, máu còn lại): tự đánh gần như cũ (gấu vương 55% → 50%); đọc ý và đối phó thì gấu vương 74%, heo rừng 65% so với tự đánh 48%. Thạch Hầu với 1 Cổ khó hơn trước (chơi kỹ 66% thắng → 46–54%).
- 2026-12-23 [A] Trận Tự né đòn thêm 5 mục theo nguyên tác (người chơi duyệt "làm 5 mục"). Không đổi save.
  - `dodge.ts`: chạy chậm lại (`HERO_RUN` 270 → 230). Ba nút không tốn lượt: Lướt (Cổ có `passive.speed`; `DASH_COST` 0,02, chờ 2,2 giây), Hộ thể (Cổ có `guard`; giữ 0,6 giây, đỡ một đòn, chờ 5 giây, thú cao chuyển hơn thì còn ăn 50%), Ẩn thân (Liễm Tức Cổ; 2,5 giây, chờ 12 giây, chân nguyên 10%, bỏ chạy +20%). Cổ trinh sát: đòn bất ngờ, cú nối báo sớm thêm 0,25 giây. Thủ lĩnh ngã: bầy hoảng loạn 1,5 giây, vài con rời sân, sau đó lao từng con. Sát chiêu gây choáng / trói chân cũng ngắt đòn. Số tự đặt, chờ chốt.
  - `battle.ts`: móc `party.toolCost / toolOk / useTool / setEscape`. Cổ bị động vẫn không tự cộng chỉ số trong trận.
  - Đo (24 trận mỗi loại, bot né): thú lẻ vẫn thắng 96–100%; bầy Lôi Quan ba con 17% → khoảng 58%.
  - Chưa có trong game: Ẩn Thạch Cổ (nhất chuyển), Ẩn Lân Cổ (nhị chuyển).
- 2026-12-23 [A] Giao diện tổ đội (người chơi yêu cầu "cải thiện lại giao diện của tổ đội"). Chỉ giao diện, luật và dữ liệu tổ không đổi.
  - `PartyCard.tsx`: hàng 5 chỗ ngồi (`PartySeats.tsx` mới), ba mục Tổ viên / Kho tổ / Thuê người; chạm người mới hiện Giao tổ trưởng, Đuổi; đuổi, giao tổ, rời tổ phải bấm hai lần; kho tổ chọn bằng ô hình thay ô chọn.
  - `PartyRoom.tsx`: sảnh chờ hiện hình địch, ai đã vào / chưa vào. Màn đánh giữ nguyên.
- 2026-12-23 [A] Bản thử PixiJS cho bản đồ Nam Cương (người chơi yêu cầu "Làm bản thử"). Chỉ vẽ, mặc định tắt, không đổi save / luật chơi. Sau khi kéo về phải `npm install` (thêm `pixi.js`).
  - Bật: DEV › Bản đồ › "Bản đồ PixiJS"; "Thả 300 thú giả" để thử tải; "Đo khung hình" so hai bản. `PixiMapLayer.tsx` tải riêng khi bật; hỏng hoặc mất GPU thì tự về bản cũ.
  - Có: sương trôi, thú trượt giữa các ô, đoàn thương đội đi lại sơn trại – thành Thương gia (chỉ là hình, tốc độ và lộ trình tự đặt). Vật phẩm, nút chạm, nhân vật, lưới ô vẫn là HTML / SVG.
  - Đo (Chrome, M1 Pro, khổ 390×844, giảm CPU 6 lần): bản đồ thường hai bản ngang nhau; 300 thú đứng yên khung nhìn thì PixiJS hơn hẳn. Kéo bản đồ nghẽn ở việc `WorldMap.tsx` dựng lại mỗi khung hình, PixiJS không chữa được. Chưa thử điện thoại thật.
- 2026-12-23 [A] Hiệu ứng mới toàn game (người chơi "làm tất cả đi"). Mặc định tắt, không đổi save / luật chơi. Bật: DEV › Bản đồ › "Hiệu ứng mới" (thay công tắc "Bản đồ PixiJS"); cùng chỗ có "Diễn lang triều" và ép ngày / đêm.
  - Mức (`fxLevel.ts`, nhớ theo máy ở `ccn-hieu-ung`): Tự chỉnh / Đầy đủ / Nhẹ / Tắt, nút ✦ cạnh nút nhạc. Tự chỉnh: dưới 32 khung/giây hai lần đo 3 giây liền thì hạ một mức. Component mới muốn thêm hiệu ứng thì hỏi `useFx()`; CSS thì dùng `:root[data-fx=…]`.
  - `useWorldCamera.ts`: kéo bản đồ chỉ dời lớp bằng CSS, quá 160px hoặc buông tay mới vẽ lại. Có tác dụng cả khi tắt hiệu ứng.
  - Ba màn không khiếu, luyện hóa, hợp luyện dùng `ShaderPane.tsx` (WebGL thẳng), không kéo PixiJS vào.
  - Số tự đặt: `mapFx.ts` (ngày đêm 24 phút, tối 36%, 240 / 90 sói), `dodgeRich.ts` (băng, sét nối 3 con). Nguyên thạch bay vào ô đếm: đã bỏ theo ý người chơi.
  - Lưới ô vẽ trên lớp GPU (`WorldMap.tsx`), không thì sông vẽ lại che mất ô.
  - Đo (Chrome ẩn, M1 Pro, 390×844, giảm CPU 6 lần): kéo khoảng 55 khung/giây; 300 thú: bản cũ 6, bản mới 55; lang triều 54–56. Chưa thử điện thoại thật. Thú đi vẫn là một hình tĩnh nhún nhảy, muốn có bước chân phải vẽ thêm ảnh.
- 2026-12-23 [A] Mở bộ hiệu ứng mới cho mọi người chơi (người chơi yêu cầu). Bỏ công tắc DEV "Hiệu ứng mới" (`debugNewFx`); mặc định Tự chỉnh, đổi ở nút ✦ cạnh nút nhạc. Không đổi save / luật chơi. Diễn lang triều, ép ngày đêm, thú giả vẫn ở bảng DEV.
- 2026-12-23 [A] Viết đặc tả trận bàn cờ lục giác (`docs/ke-hoach/TRAN-BAN-CO.md`) theo lựa chọn của người chơi. Chưa viết code; chờ chốt mục 7.
- 2026-12-23 [A] Trận bàn cờ lục giác, bước 1–2 (người chơi "đồng ý cả ba, bắt đầu làm đi"). Chưa có giao diện, người chơi chưa thấy gì. Không đổi save.
  - Mới: `combat/boardField.ts` (ô, 10 nhịp), `combat/board.ts` (phiên trận, thú, Tự đánh), `data/guRange.ts` (tầm đánh, tự chế, chờ duyệt), `tests/board.test.ts`, bot `npm run sim -- bc <chuyển> [số trận] [địa hình] [sức thú]`.
  - `battle.ts`: thêm móc `party.board`, `party.drain`, `party.fist`; `view()` có thêm `est`, `uids`. Đánh theo lượt, Tự né đòn, tổ đội không đổi luật.
  - Số tự đặt, chờ chốt: đầu `board.ts` và `boardField.ts` (`FOE_RATE` 2, `GUARD_DRAIN` 1%, `SPEED_GAP` 5, ẩn thân 8 nhịp…).
- 2026-12-23 [A] Trận bàn cờ lục giác, bước 3–5: người chơi duyệt bảng tầm đánh, màn chơi và hướng dẫn đã xong. Không đổi save (chỉ thêm hai mã `ban-co`, `ban-co-buoc` vào `seenHelp`).
  - Mới: `screens/main/BoardBattle.tsx`; gặp dã thú có thêm lựa chọn "Trận bàn cờ" (`ban-co`) cạnh Tự né đòn và Tự thao tác, ai cũng thấy. Kiểu dáng: lớp `.bb-*` cuối `styles.css`.
  - `boardField.ts`: `frameAt()` (cảnh theo nhịp), sự kiện `hp`; sửa lỗi chặng đi đầu bị chặn thì chặng sau nhảy cóc sang ô không kề. `board.ts`: `aimed()`, `flee()`, `missed()`.
  - Sân nằm ngang, mỗi bên 9×9 (người chơi yêu cầu): `COLS` 18 × `SIZE` 9, đứng giữa nửa sân của mình, cách nhau 9 ô (tự đặt). Màn hẹp thì vuốt ngang.
  - Biên giới ở giữa sân (người chơi yêu cầu): không ai bước qua (`sameSide`), đứng bên mình tung chiêu sang. Tự đặt, chờ chốt: thú cận chiến lao qua vồ mọi ô cách chỗ đã nhắm 1 ô (đòn nặng 2 ô, thú nhanh hơn hẳn thêm 1 ô) rồi lui về, không giới hạn tầm; thú nô dịch cắn được khi cách địch `PET_LEAP` 3 ô.
  - Đo (20 trận mỗi loại, lệch trung bình so với đánh theo lượt): chuyển 1 là 7 điểm, chuyển 2 và 3 là 19. Chưa chốt: bỏ chạy vẫn gọn trong một lượt (4 ô tới mép + 2 nhịp), kể cả gặp thú vương.
  - Cân bằng lại (người chơi báo không thắng nổi dã thú): `FOE_RATE` 2 → 1, `FOE_RATIO_MAX` 2 → 1,25. Bot `bc` thêm cột "chơi thường" (tiến lại gần, có chiêu gì đánh nấy, không né) và bộ "tay không": so với đánh theo lượt trước đây thấp hơn 17 / 44 / 15 điểm ở chuyển 1 / 2 / 3, nay cao hơn 3 / 9 / 1 điểm (20 trận mỗi loại). Từ nay chỉnh số theo cột này, không theo Tự đánh (né gần như hoàn hảo).
  - Hướng dẫn chơi (người chơi báo chế độ quá mới): dòng Mẹo luôn chỉ việc nên làm tiếp và chỗ cần bấm (`advice()` trong `board.ts`), ô né được tô xanh, nút Gợi ý (dùng `autoPlan`), nút Chờ một nhịp (việc mới `{k:"cho"}`), chỉ từng bước lại từ đầu (mã `ban-co-day` thay `ban-co-buoc`). Test: chỉ làm theo mẹo, mang một Cổ, thắng heo rừng 20/20 trận.
  - Sân phủ kín màn hình (người chơi yêu cầu): khí huyết, Mẹo và bảng xếp việc nổi trên sân, nút Ẩn bảng để thấy trọn sân. Bảng che mất phần dưới thì sân tự đẩy lên theo chỗ người chơi đứng. Màn dọc thì cả màn trận xoay ngang 90° (lớp `bb-turned` trên `<html>`, `Coach` trong `Help.tsx` có tính theo). Bỏ kiểu vuốt ngang sân. Chỉ đổi giao diện, không đổi luật / save.
- 2026-12-23 [B] Nâng cấp bố cục và thẩm mỹ giao diện Trận bàn cờ (`BoardBattle.tsx`, `.bb-*` trong `styles.css`): thanh pill giữa trên cùng (`Lượt`, `?`, `Tự đánh`, `1×/2×`, `Bỏ chạy`) + Mẹo; hai thẻ khí huyết đối xứng có viền nhấn màu & phông serif; sân bàn cờ có chiều sâu vignette, biên giới 2 lớp, chấm đích đường đi và ô nguy hiểm nhấp nháy nhẹ; bảng 10 nhịp có nhãn dòng (`Nhịp`/`Thú`/`Ta`), vạch chia 5–5 và màu phân loại theo việc; nút `Ra tay` chu sa nổi bật, chip nhịp/chân nguyên gọn, nút nhanh cố định bên trái danh sách thẻ chiêu có viền màu theo loại; thẻ mở đầu kèm chân dung thú và địa hình sân. Chỉ đổi giao diện, không đổi luật / save.
- 2026-12-23 [A] Trận bàn cờ: sửa lỗi sau khi chơi thử, diễn trận mượt hơn. Không đổi luật, cân bằng, save.
  - Lỗi: gặp thú khi cảnh thoại đầu của bản đồ chưa đóng thì kẹt màn hình (`WorldMap` có thêm `locked`); bị choáng nay có bảng báo và ghi lại lượt đã mất; lượt / ý định trên thanh không còn nhảy sang lượt sau khi đang diễn; số trên thẻ (`Option.hit`, `dealEst` trong `battle.ts`) đã trừ phòng thủ và tính lúc thủ thế, `est` cũ giữ nguyên cho Tự đánh; sân tự đẩy để cả người lẫn thú không bị bảng che; chữ Ngọc Bì Cổ và Cổ di chuyển khi luyện hóa.
  - Mượt: bước đi trôi đều (`--step`), chữ nổi mờ dần, thanh máu tụt cùng đòn, ô sân tách thành `Cell` (memo). Bỏ `backdrop-filter` ở `.bb-*` và nhấp nháy vô hạn của ô đỏ vì tốn máy: đừng thêm lại.
- 2026-12-23 [A] Trận bàn cờ: bố cục ba cột (người chơi chọn, thay kiểu bảng nổi trên sân). Không đổi luật, cân bằng, save.
  - Cột trái: ta + Chờ / Lướt / Hộ thể / Ẩn thân / Bỏ chạy. Giữa: trọn sân 9 hàng, dưới là một dòng nhịp còn lại + Mẹo. Cột phải: thú, lượt, Tự đánh, "?" (lúc diễn thành 1× / 2×), Gợi ý (lúc diễn thành Bỏ qua), Hoàn tác, Ra tay. Dải dưới: dòng Thú / Ta và thẻ. Bỏ nút Ẩn bảng, bỏ phần sân tự đẩy, bỏ hàng số nhịp riêng (số nằm trong dòng Thú).
  - Ô nhỏ hơn (khoảng 30px ở 844×390) nên chạm ô khác thì thay chặng đi vừa xếp, không nối thêm. Riêng ô xanh để né vẫn nối sau việc trước.
- 2026-12-23 [A] Trận bàn cờ: bầy đàn hiện đủ con (người chơi báo chỉ thấy một con). Chỉ là hình, không đổi luật bầy / cân bằng / save.
  - `packLeft()`, `packCells()` trong `board.ts`: số con còn lại tính từ khí huyết chung (đầu đàn ngã trước, rồi con theo vơi dần), chỗ đứng là các ô quanh con dẫn đầu. Con theo không chặn đường, không bị nhắm riêng; mỗi đòn một con lao ra.
  - Số tự đặt: con theo vẽ nhỏ còn 0,72 (`MATE_SIZE`).
- 2026-12-23 [A] Trận bàn cờ: phạm vi trúng cho chiêu của Cổ. Không đổi save; đánh theo lượt và Tự né đòn không đổi.
  - Mới: `data/guShape.ts` (bảng tên Cổ / sát chiêu → kiểu, hằng số). `boardField.ts`: `areaOf()`, sự kiện `act` có thêm `area`, `part`. `board.ts`: `areaMult()` nhân sát thương theo chỗ đứng và số con theo. Thêm Cổ mới thì ghi tên vào `GU_SHAPES`, không ghi là đơn.
  - Màn: vùng trúng màu xanh lam, biểu tượng và chữ trên thẻ (thẻ rộng 118px).
  - Phải trúng con dẫn đầu mới tính là trúng; chỉ con theo nằm trong vùng thì vẫn trượt.
  - Đo (bot, 60–144 trận mỗi ô): đánh một con không đổi; đánh bầy bằng cột chơi thường lệch trong 5 điểm, Tự đánh với bầy 3 tăng tới 22 điểm (quạt Nguyệt Mang, chuyển 2).
- 2026-12-23 [A] Sửa lag khi có vài trăm Cổ. Không đổi luật, số liệu hay save.
  - `combat/board.ts`: `options()` tính một lần mỗi lượt; `tryAct()` thử nhanh từng thẻ (đòn cùng nhịp, tầm, phạm vi chỉ thử một lần). Ai thêm chỗ làm đổi trạng thái trận ngoài `resolve()` thì phải đặt `memo = null`.
  - `BoardBattle.tsx`: hàng thẻ chỉ vẽ lại khi đổi kế hoạch hoặc sang lượt. Thẻ giãn kín hàng, hết khoảng trống bên phải.
  - `GuTab.tsx`: `GuCard` chỉ nhận số đang hiện; `KillerMovesCard.tsx` chỉ ghép lại Cổ khi thứ nó dùng thay đổi; thẻ ngoài màn hình không vẽ (`content-visibility`).
- 2026-12-23 [A] Trận bàn cờ: mỗi con trong bầy có máu riêng. Không đổi save; đánh theo lượt và Tự né đòn không đổi.
  - `Field.herd` = máu từng con ([0] đầu đàn, 0 đã ngã, −1 bỏ chạy); `herdCells()` ra ô từng con; sự kiện `act` có `hits` thay cho `part`. Bỏ `packLeft`, `PACK_BONUS`.
  - `battle.ts`: `board.herdHit / setHp / breakPack`; trên bàn cờ `E.hp` chỉ là tổng, `checkPack` tắt.
  - Đo (12 trận mỗi loài): Tự đánh với bầy 3 con tăng nhiều ở bộ mạnh (chuyển 3 đủ bộ 7 → 65%), chơi thường lệch −10 đến +12 điểm. Chưa chỉnh, chờ người chơi chốt.
- 2026-12-23 [A] Thử nghiệm sân 3D cho trận bàn cờ (three.js), CHỈ hiện khi bật DEV: nút "Sân 3D / Sân 2D" ở góc sân, nhớ ở `localStorage["ccn-board3d"]`. Sân SVG vẫn là mặc định; luật và save không đổi.
  - `BoardStage3D.tsx` chỉ vẽ, nhận dữ liệu từ `BoardBattle.tsx`; ô, vùng trúng, vị trí từng con (`marks`, `herdAt`, `petAt`) hai sân dùng chung.
  - Thêm gói `three`, `@types/three`: máy khác phải chạy `npm install`. Gói 3D tách riêng 556 kB (nén 141 kB), chỉ tải khi mở sân 3D.
  - Chưa có hướng dẫn cho người chơi, chưa thử trên điện thoại thật.
- 2026-12-23 [A] Sân 3D đợt 2 (vẫn sau công tắc DEV): góc nhìn cố định mới, bỏ kéo xoay (`FOV`, `TILT`, `LOW` trong `BoardStage3D.tsx`); thú có viền sáng và đứng giãn ra (`LINE`, `PACK_FIT`); hiệu ứng riêng theo kiểu phạm vi, màu theo lưu phái (`cast()`, dùng `glowOf` của `dodgeFx.ts`); thú trúng đòn đỏ lên và rung; cảnh nền núi, cây quanh sân (`buildFar()`). Luật và save không đổi.
- 2026-12-23 [A] Trận bàn cờ chỉ còn sân 3D: gỡ phần vẽ SVG, nút đổi sân và CSS của nó. Luật và save không đổi; phím mũi tên và nhãn cho trình đọc màn hình vẫn giữ.
  - Máy không có WebGL hoặc tải hỏng `BoardStage3D`: sân hiện lời báo, nút Tự đánh / Bỏ chạy vẫn dùng được. Thú chưa có tranh hiện chữ 獸.
  - `marks` giờ chỉ còn dấu `red blast flash can cur`; ô né được (`can`) đè màu đỏ.
- 2026-12-23 [A] Trận bàn cờ: thêm bốn thông tin trước khi Ra tay (người chơi "Làm cả bốn mục"). Không đổi luật, cân bằng, save.
  - Thẻ sát chiêu ghi % hỏng (`Option.fail`); ô còn nhịp đi tới ngả xanh (`reach()`, `walkable()`); chạm thẻ Ngoài tầm / Rừng che thì ô đứng đánh tới viền vàng (`stands()`); cột phải có dòng Dự kiến và Đủ hạ / Có thể hạ (`forecast()`).
  - `marks` của sân 3D có thêm `go`, `stand`. Dự kiến không tính thú nô dịch, vật phẩm, bạo kích.
  - Sát thương của thú vẫn chỉ hiện khi có Cổ trinh sát. Không thêm đẩy lùi.
- 2026-12-23 [A] Trận bàn cờ: người chơi là hình 3D (`art/hero3d.ts`), thay tranh `fight/*`. Không đổi luật, cân bằng, save.
  - `Unit3D.hero = { pose, face, beat }`; thêm thế mới thì thêm vào `HeroPose` và `poseAt()`. Thế viết cho lúc đánh sang phải, sang trái tự lật.
  - Trang phục kiểu B (người chơi chọn từ tờ 4 kiểu). Vạt áo, tay áo, đai, tóc có xương riêng, chuyển động ở `drape()`; đầu ngẩng thêm `CHIN_UP` độ cho thấy mặt. Tranh `fight/*` và chân dung vẫn là áo xám, chưa đổi theo.
- 2026-12-23 [A] Trận bàn cờ: bộ động tác mới (18 thế, `MOVES` / `poseAt` trong `art/hero3d.ts`) và kỹ năng 3D mới (`art/skill3d.ts`). Không đổi luật, cân bằng, save.
  - Trúng đòn: gập người rồi khuỵu một gối; mất sạch máu thì gục hai gối. Đòn kề thay nhau đấm / chưởng / đá; chiêu xa theo phạm vi (`SHAPE_POSE` trong `BoardBattle.tsx`); đang tụ lực, né, đỡ hết, vận công, lướt có thế riêng.
  - Kỹ năng: mỗi lưu phái một pháp tướng và một loại vật chất (`NATURE`), mỗi phạm vi một cách dựng cảnh, sát chiêu lớn hơn. Hình và độ dài tự chế. Mức hiệu ứng Nhẹ / Tắt thì bớt nửa số hạt; máy bật giảm chuyển động thì không tối trời, không rung.
  - Người chơi đã là mô hình thật: dựng bằng Meshy (tài khoản người chơi, gói miễn phí) từ `NV-3D-DUNG`, giảm 166.960 → 17.827 mặt, phủ màu từ hai hình trước / sau. Cách dựng lại: `tools/nguoi-3d/README.md`. File gốc `art-inbox/NV-3D.glb` không vào git, đừng xoá.
  - **CC BY 4.0: phải giữ dòng ghi nguồn Meshy** ở cuối hướng dẫn "Trận bàn cờ" (`helpTexts.ts`).
  - Dáng chạy là chuyển động thu từ người thật (Meshy, `running()`); 17 thế còn lại viết tay. `nam` trong `Pose` là mức nắm tay. Nét mực `HERO_LINE` mảnh đi (0,012 / 0,03 → 0,005 / 0,016) cho hợp mô hình mới.
  - Đứng yên thì sân vẽ thưa lại (`BREATH_MS`); máy bật giảm chuyển động thì đứng im hẳn. Chưa đo trên điện thoại thật.
  - Tranh `fight/*` vẫn dùng ở trận né đòn và trận cũ, đừng xoá.
- 2026-12-23 [A] Trận bàn cờ: bỏ biên giới, chọn ô, chia ngăn thẻ.
  - Bỏ `sameSide`. `beastsOf(f)` = ô từng con thú, `stood(f)` = ô không bước vào được. `packCells` / `herdCells` nhận thêm `avoid` (ô có người chơi, thú nhà): gọi mà quên truyền thì con theo vẽ chồng lên người.
  - `castAt(acts, act, ô, at?)` lo cả tung chiêu lẫn nhắm lại, tự thêm chặng đi, chạm vào thú thì nhắm chỗ nó sẽ đứng. Thay cho `stands()` (đã bỏ, cùng dấu `stand`; dấu mới là `fit` = ô trong tầm).
  - Tự đánh / Gợi ý đứng ì khi có hàng chục Cổ mạnh (lỗi có từ trước, hoà 30 lượt): quá `MANY` = 12 thẻ thì thử riêng con đáng chân nguyên nhất và quyền cước.
  - Bot (đủ bộ, sân đất, 25–60 trận), không né, trước → sau: một con c1 90→100, c2 80→100, c3 24→52; bầy 4 con c1 63→93, c2 13→53, c3 0→24. Tự đánh gần như không đổi. Dễ hơn vì thú tự áp sát. Chưa chỉnh số, chờ người chơi.
- 2026-12-23 [A] DEV: công tắc "Dùng được mọi Cổ" (`debugFreeGu`, nhớ ở `localStorage["ccn-debug-free-gu"]`, chỉ có tác dụng khi `DEBUG_ENABLED`): Cổ cao chuyển hơn tốn chân nguyên như Cổ cùng chuyển (`essenceCostMult`). Nút "Sở hữu tất cả" tự bật nó, luyện hoá và hồi no / bền cho Cổ có sẵn. Đo cân bằng thì nhớ tắt.
- 2026-12-24 [A] Làm lại kỹ năng 3D trận bàn cờ theo truyện: `src/data/skillForms.ts` (mới, bảng hình theo TÊN Cổ / sát chiêu), `src/art/skill3d.ts` (viết lại, 30 loại hình đánh + 6 loại vận thân), `BoardStage3D` / `BoardBattle` truyền `form`, `aura` thay cho màu + kiểu lưu phái. Thêm Cổ hay sát chiêu mới thì thêm dòng vào bảng, thiếu thì tự đoán theo tên rồi lưu phái. Thêm phòng tập chiêu: bảng DEV › Phòng tập chiêu (`src/debug/TrainRoom.tsx`, `trainRoom.css`), chỉ diễn hình. Test mới `tests/skillForms.test.ts`. Không đổi luật, số liệu, save.
- 2026-12-24 [A] Thêm `src/art/beast3d.ts` (rồng, rắn, rết, bàn vuốt cho kỹ năng 3D), `skill3d.ts` dùng nó cho `rong` và `trao`; lửa (mode flame) vẽ lại thành lưỡi mảnh. Từ mới trong `v` của `skillForms`: `kim`, `nuoc`, `hon`, `go` chọn chất da. Chỉ là hình.
- 2026-12-24 [A] Nâng chất mọi kỹ năng 3D: thêm `src/art/herd3d.ts` (15 loài thú / người, chim, cánh, nắm đấm, mặt quỷ), viết lại shader chung trong `skill3d.ts` (`STUFF` đoán chất liệu theo màu, `SCAR` vết trên đất), `Sky.glow` + một đèn điểm trong `BoardStage3D`. `skill3d` không còn dùng tranh thú (`beastArt`). Chỉ là hình.
- 2026-12-24 [A] Thú ảnh dựng lại: `src/art/pelt3d.ts` (11 loài, lưới liền + SkinnedMesh + lông nhiều lớp), `herd3d.ts` chỉ còn dơi, rắn, chim, nắm đấm, mặt quỷ. Vạn Ngã dùng mô hình nhân vật (`Hero3D.cloak`, `shadeMat`), hiện từ lúc tụ lực (`gatherSkill` nhận thêm `to`). `Sky` thêm `field` (tâm các ô); bóng dùng chuỗi đòn liền mạch `Hero3D.flow`. `HERO_TALL`, `HERO_LEAN` chuyển sang `hero3d.ts`. Chỉ là hình.
- 2026-12-24 [A] DEV: nút "Sở hữu tất cả" học luôn mọi sát chiêu (chiêu mới học thuần thục 0, chiêu đã học giữ nguyên thuần thục).
- 2026-12-24 [A] Trận bàn cờ quay về 2D: `BoardStage.tsx` vẽ canvas, dùng chung nền `dodgeGround` và hiệu ứng `dodgeFx` với trận tự né đòn. 3D dời sang `luu-tru/3d/`, bỏ `three` khỏi `package.json`. Lưới, cây, núi vẽ sẵn một lần (`paintLand`, `decor`), đừng vẽ lại mỗi hình vì chậm hẳn. `skillForms` còn dùng cho màu, thú ảnh, Vạn Ngã.
- 2026-12-24 [A] Bỏ chiêu 3D quay sẵn, sân bàn cờ chỉ còn 2D. Đèn, bóng, trời tối, máy quay, sóng xô nằm trong `BoardStage.tsx` (`SUN`, `LAMP`, `NIGHT`, `ZOOM`, số tự đặt).
- 2026-12-24 [A] 18 hình chiêu mới theo chất vẽ `spells.webp`: `skillMotif.ts` chọn hình theo `skillForms` (`motifOf`) và diễn 10 kiểu chuyển động (`castMotif`). Thêm hình: tạo tờ mới, khai ở `CELLS` trong `tools/cat-hieu-ung.py`, chạy lại, rồi thêm vào `ACT`, `HUE`, `LONG`.
- 2026-12-24 [A] Thần Đạn Chỉ vẽ lại theo Saga of Gu (ch. 1040): viên khí bằng ngón cái, nhanh không né kịp, rồi vô số viên khí bắn theo; dáng chỉ ngón tay. Vẽ bằng nét trong `skillMotif.ts` (`flick`, `FLICK` là số tự đặt), từ khoá `bung` trong `skillForms`.
- 2026-12-24 [A] Chém, vuốt, nguyệt nhận: `skillEdge.ts` (nét vector, bảng `STYLE` theo chương Saga of Gu). Nước, sông ánh sáng, hơi lạnh: `skillTide.ts`. Tờ hình và nhuộm màu tách ra `motifSheet.ts`. `tests/skillMotif.test.ts` diễn thử mọi chiêu theo 6 hướng, sai đích là báo. Sửa lỗi `BoardStage` mở nhiều vòng vẽ song song (việc hẹn giờ gọi `wake()` giữa khung): từ nay `raf` chỉ về 0 ở cuối khung. Còn dùng tranh thú thay hình riêng: nhóm thú ảnh; đòn tay thường chưa có hình.
- 2026-12-24 [A] Tiếng trận trước đây không bao giờ phát (`battleSound` tắt mà không có nút bật). Nay đi qua `soundBus.ts` (mức lưu ở localStorage `ccn-tieng-tran`). Bản thu gốc ở `art-inbox/am-thanh/` (không lên git), cắt bằng `tools/tieng/cat.py` ra `src/assets/audio/sfx/*.m4a` + `sfx.json` (dài, lúc bật to). `skillScores.ts` ghép lớp cho từng chiêu, `hit(...)` căn lúc bật to vào đúng giây hình trúng: đổi nhịp hình thì sửa số giây ở đó.
- 2026-12-24 [A] Chiêu ánh sáng (Bôn Quang Lưu, Nhật Hạ Trường Hà, Cực Quang, Quang Mang, Tinh Hà, Tụ Quang) nay ở `skillLight.ts`: dải hình trôi theo đường cong (`river`). Tiếng: chiêu mới vang thì chiêu trước lặng (`hush`), tối đa 5 lớp to cùng lúc (`thin`), nhạc nền nhỏ lại khi vào sân (`enterFight`, `duckMusic`). Nhạc riêng cho sân đấu đang chờ người chơi chọn ở `art-inbox/nghe-thu-nhac.html`. Bộ xem nhanh chiêu: `art-inbox/harness.js` (không lên git).
- 2026-12-24 [A] Nhạc sân đấu "Mountain Emperor" ở `fightMusic.ts`: phát 0→72 giây rồi lặp từ giây 8, bằng Web Audio. Nhạc nền thường dừng khi nhạc sân đấu phát (`musicShare` = 0), âm lượng theo nút nhạc nền (`musicVol`).
- 2026-12-25 [A] Chơi thử cả game rồi sửa lỗi nhỏ: cạn chân nguyên không còn bị đẩy khỏi bế quan (ngồi tiếp bằng chân nguyên tự hồi); chạm ô phải đi vòng thì báo vì sao (`detourWhy`); màn mây ngắn lại (0,22 + 0,26 giây); màn hẹp: nút nhạc không đè đường dẫn, chỉ số ở Thám hiểm xếp hai hàng. Chưa làm, chờ người chơi chốt: vắng mặt 8 giờ lên thẳng ngũ chuyển, bốn kiểu đánh lệch sức, ngũ chuyển thiếu nội dung.
- 2026-12-25 [A] Dọn file không còn dùng (người chơi yêu cầu): `_to_delete/`; InkRig (`art/inkRig.tsx`, `data/rigArt.ts`, `debug/rigTest.tsx`, `rig-test.html`, ảnh `rig/`, khối CSS `.rig`); `combat/inkFx.ts`; `InfoPanel.tsx`; `WorldMapPicker.tsx` + `worldMapShapes.ts` + ảnh `ngu-vuc/` + `tools/ngu-vuc-mask.*`; ảnh `paths/`, `walk/`, `fork/*` (trừ `suong-loi`), `di-nam-1..4`, `nen-tieu-de.jpg`; sprite pixel + `tools/gen-sprites.mjs`; 5 file việc BD-* đã xong. Giữ `CombatTab.tsx` (tạm ẩn), `walk-test.html`, `luu-tru/3d/`. `vite.config.ts`: chỉ quét thư viện từ `index.html`.
- 2026-12-25 [A] Dáng sân đấu mới: 10 bộ × 30 dáng ở `fight/<vực>-<giới>/`, thay 30 dáng mực cũ. `fightArt.ts`: `wearFight(c)` (MainScreen gọi) chọn bộ, `fightArt(pose)` lấy ảnh, `fightTip(pose)` lấy chỗ phát chiêu (`fightTips.json`, đo riêng từng bộ); bỏ `FIGHT_ART`, `FIGHT_TIP`. Chỉ nạp sẵn bộ đang dùng. Cỡ người đứng 421 px, viền 3 px. Không đổi luật, save. Test mới `fightArt.test.ts`.
- 2026-12-25 [A] Phim Vạn Ngã: vẽ ở `art/vanNgaFilm.ts`, chiếu ở `VanNgaFilm.tsx` (8,3 giây, có Bỏ qua, theo tốc độ 2×), tiếng `FILM_SOUND`. `BoardBattle`: khi tới nhịp ra đòn thì sân dừng ở nhịp trước, `Show.army` đi film → stand → rush → done rồi mới tính máu. `BoardShot.formed` = đại quân đứng sẵn. Số bóng 14 → 24 (mức nhẹ 7 → 12). Tắt hiệu ứng hoặc giảm chuyển động thì bỏ phim. Chỉ có ở trận bàn cờ và phòng tập. Không đổi luật, save.
- 2026-12-25 [A] Phim Vạn Ngã dùng bộ hình riêng `assets/art/van-nga/<vực>-<giới>/` (`filmArt` trong `fightArt.ts`), thay hình mượn từ dáng chiến đấu. Người chơi gửi đủ 4 độ tuổi (15–30, 30–50, 50–70, 70–100); game chưa có tuổi nhân vật nên mới đưa bộ 15–30 vào, ba bộ kia chờ chốt cơ chế tuổi (`THO-NGUYEN.md`).
- 2026-12-25 [A] Vạn Ngã trên sân cũng dùng `filmArt`: thế `vannga` (bản thể dang tay lơ lửng từ lúc tụ lực tới khi đánh xong), phân thân chờ thì `ban-the`, tới lượt thì `lao-quyen`. Cỡ và độ cao ở `FILM_SIZE`, `HOVER` (`BoardStage.tsx`).
- 2026-12-25 [A] Lúc bắt đầu ra chiêu mượt và gọn hơn: đổi thế thì tranh mới hiện dần đè tranh cũ (`TURN_MS` 150 ms, mọi thế của nhân vật trên sân); nhịp tụ lực dồn nhanh (`CHARGE_MS` trong `BoardBattle.tsx`), nhịp có thú đánh giữ nguyên. Vạn Ngã: bay lên trọn một nhịp (`RISE`: cao 40, 900 ms) rồi phim mờ hiện trong 450 ms; `armyLeap` nhảy qua các nhịp tụ lực còn lại nếu thú không đánh nữa. Hình dựng sẵn từ lúc vào trận (`warmArmy`). Chỉ đổi phần diễn, không đổi luật.
- 2026-12-27 [A] Viết kế hoạch đăng nhập Google / Discord và bảng `saves` có RLS (`docs/ke-hoach/DANG-NHAP-LUU-MAY-CHU.md`). Chưa sửa code, chưa chạy SQL trên Supabase. Người chơi đã chốt câu 2–6 (`QUYET-DINH.md`); còn chờ người giữ tài khoản.
- 2026-12-27 [A] Tạo trang Cloudflare Pages `https://co-chan-nhan-game.pages.dev/`, tự triển khai khi đẩy `main`. Lệnh build đặt trên Cloudflare có `--base=/`, `vite.config.ts` giữ nguyên cho GitHub Pages. Chưa có hai biến Supabase ở đó nên thông báo và sổ khách đang chạy cục bộ.
- 2026-12-27 [A] Code đăng nhập và lưu máy chủ: luật ở `cloudSync.ts` (hàm thuần, `tests/cloud.test.ts`), nối Supabase ở `cloud.ts`. Xoá nhân vật phải gọi `wipeGame()` thay `resetGame()` để máy chủ xoá theo. File nóng có sửa: `save.ts` (`readRaw` / `writeRaw` / `backupRaw`), `styles.css` (cuối file, `acc-` / `sc-`). Không thêm trường `Progress`. Đừng đẩy lên trước khi Supabase bật xong Google / Discord. `loot.test.ts` và `outing.test.ts` hỏng từ trước (bản `73ddf06` cũng hỏng).
- 2026-12-27 [A] Dự án Supabase mới `oyokaiiokbbapyrjzbut` (Singapore) đã có hai bảng `announcements`, `saves`; kiểm RLS đạt. Trang đang chạy vẫn dùng dự án cũ tới khi đổi khoá ở Cloudflare và GitHub. Chưa xoá dự án cũ.
- 2026-12-27 [A] Bỏ sổ khách: xoá `innLog.ts`, `sbInsert`, phần sổ trong `InnCard.tsx`, bảng `inn_logs` trong SQL và trên dự án Supabase mới.
- 2026-12-27 [A] Supabase mới: Site URL và Redirect URL là `https://co-chan-nhan-game.pages.dev/`, đã tắt đăng nhập bằng email. Trang GitHub Pages cũ và localhost chưa có trong Redirect URLs nên không đăng nhập được ở đó. Còn chờ Client ID / Secret của Google và Discord.
- 2026-12-27 [A] Đổi đăng nhập sang tên + mật khẩu (`account.ts`, `LoginPage.tsx`), bỏ OAuth khỏi `cloud.ts`. Supabase mới đang tắt Email nên đăng ký chưa chạy: cần bật Email, tắt Confirm email, đặt mật khẩu tối thiểu 8.
- 2026-12-27 [A] Thêm lại nút Google và Discord (`loginWith` trong `cloud.ts`) cạnh tên + mật khẩu. Tài khoản tên + mật khẩu tách riêng với Google / Discord. Google Cloud: dự án `cochannhan-519014`.
- 2026-12-27 [A] Bắt buộc đăng nhập: `App.tsx` chặn theo `cloud.phase` (`khach` = chưa đăng nhập), nút ở màn tiêu đề nằm trong `AccountPanel`. Chỉ cho tạo nhân vật khi `cloud.synced`. Thiếu hai biến Supabase (phase `tat`) thì vào chơi không cần đăng nhập, nên bản đẩy lên phải có đủ biến.
- 2026-12-27 [A] Supabase mới đã bật Google và Discord, cả hai chuyển đúng sang màn đăng nhập thật; chưa thử đăng nhập trọn vòng. Google còn ở chế độ Testing (chỉ Test users vào được). Email vẫn tắt nên tên + mật khẩu chưa chạy. Còn lại: đổi hai khoá ở Cloudflare và GitHub, thêm địa chỉ GitHub Pages vào Redirect URLs, rồi mới đẩy code.
- 2026-12-27 [A] Supabase mới: đã bật Email (tối thiểu 8 ký tự), tắt Confirm email, thêm `https://ntquockhanh.github.io/co-chan-nhan-idle/` vào Redirect URLs. Chỉ còn đổi hai khoá ở Cloudflare và GitHub là đẩy được.
- 2026-12-27 [A] Đã đẩy bản bắt buộc đăng nhập (`c345673`); người chơi thử cả ba cách trên trang thật đều vào được. Google đã chuyển sang công khai, trang riêng tư khai với Google là `https://co-chan-nhan-game.pages.dev/rieng-tu` (`public/rieng-tu.html`): đổi tên hay xoá file này thì phải sửa cả bên Google. Đã xoá hẳn dự án Supabase cũ `wmszexjmjqgiwrfnouhw`; ai còn `.env` trỏ tới đó thì đổi sang dự án mới. Nút Đăng xuất nay nằm đầu ngăn Nhân vật (bấm chân dung), `CharacterDrawer.tsx`.
- 2026-12-27 [A] Supabase cho phép thêm `http://localhost:5173/`: chạy `npm run dev` đăng nhập được cả ba cách. Localhost dùng chung dữ liệu thật, thử thì dùng tài khoản riêng.
- 2026-12-27 [A] Trang quản trị `admin.html` (`src/admin/`): quyền kiểm ở máy chủ bằng các hàm `admin_*` trong `docs/supabase-admin.sql` (đã chạy và thử quyền trên Supabase thật; admin là `wukind`). Thêm trường save `giftsGot` (id thư quà đã nhận), đủ ba chỗ. Thêm cột hay bảng mới cho quản trị thì phải có hàm riêng gọi `private.need_admin()`, đừng cấp quyền thẳng vào bảng.
- 2026-12-27 [A] Tên#ID: ID do `my_pid()` trên máy chủ cấp (`docs/supabase-players.sql`, đã chạy trên Supabase thật), ghi vào `character.pid`. `playerTag` nay nhận cả nhân vật và dùng `firstName` (tên lúc tạo) để đổi tên không rơi khỏi tổ đội, xếp hạng; `showWho(tag)` vì vậy còn hiện tên cũ.
- 2026-12-27 [A] `npm run dev` có nút "Bỏ qua đăng nhập (chạy thử)" ở màn tiêu đề (`devSkip.ts`): không nối máy chủ, ván lưu ở `ccn-save-v1-dev`. Bản build không có. Ghi / đọc save thì dùng `readRaw` / `writeRaw`, đừng gõ cứng khoá.
- 2026-12-27 [A] Thêm `cuongcao98` làm admin (người chơi yêu cầu). Admin hiện có: `wukind`, `cuongcao98`.
- 2026-12-27 [A] Thư quà đổi được tư chất (`aptitude`: %), không phải sửa SQL. `takeGifts` nay trả cả `c`.
- 2026-12-27 [A] Trận bàn cờ 5 nhịp mỗi lượt (`BEATS`). `FOE_RATE` và số lần thú nô dịch cắn tính theo `RATE_BEATS` = 10. Bot bc trước → sau (Tự đánh thắng / chơi thường thắng): chuyển 1 94 / 85 → 93 / 87; chuyển 2 84 / 82 → 86 / 85; chuyển 3 65 / 43 → 75 / 54. Số cột lưới `.bb-row` trong CSS phải bằng `BEATS`.
- 2026-12-27 [A] Rèn luyện + việc hằng ngày (`data/{training,daily}.ts`, `game/{training,daily}.ts`, `DailyCard.tsx`, segment "Hằng ngày" ở QuestTab), PvP + truy nã (`data/pvp.ts`, `game/pvp.ts`, `PvpCard.tsx`): mới có luật phía người chơi, trận PvP thật cần máy chủ. Progress thêm `training`, `daily`, `align`, `maTam`, `pvp`.
- 2026-12-27 [A] NPC đợt 1 (Thanh Mao sơn): `data/npcs.ts`, `game/npcs.ts` (việc nhờ, hàm thuần nhận `now`), `game/npcPlace.ts` (chỗ đứng, sương, tầm nói chuyện `NPC_NEAR`), `NpcLayer.tsx` gắn vào WorldMap cạnh lớp thú. Đếm săn: `npcOnKill` cạnh `questOnKill` trong explore.ts. Progress thêm `npc`. Tên Cổ Sư qua đường: Phù Vân Tử. Thêm HelpTip cho rèn luyện, hằng ngày, PvP, NPC. Chưa xem trên khung 390×844 (không chạy được dev server từ phiên này).
- 2026-12-28 [A] Bỏ tu luyện offline: `tickMut` bỏ nhánh tu luyện khi `offline`, xoá `OFFLINE_CULTIVATE_MULT`; `simulateOffline` không ép vào bế quan nữa, việc khác dừng thành `nghi`. Bảng "Xuất quan" đổi thành "Trở lại", bỏ ba dòng tu vi. Sửa `tests/offline.test.ts`, một dòng `tests/daily.test.ts`.
- 2026-12-28 [A] Cẩm nang Cổ thêm mục "Trong game" (`GuGameFacts.tsx`, lấy số từ `data/guGame.ts`): vai trò, thức ăn, ý chí luyện hóa, tác dụng (chiêu, phòng ngự, bị động, tu luyện, trị liệu, nô dịch, tiện ích), có được ở đâu (học đường, chợ, dã Cổ, hợp luyện), cổ phương và Cổ luyện ra từ nó. `hostable` trong `game/wildGuHost.ts` nay export. Đã xem trên khung 390×844.
- 2026-12-28 [A] Bỏ popup "Trở lại" khi vào lại game (người chơi yêu cầu): xoá khối hiện báo cáo offline trong `MainScreen.tsx` và `dismissOffline` trong `gameStore.ts`. Vắng mặt vẫn được ghi một dòng vào nhật ký.
- 2026-12-28 [A] Bỏ mọi chữ / nút nhắc Saga of Gu, Cổ Tiên Lộ trong game (người chơi yêu cầu): dòng ghi nguồn và nút "Xem trên…" ở cẩm nang Cổ, vật liệu, sát chiêu; nút ↗ ở cuộn phe phái. Nhãn "Cổ Tiên Lộ" đổi thành "Ngoài nguyên tác"; ghi chú 133 cổ phương tứ chuyển đổi thành "Cổ phương ngoài nguyên tác."; mô tả Cổ chỉ có ở wiki đổi thành "Cổ ngoài nguyên tác". Lọc Cổ ngoài nguyên tác ở giảng đường / bí địa nay theo id `ctl-` (không theo chữ trong mô tả). Xoá `guPageUrl`, `materialPageUrl`, CSS `.gu-more`, `.gu-credit`, `.gu-detail a.btn`, `.fs-ref`. Comment trong code và docs giữ nguyên nguồn để đối chiếu.
- 2026-12-28 [A] Bỏ bầy sói lang triều vẽ trên bản đồ (người chơi yêu cầu): xoá `art/mapTide.ts`, đường sói, hằng số `TIDE_*` trong `mapFx.ts`, nút DEV. `tideShow.ts` còn chỗ ba làng để thắp đèn, đổi tên `mapHomes.ts`. Luật lang triều (`tide.ts`), thẻ Thú triều, công trạng giữ nguyên.
