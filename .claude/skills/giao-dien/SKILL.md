---
name: giao-dien
description: Làm hoặc sửa giao diện (UI/UX) game Cổ Chân Nhân Idle — phong cách thủy mặc, mobile trước, React 19 + CSS thuần; dùng kèm skill ui-ux-pro-max nếu đã cài.
---

# Giao diện

## Cài skill ui-ux-pro-max (một lần, trên máy người chơi)
Nguồn: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT). Trong thư mục repo chạy một trong hai:
- `npx ui-ux-pro-max-cli init --ai claude` (cài vào `.claude/skills/ui-ux-pro-max/`)
- hoặc trong Claude Code: `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` rồi `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill`

Cần Python 3. Tra cứu: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<từ khoá>" --domain ux` (hoặc `--domain style|typography|color`, `--stack react`).
**Chỉ dùng phần nguyên tắc UX và checklist.** Không áp bảng màu / phong cách / font gợi ý của skill đó lên game — game đã có phong cách riêng bên dưới.

## Phong cách của game (giữ nguyên)
- Thủy mặc: nền giấy Tuyên, tranh sơn thủy, mực đen nâu, màu loang nhạt. Chữ Hán trang trí phông Ma Shan Zheng; chữ chính Noto Serif. Lưu phái và chuyển số có màu riêng (xem CSS sẵn có).
- Màn khởi đầu (tiêu đề, tạo nhân vật, chọn vực, thức tỉnh, học đường) **phủ toàn màn hình**; các bước dùng khung chung `src/screens/StepScreen.tsx`.
- Viết CSS trong `src/styles.css`, đặt tên lớp có tiền tố theo tính năng (`fsim-`, `rsim-`…) để không đụng lớp cũ (từng đụng `.info`). Media query đặt **sau** quy tắc gốc.
- Ảnh khai báo trong file map, không import rải rác.
- **Hình hoà vào nền (người chơi chốt):** mọi hình (bản đồ, cảnh, tranh) không viền, không bóng, không bo góc, mép tan dần vào nền giấy. Thêm lớp khung ảnh mới vào luật chung ở cuối `src/styles.css` thay vì tự viết border / box-shadow.

## Checklist UX (rút từ ui-ux-pro-max, áp cho game)
- Mobile trước: 390×844; thử thêm 375, 768, 1024, 1440 và màn ngang thấp (≤520px cao).
- Vùng bấm ≥ 44px; nút chính trong tầm ngón cái.
- Tương phản chữ ≥ 4.5:1 trên nền giấy.
- Có trạng thái focus thấy được; `cursor: pointer` cho phần bấm được.
- Không dùng emoji làm biểu tượng; dùng chữ Hán ấn hoặc SVG mực.
- Tôn trọng `prefers-reduced-motion` cho hoạt ảnh.
- Mini game / mô phỏng có áp lực: luôn hiện điều người chơi cần quyết định ngay (chỉ số, cảnh báo) ở vùng nhìn thấy, không phải cuộn.
- Thao tác chạm: `setPointerCapture` bọc try/catch.

## Kiểm tra
Chạy `npm run dev`, xem ở 390×844, không lỗi console, rồi theo skill `kiem-tra-truoc-khi-xong`.
