/**
 * Danh sách Cổ chuyển 1–5 theo wiki Cổ Tiên Lộ (https://cotienlo.com/wiki/co.html), thu thập 2026-11-28.
 * Chỉ lấy tên Hán Việt, chuyển và lưu phái (phần lớn theo nguyên tác; vài Cổ có thể do game đó tự đặt — chưa đối chiếu hết).
 * KHÔNG lấy vai trò, chỉ số, kỹ năng, cách nhận… vì đó là thiết kế riêng của game Cổ Tiên Lộ.
 * Dùng để: (1) điền lưu phái cho Cổ trong Cổ phổ chưa rõ lưu phái, (2) bổ sung Cổ chưa có trong Cổ phổ.
 * Bổ sung 2026-12-06 từ bản đầy đủ (co-chi-tiet.tsv): 21 Cổ Ngự… phân bậc và Thâu Thiên Thủ Cổ (thiết kế riêng của game đó).
 * Dòng: chuyển|tên|lưu phái (id PathId, cách nhau bằng dấu phẩy; trống = không lưu phái).
 */
import type { PathId } from "./paths";

const RAW = `
1|Ẩn Thạch Cổ|tho
1|Bạch Thỉ Cổ|luc
1|Bạo Trứng Cổ|viem
1|Bồi Huyết Cổ|huyet
1|Cảnh Chung Cổ|am
1|Cân Lực Cổ|luc
1|Cổ Âm Cổ|am
1|Cốt Thương Cổ|cot
1|Cốt Trúc Cổ|cot
1|Đan Khiếu Hỏa Thán Cổ|viem
1|Đằng Bài Cổ|binh
1|Điện Lực Cổ|loi
1|Độc Hoa Cổ|doc
1|Đồng Bì Cổ|kim
1|Giáp Diệp Cổ|moc
1|Hàn Châm Cổ|bang
1|Hắc Thỉ Cổ|luc
1|Hấp Khí Cổ|khi
1|Hỏa Du Cổ|viem
1|Hoa Thỉ Cổ|luc
1|Hỏa Y Cổ|viem
1|Hoàng Lạc Thiên Ngưu Cổ|luc
1|Hồng Châm Hạt Cổ|doc
1|Hùng Lực Cổ|luc
1|Huyết Côi Cổ|huyet
1|Khê Lưu Cổ|thuy
1|Khí Đạn Cổ|khi
1|Khinh Thân Cổ|phong
1|Khinh Thủ Cổ|thau
1|Kiếm Hào Cổ|kiem
1|Liêm Đao Cổ|dao
1|Linh Tiên Cổ|moc
1|Long Hoàn Khúc Khúc Cổ|anh
1|Luyện Huyết Cổ|huyet
1|Lưu Tinh Cổ|tinh
1|Man Lực Thiên Ngưu Cổ|luc
1|Mộc Thích Cổ|moc
1|Nặc Tức Cổ|anh
1|Nê Cổ|tho
1|Ngân Thạch Cổ|kim
1|Ngọc Bì Cổ|tho
1|Nguyên Tuyền Cổ|thuy
1|Nguyệt Quang Ba Sơn Hổ Cổ|nguyet,moc
1|Nguyệt Quang Cổ|nguyet,quang
1|Ngự Hầu Cổ|no
1|Ngự Khuyển Cổ|no
1|Ngư Lân Cổ|bien
1|Ngự Lộc Cổ|no
1|Ngự Trư Cổ|no
1|Ngự Ưng Cổ|no
1|Ngưng Nguyên Cổ|
1|Nhất Khí Kim Quang Trùng|kim
1|Nhất Tinh Bán Điểm Cổ|tinh
1|Niệm Tiễn Cổ|tri
1|Phạn Đại Thảo Cổ|moc
1|Phấn Thỉ Cổ|luc
1|Quả Phụ Chu Cổ|doc
1|Sinh Cơ Diệp|moc
1|Sinh Tức Thảo Cổ|moc
1|Thạch Bì Cổ|tho
1|Thanh Đồng Xá Lợi Cổ|nhan
1|Thanh Lộ Cổ|moc
1|Thanh Phong Luân Cổ|phong
1|Thanh Ti Cổ|bien
1|Thảo Nhân Cổ|moc
1|Thiểm Quang Cổ|quang
1|Thiết Bì Cổ|kim
1|Thiết Bổng Cổ|binh
1|Thính Phong Cổ|phong
1|Thốn Âm Cổ|tru
1|Thú Bì Cổ|bien
1|Thủy Quang Cổ|thuy,quang
1|Thủy Tiễn Cổ|thuy
1|Thư Trùng|tri
1|Tiểu Hồn Cổ|hon
1|Tiểu Quang Cổ|quang
1|Tiểu Sinh Cơ Thảo|moc
1|Tịnh Thủy Cổ|thuy
1|Tinh Tiễn Cốt Cổ|tinh
1|Tinh Tiêu Cổ|tinh
1|Toàn Phong Cổ|phong
1|Trường Tức Cổ|
1|Tuần Nguyên Cổ|
1|Tửu Nang Hoa Cổ|moc
1|Tửu Trùng|thuc
1|Vân Vụ Cổ|van
1|Xú Thí Cổ|doc
1|Xú Thí Phì Trùng|doc
2|A Thỉ Cổ|doc,moc
2|Ái Sinh Ly Cổ|doc
2|Ảnh Hoàn Cổ|anh
2|Ảnh Nhận Cổ|anh
2|Ảnh Tập Cổ|anh
2|Ảnh Thương Cổ|anh
2|Âm Lãng Cổ|am
2|Ẩn Lân Cổ|bien
2|Bạch Ngọc Cổ|tho
2|Bán Thạch Cổ|tho
2|Băng Đao Cổ|bang
2|Băng Ngọc Dực Cổ|viem
2|Băng Trùy Cổ|bang
2|Bì Tiên Cổ|binh
2|Bích Phong Luân Cổ|phong
2|Bối Giáp Cổ|bien
2|Chỉ Hạc Cổ|tin
2|Chiếu Ảnh Cổ|tin
2|Cuồng Phong Cổ|phong
2|Cường Thủ Cổ|thau
2|Cửu Diệp Sinh Cơ Thảo|moc
2|Diệp Dực Cổ|moc
2|Du Cương Cổ|bien
2|Đại Đỗ Oa|thuc
2|Đại Hồn Trùng Cổ|hon
2|Đảm Thạch Cổ|no
2|Đằng Tiên Cổ|moc
2|Địa Thính Nhục Nhĩ Thảo|tin
2|Điện Lưu Cổ|loi
2|Điện Mâu Cổ|loi
2|Điện Tương Cổ|loi
2|Điệp Dực Cổ|quang
2|Đình Dực Cổ|thuy
2|Đoản Đao Cổ|dao
2|Độc Châm Cổ|doc
2|Độc Khuẩn Cổ|doc
2|Độc Vụ Cổ|doc
2|Động Vân Tác Cổ|van
2|Hạt Tử Thỉ Cổ|doc
2|Hắc Tông Cổ|bien
2|Hậu Thổ Thể Cổ|tho
2|Hoa Bao Cổ|moc
2|Hỏa Lô Cổ|viem
2|Hùng Hào Cổ|luc
2|Huyết Khí Cổ|huyet
2|Huyết Tế Nguyên Cổ|huyet
2|Huyết Tiễn Cổ|huyet
2|Khí Thuẫn Cổ|khi
2|Khiên Mạn Cổ|moc
2|Khôi Lỗi Cổ|binh
2|Khổng Tuyên Thảo Cổ|moc
2|Kiếm Tuyến Cổ|kiem
2|Kim Châm Cổ|kim
2|Kim Phượng Dực Cổ|viem
2|Lạc Thạch Cổ|tho
2|Lại Thổ Cáp Mô|tho
2|Lân Giáp Cổ|bien
2|Linh Đang Cổ|am
2|Loa Toàn Cốt Thương Cổ|cot
2|Lôi Thuẫn Cổ|loi
2|Luân Lãng Cổ|thuy
2|Lưu Tinh Chùy Cổ|binh
2|Miên Tức Cổ|
2|Ngạc Lực Cổ|luc
2|Nguyệt Mang Cổ|nguyet,quang
2|Nguyệt Ngân Cổ|nguyet
2|Nguyệt Nghê Thường Cổ|nguyet
2|Nguyệt Toàn Cổ|nguyet
2|Ngự Hùng Cổ|no
2|Nhị Tinh Huy Ánh Cổ|tinh
2|Niệm Châm Cổ|tri
2|Phiêu Thân Cổ|phong
2|Quá Kiên Cổ|luc
2|Quang Âm Cổ|tru
2|Quảng Nguyên Cổ|
2|Quỷ Hỏa Cổ|hon,viem
2|Sinh Thiết Cổ|kim
2|Song Khiếu Hỏa Lô Cổ|viem
2|Sương Giáng Cổ|bang
2|Tam Bộ Phương Thảo Cổ|moc
2|Tật Quỷ Vân Cổ|van
2|Thanh Độn Cổ|am
2|Thanh Nhiệt Cổ|doc
2|Thập Cân Chi Lực Cổ|luc
2|Thâu Tập Cổ|thau
2|Thệ Thủy Cổ|tru
2|Thi Khí Cổ|khi
2|Thiền Dực Cổ|tho
2|Thổ Đôi Cổ|tho
2|Thủy Toản Cổ|thuy
2|Thủy Tráo Cổ|thuy
2|Thủy Xác Cổ|thuy
2|Tiêu Lôi Thổ Đậu Cổ|tho,loi
2|Tinh Tiễn Cổ|tinh
2|Toàn Chủng Cổ|phong
2|Toan Thủy Cổ|thuy,doc
2|Tông Hùng Bản Lực Cổ|luc
2|Tráng Huyết Cổ|huyet
2|Tuyền Nguyên Cổ|
2|Tứ Vị Tửu Trùng|thuc
2|U Ảnh Tùy Hành Cổ|anh
2|Xà Tín Cổ|tin
2|Xan Phong Cổ|phong
2|Xích Thiết Xá Lợi Cổ|nhan
3|Ảnh Dưỡng Cổ|anh
3|Ảnh Phệ Cổ|anh
3|Âm Dương Lưỡng Vân Cổ|van
3|Bách Thú Hóa Hình Cổ|luc
3|Bạch Tượng Nguyên Lực Cổ|luc
3|Bàn Thạch Thể Cổ|tho
3|Bạo Nhiên Cổ|viem
3|Băng Bạo Cổ|bang
3|Băng Cơ Cổ|bang
3|Băng Dực Cổ|bang
3|Băng Hồn Cổ|bang
3|Băng Nhận Cổ|bang
3|Băng Tinh Cổ|bang
3|Bất Tử Thảo Cổ|moc
3|Bức Dực Cổ|huyet
3|Cầm Cổ|am
3|Cấm Niệm Cổ|tri
3|Chiến Niệm Cổ|tri
3|Chủng Tử Cổ|moc
3|Cóc Bối Sơn Cổ|tho
3|Cốt Dực Cổ|cot
3|Cốt Thứ Cổ|cot
3|Cuồng Châm Phong Cổ|phong
3|Cứ Xỉ Kim Ngô|kim
3|Cương Tông Cổ|bien
3|Dung Nham Tạc Liệt Cổ|viem
3|Đại Lực A Thỉ Cổ|luc,doc
3|Đảm Thức Cổ|no
3|Đan Hỏa Cổ|viem
3|Đao Khí Cổ|dao
3|Đạo Lực Cổ|thau
3|Đao Quang Cổ|dao
3|Đao Sí Huyết Bức Cổ|huyet
3|Đâu Suất Hoa|moc
3|Điện Nhãn Cổ|loi
3|Độc Hạt Cổ|doc
3|Độc Thệ Cổ|tin
3|Đồng Chùy Cổ|binh
3|Hạc Dực Cổ|quang
3|Hàn Ngư Cổ|bang
3|Hào Đoạt Cổ|thau
3|Hắc Mãng Triền Lực Cổ|luc
3|Hóa Khí Cổ|khi
3|Hoãn Bộ Cổ|tru
3|Hoàn Thời Cổ|tru
3|Hoàng Đồng Thiềm|tho
3|Hoàng Kim Nguyệt Cổ|nguyet
3|Hoành Trùng Cổ|phong
3|Hổ Độc Cổ|doc
3|Hồn Liên Cổ|hon
3|Huyễn Ảnh Nguyệt Cổ|nguyet
3|Huyết Nguyệt Cổ|huyet,nguyet
3|Huyết Tẩu Cổ|huyet
3|Huyết Trái Cổ|huyet
3|Khí Bạo Cổ|khi
3|Khí Hải Cổ|khi
3|Khoách Âm Cổ|am
3|Khô Nguyên Cổ|moc
3|Kiếm Ảnh Cổ|kiem
3|Kiếm Tâm Cổ|kiem
3|Kiếm Thuẫn Cổ|kiem
3|Kim Bối Lang Bì Cổ|bien
3|Kim Cốt Cổ|kim
3|Kim Cương Cổ|kim
3|Kim Quang Độn Cổ|kim
3|Kim Tằm Cổ|kim
3|Kinh Cức Cổ|moc
3|Lam Điểu Băng Quan Cổ|bang
3|Lang Hành Cổ|phong
3|Lang Hồn Cổ|no
3|Lang Trảo Cổ|bien
3|Lặc Cốt Thuẫn Cổ|cot
3|Liễm Tức Cổ|moc
3|Liệt Đao Cổ|dao
3|Liệu Quang Cổ|quang
3|Linh Quang Nhất Hiện Cổ|quang
3|Loa Toàn Thủy Tiễn Cổ|thuy
3|Long Quyển Cổ|phong
3|Lôi Dực Cổ|loi
3|Lôi Khiếu Cổ|loi
3|Lôi Vân Cổ|van
3|Lực Khí Cổ|luc
3|Lưu Ảnh Tồn Thanh Cổ|tin
3|Mã Đao Cổ|dao
3|Mắt Lửa Cổ|viem
3|Mộc Mị Cổ|moc
3|Mục Kích Cổ|hon
3|Nghịch Huyết Cổ|huyet
3|Ngọc Cốt Cổ|cot
3|Nguyệt Bộ Cổ|nguyet
3|Nguyệt Độc Cổ|nguyet,doc
3|Nguyệt Hoa Cổ|nguyet
3|Nguyệt Thủ Đao Cổ|nguyet
3|Ngưu Xung Cổ|bien
3|Nhất Quân Chi Lực Cổ|luc
3|Nhục Bạch Cốt Cổ|cot
3|Niệm Thứ Cổ|tri
3|Ốc Sên Lam Điền Cổ|
3|Phần Thân Cổ|viem
3|Phi Cốt Thuẫn Cổ|cot
3|Phi Hồn Cổ|hon
3|Phi Kiếm Truyền Thư Cổ|kiem
3|Phương Thiên Kích Cổ|binh
3|Quá Đức Khứ|tru
3|Quang Hồng Cổ|quang
3|Quang Mang Cổ|quang
3|Quang Sách Cổ|quang
3|Quỷ Khiếu Cổ|hon
3|Quỷ Quái Y Cổ|hon
3|Quy Thủ Cổ|bien
3|Quỷ Viêm Cổ|hon
3|Sinh Sinh Bất Tức Cổ|moc
3|Súc Lực Cổ|luc
3|Sương Lâm Nguyệt Cổ|nguyet,bang
3|Sương Tức Cổ|bang
3|Sương Yêu Cổ|bang
3|Sưu Hồn Cổ|hon
3|Tạc Lôi Cổ|loi
3|Tam Khiếu Hỏa Ốc Cổ|viem
3|Tam Trảo Thủy Long Cổ|thuy
3|Tấn Ảnh Cổ|anh
3|Thạch Khiếu Cổ|tho
3|Thạch Quy Trợ Lực Cổ|luc
3|Thanh Đằng Cổ|moc
3|Thanh Ngưu Lao Lực Cổ|luc
3|Thâm Uyên Nguyên Hải Cổ|thuy
3|Thất Hương Tửu Trùng|thuc
3|Thâu Ảnh Bộ Cổ|thau
3|Thâu Mệnh Cổ|thau
3|Thâu Tâm Cổ|thau
3|Thiểm Kiếm Cổ|kiem
3|Thiên Bồng Cổ|tho
3|Thiên Nguyên Bảo Liên|
3|Thiết Cốt Cổ|cot
3|Thiết Thủ Cổ|kim
3|Thổ Tường Cổ|tho
3|Thời Lưu Cổ|tru
3|Thủ Nhận Cổ|dao
3|Thủy Lao Cổ|thuy
3|Thủy Lung Cổ|thuy
3|Thủy Tích Cổ|thuy
3|Thực Kim Phi Nghĩ Cổ|thuc
3|Tích Hôi Cổ|viem
3|Tiêu Cổ|am
3|Tiêu Lôi Thổ Đậu mẫu Cổ|tho,loi
3|Tinh Huỳnh Cổ|tinh
3|Tinh Lạc Cổ|tinh
3|Toàn Lực Ứng Phó Cổ|luc
3|Trì Mã Tuấn Lực Cổ|luc
3|Triền Hồn Cổ|hon
3|Trực Chàng Cổ|luc
3|Tu Cốt Dực Cổ|cot
3|Tụ Phong Cổ|phong
3|Tuế Nguyệt Cổ|tru
3|Tùng Châm Cổ|moc
3|Tùy Kiếm Cổ|kiem
3|Tuyết Cầu Cổ|bang
3|Tuyết Nữ Cổ|bang
3|Tự Lực Canh Sinh Cổ|luc
3|Tư Tự Như Điện Cổ|loi
3|U Ảnh Trảm Cổ|anh
3|Ưng Dực Cổ|bien
3|Vân Phách Cổ|van
3|Viêm Dực Cổ|viem
3|Viêm Tâm Cổ|viem
3|Viêm Trụ Cổ|viem
3|Vụ Tước Cổ|thuy
3|Xuân Vũ Cổ|moc,van
4|Ảnh Độn Cổ|anh
4|Ảnh Sát Cổ|anh
4|Ảnh Thế Cổ|anh
4|Ẩn Tin Cổ|tin
4|Ẩu Tâm Anh Khấp Cổ|am
4|Bạo Khí Cổ|khi
4|Bi Ca Cổ|am
4|Binh Giáp Cổ|binh
4|Bộ Khoái Cổ|nhan
4|Bộc Quang Cổ|quang
4|Cẩu Đảm Bao Hải Cổ|no
4|Chiến Ý Cổ|tri
4|Chính Khí Cổ|nhan
4|Cổ Đồng Bì Cổ|kim
4|Cốt Lao Cổ|cot
4|Cốt Mâu Cổ|cot
4|Cuồng Bạo Cổ|luc
4|Cự Linh Tâm Cổ|luc
4|Cự Linh Thân Cổ|luc
4|Cự Linh Ý Cổ|luc
4|Cửu Nhãn Tửu Trùng|thuc
4|Diệu Thủ Cổ|thau
4|Du Long Cổ|viem
4|Dược Thiện Cổ|thuc
4|Đa Trọng Kiếm Ảnh Cổ|kiem
4|Đại Phu Cổ|nhan
4|Đại Vị Vương Cổ|thuc
4|Đan Đao Cổ|dao
4|Đao Phong Cổ|dao
4|Đằng Trảo Cổ|moc
4|Đằng Vân Cổ|van
4|Địa Chấn Cổ|tho
4|Điện Võng Cổ|loi
4|Điện Xỉ Sát Nhân Ngô|loi
4|Điệp Ảnh Cổ|kiem
4|Định Thân Cổ|tru
4|Độc Vân Cổ|doc
4|Độc Vụ Độn Cổ|doc
4|Đông Song Cổ|tin
4|Giao Lân Cổ|bien
4|Hạc Trạch Cổ|thuy
4|Hàn Băng Tiễn Cổ|bang
4|Hạo Châu Cổ|tri
4|Hỏa Long Cổ|viem
4|Hỏa Nhân Cổ|viem
4|Hoàng Kim Xá Lợi Cổ|nhan
4|Hoành Trùng Trực Xung Cổ|luc
4|Hổ Bì Cổ|bien
4|Hổ Hống Cổ|bien
4|Hổ Nha Cổ|bien
4|Hổ Trảo Cổ|bien
4|Hổ Vĩ Cổ|bien
4|Hồi Âm Bích Cổ|am
4|Hồn Âm Cổ|am
4|Hồn Bạo Cổ|hon
4|Hồng Biến Cổ|kim
4|Hồng Diệu Cổ|quang
4|Hợp Hồn Cổ|hon
4|Huyết Cuồng Cổ|huyet
4|Huyết Lô Cổ|huyet
4|Huyết Ngưng Cổ|huyet
4|Huyết Phệ Cổ|huyet
4|Khí Độn Cổ|khi
4|Khí Giáp Cổ|khi
4|Khí Lao Cổ|khi
4|Khiêu Cương Cổ|cot
4|Khổ Lực Cổ|luc
4|Kiếm Khí Cổ|kiem
4|Kiếm Lao Cổ|kiem
4|Kim Chung Tráo Cổ|kim
4|Kim Long Cổ|kim
4|Kim Lũ Y Cổ|kim
4|Kim Phong Tống Sảng Cổ|phong
4|Kim Thiền Thoát Xác Cổ|thau
4|Lam Diệu Cổ|quang
4|Lang Bôn Cổ|no
4|Lang Cố Cổ|no
4|Lang Hào Cổ|no
4|Lang Thôn Cổ|no
4|Lãng Tích Cổ|thuy
4|Lang Yên Cổ|no
4|Liệt Phong Cổ|phong
4|Long Hành Hổ Bộ Cổ|luc
4|Long Tượng Cự Lực Cổ|luc
4|Lôi Võng Cổ|loi
4|Lục Diệu Cổ|quang
4|Lưu Sa Cổ|tho
4|Ma Mộc Cổ|moc
4|Mật Tín Đoạn Mệnh Cổ|tin
4|Mê Tâm Cổ|tri
4|Ngạnh Khí Cổ|khi
4|Ngân Thương Cổ|binh
4|Nguyệt Ảnh Cổ|nguyet
4|Nguyệt Lộ Cổ|nguyet
4|Nguyệt Luân Cổ|nguyet
4|Ngưng Thời Cổ|tru
4|Nham Giáp Cổ|tho
4|Nham Thứ Cổ|tho
4|Nhân Hải Độn Cổ|nhan
4|Nhân Nghĩa Cổ|nhan
4|Nhân Tâm Cổ|nhan
4|Nhất Xúc Nhi Tựu Cổ|tru
4|Nhuệ Ý Cổ|binh
4|Phấn Chiến Cổ|huyet
4|Phệ Thực Cổ|thuc
4|Phi Đao Truy Ảnh Cổ|dao
4|Phí Lực Cổ|luc
4|Phong Khí Cổ|phong
4|Phong Nhận Cổ|phong
4|Quán Lực Cổ|luc
4|Quang Âm Như Thoa Cổ|tru
4|Quang Hợp Cổ|quang
4|Quỷ Diễm Cổ|hon
4|Quỷ Khí Cổ|hon
4|Quỷ Kiểm Cổ|hon
4|Song Câu Cổ|binh
4|Sương Thổ Cổ|bang
4|Sương Tiễn Cổ|bang
4|Thảo Mộc Giai Binh Cổ|moc
4|Thần Hồn Cổ|hon
4|Thần Thanh Cổ|tri
4|Thâu Bộ Cổ|thau
4|Thiên Nguyên Bảo Quân Liên|
4|Thiên Thanh Lang Bì Cổ|bien
4|Thiết Kỵ Cổ|binh
4|Thiết Tỏa Cổ|binh
4|Thôn Độc Oa|doc
4|Thôn Hỏa Cổ|viem
4|Thông Tín Cổ|tin
4|Thú Huyết Cuồng Cổ|no
4|Thú Tâm Tương Thông Cổ|no
4|Thủy Bộc Cổ|thuy
4|Thủy Độn Cổ|thuy
4|Thủy Mạc Thiên Hoa Cổ|thuy
4|Thủy Tượng Cổ|thuy
4|Tín Hỏa Cổ|tin
4|Tinh Kính Cổ|tinh
4|Tinh Mang Cổ|tinh
4|Tinh Thiết Cốt Cổ|cot
4|Tinh Tín Cổ|tinh
4|Tinh Tỏa Cổ|tinh
4|Tỉnh Vân Cổ|van
4|Trạm Thời Cổ|tru
4|Truy Phong Cổ|phong
4|Truy Yên Cổ|viem
4|Tụ Quang Cổ|quang
4|Tuế Hàn Cổ|tru
4|Túy Bộ Cổ|thuc
4|Túy Hương Cổ|thuc
4|Tuyết Tẩy Cổ|bang
4|Tứ Khiếu Hỏa Lâu Cổ|viem
4|Tứ Tinh Lập Phương Cổ|tinh
4|Tượng Nha Bạch Giáp Cổ|bien
4|Ưng Dương Cổ|phong
4|Vân Lao Cổ|van
4|Vân Thường Cổ|van
4|Viêm Đồng Cổ|viem
4|Xả Thân Cổ|nhan
4|Ý Động Thân Tùy Cổ|tri
4|Ý Niệm Kiếm Cổ|tri
4|Yến Sí Cổ|phong
5|Ảnh Trảm Cổ|anh
5|Bá Đao Cổ|dao
5|Bách Nhân Cổ|nhan
5|Bách Quỷ Dạ Hành Cổ|hon
5|Bàn Sơn Giáp Cổ|tho
5|Bảo Nguyệt Quang Vương Cổ|nguyet
5|Bất Phôi Cương Tông Cổ|tho
5|Bích Không Cổ|doc
5|Bối Thủy Nhất Chiến Cổ|thuy
5|Cao Chiêm Viễn Chúc Cổ|tho
5|Chiến Cốt Xa Luân Cổ|cot
5|Đệ Nhị Không Khiếu Cổ|
5|Điểm Kim Cổ|kim
5|Điệp Tín Cổ|tin
5|Độc Chướng Cổ|doc
5|Độn Địa Cổ|tho
5|Hỏa Diễm Phi Phong Cổ|viem
5|Hỏa Giao Cổ|viem
5|Hỏa Mạo Tam Trượng Cổ|viem
5|Hỏa Quang Chúc Thiên Cổ|quang
5|Huyết Hà Mãng|huyet
5|Huyết Hải Lô Cổ|huyet
5|Huyết Thủ Ấn Cổ|huyet
5|Kích Đột Cổ|thuy
5|Kiếm Hồng Cổ|kiem
5|Liệu Nguyên Hỏa Cổ|viem
5|Linh Đào Cổ|moc
5|Long Lực Cổ|luc
5|Lôi Chùy Cổ|loi
5|Mãn Nguyệt Cổ|nguyet
5|Mạn Thiên Phi Tuyết Cổ|bang
5|Mang Thứ Tại Bối Cổ|tho
5|Ngũ Khiếu Hỏa Tháp Cổ|viem
5|Nhiếp Tâm Cổ|tri
5|Phi Yên Cổ|thuc
5|Phong Hổ Vân Long Cổ|phong
5|Quần Lực Cổ|luc
5|Sưu Tỏa Cổ|kim
5|Tam Canh Cổ|tru
5|Thảo Quần Cổ|moc
5|Thần Niệm Cổ|tri
5|Thâu Thiên Cổ|thau
5|Thiên Niên Mộc Mị Cổ|moc
5|Thổ Bá Vương Cổ|tho
5|Thôn Thực Cổ|thuc
5|Thương Lãng Cổ|thuy
5|Tinh Hà Cổ|tinh
5|Toái Phong Cổ|phong
5|Tử Tinh Xá Lợi Cổ|nhan
5|Tử Yên Thiền|viem
5|Vạn Mộc Cổ|moc
5|Xuân Quang Vô Hạn Cổ|quang
5|Y Sư Cổ|nhan
2|Ngự Khuyển Cổ (Nhị)|no
2|Ngự Lang Cổ (Nhị)|no
2|Ngự Thiềm Cổ (Nhị)|no
3|Ngự Bức Cổ (Tam)|no
3|Ngự Giáp Cổ (Tam)|no
3|Ngự Hùng Cổ (Tam)|no
3|Ngự Hầu Cổ (Tam)|no
3|Ngự Lang Cổ (Tam)|no
3|Ngự Ngạc Cổ (Tam)|no
3|Ngự Trư Cổ (Tam)|no
3|Ngự Tê Cổ (Tam)|no
3|Ngự Xà Cổ (Tam)|no
3|Ngự Ưng Cổ (Tam)|no
4|Ngự Hồ Cổ (Tứ)|no
4|Ngự Lang Cổ (Tứ)|no
4|Ngự Lân Cổ (Tứ)|no
4|Ngự Lộc Cổ (Tứ)|no
4|Ngự Nha Cổ (Tứ)|no
4|Ngự Sư Cổ (Tứ)|no
4|Ngự Thử Cổ (Tứ)|no
4|Thâu Thiên Thủ Cổ|thau
5|Ngự Lang Cổ (Ngũ)|no
`;

export interface CtlGu { rank: 1 | 2 | 3 | 4 | 5; name: string; paths: PathId[] }

export const CTL_GU: CtlGu[] = RAW.trim().split("\n").map((l) => {
  const [r, name, ps] = l.split("|");
  return { rank: Number(r) as CtlGu["rank"], name, paths: (ps ? ps.split(",") : []) as PathId[] };
});

/** Khoá so khớp tên: chữ thường, bỏ đuôi "cổ" */
export const guNameKey = (n: string) => n.toLowerCase().trim().replace(/\s+cổ$/, "");
