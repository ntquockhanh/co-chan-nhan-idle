# DD-NGA-TRUC — Cảnh ngã rẽ nhìn ngang tầm mắt, 14 địa hình

- Trạng thái: xong (2026-12-15) — 5 lượt tạo: tờ 1–4 + vẽ lại riêng phế tích (tờ 4 Gemini vẽ vòm / cột kiểu La Mã, lệch nguyên tác → `DD-NGA-TRUC-5.png`, tường đất, cổng mái ngói, sư tử đá). Cuối nhánh đo tay, ghi trong `forkArt.ts`.
- Tỉ lệ: tờ 1–3 khung 3:4 (lưới 2×2), tờ 4 khung 4:3 (2 cảnh cạnh nhau)
- Lưu ảnh: art-inbox/DD-NGA-TRUC-1.png … -4.png
- Dùng cho: thay ngã rẽ vẽ từ trên xuống (DD-NGA-RE, người chơi chê "không khớp hình với các lối đi", 2026-12-15). Khi gặp ngã rẽ, màn lên đường đổi sang cảnh nhìn thẳng phía trước, lối tách 3 nhánh trái / giữa / phải; dấu lối đặt ở cuối mỗi nhánh (2 lối thì dùng trái và phải). Mỗi loại nền đường (`data/pathArt.ts`, 14 loại) một cảnh → `src/assets/art/fork/<kind>.webp`, khai báo `data/forkArt.ts`.
- Nguồn: Tự chế (cảnh lối mòn theo địa hình). Kiểu 2 (sơn thủy màu nhạt), màu theo nền đường đang dùng.
- Người chơi chốt (2026-12-15): cảnh nhìn trực diện, đủ 14 địa hình, mỗi địa hình một cảnh 3 nhánh.

Bố cục chung (chép vào mỗi ô):
> seen at standing eye level from the middle of the trail; the trail starts wide at the bottom center and a short way ahead splits into THREE clearly separate branches: one bends left and vanishes into mist about one fifth from the left edge and one third from the top, one goes straight ahead and vanishes into mist at the center one third from the top, one bends right and vanishes into mist about one fifth from the right edge and one third from the top; clear strips of terrain between the branches; the top quarter is soft mist; the edges of the painting fade into cream paper.

## Tờ 1 (3:4) — duong, rung, nui, mo
```text
Generate an image. A sheet of 4 separate paintings in a neat 2 by 2 grid on one cream paper page, wide blank gaps between them, every painting is a tall portrait panel. In EVERY painting the view is at standing eye level from the middle of a trail; the trail starts wide at the bottom center and a short way ahead splits into THREE clearly separate branches: one bends left and vanishes into mist about one fifth from the left edge and one third from the top, one goes straight ahead and vanishes into mist at the center one third from the top, one bends right and vanishes into mist about one fifth from the right edge and one third from the top; clear strips of terrain between the branches; the top quarter is soft mist; the edges of each painting fade into the paper.
1. top left: a worn earthen dirt road through low grassy hills, wheel ruts, small pebbles and scattered rocks.
2. top right: a narrow forest trail of packed earth under tall leafy trees and undergrowth, roots crossing the trail.
3. bottom left: a mountain path of rough stone slabs between grey boulders and twisted pine trees.
4. bottom right: an abandoned mine: old rusty rail tracks on gravel between broken wooden props and rubble, the three branches are three rail tunnels in a dark rock face.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on earth, rocks and wood, trees painted with fine strokes and small ink dots, muted desaturated palette (pale umber, faded ochre, soft grey-green, pale grey-blue), cream aged paper, deep atmospheric perspective. NOT cartoon, NOT children's book illustration, no thick outlines, no flat color fills, no saturated colors, no glow, no 3D render. No people, no animals, no text, no labels, no letters, no numbers, no signs, no signature, no seal stamp, no watermark, no frame, no border lines.
```

## Tờ 2 (3:4) — co, coc, cat, tuyet
(Cùng khung prompt tờ 1, đổi 4 ô:)
1. tall wild grassland, the branches are trampled earth paths through waist-high grass.
2. a rocky gorge path between big blocky limestone boulders, gravel and dry grass.
3. a desert of rolling sand dunes, the branches are faint trails of footprints over the dunes.
4. a snowy mountain trail, deep snow, snow-covered rocks and bare frosted shrubs.

## Tờ 3 (3:4) — nuoc, dam, thac, truc
1. a shallow rocky river, the three branches are three lines of flat stepping stones across the water.
2. a reed marsh, the three branches are three narrow wooden plank boardwalks over murky water.
3. a rocky streambed path beside a small waterfall and cascading water between mossy boulders.
4. a dense bamboo grove, packed earth paths between tall bamboo stalks.

## Tờ 4 (4:3, 2 ô cạnh nhau) — hang, phe-tich
1. left: inside a large cave, stone floor, stalagmites and stalactites, the three branches are three dark cave passages lit faintly.
2. right: ancient ruins, a cracked flagstone path between crumbling stone walls and fallen pillars overgrown with weeds.
