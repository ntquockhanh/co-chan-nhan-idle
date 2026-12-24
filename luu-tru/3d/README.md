# Kho 3D của trận bàn cờ (cất 2026-12-24)

Trận bàn cờ đã quay về 2D (`src/screens/main/BoardStage.tsx`). Toàn bộ phần 3D nằm ở đây, giữ đúng đường dẫn cũ. Game không nạp gì trong thư mục này.

| Ở đây | Là gì |
|---|---|
| `src/screens/main/BoardStage3D.tsx` | Sân 3D: đất, núi, rừng, máy quay, đèn |
| `src/art/hero3d.ts`, `src/assets/art/3d/` | Nhân vật 3D và dữ liệu lưới, xương, dáng chạy, ảnh da (Meshy, CC BY 4.0) |
| `src/art/skill3d.ts` | Hình các chiêu |
| `src/art/{beast,herd,pelt}3d.ts` | Rồng, rắn, vuốt, chim, 11 loài thú, thú có lông |
| `tests/hero3d.test.ts`, `tools/nguoi-3d/` | Kiểm tra nhân vật, bộ dựng dữ liệu nhân vật |
| `art-jobs/NV-3D-*.md` | Hình tham khảo và lựa chọn kiểu dáng đã chốt |
| `src/art/skillClip.ts`, `src/assets/art/skills/`, `tests/skillClip.test.ts`, `tools/quay-chieu/` | 3 chiêu 3D quay sẵn thành chuỗi ảnh cho sân 2D (thử 2026-12-24, người chơi bỏ, chọn 2D hẳn) |
| `src/screens/main/BoardBattle.tsx`, `src/debug/TrainRoom.tsx` | Bản chụp lúc còn dùng sân 3D, để xem cách nối. Đừng chép đè: bản 2D đã đi tiếp |

## Xem lại bản 3D chạy được
Commit cuối còn 3D là `ba60070`:

    git worktree add ../co-chan-nhan-3d ba60070
    cd ../co-chan-nhan-3d && npm install && npm run dev

## Bật lại trong game
1. Chép `src/art`, `src/assets/art/3d`, `BoardStage3D.tsx`, `tests`, `tools` về đúng chỗ cũ.
2. Thêm lại `three` và `@types/three` bản `^0.188.0` vào `package.json`, chạy `npm install`.
3. Nối `BoardStage3D` vào `BoardBattle.tsx` theo bản chụp ở đây (`Unit3D`, `Shot3D`, `Board3DProps`), trả lại dòng ghi nguồn Meshy trong `helpTexts.ts`.
4. `src/data/skillForms.ts` vẫn ở trong game vì sân 2D cũng dùng.
