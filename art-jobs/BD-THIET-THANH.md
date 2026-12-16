# BD-THIET-THANH — Bản đồ khu vực thành Thiết gia

- Trạng thái: xong · Tạo lúc: 2026-12-16 (Gemini web, khổ 16:9, cắt giữa còn 3:2)
- Tỉ lệ: 3:2 (Gemini không có 3:2: tạo 16:9 rồi cắt hai bên)
- Lưu ảnh: art-inbox/BD-THIET-THANH.png
- Dùng cho: bản đồ khu vực `src/assets/art/zones/thiet-gia-thanh.jpg` (1536×1024), khu lớn mới; vị trí các vùng theo % trong prompt → `pos` trong `exploreZones.ts` khi dựng khu.
- Nguồn: Nguyên tác (sagaofgu, Tie Clan City / Tie Clan Mountain Fort): thành của Thiết gia trên nửa trên Vạn Thành sơn (ch.211); tường đá đen cao dày (ch.211); nhà đá và tháp thép leo dần lên đỉnh (ch.211); trên đỉnh có Trấn Ma Tháp, tháp thép hơn 300 m, gần trăm tầng, cổ kính, mây trắng vờn đỉnh (ch.211); lầu tộc trưởng trên đỉnh, canh gác nghiêm (ch.211); đường phố đông xe ngựa (ch.211). Tự chế: vị trí các vùng, nửa dưới núi là rừng và đường dẫn lên.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people visible at this scale. A great mountain whose upper half is a fortified city behind tall thick black stone walls, the lower half wild forested slopes. The scene contains these distinct places, each clearly readable as its own area, small at this scale:
- about 50% from the left, 90% from the top: a road and a small waystation at the foot of the mountain among dark forest.
- about 30% from the left, 74% from the top: steep forested lower slopes with a switchback road (a stretch of terrain between two places).
- about 50% from the left, 58% from the top: a massive gate in the tall black stone wall that rings the mountain at mid height.
- about 28% from the left, 42% from the top: a district of grey stone houses with busy streets climbing the slope.
- about 72% from the left, 44% from the top: a district of dark steel towers and workshops with thin smoke.
- about 68% from the left, 20% from the top: a heavily guarded walled pavilion compound just below the summit.
- about 48% from the left, 8% from the top: a colossal ancient dark steel tower of nearly a hundred storeys on the summit, white clouds coiling around its top.
Faint roads: from the waystation up the switchbacks to the black gate, then through the stone district and the steel district up to the guarded compound and the tower.
```
