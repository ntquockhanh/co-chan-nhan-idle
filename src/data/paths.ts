// Danh sách lưu phái (đạo). Thêm lưu phái mới chỉ cần thêm vào đây.
export type PathId =
  | "luc" | "phong" | "thuy" | "viem" | "bang" | "kim" | "tho" | "moc"
  | "nguyet" | "tri" | "hon" | "no" | "luyen" | "tin" | "quang"
  | "am" | "mong" | "van"
  | "tru" | "huyet" | "cot" | "tinh" | "vu" | "nhan" | "loi" | "khi" | "kiem" | "bien" | "doc" | "vandao"
  | "anh" | "thau" | "binh" | "dao" | "thuc";

export interface PathDef {
  id: PathId;
  name: string;      // tên lưu phái
  material: string;  // tên tài nguyên tạm (placeholder, sẽ thay bằng vật phẩm thật)
  color: string;
}

export const PATHS: Record<PathId, PathDef> = {
  luc:    { id: "luc",    name: "Lực đạo",     material: "Lực đạo tinh thạch",   color: "#a0522d" },
  phong:  { id: "phong",  name: "Phong đạo",   material: "Phong đạo tinh thạch", color: "#3d7f78" },
  thuy:   { id: "thuy",   name: "Thủy đạo",    material: "Thủy đạo tinh thạch",  color: "#2f5f9a" },
  viem:   { id: "viem",   name: "Viêm đạo",    material: "Viêm đạo tinh thạch",  color: "#b8382a" },
  bang:   { id: "bang",   name: "Băng tuyết đạo", material: "Băng tuyết tinh thạch", color: "#4f86a0" },
  kim:    { id: "kim",    name: "Kim đạo",     material: "Kim đạo tinh thạch",   color: "#8f7224" },
  tho:    { id: "tho",    name: "Thổ đạo",     material: "Thổ đạo tinh thạch",   color: "#7a5a3a" },
  moc:    { id: "moc",    name: "Mộc đạo",     material: "Mộc đạo tinh thạch",   color: "#4f7a3a" },
  nguyet: { id: "nguyet", name: "Nguyệt đạo",  material: "Nguyệt đạo tinh thạch", color: "#5a62a8" },
  tri:    { id: "tri",    name: "Trí đạo",     material: "Trí đạo tinh thạch",   color: "#7b4fa8" },
  hon:    { id: "hon",    name: "Hồn đạo",     material: "Hồn đạo tinh thạch",   color: "#4a4f7a" },
  no:     { id: "no",     name: "Nô đạo",      material: "Nô đạo tinh thạch",    color: "#8a4a5f" },
  luyen:  { id: "luyen",  name: "Luyện đạo",   material: "Luyện đạo tinh thạch", color: "#b0652a" },
  tin:    { id: "tin",    name: "Tín đạo",     material: "Tín đạo tinh thạch",   color: "#3f7f9a" },
  quang:  { id: "quang",  name: "Quang đạo",   material: "Quang đạo tinh thạch", color: "#9a8226" },
  am:     { id: "am",     name: "Âm đạo",      material: "Âm đạo tinh thạch",    color: "#6a5d8c" },
  mong:   { id: "mong",   name: "Mộng đạo",    material: "Mộng đạo tinh thạch",  color: "#8a5f9e" },
  van:    { id: "van",    name: "Vân đạo",     material: "Vân đạo tinh thạch",   color: "#5f7f96" },
  tru:    { id: "tru",    name: "Trụ đạo",     material: "Trụ đạo tinh thạch",   color: "#7a6a4a" }, // thời gian
  huyet:  { id: "huyet",  name: "Huyết đạo",   material: "Huyết đạo tinh thạch", color: "#8e2b2b" },
  cot:    { id: "cot",    name: "Cốt đạo",     material: "Cốt đạo tinh thạch",   color: "#9a8f78" },
  tinh:   { id: "tinh",   name: "Tinh đạo",    material: "Tinh đạo tinh thạch",  color: "#46508a" }, // sao
  vu:     { id: "vu",     name: "Vũ đạo",      material: "Vũ đạo tinh thạch",    color: "#4b5d73" }, // không gian
  nhan:   { id: "nhan",   name: "Nhân đạo",    material: "Nhân đạo tinh thạch",  color: "#8a6a52" },
  loi:    { id: "loi",    name: "Lôi đạo",     material: "Lôi đạo tinh thạch",   color: "#4a6ab0" },
  khi:    { id: "khi",    name: "Khí đạo",     material: "Khí đạo tinh thạch",   color: "#6f8f8a" },
  kiem:   { id: "kiem",   name: "Kiếm đạo",    material: "Kiếm đạo tinh thạch",  color: "#5d6a72" },
  bien:   { id: "bien",   name: "Biến hóa đạo", material: "Biến hóa đạo tinh thạch", color: "#6b7d4a" },
  doc:    { id: "doc",    name: "Độc đạo",     material: "Độc đạo tinh thạch",   color: "#4f7a3a" },
  vandao: { id: "vandao", name: "Vận đạo",     material: "Vận đạo tinh thạch",   color: "#a07a2a" }, // khí vận
  // bổ sung theo Cổ phổ (wiki Cổ Tiên Lộ)
  anh:    { id: "anh",    name: "Ảnh đạo",     material: "Ảnh đạo tinh thạch",  color: "#4a4458" },
  thau:   { id: "thau",   name: "Thâu đạo",    material: "Thâu đạo tinh thạch", color: "#6b5a3a" },
  binh:   { id: "binh",   name: "Binh đạo",    material: "Binh đạo tinh thạch", color: "#7a6a5a" },
  dao:    { id: "dao",    name: "Đao đạo",     material: "Đao đạo tinh thạch",  color: "#9a4a3a" },
  thuc:   { id: "thuc",   name: "Thực đạo",    material: "Thực đạo tinh thạch", color: "#b07a2a" },
};

export const PATH_IDS = Object.keys(PATHS) as PathId[];
