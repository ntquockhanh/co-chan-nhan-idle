# CLAUDE.md — Quy tắc làm việc với repo Cổ Chân Nhân

Hướng dẫn cho trợ lý AI (và người) khi sửa code repo này. Phần **A** là nguyên tắc chung, viết lại theo
[andrej-karpathy-skills/CLAUDE.md](https://github.com/multica-ai/andrej-karpathy-skills/blob/main/CLAUDE.md).
Phần **B** là quy ước riêng của repo.

> Các quy tắc ưu tiên **cẩn thận hơn nhanh**. Việc nhỏ, rõ ràng (sửa chữ, đổi một con số) thì tự cân nhắc, không cần đủ thủ tục.

---

## A. Nguyên tắc chung

### 1. Nghĩ trước khi code
- Nói rõ giả định đang dùng. Chỗ nào không chắc thì hỏi, đừng đoán.
- Yêu cầu hiểu được nhiều cách: liệt kê các cách hiểu, không âm thầm chọn một.
- Thấy cách đơn giản hơn thì đề xuất. Yêu cầu có vấn đề (lệch nguyên tác, phá cân bằng, cản đường làm nhiều người chơi) thì nói thẳng.
- Gặp chỗ mơ hồ: dừng lại, gọi tên chỗ chưa rõ, rồi hỏi.

### 2. Giữ đơn giản
- Chỉ viết đúng phần code cần để giải quyết việc được giao.
- Không thêm tính năng ngoài yêu cầu, không dựng lớp trừu tượng dùng một lần, không thêm cấu hình "phòng khi sau này".
- Không bắt lỗi cho tình huống không thể xảy ra trong thực tế.
- Lời giải dài hơn hẳn mức cần thiết thì viết lại cho gọn.
- Tự hỏi: một kỹ sư lành nghề nhìn vào có thấy rườm rà không?

### 3. Sửa đúng chỗ
- Chỉ đổi những gì việc được giao đòi hỏi. Code, comment, định dạng xung quanh để nguyên.
- Không refactor code đang chạy tốt. Theo đúng phong cách sẵn có, kể cả khi bạn thích kiểu khác.
- Thấy code chết không liên quan: ghi chú lại để báo, không tự xóa.
- Import, biến, hàm bị **chính thay đổi của mình** làm thừa thì dọn. Code chết có từ trước thì để nguyên, trừ khi được yêu cầu.
- Mỗi dòng thay đổi phải truy được về yêu cầu.

### 4. Đặt tiêu chí xong và kiểm chứng
- Biến việc mơ hồ thành mục tiêu kiểm tra được. Ví dụ: viết test trước, rồi sửa cho test qua.
- Sửa lỗi: tái hiện lỗi bằng test trước khi sửa. Refactor: test phải qua cả trước lẫn sau.
- Việc nhiều bước: viết kế hoạch ngắn, mỗi bước kèm cách kiểm tra.
- Tiêu chí rõ thì làm độc lập được; mục tiêu mơ hồ thì phải hỏi đi hỏi lại.

**Dấu hiệu làm đúng:** diff ít thay đổi thừa, code bớt phức tạp, câu hỏi làm rõ đến *trước* khi code chứ không phải sau khi đã sai.

---

## B. Quy ước riêng của repo

### Bối cảnh
- Game web (mobile + desktop), không còn là game idle: người chơi tự đi lấy thú, Cổ trên bản đồ; dựa trên tiểu thuyết **Cổ Chân Nhân**. Stack: React 19, TypeScript, Vite 7, store tự viết, PWA. Phaser 4 dùng cho màn chiến đấu (đang ẩn).
- **Định hướng nhiều người chơi.** Ý tưởng nào không ảnh hưởng tới nhiều người chơi thì làm luôn. Ý tưởng có ảnh hưởng (kinh tế chung, giao dịch giữa người chơi, xếp hạng…) thì nêu rõ trước khi làm.
  - Logic tính tiền, giá, phần thưởng viết thành hàm thuần (nhận `Progress` / `now` / `rand`, trả kết quả), để sau chuyển lên máy chủ được.
  - Dữ liệu cần máy chủ chốt (đấu giá, đã bán mỗi ngày…) giữ dạng bản ghi rõ ràng: người bán, giá, hạn chót.

### Cấu trúc
| Thư mục | Vai trò |
|---|---|
| `src/data/` | Dữ liệu tĩnh: Cổ, vật liệu, vùng, sự kiện, nhiệm vụ. Không chứa logic trạng thái. |
| `src/game/` | Logic thuần: tiến trình, Cổ, thám hiểm, giao dịch, nhiệm vụ, save. `types.ts` là nguồn kiểu chung. |
| `src/screens/` | Giao diện React. Tab chính nằm trong `screens/main/`. |
| `src/combat/` | Mô phỏng trận và Phaser. |
| `src/art/` | Hình vẽ bằng code (SVG mực). |
| `src/assets/art/` | Ảnh: `char/`, `beasts/`, `events/`, `strips/` (webp), `maps/`, `zones/` (jpg). |
| `src/debug/` | Bảng debug (bật bằng `localStorage["ccn-debug"]`). |

### Quy tắc code
- **Bất biến:** hàm hành động (`buyGood`, `sellGood`, `claimMainStep`, `selectZone`…) nhận `Progress` và trả bản mới. Không sửa object cũ đang được React giữ. Hàm `tick*` / `settle*` được phép đột biến bản sao `p` mà vòng tick truyền vào.
- **Ngẫu nhiên:** hàm có random nhận tham số `rand` (mặc định `Math.random`) để test được. Hàng chợ, thương đoàn, đấu giá dùng seed theo khung giờ (`seeded()` trong `trade.ts`).
- **Tránh vòng import:** `data/*` không import `game/guSystem` hay `combat/battle`. Thứ gì cần gọi từ `guSystem` mà không gây vòng thì tách module nhẹ (ví dụ `mainQuestEvents.ts`).
- **Save:** thêm trường mới vào `Progress` thì bắt buộc khai báo cả ba chỗ:
  1. `types.ts`;
  2. `newProgress()` trong `progression.ts`;
  3. mặc định khi chuyển save cũ trong `save.ts` (`p.x ??= …`).

  Không đổi tên key save `ccn-save-v1`.
- **Comment và chữ trong game bằng tiếng Việt.** Tên riêng theo bản dịch Hán Việt đang dùng trong `data/`.
- **Bám sát nguyên tác (bắt buộc).** Mỗi khi update gì đều phải bám sát nguyên tác. Muốn tự chế để phù hợp / hay hơn thì hỏi người chơi trước khi làm; báo rõ mọi con số tự đặt để người chơi chốt.
- **Dữ liệu tham khảo:** `docs/ref/` (Saga of Gu = nguyên tác, ưu tiên; cotienlo = game khác, chỉ tham khảo). Xem `docs/ref/README.md` và `docs/ref/KE-HOACH-KEO-DU-LIEU.md`.
- **Nguyên tác hay tự đặt:** đánh dấu rõ trong dữ liệu (`src: "nguyen-tac" | "tu-che"`, hoặc ghi "Game:" trong mô tả). Chỉ lấy dữ kiện nguyên tác (tên, chuyển, lưu phái). Không chép thiết kế riêng của game khác (bảng rơi, chỉ số, bản đồ).
- **Cân bằng:** con số tự đặt gom thành hằng số có tên, kèm comment ngắn (ví dụ `DANGER_PROFILE`, `SELL_RATIO`). Không rải số ma trong code.
- **Hướng dẫn cho tính năng mới (bắt buộc).** Mỗi tính năng mới, dù là màn, thẻ hay cơ chế mà người chơi phải hiểu mới dùng được, đều phải kèm hướng dẫn. Dùng bộ sẵn có trong `screens/main/Help.tsx`:
  - **`HelpTip`** (nút "?" cạnh tiêu đề): bắt buộc. Chữ đặt trong `HELP` (`data/helpTexts.ts`), nêu tính năng làm gì, tốn gì, được gì, giới hạn ra sao. Con số lấy từ hằng số qua `vars`, không gõ cứng. Có dữ kiện nguyên tác thì ghi vào `canon`.
  - **`FirstScene`** (cảnh thoại 1–3 câu lần đầu mở, lưu vào `seenHelp`): thêm vào `FIRST_SCENES` khi tính năng có chỗ vào riêng.
  - **`Coach`** (làm sáng nút và chỉ từng bước): dùng khi thao tác không tự hiểu được.
  - Đổi luật hoặc con số của tính năng cũ thì sửa luôn chữ hướng dẫn cho khớp.
  - Sửa lỗi nhỏ hay chỉnh giao diện thì không cần.
- **Ảnh:** nhân vật, thú, sự kiện dùng webp. Ảnh có nền trong suốt thì cắt sát, khử viền trước khi đưa vào. Thêm ảnh mới thì khai báo trong file map tương ứng (`charArt.ts`, `beastArt.ts`, `exploreArt.ts`, `zoneMaps.ts`), không import rải rác.

### Kiểm tra trước khi báo xong
1. `npx tsc --noEmit` phải sạch.
2. Logic mới có test trong `tests/` và `npm test` qua hết. Test các trường hợp biên: save cũ, thiếu tài nguyên, giới hạn mỗi ngày.
3. Thay đổi giao diện: mở trên khung mobile (390×844) xem có vỡ bố cục hay lỗi console không.
4. Không có cách mua rồi bán lại kiếm lời (giá bán luôn thấp hơn giá mua rẻ nhất).
5. Tính năng mới có hướng dẫn (`HelpTip`, thêm `FirstScene` / `Coach` nếu cần), chữ khớp luật và số hiện tại.
6. **Mô tả cập nhật cho người chơi:** mỗi khi commit và push xong, luôn tự động kèm theo một đoạn mô tả (`desc`) ngắn gọn dạng liệt kê bằng tiếng Việt, viết theo góc nhìn người chơi (không ghi tên file hay chi tiết kỹ thuật), để có thể gửi thông báo cập nhật ngay cho người chơi.
6. Báo lại ngắn gọn: đã đổi file nào, số liệu cân bằng nào mới, có gì ảnh hưởng tới save cũ.

---

## C. Làm việc song song (Claude và Gemini)

Repo có hai trợ lý cùng làm: **[A]** = Claude (cơ chế, logic, cân bằng) và **[B]** = Gemini (prompt ảnh Gemini, nội dung mới, giao diện được giao).
**Trước khi làm bất cứ việc gì, đọc `docs/collab/BAT-DAU.md`.** Tóm tắt:
- Nhận việc trong `docs/collab/BANG-VIEC.md` (ghi file sẽ sửa); không sửa file bên kia đang nhận.
- Đọc lại file ngay trước khi ghi; file nóng (`types.ts`, `progression.ts`, `save.ts`, `guGame.ts`, `styles.css`, `battle.ts`) sửa nhỏ và ghi nhật ký.
- Điều người chơi đã chốt nằm ở `docs/collab/QUYET-DINH.md` — không đổi khi chưa hỏi.
- Cuối phiên ghi bàn giao vào `docs/collab/NHAT-KY.md`.
- Agent: `.claude/agents/` (content-designer, canon-checker, art-prompter, balance-tester). Skill: `.claude/skills/` (nguyen-tac, them-noi-dung, prompt-anh-gemini, can-bang, them-truong-save, giao-dien, kiem-tra-truoc-khi-xong).
- Bản gốc agent / skill ở `claude-config/`; chạy `cai-claude.bat` để chép vào `.claude/`.
- Lệnh: `npm test` (test logic), `npm run sim -- <kv|tv|bv|fs|rf>` (bot cân bằng).
