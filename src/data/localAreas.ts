/**
 * Khu vực lân cận theo phe: mỗi phe có các thế lực xung quanh khác nhau (bám nguyên tác, bổ sung dần).
 * Hiện có: Thanh Mao Sơn — Cổ Nguyệt gia (lưng chừng núi), Hùng gia (tiền sơn), Bạch gia (thác nước sau núi).
 */
export interface LocalArea {
  id: string;
  name: string;
  desc: string;
  factions: string[];
  /** Chợ: vật phẩm và Cổ bán được (giá Cổ = nguyên thạch) */
  shop: { items: string[]; gu: { id: string; price: number }[] };
  /** Thức ăn tìm được khi thám hiểm (trọng số) */
  forage: Record<string, number>;
  /** Cổ hoang có thể gặp khi thám hiểm */
  wildGu: string[];
}

export const LOCAL_AREAS: LocalArea[] = [
  {
    id: "thanh-mao-son", name: "Thanh Mao Sơn",
    desc: "Ba gia tộc cùng núi: Cổ Nguyệt gia ở lưng chừng núi, Hùng gia ở tiền sơn, Bạch gia ở thác nước sau núi.",
    factions: ["co-nguyet", "hung", "bach"],
    shop: {
      items: ["nguyet-lan", "tre-ten", "ruou-gao", "thit-heo", "thit-thu", "nuoc-suoi", "sua", "ngoc-thach", "hau-nhi-tuu", "kho-tuu", "hong-mau-tuu", "mat-tuu", "bach-coc-dich", "sinh-co-diep"],
      gu: [
        { id: "little-light-gu", price: 30 }, { id: "white-boar-gu", price: 60 }, { id: "black-boar-gu", price: 60 },
        { id: "beast-skin-gu", price: 40 }, { id: "jade-skin-gu", price: 90 },
        { id: "nine-leaf-vitality-grass", price: 150 },
        { id: "earth-communication-ear-grass", price: 450 }, // Game: nguyên tác lấy trong động truyền thừa, không bán
      ],
    },
    forage: { "nguyet-lan": 4, "thit-thu": 3, "nuoc-suoi": 2, "tre-ten": 2, "sua": 1, "ruou-gao": 1 },
    wildGu: ["liquor-worm", "little-light-gu", "beast-skin-gu"],
  },
];

/** Khu vực mặc định cho phe chưa có dữ liệu riêng */
export const DEFAULT_AREA: LocalArea = {
  id: "mac-dinh", name: "Vùng lân cận",
  desc: "Các thế lực xung quanh phe này sẽ được bổ sung theo nguyên tác.",
  factions: [],
  shop: {
    items: ["thit-thu", "tre-ten", "nuoc-suoi", "nguyet-lan", "ruou-gao", "thit-heo", "sua", "ngoc-thach", "sinh-co-diep"],
    gu: [{ id: "beast-skin-gu", price: 40 }, { id: "white-boar-gu", price: 60 }, { id: "jade-skin-gu", price: 90 }, { id: "nine-leaf-vitality-grass", price: 150 }, { id: "earth-communication-ear-grass", price: 450 }],
  },
  forage: { "thit-thu": 3, "tre-ten": 2, "nuoc-suoi": 2, "nguyet-lan": 2, "ruou-gao": 1, "sua": 1 },
  wildGu: ["liquor-worm", "beast-skin-gu"],
};

export const areaOfFaction = (factionId: string) =>
  LOCAL_AREAS.find((a) => a.factions.includes(factionId)) ?? DEFAULT_AREA;
