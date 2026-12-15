# BD-VD-BN-3 — Tranh khu cho cụm địa danh Bắc Nguyên 3/4 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-BN-3.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-bn-3.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 765, y 119, rộng 252, cao 168 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Bách Thắng phúc địa (chương 744); Táng Cốt địa (chương 1208); Thành Bại sơn (chương 435); Ám Lưu cự thành (chương 739); Đại trại Hắc bộ (chương 500: Đại trại của Hắc bộ); Thiết Ưng phúc địa (chương 691); Ngọc Trì phúc địa (chương 657); Tán Vĩ lĩnh (chương 1546); Kính hồ (chương 520); Vạn Đậu viên (chương 1100); Lê viên (chương 688: Vườn lê thành chiến trường); Nghịch Lưu hà (chương 410); Bí cảnh Chân Truyền (chương 597); Hoang Cổ vũ lâm (chương 595).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The vast northern grassland: very flat open steppe to the horizon, low rolling hills, scattered lakes and slow rivers, big sky, cold wind. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 96% from the left, 7% from the top: a huge garden of bean fields.
- about 21% from the left, 13% from the top: a dense old forest.
- about 68% from the left, 14% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 2% from the left, 15% from the top: a rugged mountain.
- about 49% from the left, 18% from the top: a large orchard of pear trees, trampled as a battlefield.
- about 33% from the left, 34% from the top: a vast camp of round felt tents with fences and banners.
- about 84% from the left, 42% from the top: a long rocky ridge.
- about 63% from the left, 46% from the top: a river whose current visibly flows uphill against the land.
- about 11% from the left, 51% from the top: a calm lake.
- about 27% from the left, 58% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 50% from the left, 67% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 97% from the left, 76% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 73% from the left, 82% from the top: a dark river gorge where the river vanishes underground into a huge cavern mouth.
- about 27% from the left, 84% from the top: an open grassland plain.
```
