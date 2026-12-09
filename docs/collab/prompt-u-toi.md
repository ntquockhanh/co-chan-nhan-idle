# MD — Vẽ lại tranh 4 màn đầu: thuỷ mặc tả ý, mực chủ đạo (kiểu 2 đơn sắc)

Người chơi chốt (2026-12-09): **màu mực là chủ đạo; các màu khác chỉ loang nhẹ đủ nhận ra**, nền giấy sáng. Sau ba lần thử (u tối: quá tối; bản đồ nét mực kiểu Vạn Kiếp Tu Tiên: chưa ưng; công bút theo ảnh cũ: chưa ưng), người chơi **ưng prompt MD-TD v2** (thuỷ mặc tả ý / phá mặc) và yêu cầu làm các ảnh còn lại theo đúng prompt này. Phạm vi: chỉ tranh / ảnh; giao diện giữ nền giấy, chữ mực.

## Phong cách chung (dán đầu mọi prompt — y nguyên đoạn Style của MD-TD v2)
```
Style: Chinese xieyi ink-wash painting (shuimo, pomo splashed-ink technique) on aged cream rice paper. Bold, soft, layered ink washes with wet edges that bleed into the paper; a few confident dry-brush strokes on the nearest ridges; NO fine detailed outlines, NO gongbi detail, NO hatching. Black and grey ink is the dominant color; other colors are only the faintest washes (a breath of grey-blue in the far mist, a trace of grey-olive on the near slopes). A single soft accent of faded cinnabar red. Generous empty paper, calm, poetic, misty, quiet. NOT colorful, NOT ochre or golden rocks, NOT saturated, NOT dark, NOT night, NOT realistic, NOT 3D, NOT cartoon, NOT anime, no glow. No text, no calligraphy, no letters, no signature, no seal stamp, no watermark, no frame.
```

## MD-TD — nền tiêu đề ✅ (đã vào game 2026-12-09)
```
Scene: wide 16:9 view. On the left third, one tall steep mountain peak rises out of a sea of drifting clouds, painted in dark wet ink at its ridge fading to pale grey toward its foot. Behind it, four or five layers of receding mountain ridges, each layer paler than the one in front, separated by bands of white mist. Halfway up the tall peak, a tiny line of nine or ten dim cinnabar-red lantern dots runs down the slope (a mountain village at night in light spring rain, only hinted). Very faint slanting rain strokes. In the upper left sky, a pale, soft faded-cinnabar moon partly veiled by mist. The whole right half and upper middle is quiet open misty sky and pale far ridges only (a title will be placed there). Lower edge: the darkest, nearest ridge silhouettes in rich black ink across the full width.
```
Nguyên tác: Thanh Mao Sơn đêm mưa xuân, đèn sơn trại dọc sườn (ch. 1). Tự đặt (chờ chốt): trăng son mờ, bố cục núi trái / chữ phải.

## MD-TN — nền tạo nhân vật (vẽ mới, không đính kèm)
Nguyên tác: lầu gia tộc năm tầng mái cong vút, trước lầu có quảng trường; thiếu niên 15 tuổi tập trung ở đây ngày khai khiếu (ch. 4). Tự đặt: buổi sớm sương; vẽ chung chung, không ghi tên trại (người chơi chưa chọn vực ở bước này).
```
Scene: wide 16:9 view at early dawn in thick mountain mist. In the upper middle, a five-storey wooden clan pavilion with sharply upturned eaves, painted in a few bold wet ink washes, half dissolved in mist; a few bamboo houses beside it as soft grey shapes; behind it, pale layered mountain ridges fading into the sky. In front of the pavilion, a wide empty stone square suggested only by a few loose horizontal dry-brush strokes and pale grey wash. Two tiny faded-cinnabar paper lanterns hang under the pavilion eaves as the only accent. The whole lower half is calm, light and nearly empty paper (a form panel will be placed there). Keep the pavilion inside the central third so the image can be cropped to a tall portrait. No people.
```

## MD-KK — nền lễ khai khiếu (vẽ mới, không đính kèm)
Nguyên tác: biển hoa nguyệt lan **dưới lòng đất**, trong hang ngầm có linh tuyền, bên bờ sông ngầm; cánh hoa lam và hồng hình **trăng khuyết**, nhụy phát sáng như ngọc trai (ghi "không phát sáng" trước đây là sai — xem KK-02 trong `prompt-khai-khieu.md`); thiếu niên lội vào biển hoa (ch. 4, ch. 15). Tự đặt (đã chốt ở KK-01): ánh sáng lọt từ khe trần hang, vệt lối đi giữa biển hoa.
**Ràng buộc code:** nhân vật đi theo đường mòn và phối cảnh đo trên ảnh (`HORIZON_Y`, `PATH_NEAR_X`, `PATH_FAR_X` trong `Awakening.tsx`). Ảnh mới cần đường mòn thẳng từ giữa đáy vào sâu, điểm tụ ở giữa ngang và khoảng 55% chiều cao từ trên xuống; khi có ảnh sẽ đo lại.
```
Scene: wide 16:9 view inside a vast natural cave deep beneath a mountain, seen from the cave floor at standing eye level. The cave walls and ceiling are dark wet ink washes that dissolve into mist at the top and sides. A few pale misty shafts of daylight fall from cracks high in the ceiling. A sea of moon orchid flowers fills the cave floor from the foreground far into the depth: the flowers are loose, soft ink-wash dabs, each petal a slender crescent-moon shape with only the faintest wash of pale blue or soft faded pink; the flowers do not glow. One narrow straight trail of parted flowers, a pale paper-white strip, runs from the bottom center of the image straight to a vanishing point at the horizontal center, about 55% down from the top of the image. Along the near left edge, a calm underground river in pale grey ink wash, and a small clear spirit-spring pool beside it. Keep the bottom center calm and uncluttered (a small walking figure will be placed there). No people, no animals, no buildings, no sky, no moon.
```

## MD-NV, MD-TC / BN / NC / DH / TM — bản đồ (đính kèm ảnh đang dùng, giữ bố cục)
Triện thế lực, nhãn địa danh và vùng chạm Ngũ Vực tính theo toạ độ ảnh nên **phải đính kèm ảnh cũ**, chỉ đổi phong cách.

**v2 (2026-12-09):** bản Trung Châu thử lần 1 bị bỏ trống nhiều chỗ (Thạch Liên Đảo thành vệt mực, Thiên Trì mất đài sen, mất bướm Linh Điệp Cốc, rắn ngọc thành nét "S", Chân Dương Sơn Mạch và góc phải dưới thành giấy trắng, hang Tinh Không mất trời sao, mất sa mạc góc trái trên). Lý do: câu "Generous empty paper" trong Style chung. Bản đồ dùng **Style bản đồ** riêng (vẽ kín, không chừa giấy trống) + **danh sách địa danh** từng vực.

**v3 — quy trình đã chốt (Trung Châu xong 2026-12-09):** dùng prompt bản đồ v2 bên dưới (Gemini ra đủ địa danh nhưng còn nhiều màu), rồi **chuyển màu bằng `tools/inkify.py`** (giữ 35% màu, gamma 1.2: mực chủ đạo, màu loang nhẹ). Xoá dấu sao Gemini trước bằng `tools/unstar.py`. Ảnh Gemini ra ~16:10, đưa về 1536×1024: Trung Châu chồng lên ảnh cũ khớp, triện / nhãn đúng chỗ. **Các tranh còn lại (4 bản đồ, Ngũ Vực, nền tạo nhân vật, biển hoa) đã chuyển thẳng từ ảnh cũ bằng inkify — không cần prompt MD-TN / MD-KK / bản đồ nữa, giữ lại để tham khảo.**
```
python tools/unstar.py goc.png sach.png <cx> <cy> <r> <alpha>
python tools/inkify.py sach.png muc.png 0.35 1.2
```

### Prompt bản đồ (dán: đoạn đầu → Style bản đồ → danh sách địa danh của vực đó)
```
Use the attached image as the exact composition reference: keep every landmark, coastline, river, mountain, forest, city, island, border wall and empty area in exactly the same position, size and shape. Do not add, remove or move anything, and do not simplify any landmark into an abstract blot. Repaint the WHOLE map, edge to edge, in the style below.

Style: Chinese xieyi ink-wash painting (shuimo) on aged cream rice paper, used for a map: bold, soft, layered ink washes with wet edges, confident dry-brush strokes on ridges and cliffs, and just enough brush detail that every landmark keeps its recognisable shape. Black and grey ink is the dominant color; every other color from the attached image is kept only as a faint wash that still lets each place be recognised (pale ochre for desert and golden ranges, pale grey-blue for water and ice, pale grey-olive for forests, faint pink for blossoms, faint jade-green for jade). A few soft accents of faded cinnabar red. The map is fully painted: NO large blank paper areas, NO unfinished patches; mist is only thin veils between landmarks, never covering a landmark. NOT colorful, NOT saturated, NOT dark, NOT night, NOT realistic, NOT 3D, NOT cartoon, NOT anime, no glow. No text, no calligraphy, no letters, no signature, no seal stamp, no watermark, no frame.

Every landmark must stay at exactly the same pixel position (place-name labels and markers are drawn on top later). Viewed from above at the same angle as the attached image. Each of these landmarks must be clearly painted, at the same place as in the attached image:
```

### Danh sách địa danh — Trung Châu (dán ngay sau prompt bản đồ)
```
- Center: the tall cloud-piercing Heavenly Ladder mountain, and below it the round walled imperial city with its palace.
- Upper left: dark storm clouds and a red-roofed temple on a mountain; a pale ochre desert of dunes at the far upper-left edge.
- Left middle: a large cave mouth whose inside shows a starry night sky (deep ink with tiny pale stars and a faint blue wash).
- Lower left: four or five small floating islands in the clouds, each with a small round lotus pond, pink lotus flowers and thin waterfalls pouring off its edge.
- Upper middle-right: a stone ring arch and a small temple complex among faint pink blossom trees.
- Right of the city: a round lake (heavenly pool) with a large lotus flower on a platform at its center, ringed by faint pink blossom trees.
- Between the city and the lake: a valley full of small pale butterflies.
- Upper right: three floating palaces in the sky, a pale grey-blue sea, and a field of white ice spires with frozen waterfalls.
- Right middle: a giant coiled jade snake lying on a green hill (a real snake body with scales, faint jade-green wash), not an abstract stroke.
- Right, below the snake: a range of sharp golden peaks (faint ochre wash), and below it a walled town.
- Center bottom: a great waterfall dropping off a cliff into a swirling whirlpool basin; to its left a wide battlefield plain with many small red war banners.
- Bottom edge and corners: layered mountains and cloud sea, fully painted.
```
Các vực khác: khi làm tới, viết danh sách địa danh theo ảnh cũ + `regionLabels.ts` (cùng cách).

## Không cần vẽ lại
- NV-DI / NV-DI-B (nhân vật kiểu 1): đã là mực đen trắng với một điểm son, đúng tông.
- CG-01 v2 (cuộn giấy): người chơi đã chốt giữ màu; xem lại khi tranh mới vào.

## Sau khi có ảnh
- Nền 1290×720 jpg; bản đồ 1536×1024 jpg; đè đúng tên file cũ, ghi CREDITS, xoá dấu Gemini (script `unstar`: tính ngược lớp sao trắng bán trong suốt, rồi lấp viền).
- MD-KK: đo lại chân trời và đường mòn, sửa hằng số trong `Awakening.tsx`.
- Ngũ Vực: lớp tô màu vực khi rê chuột (`src/assets/art/ngu-vuc/*.webp`, dùng trong `worldMapShapes.ts`) cắt từ ảnh bản đồ cũ, phải cắt lại theo ảnh mới.
- Bản đồ vực: soát lại vị trí triện / nhãn sau khi thay ảnh.
