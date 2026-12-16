/**
 * Ảnh bản đồ khu vực thám hiểm (1536×1024, không chữ). Vị trí các vùng lấy từ ExploreZone.pos.
 * Khu vực chưa có ảnh dùng sơ đồ SVG trong ExploreTab.
 */
import thanhMaoSon from "../assets/art/zones/thanh-mao-son.jpg";
import thuongDoi from "../assets/art/zones/thuong-doi.jpg";
import bacNguyen from "../assets/art/zones/bac-nguyen.jpg";
import dongHai from "../assets/art/zones/dong-hai.jpg";
import namCuong from "../assets/art/zones/nam-cuong.jpg";
import tamXoa from "../assets/art/zones/tam-xoa.jpg";
import tayMac from "../assets/art/zones/tay-mac.jpg";
import trungChau from "../assets/art/zones/trung-chau.jpg";
import thuongGiaThanh from "../assets/art/zones/thuong-gia-thanh.jpg";
import nghiaThien from "../assets/art/zones/nghia-thien.jpg";
import thietGiaThanh from "../assets/art/zones/thiet-gia-thanh.jpg";
import hoTien from "../assets/art/zones/ho-tien.jpg";
import vuongDinh from "../assets/art/zones/vuong-dinh.jpg";

export const ZONE_MAPS: Record<string, string> = {
  "thanh-mao-son": thanhMaoSon,
  "thuong-doi": thuongDoi,
  "bac-nguyen": bacNguyen,
  "dong-hai": dongHai,
  "nam-cuong": namCuong,
  "tam-xoa": tamXoa,
  "tay-mac": tayMac,
  "trung-chau": trungChau,
  "thuong-gia-thanh": thuongGiaThanh,
  "nghia-thien": nghiaThien,
  "thiet-gia-thanh": thietGiaThanh,
  "ho-tien": hoTien,
  "vuong-dinh": vuongDinh,
};
