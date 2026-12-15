/**
 * Chướng ngại vật trên đường thám hiểm (người chơi chốt 2026-12-15): đi tới đâu gặp tới đó, gặp thì chọn cách vượt.
 * Mỗi chướng ngại gắn với loại cảnh (icon vùng) hoặc một địa danh cụ thể.
 *  - src "nguyen-tac": nguyên tác có tả cảnh này ở địa danh đó (ghi trong `canon`); "tu-che": trở ngại tự nhiên game đặt.
 *  - Lượt: `turns` âm = phải đi thêm lượt (lùi tiến độ vượt đường), dương = đi nhanh hơn.
 * Mọi con số là game tự đặt (Game:), chờ người chơi chốt.
 */
import type { ZoneIconKind } from "./zoneLinks";

/** Điều kiện của lựa chọn: Cổ chiếu sáng / Cổ trinh sát (đã luyện hoá), hoặc sức lực đủ OBSTACLE_STR */
export type ObstacleNeed = "light" | "scout" | "str";

export interface ObstacleEffect {
  stamina?: number;  // thể lực mất
  hpPct?: number;    // khí huyết mất (tỉ lệ khí huyết tối đa)
  turns?: number;    // tiến độ vượt đường: âm = phải đi thêm, dương = đi tắt
  loot?: boolean;    // nhặt được một vật liệu của vùng
  food?: number;     // mất món đồ ăn (nộp cho bầy khỉ…)
}
export interface ObstacleChoice {
  id: string;
  label: string;
  need?: ObstacleNeed;
  /** chắc chắn xảy ra */
  cost?: ObstacleEffect;
  /** rủi ro: xác suất `chance` xảy ra `hit` */
  risk?: { chance: number; hit: ObstacleEffect };
  /** lời kể khi qua êm / khi dính rủi ro */
  ok: string;
  bad?: string;
}
export interface ObstacleDef {
  id: string;
  name: string;
  src: "nguyen-tac" | "tu-che";
  canon?: string;
  text: string;
  /** loại cảnh hay gặp (icon vùng) */
  terrain: ZoneIconKind[];
  choices: ObstacleChoice[];
}

/** Game: sức lực (thân thể + sức đã tập) đủ để dùng sức vượt chướng ngại */
export const OBSTACLE_STR = 14;
/** Game: tỉ lệ một lượt gặp chướng ngại — trong đường farm / ở điểm lớn */
export const OBSTACLE_CHANCE = { duong: 0.3, diem: 0.08 } as const;
/** Game: điểm tự chọn lối ở ngã rẽ khi thấy trước là chướng ngại (thấp, tránh nếu có lối khác) */
export const OBSTACLE_FORK_SCORE = -2;

const VONG = (n: number, ok: string): ObstacleChoice => ({ id: "vong", label: `Đi vòng (+${n} lượt)`, cost: { turns: -n }, ok });

export const OBSTACLES: ObstacleDef[] = [
  { id: "truc-thuong", name: "Rừng tre thương chắn lối", src: "nguyen-tac", terrain: ["truc"],
    canon: "Tre thương mọc dày bao quanh Cổ Nguyệt trại (Thanh Mao sơn).",
    text: "Thân tre thương nhọn hoắt mọc chen kín lối, gió lay va vào nhau lách cách.",
    choices: [
      { id: "chat", label: "Chặt mở lối (−10 thể lực)", cost: { stamina: 10 }, ok: "Chặt được một lối hẹp đi qua." },
      { id: "lach", label: "Lách qua khe tre", risk: { chance: 0.3, hit: { hpPct: 0.1 } }, ok: "Lách qua êm.", bad: "Bị tre nhọn cứa, −10% khí huyết." },
      VONG(2, "Vòng qua bìa rừng tre."),
    ] },
  { id: "suoi-lu", name: "Suối lũ", src: "tu-che", terrain: ["thac", "nuoc", "ho"],
    text: "Nước suối dâng đục ngầu, chảy xiết cắt ngang đường.",
    choices: [
      { id: "loi", label: "Lội qua (−10 thể lực)", cost: { stamina: 10 }, risk: { chance: 0.3, hit: { hpPct: 0.1 } }, ok: "Lội sang bờ bên kia.", bad: "Trượt chân trên đá, −10% khí huyết." },
      VONG(2, "Ngược lên thượng nguồn tìm chỗ cạn."),
    ] },
  { id: "vach-dung", name: "Vách đá dựng", src: "tu-che", terrain: ["nui", "coc", "thang", "mo", "duong"],
    text: "Vách đá dựng đứng chắn trước mặt, chỉ có vài hốc đá bám tay.",
    choices: [
      { id: "suc", label: "Dùng sức đu lên", need: "str", cost: { stamina: 5 }, ok: "Gân cốt rắn chắc, đu một hơi lên đỉnh vách." },
      { id: "leo", label: "Leo (−15 thể lực)", cost: { stamina: 15 }, risk: { chance: 0.25, hit: { hpPct: 0.15 } }, ok: "Leo qua vách.", bad: "Tuột tay ngã xuống, −15% khí huyết." },
      VONG(2, "Men chân vách tìm lối khác."),
    ] },
  { id: "da-lo", name: "Đá lở chắn đường", src: "tu-che", terrain: ["nui", "hang", "coc", "lua", "mo", "phe-tich", "cua"],
    text: "Một mảng sườn núi vừa sạt, đá tảng lấp kín lối đi.",
    choices: [
      { id: "suc", label: "Dùng sức đẩy đá", need: "str", cost: { stamina: 5 }, ok: "Đẩy lăn tảng đá, đường thông." },
      { id: "don", label: "Dọn đá (−20 thể lực)", cost: { stamina: 20 }, ok: "Dọn xong một lối đi." },
      VONG(2, "Vòng qua sườn bên."),
    ] },
  { id: "cau-treo", name: "Cầu treo mục", src: "tu-che", terrain: ["coc", "thac"],
    text: "Cây cầu dây bắc qua vực, ván gỗ mục, dây đã sờn.",
    choices: [
      { id: "qua", label: "Liều đi qua (+1 lượt nếu êm)", cost: { turns: 1 }, risk: { chance: 0.35, hit: { hpPct: 0.2, turns: -1 } }, ok: "Qua cầu, đỡ được một đoạn đường vòng.", bad: "Ván gãy, rơi xuống vực, −20% khí huyết." },
      VONG(3, "Bỏ cầu, đi đường vòng qua đáy vực."),
    ] },
  { id: "chuong-khi", name: "Chướng khí", src: "nguyen-tac", terrain: ["rung", "dam"],
    canon: "Rừng núi Nam Cương nhiều chướng khí, độc trùng.",
    text: "Làn sương vàng nhạt bốc lên từ lá mục, hít vào thấy choáng váng.",
    choices: [
      { id: "nin", label: "Nín thở xông qua (−10% khí huyết)", cost: { hpPct: 0.1 }, ok: "Xông qua màn chướng khí, đầu còn ong ong." },
      { id: "cho", label: "Chờ gió tan (+2 lượt)", cost: { turns: -2 }, ok: "Ngồi chờ gió thổi tan chướng khí." },
    ] },
  { id: "dam-lun", name: "Bùn lầy", src: "tu-che", terrain: ["dam"],
    text: "Mặt đất phía trước nhão như cháo, bọt khí nổi lép bép.",
    choices: [
      { id: "do", label: "Dò từng bước (+1 lượt)", cost: { turns: -1 }, ok: "Dò được lối đất cứng." },
      { id: "loi", label: "Lội nhanh", risk: { chance: 0.35, hit: { stamina: 15 } }, ok: "Lội qua bãi bùn.", bad: "Lún tới đùi, vùng vẫy mãi mới ra, −15 thể lực." },
    ] },
  { id: "ham-toi", name: "Đường hầm tối", src: "tu-che", terrain: ["hang", "thach"],
    text: "Đường hầm tối đen như mực, nhiều ngã rẽ, gió lạnh thổi ra.",
    choices: [
      { id: "sang", label: "Dùng Cổ chiếu sáng (+1 lượt)", need: "light", cost: { turns: 1 }, ok: "Ánh Cổ soi đường, đi thẳng một mạch." },
      { id: "mo", label: "Mò đi", risk: { chance: 0.3, hit: { turns: -2 } }, ok: "Mò ra được lối.", bad: "Lạc trong hầm, mất hai lượt mới tìm lại đường." },
    ] },
  { id: "bao-cat", name: "Bão cát", src: "tu-che", terrain: ["cat", "tuong", "oc-dao", "thon"],
    text: "Chân trời tối sầm, cát cuộn thành tường đổ ập tới.",
    choices: [
      { id: "tru", label: "Trú lại (+2 lượt)", cost: { turns: -2 }, ok: "Nấp sau cồn cát chờ bão qua." },
      { id: "xong", label: "Xông qua (−20 thể lực)", cost: { stamina: 20 }, risk: { chance: 0.25, hit: { hpPct: 0.1 } }, ok: "Cắm đầu xuyên qua bão cát.", bad: "Bị đá cát quất rát, −10% khí huyết." },
    ] },
  { id: "tuyet-lo", name: "Tuyết lở", src: "tu-che", terrain: ["tuyet"],
    text: "Trên sườn núi tuyết rền vang, từng mảng tuyết trượt xuống.",
    choices: [
      { id: "cham", label: "Nép vách đi chậm (+2 lượt)", cost: { turns: -2 }, ok: "Nép vào vách chờ tuyết ngừng lở." },
      { id: "chay", label: "Chạy băng qua", risk: { chance: 0.3, hit: { hpPct: 0.2 } }, ok: "Chạy thoát trước khi tuyết đổ.", bad: "Bị tuyết vùi, bò ra được thì −20% khí huyết." },
    ] },
  { id: "giong-set", name: "Giông sét trên núi tuyết", src: "nguyen-tac", terrain: ["loi"],
    canon: "Tuyết Lôi sơn: núi tuyết sấm sét, trạm dừng của thương đội.",
    text: "Mây đen sà xuống đỉnh núi, sét đánh xuống tuyết nổ lách tách.",
    choices: [
      { id: "tru", label: "Trú dưới mỏm đá (+2 lượt)", cost: { turns: -2 }, ok: "Trú tới khi giông tan." },
      { id: "di", label: "Đi tiếp", risk: { chance: 0.3, hit: { hpPct: 0.2 } }, ok: "Lầm lũi đi qua cơn giông.", bad: "Sét đánh gần, tê dại cả người, −20% khí huyết." },
    ] },
  { id: "gai-xuong", name: "Gai xương xoắn", src: "nguyen-tac", terrain: ["cot"],
    canon: "Bạch Cốt sơn: động Loa Toàn Cốt đầy gai xương xoắn.",
    text: "Gai xương trắng xoắn ốc mọc chĩa ra từ đá, chắn kín lối.",
    choices: [
      { id: "suc", label: "Dùng sức bẻ gai", need: "str", cost: { stamina: 10, loot: true }, ok: "Bẻ gãy mấy chiếc gai, nhặt được đồ vướng trong đó." },
      { id: "lach", label: "Lách qua (−10% khí huyết)", cost: { hpPct: 0.1 }, ok: "Lách qua, áo rách tơi tả." },
      VONG(2, "Vòng qua sườn đá khác."),
    ] },
  { id: "bay-thu", name: "Bẫy thú bỏ hoang", src: "tu-che", terrain: ["rung", "co", "truc", "duong", "ruong", "leu", "trai", "doc"],
    text: "Thợ săn bỏ lại bẫy kẹp gỉ sét lẫn trong cỏ.",
    choices: [
      { id: "go", label: "Gỡ bẫy (+1 lượt, có thể nhặt đồ)", cost: { turns: -1, loot: true }, ok: "Gỡ bẫy, nhặt được thứ con mồi còn sót." },
      { id: "buoc", label: "Bước qua", risk: { chance: 0.2, hit: { hpPct: 0.1 } }, ok: "Bước qua êm.", bad: "Dẫm phải bẫy, −10% khí huyết." },
    ] },
  { id: "trieu-len", name: "Triều lên", src: "tu-che", terrain: ["nuoc", "dao", "dai"],
    text: "Nước biển dâng nhanh, phủ mất lối đi trên ghềnh đá.",
    choices: [
      { id: "cho", label: "Chờ triều rút (+2 lượt)", cost: { turns: -2 }, ok: "Ngồi trên ghềnh chờ triều rút." },
      { id: "loi", label: "Lội (−15 thể lực)", cost: { stamina: 15 }, risk: { chance: 0.25, hit: { hpPct: 0.1 } }, ok: "Lội qua con nước.", bad: "Sóng đánh dạt vào đá, −10% khí huyết." },
    ] },
  { id: "suong-mu", name: "Sương mù dày đặc", src: "tu-che", terrain: ["nui", "rung", "coc", "truc"],
    text: "Sương trắng đặc quánh, ngửa tay không thấy ngón.",
    choices: [
      { id: "do", label: "Dùng Cổ trinh sát dò đường (+1 lượt)", need: "scout", cost: { turns: 1 }, ok: "Cổ trinh sát dẫn đường xuyên sương." },
      { id: "cho", label: "Chờ sương tan (+1 lượt)", cost: { turns: -1 }, ok: "Chờ sương tan bớt." },
      { id: "di", label: "Đi đại", risk: { chance: 0.3, hit: { turns: -2 } }, ok: "May mắn không lạc.", bad: "Lạc trong sương, đi lòng vòng mất hai lượt." },
    ] },
  { id: "tram-cuop", name: "Trạm cướp khỉ", src: "nguyen-tac", terrain: [],
    canon: "Phi Hầu sơn: dãy núi sương mù có trạm cướp khỉ chặn đường.",
    text: "Bầy khỉ đứng chặn trên cây, giơ tay đòi đồ mới cho qua.",
    choices: [
      { id: "nop", label: "Nộp một món đồ ăn", cost: { food: 1 }, ok: "Bầy khỉ giành nhau món ăn, để cho qua." },
      { id: "lach", label: "Lách qua", risk: { chance: 0.4, hit: { hpPct: 0.15 } }, ok: "Lách qua khi bầy khỉ lơ là.", bad: "Bị cả bầy cào cấu, −15% khí huyết." },
    ] },
  { id: "gio-am", name: "Gió âm lạc phách", src: "nguyen-tac", terrain: [],
    canon: "Lạc Phách cốc: gió âm thổi lạc hồn phách người qua.",
    text: "Gió lạnh rít qua khe núi, nghe như tiếng người gọi tên mình.",
    choices: [
      { id: "bam", label: "Nhắm mắt bám vách (+1 lượt)", cost: { turns: -1 }, ok: "Bám vách, giữ vững tâm thần mà đi." },
      { id: "xong", label: "Xông qua", risk: { chance: 0.25, hit: { hpPct: 0.15, stamina: 10 } }, ok: "Định thần xông qua.", bad: "Hồn phách chao đảo, −15% khí huyết, −10 thể lực." },
    ] },
];

/** Chướng ngại riêng của địa danh (ngoài loại cảnh) */
export const ZONE_OBSTACLES: Record<string, string[]> = {
  "nc-phi-hau-son": ["tram-cuop"],
  "td-tuyet-loi-son": ["giong-set"],
  "td-deo-tuyet": ["giong-set"],
  "td-bach-cot-son": ["gai-xuong"],
  "td-doc-xuong": ["gai-xuong"],
  "tc-lac-phach-coc": ["gio-am"],
  "tc-duong-may": ["gio-am"],
  "tms-rung-truc": ["truc-thuong"],
  "tms-ven-trai": ["truc-thuong"],
};

export const OBSTACLE_BY_ID: Record<string, ObstacleDef> = Object.fromEntries(OBSTACLES.map((o) => [o.id, o]));

/** Chướng ngại có thể gặp ở vùng (theo loại cảnh + riêng địa danh) */
export function obstaclesOf(zoneId: string, icon: ZoneIconKind | undefined): ObstacleDef[] {
  const own = (ZONE_OBSTACLES[zoneId] ?? []).map((id) => OBSTACLE_BY_ID[id]);
  const byTerrain = icon ? OBSTACLES.filter((o) => o.terrain.includes(icon)) : [];
  return [...new Set([...own, ...byTerrain])];
}
