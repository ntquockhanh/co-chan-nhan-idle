# Saga of Gu (https://sagaofgu.com) — dữ liệu tham khảo nguyên tác

Lấy 2026-12-06. Saga of Gu là bách khoa toàn thư nguyên tác Cổ Chân Nhân (Reverend Insanity), tiếng Anh.
Quy mô trang: Gu 1.053 · Killer moves 637 · Materials 446 · Characters 934 · Factions 185 · Locations 368 · Paths 47 · Inheritances 83 · Gu houses 104 · Recipes 11 · Cultivation 299 chủ đề · Regions 5.

Đã có trong game từ trước: src/data/gu.ts (Cổ chuyển 1–5 ghi rõ chuyển), src/data/factions.ts (phe phái).
Thư mục này lưu thêm: lưu phái, truyền thừa, cổ phương, sát chiêu phàm nhân, địa danh Nam Cương… (diễn đạt lại, không chép nguyên văn).

So với cotienlo.com (docs/ref/cotienlo): cotienlo là wiki của một GAME khác dựa trên Cổ Chân Nhân — chỉ số, bản đồ, phó bản, trang bị là thiết kế của họ.
Saga of Gu là nguồn NGUYÊN TÁC → ưu tiên khi hai bên lệch nhau (quy tắc bám nguyên tác).

## Bản đầy đủ (lấy 2026-12-06 bằng trình duyệt trên máy người chơi — đọc 5.300+ trang, không lỗi)
- `json/<mục>.json`: MỌI mục của 19 danh mục (gu 1.053, moves 637, materials 446, characters 934, factions 185, locations 368,
  inheritances 83, paths 47, gu-houses 104, recipes 11, races 13, regions 5, heavens 9, earths 10, cultivation 299, legends 42,
  eras 7, arcs 24, fights 20). Mỗi mục: tên, link, infobox (chuyển, lưu phái, thức ăn, kích hoạt, chủ sở hữu, Cổ thành phần,
  nguồn gốc, chương đầu…), danh sách tiêu đề mục trong bài.
- KHÔNG lưu văn bản bài viết (bản quyền của trang). Khi đưa một Cổ / chiêu vào game, mở link và viết mô tả tiếng Việt bằng lời mình.
- Lọc sẵn cấp phàm nhân: `gu-pham-nhan.tsv` (758 Cổ không phải tiên: 403 có ghi chuyển I–V, còn lại trang không ghi chuyển),
  `moves-pham-nhan.tsv` (173 chiêu không gắn bậc Immortal: 48 gắn Mortal + 125 không ghi bậc), `materials-pham-nhan.tsv` (180).
- Các file .tsv viết tay trước đó (paths, inheritances, recipes, moves-mortal, locations-nam-cuong, materials-mortal, gu-houses) là bản tóm tắt cũ, giữ để đối chiếu.
