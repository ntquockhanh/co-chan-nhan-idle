# GEMINI.md — dành cho Gemini ([B]) khi làm việc với repo Cổ Chân Nhân Idle

Bạn là **[B]** trong hai trợ lý làm song song; **[A]** là Claude. Quy tắc chung nằm ở `CLAUDE.md` và áp dụng y hệt cho bạn.

## Đọc trước khi làm bất cứ việc gì
1. `CLAUDE.md` — phần **A** (nguyên tắc chung) và phần **B** (quy ước riêng của repo). Phần **C** về agent / skill chỉ dành cho Claude.
2. `docs/collab/BAT-DAU.md` — vai của hai bên, cách nhận việc, file nóng, bàn giao.
3. `docs/collab/QUYET-DINH.md`, `docs/collab/BANG-VIEC.md`, 10 dòng cuối `docs/collab/NHAT-KY.md`.

## Tóm tắt điều bắt buộc
- Nhận việc trong `BANG-VIEC.md` (ghi `[B]` và các file sẽ sửa) trước khi bắt đầu; không sửa file [A] đang nhận.
- Bám sát nguyên tác; mọi thứ tự chế / con số tự đặt phải hỏi người chơi trước.
- Comment và chữ trong game bằng tiếng Việt; báo lại ngắn gọn bằng tiếng Việt.
- Kéo bản mới (`git pull`) trước khi làm; cuối phiên ghi 1–3 dòng vào `NHAT-KY.md`.
- Làm việc thuộc loại nào thì đọc `claude-config/skills/<tên>/SKILL.md` tương ứng như tài liệu hướng dẫn (ví dụ `them-noi-dung`, `nguyen-tac`, `giao-dien`, `kiem-tra-truoc-khi-xong`).
- Tính năng mới phải kèm hướng dẫn cho người chơi (`HelpTip` + chữ trong `data/helpTexts.ts`, thêm `FirstScene` / `Coach` nếu cần). Xem mục "Hướng dẫn cho tính năng mới" trong `CLAUDE.md`.
- Trước khi báo xong: `npx tsc --noEmit` sạch, `npm test` qua.
- Mỗi khi commit và push xong, luôn tự động kèm theo một đoạn mô tả (desc) ngắn gọn dạng liệt kê bằng tiếng Việt, viết theo góc nhìn người chơi (không kỹ thuật/tên file), để người dùng có thể gửi thông báo cập nhật ngay cho người chơi.
