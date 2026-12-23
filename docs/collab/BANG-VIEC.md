# Bảng việc

Nhận việc trước khi bắt đầu, ghi rõ file sẽ sửa. Một dòng mỗi việc. Xong thì chuyển xuống "Đã xong" kèm ngày.

Mẫu: `- [A] <việc> — file: src/game/x.ts, src/data/y.ts — từ 2026-12-08`

## Đang làm

## Chờ (người chơi chốt / nhờ bên kia)
- Nhờ [B]: vẽ thêm toà Dược đường và cửa hầm Bí địa vào ảnh Gia tộc (ngang + dọc), báo [A] đo lại vị trí (`CLAN_MAP`, `CLAN_TALL_POS` trong `navMap.ts`). Danh sách ở `ART-PROMPTS.md`, mục "Dược đường, Bí địa".
- Để sau: đổ thạch giai đoạn 2 — sòng lớn ở Thương gia thành (quầy giá cao, Cổ tam chuyển, chuyên gia mổ đá).
- Nhờ [B]: vẽ hình cho sòng đổ thạch (danh sách ở `ART-PROMPTS.md`, mục "Sòng đổ thạch").
- Nhờ [B]: vẽ icon kiểu 3 cho 14 vật phẩm + 4 hình dùng chung + 25 vật liệu (danh sách ở `ART-PROMPTS.md`, mục "Icon vật phẩm / vật liệu").
- Nhờ [B]: giảm chữ phần của [B] theo `docs/ke-hoach/GIAM-CHU.md` — B2.3 Nhà › Nhân vật (đang ~750 từ), B2.5 Giao dịch (~260), B2.6 Tu luyện (~190), Nhiệm vụ; B3 thông báo dạng toast. Dùng sẵn `HelpTip`, `FirstScene`, `Stat`, `Countdown` trong `src/screens/main/Help.tsx`, chữ đặt ở `src/data/helpTexts.ts`; đo bằng cách đếm chữ trong `.card`.
- Để sau: Lôi đài (đấu người chơi, cần máy chủ), Trấn thủ lang triều, phe phái trong tộc.
- Tạm lưu, chưa chốt: tuổi thọ và pháp môn tăng thọ — `docs/ke-hoach/THO-NGUYEN.md`.
- Để sau: nghịch luyện; bình luyện (chờ Niên Cổ); Nhị Khiếu Cổ.
- Còn mở từ trước: Kim Hồng Nhất Kích dùng Cổ thật; sát chiêu tứ chuyển; đấu giá tỉ lệ cực thấp; nguồn Hợp Hồn Cổ.

## Đã xong
- [A] Kỹ năng 3D chân thật hơn — file: src/art/{beast3d,herd3d,pelt3d}.ts (mới), src/art/{skill3d,hero3d}.ts, src/data/skillForms.ts, src/screens/main/BoardStage3D.tsx — 2026-12-24
- [A] Kỹ năng 3D theo truyện + phòng tập chiêu — file: src/art/skill3d.ts, src/data/skillForms.ts (mới), src/debug/{TrainRoom.tsx,trainRoom.css} (mới), src/debug/DebugPanel.tsx, src/screens/main/{BoardStage3D,BoardBattle}.tsx, tests/skillForms.test.ts (mới) — 2026-12-24
- [A] Trận bàn cờ: bỏ biên giới, chọn ô để dùng chiêu, chia ngăn Cổ / vật phẩm + bộ lọc — 2026-12-23
- [A] Người chơi 3D trên sân bàn cờ — file: src/art/{hero3d,skill3d}.ts (mới), src/screens/main/{BoardStage3D,BoardBattle}.tsx, tests/hero3d.test.ts (mới) — 2026-12-23
- [A] Trận bàn cờ hiện thêm thông tin: % hỏng, ô đi được, ô đứng đánh tới, sát thương dự kiến — file: src/combat/{board,boardField}.ts, src/screens/main/{BoardBattle,BoardStage3D}.tsx, src/data/helpTexts.ts, src/styles.css, tests/board.test.ts — 2026-12-23
- [A] Trận bàn cờ: sửa lỗi sau khi chơi thử, diễn trận mượt hơn; cảnh thoại bản đồ làm kẹt màn hình — file: src/screens/main/{BoardBattle,ExploreTab,WorldMap,GuRefinedModal}.tsx, src/combat/{board,battle}.ts, src/data/helpTexts.ts, src/styles.css, tests/board.test.ts — 2026-12-23
- [B] Sắp xếp lại bố cục giao diện Trận bàn cờ gọn gàng (tách nút phụ lên thanh giữa trên, căn đối xứng 2 bên khí huyết, gọn thanh hành động dưới, cố định nhóm nút nhanh cạnh thanh cuộn thẻ chiêu, gom thẻ màn đầu/cuối) — file: src/screens/main/BoardBattle.tsx, src/styles.css — 2026-12-23
- [A] Hiệu ứng mới toàn game, đã mở cho mọi người chơi (mới: src/art/{mapAir,mapTide,dodgeRich,guShaders,moveIcons}.ts, src/data/mapFx.ts, src/game/{fxLevel,tideShow}.ts, src/screens/{FxSetting,ShaderPane}.tsx, tests/{fx.test,imageStub}.ts; sửa: PixiMapLayer, WorldMap, useWorldCamera, DodgeBattle, BattleStage, ManualBattle, MeditationView, RefineStage, RefineSim, FusionSim, BgmPlayer, MainScreen, dodgeFx, helpTexts, styles.css) — 2026-12-23
- [A] Bản thử PixiJS trên bản đồ Nam Cương, bật ở bảng debug (package.json, src/screens/main/{PixiMapLayer,MapFps,WorldMap,SolidFog}.tsx, src/debug/{debugState.ts,DebugPanel.tsx}, src/styles.css) — 2026-12-23
- [A] Tranh Nam Cương mới + đi theo ô lục giác 32px, thú bước theo lượt — file: src/assets/art/maps/nam-cuong.jpg, src/data/{regionMaps,regionLabels,worldMap,hexTerrain,helpTexts}.ts, src/game/{hexMap,hexWalk,worldTravel,spawns,types,progression,save}.ts, src/screens/main/WorldMap.tsx, src/styles.css, tests/{spawns,hex,worldmap}.test.ts, src/screens/{RegionMapPicker,main/HexLayer}.tsx — 2026-12-22
- [A] Sương trắng hơn; bản đồ riêng chỉ hiện thú / vật phẩm ở chỗ đã tan sương, dẫn đường thành dấu "?", vòng tầm nhìn luôn có điểm đi (src/data/worldMap.ts, src/game/spawns.ts, src/game/worldTravel.ts, src/screens/main/WorldMap.tsx, src/styles.css, tests/spawns.test.ts) — 2026-12-18
- [A] Đi đường tốn thời gian thật: 1 thể lực = 1 phút, bay ×3/5/8, hoạt động "Đi đường", Dừng chân (`game/journey.ts`, `worldTravel.ts`, `zoneWalk.ts`, `explore.ts`, `types.ts`, `progression.ts`, `save.ts`, `vitality.ts`, `data/zoneLinks.ts`, `WorldMap.tsx`, `tests/journey.test.ts` + sửa 4 test cũ) — 2026-12-16
- [A] Săn ở đây + đi xa mất giờ thật + dấu biến cố trên bản đồ; sương trắng, phóng mượt, bớt chồng tranh (`game/worldTravel.ts`, `game/siteBoons.ts`, `explore.ts`, `progression.ts`, `types.ts`, `save.ts`, `WorldMap.tsx`, `WorldFog.tsx`, `useWorldCamera.ts`, `ExploreTab.tsx`, `styles.css`, `tests/siteTrip.test.ts`) — 2026-12-15
- [A] Bản đồ lớn: 164 địa danh nguyên tác đều thám hiểm được, khoá theo chuyển / vực bích; DEV mở hết vùng, tắt sương (`data/worldSites.ts`, `exploreZones.ts`, `zoneLinks.ts`, `worldMap.ts`, `game/worldTravel.ts`, `WorldMap.tsx`, `debug/DebugPanel.tsx`, `debug/debugState.ts`, `styles.css`, `tests/worldmap.test.ts`, `tests/walk.test.ts`) — 2026-12-15
- [A] Bản đồ lớn Ngũ Vực: tranh lồng ba tầng (Ngũ Vực › vực › khu), sương tan nơi đã tới, dấu nhân vật nhảy, bỏ cảnh đi bộ (`data/worldMap.ts`, `game/worldFog.ts`, `WorldMap.tsx`, `WorldFog.tsx`, `useWorldCamera.ts`, `ExploreTab.tsx`, `ExploreForks.tsx`, `MainScreen.tsx`, `styles.css`, `tests/worldmap.test.ts`) — 2026-12-15
- [A] Tân trang Gia tộc: tranh đầu trang mỗi công trình (GT-NOI-1), thắp nhang Từ đường có hình, bớt chữ (`GreatHall.tsx`, `MedicineHall.tsx`, `SecretGround.tsx`, `LectureHall.tsx`, `ArenaHall.tsx`, `ClanVault.tsx`, `data/clanArt.ts`, `assets/art/clan/`, `styles.css`) — 2026-12-15
- [A] Thám hiểm theo tuyến: điểm lớn nguyên tác + đường farm 10–15 lượt, chướng ngại có lựa chọn, màn lên đường dọc, nhân vật tách mảnh (`exploreZones.ts`, `zoneLinks.ts`, `obstacles.ts`, `obstacleArt.ts`, `pathArt.ts`, `explore.ts`, `exploreForks.ts`, `zoneWalk.ts`, save `zoneTurns` / `zoneFrom`, `pathTile.ts`, `inkRig.tsx`, `zoneIcons.ts`, `ExploreStage.tsx`, `ExploreEventCard.tsx`, `ExploreForks.tsx`, `ZoneWalkMap.tsx`, `BattleStage.tsx`, `styles.css`, `tests/walk.test.ts`, `tests/obstacles.test.ts`) — 2026-12-15
- [A] Giảng đường (Học đường), Sân đấu võ (Giờ võ, Khảo hạch tuần), Đại điện (Từ đường, phong trưởng lão, bổng lộc) — 2026-12-15
- [A] Dược đường, Bí địa (Hầm Cổ, Tàng phương thất, Nguyên tuyền) — 2026-12-15
- [A] Thám hiểm ngã rẽ + Cổ điều tra + tách màn chọn vùng / đang đi (`game/exploreForks.ts`, `explore.ts` rollEventId, `progression.ts` chooseFork, `exploreHints.ts`, save `exploreForks` / `exploreMode`, `ExploreTab.tsx`, `ExploreStage.tsx`, `ExploreForks.tsx`, `styles.css`, `tests/forks.test.ts`) — 2026-12-14
- [A] Kho gia tộc khoá, cống hiến, lệnh bài đặc cách, hầm Cổ, nộp cho tộc — 2026-12-14
- [A] Chọn bản mệnh Cổ ở Kho gia tộc thay cho màn học đường lúc tạo nhân vật — 2026-12-14
- [A] Khách điếm trên bản đồ + nghỉ ngơi ở nhà, bỏ phòng trọ (`home.ts`, `vitality.ts`, `navMap.ts`, `uiIcons.tsx`, `MainScreen.tsx`, `HomeCard.tsx`, `InnCard.tsx`, save, `helpTexts.ts`, `tests/rest.test.ts`) — 2026-12-14
- [A] Đổ thạch giai đoạn 1 (`data/doThach.ts`, `game/doThach.ts`, `DoThachCard.tsx`, `TradeTab.tsx`, `GuTab.tsx`, `guGame.ts`, `trade.ts`, save, `helpTexts.ts`, `styles.css`, `tests/dothach.test.ts`) — 2026-12-14
- [A] Hình nhỏ cạnh tên món đồ ở chợ / thương đoàn / đấu giá / túi / nhà / popup cách tìm / nhiệm vụ giao đồ (`GoodThumb.tsx`, `TradeTab.tsx`, `ItemHelpModal.tsx`, `BagCard.tsx`, `HomeCard.tsx`, `QuestTab.tsx`, `styles.css`) — 2026-12-13
- [A] Nhà nhỏ miễn phí lúc đầu, chỉ chứa đồ (`game/home.ts`, `HomeCard.tsx`, `ExploreTab.tsx`, `tests/home.test.ts`) — 2026-12-13
- [A] Giảm chữ B0 / B1 / B2.1 / B2.2 / B2.4: nút `?` + popup, cảnh lần đầu, chip số + đếm ngược, hướng dẫn tương tác hợp luyện / xử lý vật liệu / luyện hoá chủ động; rút chữ Cổ trùng, sát chiêu, bầy thú, ba cột Tam Vương, thú triều, sào huyệt, bí cảnh, tổ đội (`Help.tsx`, `PillarStatus.tsx`, `data/helpTexts.ts`, `game/help.ts`, save `seenHelp`, `tests/help.test.ts`, các thẻ trên, `styles.css`) — 2026-12-13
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
