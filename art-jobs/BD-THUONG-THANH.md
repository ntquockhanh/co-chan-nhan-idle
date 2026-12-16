# BD-THUONG-THANH — Bản đồ khu vực thành Thương gia

- Trạng thái: xong · Tạo lúc: 2026-12-16 (Gemini web, khổ 16:9, cắt giữa còn 3:2)
- Tỉ lệ: 3:2 (Gemini không có 3:2: tạo 16:9 rồi cắt hai bên)
- Lưu ảnh: art-inbox/BD-THUONG-THANH.png
- Dùng cho: bản đồ khu vực `src/assets/art/zones/thuong-gia-thanh.jpg` (1536×1024), khu lớn mới; vị trí các vùng theo % trong prompt → `pos` trong `exploreZones.ts` khi dựng khu.
- Nguồn: Nguyên tác (sagaofgu, Shang Clan City / Shang Liang Mountain): thành phủ trọn núi Thương Lương, cổng thành lớn ở chân núi (ch.258); ngoại thành lộn xộn nhà tre, nhà đất, nhà gạch, lều, nhà trên cây, nhà hình nấm, hang, tháp, đủ màu (ch.260); nội thành đục vào lòng núi, đường rộng mười xe ngựa (ch.260–261); năm vùng từ tâm ra ngoài, cổng thu phí (ch.261); khu chiến đấu hơn 80 lôi đài (ch.265); lớn nhất Nam Cương, hơn vạn cửa tiệm (ch.265). Tự chế: vị trí từng vùng, khu nhà đấu giá / đổ thạch, dinh thự Thương gia trên đỉnh.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people visible at this scale. A single great mountain entirely covered by a sprawling city from foot to summit, the largest trading city of the southern wilds. The scene contains these distinct places, each clearly readable as its own area, small at this scale:
- about 50% from the left, 88% from the top: a huge city gate with a short stretch of wall at the very foot of the mountain, a wide road leading into it.
- about 28% from the left, 68% from the top: the chaotic outer city on the lower slopes, a dense jumble of bamboo houses, dried-mud huts, brick houses, shacks, treehouses, mushroom-shaped houses and cave dwellings in many faded colors.
- about 72% from the left, 66% from the top: terraces holding dozens of small square stone fighting platforms side by side, some with uneven rocky surfaces.
- about 50% from the left, 46% from the top: an enormous gateway cut into the mountain face, with a broad road wide enough for ten carts entering the mountain's interior, rows of lanterns along it.
- about 24% from the left, 38% from the top: a quarter of large tiled halls with walled courtyards, busy market halls.
- about 76% from the left, 30% from the top: a quiet walled garden estate with a pond and a pavilion among trees.
- about 50% from the left, 12% from the top: the summit crowned with stately clan halls and tiered roofs half hidden in clouds.
Faint roads: from the city gate zigzagging up through the outer city to the great mountain gateway and on to the summit; branches from the outer city to the market halls and to the fighting terraces; a branch from the gateway to the garden estate.
```
