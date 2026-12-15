# BD-VD-BN-2 — Tranh khu cho cụm địa danh Bắc Nguyên 2/4 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-BN-2.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-bn-2.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 513, y 119, rộng 252, cao 168 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Huyết nguyên (chương 1190); Thư sơn (chương 495); Cuồng Ma động (chương 1173); Địa Khâu sơn (chương 496: Có đất truyền thừa Địa Khâu); Hoa Lâm cấm địa (chương 2317); Hồng Ngọc phúc địa (chương 446); Thành Mặc nhân (chương 662); Khô Mộc sơn (chương 737); Vi sơn (chương 657); Bắc Băng nguyên (chương 948); Tuyết vực (chương 688); Vùng Thanh An (chương 529); Vùng Thiên Xuyên (chương 489); Ôn Trì cốc (chương 488); Tiêu Hồn phúc địa (chương 528); Vũ Điền mục trường (chương 497).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The vast northern grassland: very flat open steppe to the horizon, low rolling hills, scattered lakes and slow rivers, big sky, cold wind. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 8% from the left, 12% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 63% from the left, 12% from the top: a rugged mountain.
- about 84% from the left, 13% from the top: an open grassland plain.
- about 24% from the left, 14% from the top: a dark cave mouth in a cliff.
- about 42% from the left, 15% from the top: an open grassland plain.
- about 83% from the left, 38% from the top: a walled town.
- about 50% from the left, 39% from the top: a rugged mountain.
- about 98% from the left, 40% from the top: an open grassland plain.
- about 9% from the left, 46% from the top: a hill with one enormous withered dead tree.
- about 31% from the left, 57% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 79% from the left, 63% from the top: a small pool in a hollow.
- about 62% from the left, 71% from the top: an open grassland plain.
- about 95% from the left, 74% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 2% from the left, 79% from the top: a mountain of layered flat rock strata like stacked pages.
- about 21% from the left, 84% from the top: an old battlefield of broken walls and scattered stones.
- about 40% from the left, 85% from the top: a frozen white plain with ice ridges.
```
