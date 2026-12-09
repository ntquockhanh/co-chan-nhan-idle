# KK-01 — Nền lễ khai khiếu: biển hoa nguyệt lan (kiểu 2)

Thay `src/assets/art/bien-hoa-nguyet-lan.jpg` (ảnh cũ vẽ biển hoa ngoài trời có trăng tròn theo lối anime: lệch phong cách và lệch nguyên tác).

## Nguyên tác (sagaofgu)
- Biển hoa nằm **dưới lòng đất**: trưởng lão học đường dẫn thiếu niên từ lầu gia tộc xuống thang đá, vào hang ngầm có linh tuyền lập ra làng, tới bờ sông ngầm đối diện biển hoa (ch. 4; trồng cạnh linh tuyền, ch. 15).
- Nguyệt lan: cánh **lam và hồng**, hình **trăng khuyết** (ch. 4). Nguyên tác không nói hoa phát sáng.
- Thiếu niên lội vào biển hoa, đi được bao xa tuỳ sức chịu áp lực (ch. 4).

## Tự đặt (chờ người chơi chốt)
- Ánh sáng lọt từ khe trần hang; vệt lối đi giữa biển hoa; vị trí sông và linh tuyền trong khung; bố cục ngang 16:9.
- Màu hồng không nằm trong bảng màu kiểu 2, nhưng giữ lại vì nguyên tác có ghi.

## Prompt (gửi Gemini, không đính kèm ảnh)
```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cave walls, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and solemn. NOT cartoon, NOT anime, NOT children's book illustration, no thick outlines, no flat color fills, no cel shading, no saturated colors, no glow, no bloom, no sparkles, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Scene: wide 16:9 view inside a vast natural cave deep beneath a mountain, seen from the cave floor at standing eye level. A sea of moon orchid flowers fills the cave floor, stretching from the foreground far into the depth of the cave; a faint narrow trail of parted flowers runs straight from the bottom center toward the far distance, vanishing slightly above the vertical middle of the image. The important content stays in the central third so the image can also be cropped to a tall portrait.

Canon details (must follow): the flower sea is underground, inside a cave, not under the open sky (no moon, no stars, no sky); beside it lies a small clear spirit spring pool and a calm underground river along the near left edge; moon orchid petals are shaped like slender crescent moons, colored pale blue and soft faded pink; the flowers do not glow.

Light: dim, soft daylight filtering down through a few cracks high in the cave ceiling, falling as pale misty shafts onto the flowers. Cave walls and ceiling fade into mist at the top and sides. No people, no figures, no animals, no buildings. Keep the bottom center calm and uncluttered (a small walking figure will be placed there later).
```

## Sau khi có ảnh
- Đổi cỡ 1280×720 jpg, đè `src/assets/art/bien-hoa-nguyet-lan.jpg`, ghi CREDITS.
- Nếu ảnh mới sáng màu giấy: chỉnh `.flower-sea` (nền `#1d2140`, quầng tối `::after`) và `.step-counter` (chữ trắng) trong `styles.css` — đang canh cho ảnh đêm cũ.
- Chân trời / điểm tụ nên ở khoảng 45% từ đáy để khớp `placeAt()` trong `Awakening.tsx` (nhân vật đi 50 bước thì chạm chân trời).

**Kết quả KK-01 (2026-12-09):** người chơi chốt chi tiết tự đặt, giữ màu hồng. Ảnh Gemini đã vào game (1290×720). Lệch nhỏ: cánh hoa ra hình sao 5–6 cánh chứ chưa ra trăng khuyết; lối đi thành đường đất rộng; chưa có hồ linh tuyền riêng (chỉ có sông). Chưa sửa.

# NV-DI — Nhân vật đi vào biển hoa (kiểu 1, nam và nữ)

Thay sprite pixel `src/assets/sprites/walker-nam.png` / `walker-nu.png` (24×40, 4 khung). Chỉ cần **một ảnh nhìn từ sau lưng đang bước**; code lật ngang ảnh xen kẽ mỗi bước để giả hai chân, cộng nhún nhẹ.

Nguyên tác / đã chốt: 15 tuổi, Cổ Sư chưa khai khiếu, áo giao lĩnh vải thô cũ rách gấu, quần ống rộng, giày vải, tóc đen búi cao (tự chế, đã chốt), dải buộc tóc và đai lưng đỏ là điểm màu duy nhất. Nữ: cùng trang phục, tóc dài buộc sau gáy bằng dải đỏ (kiểu tóc nữ tự đặt).

## Prompt nam
```
A 15-year-old village boy seen from directly behind, walking away from the viewer into the distance, mid-stride, arms slightly out at his sides as if pushing against an invisible pressure, head a little bowed. He wears a worn coarse cloth cross-collar robe with a frayed hem, loose wide trousers and cloth shoes; black hair tied up in a high topknot with a red ribbon; a red cloth sash at the waist. Full body, single subject, centered, whole body visible with margin, plain flat pure white background, no ground shadow.

Style: monochrome Chinese ink-wash (shuimo) illustration, only black and grey ink on pure white, bold dry-brush strokes with ragged frayed splattered edges, cloth hair and fur dissolving into wisps of ink, lower part of the subject fading softly into the white, dynamic diagonal pose, face left vague and mostly unpainted, generous empty white space, the ONLY color in the whole image is one small accent of vivid red on the hair ribbon and waist sash. No text, no letters, no signature, no seal stamp, no watermark, no frame, no ground line.
```

## Prompt nữ
```
A 15-year-old village girl seen from directly behind, walking away from the viewer into the distance, mid-stride, arms slightly out at her sides as if pushing against an invisible pressure, head a little bowed. She wears a worn coarse cloth cross-collar robe with a frayed hem, loose wide trousers and cloth shoes; long black hair gathered at the nape with a red ribbon and falling down her back; a red cloth sash at the waist. Full body, single subject, centered, whole body visible with margin, plain flat pure white background, no ground shadow.

Style: monochrome Chinese ink-wash (shuimo) illustration, only black and grey ink on pure white, bold dry-brush strokes with ragged frayed splattered edges, cloth hair and fur dissolving into wisps of ink, lower part of the subject fading softly into the white, dynamic diagonal pose, face left vague and mostly unpainted, generous empty white space, the ONLY color in the whole image is one small accent of vivid red on the hair ribbon and waist sash. No text, no letters, no signature, no seal stamp, no watermark, no frame, no ground line.
```

## Sau khi có ảnh
Tách nền giữ alpha mềm ở chân (chân tan vào hoa), cắt sát, cao ~360px, webp → `src/assets/art/char/di-nam.webp`, `di-nu.webp`, khai báo trong `charArt.ts`. `Awakening.tsx`: thay `.walker-sprite` (khung pixel) bằng ảnh, lật `scaleX(-1)` theo bước chẵn / lẻ; bỏ `image-rendering: pixelated` và quầng sáng tím.

# TD-01 / TN-01 — Nền phủ trọn màn cho màn tiêu đề và tạo nhân vật (kiểu 2)

Người chơi muốn 3 màn đầu phủ trọn màn như lễ khai khiếu. Ngũ Vực và bản đồ vực đã có tranh; màn tiêu đề và tạo nhân vật cần tranh nền mới.

## Nguyên tác dùng (sagaofgu, trang Gu Yue Village)
- Thanh Mao Sơn, đêm mưa xuân; đèn của sơn trại chạy dọc sườn núi thành một dải (ch. 1). Sơn trại ở lưng chừng núi (ch. 65). Nhà trúc dưới trăng như ngọc bích (ch. 17).
- Lầu gia tộc năm tầng, mái nhọn cong vút, trước lầu có quảng trường; thiếu niên 15 tuổi tập trung ở đây ngày khai khiếu (ch. 4).

## Tự đặt (chờ chốt)
- Màn tiêu đề dùng cảnh Thanh Mao Sơn chương 1 (cảnh mở đầu truyện), lúc chạng vạng thay vì đêm hẳn để kiểu 2 còn màu.
- Màn tạo nhân vật dùng quảng trường lầu gia tộc buổi sớm. Cảnh này là của Cổ Nguyệt sơn trại, nhưng người chơi chưa chọn vực ở bước đó, nên vẽ chung chung, không ghi tên.
- Bố cục: chừa khoảng trống cho chữ (tiêu đề: trời sương ở giữa phía trên; tạo nhân vật: sân đá trống ở nửa dưới để đặt thẻ nhập tên).

## Prompt TD-01 (màn tiêu đề)
```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT anime, NOT children's book illustration, no thick outlines, no flat color fills, no cel shading, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Scene: wide 16:9 view of a tall green mountain at dusk in light spring rain, seen from across a misty valley. Halfway up the mountain a small village of bamboo houses clings to the slope; tiny warm lantern lights run down the mountainside in one thin winding band, small at this scale. Fine slanting rain lines, layers of mist between ridges, distant ranges fading into grey sky. The upper middle of the image is calm open misty sky (title text will be placed there). Keep the mountain and village inside the central third so the image can be cropped to a tall portrait. No people.
```

## Prompt TN-01 (màn tạo nhân vật)
```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and wood, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and solemn. NOT cartoon, NOT anime, NOT children's book illustration, no thick outlines, no flat color fills, no cel shading, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Scene: wide 16:9 view at early morning, standing at the edge of a wide stone-paved square in a mountain village. Across the square, in the middle distance, stands a five-storey wooden clan pavilion with sharply upturned eaves, flanked by bamboo houses; green mountain slopes rise behind it into morning mist. The lower half of the image is the empty, slightly worn stone square (a form panel will be placed there). Keep the pavilion inside the central third so the image can be cropped to a tall portrait. No people.
```

## Sau khi có ảnh
Đổi cỡ ~1290×720 jpg → `src/assets/art/nen-tieu-de.jpg`, `nen-tao-nhan-vat.jpg`, ghi CREDITS. Code: dùng lại cách của khai khiếu (`.sea-stage` / ảnh phủ kín, mép tan 4%), bỏ tranh núi vẽ bằng code ở hai màn này; tiêu đề nổi trên trời sương, thẻ tạo nhân vật dời xuống nửa dưới.

# NV-DI-B — Bốn khung bước chân (nam và nữ, kiểu 1)

Người chơi muốn nhân vật đi như người thật. Một ảnh tĩnh chỉ nhún / đung đưa được, chân không bước. Cần 4 khung của một chu kỳ bước (nhìn sau lưng), mỗi khung một ảnh, **đính kèm ảnh NV-DI đã duyệt** (`char/di-nam.webp` / `di-nu.webp`, hoặc ảnh gốc Gemini) để giữ đúng người, đúng nét.

Code (khi có ảnh): đổi khung theo pha bước của vòng rAF trong `Awakening.tsx` (một chu kỳ = 2 bước = 4 khung), chồng mờ giữa hai khung liền nhau; vẫn giữ nhún / đung đưa nhẹ. Tách nền như NV-DI, **canh theo bàn chân trụ** (không canh theo khung ảnh).

Phần đầu chung (dán trước mỗi dòng khung):
```
Use the attached image as the exact reference: keep the same character, same face-less back view, same clothes, same hair and red ribbon, same red sash, same monochrome ink-wash style with only the red accent, same size and same position on the canvas, same plain flat pure white background, full body visible. Change ONLY the legs and the arm swing to this walking pose, seen from directly behind, walking away from the viewer:
```
Dòng khung:
- Khung 1: `Contact pose: right foot stepping forward, its heel just touching the ground ahead; left leg behind with the heel lifted, on the toes; left arm swings slightly forward, right arm slightly back. The red ribbon tails hang down behind the head.`
- Khung 2: `Passing pose: left leg straight and vertical, carrying the body weight directly under the hips; right knee bent, right foot lifted just off the ground passing beside the left ankle; both arms close to the sides. The red ribbon tails hang down behind the head.`
- Khung 3: `Contact pose: left foot stepping forward, its heel just touching the ground ahead; right leg behind with the heel lifted, on the toes; right arm swings slightly forward, left arm slightly back. The red ribbon tails hang down behind the head.`
- Khung 4: `Passing pose: right leg straight and vertical, carrying the body weight directly under the hips; left knee bent, left foot lifted just off the ground passing beside the right ankle; both arms close to the sides. The red ribbon tails hang down behind the head.`

Tiết kiệm: chỉ tạo khung 1 và 2, code lật ngang ra khung 3, 4 (dải buộc tóc rủ thẳng nên lật không lộ). Ảnh NV-DI hiện tại dải tóc bay sang phải nên không lật được.

# KK-02 — Nền lễ khai khiếu theo nguyên tác (hang tối, hoa phát sáng)

Người chơi chưa ưng ảnh biển hoa hiện tại (hang sáng, hoa xám): muốn đúng nguyên tác, cánh hoa lam pha hồng, hoa và hang rõ, hang tối, hoa phát sáng.

**Nguyên tác (ch. 4, ch. 180):** đại điển khai khiếu của Cổ Nguyệt sơn trại diễn ra trong hang động dưới lòng đất. Thiếu niên đứng ở một bờ sông ngầm, bờ bên kia là cả biển hoa nguyệt lan: cánh lam pha hồng, cong như vầng trăng khuyết, thân như ngọc, nhụy phát ánh sáng ấm như ngọc trai. Giữa nền tối của hang, biển hoa như tấm thảm xanh lam lục đính vô số hạt châu. Từng người lội qua sông ngầm rồi bước vào biển hoa; càng vào sâu càng bị đè nặng (sức ép từ linh tuyền nằm sâu trong biển hoa); mỗi đốm sáng li ti trong biển hoa là một con Hy Vọng Cổ, bay ra nhập vào người.
**Ghi chú cũ sai:** MD-KK trong `prompt-u-toi.md` ghi "hoa không phát sáng" và "ánh sáng lọt từ khe trần" → bỏ. Ánh sáng chỉ đến từ hoa và Hy Vọng Cổ.

**Tự đặt (người chơi đã chốt 2026-12-09):**
- Sông ngầm chạy ngang dải dưới cùng ảnh (khoảng 15% đáy), bị thẻ nổi che phần lớn; nhân vật xuất phát ngay bờ biển hoa.
- Không có đường mòn (nguyên tác không có lối đi): người lội thẳng giữa hoa. Chỉ chừa vùng giữa hoa thấp hơn một chút cho dễ thấy người.
- Linh tuyền: một quầng sáng dịu ở điểm tụ giữa ảnh, sâu cuối hang (nguồn sức ép).
- Không chuyển màu `inkify` sau khi tạo (cần giữ ánh lam hồng); hang vẫn là mực đen chủ đạo nên hợp tông đã chốt.

**Ràng buộc code:** người đi thẳng từ giữa đáy vào sâu, điểm tụ ở giữa ngang và khoảng 55% chiều cao từ trên xuống (`HORIZON_Y`, `PATH_NEAR_X`, `PATH_FAR_X` trong `Awakening.tsx`, đo lại khi có ảnh). Ảnh ngang 16:9.

## Prompt KK-02 (vẽ mới, không đính kèm)
```
Style: Chinese ink-wash painting (shuimo) on dark paper, mysterious and quiet: the cave is painted in deep black and charcoal ink washes with soft wet edges and dry-brush texture on the rock; the ONLY light in the whole image comes from the flowers and the tiny floating motes of light. Black ink is the dominant color; the glowing flowers add soft blue, pink and pale jade-green light. Painterly and hand-made, NOT photorealistic, NOT 3D render, NOT anime, NOT cartoon, NOT neon, NOT oversaturated. No daylight, no sky, no sun, no moon, no light shafts from the ceiling. No people, no animals, no buildings. No text, no calligraphy, no letters, no signature, no seal stamp, no watermark, no frame.

Scene: wide 16:9 view inside a vast, dark natural cave deep beneath a mountain, seen at standing eye level from the near bank of an underground river. The cave walls and ceiling are huge, dark, wet rock masses in black ink, faintly lit from below by the flowers, fading into darkness at the top and the edges.
- Foreground: a narrow, calm underground river runs horizontally across the very bottom of the image (only the bottom 15%), dark water softly reflecting the blue-pink glow of the flowers.
- From just beyond the river to the far back of the cave, the whole cave floor is one vast sea of moon orchid flowers, like a huge blue-green carpet studded with countless pearls. Each flower: slender petals curved like a crescent moon, colored soft blue blending into pink; the stems look like translucent jade; at the center of each flower the stamen glows with a warm, soft pearl-like light. The flowers near the viewer are large and clearly painted; they become smaller and denser toward the back, following the perspective.
- Countless tiny specks of soft white-gold light float just above the flower sea, like drifting fireflies, thicker toward the depth.
- The flower sea recedes straight ahead to a vanishing point at the horizontal center of the image, about 55% down from the top. There, deep at the far back of the cave, a soft pale glow rises from a hidden spirit spring among the flowers.
- Keep the vertical center line of the image calm and readable (the flowers there slightly lower and sparser, no rocks, no large flowers): a small walking figure will be placed there later, walking from the bottom center straight toward the vanishing point. No path, no trail, no stones on the flowers.
```

## KK-02 v2 — sửa vì lần 1 không ra biển hoa
Lần 1: hoa chỉ là một hàng to ở tiền cảnh, giữa ảnh là đất tối trống, biển hoa xa bé li ti. Lý do: tầm mắt ngang người đứng (hàng gần che hết), và câu "dải giữa thưa hơn" bị hiểu thành chừa đất. v2: nhìn từ trên bờ cao hơn chút, hoa nhỏ hơn và phủ kín, cấm đất trống.
```
Style: Chinese ink-wash painting (shuimo) on dark paper, mysterious and quiet: the cave is painted in deep black and charcoal ink washes with soft wet edges and dry-brush texture on the rock; the ONLY light in the whole image comes from the flowers and the tiny floating motes of light. Black ink is the dominant color; the glowing flowers add soft blue, pink and pale jade-green light. Painterly and hand-made, NOT photorealistic, NOT 3D render, NOT anime, NOT cartoon, NOT neon, NOT oversaturated. No daylight, no sky, no sun, no moon, no light shafts from the ceiling. No people, no animals, no buildings. No text, no calligraphy, no letters, no signature, no seal stamp, no watermark, no frame.

Scene: wide 16:9 view inside a vast, dark natural cave deep beneath a mountain. The viewer stands on a slightly raised rocky bank and looks DOWN and across a SEA of flowers that fills the entire cave floor, like a huge glowing blue-green carpet studded with countless pearls. The cave walls and ceiling are huge dark wet rock masses in black ink, faintly lit from below by the flowers, fading into darkness at the top and the edges.
- The flower sea covers the WHOLE lower 55% of the image, wall to wall, from just above the bottom edge to the far back of the cave, as one continuous unbroken carpet: tens of thousands of flowers packed densely together, overlapping in countless rows. NO bare ground, NO dark empty patches, NO gap, NO path, NO clearing anywhere in the flower sea, including the center.
- Each moon orchid flower is small (even the nearest flowers are only about 1/20 of the image height): slender petals curved like a crescent moon, soft blue blending into pink; stems like translucent jade; the stamen at the center glows with a warm pearl-like light. Toward the back the flowers shrink with perspective into a fine glittering texture of blue, pink and pearl-white dots.
- Only a thin strip at the very bottom edge (about 8% of the image height) is the dark underground river with a rocky lip, reflecting the glow of the flowers.
- Countless tiny specks of soft white-gold light float just above the flower sea, like drifting fireflies, thicker toward the depth.
- The flower sea recedes straight ahead to a vanishing point at the horizontal center of the image, about 55% down from the top; there, at the far back of the cave, a soft pale glow rises from a hidden spirit spring among the flowers.
- The flowers along the vertical center line are as dense as everywhere else, just a little shorter, so a small walking figure placed there later stays visible.
```

## KK-02 v3 — giữ bố cục v2, bớt "hoạt hình"
v2 ra đúng biển hoa, không lối đi (người chơi ưng bố cục), nhưng hoa giống hoạt hình: hàng hoa trước giống hệt nhau như dán mẫu, viền đều, cuống xanh tươi, nhụy là chấm tròn sáng đều. v3 **đính kèm ảnh v2** làm bố cục, vẽ lại bằng nét cọ thuỷ mặc thật.
```
Use the attached image as the exact composition reference: keep the same cave shape, the same flower sea covering the floor with no path, the same vanishing point and spirit-spring glow at the center back, the same dark river strip at the bottom, the same camera angle. Repaint the whole image as a genuine traditional Chinese ink painting, NOT a cartoon or animation background.

Style: real xieyi ink-wash painting on dark-toned rice paper, done with a wet brush: ink bleeds and blooms into the paper, soft irregular edges, visible paper fibers, dry-brush texture on the rocks. The cave is deep black and charcoal ink, mysterious and quiet. NOT cartoon, NOT anime, NOT Ghibli, NOT animation background, NOT vector, NOT digital painting, NOT 3D, no clean outlines, no smooth gradients, no repeated identical shapes.

Flowers: each moon orchid is painted with only two or three loose, quick brush strokes, every one different in size, angle and shape, some leaning, some half-open, some only a blur. Petals are thin translucent washes of faded blue melting into faded pink, curved like a crescent moon, with wet edges where the color bleeds; stems and leaves are thin pale jade-grey ink lines, not bright green. The stamen glow is a soft, irregular bloom of warm pearl-white light that bleeds into the surrounding ink, never a perfect round dot. The nearest flowers are only slightly larger than the rest; the sea dissolves into soft blue-pink mist and glittering specks toward the back. Floating motes of light (Hope Gu) are tiny irregular specks of white-gold, softly blurred.

Keep the colors muted and dreamlike: black ink dominant, faded blue, faded pink, pale jade-grey, pearl-white light. No text, no letters, no signature, no seal stamp, no watermark, no frame.
```

## KK-02 v4 — giữ nguyên ảnh v2, chỉ vẽ lại hoa
Người chơi muốn dựa đúng ảnh v2 (hang, ánh sáng, bố cục giữ nguyên), chỉ cải thiện hoa. Đính kèm ảnh v2; mỗi lần sửa một cuộc trò chuyện mới.
```
Edit the attached image. Keep the cave walls, ceiling, lighting, dark river, rocks, spirit-spring glow, floating light specks, colors, camera angle and composition EXACTLY as they are. Repaint ONLY the flowers, so the flower sea looks like a beautiful hand-painted field of real moon orchids instead of cartoon clip-art:

- Every flower is unique: different size, height, tilt and opening; some facing the viewer, some turned sideways or away, some still buds, some half hidden behind others. No two flowers alike, no repeating pattern, no row of flowers lined up at the same height.
- Petal shape: slender, delicate petals curved like a thin crescent moon, slightly translucent like silk, faded blue at the base blending into soft pink at the tips, with subtle veins and wet ink-wash edges; no thick outlines.
- Stems like slim translucent jade, pale jade-grey with a faint inner glow, gently curving; thin grass-like leaves in muted grey-green ink, not bright green.
- Stamen: a small cluster at the heart of each flower glowing with a warm, soft pearl light that gently bleeds onto the petals around it; not a flat round dot.
- Depth: the front flowers are only a little larger and show the most detail; the middle distance becomes many small but still recognizable crescent-petal flowers with tiny glowing pearls; the far back melts into a fine glittering blue-pink haze. Replace the round blobs in the middle distance with small flower shapes.
- Overall feeling: a quiet, sacred, dreamlike sea of light in a dark cave, like a huge blue-green carpet studded with countless pearls.

No people, no path, no text, no signature, no watermark.
```

## KK-02 v5 — mọi bông theo mẫu hai bông lớn ở góc
v4: Gemini chỉ thêm hai bông lớn đẹp ở góc trái dưới và phải dưới (cánh mỏng như lụa, lam chuyển hồng, gân cánh, nhụy là chùm sợi sáng), phần biển hoa còn lại y như v2. Người chơi muốn mọi bông giống hai bông đó. Đính kèm ảnh v4.
```
Edit the attached image. The two large flowers in the bottom-left and bottom-right corners are the reference flower design. Repaint EVERY other flower in the whole flower sea in exactly that same style, so all flowers look like smaller versions of those two: slender silky translucent petals curved like a crescent moon, faded blue at the base blending into soft pink at the tips, fine petal veins, soft wet edges, a delicate cluster of thin glowing pearl-white stamens at the heart that softly lights the petals, slim jade-grey stems and long thin leaves. Each flower with a different size, tilt and opening, some buds, some turned sideways, overlapping naturally.

Remove all the cartoon-looking flowers: no simple flat crescent shapes, no round glowing dots as stamens, no identical flowers in a row. In the middle distance and far back, replace the round blobs with many small flowers of the same reference design, getting smaller with distance until they melt into a glittering blue-pink haze at the back.

Keep the two corner flowers, the cave, lighting, dark river, rocks, spirit-spring glow, floating light specks, colors, camera angle and composition exactly as they are. No people, no path, no text, no signature, no watermark.
```

## KK-03 — đổi cách: nền hang + bông hoa rời, code tự trồng biển hoa
v2–v5: sửa ảnh không cải thiện được biển hoa (Gemini vẽ đẹp vài bông lớn, nhưng không vẽ lại nổi hàng nghìn bông nhỏ). Cách mới tách hai lớp:
1. **Nền KK-03a**: chỉ hang + sông ngầm + linh tuyền, nền hang là một thảm sương sáng lam hồng (không vẽ bông rời).
2. **Hoa KK-03b**: một tấm gồm 6 bông nguyệt lan rời, vẽ kỹ như hai bông ở góc ảnh v4, trên **nền đen tuyền** (code hoà bằng chế độ "screen": nền đen biến mất, chỉ còn hoa sáng, không cần tách nền).
Code cắt 6 bông, trồng vài trăm bông theo phối cảnh (gần to, xa nhỏ, xa nữa tan vào sương), mỗi bông một cỡ / nghiêng / lắc nhẹ trong gió hang; bông gần hơn nhân vật vẽ đè lên chân nhân vật (người lội giữa hoa). Đổi bông chỉ cần thay tấm hoa.

### Prompt KK-03a — nền (đính kèm ảnh v4)
```
Edit the attached image. Keep the cave walls, ceiling, rocks, dark underground river at the bottom, the spirit-spring glow at the center back, the floating light specks, the colors and the camera angle exactly as they are. Remove EVERY flower, including the two large corner flowers. In their place, the whole cave floor becomes a soft, low carpet of glowing blue-pink mist with a faint glittering of tiny pearl-white specks, brightest toward the spirit spring at the back and fading darker toward the viewer; the dark ground is faintly visible under the mist near the bottom. No individual flowers, no petals, no stems, no leaves. No people, no path, no text, no signature, no watermark.
```

### Prompt KK-03b — tấm 6 bông hoa (đính kèm ảnh v4 làm mẫu)
```
Use the two large flowers in the bottom-left and bottom-right corners of the attached image as the exact flower design and painting style. Draw a sprite sheet of SIX separate moon orchid plants on a PURE FLAT BLACK background (#000000), arranged in a 3 x 2 grid with wide empty black space between them so that nothing touches or overlaps. Every plant is fully inside its own cell, whole from the top of the flower to the bottom of the stem, nothing cut off at the edges.

Each plant: one flower on a slim stem with one or two long thin leaves, seen from the front and slightly above. Slender silky translucent petals curved like a crescent moon, faded blue at the base blending into soft pink at the tips, fine petal veins, soft wet ink-wash edges, a delicate cluster of thin glowing pearl-white stamens at the heart that softly lights the petals; slim pale jade-grey stem, muted grey-green leaves. The six are all different: 1) fully open facing the viewer, 2) open and tilted left, 3) open and tilted right, 4) half-open turned sideways, 5) a closed bud on a taller stem, 6) small and drooping. No ground, no shadow, no rocks, no background color other than pure black, no light specks, no text, no signature, no watermark.
```

## Sau khi có ảnh
Gửi ảnh vào đây. Xử lý: xoá dấu Gemini, 1290×720 → `src/assets/art/bien-hoa-nguyet-lan.jpg` (đè file cũ), ghi CREDITS. Đo lại `HORIZON_Y`, `PATH_NEAR_X`, `PATH_FAR_X`, `WALK_START_Y`. Trên nền tối phải đổi màu vài thứ trong `styles.css` khối `.flower-sea`: vòng gợn bước chân (đang là mực), cánh rơi, chữ "Bước thứ" (đang mực đen → giấy ngà). Nhân vật áo xám trên nền tối: kiểm tra còn rõ không.

# NV-DI-C — Bốn khung chen giữa (nam, kiểu 1) — để bước mượt 8 khung

4 khung NV-DI-B nam đang dùng đều là dáng chân dang (chạm gót / đẩy mũi), thiếu dáng chuyển chân. Mỗi khung đứng ~0,3 giây nên còn hơi giật. Cần thêm 4 khung chen giữa, thành 8 khung / chu kỳ 2 bước, theo thứ tự trong game:
`1 → 1-2 → 2 → 2-3 → 3 → 3-4 → 4 → 4-1 → (lặp)`.

Cách làm: mỗi khung mới **đính kèm đúng 2 ảnh**: khung trước (ảnh A) và khung sau (ảnh B), lấy từ `src/assets/art/char/di-nam-1..4.webp` (hoặc ảnh gốc Gemini của NV-DI-B, nền trắng càng tốt). Mỗi khung một cuộc trò chuyện mới, để Gemini không trộn với khung trước.

| Khung mới | Ảnh A (đính kèm thứ nhất) | Ảnh B (đính kèm thứ hai) | Lưu thành |
|---|---|---|---|
| 1-2 | `di-nam-1` | `di-nam-2` | `di-nam-1b.webp` |
| 2-3 | `di-nam-2` | `di-nam-3` | `di-nam-2b.webp` |
| 3-4 | `di-nam-3` | `di-nam-4` | `di-nam-3b.webp` |
| 4-1 | `di-nam-4` | `di-nam-1` | `di-nam-4b.webp` |

Prompt (giống nhau cho cả 4 khung, chỉ đổi ảnh đính kèm):
```
Two reference images are attached: image A and image B. They are two consecutive keyframes of the same walk cycle, the same character seen from directly behind, walking away from the viewer.

Draw ONE new image: the in-between frame exactly halfway between image A and image B, so that A → new frame → B plays as one smooth continuous walking motion.
- Legs: each leg is halfway between its position in A and its position in B. The leg that moves forward passes close beside the supporting leg, knee slightly bent, foot lifted just a little off the ground; the supporting leg is almost straight and vertical, directly under the hips, carrying the weight.
- Arms: halfway between A and B, close to the body, swinging only slightly.
- Body, head, hair bun, red ribbon, red sash, cloth folds: same as A and B, only gently in between; the body is very slightly higher than in A and B (the weight is over the straight leg).

Keep EVERYTHING else identical to the references: the same character, same back view with no face visible, same ragged grey robe and loose trousers, same black shoes, same red ribbon and red sash, same monochrome ink-wash brush style with only the red accent, same line weight and ink texture, same scale, the same position on the canvas (head at the same height, feet at the same baseline), same canvas proportions, full body visible, plain flat pure white background. No ground, no shadow, no text, no signature, no watermark, no extra characters.
```

Nếu Gemini đổi người / đổi nét: thêm câu đầu `Edit image A rather than drawing from scratch.` rồi tạo lại.

## Sau khi có ảnh
Gửi 4 ảnh vào đây kèm tên khung (1-2, 2-3, 3-4, 4-1). Xử lý: xoá dấu Gemini, tách nền, cắt **chung một khung với 4 ảnh cũ** (canh theo bàn chân trụ và đỉnh đầu), 167×360 webp. Code: chèn vào `WALK_IN_ART.nam` trong `charArt.ts` theo thứ tự trên; `Awakening.tsx` tự đổi theo số khung, không phải sửa.

# NV-DI-D — Hai dáng vung tay (nam, kiểu 1)

Bước 8 khung (`di-nam-b1..b8`) dùng chung thân trên của khung 1 nên tay gần như đứng yên. Cần 2 ảnh cùng người, chỉ khác tay vung, để tay đánh nhịp ngược với chân:
`X (tay trái ảnh ra trước) → giữa (khung 1 hiện có) → Y (tay phải ảnh ra trước) → giữa → lặp`.
Code chỉ lấy phần từ eo trở lên (trên gấu áo), nên chân không cần đúng, nhưng **người phải cùng cỡ, cùng chỗ trên khung** như ảnh mẫu.

Đính kèm: **`src/assets/art/char/di-nam-1.webp`** (ảnh gốc, nền trong suốt; nếu Gemini đọc kém thì dùng ảnh gốc nền trắng của NV-DI-B). Mỗi ảnh một cuộc trò chuyện mới.

Phần đầu chung:
```
Edit the attached image. Keep EVERYTHING identical: the same character seen from directly behind walking away from the viewer, same face-less back view, same hair bun and red ribbon (same shape, still blowing to the right of the image), same ragged grey robe, same red sash and its hanging tail, same legs and feet, same monochrome ink-wash brush style with only the red accent, same line weight, same scale and the exact same position on the canvas (head at the same height, waist at the same height), full body visible, plain flat pure white background. No ground, no shadow, no text, no signature, no watermark.

Change ONLY the two arms, as a natural relaxed walking arm swing (small swing, elbows slightly bent, hands relaxed, not a march):
```
Ảnh X (lưu `di-nam-tay-x.webp`):
```
- The arm on the LEFT side of the image swings FORWARD, away from the viewer: the forearm goes in front of the body, so the elbow bends slightly and the hand is mostly hidden by the hip and robe, only the fingertips may show.
- The arm on the RIGHT side of the image swings BACKWARD, toward the viewer: straight arm, the hand slightly behind and away from the hip, palm facing the body, the whole hand clearly visible, a little lower than in the reference.
```
Ảnh Y (lưu `di-nam-tay-y.webp`):
```
- The arm on the RIGHT side of the image swings FORWARD, away from the viewer: the forearm goes in front of the body, so the elbow bends slightly and the hand is mostly hidden by the hip and robe, only the fingertips may show.
- The arm on the LEFT side of the image swings BACKWARD, toward the viewer: straight arm, the hand slightly behind and away from the hip, palm facing the body, the whole hand clearly visible, a little lower than in the reference.
```

Nếu Gemini vẽ lại cả người khác nét: gửi lại với câu `Only repaint the arms and sleeves; do not redraw anything else.`

## Sau khi có ảnh
Gửi 2 ảnh, ghi rõ X / Y. Xử lý: tách nền, canh theo đỉnh đầu + đai lưng + giữa thân như `di-nam-b*`, lấy phần trên gấu áo, ghép lại 8 khung: thân trên X, X, giữa, giữa, Y, Y, giữa, giữa (khớp nhịp: chân phải bước → tay trái ra trước). Code không đổi, chỉ thay file `di-nam-b1..b8.webp`.

# CG-01 — Nền cuộn giấy treo cho bản đồ vực và khung tạo nhân vật (kiểu 2, vật dụng giao diện)

Người chơi muốn cuộn giấy bên cạnh bản đồ vực (mô tả vực, danh sách thế lực, thẻ thế lực) và khung chọn nam / nữ + nhập tên ở màn tạo nhân vật đẹp hơn nền CSS hiện tại. Một ảnh dùng chung cho cả hai, để hai màn đồng bộ. Không phải dữ kiện nguyên tác, chỉ là vật dụng giao diện.

## Tự đặt (chờ chốt)
- Cuộn giấy treo dọc: thân giấy ngà cũ, hai trục gỗ sẫm ở đầu và cuối, đầu trục là núm gỗ tròn đơn giản (không vàng, không ngọc để khỏi lệch màu với triện son).
- Thân giấy **trơn ở giữa** (chỉ vân giấy và vết ố rất nhạt ở mép), vì chữ nằm đè lên và code kéo giãn phần giữa (cắt 9 ô: hai trục giữ nguyên, thân giấy giãn theo nội dung). Cuộn bản đồ vực hẹp và cao, khung tạo nhân vật rộng và thấp, màn dọc rộng và thấp: cùng một ảnh.

## Prompt CG-01
```
Style: realistic traditional Chinese painting in ink and light color on aged silk, very fine thin brush lines, muted desaturated palette (cream, pale umber, faded ochre, dark brown-black wood), quiet and elegant. NOT cartoon, NOT anime, NOT 3D render, no glow, no saturated colors, no thick outlines. No text, no calligraphy, no letters, no painting on the paper, no seal stamp, no signature, no watermark, no frame.

Subject: one empty traditional Chinese hanging scroll, fully unrolled, seen perfectly flat from the front (no perspective, no tilt, no curl), centered on a plain flat pure white background, nothing else in the image. Tall portrait 2:3 image; the scroll fills about 80% of the height.
- Top and bottom: a straight horizontal dark lacquered wooden roller, slightly wider than the paper, each end finished with a simple round dark wooden knob. A thin dark silk band where the paper meets each roller.
- Paper body: aged cream rice paper, completely blank and evenly toned in the middle, with only very subtle fiber texture; faint pale-umber age stains and a soft ink-wash tint only along the four edges. The left and right edges of the paper are perfectly straight and parallel.
- Soft, very light shadow under the rollers only. No hanging cord, no tassels.
```

## Sau khi có ảnh
Tách nền trắng, cắt sát, webp → `src/assets/art/ui/cuon-giay.webp`, ghi CREDITS. Code: `.rs-body` dùng `border-image` cắt 9 ô (trục trên / dưới giữ nguyên, thân giấy giãn), thay nền gradient và `border-block` hiện tại trong `styles.css`; khung tạo nhân vật (`.step-create`) cũng dùng ảnh này, gộp luôn đoạn dẫn truyện (khung viền đứt) vào cùng tờ giấy; nút Nam / Nữ đổi sang kiểu triện / nét mực cho hợp giấy.

## CG-01 v2 — vẽ tay đúng kiểu 2 (bản v1 bị loại)
Bản v1 Gemini ra kiểu ảnh chụp (trục sơn mài bóng, giấy phẳng sạch): người chơi thấy hiện đại, không hợp game. Bản v2 bắt vẽ tay bằng mực và màu nhạt trên lụa như các tranh nền, có viền lụa bồi kiểu tranh treo cổ.
```
Style: hand-painted illustration in traditional Chinese ink and light color on aged silk, the same style as a qianjiang shanshui painting: visible soft brush strokes, dry-brush ink texture, slightly uneven hand-drawn lines, muted desaturated palette (cream, pale umber, faded ochre, faded celadon grey-green, dark ink black-brown). It must look PAINTED with a brush, NOT a photograph. NOT photorealistic, NOT glossy, NOT lacquered, NOT 3D render, NOT a product photo, NOT cartoon, NOT anime, no glow, no saturated colors. No text, no calligraphy, no letters, no painting on the paper, no seal stamp, no signature, no watermark, no frame.

Subject: one empty antique Chinese hanging scroll, fully unrolled, painted flat from the front (no perspective, no tilt, no curl), centered on a plain flat pure white background, nothing else in the image. Tall portrait 2:3 image; the scroll fills about 80% of the height.
- Mounting: traditional silk mounting — a faded celadon grey-green silk border panel above and below the paper, and a thin faded umber silk strip along the left and right edges; the silk has faint woven texture and soft worn edges.
- Rollers: a thin straight wooden rod at the top and a slightly thicker roller at the bottom, painted in dry-brush dark ink with rough brush texture and a matte finish, each bottom roller end a small plain round knob painted in ink.
- Paper: old cream rice paper, completely blank and evenly toned in the middle, with subtle fiber texture; faint pale-umber age stains and soft ink-wash discoloration only near the edges.
- No hanging cord, no tassels, no shadow.
```
