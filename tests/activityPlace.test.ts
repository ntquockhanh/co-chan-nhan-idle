// Bấm nhãn việc đang làm: mỗi việc phải dẫn tới một trang có thật, đúng mục.
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { activityPlace } from "../src/game/activityPlace";
import { ACTIVITY_LABEL, newProgress } from "../src/game/progression";
import { rentRoom, restAtHome } from "../src/game/home";
import { enterSpring } from "../src/game/spring";
import { ELDER_RANK } from "../src/data/secretGround";
import { spotOf } from "../src/data/navMap";
import type { Activity } from "../src/game/types";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const base: any = { ...newProgress(c), pendingEvent: null, injured: false, nguyenThach: 10 };
const at = (a: Activity, more: object = {}) => { const r = activityPlace({ ...base, activity: a, ...more }); return r.part ? `${r.tab}/${r.part}` : r.tab; };

for (const a of Object.keys(ACTIVITY_LABEL) as Activity[]) ok(spotOf(activityPlace({ ...base, activity: a }).tab), `${ACTIVITY_LABEL[a]}: dẫn tới trang có thật`);
ok(at("ren-luyen") === "nhiem-vu/hang-ngay", "rèn luyện → Nhiệm vụ, mục Hằng ngày");
ok(at("luyen-hoa") === "co-trung/luyen", "luyện hoá → Cổ trùng, mục Luyện hóa");
ok(at("suy-dien") === "co-trung/sat-chieu", "suy diễn → Cổ trùng, mục Sát chiêu");
ok(at("nghe-giang") === "giang-duong", "nghe giảng → Giảng đường");
ok(at("tham-hiem") === "tham-hiem" && at("di-duong") === "tham-hiem", "thám hiểm, đi đường → bản đồ");
// tu luyện: thường ở trang Tu luyện, ngồi cạnh nguyên tuyền thì ở Bí địa
ok(at("tu-luyen") === "tu-luyen", "tu luyện → Tu luyện");
const spring = enterSpring({ ...base, rank: ELDER_RANK, activity: "tu-luyen" });
ok(at("tu-luyen", { rank: ELDER_RANK, secret: spring.secret }) === "bi-dia/tuyen", "tu luyện cạnh nguyên tuyền → Bí địa, gian Nguyên tuyền");
// nghỉ: nhà, trừ khi đang thuê phòng mà không chọn nghỉ ở nhà
const idle: any = { ...base, activity: "nghi" };
ok(activityPlace(idle).tab === "nha-o", "nghỉ không chọn chỗ → Nhà");
const rented = rentRoom(idle, "khach-diem");
ok(activityPlace(rented).tab === "khach-diem", "đang thuê phòng → Khách điếm");
ok(activityPlace(rented, Date.now() + 1e10).tab === "nha-o", "hết hạn phòng → Nhà");
ok(activityPlace(restAtHome(rented)).tab === "nha-o", "có phòng nhưng đang nghỉ ở nhà → Nhà");
console.log(fail ? `${fail} LỖI` : "Tất cả qua"); if (fail) process.exit(1);
