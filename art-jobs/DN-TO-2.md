# DN-TO-2 — Tờ nền đường dọc 2/2 (gộp 6 nền, tiết kiệm quota)

- Trạng thái: xong
- Tỉ lệ: 4:3
- Lưu ảnh: art-inbox/DN-TO-2.png
- Dùng cho: nền cuộn dọc khi đi đường theo địa hình (ZoneIconKind). Cắt lưới 4 cột × 2 hàng, mỗi ô 2:3 → 480×720, tự làm liền mép trên–dưới (trộn mép), webp `src/assets/art/paths/<kind>.webp`, khai báo `pathArt.ts`. Thứ tự: ô 1 = `tuyet`, ô 2 = `dam`, ô 3 = `mo`, ô 4 = `phe-tich`, ô 5 = `cat`, ô 6 = `nuoc`.
- Nguồn: Tự chế: cảnh nền chung theo địa hình (Đèo tuyết, Đầm lầy, Mỏ bỏ hoang, Chiến trường cũ, Cồn cát, Rạn đá ven biển), không phải địa danh nguyên tác.

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, quiet and majestic. NOT cartoon, NOT children's book illustration, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark.

A sheet of 6 separate tall vertical landscape panels on one page, arranged in a grid of 4 columns and 2 rows, every panel exactly the same size with a 2:3 portrait shape, separated by thin strips of plain cream paper, no frames or borders around them. The last two panels of the bottom row stay plain empty cream paper. In every panel the view looks straight down a path from slightly above: the path enters at the bottom center and leads away to the top center, staying in the middle of the panel along its whole length, with the scenery filling both sides right to the panel edges. No characters, no animals, no horizon, no sky in any panel.
1. top row, 1st panel: a snow-covered pass, drifts and icy rocks on both sides.
2. top row, 2nd panel: a swamp of dark still water, reeds and rotting logs on both sides of a muddy causeway.
3. top row, 3rd panel: an abandoned mine track, timber props, ore rubble and spoil heaps.
4. top row, 4th panel: a desolate old battlefield, broken walls, scattered stones and rusted debris.
5. bottom row, 1st panel: rolling sand dunes on both sides, sand drifting across the track.
6. bottom row, 2nd panel: a shallow rocky reef at low tide, tide pools and wet rocks.
```
