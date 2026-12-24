# Dựng lưới nhân vật 3D của sân bàn cờ

Ra hai file `src/assets/art/3d/nguoi.json` (lưới, xương, dáng chạy) và `nguoi.webp` (màu). Code dùng: `src/art/hero3d.ts`.

Nguồn: mô hình dựng bằng **Meshy** từ hình `NV-3D-DUNG`, giấy phép **CC BY 4.0, phải ghi nguồn trong game** (dòng cuối của hướng dẫn "Trận bàn cờ").

Cần có trong `art-inbox/` (git bỏ qua, giữ bản riêng): `NV-3D.glb` (tải từ Meshy, kèm chuyển động), `NV-3D-DUNG.png` (mặt trước), `NV-3D-LUNG.png` (sau lưng).
Cần `numpy`, `Pillow` và gói node `meshoptimizer`. Chạy trong thư mục này:

```
python3 weld.py && node simp.mjs 18000 && python3 align.py   # gộp đỉnh, giảm mặt, khớp hình mẫu
python3 build.py    # lần đầu lỗi ở bước đọc clips.json, lúc đó đã có rig.npz
python3 mocap.py && python3 build.py                         # đổi chuyển động sang bộ xương của game rồi xuất
cp nguoi.json ../../src/assets/art/3d/nguoi.json && cp hero.webp ../../src/assets/art/3d/nguoi.webp
```
