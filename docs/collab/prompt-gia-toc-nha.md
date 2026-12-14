# Prompt ảnh: công trình gia tộc và nhà (GT-, NH-)

Viết ngày 2026-12-14. Có hai bản đồ: gia tộc (GT-MAP, ngang và dọc) và nhà (NH-MAP-0…4, mỗi bậc một ảnh), kèm 2 dải hàng rào.

## Cách dùng
- **Kiểu vẽ:** kiểu 2, giống bản đồ sơn trại BD-ST v5: tranh mực cũ trên lụa ngả vàng, màu rất nhạt, sương ở mép. Khối phong cách đã chép sẵn vào từng prompt.
- **Mỗi bản đồ một cuộc trò chuyện Gemini riêng.** Gia tộc một cuộc, nhà một cuộc.

## Gia tộc Cổ Nguyệt: một bản đồ chung (GT-MAP)

Thay cho 5 ảnh rời GT-01…05. Đây là một ảnh khu gia tộc nhìn từ trên cao, trên đó có 5 điểm bấm, giống bản đồ sơn trại (`navMap.ts`). Tạo trong **cuộc trò chuyện mới**, không gửi kèm ảnh. Phong cách lấy đúng theo BD-ST v5 để khi chuyển cảnh từ map chính vào khu gia tộc không bị lệch tông.

**Nguyên tác:**
- Lâu các gia tộc cao năm tầng, mái cong nhọn, phía trước có quảng trường, bên trong thờ bài vị tổ tiên (ch.1, ch.4).
- Gia tộc có học đường (ch.4) và ký túc xá của học đường (ch.57).
- Nhà dựng chủ yếu bằng tre, màu xanh thẫm (ch.17, ch.60).
- Làng nằm ở lưng chừng núi Thanh Mao (ch.65).

**Tự chế:** bảng nhiệm vụ, sân đấu võ, kho gia tộc, tường bao, bậc đá và vị trí của cả 5 điểm.

**Ngang 16:9** (máy tính):
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (grey roof tiles, pale umber earth and walls, muted grey-green trees, dark grey-green bamboo, grey-blue mist), one tiny vermilion accent on the clan flag, aged cream paper showing through, heavy soft mist in the hollows and along the edges. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: wide 16:9 bird's-eye view at a three-quarter angle, asymmetric, closer than a whole-village view. The walled compound of a powerful mountain clan, built on three stepped stone terraces on a forested mountainside that rises to the upper right, enclosed by a low stone-and-timber wall that follows the terrain, with a roofed main gate at the bottom left. Stone stairways and paved paths link the terraces, bamboo groves and old pines between the buildings. Five places stand out, each clearly separate with open space around it:
1. MAIN HALL, top center-right, the LARGEST and tallest building: a five-storey wooden pavilion with sharply upturned pointed eaves on every storey, dark timber and grey tiles, on the highest terrace, with a wide paved square in front of it holding two bronze incense burners and a tall flagpole.
2. ACADEMY, middle left: a long two-storey hall of dark-green bamboo and timber with a covered veranda and a swept courtyard, joined by a roofed corridor to a lower row of plain bamboo dormitory rooms.
3. SPARRING GROUND, lower center: a large open square of packed earth with scorched patches, bordered by rough stone blocks, wooden posts with faded cloth at the corners and a weapon rack at one side.
4. MISSION BOARD, lower right, near the lower terrace stairway: a small open-sided pavilion sheltering a wide wooden notice board covered with many blank paper slips, a few stone benches in front.
5. STOREHOUSE, middle right, against the mountain cliff: a sturdy square storehouse on a high stone foundation, thick timber walls, small barred windows, heavy iron-banded doors, crates and sealed clay jars by its steps.
Everything small and detailed, no people visible. Do NOT use: a central straight avenue, symmetry, golden roofs, a ring-shaped city wall, arched stone bridges, stone lions, willows, cherry blossoms, Japanese architecture or torii.
```

**Dọc 9:16** (điện thoại): dùng prompt trên, đổi `wide 16:9` thành `vertical 9:16` và đổi `rises to the upper right` thành `rises at the top`. Thay năm dòng vị trí như sau:
- `1. MAIN HALL, top center`
- `2. ACADEMY, left, about one third from the top`
- `5. STOREHOUSE, right, about two fifths from the top`
- `3. SPARRING GROUND, center, about three fifths from the top`
- `4. MISSION BOARD, lower right`

Giữ nguyên `main gate at the bottom left`.

Tạo xong bản ngang thì làm bản dọc **trong cùng cuộc trò chuyện**, để hai bản giống nhau.

## Nhà: một bản đồ chung, đổi theo bậc (NH-MAP)

Thay cho các ảnh rời NH-00…04, NH-VUON và NH-RAO-0. Một cảnh khu đất nhà nhìn từ trên cao, khung **4:3**, mép tan vào sương nên đặt được trên cả khung dọc lẫn khung ngang. Mỗi bậc nhà là một ảnh. Trên ảnh có các điểm bấm: nhà, hình nộm, vườn, giếng.

| Ảnh | Bậc | Trên ảnh có |
|---|---|---|
| NH-MAP-0 | Nhà nhỏ ban đầu | chòi cũ, khu đất trống |
| NH-MAP-1 | Trúc lâu nhỏ | nhà tre một gian |
| NH-MAP-2 | Trúc lâu hai gian | nhà hai gian |
| NH-MAP-3 | Trúc lâu có sân | sân đất nện và giếng, **vườn 4 luống** (mở ở bậc 3) |
| NH-MAP-4 | Trúc lâu ba tầng | nhà ba tầng, **vườn 6 luống** |

**Hình nộm** cũng không vẽ vào cảnh: game đặt ảnh NH-NOM lên mảng đất trống bên trái, có từ đầu và không đổi theo bậc. Vì vậy cả 5 cảnh giữ **mảng đất bên trái trống**.

**Hàng rào** không vẽ vào cảnh. Game đặt một dải rào (NH-RAO-1 hoặc 2) đè lên dọc mép trước khu đất. Vì vậy cả 5 cảnh **chừa sẵn một dải đất trống nằm ngang ở 1/6 dưới cùng** của ảnh.

**Nguyên tác:** nhà tre màu xanh thẫm (ch.17, ch.60); nhà lão Vương có hàng rào tre thương xanh (theo ghi chú trong `home.ts`, chưa tra lại chương).
**Tự chế:** cách bố trí khu đất, dáng từng bậc nhà, hình nộm, vườn, giếng.

**Cách tạo:**
1. Mở cuộc trò chuyện Gemini mới, tạo NH-MAP-0.
2. Mỗi bậc sau: **gửi kèm ảnh bậc trước** cùng với prompt sửa của bậc đó.
3. Ảnh nào lệch bố cục so với bậc trước thì tạo lại ảnh đó, đừng làm tiếp từ một ảnh đã lệch.

### NH-MAP-0 Nhà nhỏ ban đầu (tạo mới)
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (dark grey-green bamboo, pale umber earth and wood, grey roof tiles, muted grey-green trees, grey-blue mist), aged cream paper showing through, heavy soft mist along all four edges so the scene dissolves into the paper. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Composition: 4:3 bird's-eye view at a three-quarter angle. A small plot of land on a gentle terrace at the quiet edge of a mountain village, a bamboo grove and old pines behind it, a steep forested slope rising at the back, the edges dissolving into mist. In the upper middle of the plot: a tiny old shack of weathered faded bamboo and rough planks set on the ground, a sagging patched thatched roof, a crooked woven bamboo door. The rest of the plot is bare packed earth with tufts of grass: an empty patch on the left, an empty patch on the right. Along the whole bottom sixth of the picture, a plain strip of bare earth running left to right with nothing on it. A narrow dirt path enters from the bottom center to the door. No fence, no people, no animals. Everything small and detailed.
```

### NH-MAP-1 Trúc lâu nhỏ (sửa từ ảnh bậc 0)
```
Edit this image. Keep the exact same composition, viewpoint, terrace, bamboo grove, slope, mist, path, the empty patches on the left and right and the empty earth strip along the bottom, and the same painting style. Change only one thing: replace the old shack with a small humble one-room house of dark-green bamboo stalks raised on short stilts, a bamboo-tile roof with slightly upturned eaves, a door with a woven bamboo curtain and three wooden steps, standing in the same place and only slightly larger. No fence. No text, no signature, no watermark.
```

### NH-MAP-2 Trúc lâu hai gian, thêm hình nộm (sửa từ ảnh bậc 1)
```
Edit this image. Keep the exact same composition, viewpoint, surroundings, path, the empty earth strip along the bottom, and the same painting style. Change only one thing: enlarge the house in the same place into a two-room dark-green bamboo house on short stilts under one longer bamboo-tile roof, with a narrow veranda and bamboo railing along the front. No fence. No text, no signature, no watermark.
```

### NH-MAP-3 Trúc lâu có sân, thêm vườn (sửa từ ảnh bậc 2)
```
Edit this image. Keep the exact same composition, viewpoint, surroundings, the house, the empty patch on the left, the path and the empty earth strip along the bottom, and the same painting style. Change only two things: 1) in front of the house, between the house and the path, make a swept packed-earth yard with a round stone well and a small stack of firewood; 2) on the empty patch on the RIGHT, add a small herb garden of four rectangular raised beds of dark soil edged with split bamboo, each with a different low leafy plant in neat rows. No fence. No text, no signature, no watermark.
```

### NH-MAP-4 Trúc lâu ba tầng (sửa từ ảnh bậc 3)
```
Edit this image. Keep the exact same composition, viewpoint, surroundings, yard, well, the empty patch on the left, path and the empty earth strip along the bottom, and the same painting style. Change only two things: 1) rebuild the house in the same place as a fine three-storey dark-green bamboo building, each storey slightly smaller than the one below, upturned bamboo-tile eaves on every storey, a balcony with bamboo railing on the upper floors, paper lanterns under the eaves, on a low stone base; still a bamboo house, not a palace; 2) extend the herb garden on the right from four beds to six beds of the same kind. No fence. No text, no signature, no watermark.
```

### NH-NOM: hình nộm đặt đè (tạo mới, cùng cuộc trò chuyện)
Một hình nộm đứng riêng trên nền trắng, nhìn cùng góc với cảnh. Game đặt lên mảng đất trống bên trái. **Tự chế**.
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (dark grey-green bamboo, pale umber earth and wood, grey roof tiles, muted grey-green trees, grey-blue mist), aged cream paper showing through, heavy soft mist along all four edges so the scene dissolves into the paper. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Subject: a single simple wooden training dummy seen from the same high three-quarter angle as the previous house scene, 1:1, centered, whole object visible with margin: a thick upright wooden post set in a small patch of trampled earth, wrapped in straw rope at the chest, two short wooden arms sticking out, a rough round straw head, scuffed and chipped from many hits. Everything around the small earth patch is plain flat pure white background. No text, no signature, no watermark.
```

### NH-RAO-1 và NH-RAO-2: dải hàng rào có cổng, đặt đè (tạo mới, cùng cuộc trò chuyện)
Một dải rào chạy ngang, nhìn cùng góc với cảnh. Ở giữa là **cổng vào**: hai cánh mở hé để thấy lối đi. Game đặt dải này lên mảng đất trống dưới cùng, cổng trùng với lối đi.
Nên tạo NH-RAO-1 trước. Tạo NH-RAO-2 ngay sau đó trong cùng cuộc trò chuyện, để hai cổng cùng cỡ và cùng chỗ.
**Tự chế:** dáng cổng, dáng rào tre thường. Rào tre thương xanh theo nguyên tác.

**NH-RAO-1, rào tre có cổng:**
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (dark grey-green bamboo, pale umber earth and wood, grey roof tiles, muted grey-green trees, grey-blue mist), aged cream paper showing through, heavy soft mist along all four edges so the scene dissolves into the paper. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Subject: a long straight fence seen from the same high three-quarter angle as the previous house scene, running horizontally across the whole picture from left edge to right edge, very wide 4:1 strip. In the exact center, where a dirt path passes through, there is a GATE: two taller bamboo gate posts joined at the top by a bamboo crossbar, and a simple two-leaf gate of bamboo poles lashed with rope, both leaves swung half open inward so the path can be seen through it. The fence stands on a thin line of earth; everything above and below it is plain flat pure white background. No text, no signature, no watermark.
Fence: vertical bamboo poles lashed with rope to two horizontal rails, about waist high, plain, a little uneven and weathered.
```

**NH-RAO-2, rào tre thương xanh có cổng:**
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (dark grey-green bamboo, pale umber earth and wood, grey roof tiles, muted grey-green trees, grey-blue mist), aged cream paper showing through, heavy soft mist along all four edges so the scene dissolves into the paper. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Subject: a long straight fence seen from the same high three-quarter angle as the previous house scene, running horizontally across the whole picture from left edge to right edge, very wide 4:1 strip. In the exact center, where a dirt path passes through, there is a GATE: two thick bundled bamboo gate posts joined at the top by a heavy bamboo lintel, and a sturdy two-leaf gate made of thick green bamboo poles with sharpened tops and diagonal braces, both leaves swung half open inward so the path can be seen through it. The fence stands on a thin line of earth; everything above and below it is plain flat pure white background. No text, no signature, no watermark.
Fence: strong green-bamboo spear fence, tall thick green bamboo poles with tops cut at a slant into sharp spear points, packed closely and lashed to heavy rails, about head high, a second row of shorter sharpened stakes angled outward at its foot; muted grey-green bamboo, not bright.
```

## Cận cảnh khi bấm vào bản đồ nhà

Ảnh này hiện ra khi bấm vào vườn trên bản đồ nhà. Tạo trong **cùng cuộc trò chuyện** với NH-MAP và gửi kèm ảnh NH-MAP-4 để Gemini giữ đúng vườn đã vẽ.

**Tự chế**, nguyên tác không tả vườn.

### NH-VUON-CC Khu vườn trồng cây
Game gieo tối đa **6 luống** ở bậc 4 (bậc 3 dùng 4 luống). Vì vậy vẽ 6 luống **đất trống**: game sẽ đặt hình cây đang trồng lên từng luống, và luống chưa mở thì phủ mờ.
```
Style: old Chinese ink painting with light color on aged yellowed silk, mostly grey and brown-black ink with fine precise linework, only faint desaturated washes (dark grey-green bamboo, pale umber earth and wood, grey roof tiles, muted grey-green trees, grey-blue mist), aged cream paper showing through, heavy soft mist along all four edges so the scene dissolves into the paper. Quiet, dim, weathered. NOT a digital painting, NOT game concept art, NOT cartoon, NOT anime, no bright or clean colors, no bright green, no glow, no 3D render. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Using the attached house scene only as reference for the same herb garden and the same painting style, paint a close-up, 4:3, seen from above at a three-quarter angle. Six rectangular raised beds of dark tilled soil edged with split bamboo, arranged in two rows of three with narrow earth paths between them, every bed EMPTY with bare soil and no plants, all beds the same size and clearly separated. A small bamboo trellis at the back, a wooden water bucket with a ladle and a small hoe at one side, the bamboo grove fading into mist behind. No people, no animals. No text, no signature, no watermark.
```

## Sau khi tạo
- Gia tộc và nhà: cắt bỏ watermark, lưu jpg vào `src/assets/art/maps/`.
- Dải rào và hình nộm: tách nền, lưu webp có alpha.
- Tôi đo vị trí từng điểm bấm, rồi làm màn có điểm bấm giống `navMap.ts`.
