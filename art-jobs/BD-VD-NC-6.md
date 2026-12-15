# BD-VD-NC-6 — Tranh khu cho cụm địa danh Nam Cương 6/6 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-NC-6.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-nc-6.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 980, y 806, rộng 489, cao 326 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Bạch Tượng động thiên (chương 1186); Nhân Yên sơn (chương 1347: Tổng bộ Sài gia); Sinh Tử phúc địa (chương 467: Căn cứ của Ảnh Tông); Lạc viên Khuẩn nhân (chương 1337); Noãn Ngọc điền (chương 1531: Điểm tài nguyên: ruộng ngọc ấm bốc khói); Thành Thiết gia (chương 211: Thành trên Vạn Thành sơn, tường đá đen; có Trấn Ma Tháp); Thiết Mộc sơn (chương 374); Huyền Từ sơn (chương 1012).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. Rugged southern mountain country: steep forested ridges, deep gorges, jungle valleys with drifting miasma haze, winding rivers. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 72% from the left, 7% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 1% from the left, 8% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 46% from the left, 9% from the top: a rugged mountain.
- about 26% from the left, 20% from the top: a large walled city of black stone on top of a mountain, with a tall tower inside the walls.
- about 46% from the left, 48% from the top: a mountain wrapped in rising grey smoke, clan halls on its slopes.
- about 70% from the left, 49% from the top: a rugged mountain.
- about 94% from the left, 49% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 20% from the left, 63% from the top: warm terraced fields of pale jade stone with thin steam rising.
```
