# BD-VD-NC-4 — Tranh khu cho cụm địa danh Nam Cương 4/6 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-NC-4.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-nc-4.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 1, y 806, rộng 489, cao 326 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Hố Hắc Ma (chương 1336); Vân Trúc sơn mạch (chương 1590: Điểm tài nguyên của Xích gia, có sinh vật vân đạo); Thiết Nha sơn (chương 2263); Địa câu Đoạt Ảnh (chương 1333); Linh Tuyền lâm (chương 1688: Rừng trong động thiên Thú Tai); Bờ sông Vũ gia (chương 1345: Đất Vũ gia, nơi hai sông rồng gặp nhau); Chiêu Trạch sơn (chương 254).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. Rugged southern mountain country: steep forested ridges, deep gorges, jungle valleys with drifting miasma haze, winding rivers. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 75% from the left, 12% from the top: a long dark crack-like trench in the earth.
- about 22% from the left, 21% from the top: the shore where two great winding rivers meet.
- about 46% from the left, 21% from the top: a rugged mountain.
- about 7% from the left, 50% from the top: a deep dark pit in the ground.
- about 54% from the left, 51% from the top: a rugged mountain.
- about 75% from the left, 59% from the top: a mountain range covered in bamboo, its tops wrapped in thick cloud.
- about 34% from the left, 62% from the top: a dense old forest.
```
