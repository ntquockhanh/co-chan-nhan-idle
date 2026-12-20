/**
 * Cổ tam chuyển dùng trong gameplay, sinh theo KHUÔN từ Cổ phổ (người chơi đã duyệt khuôn 2026-12-06).
 *
 * - Tên, chuyển, lưu phái: theo Cổ phổ (Saga of Gu; Cổ chỉ có ở wiki Cổ Tiên Lộ thì theo wiki đó).
 * - Vai trò: theo loại trong Cổ phổ (Saga of Gu, game phân loại); Cổ chỉ có ở wiki Cổ Tiên Lộ chưa rõ công dụng
 *   → game xếp theo tên / lưu phái (tự chế, ghi trong mô tả).
 * - Chỉ số, thức ăn, ý chí, giá: KHUÔN dưới đây (game đặt), lệch nhẹ theo từng Cổ cho khỏi giống hệt nhau.
 * - Cổ trữ vật / phụ trợ: cơ chế nhóm A–K (game, đã duyệt) ở trường `util`, `combat.ctrl`.
 * File này chỉ import KIỂU từ guGame (guGame trải GU_TAM vào GU_GAME).
 */
import { GU, type GuDef } from "./gu";
import type { GuGameDef } from "./guGame";
import { PATHS, type PathId } from "./paths";
import type { Species } from "./beastTraits";

const W1 = 2500;
// ── Khuôn tam chuyển (game) ──
export const TAM = {
  will: W1 * 12,                                   // ý chí như Thiên Bồng Cổ
  combat: { power: [4.5, 5.5], cost: [0.12, 0.16], wear: [1, 1.4] },
  guard: { block: [18, 22], cost: 0.05, wear: 0.4 },
  boost: { atk: 8 },                                // tăng cường lực đạo: +8 công
  speed: 2,                                         // di chuyển: +2 tốc độ (né, thoát thân)
  heal: 0.25,                                       // trị liệu: +25% tốc độ hồi khí huyết
  nurture: 0.3,                                     // tu luyện: +30% ôn dưỡng
  scout: { find: 0.1, avoid: 0.1 },                 // trinh sát: +10% gặp vật liệu, −10% tai nạn
  food: { amount: 2, restores: 100, drainPerDay: 34 },
} as const;
export const TAM_PRICE = { combat: 1500, guard: 1600, boost: 1400, speed: 1400, heal: 1700, nurture: 2000, scout: 1200, enslave: 1500, util: 1500, reserved: 800 } as const;

// ── Khuôn tứ chuyển (game, người chơi duyệt "đem hết" 2026-12-06; số do game đặt, chờ chốt) ──
export const TU = {
  will: W1 * 40,                                   // như Hợp Hồn Cổ
  combat: { power: [9, 11], cost: [0.14, 0.18], wear: [0.8, 1.2] },
  guard: { block: [42, 50], cost: 0.06, wear: 0.3 },
  boost: { atk: 16 },
  speed: 3,
  heal: 0.4,
  nurture: 0.5,
  scout: { find: 0.15, avoid: 0.15 },
  food: { amount: 3, restores: 100, drainPerDay: 34 },
} as const;
/** Giá gốc (bán lại, đấu giá) — Cổ tứ chuyển không bán ở chợ */
export const TU_PRICE = { combat: 6000, guard: 6400, boost: 5600, speed: 5600, heal: 6800, nurture: 8000, scout: 4800, enslave: 6000, util: 6000, reserved: 3200 } as const;

// ── Khuôn nhất, nhị, ngũ chuyển (game, người chơi duyệt 2026-12-17): chỉ dùng cho Cổ thành phần sát chiêu ──
// (Cổ tam, tứ chuyển sinh hết theo khuôn; Cổ nhất, nhị, ngũ chuyển chỉ sinh khi là Cổ thành phần một sát chiêu)
export const NHAT = {
  will: W1, combat: { power: [1.4, 2], cost: [0.06, 0.1], wear: [1.5, 2] }, guard: { block: [4, 6], cost: 0.04, wear: 0.8 },
  boost: { atk: 2 }, speed: 1, heal: 0.1, nurture: 0.1, scout: { find: 0.05, avoid: 0.05 },
  food: { amount: 1, restores: 50, drainPerDay: 100 },
} as const;
export const NHI = {
  will: W1 * 4, combat: { power: [2.4, 3.2], cost: [0.08, 0.12], wear: [1.2, 1.6] }, guard: { block: [9, 12], cost: 0.04, wear: 0.6 },
  boost: { atk: 4 }, speed: 1, heal: 0.15, nurture: 0.2, scout: { find: 0.08, avoid: 0.08 },
  food: { amount: 2, restores: 50, drainPerDay: 60 },
} as const;
export const NGU = {
  will: W1 * 120, combat: { power: [18, 22], cost: [0.16, 0.2], wear: [0.6, 1] }, guard: { block: [95, 110], cost: 0.07, wear: 0.25 },
  boost: { atk: 32 }, speed: 4, heal: 0.6, nurture: 0.8, scout: { find: 0.2, avoid: 0.2 },
  food: { amount: 4, restores: 100, drainPerDay: 34 },
} as const;
const priceTable = (k: number) => ({ combat: 6 * k, guard: 6.4 * k, boost: 5.6 * k, speed: 5.6 * k, heal: 6.8 * k, nurture: 8 * k, scout: 4.8 * k, enslave: 6 * k, util: 6 * k, reserved: 3.2 * k }) as const;
export const NHAT_PRICE = priceTable(15);    // ~90 nguyên thạch
export const NHI_PRICE = priceTable(70);     // ~420
export const NGU_PRICE = priceTable(4000);   // ~24.000 (chỉ ở đấu giá)
const TPL = { 1: NHAT, 2: NHI, 3: TAM, 4: TU, 5: NGU } as const;
const PRICE = { 1: NHAT_PRICE, 2: NHI_PRICE, 3: TAM_PRICE, 4: TU_PRICE, 5: NGU_PRICE } as const;
const RANK_WORD: Record<number, string> = { 1: "nhất", 2: "nhị", 3: "tam", 4: "tứ", 5: "ngũ" };
/** Cổ thành phần sát chiêu: id → tên các sát chiêu dùng nó (guGame truyền vào) */
type MoveParts = Map<string, string[]>;

// ── Cơ chế nhóm A–K (game, đã duyệt) ──
export const VAULT: Record<string, number> = { "Nguyên Lão Cổ": 500, "Đâu Suất Hoa": 300, "Đâu Suất Đăng Cổ": 1500 };            // A: giữ an toàn N nguyên thạch khi chết
export const STORAGE: Record<string, number> = {                                                         // B: +N chỗ chứa ở nhà
  "Kim Bôi Cổ": 40, "Ngân Bôi Cổ": 40, "Khí Nang Cổ": 40, "Lam Điền Du Cổ": 40, "Thiên Thương Cổ": 40,
};
export const HOUSE_REGEN: Record<string, number> = { "Đại Tích Dịch Ốc Cổ": 0.5, "Tam Tinh Động": 0.5, "Tam Khiếu Hỏa Ốc Cổ": 0.5 }; // C: hồi khí huyết khi thám hiểm
export const STEALTH: Record<string, number> = { "Liễm Tức Cổ": 0.25, "Lam Diện Cổ": 0.25 };            // D: −25% gặp thú mạnh hơn mình
export const CTRL: Record<string, { slow?: number; dodge?: number; turns: number }> = {                // E: khống chế trong trận
  "Quang Lan Cổ": { slow: 1, turns: 2 }, "Huyễn Nguyệt Cổ": { dodge: 0.25, turns: 3 },
  "Hoãn Bộ Cổ": { slow: 1, turns: 2 }, "Thủy Lung Cổ": { slow: 1, turns: 2 }, "Triền Hồn Cổ": { slow: 1, turns: 2 },
};
export const DEDUCE: Record<string, { speed: number; chance: number; oneUse?: boolean }> = {              // F: suy diễn sát chiêu
  "Linh Quang Nhất Hiện Cổ": { speed: 0.3, chance: 0.1, oneUse: true }, "Chiến Niệm Cổ": { speed: 0.3, chance: 0.1 },
};
export const BROOD: Record<string, { item: string; hours: number }> = { "Tiêu Lôi Thổ Đậu Mẫu Cổ": { item: "tieu-loi-tho-dau", hours: 12 } }; // G
export const SOUL_CLUE: Record<string, number> = { "Sưu Hồn Cổ": 0.2 };                                  // J: thi thể Cổ Sư → manh mối truyền thừa
export const LIGHT = new Set(["Tinh Huỳnh Cổ"]);                                                          // K: hang tối bớt nguy hiểm
/** Cổ thành phần sát chiêu tổ đội: không có tác dụng riêng */
const PARTY_PART = "@tam-tam";
/** Nhóm đã duyệt nhưng cần hệ thống chưa có (nhắn tin, khế ước giữa người chơi, đánh tổ đội, thú nô cương thi…) */
export const RESERVED: Record<string, string> = {
  "Phi Kiếm Truyền Thư Cổ": "thư tín — mở khi có nhắn tin giữa người chơi",
  "Lôi Phù Chỉ Hạc Cổ": "thư tín — mở khi có nhắn tin giữa người chơi",
  "Tiên Nhân Chưởng Bút": "thư tín — mở khi có nhắn tin giữa người chơi",
  "Độc Thệ Cổ": "khế ước giao dịch giữa người chơi — mở sau",
  "Phi Hồn Cổ": PARTY_PART,
  "Hồn Tỏa Cổ": PARTY_PART,
  "Thi Tâm Cổ": "sinh Tẩu Thi Cổ (thú nô cương thi) — mở sau",
  "Lưu Ảnh Tồn Thanh Cổ": "lưu lại trận đấu để xem / chia sẻ — mở sau",
  "Cẩu Đảm Thượng Sơn Cổ": "+1 chỗ thú nô loài chó — mở sau",
  "Kim Tàm Cổ": "Kim gia luyện hàng loạt — chưa có cơ chế",
  "Du Long Điệp Cổ": "Cổ hoang chưa rõ công dụng",
};

/** Cổ wiki Cổ Tiên Lộ trùng một Cổ Saga of Gu dưới tên khác (cùng công dụng) → chỉ giữ bản Saga of Gu */
const SAME_AS_SOG = new Set(["Kim Tằm Cổ", "Ốc Sên Lam Điền Cổ", "Huyễn Ảnh Nguyệt Cổ", "Quang Hồng Cổ", "Mắt Lửa Cổ"]);

/** Ngự … Cổ (Tam) → loài nô dịch (Giáp, Tê: game xếp gần nhất) */
const NGU_SPECIES: Record<string, Species> = {
  "Lộc": "huou", "Nha": "dieu", "Thử": "chuot", // tứ chuyển (Hồ, Lân, Sư, Thử: game chưa có loài này — Cổ chưa nô dịch được)
  "Bức": "doi", "Giáp": "giai", "Hùng": "hung", "Hầu": "hau", "Lang": "lang", "Ngạc": "ngac", "Trư": "tru", "Tê": "nguu", "Xà": "xa", "Ưng": "dieu",
};

const FOOD_BY_PATH: Partial<Record<PathId, string>> = {
  luc: "thit-heo", nguyet: "nguyet-lan", tinh: "tre-ten", thuy: "nuoc-suoi", cot: "sua", quang: "nguyet-lan",
  kim: "ngoc-thach", tho: "ngoc-thach", binh: "ngoc-thach", kiem: "ngoc-thach", dao: "ngoc-thach", tru: "ruou-gao", tri: "ruou-gao",
};

/** Số giả ngẫu nhiên cố định theo id (0–1) */
function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
const lerp = (r: readonly [number, number], t: number) => Math.round((r[0] + (r[1] - r[0]) * t) * 100) / 100;

type Kind = "combat" | "guard" | "boost" | "speed" | "heal" | "nurture" | "scout" | "enslave" | "util" | "reserved";

/** Cổ chỉ có ở wiki Cổ Tiên Lộ: xếp vai trò theo tên / lưu phái (tự chế) */
function guessKind(g: GuDef): Kind {
  const n = g.name;
  if (/^Ngự .+\((Tam|Tứ)\)$/.test(n)) return "enslave";
  if (/Bảo Quân Liên/.test(n)) return "nurture";
  if (/Đại Phu|Dược Thiện/.test(n)) return "heal";
  if (HOUSE_REGEN[n] || CTRL[n]) return "util";
  if (/Bất Tử Thảo|Sinh Sinh Bất Tức|Tự Lực Canh Sinh|Nhục Bạch Cốt|Xuân Vũ|Khô Nguyên/.test(n)) return "heal";
  if (/Dực|Bộ|Độn|Hành|Tẩu|Tấn Ảnh|Long Quyển|Tụ Phong|Sí Cổ|Đằng Vân/.test(n)) return "speed";
  if (/Thuẫn|Giáp|Thể|Kim Cương|Kim Cốt|Ngọc Cốt|Quy Thủ|Quái Y|Bối Sơn|Tráo|Lũ Y|Bì Cổ|Hồi Âm Bích/.test(n)) return "guard";
  if (/Khoách Âm|Nhãn|Thính/.test(n)) return "scout";
  if (/Lực/.test(n) && g.path === "luc") return "boost";
  if (g.path === "tru" || /Khí Hải|Chủng Tử|Đan Hỏa/.test(n)) return "nurture";
  return "combat";
}

function kindOf(g: GuDef): Kind {
  const n = g.name;
  if (RESERVED[n]) return "reserved";
  if (VAULT[n] || STORAGE[n] || HOUSE_REGEN[n] || STEALTH[n] || CTRL[n] || DEDUCE[n] || BROOD[n] || SOUL_CLUE[n] || LIGHT.has(n)) return "util";
  if (g.src === "ctl") return guessKind(g);
  switch (g.kind) {
    case "cong": return "combat";
    case "thu": return "guard";
    case "tang": return "boost";
    case "dong": return "speed";
    case "tri": return "heal";
    case "tu": return "nurture";
    case "tham": return "scout";
    case "no": return "enslave";
    case "tru": return "util";
    default: return "reserved";
  }
}

const UTIL_DESC = (n: string): string => {
  if (VAULT[n]) return `Giữ an toàn tới ${VAULT[n]} nguyên thạch: chết không mất phần này.`;
  if (STORAGE[n]) return `Chứa đồ: nhà có thêm ${STORAGE[n]} chỗ cất.`;
  if (HOUSE_REGEN[n]) return `Cổ ốc mang theo: khi thám hiểm vẫn hồi khí huyết bằng ${Math.round(HOUSE_REGEN[n] * 100)}% lúc nghỉ.`;
  if (STEALTH[n]) return `Che khí tức: thám hiểm ít gặp thú mạnh hơn mình (−${Math.round(STEALTH[n] * 100)}%).`;
  if (CTRL[n]) return CTRL[n].slow ? `Trói chân địch ${CTRL[n].turns} lượt (không gây sát thương).` : `Phân thân hút đòn: +${Math.round((CTRL[n].dodge ?? 0) * 100)}% né trong ${CTRL[n].turns} lượt.`;
  if (DEDUCE[n]) return `Suy diễn sát chiêu nhanh hơn ${Math.round(DEDUCE[n].speed * 100)}%, +${Math.round(DEDUCE[n].chance * 100)}% khả năng tìm ra chiêu${DEDUCE[n].oneUse ? "; dùng một lần rồi mất" : ""}.`;
  if (BROOD[n]) return `Mỗi ${BROOD[n].hours} giờ kết một quả để thu hoạch.`;
  if (SOUL_CLUE[n]) return `Gặp thi thể Cổ Sư: ${Math.round(SOUL_CLUE[n] * 100)}% đọc được manh mối truyền thừa.`;
  if (LIGHT.has(n)) return "Chiếu sáng: vùng hang động bớt nguy hiểm.";
  return "";
};

function build(g: GuDef, parts: MoveParts): GuGameDef | null {
  const usedIn = parts.get(g.id);
  if (((g.rank !== 3 && g.rank !== 4) && !usedIn) || SAME_AS_SOG.has(g.name)) return null;
  const T = TPL[g.rank];
  let k = kindOf(g);
  // Cổ thành phần sát chiêu chưa có công dụng riêng: vẫn chơi được, làm Cổ phụ cho sát chiêu
  const partOnly = usedIn && (k === "reserved") && !RESERVED[g.name];
  if (partOnly) k = "util";
  const t = hash01(g.id);
  const self = g.src === "ctl" ? " (Cổ chỉ có ở wiki Cổ Tiên Lộ — vai trò game xếp theo tên)" : "";
  const base = g.desc || `Cổ ${RANK_WORD[g.rank]} chuyển${g.path && PATHS[g.path] ? " " + PATHS[g.path].name : ""}.`;
  const def: GuGameDef = {
    id: g.id, name: g.name, rank: g.rank, path: g.path, role: "passive", desc: base + self, will: T.will,
    food: { item: (g.path && FOOD_BY_PATH[g.path]) || "thit-thu", ...T.food },
    price: Math.round(PRICE[g.rank][k] + Math.round(t * 4) * 50 * Math.max(0, g.rank - 2)),
  };
  const skill = g.name.replace(/ Cổ.*$/, "");
  switch (k) {
    case "combat": {
      const power = lerp(T.combat.power, t);
      def.role = "combat";
      def.combat = {
        skill, power, costRatio: lerp(T.combat.cost, t), wear: lerp(T.combat.wear, 1 - t),
        crit: g.path === "tinh" || g.path === "kiem" ? 0.2 : undefined, trait: `Cổ công kích ${RANK_WORD[g.rank]} chuyển (chỉ số theo khuôn)`,
      };
      break;
    }
    case "guard": def.passive = {}; def.guard = { block: Math.round(lerp(T.guard.block, t)), costRatio: T.guard.cost, wear: T.guard.wear }; break;
    // Cổ lực đạo tăng sức (đúng công dụng nguyên tác). Cổ tăng cường đạo khác trước đây cho +khí huyết chung chung khi chỉ cần giữ trong người:
    // không khớp nguyên tác (Băng Tinh, Viêm Tâm, Ưng Trảo… đều có công dụng riêng phải thúc động) → bỏ (người chơi chốt 2026-12-20)
    case "boost": def.passive = g.path === "luc" ? { atk: T.boost.atk } : {}; break;
    case "speed": def.passive = { speed: T.speed }; break;
    case "heal": def.role = "heal"; def.heal = { regen: T.heal, leafPerHour: 0 }; break;
    case "nurture": def.role = "cultivate"; def.cultivate = { nurture: T.nurture }; break;
    case "scout": def.passive = {}; def.util = { scout: { ...T.scout } }; def.desc += ` Trinh sát: +${Math.round(T.scout.find * 100)}% gặp vật liệu, −${Math.round(T.scout.avoid * 100)}% tai nạn khi thám hiểm.`; break;
    case "enslave": {
      const sp = NGU_SPECIES[g.name.replace(/^Ngự (.+) Cổ \((Tam|Tứ)\)$/, "$1")];
      if (sp) { def.role = "enslave"; def.enslave = { species: [sp] }; } else def.passive = {};
      break;
    }
    case "util": {
      const n = g.name;
      def.passive = {};
      def.util = {
        vault: VAULT[n], storage: STORAGE[n], houseRegen: HOUSE_REGEN[n], stealth: STEALTH[n],
        deduce: DEDUCE[n], brood: BROOD[n], soulClue: SOUL_CLUE[n], light: LIGHT.has(n) || undefined,
      };
      if (CTRL[n]) { def.role = "combat"; def.combat = { skill, power: 0, costRatio: 0.1, wear: 0.8, trait: "Khống chế (không gây sát thương)", ctrl: CTRL[n] }; }
      def.desc = `${base}${self} ${UTIL_DESC(n)}`.trim();
      break;
    }
    case "reserved": def.passive = {}; def.desc = RESERVED[g.name] === PARTY_PART
      ? `${base}${self} (Một trong bốn Cổ của sát chiêu hợp kích ba người Tam Tâm Hợp Hồn — chỉ dùng khi đánh tổ đội.)`
      : `${base}${self} (Chưa dùng được: ${RESERVED[g.name] || "cơ chế sẽ mở sau"}.)`; break;
  }
  if (usedIn) def.desc += ` Cổ thành phần sát chiêu: ${usedIn.join(", ")}.`;
  return def;
}

/** Cổ tam, tứ chuyển sinh theo khuôn, thêm Cổ nhất / nhị / ngũ chuyển là Cổ thành phần sát chiêu
 *  (bỏ những Cổ đã có định nghĩa riêng trong guGame) */
export function buildTam(existing: Set<string>, existingNames: Set<string>, parts: MoveParts = new Map()): Record<string, GuGameDef> {
  const out: Record<string, GuGameDef> = {};
  for (const g of GU) {
    if (existing.has(g.id) || existingNames.has(g.name)) continue;
    const d = build(g, parts);
    if (d) out[d.id] = d;
  }
  return out;
}
