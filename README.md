# Cổ Chân Nhân – Idle (giai đoạn 1)

Web game idle lấy bối cảnh sau cốt truyện *Cổ Chân Nhân*. Chạy trên trình duyệt máy tính và điện thoại, cài được như app (PWA).

## Chạy dự án

Cần Node.js 20+.

```bash
npm install
npm run dev        # mở http://localhost:5173 (điện thoại cùng wifi: dùng địa chỉ Network hiện trong terminal)
npm run build      # build production vào thư mục dist/
npm run preview    # chạy thử bản build (có PWA)
```

## Công nghệ

| Phần | Dùng |
|---|---|
| Giao diện, logic idle | React 19 + TypeScript + Vite |
| Trạng thái | store tự viết (`src/game/store.ts`, cùng ý tưởng Zustand, không cần thư viện) |
| Lưu game | localStorage (`src/game/save.ts`) |
| PWA | `public/manifest.webmanifest` + `public/sw.js` |

## Cấu trúc

```
src/
  data/            ← CẤU HÌNH, chỉnh cân bằng ở đây
    aptitude.ts      tư chất Giáp/Ất/Bính/Đinh: tỉ lệ, % chân nguyên, hệ số tu luyện
    factions.ts      môn phái / gia tộc / bộ tộc của 5 vực, lưu phái sở trường, bonus
    regions.ts       5 vực, mô tả, phân bố tài nguyên theo lưu phái
    paths.ts         danh sách lưu phái và tài nguyên (tên tạm)
    realms.ts        chuyển 1–5, tiểu cảnh giới, tu vi cần, chi phí đột phá
  game/            ← LOGIC thuần (không phụ thuộc giao diện)
    progression.ts   tick mỗi giây, thám hiểm, bổng lộc, đột phá, tiến trình offline
    aptitude.ts      random tư chất
    gameStore.ts     trạng thái game, lưu/tải, tính offline khi mở lại
  combat/
    battle.ts        logic chiến đấu thuần TS → danh sách sự kiện
  screens/         ← các màn hình
```

## Nguyên tắc kiến trúc

- **Logic tách khỏi hình ảnh.** `progression.ts` và `battle.ts` không biết React. Online và offline dùng chung một hàm `tickMut`, combat tính xong kết quả thành danh sách sự kiện. Sau này làm war hoặc phó bản có server thì đưa nguyên các file này lên server để kiểm tra chống hack.
- **Số liệu nằm trong `src/data/`.** Chỉnh tỉ lệ, bonus, chi phí ở đây mà không động vào logic.
- **Phe phái có `canon: false`** nghĩa là lưu phái mới tạm gán, cần đối chiếu nguyên tác.

## Hình ảnh: phong cách thủy mặc

Toàn bộ art hiện tại là **art tạm vẽ bằng code SVG** (`src/art/ink.ts`): tranh sơn thủy, Cổ Sư nam/nữ (dải lưng theo màu lưu phái của phe), yêu thú, hiệu ứng (Nguyệt Nhận, vết mực, nét chém, ấn 勝/敗). Không cần file ảnh, tải rất nhẹ.

```
src/art/ink.ts        tranh sơn thủy, nhân vật & yêu thú TÁCH BỘ PHẬN, hiệu ứng
src/art/ui.ts         nền giấy Tuyên, vòng ensō, tranh nền cho giao diện
```

Ghi công tài nguyên: xem `CREDITS.md`.

## Cơ chế tu luyện (theo nguyên tác)

- **Chân nguyên** tự hồi theo thời gian; tư chất (% không khiếu) càng cao thì càng nhiều và hồi càng nhanh.
- **Tu luyện = tiêu chân nguyên ôn dưỡng khiếu bích.** Ôn dưỡng đủ → khiếu bích vỡ → lên tiểu cảnh giới (quang bích → thủy bích → thạch bích → tinh bích).
- **Nguyên thạch** dùng để hấp thu, bổ sung chân nguyên (1 viên = 50). Có tuỳ chọn tự hấp thu khi bế quan.
- **Đột phá đại cảnh giới:** ở đỉnh phong, chân nguyên xung kích tinh bích; vết nứt tự lành (50% tốc độ hồi chân nguyên), nên phải nạp nhanh hơn tốc độ lành.
- **Chỉ một hoạt động mỗi lúc:** Tu luyện / Thám hiểm / Nghỉ ngơi. Đang bế quan thì không thám hiểm, không chiến đấu. Offline vẫn tiếp tục hoạt động đang chọn.
- Hằng số cân bằng nằm đầu `src/game/progression.ts` và trong `src/data/realms.ts`.

## Công cụ test (DEV)

Nút **DEV** nổi ở góc phải màn chính → bảng chỉnh chỉ số. Chỉ hiện khi:
- chạy `npm run dev`, hoặc
- thêm `#debug` vào cuối link (vd. `http://localhost:4173/#debug` khi `npm run preview`), hoặc
- gõ trong Console trình duyệt: `localStorage.setItem("ccn-debug","1")` rồi tải lại.

Chức năng: tua thời gian ×10/×100, nhảy 1 phút → 8 giờ (test offline), chỉnh chân nguyên, nguyên thạch, chuyển/tiểu cảnh giới, % khiếu bích, % vết nứt xung kích, tư chất, phe phái, tài nguyên, xoá nhật ký, sao chép/nạp bản lưu (JSON).
Code: `src/debug/`.
