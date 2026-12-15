# BD-VD-NC-2 — Tranh khu cho cụm địa danh Nam Cương 2/6 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-NC-2.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-nc-2.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 490, y 480, rộng 489, cao 326 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Bách Thú sơn (chương 321); Đan Hỏa sơn (chương 328); Phương Chuyên sơn (chương 245: Núi đá vuông trên đường thương đội); Quỷ Khốc động (chương 328); Hồn Mộc sơn (chương 245: Núi mọc cây kỳ dị); Lãnh Chiến sơn (chương 323: Núi của Tả gia, cạnh Tam Xoa sơn); Lộ Tảo sơn (chương 258); Mộ Bia sơn (chương 247: Trên đường thương đội tới Triệu gia trại); Thiên Khốc sơn (chương 258); Hủ Trạch (chương 207: Đầm nhiều độc, phía tây nam thung lũng ngạc dung nham); Thương Lương sơn (chương 229); Động Loa Toàn Cốt (chương 221: Hang duy nhất trên Bạch Cốt sơn, đầy gai xương xoắn); Hi Vũ lâm (chương 287); Tượng Nha sơn (chương 247); Tử U sơn (chương 228: Núi tím hẻo lánh có báo đen).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. Rugged southern mountain country: steep forested ridges, deep gorges, jungle valleys with drifting miasma haze, winding rivers. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 20% from the left, 44% from the top: a cave mouth in a pale bone-white mountain, ringed with twisted spiral spikes of bone.
- about 78% from the left, 47% from the top: a rugged mountain.
- about 45% from the left, 48% from the top: a rugged mountain.
- about 46% from the left, 63% from the top: a rugged mountain.
- about 17% from the left, 69% from the top: a rugged mountain.
- about 75% from the left, 71% from the top: a rugged mountain.
- about 90% from the left, 71% from the top: a rugged mountain.
- about 35% from the left, 78% from the top: a remote mountain with a faint purple haze over its dark forest.
- about 45% from the left, 78% from the top: a deep dark pit in the ground.
- about 60% from the left, 82% from the top: a rugged mountain.
- about 11% from the left, 84% from the top: a mountain covered in strange twisted trees.
- about 27% from the left, 87% from the top: a mountain of square, block-like stone cliffs.
- about 2% from the left, 99% from the top: a rugged mountain.
- about 18% from the left, 99% from the top: a dark rotting swamp with dead trees and greenish mist.
- about 56% from the left, 99% from the top: a dense old forest.
```
