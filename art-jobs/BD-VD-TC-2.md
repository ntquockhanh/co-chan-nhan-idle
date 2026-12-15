# BD-VD-TC-2 — Tranh khu cho cụm địa danh Trung Châu 2/2 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-TC-2.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-tc-2.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 743, y 269, rộng 528, cao 352 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Bạch Thanh phúc địa (chương 723); Đãng Hồn sơn (chương 366); Đãng Hồn cung (chương 408); Đế thành (chương 1707); Lạc Thiên hà (chương 845); Phi Hạc sơn (chương 334); Phục Hổ phúc địa (chương 656); Mao Túc sơn (chương 845); Hẻm Đoạn Trường (chương 2039); Đất Bất Bại (chương 286: Đất truyền thừa Bất Bại); Vạn Tinh phúc địa (chương 667); Si Tử vực (chương 411: Cấm địa); Hồ hà (chương 1052); Cổn Thạch chiến trường (chương 723); Tinh Tướng phúc địa (chương 728); Tinh Không động thiên (chương 713).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The central heartland: fertile river plains and farmland rising to elegant misty mountains with terraced sect buildings. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 52% from the left, 14% from the top: a winding river.
- about 24% from the left, 15% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 9% from the left, 16% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 38% from the left, 25% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 59% from the left, 32% from the top: a tall solitary mountain wrapped in pale ghostly mist.
- about 18% from the left, 33% from the top: a great imperial walled city on the plain.
- about 28% from the left, 46% from the top: a battlefield strewn with huge round boulders.
- about 52% from the left, 50% from the top: a palace on a high ledge of that mountain.
- about 12% from the left, 53% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 40% from the left, 55% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 62% from the left, 64% from the top: a rugged mountain.
- about 20% from the left, 70% from the top: a wide river falling from high ground in a long waterfall.
- about 0% from the left, 76% from the top: a long, narrow, twisting gorge.
- about 52% from the left, 77% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 12% from the left, 84% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 39% from the left, 86% from the top: a rugged mountain.
```
