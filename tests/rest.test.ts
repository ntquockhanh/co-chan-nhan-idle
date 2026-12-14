const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { newProgress, setActivity } from "../src/game/progression";
import { HOME_REST_MULT, RENTS, rentRoom, restAtHome, staminaRentMult } from "../src/game/home";
import { maxStaminaOf, staminaRegenOf, tickStamina } from "../src/game/vitality";
import { loadSave } from "../src/game/save";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const c: any = { name: "Giáp", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 50 } };
const base: any = { ...newProgress(c), activity: "nghi", pendingEvent: null, injured: false, stamina: 0, nguyenThach: 10 };
const r0 = staminaRegenOf(base);

ok(Object.keys(RENTS).join() === "khach-diem", "chỉ còn khách điếm, đã bỏ phòng trọ");
// nghỉ ở nhà ×1.5
const h = restAtHome(base);
ok(h.home.rest && Math.abs(staminaRegenOf(h) / r0 - HOME_REST_MULT) < 1e-9, "nghỉ ở nhà: thể lực hồi ×1.5");
ok(!base.home.rest, "không sửa object cũ");
// đang thám hiểm thì không nghỉ ở nhà được (không có nhà ở ngoài núi)
const ex: any = { ...base, activity: "tham-hiem" };
ok(restAtHome(ex) === ex, "đang thám hiểm: bấm nghỉ ở nhà không có tác dụng");
ok(restAtHome(setActivity({ ...base, activity: "tu-luyen" }, "nghi")).home.rest, "đang tu luyện: chuyển sang nghỉ ở nhà được");
// làm việc khác thì thôi nghỉ ở nhà
const busy: any = { ...h, activity: "tu-luyen", home: { ...h.home } };
ok(staminaRentMult(busy) === 1, "tu luyện: không còn ×1.5");
tickStamina(busy, 1, false);
ok(!busy.home.rest, "tick tự tắt cờ nghỉ ở nhà khi làm việc khác");
ok(staminaRentMult({ ...busy, activity: "nghi" }) === 1, "quay lại nghỉ thường: không tự có ×1.5");
// khách điếm ×2, thuê 2◆
const now = Date.now();
const k = rentRoom(base, "khach-diem", now);
ok(k.nguyenThach === 8 && Math.abs(staminaRegenOf(k) / r0 - 2) < 1e-9, "khách điếm: 2◆, thể lực hồi ×2");
ok(rentRoom({ ...base, nguyenThach: 1 }, "khach-diem") .nguyenThach === 1, "thiếu tiền thì không thuê được");
ok(rentRoom(base, "phong-tro").nguyenThach === 10, "phòng trọ không còn thuê được");
// không cộng dồn: đang thuê khách điếm mà nghỉ ở nhà vẫn ×2
ok(staminaRentMult(restAtHome(k)) === 2, "khách điếm + nghỉ ở nhà: lấy cái cao hơn (×2)");
// save cũ: đang thuê phòng trọ → bỏ; thiếu cờ rest → false
const old: any = { ...newProgress(c) }; old.home = { ...old.home, rent: { kind: "phong-tro", until: now + 3600_000 } }; delete old.home.rest;
LS["ccn-save-v1"] = JSON.stringify({ version: 1, character: c, progress: old, lastSaved: now });
const ld: any = loadSave();
ok(ld && ld.progress.home.rent === null && ld.progress.home.rest === false, "save cũ: bỏ phòng trọ đang thuê, rest = false");
ok(maxStaminaOf(base) > 0, "thể lực tối đa vẫn bình thường");
console.log(fail ? `${fail} LỖI` : "rest: qua hết");
if (fail) process.exit(1);
