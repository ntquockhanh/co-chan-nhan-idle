# NV-THAM-HIEM — Tờ dáng nhân vật thám hiểm (12 dáng trọn người, nhìn sau lưng)

- Trạng thái: xong
- Tỉ lệ: 4:3
- Lưu ảnh: art-inbox/NV-THAM-HIEM.png
- Dùng cho: nhân vật đi trên đường thám hiểm (ExploreStage), thay bộ mảnh ghép `rig/back-*` (người chơi không muốn cử động kiểu con rối, 2026-12-15). Cắt lưới 4×3, tách nền trắng, cùng khung, chân ở đáy, webp `src/assets/art/walk/<dáng>.webp`, khai báo `walkArt.ts`. Thứ tự: 1=`dung` 2=`di-a` 3=`di-b` 4=`thu` 5=`leo-a` 6=`leo-b` 7=`loi` 8=`chong` 9=`do` 10=`nhat` 11=`thuong` 12=`nghi`.
- Nguồn: như NV-DANH-TO (cùng nhân vật, cùng trang phục). Dáng tự chế.

## Prompt
```text
Generate an image. A character pose sheet: the SAME teenage boy (15 years old, slim, a poor village youth) drawn 12 times in 12 different full-body poses, ALL SEEN FROM BEHIND (back view, we see his back and the back of his head, he walks away from the viewer up a mountain path), arranged in a neat grid of 4 columns and 3 rows on one pure white page, every figure the same scale, feet of each row on the same invisible ground line, wide white gaps so no two figures touch. He has black hair tied in a high bun with a red ribbon, a worn coarse cross-collar tunic with ragged frayed hem and a red waist sash, baggy trousers wrapped at the shins, black cloth shoes. Natural human anatomy, believable balance, real weight on the feet, relaxed natural arms close to the body, no floating:
1. standing still, relaxed, arms hanging naturally.
2. walking away, left foot forward, right arm swinging slightly forward, small natural stride.
3. walking away, right foot forward, left arm swinging slightly forward, small natural stride.
4. cautious ready stance, knees bent, weight low, both fists raised in front of the chest, as if facing a beast ahead.
5. climbing a steep rock face, right hand reaching high above, left hand gripping lower, one knee raised.
6. climbing a steep rock face, mirrored: left hand reaching high above, right hand lower, other knee raised.
7. wading through knee-deep water, arms held out a little to the sides for balance, trousers rolled up.
8. bracing against a strong wind, leaning forward, one forearm raised to shield the face, sleeves and sash blown back.
9. groping forward carefully in the dark, slightly crouched, one hand stretched forward feeling the way.
10. crouching down on one knee, picking something up from the ground with one hand.
11. injured, limping, one hand pressed to his side, shoulders slumped.
12. sitting on the ground resting, knees up, arms resting on the knees, head slightly bowed.

Style: monochrome Chinese ink-wash (shuimo) illustration, only black and grey ink on pure white, bold dry-brush strokes with ragged frayed edges, clothes and hair with wisps of ink, the ONLY color in the whole image is vivid red on the hair ribbon and waist sash. No text, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no ground shadow, no grid lines.
```
