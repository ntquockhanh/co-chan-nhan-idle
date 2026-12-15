# DD-TO-2 — Huy hiệu địa điểm bản đồ 2/4 (gộp 16 hình, tiết kiệm quota)

- Trạng thái: xong
- Tỉ lệ: 1:1
- Lưu ảnh: art-inbox/DD-TO-2.png
- Dùng cho: hình địa điểm trên bản đồ vùng (thay ký hiệu nét vẽ). Cắt lưới 4×4, mỗi ô tròn → 256×256 webp `src/assets/art/places/<id>.webp`, khai báo `placeArt.ts`. Thứ tự: 1=`td-bach-cot-son` 2=`td-quan-dao` 3=`td-deo-tuyet` 4=`td-doc-xuong` 5=`tx-chan-nui` 6=`tx-son-coc` 7=`tx-dam-doc` 8=`tx-phuc-dia` 9=`tx-hoa-than` 10=`tx-phi-lai` 11=`tx-deo-phi-lai` 12=`nc-ven-trai` 13=`nc-rung-chuong` 14=`nc-dam-doc` 15=`nc-hang-doi` 16=`nc-van-thu`.
- Nguồn: Bạch Cốt sơn: Nguyên tác (tên, mô tả trong data) · Quan đạo ngoài thành: Tự chế · Đèo tuyết: Tự chế · Dốc đá xương: Tự chế · Chân núi Tam Xoa: Nguyên tác (tên, mô tả trong data) · Sơn cốc gió hú: Tự chế · Đầm độc sau núi: Tự chế · Cửa đất truyền thừa Tam Vương: Nguyên tác (tên, mô tả trong data) · Hỏa Thán sơn: Nguyên tác (tên, mô tả trong data) · Phi Lai sơn: Nguyên tác (tên, mô tả trong data) · Đèo đá sang Phi Lai: Tự chế · Cổng trại gia tộc: Tự chế · Rừng chướng khí: Tự chế · Đầm lầy độc: Tự chế · Hang dơi đá vôi: Tự chế · Thâm sơn vạn thú: Tự chế. Chi tiết cảnh lấy theo mô tả vùng trong `exploreZones.ts`; bố cục, góc nhìn tự chế.

## Prompt
```text
Generate an image. A sheet of 16 separate small round landscape vignettes arranged in a neat 4 by 4 grid on one pure white page, each vignette a circular miniature painting of a place seen from a high three-quarter angle, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch:
1. top row first: a lone pale white mountain of bone-white rock, a cave mouth with twisted spiral bone spikes.
2. top row second: a wide dirt highway with a small roadside tea stall.
3. top row third: a frozen mountain pass in blowing snow.
4. top row fourth: a white stony slope strewn with animal bones.
5. second row first: a camp of tents at the foot of a three-pronged mountain.
6. second row second: a howling windy ravine between bare rock walls, crows in the air.
7. second row third: a poisonous swamp with greenish vapor rising behind a mountain.
8. second row fourth: an ancient stone gateway set into a three-pronged mountain, glowing faintly.
9. third row first: a dormant volcano with smoking vents and exposed black coal.
10. third row second: a mountain with a guarded clan camp and a watch post on the path up.
11. third row third: a rocky pass with dead trees full of black crows.
12. third row fourth: a village stockade gate with hill-side crop fields in a southern jungle.
13. bottom row first: a humid tropical jungle with drifting poisonous mist.
14. bottom row second: a stagnant muddy swamp with rotten trees.
15. bottom row third: a limestone cave mouth with bats flying out.
16. bottom row fourth: deep primeval mountain forest with a large beast silhouette among the trees.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on rocks, trees as tiny ink dots, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), each vignette fading softly into the white paper at its round edge. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
