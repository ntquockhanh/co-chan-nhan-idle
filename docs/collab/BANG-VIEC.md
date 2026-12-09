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
- [B] UI 4 màn đầu: header nét cọ + 4 chấm bước (triện son), nền tối mép + sương trôi trên tranh núi, nút chính nét cọ, màn loading 蠱 (`index.html`, `main.tsx`, `StepScreen.tsx` StepDots, 4 màn bước, `styles.css`); prompt KK-01; ảnh KK-01 vào game, khai khiếu phủ trọn màn, màn chờ giữa các bước (`Veil.tsx`, `App.tsx`); ảnh NV-DI vào game thay sprite pixel — 2026-12-09
- [B] Bản đồ vực Trung Châu, Tây Mạc, Đông Hải kiểu 2 + tên địa danh (`maps/*.jpg`, `regionLabels.ts`); chốt thẻ thế lực mực loang + nút chữ mực gạch cọ (`FactionScroll.tsx`, `styles.css`); prompt Bắc Nguyên v3 theo nguyên tác — 2026-12-09
- [B] Màn bản đồ vực: bản đồ ra giữa, bỏ phóng to, bỏ bảng phải; thẻ thế lực cuộn giấy + triện đỏ dưới cờ (`FactionScroll.tsx`, `RegionMapPicker.tsx`, `RegionSelect.tsx`, `factions.ts` FACTION_HAN, `styles.css`) — 2026-12-09
- [B] Bản đồ vực Nam Cương kiểu 2 (`maps/nam-cuong.jpg`), tên địa danh vẽ bằng code (`src/data/regionLabels.ts`, `RegionMapPicker.tsx`, `styles.css`); prompt 4 vực còn lại (`prompt-bd-vuc-v2.md`) — 2026-12-09
- [B] Bỏ hiệu ứng sương Ngũ Vực (rê chuột chậm), xoá `WorldMapFx.tsx`; ranh giới vực bám vành tranh và vực bích (`WorldMapPicker.tsx`, `styles.css`) — 2026-12-09
- [B] Bản đồ Ngũ Vực và bản đồ vực kín màn hình (desktop, dọc, ngang) — 2026-12-09
- [B] Thay bản đồ Ngũ Vực bằng bản v7 kiểu 2 (`ban-do-ngu-vuc.jpg`, CREDITS) — 2026-12-09
- [B] Đổi phong cách ảnh sang ba kiểu (skill prompt-anh-gemini, agent art-prompter, ART-PROMPTS, QUYET-DINH) — 2026-12-09
- [A] Bộ agent / skill / quy tắc làm song song; đưa test và bot cân bằng vào repo (`tests/`, `npm test`, `npm run sim`) — 2026-12-08
