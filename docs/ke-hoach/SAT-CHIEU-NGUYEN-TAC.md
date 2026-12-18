# Sát chiêu nguyên tác: kết quả tra cứu và việc cần người chơi chốt

Cập nhật 2026-12-16. Dữ liệu đầy đủ: `docs/ref/sagaofgu/sat-chieu-tra-cuu.tsv` (173 chiêu, mỗi chiêu một dòng, cột `nhom`).

## Cách tra
- Đọc trang Saga of Gu của từng chiêu (127 chiêu; 46 chiêu còn lại chỉ có người dùng là Cổ tiên nên xếp thẳng vào nhóm tiên).
  Saga of Gu tóm tắt từ nguyên tác, có số chương. Chưa đọc trực tiếp chương truyện.
- Chuyển của Cổ thành phần lấy từ `json/gu.json`; tên Hán Việt lấy từ `src/data/gu.ts`.
- Nguyên tác gần như không ghi "chiêu này mấy chuyển": chỉ suy được từ chuyển của Cổ thành phần hoặc của người dùng lúc đó.

## Kết quả (173 chiêu)
| Nhóm | Số | Ý nghĩa |
|---|---|---|
| da-co | 9 | Đã có bản chơi được (Kim Hồng Nhất Kích, Tứ Tý Địa/Phong Vương, Mao Giáp, Sư Mao Giáp, Thất Tinh Quang, Kim Ngân Lôi Long, Toàn Toản Tinh Thương, Hôi Mông Nhãn) |
| ung-vien | 15 | Phàm nhân, dùng để đánh, nguyên tác có nêu Cổ thành phần |
| thieu-co | 33 | Phàm nhân, dùng để đánh, nguyên tác KHÔNG nêu Cổ thành phần |
| phu-tro | 12 | Phàm nhân nhưng không dùng để đánh (luyện Cổ, cải trang, nhìn xa, mưa nuôi cây…) |
| thieu-tin | 3 | Trang không mô tả công dụng (Mã Triều, Lôi Bạo, Tự Lực Hư Ảnh) |
| tien | 101 | Cấp tiên hoặc người dùng là Cổ tiên / thời kỳ tiên tôn |

## Ứng viên (15)
| Chiêu | Chương | Cổ thành phần (chuyển) | Ghi chú |
|---|---|---|---|
| Băng Nhận Phong Bạo | 134 | 8 Cổ: Băng Nhận (2), Long Quyển Phong, Băng Phong, Băng Tinh, Sương Tức (3) + Revolving, Whirlwind, Swirl | Bạch Ngưng Băng tam chuyển; 3 Cổ chưa có tên Việt, chưa rõ chuyển |
| Cổn Đao Nhục | 300 | Rolling Meat, Blade Aura | cả 2 Cổ chưa có trong Cổ phổ |
| Song Xà Kích | 313 | Hỏa Xà (4) | |
| Hỏa Hải Song Long Sát | 314 | Fuel Oil, Hỏa Xà (4), Hỏa Trảo (3) | |
| Bát Thú Ảnh | 317 | Toàn Lực Dĩ Phó (3), Lực Khí (3) | Phương Nguyên tam chuyển |
| Thần Đăng Biến | 319 | Thần Đăng Tâm (4, đã có), Ma Thần Thể (4), Ma Thần Tâm (4) | |
| Vô Cực Sưu Tỏa | 362 | Sưu Tỏa (5), Fixed Star | hợp kích bốn người |
| Tốc Chiến Phong | 362 | Thủ Đao (3), Thiết Thủ (3) + Swift Shadow, Consecutive Slash, Blade Qi | Thiết Đao Khổ tam chuyển |
| Thái Cổ Quang Quyền | 389 | Cực Quang (5) + Heaven's Will, Empty Fist | |
| Ngã Vinh Thương | 393 | Cực Quang (5) + My Will, Bright Spear | |
| Bôn Quang Lưu | 397 | Tụ Quang (4), Cực Quang (5), Nhật Hạ Trường Hà (5) | |
| Tam Tâm Hợp Hồn | 506 | Hợp Hồn (4, đã có), Hồn Tỏa (3), Phi Hồn (3), Tâm Âm (2, đã có) | hợp kích ba người |
| Lục Tý Thiên Cương Vương | 569 | Tá Lực (5), Six Great Flying Zombie + 36 Cổ phụ | |
| Vạn Ngã | 649 | Toàn Lực Dĩ Phó (3), Khổ Lực (4); về sau thêm Tẩy Hồn, Bạt Sơn (6) | bản sau dùng tiên Cổ |
| Huyễn Tinh Giáp | 667 | Tinh Quang + Bane Star, Star Shield… | thành phần chưa đủ |

## Người chơi đã chốt (2026-12-16)
- 101 chiêu cấp tiên: chỉ để trong Cẩm nang.
- 15 ứng viên: làm hết, thêm Cổ còn thiếu (Cổ lấy từ Cổ phổ, chỉ số tự đặt báo người chơi chốt).
- Chiêu hợp kích: làm thành chiêu tổ đội.
- 33 chiêu thiếu Cổ: tự chọn Cổ nguyên tác cùng lưu phái / công dụng, đánh dấu tự chế, gửi người chơi duyệt từng chiêu trước khi làm.

- Vạn Ngã: dùng bản đầu (Toàn Lực Dĩ Phó Cổ + Khổ Lực Cổ), không tiên Cổ.
- 12 chiêu không đánh: làm thành tính năng ngoài trận.
- Cổ chưa có tên Việt: Claude dịch tạm Hán Việt, người chơi duyệt trong bảng đề xuất.
- Chuyển của chiêu = chuyển cao nhất trong Cổ thành phần.

Bước tiếp: bảng đề xuất (Cổ thêm mới + chỉ số, Cổ chọn cho 33 chiêu, tính năng của 12 chiêu không đánh) để duyệt trước khi viết code.
