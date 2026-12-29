# HU-TO-13 — ngọn lửa, cụm khói, mây, mặt quỷ, mảnh vỡ

- Trạng thái: chờ (Gemini báo lỗi, chưa có tranh). Mặt quỷ đã có ở HU-TO-15, khi tạo lại thì bỏ hàng 3 phần mặt quỷ và bóng ma
- Tỉ lệ: 4:3
- Ảnh mẫu: art-inbox/HU-MAU-BO-PHAN.jpg (cắt từ HU-TO-5, HU-TO-6: giữ đúng kiểu vẽ)
- Lưu ảnh: art-inbox/HU-TO-13.png
- Dùng cho: lửa, khói, hồn (`src/art/skillFlame.ts`, `skillSoul.ts`). Hàng 1: năm lưỡi lửa. Hàng 2: ba cụm khói, mây đen, mây trắng. Hàng 3: ba mặt quỷ, một bóng ma, đầu hổ gầm. Hàng 4: ba tảng đá, ba mảnh băng, toé nước.
- Nguồn: mặt quỷ trắng bệch bay ra từ hoa hướng dương quỷ diện (ch. 428); mây đen mây trắng (ch. 297). Hình cụ thể TỰ CHẾ.

## Prompt
```text
Generate an image. The attached image shows the painting style to keep: hand-painted puppet parts for 2D skeletal animation. Paint a NEW sheet in exactly the same style. Separate effect parts for 2D animation. Four horizontal rows, wide empty space around every part, nothing touching.

Row 1: five separate single tongues of fire, each one a tall flame standing upright with its base at the bottom and one or two pointed tips at the top, each with a different shape, orange-red outside, yellow in the middle, almost white at the base.
Row 2: five separate parts: three round billowing puffs of thick smoke in neutral light grey, each with a different shape; one dark black storm cloud with curling edges; one pure white cloud with curling edges.
Row 3: five separate parts: three pale terrifying ghost faces seen from the front, white-grey, hollow black eyes, each with a different expression (screaming with a wide open mouth, weeping, grinning), long torn wisps trailing below the chin; one thin ghost in side view flying to the right, both long arms stretched forward, its body fading into torn wisps at the left; one roaring tiger head in side view facing right, jaws wide open.
Row 4: seven separate small parts: three rough brown rocks of different shapes; three sharp shards of pale blue ice of different shapes; one crown-shaped splash of light-blue water standing upright.

Style: hand-painted 2D fantasy game art, crisp dark ink contour lines all around every part, fine painted detail, rich but slightly muted natural colors, soft inner light. NOT 3D, NOT plastic, NOT glossy render. No outer glow, no sparks, no shadows on the background. The background is one completely flat pure green color (#00FF00) everywhere, with no gradient and no texture, and no green light on the parts. No text, no letters, no numbers, no arrows, no labels, no grid lines, no frames, no signature, no watermark.
```
