/**
 * Bầy thú có thủ lĩnh (game, người chơi đã duyệt 2026-12-06): Lôi Quan Lang không đi lẻ mà dẫn một bầy Điện Lang.
 * Một trận = cả bầy (gộp thành một đơn vị: máu thủ lĩnh + máu bầy). Thủ lĩnh còn sống thì bầy hăng máu;
 * đánh tụt hết phần máu của thủ lĩnh = thủ lĩnh ngã → bầy rối loạn, yếu đi và một phần bỏ chạy.
 * Đàn sói thú triều do Dũng Điện Lang dẫn cũng dùng luật "thủ lĩnh ngã".
 */
export const PACK_LEADER = "loi-quan-lang";
export const PACK_MEMBER = "dien-lang";
export const PACK_SIZE: [number, number] = [3, 5]; // số Điện Lang theo Lôi Quan Lang
export const PACK_RANK = 3;                        // cả bầy do thú vương dẫn: tính như tam chuyển
export const PACK_MEMBER_HP = 0.85;                // máu mỗi con trong bầy so với con lẻ
export const PACK_LEADER_ATK = 0.6;                // phần sức đánh của thủ lĩnh trong cả bầy
export const PACK_MEMBER_ATK = 0.5;                // phần sức đánh của mỗi con trong bầy
export const LEADER_BUFF = 0.2;                    // thủ lĩnh còn sống: bầy +20% công
export const LEADER_BREAK_ATK = 0.2;               // thủ lĩnh ngã: bầy −20% công
export const LEADER_FLEE = 0.3;                    // thủ lĩnh ngã: 30% bầy bỏ chạy

/**
 * Loài đi theo bầy: thủ lĩnh → con theo, số con (vùng thường / đường thương đội).
 * Đường thương đội (người chơi chọn 2026-12-06): bầy đông hơn; Ảnh Báo, Phi Hùng cũng đi bầy (game).
 */
export const PACKS: Record<string, { member: string; size: [number, number]; routeSize: [number, number] }> = {
  "loi-quan-lang": { member: "dien-lang", size: PACK_SIZE, routeSize: [5, 8] },
  "anh-bao": { member: "anh-bao", size: [0, 0], routeSize: [1, 1] },
  "phi-hung": { member: "phi-hung", size: [0, 0], routeSize: [1, 2] },
};

// ── Độ khó đường thương đội (người chơi chọn kết hợp 2026-12-06) ──
export const ROUTE_BEAST_MULT = 1.4;   // thú ở vùng đi xa: máu và công ×1.4
export const ROUTE_KING_CHANCE = 0.1;  // thú vương xuất hiện 10% mỗi lần gặp thú (vùng thường 1–3%)
