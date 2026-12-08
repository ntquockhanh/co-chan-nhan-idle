# Sổ prompt ảnh

Cách viết prompt: skill `.claude/skills/prompt-anh-gemini/SKILL.md`. File này chỉ giữ **mã ảnh, file đích, trạng thái** để hai bên không làm trùng.

Trạng thái: `chờ` (đã có prompt, chưa tạo) · `tạo` (người chơi đang tạo) · `xử lý` (đã có ảnh, đang cắt / đổi webp) · `xong` (đã khai báo trong file map).

## Quy cách đã dùng (giữ nguyên để đồng bộ)

| Loại | Mã | File đích | Kích thước sau xử lý | Nền | Khai báo ở |
|---|---|---|---|---|---|
| Nhân vật chính | NV-xx | `src/assets/art/char/nv-xx.webp` | cao 520px, cắt sát | trong suốt | `src/data/charArt.ts` |
| Dã thú | TH-xx | `src/assets/art/beasts/<id thú>.webp` | cạnh dài 360px, cắt sát | trong suốt | `src/data/beastArt.ts` |
| Sự kiện thám hiểm | EV-xx | `src/assets/art/events/ev-<id>.webp` | 560×560 | tranh kín khung, viền giấy loang | `EVENT_ART` trong `src/data/exploreArt.ts` |
| Dải nền vùng | VG-xx | `src/assets/art/strips/vung-<tên>.webp` | 904×338, liền mép trái–phải | tranh kín | `ZONE_STRIP` trong `src/data/exploreArt.ts` |
| Bản đồ khu vực | BD-xx | `src/assets/art/zones/<id khu>.jpg` | 1536×1024, không chữ | tranh kín | `src/data/zoneMaps.ts` |
| Bản đồ vực | — | `src/assets/art/maps/<vực>.jpg` | 1536×1024 | tranh kín | `src/data/regionMaps.ts` |
| Hình Cổ / vật liệu | CO-xx / VL-xx | `public/art/gu/<id>.webp`, `public/art/materials/<id>.webp` | vuông, nền trong suốt | trong suốt | tự nhận theo id (`src/data/art.ts`) |

## Đã có
- NV-01 đứng · NV-02 đi · NV-03 thiền · NV-04 ngồi nghỉ · NV-05 bị thương · NV-06 thế đánh — **bộ nam**. Chưa có bộ nữ.
- Thú (12): da-lang, heo-rung, cho-hoang, tho-nui, huou-nui, doi-hang, ran-rung, chim-ung, coc-dam, cua-dam, thach-hau, dien-lang.
- Sự kiện (17): đủ cho mọi sự kiện thám hiểm hiện có.
- Dải nền (7): các vùng Thanh Mao Sơn.
- Bản đồ khu vực: thanh-mao-son. Bản đồ năm vực: đủ.

## Còn thiếu (ưu tiên từ trên xuống — người chơi có thể đổi thứ tự)
1. Bộ nhân vật **nữ** NV-07…12 (sáu tư thế như bộ nam).
2. Thú chưa có ảnh: loi-quan-lang (Lôi Quan Lang), dung-dien-lang, cuong-dien-lang, gau-nui, tho-ma, da-nguu, ca-sau (Ngạc ngư), hong-cham-hat, loi-man, da-tru-vuong, anh-bao, ac-khuyen, phi-hung, soi-gio, soi-rau-doc, qua-anh, dia-thu, ung-minh & ba-hoang (khuyển hoàng, chuyển 5).
3. Dải nền cho 27 vùng ngoài Thanh Mao Sơn (Thương gia thành, Tam Xoa sơn, Nam Cương, Trung Châu, Bắc Nguyên, Đông Hải, Tây Mạc).
4. Bản đồ khu vực: thuong-doi, tam-xoa, nam-cuong, trung-chau, bac-nguyen, dong-hai, tay-mac.
5. Hình Cổ và vật liệu tự vẽ thay hình Saga of Gu (chưa có giấy phép) — làm dần, ưu tiên Cổ người chơi hay thấy.

## Danh sách prompt
| Mã | Nội dung | File đích | Trạng thái | Ghi chú |
|---|---|---|---|---|
| | | | | |
