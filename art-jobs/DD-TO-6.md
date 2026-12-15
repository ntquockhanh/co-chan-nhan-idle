# DD-TO-6 — Huy hiệu Dược đường và Bí địa (bản đồ Gia tộc)

- Trạng thái: xong
- Tạo lúc: 2026-12-15 16:13:30 +0700
- Tỉ lệ: 3:4, tờ lưới 2×2
- Lưu ảnh: art-inbox/DD-TO-6.png
- Dùng cho: `src/assets/art/places/gt-duoc-duong.webp`, `gt-bi-dia.webp` (256×256, ngoài vòng trong suốt, cùng kiểu DD-TO-5). Hiện hai điểm này còn dùng icon nét `herb` / `lair`.
- Nguồn: dược đường, bí địa của gia tộc; hình dáng và cảnh là tự chế (giống mô tả trong ART-PROMPTS.md mục "Dược đường, Bí địa").

- Cách làm: tạo riêng từng huy hiệu thì Gemini vẽ cảnh xa, không khớp bộ cũ; vẽ theo tờ lưới như DD-TO-5 thì khớp. Ô 3, 4 là ô neo (chép mô tả kho, học đường của DD-TO-5) để so nét, không dùng. Cắt: ô 1 → `gt-duoc-duong`, ô 2 → `gt-bi-dia` (256×256, ngoài vòng trong suốt, đo theo `gt-kho.webp`).

## Prompt
```text
Generate an image. A sheet of 4 separate small round vignettes arranged in a neat grid of 2 columns and 2 rows on one pure white page, each vignette a circular miniature painting seen from a high three-quarter angle, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch. All places belong to the same small ancient Chinese mountain village of bamboo and wooden houses with grey tiled roofs:
1. a low medicine hall with a grey tiled roof, round flat bamboo trays of herbs drying before it and a thin wisp of medicinal smoke.
2. a low dark stone doorway cut into a high stone terrace wall, a heavy closed door bound with iron, a paper lantern hanging on each side.
3. a stone storehouse with clay jars and wooden crates stacked before its door.
4. a quiet study hall with open shutters, low desks and stacked bamboo scrolls.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on rocks and wood, trees as tiny ink dots, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue, touches of faded vermilion), each vignette fading softly into the white paper at its round edge. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
