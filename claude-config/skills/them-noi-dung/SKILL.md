---
name: them-noi-dung
description: Thêm nội dung mới vào game Cổ Chân Nhân — Cổ trùng, cổ phương, vật liệu, vùng thám hiểm, dã thú, sự kiện, sát chiêu — đúng file, đúng kiểu dữ liệu, đúng cách đánh dấu nguồn. Dùng cùng skill nguyen-tac.
---

# Thêm nội dung

Luôn chạy skill `nguyen-tac` trước. Không code phần tự chế khi người chơi chưa chốt.

## Đi đâu

| Nội dung | File | Kiểu / lưu ý |
|---|---|---|
| Cổ (cổ phổ, tra cứu) | `src/data/gu.ts` (+ `guSog.ts` sinh từ `tools/gen-sog-data.py`, `guCtl.ts`) | `GuDef`. id tiếng Anh dạng `xxx-gu` theo Saga of Gu |
| Cổ dùng được trong game | `src/data/guGame.ts` → `GU_GAME` | `GuGameDef`: `will`, `food`, `combat` / `guard` / `passive` / `util`, `price`. id trùng id cổ phổ để có hình |
| Cổ tiện ích theo nhóm | `src/data/guTam.ts` | các bảng `VAULT`, `STORAGE`… theo tên Cổ |
| Cổ bán ở chợ thành | `CITY_GU_FIXED` trong `src/game/trade.ts` | giá bán luôn thấp hơn giá mua rẻ nhất |
| Cổ phương | `RECIPES` trong `guGame.ts`, `recipesTu.ts`, `recipesTuCanon.ts` | `RecipeDef`: `gu`, `items`, `mats`, `stones`, `minRank`, `src`. Tỉ lệ thật do `FS_TARGET` (`data/fusionSim.ts`) quyết, `rate` chỉ để tham khảo |
| Vật liệu | `src/data/materials.ts` (bảng `ROWS`), nơi rơi trong `exploreLoot.ts` | `MaterialDef`: `cap`, `rank`, `paths`, `group` |
| Vùng thám hiểm | `src/data/exploreZones.ts` → `EXPLORE_ZONES[khu]` | `Z({...})`: `danger`, `gather`, `forage`, `beasts`, `wildGu`, `events`, `pos`, `src` |
| Dã thú | `ENEMIES` trong `src/combat/battle.ts` + `beastTraits.ts` (loài, lưu phái, kỹ năng) | thú độc nhất đặt `unique: true` |
| Sự kiện thám hiểm | `src/data/exploreEvents.ts` | `canon` ghi liên hệ nguyên tác. Thêm chữ ấn trong `EVENT_GLYPH` (`exploreArt.ts`) |
| Sát chiêu | `src/data/killerMoves.ts` | `canon: "nguyen-tac" \| "tu-che"` |
| Nhiệm vụ chính | `src/data/mainQuest.ts` | theo tình tiết nguyên tác |

`data/*` không được import `game/guSystem` hay `combat/battle` (tránh vòng import).

## Kiểm tra cân bằng khi thêm
- Giá: không có đường mua rồi bán lại có lời.
- Độ hiếm: Cổ tứ chuyển trở lên không được dễ lấy; đồ hiếm phải cực hiếm.
- Cổ phương mới: chạy `npm run sim -- fs` nếu đổi thông số hợp luyện.
- Vùng mới: thú và vật liệu hợp chuyển số `minRank`.

## Sau khi thêm
1. Có ảnh chưa? Chưa thì thêm dòng vào `docs/collab/ART-PROMPTS.md` (mục còn thiếu) để làm prompt.
2. Chạy skill `kiem-tra-truoc-khi-xong`.
3. Báo người chơi: danh sách mục mới, mục nào nguyên tác / tự chế, mọi con số tự đặt.
