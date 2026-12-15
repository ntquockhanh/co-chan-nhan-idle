# BD-VD-BN-1 — Tranh khu cho cụm địa danh Bắc Nguyên 1/4 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-BN-1.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-bn-1.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 261, y 119, rộng 252, cao 168 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Thu Đao nguyên (chương 1563); Vùng Tào Phủ (chương 489); Thần Châm cốc (chương 1567); Phong Tiên động thiên (chương 743); Chiến trường Tuyệt Băng (chương 683); Vương Đình (chương 411: Nơi các bộ tộc Bắc Nguyên tranh nhau vào trong đại hội Vương Đình); Vương Đình phúc địa (chương 440); Thánh cung Vương Đình (chương 548); Nê Ngư phúc địa (chương 514); Lão Thổ thành (chương 738); Thông cốc (chương 496); Tuyết Sơn phúc địa (chương 514); Không Gian động (chương 434); Tửu Trì (chương 553); Tinh Túc phong (chương 550); Chân Võ phúc địa (chương 747); Tử Độc phúc địa (chương 433).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The vast northern grassland: very flat open steppe to the horizon, low rolling hills, scattered lakes and slow rivers, big sky, cold wind. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 53% from the left, 15% from the top: an open grassland plain.
- about 90% from the left, 17% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 38% from the left, 19% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 72% from the left, 19% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 83% from the left, 31% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 13% from the left, 35% from the top: a dark cave mouth in a cliff.
- about 31% from the left, 38% from the top: an old battlefield of broken walls and scattered stones.
- about 92% from the left, 39% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 61% from the left, 41% from the top: a shallow grassy valley.
- about 46% from the left, 51% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 81% from the left, 53% from the top: a great gathering ground of many tent camps around a central royal tent city.
- about 97% from the left, 58% from the top: a tall solitary peak under a starry dusk sky.
- about 7% from the left, 60% from the top: an open grassland plain.
- about 34% from the left, 68% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 70% from the left, 72% from the top: a pool of amber liquid in a hollow.
- about 54% from the left, 75% from the top: a shallow grassy valley.
- about 83% from the left, 86% from the top: a walled town.
```
