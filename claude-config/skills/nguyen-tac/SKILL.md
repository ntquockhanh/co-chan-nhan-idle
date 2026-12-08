---
name: nguyen-tac
description: Tra và đối chiếu nguyên tác Cổ Chân Nhân (Saga of Gu, docs/ref) trước khi thêm hay đổi bất cứ cơ chế, con số, Cổ, cổ phương, vật liệu, địa danh nào; cách đánh dấu nguyên tác / tự chế và cách hỏi người chơi chốt.
---

# Bám nguyên tác

## Thứ tự nguồn
1. **Saga of Gu** (`docs/ref/sagaofgu/`, sagaofgu.com) — bách khoa nguyên tác. Căn cứ chính.
2. **Dữ liệu đã có trong code** (`src/data/gu.ts`, `guSog.ts`, `materials.ts`, `factions.ts`…) — đã chọn lọc, dùng tên Hán Việt ở đây.
3. **Cổ Tiên Lộ** (`docs/ref/cotienlo/`) — game khác. Chỉ lấy dữ kiện nguyên tác: tên Hán Việt, chuyển, lưu phái. Chỉ số, bảng rơi, bản đồ, phó bản là thiết kế của họ → **không chép**; muốn dùng ý tưởng thì coi là tự chế và hỏi.
Hai nguồn lệch nhau → theo Saga of Gu.

## Quy trình mỗi lần thêm / đổi
1. Tra nguồn. Ghi lại: điều gì có trong nguyên tác (kèm chương nếu biết), điều gì không có.
2. Chia đề xuất thành hai cột: **nguyên tác** và **tự chế** (gồm mọi con số game tự đặt: tỉ lệ, giá, thời gian, chỉ số).
3. Phần tự chế: trình người chơi dưới dạng câu hỏi đánh số, có phương án gợi ý và hệ quả. **Chờ trả lời rồi mới code.**
4. Trong dữ liệu đánh dấu nguồn: `src: "nguyen-tac" | "ctl" | "tu-che"` (Cổ dùng `src: "sog" | "ctl"`, `pathSrc`), hoặc ghi "Game:" trong mô tả.
5. Con số tự đặt → hằng số có tên + comment ngắn, nằm trong `src/data/`.
6. Người chơi chốt → ghi `docs/collab/QUYET-DINH.md`.

## Những điều đã biết hay bị làm sai
- Nguyên thạch một loại duy nhất. Chân nguyên mỗi chuyển một màu.
- Cổ phàm nhân chuyển 1–5. Cổ chuyển cao hơn đánh vào thì xuyên phòng ngự Cổ chuyển thấp.
- Luyện Cổ trong nguyên tác khó, nhiều rủi ro; Cổ Sư đạo hành cao thì tỉ lệ cao rõ rệt.
- Độ hiếm: thứ hiếm trong nguyên tác phải cực hiếm trong game.
- Không lưu văn xuôi của trang nguồn; chỉ lưu dữ kiện có cấu trúc, mô tả viết lại bằng lời mình.

## Mẫu câu hỏi gửi người chơi
```
Nguyên tác: <dữ kiện, nguồn>.
Không có trong nguyên tác, cần anh chốt:
1. <điểm tự chế> — đề xuất: <phương án> (vì <lý do>). Khác: <phương án b>.
2. Số tự đặt: <TÊN_HẰNG_SỐ> = <giá trị> (<ý nghĩa>).
```
