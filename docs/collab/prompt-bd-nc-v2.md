# Prompt BD-NC v2 — bản đồ vực Nam Cương (kiểu 2)

Cách dùng: mở Gemini, **đính kèm ảnh `docs/ref/ban-do-vuc-cu/nam-cuong.jpg`** (bản đồ cũ của game, làm khung bố cục; đã thay ảnh mới vào game 2026-12-09), rồi dán nguyên đoạn prompt dưới. Nếu Gemini vẫn đổi bố cục, gửi lại câu: "Keep the exact layout of the attached image; only change the painting style."

```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Task: repaint the attached map in the style above. Use the attached image ONLY as the layout guide. Keep the same 3:2 framing, the same bird's-eye angle, and every mountain, lake, river, crater, forest and walled town at the SAME position and roughly the same size as in the attached image. Change only the painting style. Remove completely: every text label and its dark label box, the compass rose, all neon glow, light beams, lava glow and saturated purple or green light. Magical places become atmospheric effects painted as soft washes of tinted mist or smoke with no hard edges.

Layout to keep (positions as in the attached image):
- Top edge, full width: a long range of high mountains (the Five Regions Mountain Range); its peaks carry faint tinted mist from left to right: pale jade, bone white, faded vermilion smoke, pale violet-grey.
- Upper left: a broad forested green mountain with small terraced villages on its slopes; to its right a pale bone-white rocky mountain.
- Upper centre: a volcano with a smoking crater, painted with faded vermilion smoke, not glowing lava; just right of it a cluster of three sharp stone spires; below them a walled city on a plateau with one tall stone tower.
- Upper right: a mountain town with tiled roofs and a small pagoda; at the far right a tall snow peak with a tiny temple near the top.
- Middle left: a round crater lake tinted faded dusty red; to its right a pale misty lake.
- Centre: a river starting near the top centre, flowing down through the middle and bending to the right with small rapids; beside it a mountain shaped like a huge round jar, painted as grey-green rock; left of the river a grove of giant mushrooms in pale lilac-grey ink.
- Middle right: a waterfall falling into a pale jade-green mist; to its right a dark rotting marsh with dead trees; below them a cluster of jagged saw-tooth grey rock peaks; at the far right a dark pagoda half hidden in shadowy mist.
- Left edge: a stone forest of tall thin rock pillars.
- Lower left: a large sunken round pit with cliff walls and thin waterfalls, holding a still pool that reflects a pale sun on one side and a pale moon on the other (soft reflections, not glowing).
- Lower centre: a village of round thatched huts among bamboo groves on a hill.
- Lower right: a valley filled with swirling pale violet-grey mist and faint spires inside it, dreamlike, soft edges.
- Bottom edge and gaps between ranges: thick white sea of clouds, many small forested mountains with waterfalls.

Canon details (must follow): the southern frontier is ten thousand steep mountains covered in dense primeval forest, wet, misty and wild; clans live in mountain villages, not in big empires. Everything small at this scale; the whole region spreads far into the distance. No diorama, no miniature, no box, no glass panels.

Image size 1536x1024, landscape 3:2.
```

Khi có ảnh: đổi cỡ về 1536×1024, lưu đè `src/assets/art/maps/nam-cuong.jpg`, ghi CREDITS. Ảnh mới không có chữ, nên tên địa danh phải vẽ bằng code (đọc toạ độ từ ảnh cũ). Cờ thế lực trong `regionMaps.ts` giữ nguyên vì bố cục không đổi; soát lại từng cờ sau khi thay.
