# BD-HO-TIEN — Bản đồ khu vực Hồ Tiên phúc địa

- Trạng thái: xong · Tạo lúc: 2026-12-16 (Gemini web, khổ 16:9, cắt giữa còn 3:2)
- Tỉ lệ: 3:2 (Gemini không có 3:2: tạo 16:9 rồi cắt hai bên)
- Lưu ảnh: art-inbox/BD-HO-TIEN.png
- Dùng cho: bản đồ khu vực `src/assets/art/zones/ho-tien.jpg` (1536×1024), khu lớn mới; vị trí các vùng theo % trong prompt → `pos` trong `exploreZones.ts` khi dựng khu.
- Nguồn: Nguyên tác (sagaofgu, Hu Immortal Blessed Land / Dang Hun Mountain): đồng cỏ xanh, hoa đủ màu trải tới chân trời (ch.366); núi pha lê hồng nửa trong suốt, dốc đứng, như mộng (Đãng Hồn sơn, ch.366), có Đãng Hồn cung trên núi (ch.408), mặt núi lấm tấm đá đởm (ch.410); phía tây nuôi sói, hoa vỏ sắt, thỏ hồng; phía bắc gần như đứt lìa; phía đông mây đen với hàng chục hồ, mây sao; phía nam là đất của người đá (ch.474, ch.491, ch.508); tàn tích lửa đen ở đông, lũ ở bắc (ch.409). Tự chế: vị trí các vùng; mép phúc địa tan vào sương (ranh giới một thế giới nhỏ). Màu hồng là màu nguyên tác của núi (giữ, vẽ nhạt).

- Vẽ lại 2026-12-16 lần 2: núi đá hồng → khối pha lê hồng nửa trong suốt (thêm đoạn Canon details: không đất, không cây trên pha lê).

## Prompt
```text
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.

Aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, terrain at true scale, mist around the borders, no labels, no text, no compass, no people visible at this scale. A small self-contained hidden world: a vast green grassland full of countless wildflowers, its edges dissolving into pale mist and void. The scene contains these distinct places, each clearly readable as its own area, small at this scale:
- about 50% from the left, 42% from the top: a tall, precipitous, half-translucent pale rose crystal mountain, dotted with small standing stones, a small palace on its upper slope.
- about 50% from the left, 78% from the top: a meadow of countless wildflowers of every color spreading wide.
- about 18% from the left, 52% from the top: western grassland with packs of wolves, clumps of metal-grey flowers and small pale pink rabbits.
- about 82% from the left, 40% from the top: several lakes in the east beneath heavy dark clouds scattered with faint stars.
- about 74% from the left, 68% from the top: blackened ruins of old dark fire on scorched ground (a stretch of terrain between two places).
- about 50% from the left, 92% from the top: southern rocky land of boulders and stone dwellings.
- about 50% from the left, 8% from the top: a torn, half-flooded northern wasteland split by deep cracks, almost cut off.
Faint footpaths: from the flower meadow to the crystal mountain; from the meadow west to the wolf grassland and south to the rocky land; from the crystal mountain east past the burnt ruins to the lakes; from the crystal mountain north toward the cracked wasteland.
```
