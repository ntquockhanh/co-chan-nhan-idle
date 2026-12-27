/**
 * Nhà ở: cất vật phẩm, vật liệu, nguyên thạch; thuê chỗ nghỉ.
 * Đồ trong túi là đồ mang theo người: tử vong lúc thám hiểm thì mất sạch; đồ ở nhà thì an toàn.
 *
 * Nguyên tác: làng chật nên nhà rất đắt, người thường làm lụng cả đời chưa chắc mua nổi một gian trúc lâu; Cổ Sư không nhà
 * thì thuê khách điếm (2 viên nguyên thạch một lần, ở lâu thì tốn) hoặc phòng trọ trúc lâu cũ (rẻ, tính tiền theo ngày).
 * Game (đã chốt với người chơi): mới vào được cấp sẵn một nhà nhỏ miễn phí, chỉ để chứa đồ (2026-12-13, thay cho ở tạm học đường);
 * muốn rộng hơn và có thêm chức năng thì tự mua trúc lâu, nâng cấp dần. Khách điếm là một nơi riêng trên bản đồ sơn trại,
 * thuê phòng chỉ làm thể lực hồi nhanh hơn, không cho cất đồ; ở nhà thì nghỉ ngơi được (2026-12-14, bỏ phòng trọ).
 * Số liệu do game đặt.
 */
import type { Character, GardenPlot, HomeState, Progress } from "./types";
import { areaKeyOf, defaultZoneId } from "../data/exploreZones";
import { ITEMS } from "../data/guGame";
import { LOOT_BY_ID } from "../data/exploreLoot";
import { gardenPenalty } from "./tidePenalty";
import { guUtil } from "./guUtil";

/** Sức chứa (tổng số món vật phẩm + vật liệu; nguyên thạch không tính) */
/** Nhà nhỏ cấp sẵn khi mới vào (house = 0): miễn phí, chỉ chứa đồ — sức chứa do game đặt */
export const STARTER_HOUSE = { name: "Nhà nhỏ", capacity: 30 };
export const HOUSE_LEVELS = [
  { name: "Trúc lâu nhỏ", price: 1500, capacity: 100 },
  { name: "Trúc lâu hai gian", price: 900, capacity: 200 },
  { name: "Trúc lâu có sân", price: 1800, capacity: 400 },
  { name: "Trúc lâu ba tầng", price: 3600, capacity: 800 },
];
/** Thuê phòng khách điếm (giờ thực): thể lực hồi nhanh hơn. Giá 2 viên theo nguyên tác; thời gian và hệ số do game đặt. */
export const RENTS: Record<string, { name: string; price: number; hours: number; staminaMult: number }> = {
  "khach-diem": { name: "Khách điếm", price: 2, hours: 1, staminaMult: 2 },
};
/** Game: nghỉ ngơi ở nhà, thể lực hồi ×1.5 (miễn phí, dừng khi làm việc khác) */
export const HOME_REST_MULT = 1.5;

export const newHome = (): HomeState => ({ items: {}, materials: {}, stones: 0, house: 0, rent: null, rest: false });
export const atHome = (p: Progress) => p.activity !== "tham-hiem" && !p.pendingEvent;
/** Đang ở sơn trại gia tộc (tại cổng trại quê nhà, không đang đi đường hay thám hiểm) */
export const atVillage = (c: Pick<Character, "regionId" | "factionId">, p: Progress) =>
  p.areaKey === areaKeyOf(c) && p.exploreZone === defaultZoneId(areaKeyOf(c)) && !p.travel && p.activity !== "tham-hiem" && !p.pendingEvent
  && (p.align ?? "chinh") === "chinh"; // bị trục xuất / gia tộc bị diệt thì không còn sơn trại
export const capacityOfHome = (p: Progress) =>
  (p.home?.house ? HOUSE_LEVELS[p.home.house - 1].capacity + (hasFeature(p, "mat-that") ? SECRET_ROOM_CAPACITY : 0) : STARTER_HOUSE.capacity)
  + guUtil(p).storage; // Cổ trữ vật (Kim Bôi, Khí Nang…)

// ── Chức năng mở theo bậc nhà (đã chốt với người chơi). hình nộm có sẵn từ đầu (bậc 0), không theo nhà (người chơi chốt 2026-12-14) ──
export type HouseFeature = "bu-nhin" | "vuon" | "mat-that" | "cho-thue";
export const FEATURE_LEVEL: Record<HouseFeature, number> = { "bu-nhin": 0, "vuon": 3, "mat-that": 4, "cho-thue": 4 };
export const FEATURE_NAME: Record<HouseFeature, string> = {
  "bu-nhin": "Hình nộm", "vuon": "Vườn, giếng", "mat-that": "Mật thất", "cho-thue": "Cho thuê phòng",
};
export const hasFeature = (p: Progress, f: HouseFeature) => (p.home?.house ?? 0) >= FEATURE_LEVEL[f];
/** Mật thất: chỗ cất kín thêm (không ảnh hưởng tu luyện, luyện Cổ) — game */
export const SECRET_ROOM_CAPACITY = 200;
export const storedCount = (p: Progress) =>
  Object.values(p.home?.items ?? {}).reduce((s, n) => s + n, 0) + Object.values(p.home?.materials ?? {}).reduce((s, n) => s + n, 0);
export const spaceLeft = (p: Progress) => Math.max(0, capacityOfHome(p) - storedCount(p));
export const lodgingName = (p: Progress) => (p.home?.house ? HOUSE_LEVELS[p.home.house - 1].name : STARTER_HOUSE.name);
export const rentActive = (p: Progress, now = Date.now()) => (p.home?.rent && p.home.rent.until > now ? p.home.rent : null);
export const restingAtHome = (p: Progress) => !!p.home?.rest && p.activity === "nghi" && atHome(p);
/** Hệ số hồi thể lực từ chỗ nghỉ: khách điếm đang thuê hoặc nghỉ ở nhà (lấy cái cao hơn, không cộng dồn) */
export const staminaRentMult = (p: Progress, now = Date.now()) => {
  const r = rentActive(p, now);
  return Math.max(r ? RENTS[r.kind]?.staminaMult ?? 1 : 1, restingAtHome(p) ? HOME_REST_MULT : 1);
};

const cloneHome = (p: Progress): Progress => ({
  ...p, items: { ...p.items }, materials: { ...p.materials },
  home: { ...newHome(), ...p.home, items: { ...(p.home?.items ?? {}) }, materials: { ...(p.home?.materials ?? {}) }, garden: p.home?.garden ? [...p.home.garden] : undefined },
});
const bump = (m: Record<string, number>, id: string, n: number) => {
  const v = (m[id] ?? 0) + n;
  if (v > 0) m[id] = v; else delete m[id];
};
const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, 40); };

/** Cất (toHome = true; giới hạn theo sức chứa) hoặc lấy ra một loại đồ (lấy ra luôn được) */
export function moveGood(p: Progress, kind: "item" | "mat", id: string, qty: number, toHome: boolean): Progress {
  if (!atHome(p) || qty <= 0) return p;
  const next = cloneHome(p);
  const bag = kind === "item" ? next.items : next.materials;
  const box = kind === "item" ? next.home.items : next.home.materials;
  const from = toHome ? bag : box, to = toHome ? box : bag;
  const n = Math.min(qty, from[id] ?? 0, toHome ? spaceLeft(p) : Infinity);
  if (n <= 0) return p;
  bump(from, id, -n); bump(to, id, n);
  return next;
}

export function moveStones(p: Progress, qty: number, toHome: boolean): Progress {
  if (!atHome(p)) return p;
  const n = Math.floor(Math.min(qty, toHome ? p.nguyenThach : p.home.stones));
  if (n <= 0) return p;
  const next = cloneHome(p);
  next.nguyenThach += toHome ? -n : n;
  next.home.stones += toHome ? n : -n;
  return next;
}

/** Cất nguyên thạch và vật liệu (tới hết sức chứa), giữ lại vật phẩm — thức ăn Cổ, đồ hồi khí huyết — để mang đi */
export function stashMatsAndStones(p: Progress): Progress {
  if (!atHome(p)) return p;
  const next = cloneHome(p);
  let space = spaceLeft(p);
  for (const [id, n] of Object.entries(next.materials)) {
    const k = Math.min(n, space);
    if (k <= 0) break;
    bump(next.home.materials, id, k); bump(next.materials, id, -k); space -= k;
  }
  next.home.stones += Math.floor(next.nguyenThach);
  next.nguyenThach -= Math.floor(next.nguyenThach);
  return next;
}

/** Mua trúc lâu / nâng cấp (trả bằng nguyên thạch trong túi hoặc cất ở nhà) */
// ── Hàng rào (xây riêng, cần có nhà). Nguyên tác: nhà lão Vương có hàng rào tre thương xanh. Số liệu game.
//    Giảm tổn thất khi sói tràn vào làng, giữ vườn; sau này chống trộm từ người chơi khác. ──
export const FENCE_LEVELS = [
  { name: "Hàng rào tre", price: 300, lossMult: 0.5 },
  { name: "Hàng rào tre thương xanh", price: 900, lossMult: 0.25 },
];
export const fenceLevel = (p: Progress) => p.home?.fence ?? 0;
export const fenceName = (p: Progress) => (fenceLevel(p) ? FENCE_LEVELS[fenceLevel(p) - 1].name : "Chưa có hàng rào");
/** Hệ số tổn thất đồ trong nhà khi sói tràn vào (1 = không rào) */
export const fenceLossMult = (p: Progress) => (fenceLevel(p) ? FENCE_LEVELS[fenceLevel(p) - 1].lossMult : 1);
export function buildFence(p: Progress): Progress {
  const lv = fenceLevel(p);
  const next = FENCE_LEVELS[lv];
  if (!next || !atHome(p)) return p;
  if (p.nguyenThach + p.home.stones < next.price) return p;
  const out = cloneHome(p);
  const fromBag = Math.min(out.nguyenThach, next.price);
  out.nguyenThach -= fromBag;
  out.home.stones -= next.price - fromBag;
  out.home.fence = lv + 1;
  log(out, `${lv ? "Gia cố thành" : "Dựng"} ${next.name}: −${next.price} nguyên thạch.`);
  return out;
}

export function buyHouse(p: Progress): Progress {
  const lv = p.home?.house ?? 0;
  const next = HOUSE_LEVELS[lv];
  if (!next || !atHome(p)) return p;
  const total = p.nguyenThach + (p.home?.stones ?? 0);
  if (total < next.price) return p;
  const out = cloneHome(p);
  const fromBag = Math.min(out.nguyenThach, next.price);
  out.nguyenThach -= fromBag;
  out.home.stones -= next.price - fromBag;
  out.home.house = lv + 1;
  if (out.home.house >= FEATURE_LEVEL["cho-thue"] && !out.home.rentAt) out.home.rentAt = Date.now();
  log(out, lv === 0 ? `Mua ${next.name} — từ nay có chỗ cất ${next.capacity} món đồ.` : `Nâng nhà thành ${next.name}: chứa được ${next.capacity} món.`);
  return out;
}

/** Thuê khách điếm / phòng trọ: thể lực hồi nhanh hơn trong thời gian thuê (thuê tiếp thì cộng dồn thời gian) */
export function rentRoom(p: Progress, kind: string, now = Date.now()): Progress {
  const r = RENTS[kind];
  if (!r || p.nguyenThach < r.price) return p;
  const out = cloneHome(p);
  out.nguyenThach -= r.price;
  const cur = rentActive(p, now);
  const start = cur && cur.kind === kind ? cur.until : now;
  out.home.rent = { kind, until: start + r.hours * 3600_000 };
  log(out, `Thuê ${r.name} (${r.price} ◆): thể lực hồi ×${r.staminaMult} trong ${r.hours} giờ.`);
  return out;
}

/** Nghỉ ngơi ở nhà: chuyển sang nghỉ, thể lực hồi ×HOME_REST_MULT cho tới khi làm việc khác.
 *  Nhận p đã chuyển sang "nghi" (gọi setActivity trước) để tránh vòng import với progression. */
export function restAtHome(p: Progress): Progress {
  if (p.activity !== "nghi" || !atHome(p) || p.home.rest) return p;
  const out = cloneHome(p);
  out.home.rest = true;
  log(out, `Về nhà nghỉ ngơi: thể lực hồi ×${HOME_REST_MULT}.`);
  return out;
}

/** id là vật liệu (không phải vật phẩm): Cổ ăn vật liệu, ví dụ Địa Thính Nhĩ Thảo ăn rễ nhân sâm */
const slot = (id: string) => (!ITEMS[id] && LOOT_BY_ID[id] ? "materials" : "items");

/** Lấy đồ để dùng: túi trước, đang ở trong làng thì lấy thêm từ nhà (đột biến p). Trả về true nếu đủ. */
export function takeForUse(p: Progress, id: string, qty: number): boolean {
  const k = slot(id);
  const bag = p[k][id] ?? 0;
  const home = atHome(p) ? p.home?.[k][id] ?? 0 : 0;
  if (bag + home < qty) return false;
  const fromBag = Math.min(bag, qty);
  if (fromBag) p[k] = { ...p[k], [id]: bag - fromBag };
  const rest = qty - fromBag;
  if (rest) {
    const store = { ...p.home[k], [id]: home - rest };
    if (store[id] <= 0) delete store[id];
    p.home = { ...p.home, [k]: store };
  }
  return true;
}
export const usableCount = (p: Progress, id: string) => { const k = slot(id); return (p[k][id] ?? 0) + (atHome(p) ? p.home?.[k][id] ?? 0 : 0); };

// ── G · Thúc lá sinh cơ (nguyên tác: Phương Nguyên dùng 20% chân nguyên nhị chuyển thúc ra một lá sinh cơ;
//    chú thím hắn sống nhờ bán lá sinh cơ). Cần Cửu Diệp Sinh Cơ Thảo đã luyện hóa, đang ở trong làng. ──
export const LEAF_COST_RATIO = 0.2;
export const LEAF_GU = "nine-leaf-vitality-grass";
export const LEAF_DAILY_PER_GRASS = 9;   // game: mỗi gốc thúc tối đa 9 lá mỗi ngày (theo tên "cửu diệp")
const dayKey = (now: number) => new Date(now).toDateString();
export const leafGrass = (p: Progress) => p.gu.filter((g) => g.refined && g.defId === LEAF_GU).length;
export const leavesToday = (p: Progress, now = Date.now()) => (p.home?.leafDay === dayKey(now) ? p.home.leafCount ?? 0 : 0);
export const leafLimit = (p: Progress) => LEAF_DAILY_PER_GRASS * leafGrass(p);

/** Thúc một lá sinh cơ. `cost`: chân nguyên cần (nơi gọi tính theo phẩm chân nguyên); lá vào túi. */
export function nurtureLeaf(p: Progress, cost: number, now = Date.now()): Progress {
  if (!atHome(p) || leafGrass(p) === 0 || leavesToday(p, now) >= leafLimit(p) || p.chanNguyen < cost) return p;
  const out = cloneHome(p);
  out.chanNguyen -= cost;
  out.items["sinh-co-diep"] = (out.items["sinh-co-diep"] ?? 0) + 1;
  out.home.leafDay = dayKey(now);
  out.home.leafCount = leavesToday(p, now) + 1;
  return out;
}

// ── Vườn (trúc lâu có sân): trồng mọi loại cây — gieo 1 món làm giống, sau một thời gian thu hoạch nhiều hơn.
//    Nguyên tác: nhà lão Vương có hàng rào tre thương xanh, ruộng rau trước sau, giữa ruộng có giếng. Số liệu game. ──
export const GARDEN_PLOTS: Record<number, number> = { 3: 4, 4: 6 };
export const GARDEN_YIELD: [number, number] = [3, 5];
export const GARDEN_HOURS_PER_VALUE = 1;   // giờ thực theo giá trị cây (cây quý mọc lâu hơn)
export const WELL_SPEED = 1.5;             // có giếng tưới: mọc nhanh gấp rưỡi
export const PLANT_MATS = [
  "intimate-grass", "arrow-bamboo", "blood-sickle-grass", "ginseng-roots", "spear-tip-bamboo", "moonlight-mushroom",
  "smelly-fly-flowers", "nether-grass", "young-autumn-grass", "wind-knot-grass", "upstream-grass", "red-axe-flowers",
  "earth-roots", "underground-moss", "fire-date", "white-python-grass", "thao-duoc",
];
const PLANT_ITEMS = ["nguyet-lan", "nam-rung", "qua-dai", "tre-ten", "cha-la"];
/** Có trồng được không: thực vật (vật phẩm thức ăn cây cỏ, vật liệu thảo mộc) */
export const plantable = (kind: "item" | "mat", id: string) =>
  kind === "item" ? PLANT_ITEMS.includes(id) : PLANT_MATS.includes(id);
const plantValue = (kind: "item" | "mat", id: string) => (kind === "item" ? ITEMS[id]?.price ?? 1 : LOOT_BY_ID[id]?.value ?? 1);
export const growHours = (kind: "item" | "mat", id: string) => Math.max(0.5, (plantValue(kind, id) * GARDEN_HOURS_PER_VALUE) / WELL_SPEED);
export const plotCount = (p: Progress) => (hasFeature(p, "vuon") ? GARDEN_PLOTS[Math.min(4, p.home.house)] ?? 0 : 0);

/** Gieo: lấy 1 món (túi trước, rồi nhà) làm giống */
export function plant(p: Progress, kind: "item" | "mat", id: string, now = Date.now()): Progress {
  if (!atHome(p) || !plantable(kind, id) || (p.home.garden?.length ?? 0) >= plotCount(p)) return p;
  const out = cloneHome(p);
  const bag = kind === "item" ? out.items : out.materials;
  const box = kind === "item" ? out.home.items : out.home.materials;
  if ((bag[id] ?? 0) > 0) bump(bag, id, -1);
  else if ((box[id] ?? 0) > 0) bump(box, id, -1);
  else return p;
  const plot: GardenPlot = { kind, id, readyAt: now + growHours(kind, id) * gardenPenalty(p) * 3600_000 };
  out.home.garden = [...(out.home.garden ?? []), plot];
  return out;
}

/** Thu hoạch mọi luống đã chín: vào nhà nếu còn chỗ, thừa thì vào túi */
export function harvest(p: Progress, now = Date.now(), rand: () => number = Math.random): Progress {
  if (!atHome(p)) return p;
  const ripe = (p.home.garden ?? []).filter((x) => x.readyAt <= now);
  if (!ripe.length) return p;
  const out = cloneHome(p);
  out.home.garden = (p.home.garden ?? []).filter((x) => x.readyAt > now);
  const got: string[] = [];
  for (const x of ripe) {
    const n = GARDEN_YIELD[0] + Math.floor(rand() * (GARDEN_YIELD[1] - GARDEN_YIELD[0] + 1));
    const toHome = Math.min(n, Math.max(0, capacityOfHome(out) - storedCount(out)));
    bump(x.kind === "item" ? out.home.items : out.home.materials, x.id, toHome);
    bump(x.kind === "item" ? out.items : out.materials, x.id, n - toHome);
    got.push(`${x.kind === "item" ? ITEMS[x.id]?.name : LOOT_BY_ID[x.id]?.name} ×${n}`);
  }
  log(out, `Thu hoạch vườn: ${got.join(", ")}.`);
  return out;
}

// ── Cho thuê phòng (trúc lâu ba tầng). Nguyên tác: trúc lâu cho thuê gần như kín phòng, thu nhập đều. Số liệu game. ──
export const RENT_INCOME_PER_HOUR = 2;
export const RENT_INCOME_MAX_HOURS = 48;
export const rentIncome = (p: Progress, now = Date.now()) => {
  if (!hasFeature(p, "cho-thue")) return 0;
  const hours = Math.min(RENT_INCOME_MAX_HOURS, (now - (p.home.rentAt ?? now)) / 3600_000);
  return Math.floor(Math.max(0, hours) * RENT_INCOME_PER_HOUR);
};
export function collectRent(p: Progress, now = Date.now()): Progress {
  const n = rentIncome(p, now);
  if (!atHome(p) || n <= 0) return p;
  const out = cloneHome(p);
  out.nguyenThach += n;
  out.home.rentAt = now;
  log(out, `Thu tiền cho thuê phòng: +${n} nguyên thạch.`);
  return out;
}
