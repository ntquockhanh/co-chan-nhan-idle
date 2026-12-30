# Trận bàn cờ lục giác: đặc tả giai đoạn 1 (đánh dã thú 1–1)

Lập 2026-12-23 [A], người chơi đã duyệt. **Tiến độ:** bước 1–5 xong (bảng `TAM-DANH-CO.md` người chơi duyệt 2026-12-23), bước 6 đang chờ người chơi chơi thử.

## 1. Đã chốt (người chơi, 2026-12-23)

- **Đổi 2026-12-27 (người chơi): mỗi lượt còn 5 nhịp** (`BEATS`). Giá nhịp của từng việc giữ nguyên; thú thường ra một đòn mỗi lượt; `FOE_RATE` 1 → 1,45; giới hạn 60 lượt. Các chỗ ghi 10 nhịp bên dưới là bản đầu.
- **Cách C:** mỗi lượt chia 10 nhịp, hai bên cùng lên kế hoạch rồi cùng giải. **Cộng cách A:** cùng một nhịp thì bên tốc độ cao ra tay trước.
- Áp dụng cho **đánh dã thú**.
- Sân **lục giác 18×9**, nằm ngang, một sân liền: hai bên đi khắp sân (người chơi bỏ biên giới 2026-12-23), không đứng chung ô. Mọi đòn đánh vào ô người chơi chọn; ô ngoài tầm thì tự đi tới chỗ đánh được. Thú cận chiến lao tới vồ vùng đỏ quanh chỗ đã nhắm dù ở xa, rồi lui về (tự chế); thú nô dịch cắn được khi cách địch 3 ô (tự chế).
- Chiều sâu chiến thuật **chỉ lấy phần bám nguyên tác**: chân nguyên, Cổ phòng ngự hao theo nhịp, ẩn nấp và điều tra, hợp kích, độ bền Cổ.

Phạm vi trúng của chiêu (xuyên, quạt, nổ, giăng): lúc đầu không làm, người chơi yêu cầu thêm 2026-12-23, xem `src/data/guShape.ts`.

Không làm: ô hiệu ứng tồn tại nhiều lượt, vùng khống chế, điều khiển riêng từng thú nô dịch, giới hạn 12 lượt, luật 60 giây.

## 2. Một lượt diễn ra thế nào

1. **Thú lên kế hoạch trước** và báo ý định trên sân. Thú vương chỉ báo một phần.
2. **Người chơi xếp hành động** vào dòng 10 nhịp, không giới hạn thời gian. Có bóng mờ cho thấy mình và thú sẽ ở đâu tại từng nhịp.
3. Bấm **Ra tay**: hai dòng chạy song song từ nhịp 1 tới 10. Cùng nhịp thì bên nhanh hơn trước.
4. Hết nhịp 10 thì sang lượt mới. Sát chiêu chưa vận xong được nối sang lượt sau.

### Giá nhịp (số đề xuất, chờ chốt)

| Hành động | Nhịp |
|---|---|
| Đi 1 ô | 1 |
| Đi khi tốc độ hơn địch từ 5 trở lên | 2 ô tốn 1 |
| Cổ khống chế, vật phẩm | 2 |
| Cổ công kích, quyền cước | 3 |
| Lướt bằng Cổ di chuyển (tới 2 ô, mỗi lượt một lần) | 1 |
| Bật Cổ phòng ngự, ẩn nấp | 1 |
| Sát chiêu | 4 + số Cổ phụ, tối đa 8 |

Mỗi Cổ dùng một lần mỗi lượt, như trận hiện tại. Hết chân nguyên thì chỉ còn đi và đánh quyền cước.

### Đòn trúng hay trượt

- **Đòn bắn xa nhắm vào ô.** Tới nhịp ra đòn mà mục tiêu đã rời ô thì trượt.
- **Đòn cận chiến của thú:** thú đuổi theo, vào tầm thì thu mình 3 nhịp (đòn nặng 4) rồi vồ. Lúc thu mình thú đứng yên và vùng vồ tới tô đỏ: các ô cách chỗ đã nhắm 1 ô (đòn nặng 2 ô, thú nhanh hơn hẳn thêm 1). Ra khỏi vùng đỏ trước nhịp vồ là né được. Chưa kịp vào tầm thì đòn trễ lại. **Tầm vồ (2026-12-29):** chuyển của thú + 1 ô (`POUNCE_BASE`), đòn nặng thêm 1, thú nhanh hơn hẳn thêm 1; vồ xong thì đứng lại ngay chỗ đã nhắm (trống) hoặc ô kề đó. Thú phun, bắn: 5 ô (`SPIT_REACH`).
- **Đòn kề của ta** đánh vào thú nếu nó ở ô kề lúc ra đòn.

Chỗ này khác bản đề xuất ban đầu ("mọi đòn nhắm vào ô"). Lý do: đã bỏ hình dạng tầm đánh, nên nếu mọi đòn chỉ nhắm một ô thì bước 1 ô là né được tất cả. Để thú đuổi theo rồi vồ cả vùng thì né tốn nhiều nhịp và tốc độ mới có ý nghĩa.

Vì né bằng cách di chuyển, trận bàn cờ **bỏ tỉ lệ né ngẫu nhiên cơ bản**. Bạo kích, khắc lưu phái, phòng thủ và xuyên giáp giữ công thức cũ (`formulas.ts`).

### Thú báo trước

- Đòn cận chiến: tô đỏ vùng ô thú với tới, kèm nhịp cắn.
- Đòn bắn xa: tô đỏ đúng ô bị nhắm, kèm nhịp.
- Giữ ba ý định đang có: đòn thường, đòn nặng, thủ thế (`INTENT_ODDS`, `INTENT_HIT`).
- Thú vương: báo sẽ ra mấy đòn, chỉ hiện chi tiết đòn đầu.

## 3. Năm phần bám nguyên tác

| Phần | Nguyên tác | Luật trên bàn cờ | Đã có trong code |
|---|---|---|---|
| Chân nguyên | Cổ nào cũng phải rót chân nguyên | Trừ lúc bắt đầu hành động; thiếu thì không xếp được | `costRatio`, `essenceCapacity` |
| Cổ phòng ngự | Bạch Ngọc Cổ liên tục hút chân nguyên | Bật rồi thì tốn 1% dung lượng mỗi nhịp tới khi tắt; mỗi đòn đỡ bớt đúng lượng `block` của Cổ; thú cao chuyển hơn thì chỉ đỡ được nửa | `guard.block` |
| Ẩn nấp, điều tra | Có Cổ liễm tức, có Cổ trinh sát | Ẩn: thú mất dấu, đuổi tới ô thấy sau cùng; ra đòn thì lộ. Trinh sát: thấy đủ kế hoạch của thú vương | `util.stealth`, `util.scout` |
| Sát chiêu | Hỏng thì phản phệ | Đang vận mà bị choáng, đóng băng thì đứt chiêu: mất nửa chân nguyên và 8% khí huyết. Ngược lại, ta ngắt được đòn nặng của thú | `MOVE_FAIL_COST`, `MOVE_FAIL_HP_PCT` |
| Độ bền Cổ | Cổ bị thương khi dùng nhiều | Giữ mức hao hiện tại | `wear` |

**Hợp kích** cần nhiều người nên để giai đoạn tổ đội.

Mức nào là nguyên tác: cột "Nguyên tác". Cách quy ra nhịp, ô và phần trăm là của game, phải ghi "Game:" trong hướng dẫn.

## 4. Sân đấu

- 9 hàng × 9 cột, đỉnh ô ở trên, hàng lẻ lệch nửa ô: cùng kiểu với bản đồ lớn. Tính ô kề theo cách của `hexMap.ts`.
- Khổ 390px: ô rộng khoảng 40px, cả sân khoảng 380 × 325px. Còn khoảng 500px cho chỉ số, dòng nhịp và thẻ Cổ. Ô hơi nhỏ so với ngón tay nên chạm lần một để xem trước, chạm lần hai để xếp.
- Ta và thú bắt đầu ở giữa nửa sân của mình, cách nhau 9 ô.
- **Địa hình** theo ô đang đứng trên bản đồ Nam Cương (`hexTerrain.ts` có sẵn đất, đường, núi, rừng, đầm, vực). Nơi khác dùng sân đất trống.

| Địa hình | Luật (tự chế, người chơi duyệt 2026-12-23) |
|---|---|
| Rừng | Chặn đòn bắn xa đi ngang qua |
| Đầm | Đi vào tốn gấp đôi nhịp |
| Núi, đá cao | Đòn bắn xa thêm 1 ô tầm |
| Vực | Không đi vào được |

- **Hình sân (2026-12-30, người chơi muốn bàn cờ nhập chung với nền):** không còn tấm bàn. Ô kẻ bằng nét mực mảnh ngay trên mặt đất của tranh nền, mép tan vào cảnh; đầm là vũng nước, vực là hố có vách, các ô liền nhau thì nối thành một. Vẽ ở `paintBoard` trong `src/art/dodgeGround.ts`, số nằm trong `BOARD` (tự đặt). Rừng và núi mỗi sân một bộ, cắt từ chính tranh nền (`tools/cat-canh.py` → `src/assets/art/board/canh.webp`): đồng cỏ có tùng và cây lá vàng, rừng trúc có khóm trúc, đỉnh núi có mỏm đá mang tổ chim, vách núi có tùng bám đá, gò hoang có tùng và đá rêu tối màu, hang thì rừng là rừng măng đá. Người hay thú đứng ngay sau cây thì cây mờ đi.

- **Bỏ chạy:** tới ô mép sân rồi tốn 2 nhịp để rời trận. Thay tỉ lệ bỏ chạy ngẫu nhiên; thú nhanh vẫn kịp chặn.

### Tầm đánh

Dữ liệu Cổ hiện chưa có tầm. Thêm một con số cho mỗi Cổ công kích, theo ba mức: **kề (1), vừa (3), xa (5)**. Xếp mức theo mô tả của từng Cổ trong nguyên tác; Cổ không có mô tả thì xếp theo lưu phái và đánh dấu tự chế. Bảng xếp gửi người chơi duyệt trước khi đưa vào game.

### Thú nô dịch

Tự đánh như hiện nay: đi theo mục tiêu của chủ, ở ô kề thì cắn. Vẫn tốn tâm lực. Không điều khiển riêng từng con.

## 5. Kỹ thuật

- `src/combat/boardField.ts`: ô, đường đi, đường bắn và `runBeats(field, acts, plan, hooks)`, hàm thuần giải 10 nhịp. Dùng cho cả giải thật, bóng mờ xem trước và bot.
- `src/combat/board.ts`: `createBoard(...)` giữ phiên trận, `autoPlan(b)` cho nút Tự đánh. Sát thương, chân nguyên, sát chiêu, hao mòn gọi lại `createBattle` như trận Tự né đòn, để ba kiểu trận chung một luật.
- `src/data/guRange.ts`: tầm đánh của Cổ.
- Kết quả trả về đúng dạng `BattleResult`, nên phần thưởng, hao mòn Cổ, chết, thuần thục dùng lại toàn bộ.
- Vị trí và kế hoạch là dữ liệu thuần. Cùng hạt ngẫu nhiên và cùng `log` kế hoạch thì ra đúng trận cũ, nên máy chủ kiểm lại được bằng cách giải lại. PvP sẽ cần thêm bên thứ hai là Cổ Sư.
- Việc thêm trong cùng lượt không tốn tâm lực (10 nhịp đã giới hạn); tâm lực chỉ dùng cho thú nô dịch.
- Giao diện mới `src/screens/main/BoardBattle.tsx`. Hiệu ứng dùng lại `inkFx.ts`, mức hiệu ứng hỏi `useFx()`.
- Không thêm trường save.
- `ManualBattle`, `simulateBattle` và tổ đội giữ nguyên trong giai đoạn này.

## 6. Thứ tự làm và cách kiểm tra

| Bước | Việc | Xong khi |
|---|---|---|
| 1 | Bộ giải lượt `board.ts` | Test qua: cùng nhịp thì bên nhanh trước; rời ô thì đòn xa trượt; đứt sát chiêu thì phản phệ; hết chân nguyên thì Cổ phòng ngự tắt; vực không vào được; cùng `rand` thì cùng kết quả |
| 2 | Thú và nút Tự đánh | Đo bằng `npm run sim -- bc <chuyển>`. Không trận nào quá 30 lượt: đạt. Tỉ lệ thắng của Tự đánh lệch không quá 10 điểm so với trận hiện tại: chuyển 1 đạt nếu tính trung bình (6 điểm), chuyển 2 và 3 không đạt (25 điểm, đa số dễ hơn), xem mục 8 |
| 3 | Bảng tầm đánh của Cổ | Người chơi duyệt |
| 4 | Màn chơi | Chơi trọn một trận ở khổ 390×844 và máy tính, không lỗi, thẻ Cổ không bị che |
| 5 | Hướng dẫn | Nút "?", cảnh lần đầu, chỉ từng bước ở lượt đầu |
| 6 | Người chơi chơi thử | Người chơi đồng ý mở cho mọi người |

Sau đó mới tới PvP, rồi tổ đội và hợp kích.

## 7. Người chơi đã chốt (2026-12-23)

1. Luật địa hình: dùng cả bốn (rừng, đầm, núi, vực).
2. Đặt cạnh "Đánh theo lượt" và "Tự né đòn" để chơi thử; ưng rồi mới bỏ "Đánh theo lượt".
3. Sân nằm ngang: người chơi đứng bên trái, thú bên phải, mỗi bên 9×9 ô.
4. Con số: làm theo bản này rồi chỉnh sau khi bot đo và chơi thử.

## 8. Số đo đầu tiên (đã cũ: đo trên sân 9×9 chưa có biên giới; số mới ở `NHAT-KY.md`) (60 trận mỗi loại thú, sân đất, sức thú `FOE_RATE` = 2)

- **Chuyển 1:** gần trận cũ. Mang 1 Cổ tầm vừa thì Ngọc Nhãn Thạch Hầu (7% → 82%) và Điện Lang (2% → 60%) dễ hơn hẳn; heo rừng khó hơn (97% → 70%).
- **Chuyển 2–3:** phần lớn dễ hơn trận cũ, nhất là thú nhanh. Ở trận cũ thú nhanh được thêm lượt; ở đây hai bên đều 10 nhịp.
- **Thú vương:** Tự đánh hiếm khi thắng (0–30%), trận cũ cũng vậy (0–5%).
- **Đứng yên bắn:** gần như thua hết từ chuyển 2, nên phải di chuyển.
- **Điểm yếu của Tự đánh:** có lúc mang đủ bộ lại thắng ít hơn mang 1 Cổ.
