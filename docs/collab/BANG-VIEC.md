# Bảng việc

Nhận việc trước khi bắt đầu, ghi rõ file sẽ sửa. Một dòng mỗi việc. Xong thì chuyển xuống "Đã xong" kèm ngày.

Mẫu: `- [A] <việc> — file: src/game/x.ts, src/data/y.ts — từ 2026-12-08`

## Đang làm
- (trống)

## Chờ (người chơi chốt / nhờ bên kia)
- Người chơi: xoá tay `src/screens/main/FusionGame.tsx` (file thừa, chỉ còn 2 dòng), rồi chạy `push.bat`.
- Để sau: nghịch luyện; bình luyện (chờ Niên Cổ); Nhị Khiếu Cổ.
- Còn mở từ trước: Kim Hồng Nhất Kích dùng Cổ thật; sát chiêu tứ chuyển; đấu giá tỉ lệ cực thấp; nguồn Hợp Hồn Cổ.

## Đã xong
- [A+B] Chấm báo ô 潮/隊/巢/傳, ô cảnh góc to + chạm phóng to, icon thay chữ (nút, dòng chỉ số, dòng vùng, nút đi xa), gợi ý "nên làm gì", chân dung gia lão CD-01 (`art/uiIcons.tsx`, `game/exploreHints.ts`, `data/npcArt.ts`, `ExploreActs.tsx`, `ExploreTab.tsx`, `ZoneWalkMap.tsx`, `QuestMarker.tsx`, `ExploreEventCard.tsx`, `SceneDialog.tsx`, `MainScreen.tsx`, `exploreArt.ts` CHOICE_ICON, `styles.css`, `tests/hints.test.ts`) — 2026-12-10
- [A+B] Biến cố nguyên tác chương I trong cảnh (lời "chứng kiến", chỉ Thanh Mao Sơn), prompt CD-01 chân dung gia lão, thẻ sự kiện có hình + nút ấn chữ, tab Thám hiểm tối giản: bản đồ lên đầu, cảnh đi bộ thành ô nhỏ góc bản đồ, ô 潮/隊/巢/傳, desktop 2 cột vừa một màn hình, sửa thanh cuộn ngang (`mainScenes.ts`, `ExploreEventCard.tsx`, `ExploreActs.tsx`, `ExploreTab.tsx`, `ZoneWalkMap.tsx`, `exploreArt.ts` CHOICE_GLYPH, `styles.css`, `prompt-chan-dung.md`, `ART-PROMPTS.md`) — 2026-12-10
- [A+B] Cảnh chính tuyến chương I trên bản đồ (話 / 賞, hộp thoại cảnh, nhận thưởng trên bản đồ), rút gọn thương đội (`mainScenes.ts`, `QuestMarker.tsx`, `SceneDialog.tsx`, `MainQuestCard.tsx`, `ExploreTab.tsx`, `mainQuest.ts`, save `mainQuest.seen`, `tests/scene.test.ts`) — 2026-12-10
- [A+B] Bản đồ khu vực dạng icon, chạm vùng nào cũng tự đi qua vùng giữa, tốn thể lực theo đường, có biến cố dọc đường; sương / ấn son (`zoneLinks.ts`, `art/zoneIcons.ts`, `game/zoneWalk.ts`, `ZoneWalkMap.tsx`, `ExploreTab.tsx`, `styles.css`, save `visitedZones`, `tests/walk.test.ts`) — 2026-12-10
- [B] UI 4 màn đầu: header nét cọ + 4 chấm bước (triện son), nền tối mép + sương trôi trên tranh núi, nút chính nét cọ, màn loading 蠱 (`index.html`, `main.tsx`, `StepScreen.tsx` StepDots, 4 màn bước, `styles.css`); prompt KK-01; ảnh KK-01 vào game, khai khiếu phủ trọn màn, màn chờ giữa các bước (`Veil.tsx`, `App.tsx`); ảnh NV-DI vào game thay sprite pixel — 2026-12-09
- [B] Bản đồ vực Trung Châu, Tây Mạc, Đông Hải kiểu 2 + tên địa danh (`maps/*.jpg`, `regionLabels.ts`); chốt thẻ thế lực mực loang + nút chữ mực gạch cọ (`FactionScroll.tsx`, `styles.css`); prompt Bắc Nguyên v3 theo nguyên tác — 2026-12-09
- [B] Màn bản đồ vực: bản đồ ra giữa, bỏ phóng to, bỏ bảng phải; thẻ thế lực cuộn giấy + triện đỏ dưới cờ (`FactionScroll.tsx`, `RegionMapPicker.tsx`, `RegionSelect.tsx`, `factions.ts` FACTION_HAN, `styles.css`) — 2026-12-09
- [B] Bản đồ vực Nam Cương kiểu 2 (`maps/nam-cuong.jpg`), tên địa danh vẽ bằng code (`src/data/regionLabels.ts`, `RegionMapPicker.tsx`, `styles.css`); prompt 4 vực còn lại (`prompt-bd-vuc-v2.md`) — 2026-12-09
- [B] Bỏ hiệu ứng sương Ngũ Vực (rê chuột chậm), xoá `WorldMapFx.tsx`; ranh giới vực bám vành tranh và vực bích (`WorldMapPicker.tsx`, `styles.css`) — 2026-12-09
- [B] Bản đồ Ngũ Vực và bản đồ vực kín màn hình (desktop, dọc, ngang) — 2026-12-09
- [B] Thay bản đồ Ngũ Vực bằng bản v7 kiểu 2 (`ban-do-ngu-vuc.jpg`, CREDITS) — 2026-12-09
- [B] Đổi phong cách ảnh sang ba kiểu (skill prompt-anh-gemini, agent art-prompter, ART-PROMPTS, QUYET-DINH) — 2026-12-09
- [A] Bộ agent / skill / quy tắc làm song song; đưa test và bot cân bằng vào repo (`tests/`, `npm test`, `npm run sim`) — 2026-12-08
