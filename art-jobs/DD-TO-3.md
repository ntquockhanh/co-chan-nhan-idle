# DD-TO-3 — Huy hiệu địa điểm bản đồ 3/4 (gộp 16 hình, tiết kiệm quota)

- Trạng thái: xong
- Tỉ lệ: 1:1
- Lưu ảnh: art-inbox/DD-TO-3.png
- Dùng cho: hình địa điểm trên bản đồ vùng (thay ký hiệu nét vẽ). Cắt lưới 4×4, mỗi ô tròn → 256×256 webp `src/assets/art/places/<id>.webp`, khai báo `placeArt.ts`. Thứ tự: 1=`nc-phi-hau-son` 2=`nc-thac-doc` 3=`nc-hu-ne-son` 4=`tc-dong-ruong` 5=`tc-truc-lam` 6=`tc-mo-dong` 7=`tc-co-chien-truong` 8=`tc-linh-diep-coc` 9=`tc-thien-the-son` 10=`tc-lac-phach-coc` 11=`tc-duong-may` 12=`bn-thao-nguyen` 13=`bn-ho-nuoc` 14=`bn-doi-cat` 15=`bn-tuyet-nguyen` 16=`bn-dong-co`.
- Nguồn: Phi Hầu sơn: Nguyên tác (tên, mô tả trong data) · Thác độc: Nguyên tác (tên, mô tả trong data) · Hủ Nê sơn: Nguyên tác (tên, mô tả trong data) · Đồng ruộng ven thành: Tự chế · Trúc lâm sương mù: Tự chế · Mỏ đồng bỏ hoang: Tự chế · Cổ chiến trường hoang sơn: Tự chế · Linh Điệp cốc: Nguyên tác (tên, mô tả trong data) · Thiên Thê sơn: Nguyên tác (tên, mô tả trong data) · Lạc Phách cốc: Nguyên tác (tên, mô tả trong data) · Đường mây núi: Tự chế · Thảo nguyên cỏ biếc: Nguyên tác (tên, mô tả trong data) · Nguyệt Nha hồ: Nguyên tác (tên, mô tả trong data) · Đồi cát gió bắc: Tự chế · Tuyết nguyên: Nguyên tác (tên, mô tả trong data) · Đồng cỏ cao: Tự chế. Chi tiết cảnh lấy theo mô tả vùng trong `exploreZones.ts`; bố cục, góc nhìn tự chế.

## Prompt
```text
Generate an image. A sheet of 16 separate small round landscape vignettes arranged in a neat 4 by 4 grid on one pure white page, each vignette a circular miniature painting of a place seen from a high three-quarter angle, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch:
1. top row first: mist-shrouded mountains with monkeys on a road checkpoint.
2. top row second: a waterfall of murky green poisonous water lined with poisonous weeds.
3. top row third: a tall black mountain with slopes covered in rotting mud.
4. top row fourth: rice paddies near a sect town with a merchant cart.
5. second row first: a misty bamboo forest, small pale glowing mushrooms at the roots.
6. second row second: an abandoned mine entrance with old timber supports and copper-green rocks.
7. second row third: an ancient battlefield on a barren hill, broken weapons and bones in the earth.
8. second row fourth: a flower valley with swarms of butterflies.
9. third row first: a mountain with endless stone stairs climbing like a ladder to the sky.
10. third row second: a gloomy valley with eerie swirling grey wind.
11. third row third: a mountain path disappearing into clouds.
12. third row fourth: green grassland with round felt yurts of a nomad tribe and grazing herds.
13. bottom row first: a crescent-moon shaped lake in the middle of grassland.
14. bottom row second: rolling yellow loess dunes with horses galloping through dust.
15. bottom row third: a vast frozen snowfield with a few wolves.
16. bottom row fourth: chest-high tall grass swaying in wind.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on rocks, trees as tiny ink dots, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), each vignette fading softly into the white paper at its round edge. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
