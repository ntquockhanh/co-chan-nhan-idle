---
name: prompt-anh-gemini
description: Viết prompt ảnh cho Gemini đúng phong cách game Cổ Chân Nhân (nhân vật, dã thú, sự kiện, dải nền, bản đồ, hình Cổ), rồi xử lý ảnh và khai báo vào game. Dùng khi người chơi cần ảnh mới hoặc vừa gửi ảnh Gemini tạo.
---

# Prompt ảnh cho Gemini

## Phong cách (người chơi chốt 2026-12-09)
Ảnh mới dùng **ba kiểu vẽ**, mỗi kiểu cho một nhóm ảnh. Đừng trộn: khối phong cách nào đi với loại ảnh nào thì xem bảng "Theo loại ảnh" bên dưới. Không bóng bẩy, không 3D, không anime sáng màu.

Ảnh làm trước ngày 2026-12-09 (NV-01…06, 12 thú, 17 sự kiện, 7 dải nền) vẽ theo kiểu cũ (mực nước tô màu loang, giấy Tuyên). Khi đặt ảnh mới cạnh ảnh cũ thì phải so với **mẫu của kiểu mới**, không so với ảnh cũ.

Dán khối phong cách vào cuối prompt. Viết bằng tiếng Anh để Gemini hiểu tốt nhất.

**Nhân vật chuẩn (người chơi chốt 2026-12-28): nhân vật trong trận bàn cờ.** Mọi nhân vật, cả nam và nữ, kể cả NPC và người trong tranh sự kiện, đều theo bộ `src/assets/art/fight/<vực>-<nam|nu>/`: nét mực vẽ tay chi tiết, tô màu trầm, đổ bóng nhẹ, y phục riêng của từng vực, tuổi 15–30. Không dùng kiểu 1 cho người nữa.
- Trước khi vẽ thế mới, xem 30 dáng có sẵn, 12 dáng vẽ thêm (`MORE_POSES`, mới có ở hai người Nam Cương; mẫu prompt `art-jobs/NV-THE-NC-NAM-1.md`) và dáng ngồi `ngoi` đã dùng được chưa (`poseArt`, `fightArt` trong `src/data/fightArt.ts`; chân dung ở `src/data/charArt.ts`).
- Khối phong cách: `detailed hand-drawn ink line art with muted painted colours, soft shading`. Luôn đính kèm ảnh mẫu của đúng bộ (`thang.webp`, `thu.webp`). Prompt mẫu đầy đủ: `art-jobs/NV-NC-NAM-1530-1.md`; mẫu tờ nhân vật mới theo các thế có sẵn: `art-jobs/SDV-HV.md`; mẫu tờ nhiều nhân vật cùng một thế: `art-jobs/NV-NGOI-NAM.md` (ảnh mẫu ghép hai dáng của từng người, 5 người một tờ).

**Kiểu 1: thủy mặc đen trắng, có một điểm màu.** Dùng cho thú và cảnh không có người. Chỉ có mực đen và xám trên nền trắng. Nét cọ khô quét mạnh, mép rách và tơi. Áo, lông, tóc tan thành vệt mực. Phần thân dưới mờ dần vào nền trắng. Dáng động, hơi chéo. Mặt vẽ mờ, gần như để trống. Cả ảnh chỉ có **một điểm màu nhấn**: màu đỏ (máu trên lưỡi dao, chóp đuôi, mắt, tia sét…). Nhân vật chính cũng dùng màu đỏ (xem dưới).

```
Style: monochrome Chinese ink-wash (shuimo) illustration, only black and grey ink on pure white, bold dry-brush strokes with ragged frayed splattered edges, cloth hair and fur dissolving into wisps of ink, lower part of the subject fading softly into the white, dynamic diagonal pose, face left vague and mostly unpainted, generous empty white space, the ONLY color in the whole image is one small accent of vivid [ACCENT]. No text, no letters, no signature, no seal stamp, no watermark, no frame, no ground line.
```

**Kiểu 2: tranh sơn thủy chân thực, mực và màu nhạt.** Dùng cho bản đồ và dải nền vùng. Nét rất mảnh, đá và vách có nét chấm phá, cây là chấm mực nhỏ. Màu trầm, đã ngả: xám xanh, nâu đất nhạt, vàng đất bạc, xanh xám cho nước, chút đỏ son phai. Nền giấy màu kem. Càng xa càng tan vào sương. Cảnh phải trông như thật, không giống tranh minh hoạ.

```
Style: realistic traditional Chinese landscape painting in ink and light color (qianjiang shanshui) on aged silk, very fine thin brush lines, detailed texture strokes on rocks and cliffs, trees painted as tiny ink dots and fine strokes, muted desaturated palette (soft grey-green, pale umber, faded ochre, pale grey-blue water, touches of faded vermilion), cream aged paper, deep atmospheric perspective with distant areas dissolving into mist, quiet and majestic. NOT cartoon, NOT children's book illustration, NOT a fantasy RPG map, no thick outlines, no flat color fills, no cel shading, no cute icons, no saturated colors, no glow, no 3D render, no parchment border. No text, no labels, no letters, no signature, no seal stamp, no watermark, no frame.
```

Cách viết prompt kiểu 2 (rút ra từ lần vẽ Ngũ Vực ngày 2026-12-09, Gemini ra ảnh hoạt hình):
- **Đặt khối kiểu 2 lên ĐẦU prompt**, rồi mới tới bố cục và đoạn `Canon details`.
- Không dùng các chữ kéo về kiểu minh hoạ: "illustrated map", "blue-green landscape", "gongbi", "motif", "auspicious cloud scrolls". Bản đồ thì viết là "aerial landscape painting" (tranh phong cảnh nhìn từ trên cao).
- Không tả các chi tiết nhỏ dễ bị vẽ thành icon (cây cọ, lều, nhà nhỏ) ở cảnh tầm rộng. Tả cảnh tầm thế giới thì nói rõ tỉ lệ: núi nhỏ và rất nhiều, cảnh trải xa tít.
- Thứ huyền ảo (vực bích, kết giới, khí độc) tả như **hiện tượng khí quyển** vẽ bằng mảng màu loang: sương, khói, hơi nóng, bụi tro, với viền mờ. Không dùng hoa văn cách điệu (mây xoắn, lửa hoa văn): Gemini vẽ thành sticker. Không dùng các từ "energy", "glowing wall", "barrier of light". Cũng không dùng "membrane", "curtain", "band", "parallel walls": Gemini dựng thành vách kính đứng, mỗi vùng thành một cái hộp, cả tranh trông như sa bàn thu nhỏ (bản đồ Ngũ Vực v6). Tả là "sương màu bốc lên rất cao rồi tan vào trời, không có mép cứng", và thêm câu chặn: no diorama, no miniature, no box, no glass panels.
- Cảnh tầm rộng thì không tả một chi tiết quá kỹ (núi khổng lồ, thác lớn…): Gemini sẽ phóng to chi tiết đó thành tâm điểm và thu nhỏ phần còn lại. Mỗi chi tiết nổi bật chỉ viết một câu ngắn, kèm "small at this scale".

**Kiểu 3: icon vật phẩm vẽ tay bán thực tế.** Dùng cho hình Cổ và vật liệu. Vẽ tay theo lối sơn dầu hoặc gouache. Có ánh sáng viền và bóng đổ nhẹ. Màu đậm nhưng hơi trầm. Quanh vật có thể có một làn khí mờ (chân nguyên, hồn khí) nếu hợp với vật.

```
Style: semi-realistic hand-painted game item icon, painterly gouache rendering, soft rim light and subtle shading, rich but slightly muted colors, faint glowing qi wisps around the object only if fitting, single object centered filling about 80% of the frame, plain flat pure white background. No text, no letters, no signature, no watermark, no frame, no border.
```

*(Đoạn này là chuẩn cũ, thay bằng "Nhân vật chuẩn" ở trên từ 2026-12-28; giữ để hiểu các ảnh cũ.)* Nhân vật chính (đã chốt qua bộ NV-01…06; chỉnh 2026-12-09): thiếu niên **15 tuổi** (tuổi khai khiếu theo nguyên tác), Cổ Sư nhất chuyển, dáng phàm nhân, áo quần cũ và lôi thôi như nguyên tác tả, tóc đen búi cao (tự chế, giữ), áo giao lĩnh vải thô rách gấu, quần ống rộng, giày vải. Khi vẽ theo kiểu 1, **dải buộc tóc và đai lưng màu đỏ là điểm màu duy nhất** (`[ACCENT]` = `red on the hair ribbon and waist sash`; ảnh cũ NV-01…06 dùng xanh rêu, đổi sang đỏ từ 2026-12-09); áo quần chỉ dùng mực đen và xám. Bộ nữ giữ cùng trang phục, đổi dáng người và tóc. **Không vẽ vết trăng khuyết của Nguyệt Quang Cổ**, vì ảnh nhân vật dùng chung cho mọi gia tộc. Không vẽ áo lễ trắng, giáp, trang sức.

**Chỉ học kiểu vẽ, không bắt chước ảnh của game làm mẫu** (người chơi dặn 2026-12-09). Được học: cách dùng nét, màu, chất liệu, bố cục chung. Không được: vẽ lại nhân vật, quái, vật phẩm, công trình, bản đồ cụ thể của họ; mô tả một tấm ảnh của họ rồi đổi tên; dùng lại tư thế hay bố cục riêng dễ nhận ra. Chủ thể luôn lấy từ nguyên tác và dữ liệu game mình. Không ghi tên web, tên game hay tên hoạ sĩ trong prompt. Không gửi ảnh của họ cho Gemini làm ảnh mẫu. Chỉ dùng các khối mô tả ở trên.

## Theo loại ảnh

| Loại | Kiểu | Câu cần có trong prompt | Sau khi tạo |
|---|---|---|---|
| Nhân vật (nền trong suốt) | chuẩn | xem "Nhân vật chuẩn" ở trên | Tách nền, đế giày chạm đáy khung, trục thân ở giữa, cùng cỡ người với bộ `fight/`; webp có alpha |
| Thú (nền trong suốt) | 1 | `full body, single subject, centered, whole body visible with margin, plain flat pure white background, no ground shadow, side view facing left` (thú) hoặc `front three-quarter view` (người). Thú: `[ACCENT]` = một chi tiết màu đỏ hợp với con thú (mắt, nanh dính máu, chóp đuôi…) | Tách nền, khử viền trắng, cắt sát; người cao 520px, thú cạnh dài 360px; webp có alpha. Phần thân dưới mờ dần → khi tách nền giữ alpha mềm, đừng cắt cứng |
| Sự kiện | 1 | `square composition 1:1, scene illustration, the protagonist (as described) …, the scene fades out into white paper at the edges`. `[ACCENT]` = màu đỏ cho thứ quan trọng nhất của cảnh (máu, tia sét, lửa, quả lạ…) | 560×560 webp |
| Dải nền vùng | 2 | `wide panoramic landscape 8:3, side view, flat ground strip along the bottom third for characters to walk on, no characters, left and right edges must continue seamlessly` | Cắt 904×338, làm liền mép (ghép thử hai bản cạnh nhau xem có vết nối), webp |
| Bản đồ khu vực / vực | 2 | `aerial landscape painting 3:2 seen from very high altitude at a three-quarter angle, mountains rivers forests at true scale, mist around the borders, no labels, no text, no compass` | 1536×1024 jpg; vị trí vùng đặt bằng `pos` trong `exploreZones.ts` |
| Hình Cổ / vật liệu | 3 | `single Gu worm (or material) icon` + mô tả hình dáng, màu theo lưu phái / chuyển số | Tách nền, vuông, webp có alpha, đặt tên `<id>.webp` |

Ảnh kiểu 1 dùng nền trắng làm bố cục. Nếu khung hiển thị trong game có nền giấy màu, phải xem thử: nền trắng của ảnh kín khung có thể lộ thành ô vuông. Nếu bị lộ thì ghi "Nhờ [A]" xử lý phần hiển thị (ví dụ `mix-blend-mode: multiply`), không tự sửa code giao diện.

Gemini thường không xuất nền trong suốt → luôn xin **nền trắng phẳng** rồi tự tách. Nếu ảnh có dấu watermark ở góc thì cắt bỏ; vì vậy dặn chủ thể không chạm mép.

## Nội dung phải đúng nguyên tác
**Tra nguyên tác trước khi viết prompt** (người chơi yêu cầu 2026-12-09):
1. Tìm chủ thể trong `docs/ref/sagaofgu/json/` (`characters`, `gu`, `factions`, `locations`, `materials`…). Máy chỉ lưu thông tin tóm tắt và tên các mục, không lưu bài viết. Nếu mục có phần "Appearance" thì mở `url` để đọc.
2. Ghi ra hai danh sách: **chi tiết nguyên tác** (kèm trang và chương) và **chi tiết tự chế** (nguyên tác không nói). Gửi cả hai cho người chơi cùng với prompt.
3. Đưa chi tiết nguyên tác vào prompt thành đoạn `Canon details (must follow): …`, đặt trước khối phong cách. Chi tiết tự chế viết chung chung, không để át chi tiết nguyên tác.
4. Không ghi tên truyện hay tên bản dịch trong prompt: Gemini sẽ kéo theo hình manhua hoặc donghua. Tự viết các chi tiết nguyên tác thành lời mô tả.
5. Chi tiết nguyên tác mâu thuẫn với kiểu vẽ (ví dụ một màu thứ hai ngoài màu nhấn) thì hỏi người chơi, không tự bỏ.

- Mô tả hình dáng Cổ, thú, địa danh lấy từ dữ liệu trong `src/data/` và `docs/ref/` (Saga of Gu ưu tiên). Không chắc hình dáng → hỏi người chơi, đừng bịa chi tiết dễ thấy.
- Màu sắc theo lưu phái / chuyển số khi nguyên tác có nói (ví dụ chân nguyên mỗi chuyển một màu).
- **Không** đưa vào prompt: tên manhua, tên hoạ sĩ, ảnh bìa, nhân vật cụ thể của bản chuyển thể. Không bảo AI "vẽ theo" tranh có bản quyền.

**Gom ảnh để đỡ tốn lượt tạo (người chơi chốt 2026-12-15).** Ảnh nhỏ cùng kiểu và cùng tỉ lệ (huy hiệu, icon, ô cảnh, sprite nhỏ…) thì gom nhiều ảnh vào **một tờ lưới lớn** trong một lần tạo, rồi cắt ra. Không tạo từng ảnh một.
- Viết prompt theo mẫu tờ lưới của DD-TO-5: "A sheet of N separate … arranged in a neat grid of C columns and R rows on one pure white page, all the same size, each centered in its own cell with wide white gaps so no two touch", liệt kê từng ô có đánh số, rồi tới khối phong cách. Trong file việc ghi thứ tự ô → tên file.
- Thêm việc cho bộ ảnh đã có: cho vào tờ 1–2 ô "neo" chép nguyên văn mô tả ảnh cũ, để so nét và tỉ lệ với bộ cũ. Ô neo không dùng.
- Lưới nên tối đa 5×4. Ô càng nhỏ thì Gemini càng vẽ cận cảnh và đơn giản, hợp với hình hiện nhỏ.
- Chỉ tạo riêng từng ảnh khi ảnh lớn (bản đồ, nền, cảnh sự kiện) hoặc là sửa trên ảnh mẫu.

## Quy trình
1. Lấy mã kế tiếp trong `docs/collab/ART-PROMPTS.md`, ghi dòng mới trạng thái `chờ`.
2. Viết prompt: chủ thể + tư thế/cảnh + câu theo loại ảnh + khối phong cách đúng kiểu (thay `[ACCENT]`). Một prompt một ảnh, trừ ảnh nhỏ thì gom thành tờ lưới (xem dưới).
   **Từ 2026-12-16 Claude tự tạo ảnh trên Gemini web** (người chơi chốt, thay Antigravity): ghi prompt thành file việc `art-jobs/<MÃ>.md` theo mẫu trong `art-jobs/README.md` (Trạng thái: chờ · Tỉ lệ · Ảnh mẫu nếu là sửa ảnh · Lưu ảnh: `art-inbox/<MÃ>.png` · Dùng cho · Nguồn nguyên tác / tự chế · khối `Prompt` viết đủ, không dùng chỗ trống kiểu "[khối phong cách]"). Rồi điều khiển Chrome (Claude in Chrome) mở Gemini web bằng tài khoản người chơi chỉ định (chưa biết thì hỏi), dán nguyên văn prompt, tạo, lấy ảnh bằng nút Sao chép ảnh rồi lưu từ clipboard vào `art-inbox/` — các bước ở `art-jobs/README.md`. Báo người chơi tên file việc; không cần dán prompt vào chat.
3. Ảnh gốc nằm ở `art-inbox/` (không lên git), file việc đổi trạng thái thành `đã tạo`. Xem ảnh: đúng nguyên tác? đúng kiểu vẽ của loại ảnh (đặt cạnh ảnh kiểu mới đã làm mà so; kiểu 1 thì có đúng một điểm màu không)? có chữ / watermark? Không đạt → sửa prompt, nói rõ sửa gì.
4. Xử lý (Python + Pillow): tách nền, khử viền, cắt, đổi cỡ, lưu webp (`quality≈85`). Ghi lại công cụ và mức chỉnh tay vào `CREDITS.md` (mục Bổ sung: "Ảnh tạo bằng Gemini, đã tách nền / cắt / chỉnh màu").
5. Khai báo trong file map tương ứng (bảng trong `ART-PROMPTS.md`). Không import ảnh rải rác ở chỗ khác.
6. Mở game khung 390×844 xem ảnh hiện đúng chỗ, đúng cỡ (`w` trong `beastArt.ts`, `h` trong `charArt.ts`).
7. Chuyển trạng thái `xong` (trong file việc và `ART-PROMPTS.md`), ghi `NHAT-KY.md`.
