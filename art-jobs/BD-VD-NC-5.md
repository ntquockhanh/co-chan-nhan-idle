# BD-VD-NC-5 — Tranh khu cho cụm địa danh Nam Cương 5/6 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-NC-5.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-nc-5.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 490, y 806, rộng 489, cao 326 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Ngũ Vực sơn mạch (chương 1042: Dãy núi do Đào Chu dựng, chia năm vùng màu); Hồng Đản thôn (chương 376: Làng người trứng trong truyền thừa Vương Bạo); Ngọc Hồ sơn (chương 1182: Mặt đất bằng ngọc; Ảnh Tông bố trí bên dưới); Cự Phong sơn (chương 304); Tụ Vũ sơn (chương 245: Núi hố có mưa thùng rượu, hang của Đồng gia); Nam sơn (chương 337: Quê của Thập Bá); Giá Y hồ (chương 1346: Điểm tài nguyên của Kiều gia, trong nước có Cổ y phục); Vu sơn (chương 375); Tiểu Nguyệt sơn (chương 245: Núi non hoang vắng thương đội đi qua).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. Rugged southern mountain country: steep forested ridges, deep gorges, jungle valleys with drifting miasma haze, winding rivers. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 33% from the left, 0% from the top: a rugged mountain.
- about 44% from the left, 0% from the top: a sharp peak.
- about 69% from the left, 0% from the top: a mountain with a deep crater-like hollow, rain falling only over it.
- about 4% from the left, 26% from the top: a rugged mountain.
- about 27% from the left, 30% from the top: a calm lake with pale red water.
- about 58% from the left, 38% from the top: a mountain whose ground shines like pale green jade.
- about 2% from the left, 59% from the top: a rugged mountain.
- about 94% from the left, 60% from the top: a mountain range whose five sections each have a different faint colour of rock.
- about 25% from the left, 63% from the top: a small village of round egg-shaped huts.
```
