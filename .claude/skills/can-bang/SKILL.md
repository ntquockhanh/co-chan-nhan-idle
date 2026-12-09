---
name: can-bang
description: Đo và chỉnh cân bằng game Cổ Chân Nhân bằng bot mô phỏng (Tam Vương truyền thừa, hợp luyện, luyện hoá) rồi trình bảng tỉ lệ cho người chơi chốt.
---

# Cân bằng bằng bot

## Bot có sẵn (`tests/sim/`, chạy `npm run sim -- <tên> [tham số]`)
| Tên | Đo gì | Tham số |
|---|---|---|
| `kv` | Khuyển Vương: màn đạt được mỗi mùa theo hồ sơ người chơi | số lượt (mặc định 200) |
| `tv` | Tín Vương | số lượt; `curve` in đường sức mạnh |
| `bv` | Bạo Vương | số lượt; chế độ `tot` (chọn tốt nhất) / `xa` / `giu` / `du` / `odds` |
| `fs` | Hợp luyện mô phỏng: tỉ lệ thành công theo chuyển × đạo hành × tay nghề (giỏi / trung bình / kém) | số lượt |
| `rf` | Luyện hoá chủ động so với tự động | — |

Hồ sơ người chơi dùng cảnh giới đạo: 0 bình thường · 1 chuẩn đại sư · 2 đại sư · 3 chuẩn tông sư.

## Cách làm
1. Ghi mục tiêu bằng con số trước (ví dụ "ngũ chuyển chuẩn tông sư về màn 100 khoảng 20–35%"). Mục tiêu không rõ → hỏi người chơi.
2. Chạy bot với hằng số hiện tại, lưu kết quả.
3. Đổi **một** hằng số mỗi lần (nằm trong `src/data/<tính năng>.ts`). Muốn quét nhiều giá trị: chép tạm `src` ra thư mục khác và đổi số ở đó, đừng sửa bản chính liên tục.
4. Coi chừng vách: hệ số nhân theo tầng rất nhạy (ví dụ 1.36 → 78%, 1.37 → 15%). Quét bước nhỏ.
5. Trình người chơi bảng: hồ sơ × kết quả, trước / sau. Ghi rõ hằng số nào đổi, từ bao nhiêu thành bao nhiêu.
6. Người chơi chốt → ghi `docs/collab/QUYET-DINH.md`, cập nhật test nếu test kiểm con số.

Độ khó mục tiêu chung: **vừa đến cao**; đồ hiếm cực hiếm; chuẩn tông sư luyện Cổ không kẹt dưới ~50%.
