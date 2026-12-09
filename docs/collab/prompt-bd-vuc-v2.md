# Prompt bản đồ vực Bắc Nguyên (kiểu 2)

Bốn vực kia đã xong và đã vào game. File này chỉ còn prompt Bắc Nguyên.

## BD-BN v7 — vẽ lại bản đồ cũ, thay chỗ sai nguyên tác bằng đồng cỏ

Cách này giống hệt cách đã ra đúng phong cách ở 4 vực kia: đính kèm bản đồ cũ (ảnh dày chi tiết), Gemini vẽ lại theo kiểu 2.
Khác ở chỗ: lần này **đổi nhiều thứ trên ảnh** để đúng nguyên tác và để thảo nguyên chiếm phần lớn tranh.
Các bản minh hoạ màu nước v3–v6 không dùng (người chơi thấy trẻ con, lệch phong cách).

Cách dùng:
1. Mở cuộc trò chuyện Gemini **mới**.
2. Đính kèm `docs/ref/ban-do-vuc-cu/bac-nguyen.jpg` (bản đồ cũ của game).
3. Dán prompt dưới.
4. Nếu Gemini giữ lại thứ cần bỏ (lâu đài, cung vàng, đảo bay, vách pha lê, núi sách, rừng), gửi thêm: "Remove completely: the dark castle, the golden palace, the floating islands, the crystal wall, the book mountain and the forest. Replace them with open grassland."

Những gì thay đổi so với ảnh cũ, và lý do:

| Ảnh cũ | Đổi thành | Lý do |
|---|---|---|
| Đảo bay trên mây (Lang Gia) | Trời mây | Lang Gia là phúc địa giấu kín |
| Lâu đài đen (Ám Lưu Cự Thành) | Đồng cỏ | Thành nằm dưới lòng đất |
| Núi sách và vách pha lê | Đồng cỏ | Thư Sơn nằm trong Càn Khôn Tinh Bích, không nằm trên đồng cỏ |
| Cung vàng (Thánh Cung) | Đồng cỏ | Nguyên tác không tả hình dáng; bỏ cho đỡ rối |
| Rừng cổ thụ góc dưới trái | **Khô Mộc Sơn**: cây chết to bằng núi | Hạo Cổ Vũ Lâm là ải thử thách trong một toà lâu |
| Dãy núi xanh mép dưới | Gò cỏ thấp và dải sương vực bích | Bắc Nguyên phẳng |
| Đảo trên hồ có tháp chim (Dao Trì) | Đồng cỏ | Phúc địa; bỏ cho đỡ rối |

Giữ: băng nguyên, núi tuyết (Tuyết Vực), Nguyệt Nha Hồ, đại doanh Hắc tộc, Huyết Hải, Độc Thảo Nguyên, Kính Hồ, Xích Lô Trạch, Tửu Trì, bãi xương, sông Nghịch Lưu Hà (thêm cây đá xác thú trôi).
Vị trí các vùng lấy từ ảnh cũ, nên cờ thế lực trong `regionMaps.ts` phần lớn vẫn dùng được.

```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and ground, grass painted as countless tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Task: repaint the attached map in the style above. Use the attached image as the layout guide: keep the same 3:2 framing, the same high bird's-eye angle, and keep the places listed under KEEP at the same position and roughly the same size. Remove completely every text label and its dark label box, and the compass rose. Then make the changes listed under CHANGE, so that open flat grassland covers most of the picture.

KEEP (same position as in the attached image):
- Top left: the frozen white ice plain with jagged ice ridges, empty, blizzard haze.
- Top right: the range of snow mountains.
- Upper centre: the large calm crescent-shaped lake; make its crescent shape clearer, long and thin with pointed ends, pale grey-blue water.
- Upper right: the tribal main camp: many round felt tents and low huts, tribe banners on poles, cooking smoke, herds nearby, and a few smaller tent camps around it (paint the walled compound as a simple wooden fence, no stone palace).
- Right edge, upper middle: the wide land stained faded dusty red like an old sea of blood, with a band of pale violet-grey poisonous grass below it.
- Centre: the round mirror-like lake, and to its right the marsh of faded rust-red reeds.
- Lower right: the dark red pool (remove the pavilion on the cliff, keep only a small rock ledge).
- Lower centre: the huge bleached bones of ancient beasts half buried in a dusty plain.
- Left: the river winding from the upper left down to the lower left; make it raging and muddy-white, carrying uprooted trees, rocks and drowned beasts.

CHANGE:
- The floating islands and palace in the clouds at the top centre: remove them; paint only sky, mist and clouds there.
- The dark spired castle at the upper left: remove it; paint open grassland with a few small tents there.
- The book mountain on the right and the long line of crystal shards in the centre: remove them; paint open grassland with low mounds.
- The golden temple palace on the left: remove it; paint open grassland with herds.
- The small island lake with the eagle nest plateau on the far left: remove them; paint open grassland and gentle slopes.
- The forest of giant trees with the stone bridge at the lower left: replace it with ONE gigantic dead tree as big as a mountain: a withered grey trunk as tall as the snow mountains, bare branches spreading like a range of dead wood; tents at its roots are tiny specks.
- The green mountain ridges along the bottom edge: replace them with low grassy mounds and a tall soft curtain of pale yellow-green mist rising from the grass (the region boundary), sinking into a sea of white clouds.
- Everywhere else: open faded yellow-green and pale ochre grassland, flat and boundless, low rolling mounds only; faint winding tracks of migrating tribes (tiny carts, riders, herds), a small pack of grey wolves, eagles circling.

Canon details (must follow): the Northern Plains are a boundless flat grassland in the far north; tribes live as nomads in felt tents, herd beasts and migrate before the great blizzard. No stone cities, no palaces, no forests, nothing floating in the sky. Everything small at this scale; the plain spreads far into the distance. No diorama, no miniature, no box, no glass panels.

Image size 1536x1024, landscape 3:2.
```

Khi có ảnh, các bước tiếp:
1. Đổi cỡ về 1536×1024, lưu đè `src/assets/art/maps/bac-nguyen.jpg`.
2. Ghi CREDITS.
3. Soát triện thế lực trong `regionMaps.ts`.
4. Khai báo tên địa danh trong `regionLabels.ts`, bỏ tên các chỗ đã xoá.
