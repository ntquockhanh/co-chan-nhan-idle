# Bắt đầu — hai trợ lý (Claude và Gemini) làm song song

Đọc file này trước khi làm bất cứ việc gì trong repo (Claude vào từ `CLAUDE.md`, Gemini vào từ `GEMINI.md`). Đọc xong thì đọc tiếp `QUYET-DINH.md`, `BANG-VIEC.md` và 10 dòng cuối `NHAT-KY.md`.

## Hai vai

| Ký hiệu | Ai | Phụ trách chính | Được sửa |
|---|---|---|---|
| **[A]** | Claude | Cơ chế, logic `src/game/`, cân bằng, save, chiến đấu, các màn phức tạp | Mọi nơi, nhưng phải nhận việc trong `BANG-VIEC.md` |
| **[B]** | Gemini | Prompt ảnh cho Gemini và đưa ảnh vào game; tạo nội dung mới (Cổ, cổ phương, vật liệu, bản đồ, vùng, thú, sự kiện); giao diện được giao | `src/data/`, `src/assets/art/`, `public/art/`, file map ảnh, `src/screens/` khi đã nhận việc, `docs/` |

Vai chỉ là mặc định. Người chơi có thể giao việc khác cho bất kỳ bên nào — giao thế nào làm thế ấy.

## Luật chung (cả hai bên)

1. **Bám sát nguyên tác.** Thứ gì không có trong nguyên tác, hoặc con số tự đặt, đều phải hỏi người chơi trước khi làm. Xem skill `nguyen-tac`.
2. **Nguyên tắc code** theo phần A của `CLAUDE.md` (nghĩ trước khi code, giữ đơn giản, sửa đúng chỗ, có tiêu chí kiểm chứng).
3. **Hỏi trước khi code** khi yêu cầu hiểu được nhiều cách. Liệt kê các cách hiểu kèm câu hỏi đánh số để người chơi trả lời ngắn ("1. ổn 2. chọn b…") — người chơi quen kiểu trả lời này.
4. **Báo lại ngắn gọn bằng tiếng Việt**: file đã đổi, số liệu mới (đánh dấu tự đặt), ảnh hưởng save cũ, việc người chơi cần làm (xoá file, chạy `push.bat`…).
5. **Không ghi đè việc của bên kia.** Trước khi sửa file, đọc lại bản mới nhất trên máy (file có thể vừa bị bên kia đổi). Không sửa file đang có người nhận trong `BANG-VIEC.md`.

## Cách làm song song

- **Cùng một repo**, cùng nhánh `main`. Repo có thể clone ở nhiều máy nên thư mục gốc mỗi máy một khác: mọi đường dẫn trong tài liệu tính từ gốc repo, không ghi ổ đĩa / đường dẫn tuyệt đối. Người chơi tự đẩy lên GitHub bằng `push.bat`.
- **Hai bên ở hai máy khác nhau:** kéo bản mới (`git pull`) trước khi nhận việc, đẩy lên sau khi xong để bên kia thấy `BANG-VIEC.md` / `NHAT-KY.md` mới nhất.
- **Nhận việc** bằng một dòng trong `BANG-VIEC.md` trước khi bắt đầu: ai, việc gì, các file sẽ sửa. Xong việc thì chuyển dòng xuống mục "Đã xong".
- **File nóng** (hai bên hay cùng sửa): `src/game/types.ts`, `src/game/progression.ts`, `src/game/save.ts`, `src/data/guGame.ts`, `src/styles.css`, `src/combat/battle.ts`. Với các file này: sửa nhỏ, đọc lại ngay trước khi ghi, ghi xong báo trong `NHAT-KY.md`. Nếu bên kia đang nhận file đó thì nhắn qua người chơi thay vì sửa.
- **Thêm, không sửa chéo:** nội dung mới nên thêm thành mục mới hoặc file mới (ví dụ `src/data/recipesNgu.ts`) thay vì viết lại mục cũ của bên kia.
- **Không xoá được file?** (chỉ dành cho [A] — Claude nối qua cầu thiết bị không xoá được) → ghi vào báo cáo để người chơi xoá tay.
- **Bàn giao:** cuối mỗi phiên ghi 1–3 dòng vào `NHAT-KY.md`: đã làm gì, còn dở gì, cần bên kia biết gì.

## Trao đổi giữa hai bên

Hai bên không nói chuyện trực tiếp. Mọi thứ đi qua file:
- `BANG-VIEC.md` — ai đang làm gì.
- `NHAT-KY.md` — bàn giao, lưu ý cho bên kia.
- `QUYET-DINH.md` — những gì người chơi đã chốt. **Chỉ ghi điều người chơi đã đồng ý**, kèm ngày.
- `ART-PROMPTS.md` — danh sách prompt ảnh và trạng thái.
- Cần bên kia làm gì: ghi một dòng "Nhờ [A]/[B]: …" trong mục "Chờ" của `BANG-VIEC.md`.

## Công cụ có sẵn (trên máy người chơi)

| Việc | Lệnh |
|---|---|
| Kiểm kiểu | `npx tsc --noEmit` |
| Chạy test logic | `npm test` (hoặc `node tools/run-tests.mjs bvt fst` cho vài file) |
| Bot đo cân bằng | `npm run sim -- bv 200 tot` (kv · tv · bv · fs · rf) |
| Chạy game | `npm run dev` rồi mở khung 390×844 |
| Bảng debug trong game | đặt `localStorage["ccn-debug"] = "1"` |
| Tạo ảnh | [A] điều khiển Chrome tạo trên Gemini web, theo `art-jobs/README.md` |

Cần Node ≥ 20.11.

## Agent và skill (chỉ dành cho [A] — Claude)

Gemini không nạp được agent / skill của Claude; khi làm việc thuộc loại nào thì mở đọc file `SKILL.md` tương ứng trong `claude-config/skills/` như tài liệu hướng dẫn.

- `.claude/agents/`: `content-designer` (tạo nội dung mới), `canon-checker` (soát nguyên tác), `art-prompter` (prompt Gemini + đưa ảnh vào game), `balance-tester` (đo tỉ lệ bằng bot).
- `.claude/skills/`: `nguyen-tac`, `them-noi-dung`, `prompt-anh-gemini`, `can-bang`, `them-truong-save`, `giao-dien`, `kiem-tra-truoc-khi-xong`.

Bản gốc nằm ở `claude-config/` (trợ lý nối qua cầu thiết bị không được ghi vào `.claude`). Sửa agent / skill thì sửa trong `claude-config/` rồi chạy `cai-claude.bat` ở gốc repo để chép sang `.claude/`.

Nếu đang dùng Claude Code, agent và skill trong `.claude/` tự nạp. Nếu đang dùng Claude trên web/app, mở và đọc file SKILL.md tương ứng trước khi làm việc thuộc loại đó.
