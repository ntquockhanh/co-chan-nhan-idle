# BD-VD-BN-4 — Tranh khu cho cụm địa danh Bắc Nguyên 4/4 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-BN-4.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-bn-4.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 1017, y 119, rộng 252, cao 168 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Hóa Long khâu (chương 1166); Huyết Hải phúc địa (chương 486); Hồng Lau trạch (chương 678: Đầm lau đỏ); Vùng Độc Giác (chương 523); Hồng Nham cốc (chương 440); Hoa Hải phúc địa (chương 460); Lang Gia phúc địa (chương 420: Phúc địa của Lang Gia phái); Quần Tinh phúc địa (chương 1206); Thạch Hoàng phúc địa (chương 657); Thai Khâu (chương 781); Âm Dương phúc địa (chương 657).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The vast northern grassland: very flat open steppe to the horizon, low rolling hills, scattered lakes and slow rivers, big sky, cold wind. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 17% from the left, 13% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 40% from the left, 15% from the top: a marsh of red reeds.
- about 65% from the left, 27% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 5% from the left, 35% from the top: an open grassland plain.
- about 45% from the left, 43% from the top: a lone grassy mound.
- about 88% from the left, 46% from the top: a lone grassy mound.
- about 27% from the left, 49% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 15% from the left, 62% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 57% from the left, 64% from the top: a shallow grassy valley.
- about 40% from the left, 73% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 23% from the left, 82% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
```
