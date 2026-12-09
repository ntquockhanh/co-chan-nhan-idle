// TỰ SINH bởi tools/ngu-vuc-mask.mjs từ màu của tranh ban-do-ngu-vuc.jpg — không sửa tay, chạy lại công cụ khi đổi tranh.
// path: ranh giới vực (vùng bấm), toạ độ ảnh gốc 1536×1024. tint: lớp tô mép loang (ảnh trắng + độ trong) và khung đặt ảnh.
import type { RegionId } from "../data/regions";
import tint0 from "../assets/art/ngu-vuc/bac-nguyen.webp";
import tint1 from "../assets/art/ngu-vuc/tay-mac.webp";
import tint2 from "../assets/art/ngu-vuc/trung-chau.webp";
import tint3 from "../assets/art/ngu-vuc/dong-hai.webp";
import tint4 from "../assets/art/ngu-vuc/nam-cuong.webp";

export interface RegionShape { path: string; tint: { url: string; x: number; y: number; w: number; h: number } }

export const WORLD_SHAPES: Record<RegionId, RegionShape> = {
  "bac-nguyen": {
    path: "M507 119 L543 121 L585 133 L673 127 L817 129 L843 123 L921 125 L1011 119 L1059 129 L1111 133 L1163 147 L1227 157 L1243 163 L1263 181 L1269 193 L1267 203 L1259 209 L1229 219 L1139 243 L1045 287 L1015 287 L869 271 L723 267 L671 267 L559 279 L427 275 L337 241 L269 229 L261 217 L269 177 L295 159 L363 137 L417 129 L463 129 L505 121 Z",
    tint: { url: tint0, x: 238, y: 92, w: 1052, h: 222 },
  },
  "tay-mac": {
    path: "M67 219 L103 219 L141 229 L247 225 L271 233 L337 243 L397 265 L413 275 L427 297 L425 327 L443 357 L441 369 L431 385 L431 413 L411 449 L407 465 L411 527 L425 549 L423 563 L393 575 L333 619 L289 637 L243 649 L225 659 L187 665 L167 679 L149 685 L101 681 L43 695 L11 667 L3 665 L1 237 L45 223 L65 221 Z",
    tint: { url: tint1, x: 0, y: 192, w: 466, h: 526 },
  },
  "trung-chau": {
    path: "M671 269 L869 273 L1013 287 L1041 295 L1047 303 L1061 355 L1083 471 L1075 545 L1055 597 L1047 603 L1031 607 L839 621 L467 601 L409 589 L403 583 L403 577 L427 559 L427 549 L413 527 L409 465 L413 449 L431 419 L433 385 L445 363 L443 351 L427 327 L429 285 L441 277 L559 281 L669 271 Z",
    tint: { url: tint2, x: 384, y: 242, w: 726, h: 406 },
  },
  "dong-hai": {
    path: "M1337 193 L1361 193 L1393 201 L1419 201 L1463 223 L1511 233 L1535 233 L1535 805 L1479 841 L1463 867 L1453 875 L1445 875 L1387 837 L1301 793 L1179 695 L1099 643 L1069 617 L1061 603 L1063 583 L1079 535 L1085 471 L1063 355 L1051 313 L1051 293 L1063 281 L1139 245 L1275 205 L1335 195 Z",
    tint: { url: tint3, x: 1026, y: 166, w: 510, h: 730 },
  },
  "nam-cuong": {
    path: "M381 589 L401 589 L467 603 L839 623 L871 623 L1033 607 L1059 611 L1107 651 L1165 687 L1219 727 L1301 795 L1387 839 L1437 873 L1445 883 L1447 909 L1469 939 L1469 957 L1461 973 L1447 987 L1419 1001 L1391 1009 L1343 1009 L1329 1023 L1 1023 L1 773 L15 769 L25 759 L25 731 L37 705 L51 697 L101 683 L135 687 L157 685 L187 667 L225 661 L243 651 L277 643 L333 621 L371 593 L379 591 Z",
    tint: { url: tint4, x: 0, y: 564, w: 1494, h: 460 },
  },
};
