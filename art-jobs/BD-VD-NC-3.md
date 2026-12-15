# BD-VD-NC-3 — Tranh khu cho cụm địa danh Nam Cương 3/6 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-NC-3.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-nc-3.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 980, y 480, rộng 489, cao 326 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Hố Huyết Triều (chương 1339: Điểm tài nguyên do Huyết Hải Lão Tổ bố trí); Nê gia trại (chương 1034: Làng có tường của Nê gia, dưới chân Hủ Nê sơn); Nghĩa Thiên sơn (chương 255: Chiến trường chính đạo và ma đạo); Nghĩa Thiên thôn (chương 255: Làng ma đạo trên Nghĩa Thiên sơn).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. Rugged southern mountain country: steep forested ridges, deep gorges, jungle valleys with drifting miasma haze, winding rivers. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 15% from the left, 44% from the top: a walled village at the foot of a tall black muddy mountain.
- about 8% from the left, 65% from the top: a small fortified village on a mountain shoulder.
- about 40% from the left, 77% from the top: a deep dark pit in the ground.
- about 16% from the left, 83% from the top: a broad mountain scarred by battle: broken walls, burnt slopes, scattered stones.
```
