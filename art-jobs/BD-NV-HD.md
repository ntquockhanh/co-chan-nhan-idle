# BD-NV-HD — Bản đồ Ngũ Vực hoàn chỉnh một tranh, chi tiết cao (thay mọi tranh ghép)

- Trạng thái: xong (2026-12-15, Gemini web /u/5 vì Antigravity không nhận được lệnh; ảnh mẫu kê dải sương trên dưới thành 4:3 1536×1152, ảnh ra 4:3 2336×1752, cắt giữa về 3:2 2336×1557, vá dấu sao Gemini ở góc phải dưới; đè `src/assets/art/ban-do-ngu-vuc.jpg`)
- Tỉ lệ: 3:2
- Độ phân giải: cao nhất công cụ cho phép (mong muốn 4K, tối thiểu cạnh dài 2048 px)
- Ảnh mẫu: src/assets/art/ban-do-ngu-vuc.jpg (gửi kèm, prompt là sửa trên ảnh này)
- Lưu ảnh: art-inbox/BD-NV-HD.png
- Dùng cho: thay `src/assets/art/ban-do-ngu-vuc.jpg` và bỏ 16 tranh ô `vien-dia/` cùng tranh khu chồng lên bản đồ lớn (người chơi không thích bản đồ ghép, 2026-12-15). Bố cục phải giữ nguyên để toạ độ 164 địa danh (`src/data/worldSites.ts`) và ranh giới vực (`src/screens/worldMapShapes.ts`) vẫn khớp.
- Nguồn nguyên tác: năm vực (Nam Cương núi rừng chướng khí ở nam; Bắc Nguyên đồng cỏ phẳng, tuyết ở bắc; Tây Mạc sa mạc cồn cát, ốc đảo; Đông Hải biển nhiều đảo; Trung Châu ở giữa, Thiên Thê ở chính giữa, phía nam đồi thấp, đồng bằng sông, Lạc Thiên Hà); vực bích ngăn các vực (đã chốt ở BD-NV v7: tả như sương màu bốc cao rồi tan).
- Tự chế: chi tiết thêm (sườn núi nhỏ, suối, rừng, cồn cát, đảo nhỏ) để phóng to vẫn có cái xem; màu và ánh sáng chung.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Edit this image: repaint this whole aerial landscape painting of five lands as ONE single seamless, finished painting with much more fine detail, at the highest resolution possible, 3:2. Keep the composition exactly as it is: every coastline, land border, mountain range, desert, grassland, river, lake and sea stays in the same position, size and shape. Do not move, add or remove any large landform. Same viewpoint, seen from very high altitude, terrain at true scale, everything small at this scale.

Add fine detail everywhere so the painting still rewards a close look: countless small ridges with texture strokes, narrow valleys and gorges, forests of tiny ink-dot trees, winding streams joining the rivers, small lakes, cliffs, rolling dunes, snowfields, reefs and scattered small islands. One light, one palette and one brush hand across the entire picture, no visible seams, no patches, no inset pictures, no panels, no frames inside the image.

The five lands, as already placed in the image:
- bottom (south): rugged steep mountain country with jungle valleys and drifting pale-green miasma haze.
- top strip (north): vast flat grassland plains, snowfields toward the far north, few hills.
- left (west): endless golden-ochre sand dunes with a few small oases.
- right (east): wide grey-blue sea with many islands and reefs.
- centre: one very tall stepped mountain exactly in the middle, low hills to its south, river plains and a broad river.

Between the lands, keep the existing tall coloured mist rising very high and dissolving into the sky with no hard edges. No diorama, no miniature, no box, no glass panels, no walls of light, no labels, no text.
```
