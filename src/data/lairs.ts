/**
 * Sào huyệt thú vương (phó bản, người chơi duyệt 2026-12-06).
 * Nguyên tác: bầy thú lớn sinh ra thú vương, bầy càng lớn thú vương càng mạnh, trong thân có dã Cổ cộng sinh (ch. 114);
 * một thú vương chuyển cao nô dịch nhiều thú chuyển thấp hơn (thú vương tam chuyển cầm đầu đám thú thấp chuyển,
 * thú vương tứ chuyển cầm đầu nhiều thú tam chuyển). Dã Trư Vương, Ngọc Nhãn Thạch Hầu Vương (Thanh Mao sơn), Lôi Quan Lang: nguyên tác.
 * Chia tầng, giới hạn lượt, phần thưởng, số con: game đặt.
 */
export interface LairFloor {
  name: string;
  fights: number;          // số trận liên tiếp trong tầng (khí huyết không hồi)
  leader: string;          // id thú dẫn bầy
  member: string;          // id thú theo
  size: [number, number];  // số con theo
}
export interface LairDef {
  id: string; name: string; desc: string; src: "nguyen-tac" | "tu-che";
  /** "thanh-mao": vùng nhà của ba nhà Thanh Mao sơn · còn lại: khóa vùng đi xa (ROUTE_AREAS) */
  area: string;
  minRank: number;
  advice: string;          // gợi ý sức đủ để phá (theo mô phỏng)
  floors: LairFloor[];     // các tầng trước thú vương
  king: { base: string; name: string; rank: number; guards: string; size: [number, number] };
}

export const LAIR_STAMINA = 40;          // thể lực mỗi lần vào
export const LAIR_KING_MULT = { hp: 1.8, atk: 1.2, def: 1.2, reward: 3 }; // thú vương sào huyệt so với loài gốc
export const LAIR_RANK_STEP = { hp: 1.6, atk: 1.25, def: 1.15 }; // thú vương chuyển cao hơn loài gốc: mỗi chuyển chênh lệch
export const LAIR_WILD_GU: [number, number] = [2, 3]; // dã Cổ trong thú vương sào huyệt (chúa cả bầy, mạnh hơn thú vương ngoài đường)
export const LAIR_WILD_CAPTURE = 0.6;    // hạ thú vương: 60% bắt được một con dã Cổ
export const LAIR_KING_LOOT_ROLLS = 3;   // vật liệu thú vương: bốc 3 lần
export const LAIR_KING_STONES = 2;       // nguyên thạch = thưởng thú vương × 2
export const LAIR_MEMBER_LOOT = 0.5;     // mỗi con theo: 50% tỉ lệ rơi của loài

export const LAIRS: LairDef[] = [
  {
    id: "thach-hau-vuong", name: "Ổ Thạch Hầu Vương", src: "nguyen-tac", area: "thanh-mao", minRank: 1, advice: "Nên từ nhị chuyển trung giai.",
    desc: "Vách đá nơi bầy Ngọc Nhãn Thạch Hầu sinh sống. Hầu vương yếu hơn Dã Trư Vương, chưa đủ sức nuốt các bầy khỉ quanh vùng.",
    floors: [
      { name: "Vách ngoài", fights: 2, leader: "thach-hau", member: "thach-hau", size: [2, 3] },
      { name: "Hang đá", fights: 1, leader: "thach-hau", member: "thach-hau", size: [3, 5] },
    ],
    king: { base: "thach-hau", name: "Ngọc Nhãn Thạch Hầu Vương", rank: 2, guards: "thach-hau", size: [2, 3] },
  },
  {
    id: "da-tru-vuong", name: "Hang Dã Trư Vương", src: "nguyen-tac", area: "thanh-mao", minRank: 2, advice: "Dã Trư Vương tam chuyển — nên từ tam chuyển trung giai.",
    desc: "Rừng sâu nơi bầy heo rừng tụ về dưới trướng Dã Trư Vương — phải ba tổ Cổ Sư mới hạ được; Phương Nguyên từng trốn bầy Điện Lang trong bụng xác nó.",
    floors: [
      { name: "Bãi heo", fights: 2, leader: "heo-rung", member: "heo-rung", size: [2, 4] },
      { name: "Hang ổ", fights: 1, leader: "heo-rung", member: "heo-rung", size: [4, 6] },
    ],
    king: { base: "da-tru-vuong", name: "Dã Trư Vương", rank: 3, guards: "heo-rung", size: [2, 3] },
  },
  {
    id: "loi-quan-lang", name: "Hang Lôi Quan Lang", src: "nguyen-tac", area: "thuong-doi", minRank: 3, advice: "Nên tam chuyển trung giai, đủ Cổ công, thủ, tăng sức.",
    desc: "Hang sói trên Tuyết Lôi sơn. Một Lôi Quan Lang thiên thú vương cầm đầu cả trăm Điện Lang, Dũng Điện Lang.",
    floors: [
      { name: "Lối tuyết", fights: 2, leader: "dien-lang", member: "dien-lang", size: [4, 6] },
      { name: "Hang sói", fights: 1, leader: "dung-dien-lang", member: "dien-lang", size: [6, 9] },
    ],
    king: { base: "loi-quan-lang", name: "Lôi Quan Lang thiên thú vương", rank: 3, guards: "dung-dien-lang", size: [2, 3] },
  },
  {
    id: "anh-bao-vuong", name: "Động Ảnh Báo", src: "tu-che", area: "thuong-doi", minRank: 3, advice: "Vương tứ chuyển — một mình rất khó kể cả tứ chuyển; đi cùng tổ.",
    desc: "Động xương trong Bạch Cốt sơn. Ảnh Báo vương tứ chuyển nô dịch cả bầy Ảnh Báo tam chuyển — vùng khó nhất đường thương đội.",
    floors: [
      { name: "Cửa động", fights: 2, leader: "anh-bao", member: "anh-bao", size: [0, 0] },
      { name: "Lòng động", fights: 1, leader: "anh-bao", member: "anh-bao", size: [1, 1] },
    ],
    king: { base: "anh-bao", name: "Ảnh Báo vương", rank: 4, guards: "anh-bao", size: [1, 1] },
  },
  {
    id: "soi-gio-vuong", name: "Hang Sói Gió vương", src: "tu-che", area: "tam-xoa", minRank: 4, advice: "Thiên thú vương tứ chuyển — nên đi cùng tổ.",
    desc: "Hang sâu trong sơn cốc gió hú trên Tam Xoa sơn. Sói Gió vương (thiên thú vương, tên theo wiki Cổ Tiên Lộ) cầm đầu bầy Sói Gió.",
    floors: [
      { name: "Miệng hang", fights: 2, leader: "soi-gio", member: "ac-khuyen", size: [1, 2] },
      { name: "Lòng hang", fights: 1, leader: "soi-gio", member: "soi-gio", size: [1, 1] },
    ],
    king: { base: "soi-gio", name: "Sói Gió vương", rank: 4, guards: "soi-gio", size: [2, 3] },
  },
];
/** Thú vương sào huyệt từ tam chuyển trở lên: rơi Mắt Bách Thú Vương (game) */
export const LAIR_KING_EYES = 1;
export const LAIR_BY_ID = Object.fromEntries(LAIRS.map((l) => [l.id, l]));
