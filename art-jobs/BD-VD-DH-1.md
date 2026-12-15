# BD-VD-DH-1 — Tranh khu cho cụm địa danh Đông Hải 1/2 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-DH-1.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-dh-1.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 1037, y 193, rộng 512, cao 341 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Nghịch Cảnh hải (chương 899); Thăng Thiên nguyên (chương 752); Phong hải (chương 907: Biển ong); Hải Thị phúc địa (chương 425); Trọng Thủy phúc địa (chương 899); Băng hải (chương 2230); Sa Ngư hải (chương 892: Biển cá mập); Eo biển Song Cực (chương 899); Bạch Hạc hải (chương 1483); Hoàng Tuyền hải (chương 906); Ngọc Lộ phúc địa (chương 683).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The eastern sea: wide open water with scattered islands, reefs and sandbars, sea mist, distant waves. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 59% from the left, 5% from the top: a sea area with white cranes flying over.
- about 84% from the left, 19% from the top: a flat coastal plain by the sea.
- about 39% from the left, 30% from the top: a sea area with yellowish water.
- about 59% from the left, 34% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 95% from the left, 43% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 28% from the left, 55% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 79% from the left, 62% from the top: a cold sea with floating ice.
- about 51% from the left, 73% from the top: a stretch of sea with swarms of insects over the water.
- about 34% from the left, 86% from the top: a narrow sea strait between two headlands.
- about 95% from the left, 89% from the top: an open stretch of sea.
- about 70% from the left, 90% from the top: a stretch of sea with shark fins.
```
