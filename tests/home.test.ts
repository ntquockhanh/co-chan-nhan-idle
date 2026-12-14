const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress } from "../src/game/progression";
import { FENCE_LEVELS, HOUSE_LEVELS, STARTER_HOUSE, buildFence, hasFeature, buyHouse, capacityOfHome, fenceLevel, lodgingName, moveGood, moveStones } from "../src/game/home";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };

const p0: any = { ...newProgress(c), activity: "nghi", pendingEvent: null };
ok(p0.home.house === 0 && lodgingName(p0) === STARTER_HOUSE.name, "mới vào: có nhà nhỏ cấp sẵn");
ok(capacityOfHome(p0) >= STARTER_HOUSE.capacity, "nhà nhỏ chứa được đồ");
ok(hasFeature(p0, "bu-nhin") && !hasFeature(p0, "vuon"), "hình nộm có từ đầu, vườn thì chưa");
// cất đồ được ở mọi chuyển (không còn hạn nhất chuyển)
const p2: any = { ...p0, rank: 3, materials: { "thanh-mao-co": 50 }, nguyenThach: 100 };
const s1 = moveGood(p2, "mat", "thanh-mao-co", 50, true);
ok((s1.home.materials["thanh-mao-co"] ?? 0) === Math.min(50, capacityOfHome(p2)), "tam chuyển vẫn cất được, tới hết sức chứa");
ok(moveStones(p2, 100, true).home.stones === 100, "cất nguyên thạch ở nhà nhỏ");
// nhà nhỏ chỉ chứa đồ: không có chức năng của trúc lâu, mua trúc lâu nhỏ vẫn mất tiền như cũ
const rich: any = { ...p0, nguyenThach: HOUSE_LEVELS[0].price + FENCE_LEVELS[0].price };
const b1 = buyHouse(rich);
ok(b1.home.house === 1 && b1.nguyenThach === FENCE_LEVELS[0].price, "mua Trúc lâu nhỏ vẫn tốn đủ giá");
// hàng rào dựng được ở nhà nhỏ
const f1 = buildFence({ ...p0, nguyenThach: FENCE_LEVELS[0].price });
ok(fenceLevel(f1) === 1 && f1.nguyenThach === 0, "nhà nhỏ dựng được hàng rào");
console.log(fail ? `${fail} LỖI` : "home: qua hết");
if (fail) process.exit(1);
