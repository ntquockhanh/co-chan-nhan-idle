# BD-VUONG-DINH — Bản đồ khu vực Vương Đình

- Trạng thái: xong · Tạo lúc: 2026-12-16 (Gemini web, khổ 16:9, cắt giữa còn 3:2)
- Tỉ lệ: 3:2 (Gemini không có 3:2: tạo 16:9 rồi cắt hai bên)
- Lưu ảnh: art-inbox/BD-VUONG-DINH.png
- Dùng cho: bản đồ khu vực `src/assets/art/zones/vuong-dinh.jpg` (1536×1024), khu lớn mới; vị trí các vùng theo % trong prompt → `pos` trong `exploreZones.ts` khi dựng khu.
- Nguồn: Nguyên tác (sagaofgu, Imperial Court / Imperial Court Blessed Land): Vương Đình ở Bắc Nguyên, mười năm một lần bão tuyết phủ thảo nguyên, chỉ vào Vương Đình mới tránh được (ch.478); Vương Đình phúc địa là đồng bằng lớn gò đồi mềm như dòng nước ngọc xanh (ch.548); trời vàng ban ngày, bạc ấm ban đêm (ch.609); lâu Bát Thập Bát Chân Dương, quanh đất có tháp nhỏ là tổ dã Cổ (ch.555); màn gió tròn bao quanh, vách dày hàng trăm mét (ch.635). Tự chế: Vương Đình (nguyên tác không tả hình dáng) vẽ thành vòng lều trại các bộ tộc trên thảo nguyên quanh lối vào phúc địa; vị trí các vùng.

- Vẽ lại 2026-12-16 lần 2: bỏ mây xoắn hoa văn, màn gió vẽ thành dải bụi mờ như bão cát nhìn từ xa (no curls / spirals / scroll patterns).

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people visible at this scale. Northern grassland seen from very high: in the lower part a great gathering of nomad tribes on the open steppe, in the upper part a vast hidden plain of smooth jade-green rolling mounds under a pale golden sky, the two separated by a towering ring of whirling wind and dust that rises high and dissolves into the sky with no hard edge. No diorama, no miniature, no box, no glass panels. The scene contains these distinct places, each clearly readable as its own area, small at this scale:
- about 50% from the left, 84% from the top: a huge ring of felt yurts and banners of many tribes on the open grassland, smoke from cooking fires.
- about 20% from the left, 72% from the top: herds of horses and sheep on rolling grassland with a winding river (a stretch of terrain between two places).
- about 80% from the left, 74% from the top: snow-dusted low hills where a blizzard is gathering on the horizon.
- about 50% from the left, 56% from the top: a wide gap in the whirling wind ring where a trodden path enters the hidden plain.
- about 26% from the left, 34% from the top: jade-green rolling mounds dotted with many small slender towers.
- about 52% from the left, 22% from the top: a tall many-storied tower of golden roofs standing alone on the plain.
- about 78% from the left, 32% from the top: a gentle valley of jade-green slopes and a quiet stream.
Faint paths: from the yurt camp to the wind gap, then into the plain to the small towers, the golden tower and the valley; from the camp out to the herds and to the snowy hills.
```
