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
| Combat 2D | Phaser 4 — chỉ tải khi vào tab Chiến đấu; art thủy mặc SVG, nhân vật cắt bộ phận |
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
    CombatScene.ts   scene Phaser diễn lại sự kiện (hình khối tạm, thay bằng sprite sau)
    PhaserStage.tsx  nhúng canvas Phaser vào React
  screens/         ← các màn hình
```

## Nguyên tắc kiến trúc

- **Logic tách khỏi hình ảnh.** `progression.ts` và `battle.ts` không biết React hay Phaser. Online và offline dùng chung một hàm `tickMut`, combat tính xong kết quả rồi Phaser chỉ diễn lại. Sau này làm war hoặc phó bản có server thì đưa nguyên các file này lên server để kiểm tra chống hack.
- **Số liệu nằm trong `src/data/`.** Chỉnh tỉ lệ, bonus, chi phí ở đây mà không động vào logic.
- **Phe phái có `canon: false`** nghĩa là lưu phái mới tạm gán, cần đối chiếu nguyên tác.

## Hình ảnh: phong cách thủy mặc

Toàn bộ art hiện tại là **art tạm vẽ bằng code SVG** (`src/art/ink.ts`): tranh sơn thủy, Cổ Sư nam/nữ (dải lưng theo màu lưu phái của phe), yêu thú, hiệu ứng (Nguyệt Nhận, vết mực, nét chém, ấn 勝/敗). Không cần file ảnh, tải rất nhẹ.

```
src/art/ink.ts        tranh sơn thủy, nhân vật & yêu thú TÁCH BỘ PHẬN, hiệu ứng
src/art/ui.ts         nền giấy Tuyên, vòng ensō, tranh nền cho giao diện
src/assets/manifest.ts danh mục asset + "rig" (bộ phận, khớp, thứ tự vẽ)
src/assets/loader.ts   nạp asset vào Phaser (svg / image / atlas; spine để dành)
src/combat/rig.ts      ghép bộ phận + chuyển động idle (thở, tay áo, đuôi)
src/combat/CombatScene.ts diễn trận: lướt đánh, Nguyệt Nhận, vồ cắn, ấn thắng/bại
```

### Thay art tạm bằng art thật

1. **Vẽ từng bộ phận** (PNG nền trong suốt) theo đúng khung trong `manifest.ts`, ví dụ Cổ Sư: `armBack`, `body`, `head`, `armFront`, khung 160×220, khớp vai/cổ như toạ độ `pivot`.
2. Gộp thành atlas bằng **Free Texture Packer** (free-tex-packer.com, xuất "Phaser 3 / JSON hash"), đặt vào `public/assets/`.
3. Đổi mục tương ứng trong `manifest.ts` từ `kind: "svg"` sang `kind: "atlas"` (hoặc `image`). Combat không cần sửa.

### Nâng lên Spine (khi có license)

1. Dựng nhân vật trong Spine, xuất `.skel` + `.atlas` vào `public/assets/spine/`.
2. `npm install @esotericsoftware/spine-phaser-v4` (cần Phaser ≥ 4.2.1 — dự án đang dùng 4.2.1).
3. Thêm plugin vào cấu hình game trong `PhaserStage.tsx`:
   `plugins: { scene: [{ key: "spine.SpinePlugin", plugin: spine.SpinePlugin, mapping: "spine" }] }`
4. Bỏ comment dòng `spine` trong `loader.ts`, viết `createSpineActor` trả về cùng kiểu `Actor` như `createRigActor` — CombatScene giữ nguyên.

Ghi công tài nguyên: xem `CREDITS.md`.

## Cơ chế tu luyện (theo nguyên tác)

- **Chân nguyên** tự hồi theo thời gian; tư chất (% không khiếu) càng cao thì càng nhiều và hồi càng nhanh.
- **Tu luyện = tiêu chân nguyên ôn dưỡng khiếu bích.** Ôn dưỡng đủ → khiếu bích vỡ → lên tiểu cảnh giới (quang bích → thủy bích → thạch bích → tinh bích).
- **Nguyên thạch** dùng để hấp thu, bổ sung chân nguyên (1 viên = 50). Có tuỳ chọn tự hấp thu khi bế quan.
- **Đột phá đại cảnh giới:** ở đỉnh phong, chân nguyên xung kích tinh bích; vết nứt tự lành (50% tốc độ hồi chân nguyên), nên phải nạp nhanh hơn tốc độ lành.
- **Chỉ một hoạt động mỗi lúc:** Tu luyện / Thám hiểm / Nghỉ ngơi. Đang bế quan thì không thám hiểm, không chiến đấu. Offline vẫn tiếp tục hoạt động đang chọn.
- Hằng số cân bằng nằm đầu `src/game/progression.ts` và trong `src/data/realms.ts`.

## Phong cách đồ hoạ A: thủy mặc + pixel

- **Thủy mặc:** nền sơn thủy, màn tu luyện (người ngồi thiền), giao diện.
- **Pixel art:** nhân vật và yêu thú trong combat (`src/assets/sprites/*.png`), dùng bảng màu mực, viền nâu đen, phóng to nguyên lần (×3, ×4) và lọc NEAREST cho sắc nét. Có bóng mực loang dưới chân để hoà vào tranh.
- Tắt pixel (quay về nhân vật thủy mặc cắt bộ phận): `USE_PIXEL_SPRITES = false` trong `src/assets/manifest.ts`.

### Sprite pixel

| File | Khung | Thứ tự khung |
|---|---|---|
| `cultivator-nam.png`, `cultivator-nu.png` | 32×48 | idle0, idle1, windup, strike, recover, cast0, cast1, hit |
| `wolf.png`, `thunder-wolf.png` | 48×32 | idle0, idle1, lunge, hit |

- Tạo lại bằng `node tools/gen-sprites.mjs` (vẽ pixel bằng code, không cần thư viện).
- **Vẽ tay:** mở PNG bằng Aseprite / Pixelorama / Piskel, sửa, lưu đè — giữ nguyên kích thước và thứ tự khung.
- Màu **#ff00ff / #aa00aa** là màu giữ chỗ cho dải lưng, trâm cài → game tự đổi sang màu lưu phái của phe.
- Yêu thú chưa có sprite (vd. heo rừng) tự dùng bản thủy mặc.
- Thêm sprite mới: khai báo trong `figureActor` / `beastActor` của `manifest.ts` (khung, tỉ lệ, tên tư thế).

## Công cụ test (DEV)

Nút **DEV** nổi ở góc phải màn chính → bảng chỉnh chỉ số. Chỉ hiện khi:
- chạy `npm run dev`, hoặc
- thêm `#debug` vào cuối link (vd. `http://localhost:4173/#debug` khi `npm run preview`), hoặc
- gõ trong Console trình duyệt: `localStorage.setItem("ccn-debug","1")` rồi tải lại.

Chức năng: tua thời gian ×10/×100, nhảy 1 phút → 8 giờ (test offline), chỉnh chân nguyên, nguyên thạch, chuyển/tiểu cảnh giới, % khiếu bích, % vết nứt xung kích, tư chất, phe phái, tài nguyên, xoá nhật ký, sao chép/nạp bản lưu (JSON).
Code: `src/debug/`.
