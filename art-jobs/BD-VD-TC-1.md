# BD-VD-TC-1 — Tranh khu cho cụm địa danh Trung Châu 1/2 (bản đồ lớn, phóng vào)

- Trạng thái: xong, đã ghép vào bản đồ (2026-12-15, Gemini, ảnh 4:3 2336×1752 ở art-inbox; Gemini không có 3:2 nên vị trí dọc trong prompt đã quy sang 4:3 và thêm một dải sương mép trên, mép dưới. Khi đưa vào game: cắt giữa về 3:2, bỏ dấu sao Gemini ở góc phải dưới)
- Tỉ lệ: 3:2
- Lưu ảnh: art-inbox/BD-VD-TC-1.png
- Dùng cho: `src/assets/art/vien-dia/bd-vd-tc-1.jpg` (1536×1024), đặt trên tranh Ngũ Vực ở khung x 215, y 269, rộng 528, cao 352 (pixel Ngũ Vực 1536×1024); hiện khi phóng vào, như tranh khu. Vị trí % trong prompt khớp toạ độ địa danh trong `src/data/worldSites.ts`.
- Nguồn nguyên tác (tên, vực, chương xuất hiện): Địa câu An Tổ (chương 838); Yêu hồ (chương 411); Hắc Thiên tự (chương 811); Ngũ Đức sơn (chương 828); Phi Sương phái (chương 828); Thiên Trì (chương 963); Hồ Tiên phúc địa (chương 335: Phúc địa của Hồ Tiên, về sau vào tay Phương Nguyên); Vô Ngộ phúc địa (chương 845); Minh Đường cốc (chương 1030); Huyền Ngọc Xà động (chương 2325); Thượng Thanh các (chương 406); Thạch Liên đảo (chương 830); Chân Dương sơn mạch (chương 847); Vạn Sinh học viện (chương 676); Nguyên Dương thành (chương 850).
- Tự chế: hình dáng từng nơi (nguyên tác không tả, đoán theo tên và loại nơi), vị trí trên tranh (xếp tự động), bối cảnh chung của vực.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people. The central heartland: fertile river plains and farmland rising to elegant misty mountains with terraced sect buildings. The scene contains these distinct places, each clearly readable as its own area, small at this scale, connected by faint paths:
- about 73% from the left, 19% from the top: a dark cave mouth in a cliff.
- about 46% from the left, 20% from the top: a deep mountain valley.
- about 94% from the left, 22% from the top: a high mountain lake.
- about 59% from the left, 23% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 76% from the left, 38% from the top: a dark temple complex on a hillside.
- about 64% from the left, 44% from the top: a walled town.
- about 99% from the left, 50% from the top: a long dark crack-like trench in the earth.
- about 52% from the left, 52% from the top: a calm lake.
- about 86% from the left, 55% from the top: an elegant pavilion compound by a river.
- about 73% from the left, 57% from the top: a cluster of small stone islands shaped like lotus petals in a lake.
- about 39% from the left, 58% from the top: a bright, sun-lit mountain range.
- about 64% from the left, 71% from the top: a hidden secluded land: a valley enclosed by cliffs, wrapped in drifting faintly coloured mist with no hard edge.
- about 83% from the left, 75% from the top: a rugged mountain.
- about 42% from the left, 76% from the top: sect buildings on a frosty mountain terrace.
- about 54% from the left, 85% from the top: an academy of many courtyards on a hill.
```
