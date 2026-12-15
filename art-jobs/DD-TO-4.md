# DD-TO-4 — Huy hiệu địa điểm bản đồ 4/4 (gộp 12 hình, tiết kiệm quota)

- Trạng thái: xong (bỏ ô 6 `dh-dao-hoang` hải đăng kiểu Tây, ô 11 `tm-phe-tich` tượng Ai Cập: lệch nguyên tác, giữ hình nét cũ)
- Tỉ lệ: 4:3
- Lưu ảnh: art-inbox/DD-TO-4.png
- Dùng cho: hình địa điểm trên bản đồ vùng (thay ký hiệu nét vẽ). Cắt lưới 4×3, mỗi ô tròn → 256×256 webp `src/assets/art/places/<id>.webp`, khai báo `placeArt.ts`. Thứ tự: 1=`bn-doc-thao` 2=`bn-gio-bac` 3=`dh-bai-cat` 4=`dh-ngap-man` 5=`dh-ran-san-ho` 6=`dh-dao-hoang` 7=`dh-phong-hoa` 8=`tm-oc-dao` 9=`tm-sa-mac` 10=`tm-xich-nham` 11=`tm-phe-tich` 12=`tm-han-thon`.
- Nguồn: Độc thảo nguyên: Nguyên tác (tên, mô tả trong data) · Đồng gió bấc: Tự chế · Bãi cát ven biển: Tự chế · Rừng ngập mặn: Tự chế · Rạn san hô nông: Tự chế · Thiên Tỉnh đảo: Nguyên tác (tên, mô tả trong data) · Đài lửa Thiên Tỉnh: Nguyên tác (tên, mô tả trong data) · Ốc đảo Sa Tỉnh: Nguyên tác (tên, mô tả trong data) · Sa mạc cát vàng: Tự chế · Hẻm đá đỏ: Tự chế · Sa mạc Vạn Tượng: Nguyên tác (tên, mô tả trong data) · Hàn thôn: Nguyên tác (tên, mô tả trong data). Chi tiết cảnh lấy theo mô tả vùng trong `exploreZones.ts`; bố cục, góc nhìn tự chế.

## Prompt
```text
Generate an image. A sheet of 12 separate small round landscape vignettes arranged in a neat grid of 4 columns and 3 rows on one pure white page, each vignette a circular miniature painting of a place seen from a high three-quarter angle, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch:
1. top row first: a prairie of dark purple-green poisonous grass.
2. top row second: an empty cold plain swept by north wind.
3. top row third: a white sandy beach with shells at the tide line.
4. top row fourth: a mangrove forest with tangled roots in shallow water.
5. second row first: a shallow coral reef exposed at low tide with sharp rocks.
6. second row second: a rocky offshore island with a beacon tower and eagles.
7. second row third: a stone beacon fire tower on a coastal rock with a flame burning.
8. second row fourth: a desert oasis with a sand well, water and date palms.
9. bottom row first: endless golden sand dunes under a hot sun.
10. bottom row second: a red rock canyon with blood-red ore.
11. bottom row third: a desert with giant stone statues half buried in sand.
12. bottom row fourth: a small desert village of low mud houses and a deep well.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on rocks, trees as tiny ink dots, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), each vignette fading softly into the white paper at its round edge. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
