# DD-NGA-RE — Ngã rẽ vẽ tay (lối tách 2 / 3 nhánh) + sương mù cho lối chưa rõ

- Trạng thái: xong (2026-12-15) — cắt vào `src/assets/art/fork/` (giấy → trong suốt, không dùng multiply vì `.xv-fork` có z-index), khai báo `data/forkArt.ts`. Ô 1–2 (ngã rẽ nhìn từ trên) đã bỏ, thay bằng DD-NGA-TRUC; còn dùng ô 3–4 (sương)
- Tỉ lệ: 4:3
- Lưu ảnh: art-inbox/DD-NGA-RE.png
- Dùng cho: thay nét svg đơn giản của ngã rẽ trong màn lên đường (`ExploreStage` `.xv-fork`, người chơi chê "quá đơn giản" 2026-12-15) và dấu "?" / thẻ "Sương mù" khi chưa dò được lối (`ExploreForks`). Cắt lưới 2×2: 1=`nga-re-2` 2=`nga-re-3` (đặt đè lên nền đường bằng `mix-blend-mode: multiply`, webp `src/assets/art/paths/`), 3=`suong-tron` (huy hiệu tròn 256×256 `places/`), 4=`suong-loi` (ảnh thẻ, webp `events/`?) — khai báo trong file map tương ứng.
- Nguồn: Tự chế (cảnh lối mòn, sương núi). Kiểu 2 (sơn thủy nhạt) cho khớp nền đường.

## Prompt
```text
Generate an image. A sheet of 4 separate paintings arranged in a neat 2 by 2 grid on one pure white page, wide white gaps between them, each painting fading softly into the white paper at its edges:
1. top left: a narrow earthen mountain footpath seen from directly above, entering from the bottom center and splitting like a letter Y into TWO trails that curve away and end near the top left corner and the top right corner; worn dirt with small pebbles, wheel ruts and tufts of grass along the edges; only the path itself is painted, everything around it is left as pure white paper.
2. top right: the same kind of narrow earthen footpath seen from directly above, entering from the bottom center and splitting into THREE trails ending near the top left corner, the top center and the top right corner; small pebbles and grass tufts along the edges; only the path is painted, everything else pure white paper.
3. bottom left: a round vignette of a mountain trail completely swallowed by thick drifting white mist, only faint silhouettes of pine trees and rocks visible.
4. bottom right: a wide view of a forest path disappearing into dense grey-white fog between dark tree trunks, mysterious and quiet.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on earth and stones, muted desaturated palette (pale umber, faded ochre, soft grey-green, pale grey), cream-white paper. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no question marks, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines, no people.
```
