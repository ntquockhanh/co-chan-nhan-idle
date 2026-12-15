# BD-VD-TM-2 — Tranh khu cho cụm địa danh Tây Mạc 2/2 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-TM-2.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-tm-2.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 1, y 457, rộng 442, cao 295 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Ốc đảo Thanh (chương 2035); Sa Lang thành (chương 1973); Ốc đảo Bảo Nguyệt (chương 1779: Điểm tài nguyên).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The western desert: endless sand dunes, red rock outcrops, dry riverbeds and rare green oases. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 67% from the left, 24% from the top: a green oasis with a pond and palms.
- about 33% from the left, 31% from the top: a sand-coloured walled city among dunes.
- about 7% from the left, 53% from the top: a green oasis with a pond and palms.
```
