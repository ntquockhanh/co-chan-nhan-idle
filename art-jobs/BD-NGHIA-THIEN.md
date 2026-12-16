# BD-NGHIA-THIEN — Bản đồ khu vực Nghĩa Thiên sơn

- Trạng thái: xong · Tạo lúc: 2026-12-16 (Gemini web, khổ 16:9, cắt giữa còn 3:2)
- Tỉ lệ: 3:2 (Gemini không có 3:2: tạo 16:9 rồi cắt hai bên)
- Lưu ảnh: art-inbox/BD-NGHIA-THIEN.png
- Dùng cho: bản đồ khu vực `src/assets/art/zones/nghia-thien.jpg` (1536×1024), khu lớn mới; vị trí các vùng theo % trong prompt → `pos` trong `exploreZones.ts` khi dựng khu.
- Nguồn: Nguyên tác (sagaofgu, Yi Tian Mountain / Yi Tian Village): núi cao đẹp, cây rậm, thung sâu, cầu vồng sau mưa (ch.971); chiến trường chính – ma đạo, sau trận là đất chết đầy dấu giao tranh (ch.1922); Nghĩa Thiên thôn dựng ở núi, bị phá khi mới xây móng (ch.963, ch.1000). Tự chế: vị trí các vùng, khe vách đá; vẽ cảnh trước đại chiến tiên Cổ (núi còn nguyên), một sườn đã có dấu trận phàm nhân.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people visible at this scale. A single tall, beautiful mountain peak with lush forests and deep valleys, one flank scarred by a recent battle. The scene contains these distinct places, each clearly readable as its own area, small at this scale:
- about 50% from the left, 86% from the top: an unfinished village at the foot of the mountain, only bare stone foundations and a few wooden frames, some already broken.
- about 24% from the left, 62% from the top: a deep forested valley with a thin stream at the bottom (a stretch of terrain between two places).
- about 74% from the left, 60% from the top: a scarred battlefield slope, churned bare earth, scorched patches and toppled trees, no life.
- about 50% from the left, 40% from the top: a high ridge path along the mountain shoulder with old pines (a stretch of terrain between two places).
- about 80% from the left, 26% from the top: a narrow cliff gorge with a waterfall.
- about 48% from the left, 10% from the top: the tall graceful summit wrapped in mist, a faint pale rainbow arching beside it after rain.
Faint footpaths: from the village up the valley to the ridge and on to the summit; from the village across the battlefield slope to the gorge; from the ridge to the gorge.
```
