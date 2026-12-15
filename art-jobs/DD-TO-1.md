# DD-TO-1 — Huy hiệu địa điểm bản đồ 1/4 (gộp 16 hình, tiết kiệm quota)

- Trạng thái: xong
- Tỉ lệ: 1:1
- Lưu ảnh: art-inbox/DD-TO-1.png
- Dùng cho: hình địa điểm trên bản đồ vùng (thay ký hiệu nét vẽ). Cắt lưới 4×4, mỗi ô tròn → 256×256 webp `src/assets/art/places/<id>.webp`, khai báo `placeArt.ts`. Thứ tự: 1=`tms-ven-trai` 2=`tms-rung-truc` 3=`tms-thac-nuoc` 4=`tms-vach-hau` 5=`tms-khe-da` 6=`tms-dinh-nui` 7=`tms-lang-coc` 8=`tms-doc-lien-minh` 9=`tms-thach-lam` 10=`tms-dong-ngo-cong` 11=`tms-loi-vach` 12=`tms-ham-ngam` 13=`tms-suon-gio` 14=`td-thanh-ngoai` 15=`td-hoang-kim-son` 16=`td-tuyet-loi-son`.
- Nguồn: Cổng sơn trại: Nguyên tác (tên, mô tả trong data) · Rừng trúc tiền sơn: Nguyên tác (tên, mô tả trong data) · Thác nước sau núi: Nguyên tác (tên, mô tả trong data) · Vách đá bầy khỉ: Nguyên tác (tên, mô tả trong data) · Khe nứt hang đá: Nguyên tác (tên, mô tả trong data) · Đỉnh Thanh Mao: Nguyên tác (tên, mô tả trong data) · Lang Cốc thâm sơn: Tự chế · Dốc Liên Minh: Nguyên tác (tên, mô tả trong data) · Thạch lâm: Nguyên tác (tên, mô tả trong data) · Động Kim Ngô Công: Nguyên tác (tên, mô tả trong data) · Lối mòn men vách: Tự chế · Đường hầm ngầm: Tự chế · Sườn núi lộng gió: Tự chế · Ngoại ô thành Thương gia: Nguyên tác (tên, mô tả trong data) · Hoàng Kim sơn: Nguyên tác (tên, mô tả trong data) · Tuyết Lôi sơn: Nguyên tác (tên, mô tả trong data). Chi tiết cảnh lấy theo mô tả vùng trong `exploreZones.ts`; bố cục, góc nhìn tự chế.

## Prompt
```text
Generate an image. A sheet of 16 separate small round landscape vignettes arranged in a neat 4 by 4 grid on one pure white page, each vignette a circular miniature painting of a place seen from a high three-quarter angle, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch:
1. top row first: the wooden gate of a mountain village stockade on a green mountainside, terraced fields of pale blue moon-orchids nearby.
2. top row second: a dense grove of tall bamboo at the foot of a mountain, a narrow path entering it.
3. top row third: a waterfall behind a mountain falling into a clear rocky stream.
4. top row fourth: a tall cliff face with tiny monkeys perched on ledges.
5. second row first: deep dark crevices and a cave mouth split into a rock wall.
6. second row second: a windswept green mountain peak with an eagle nest on a high crag.
7. second row third: a deep shadowy valley between steep slopes, a few small wolves at its mouth.
8. second row fourth: an open bare grassy slope on a mountainside, three small banners planted on it.
9. third row first: an underground forest of stone pillars and hanging stalactites inside a cavern.
10. third row second: a carved stone door set into rock, a large golden centipede coiled before it.
11. third row third: a narrow ledge path hugging a sheer cliff.
12. third row fourth: a damp dark tunnel entrance at the foot of a mountain.
13. bottom row first: a barren rocky mountain slope with wind-bent grass.
14. bottom row second: the outskirts of a great walled trading city, fields and a roadside inn before the walls.
15. bottom row third: a mountain with exposed golden ore veins glinting on its slopes.
16. bottom row fourth: a snow-covered mountain under dark clouds with a lightning bolt, a small caravan rest station at its foot.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on rocks, trees as tiny ink dots, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), each vignette fading softly into the white paper at its round edge. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
