# Quay chiêu 3D thành chuỗi ảnh cho sân 2D

Chạy từng khung chiêu 3D (`../../src/art/skill3d.ts`) trên nền trong suốt, cắt sát, xếp vào một tờ, xuất ra `src/assets/art/skills/<mã>-<hướng>.webp` và `.json`. Game chỉ đọc các tờ đó (`src/art/skillClip.ts`).

1. Cần có `three` trong `node_modules` (`npm install --no-save three@0.188.0`; không ghi vào `package.json`).
2. Từ gốc repo, chạy hai lệnh ở hai cửa sổ:
   - `python3 luu-tru/3d/tools/quay-chieu/nhan.py` nhận tờ ảnh, nén webp (cần Pillow)
   - `npx vite --config luu-tru/3d/tools/quay-chieu/vite.config.mjs`
3. Mở `http://127.0.0.1:5199/luu-tru/3d/tools/quay-chieu/index.html`. Danh sách chiêu và cỡ quay nằm ở đầu `quay.ts`.

Ba hướng: `0` ngang phải, `1` chéo lên phải, `2` chéo xuống phải; bên trái thì game lật ngang.
`move` trong `JOBS`: khoảng mili giây vật bay từ người tới đích; sân 2D dựa vào đó để khớp khoảng cách thật.
Mẫu 3 chiêu (2026-12-24): Cổ thường khoảng 60 kB mỗi hướng, sát chiêu 0,5–1 MB mỗi hướng.
