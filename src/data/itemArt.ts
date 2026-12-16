/**
 * Kho ảnh Vật phẩm & Vật liệu nội bộ (thủy mặc / công bút, không chữ, không bàn tay, nền trong suốt).
 * Phủ 100% vật phẩm trong Túi đồ, Chợ, Thương đoàn, Đấu giá, Nhà và Vật liệu phổ.
 */
const RAW = import.meta.glob("../assets/art/items/*.png", { eager: true, import: "default" }) as Record<string, string>;

const BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(RAW).map(([p, url]) => [p.split("/").pop()!.replace(/\.png$/, ""), url]),
);

const ITEM_EXACT: Record<string, string> = {
  "nguyet-lan": "nguyet-lan",
  "ruou-gao": "ruou-gao",
  "kho-tuu": "ruou-gao",
  "hong-mau-tuu": "ruou-gao",
  "mat-tuu": "hau-nhi-tuu",
  "bach-coc-dich": "ruou-gao",
  "hau-nhi-tuu": "hau-nhi-tuu",
  "ngoc-thach": "ngoc-thach",
  "sinh-co-diep": "sinh-co-diep",
  "tieu-loi-tho-dau": "tieu-loi-tho-dau",
  "thit-heo": "thit-thu",
  "thit-thu": "thit-thu",
  "sua": "nuoc-suoi",
  "nuoc-suoi": "nuoc-suoi",
  "tre-ten": "mat-herb",
  "dat-vang": "mat-soil",
  "ca-suoi": "mat-fish",
  "hai-san": "mat-fish",
  "mat-ong": "mat-fruit",
  "qua-dai": "mat-fruit",
  "cha-la": "mat-fruit",
  "gao": "mat-fruit",
  "nam-rung": "mat-mushroom",
  "mat-dien-lang": "mat-soul",
  "mat-dung-dien-lang": "mat-soul",
};

/** Ảnh cho mọi vật phẩm (item) */
export function itemArtOf(id: string): string {
  if (ITEM_EXACT[id] && BY_NAME[ITEM_EXACT[id]]) return BY_NAME[ITEM_EXACT[id]];
  if (id.startsWith("bi-phap-")) return BY_NAME["bi-phap"];
  if (id.startsWith("chan-truyen-")) return BY_NAME["chan-truyen"];
  if (id.startsWith("mong-canh-")) return BY_NAME["mong-canh"];
  if (id.startsWith("ct-")) return BY_NAME["chieu-thu"];
  return materialArtOf(id);
}

/** Ảnh cho mọi vật liệu (mat) theo chủng loại */
export function materialArtOf(id: string): string {
  const s = id.toLowerCase();
  if (/jade|ngoc/.test(s)) return BY_NAME["ngoc-thach"];
  if (/wine|tuu|liquor|alcohol/.test(s)) return BY_NAME["ruou-gao"];
  if (/thunder|lightning|loi|electric|eel/.test(s)) return BY_NAME["mat-thunder"];
  if (/ice|frost|snow|bang|tuyet/.test(s)) return BY_NAME["mat-ice"];
  if (/mushroom|moss|nam|dai/.test(s)) return BY_NAME["mat-mushroom"];
  if (/grass|bamboo|flower|root|wood|leaf|tree|herb|thao|truc|hoa|orchid|ginseng|date|tao/.test(s)) return BY_NAME["mat-herb"];
  if (/shell|coral|fish|crab|mucus|sea|ca-|oc|san-ho|cua/.test(s)) return BY_NAME["mat-fish"];
  if (/water|spring|liquid|milk|thuy|suoi|sua/.test(s)) return BY_NAME["nuoc-suoi"];
  if (/mud|sand|soil|earth|clay|ne-|sa-|tho|dat/.test(s)) return BY_NAME["mat-soil"];
  if (/skin|fur|hair|feather|wing|pelt|nest|da-|long-|canh-/.test(s)) return BY_NAME["mat-pelt"];
  if (/bone|skull|fang|claw|horn|antler|nanh|vuot|xuong|sung|cot/.test(s)) return BY_NAME["mat-fang"];
  if (/poison|venom|scale|scorpion|toad|doc|vay-|hat|thiem/.test(s)) return BY_NAME["mat-poison"];
  if (/flesh|meat|blood|thit|mau|huyet/.test(s)) return BY_NAME["thit-thu"];
  if (/soul|eye|gall|egg|hon|mat-|trung/.test(s)) return BY_NAME["mat-soul"];
  if (/copper|iron|gold|silver|ore|stone|rock|metal|charcoal|dong|sat|thach|quang|thiet/.test(s)) return BY_NAME["mat-ore"];
  if (/honey|berry|fruit|rice|qua|gao/.test(s)) return BY_NAME["mat-fruit"];
  return BY_NAME["mat-ore"];
}
