// Biển hoa nguyệt lan (art/flowerSea.ts): trồng hoa theo phối cảnh
import { plantFlowers, SEA, type SeaShape } from "../src/art/flowerSea";
import { seeded } from "../src/game/trade";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };

const shape: SeaShape = {
  ratio: 1290 / 720, horizon: 0.455, nearY: 0.8, personAt: (y) => (y - 0.455) * 0.75,
  farX: [0.17, 0.84], nearX: [-0.04, 1.04], pathX: () => 0.5, pathFarY: 0.55, liveDepth: 1.6,
};
const fl = plantFlowers(shape, seeded("test"));
ok(fl.length > 1000 && fl.length < 20000, `số bông vừa phải: ${fl.length}`);
const live = fl.filter((f) => f.live).length;
ok(live > 50 && live < 700, `bông vẽ lại mỗi khung không quá nhiều (máy yếu): ${live}`);
ok(fl.every((f, i) => i === 0 || fl[i - 1].y <= f.y), "xếp từ xa tới gần");
ok(fl.every((f) => f.y > shape.horizon && f.y < shape.nearY + 0.05), "nằm giữa chân trời và hàng gần nhất");
ok(fl.every((f) => f.h >= SEA.minHeight * SEA.size[0] - 1e-9), "không có bông quá nhỏ");
const nearRow = fl.filter((f) => f.y > 0.75), farRow = fl.filter((f) => f.y < 0.47);
ok(Math.max(...nearRow.map((f) => f.h)) > Math.max(...farRow.map((f) => f.h)) * 5, "gần to, xa nhỏ");
ok(farRow.every((f) => f.x > 0.1 && f.x < 0.9), "ở xa chỉ mọc giữa hai vách hang");
const again = plantFlowers(shape, seeded("test"));
ok(again.length === fl.length && again[10].x === fl[10].x, "cùng hạt giống → cùng biển hoa");
ok(fl.some((f) => f.live && Math.abs(f.x - 0.5) < 0.02 && f.y < 0.6), "hoa dọc đường đi ở xa vẫn được vẽ lại (che chân người)");
ok(!fl.some((f) => f.live && f.y < 0.53), "xa hơn chỗ người tới thì không vẽ lại");
console.log(fail ? fail + " LỖI" : "TẤT CẢ OK"); process.exit(fail ? 1 : 0);
