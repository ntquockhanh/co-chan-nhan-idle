# DN-TO-1 — Tờ nền đường dọc 1/2 (gộp 8 nền, tiết kiệm quota)

- Trạng thái: xong
- Tỉ lệ: 4:3
- Lưu ảnh: art-inbox/DN-TO-1.png
- Dùng cho: nền cuộn dọc khi đi đường theo địa hình (ZoneIconKind). Cắt lưới 4 cột × 2 hàng, mỗi ô 2:3 → 480×720, tự làm liền mép trên–dưới (trộn mép), webp `src/assets/art/paths/<kind>.webp`, khai báo `pathArt.ts`. Thứ tự: ô 1 = `truc`, ô 2 = `rung`, ô 3 = `co`, ô 4 = `duong`, ô 5 = `nui`, ô 6 = `coc`, ô 7 = `thac`, ô 8 = `hang`.
- Nguồn: Tự chế: cảnh nền chung theo địa hình (Rừng trúc, Rừng rậm, Đồng cỏ, Đường mòn núi, Sườn núi, Sơn cốc, Thác suối, Hang đá), không phải địa danh nguyên tác.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, quiet and majestic. NOT cartoon, NOT children's book illustration, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark.

A sheet of 8 separate tall vertical landscape panels on one page, arranged in a grid of 4 columns and 2 rows, every panel exactly the same size with a 2:3 portrait shape, separated by thin strips of plain cream paper, no frames or borders around them. In every panel the view looks straight down a path from slightly above: the path enters at the bottom center and leads away to the top center, staying in the middle of the panel along its whole length, with the scenery filling both sides right to the panel edges. No characters, no animals, no horizon, no sky in any panel.
1. top row, 1st panel: a forest of tall straight bamboo crowding both sides, fallen leaves on the path.
2. top row, 2nd panel: dense humid jungle, big leaves, hanging vines and roots on both sides.
3. top row, 3rd panel: tall waving grassland on both sides.
4. top row, 4th panel: a plain mountain trail with scattered stones, grass tufts and low shrubs.
5. bottom row, 1st panel: steep grey rock slopes with ledges and a few bent pines.
6. bottom row, 2nd panel: a narrow valley floor between high shadowed cliffs, dry grass.
7. bottom row, 3rd panel: a rocky stream with small cascades running beside the path, wet boulders.
8. bottom row, 4th panel: the inside of a dim cave, rough rock walls and stalactites on both sides.
```
