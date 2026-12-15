# DD-TO-5 — Huy hiệu điểm bấm sơn trại / gia tộc / nhà / hoạt động (gộp 20 hình, tiết kiệm quota)

- Trạng thái: xong
- Tỉ lệ: 4:3
- Lưu ảnh: art-inbox/DD-TO-5.png
- Dùng cho: thay ấn icon nét ở mọi điểm bấm trên bản đồ sơn trại (`NAV_SPOTS`), bản đồ gia tộc / nhà (`CLAN_MAP`, `homeMap`) và cột Hoạt động (`ExploreActs`) bằng huy hiệu tranh tròn giống hình địa điểm bản đồ vùng (người chơi yêu cầu 2026-12-15). Cắt lưới 5×4 bằng `dd.py`, 256×256 webp `src/assets/art/places/<id>.webp`. Thứ tự: 1=`st-tham-hiem` 2=`st-gia-toc` 3=`st-nha` 4=`st-khach-diem` 5=`st-giao-dich` 6=`st-dau-gia` 7=`gt-dai-dien` 8=`gt-hoc-duong` 9=`gt-kho` 10=`gt-san-dau` 11=`gt-bang-nhiem-vu` 12=`nha-hinh-nom` 13=`nha-vuon` 14=`nha-hang-rao` 15=`act-hoat-dong` 16=`act-tide` 17=`act-party` 18=`act-lair` 19=`act-inherit` 20=`st-thuong-doan` (dự phòng).
- Nguồn: Nguyên tác: sơn trại trên sườn núi, tộc nhân ở nhà tre, học đường của gia tộc, thương đoàn ghé trại; thú triều (bầy sói tràn xuống); truyền thừa giấu trong hang đá. Tự chế: khách điếm, đấu giá, đại điện, kho, sân đấu, bảng nhiệm vụ, hình nộm, vườn, hàng rào, tổ đội, sào huyệt — bố cục và góc nhìn tự chế.

## Prompt
```text
Generate an image. A sheet of 20 separate small round vignettes arranged in a neat grid of 5 columns and 4 rows on one pure white page, each vignette a circular miniature painting seen from a high three-quarter angle, all the same size, each centered in its own cell with wide white gaps so no two vignettes touch. All places belong to the same small ancient Chinese mountain village of bamboo and wooden houses with grey tiled roofs:
1. a wooden watchtower at the village edge with a mountain trail climbing into misty peaks.
2. a clan ancestral hall with a sweeping grey tiled roof and a courtyard with a stone lantern.
3. a two-storey bamboo stilt house with a thatched roof among bamboo.
4. a modest roadside inn with a hanging cloth banner and a lantern at the door.
5. a small market street with cloth awnings, baskets and wooden stalls.
6. a wooden hall with an open front where a crowd stands before a raised table with a covered box.
7. a grand three-tiered pavilion hall on a stone terrace with bronze incense burners.
8. a quiet study hall with open shutters, low desks and stacked bamboo scrolls.
9. a stone storehouse with clay jars and wooden crates stacked before its door.
10. an earthen martial training yard with a weapon rack of spears and wooden posts.
11. a covered wooden notice board with many paper notes pinned on it, stone benches before it.
12. a wooden training dummy with arms, standing on bare ground beside a bamboo house.
13. a small vegetable and herb garden in neat beds with a bamboo fence and a water bucket.
14. a sturdy woven bamboo fence with a small gate around a yard.
15. a single tall red cloth banner on a wooden pole waving in the wind above roofs.
16. a pack of grey wolves pouring down a forested mountain slope like a wave, dust rising.
17. three young martial travelers with cloth bundles walking together on a mountain path.
18. a dark beast den cave mouth under a cliff with scattered bones and claw marks.
19. a hidden mountain cave with a stone table holding an old rolled scroll, light from a crack.
20. a small merchant caravan of covered horse carts on a mountain road.

Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui), very fine thin brush lines, detailed texture strokes on rocks and wood, trees as tiny ink dots, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue, touches of faded vermilion), each vignette fading softly into the white paper at its round edge. NOT cartoon, NOT flat icons, no thick outlines, no saturated colors, no 3D render. No text, no labels, no letters, no numbers, no signature, no seal stamp, no watermark, no frame, no border lines, no grid lines.
```
