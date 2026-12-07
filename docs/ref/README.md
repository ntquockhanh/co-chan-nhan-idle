# Dữ liệu tham khảo cho game (lấy 2026-12-06)

Hai nguồn, khác bản chất — đọc kỹ trước khi dùng:

| Thư mục | Nguồn | Bản chất | Dùng thế nào |
|---|---|---|---|
| `sagaofgu/` | https://sagaofgu.com | Bách khoa NGUYÊN TÁC (tiếng Anh) | Căn cứ chính: tên, chuyển, lưu phái, cơ chế, truyền thừa |
| `cotienlo/` | https://cotienlo.com/wiki | Wiki của GAME "Cổ Tiên Lộ" dựa trên nguyên tác | Tham khảo: tên Hán Việt, cấp chuyển, lưu phái, vai trò, ý tưởng cổ phương/bản đồ. Chỉ số, bản đồ, phó bản, trang bị, số liệu là thiết kế của game đó — không phải nguyên tác |

Khi hai nguồn lệch nhau thì theo Saga of Gu (quy tắc bám nguyên tác trong CLAUDE.md). Dùng ý tưởng riêng của Cổ Tiên Lộ cũng là tự chế → hỏi người chơi trước.

## cotienlo/ — BẢN ĐẦY ĐỦ (2026-12-06, đọc 1.996 trang bằng trình duyệt, không lỗi)
- `json/`: co (597 Cổ chi tiết: chuyển, tên Hán tự, lưu phái, vai, kích hoạt, kỹ năng, thức ăn, độ khó luyện hóa, cách nhận, dùng trong), thu (143: bậc, tương đương chuyển, nơi gặp, đồ rơi), vat-pham (1.069 trang vật phẩm), pho-ban (9), vung (23 bản đồ), huong-dan (136 trang cơ chế game), trang-tong-hop (19 trang mục lục: cổ phương, sát chiêu, NPC, hoạt động, bộ cổ gợi ý, cổ bản mệnh…)
- `co-chi-tiet.tsv`, `sat-chieu-day-du.tsv` (112 chiêu, có Cổ thành phần, thông số), `co-phuong-day-du.tsv` (244)
- Các .tsv cũ bên dưới là bản tóm tắt trước đó, giữ để đối chiếu.
- Không lưu câu mô tả văn xuôi của trang.

### Bản tóm tắt cũ
- `luu-phai.tsv` — 31 lưu phái + đặc tính (thiết kế game của họ)
- `co.tsv` — 597 Cổ trùng: chuyển, tên Hán Việt, lưu phái, vai (Nhất 88 · Nhị 107 · Tam 178 · Tứ 169 · Ngũ 54 · Lục 1)
- `co-phuong.tsv` — 244 cổ phương: Cổ ra, Cổ chính, nguyên liệu phụ, tỉ lệ, thời gian
- `sat-chieu.tsv` — ~112 sát chiêu bậc 1–4 (chưa có cột Cổ thành phần; có thể thiếu vài mục)
- `thu.tsv` — 142 dã thú: bậc (thường / tinh anh / bách – thiên – vạn thú vương), chuyển, nơi gặp
- `ban-do.tsv` — 23 bản đồ + 9 phó bản (cảnh giới gợi ý, boss). Trang không có danh sách truyền thừa
- `vat-pham.tsv` — vật liệu, thức ăn Cổ, đồ tiêu hao, đồ khác (bỏ trang bị / thời trang / quà sự kiện)

## sagaofgu/
- `paths.tsv` — 47 lưu phái nguyên tác
- `inheritances.tsv` — ~75/83 truyền thừa; ★ = liên quan Cổ Sư phàm nhân (Tam Vương, Bạch Cốt, Hoa Tửu Hành Giả…)
- `recipes.tsv` — 11 cổ phương có trong nguyên tác
- `moves-mortal.tsv` — ~50 sát chiêu phàm nhân (trong 637)
- `locations-nam-cuong.tsv` — ~90 địa danh Nam Cương
- `gu-houses.tsv` — Cổ ốc phàm nhân (chỉ 2)
- `materials-mortal.tsv` — vật liệu phàm nhân đọc được
- Đã có sẵn trong code: Cổ chuyển 1–5 (`src/data/gu.ts`), phe phái (`src/data/factions.ts`), vật liệu (`src/data/materials.ts`)
- `tools/gen-sog-data.py` sinh `src/data/guSog.ts` (người sở hữu, chương, tên khác của Cổ; tên Hán tự) và `src/data/moveCodex.ts` (Sát chiêu phổ: 173 chiêu Saga of Gu + 109 chiêu Cổ Tiên Lộ). Chạy lại sau khi sửa `gu.ts` hoặc dữ liệu tham khảo.

Lưu ý: dữ liệu lấy qua công cụ đọc web nên được diễn đạt lại / rút gọn, không chép nguyên văn; vài danh sách dài có thể thiếu mục (đã ghi chú ở đầu từng file).
