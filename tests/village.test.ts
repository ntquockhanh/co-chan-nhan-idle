// Vào sơn trại chỉ khi đứng ở nơi xuất phát (người chơi chốt 2026-12-16): không về nhà từ bất cứ đâu
import { newProgress } from "../src/game/progression";
import { villageBlock } from "../src/game/explore";
import { defaultZoneId } from "../src/data/exploreZones";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 }, createdAt: 0 };
const p0: any = { ...newProgress(c), rank: 3 };

ok(p0.exploreZone === defaultZoneId(p0.areaKey) && villageBlock(c, p0) === null, "nhân vật mới đứng ở Cổng sơn trại: vào được sơn trại");
ok(villageBlock(c, { ...p0, exploreZone: "tms-rung-truc" }) === "Phải về tới Cổng sơn trại mới vào được sơn trại.", "vùng khác trong khu nhà: không vào được");
ok(!!villageBlock(c, { ...p0, areaKey: "vien-dia", exploreZone: "vnc-khuong-son" }), "đứng ở địa danh xa: không vào được");
ok(!!villageBlock(c, { ...p0, areaKey: "thuong-doi", exploreZone: defaultZoneId("thuong-doi") }), "đứng ở khu thương đội: không vào được");
ok(villageBlock(c, { ...p0, travel: { mode: "bo", path: [], areas: [], legSec: [], legCost: [], partial: false, event: false, t: 0, back: "nghi" } }) === "Đang đi đường.", "đang đi đường (kể cả từ cổng): không vào được");

console.log(fail ? `${fail} LỖI` : "village: qua hết");
if (fail) process.exit(1);
