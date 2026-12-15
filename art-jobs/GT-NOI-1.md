# GT-NOI-1 — Tranh trong các công trình Gia tộc (tờ lưới 3×3)

- Trạng thái: xong
- Tạo lúc: 2026-12-15 (Gemini web, tài khoản Pro; lần 1 ra tranh phác màu nước, lần 2 yêu cầu vẽ lại đúng kiểu 1 thì đạt)
- Tỉ lệ: 1:1, tờ lưới 3×3 (luật gom ảnh)
- Ảnh mẫu đính kèm: `src/assets/art/events/ev-thuong-doan.webp` (EV-TD, kiểu 1 mới) để khớp nét.
- Lưu ảnh: art-inbox/GT-NOI-1.png
- Dùng cho: `src/assets/art/clan/*.webp` (cắt từng ô, nền trắng, hiển thị multiply + mép tan như tranh thương đoàn).
  Ô 1 `tu-duong` (bàn thờ, lư hương để trống: nhang vẽ bằng code), 2 `duoc-duong`, 3 `ham-co`, 4 `tang-phuong`, 5 `nguyen-tuyen`, 6 `giang-duong`, 7 `san-vo`, 8 `kho`, 9 `truong-lao`.
- Nguồn: học đường trưởng lão giảng cho học viên ngồi nghe (ch. 7); học viên đấu quyền cước trên sân; Dược đường giữ Cổ Sư trị thương (ch. 148–159); hang dưới sơn trại có nguyên tuyền, mật thất giữ Cổ phương, hầm giữ Cổ (xem `data/secretGround.ts`); kho đổi Cổ bằng điểm cống hiến (ch. 123–132).
- Tự chế: bố cục từng cảnh, bàn thờ bài vị để trống, lư hương ba chân, điểm đỏ của từng ô.

## Prompt
```text
Generate an image. A sheet of 9 separate square ink-wash vignettes arranged in a neat grid of 3 columns and 3 rows on one pure white page, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch, each vignette fading softly into the white paper at its edges. Match the brush style of the attached image exactly. All scenes take place inside the same small ancient Chinese mountain clan village of bamboo and wooden halls with grey tiled roofs; people are ordinary clan members in plain cross-collar robes, faces left vague:
1. front view of an ancestral altar: tiers of plain blank wooden memorial tablets on a long altar table, and in the lower center a large three-legged bronze incense burner filled with ash, with NO incense sticks in it, clear empty space above the burner.
2. a medicine hall: an injured teenager lying on a bamboo cot, a healer kneeling beside him with one hand over his chest, dried herbs hanging from the beams, the only accent is red blood on the bandage.
3. a dim stone cellar: rows of sealed clay jars on rough stone shelves, a heavy iron-bound door, the only accent is a red paper strip on one jar lid.
4. a secret library room: wooden shelves of rolled bamboo-slip scrolls, one scroll unrolled on a low desk under an oil lamp, the only accent is a red cord around the open scroll.
5. an underground spring in a cave: a still pool with mist rising, an elder sitting cross-legged on a flat rock at its edge, the only accent is the red sash of the elder.
6. a lecture hall: an old elder standing and speaking to rows of teenage students sitting on mats, seen from behind the students, the only accent is a red tassel hanging from the elder's belt.
7. a dirt training yard: two teenagers sparring bare-handed inside a circle drawn on the ground, a few students watching, the only accent is the red headbands of the two fighters.
8. a clan storehouse: a long wooden counter with an open ledger and an abacus, shelves of clay jars and crates behind it, the only accent is a red lacquer token on the counter.
9. an elder ceremony: before the steps of a great hall, a young Gu master bows with both hands raised to receive a wooden token plaque from an old clan leader, the only accent is the red tassel of the token.

Style: monochrome Chinese ink-wash (shuimo) illustration, only black and grey ink on pure white, bold dry-brush strokes with ragged frayed splattered edges, cloth and hair dissolving into wisps of ink, faces left vague and mostly unpainted, generous empty white space, the ONLY color in each vignette is its one small accent of vivid red. No text, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
