# Kế hoạch: giảm chữ trong game (ĐÃ CHỐT 2026-12-13 — phần [A] xong, phần [B] đang chờ)

Nối tiếp quyết định "Ít chữ, nhiều tương tác" (2026-12-10, QUYET-DINH.md) — tab Thám hiểm đã làm; kế hoạch này áp cho phần còn lại.

## Hiện trạng (đếm trong `src/screens/`, 2026-12-12)
~137 đoạn giải thích (`<p>` dài > 25 ký tự), ~3.700 từ. Nhiều nhất:

| Màn / thẻ | Từ trong đoạn giải thích | Nơi |
|---|---|---|
| HomeCard (nhà, kho, vườn) | 294 | Nhà |
| KhuyenVuongCard | 258 | Thám hiểm |
| GuTab | 224 | Nhà › Cổ trùng |
| VitalityCard (khí huyết, tâm lực) | 199 | Nhà › Nhân vật |
| TradeTab | 184 | Giao dịch |
| CombatTab (đang ẩn) | 181 | — |
| TideCard (lang triều) | 179 | Thám hiểm |
| FusionSim (hợp luyện) | 170 | Cổ trùng |
| PetsCard | 159 | Nhân vật |
| BaoVuongCard / TinVuongCard | 151 / 142 | Thám hiểm |
| KillerMovesCard | 151 | Cổ trùng |
| PathsCard | 142 | Nhân vật |
| InheritanceCard / LairCard | 136 / 119 | Thám hiểm |

Ba loại chữ chiếm phần lớn:
1. **Giải thích luật** luôn hiện (ví dụ "Độ no về 0 → Cổ chết…", "Đồ trong túi là đồ mang theo người…").
2. **Lời dẫn nguyên tác** đầu thẻ ("Nguyên tác: cột vàng là Khuyển Vương…").
3. **Dòng trạng thái bằng câu** ghép số ("Đã qua X/100 vòng · mốc lưu · cao nhất · sức luyện gốc…", "Mùa, đợt, đang mở, đóng lúc…").
Ngoài ra: hướng dẫn chơi mini game bằng đoạn văn (hợp luyện 103 từ, luyện hoá 61 từ); thông báo kết quả dài trong nhật ký.

## Nguyên tắc
- **Không xoá kiến thức, chỉ cất đi.** Luật và lời dẫn nguyên tác chuyển vào nút `?` (popup) hoặc cổ phổ.
- Mỗi thẻ khi mở lần đầu: tiêu đề + **tối đa 1 dòng** chữ thường + số liệu dạng icon. Tiêu chí kiểm: chữ nhìn thấy mỗi màn (390×844, chưa bấm gì) **≤ 40 từ** (trừ tên riêng, nhãn nút).
- Số liệu bằng **icon + số** (dùng `src/art/uiIcons.tsx`), thời gian bằng **đồng hồ đếm ngược**, tiến độ bằng **thanh**.
- Kể chuyện bằng **cảnh ngắn** (chân dung + 1–2 câu, chạm để tiếp) như `SceneDialog` — chỉ hiện lần đầu.
- Không đổi cơ chế, con số, tên nguyên tác.

## Các bước
**B0 · Đo** — script Playwright đếm từ nhìn thấy theo từng màn (390×844, save mẫu). Lấy bảng trước; sau mỗi bước đo lại.

**B1 · Thành phần chung** (nhỏ, dùng lại khắp nơi)
- `HelpTip`: nút `?` nhỏ cạnh tiêu đề thẻ, mở popup chữ (dùng lại khung `ItemHelpModal`).
- `Stat`: icon + số + tooltip/aria-label (thể lực, nguyên thạch, thời gian, lượt/ngày, tỉ lệ).
- `Countdown`: "mở sau 2:14:05" thay câu "Đang đóng — mở lại lúc …".
- Hướng dẫn lần đầu: cảnh thoại 1–2 câu khi mở một tính năng lần đầu (dùng `SceneDialog`).

**B2 · Từng màn** (ưu tiên màn hay vào + nhiều chữ)
1. Cổ trùng (GuTab, KillerMovesCard): luật nuôi / luyện hoá / bản mệnh → `?`; mỗi Cổ chỉ hiện tên, chuyển, thanh no / bền; mô tả trong popup Cổ.
2. Hợp luyện / Luyện hoá chủ động: bỏ đoạn hướng dẫn, thay bằng **hướng dẫn tương tác lần đầu** (làm sáng nút cần bấm + 1 câu ngắn từng bước); hậu quả thất bại → `?`.
3. Nhà › Nhân vật (Vitality, Home, Paths, Strength, Pets): mỗi chỉ số một thanh + icon; luật → `?`.
4. Thám hiểm › Tam Vương (Khuyển / Tín / Bạo), Lang triều, Sào huyệt, Bí cảnh, Tổ đội: lời dẫn nguyên tác → cảnh thoại lần đầu + `?`; dòng trạng thái → hàng chip (vòng, mốc, cao nhất, đếm ngược mở / đóng, lượt vào).
5. Giao dịch (Chợ, Đấu giá, Thương đoàn, bán): luật thu mua / ký gửi → `?`; giá, hạn mức → chip.
6. Tu luyện, Nhiệm vụ: rút câu còn lại.

**B3 · Thông báo / nhật ký** — kết quả hành động thành "toast" icon + số (ví dụ `+3 [vật liệu]`, `−20 thể lực`), câu đầy đủ chỉ trong nhật ký.

**B4 · Kiểm tra** — đo lại bảng từ; 390×844 không vỡ; `npx tsc --noEmit`, `npm test`.

## Chia việc đề xuất
- [A]: B0, B1, B2.1, B2.2, B2.4 (code A viết).
- [B]: B2.3, B2.5, B2.6, B3, icon mới cần thêm.

## Người chơi đã chốt (2026-12-13)
1. Luật / lời dẫn nguyên tác cất vào nút `?` — đồng ý.
2. Cảnh thoại hướng dẫn lần đầu — có.
3. Hướng dẫn tương tác lần đầu cho hợp luyện / luyện hoá — có.
4. "Đã xem hướng dẫn" lưu trong save, đi theo tài khoản.
5. ≤ 40 từ nhìn thấy mỗi màn — ổn.
6. Chia việc [A] / [B] — ổn.
