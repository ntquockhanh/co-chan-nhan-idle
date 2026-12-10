import { CARAVAN_EVERY_MS, CARAVAN_STAY_MS } from "../src/game/trade";
import { CARAVAN_MOVE_MS, alongPath, caravanTrip, legAt } from "../src/game/caravanTrip";
import { CARAVAN_LEGS } from "../src/data/navMap";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

// chia theo mốc: 5 khúc, mỗi mốc đi một khúc trong moveMs cuối của mốc
const L = 5, T = 100, M = 4; // mỗi mốc 20 đơn vị thời gian, đi 4
const at = (e: number) => legAt(e, T, L, M);
const eq = (r: { leg: number; k: number }, leg: number, k: number) => r.leg === leg && near(r.k, k);
ok(eq(at(0), 0, 0), "vừa tới: đứng ở trạm đầu");
ok(eq(at(15), 0, 0), "trước mốc 1: vẫn đứng ở trạm đầu");
ok(eq(at(18), 0, 0.5), "mốc 1: đang đi nửa khúc đầu");
ok(eq(at(20), 0, 1) || eq(at(20), 1, 0), "hết mốc 1: tới trạm 2");
ok(eq(at(30), 0, 1), "giữa mốc 2: đứng ở trạm 2 (cuối khúc đầu)");
ok(eq(at(38), 1, 0.5), "mốc 2: đang đi khúc hai");
ok(eq(at(99.999), 4, 1 - 0.001 / 4), "cuối mốc 5: gần hết khúc cuối");
ok(eq(at(100), 4, 1) && eq(at(500), 4, 1), "quá thời gian: ở cuối khúc cuối");
ok(eq(legAt(30, T, L, 50), 1, 0.5), "moveMs dài hơn mốc: đi suốt mốc");

// theo giờ thật
const start = 1000 * CARAVAN_EVERY_MS; // đầu một khung giờ
const span = CARAVAN_STAY_MS;
ok(eq(caravanTrip(start, L)!, 0, 0), "thương đoàn vừa tới: ở trạm đầu");
ok(eq(caravanTrip(start + span / L - CARAVAN_MOVE_MS / 2, L)!, 0, 0.5), "mốc 1: đi nửa khúc đầu");
ok(eq(caravanTrip(start + CARAVAN_STAY_MS - CARAVAN_MOVE_MS, L)!, L - 2, 1), "còn 8 giây: vẫn đứng ở trạm áp chót");
ok(caravanTrip(start + CARAVAN_STAY_MS - 1, L)!.leg === L - 1 && caravanTrip(start + CARAVAN_STAY_MS - 1, L)!.k > 0.999, "tích tắc cuối: vừa ra tới rìa");
ok(caravanTrip(start + CARAVAN_STAY_MS, L) === null, "hết giờ ở lại: không có đoàn ngựa");
ok(caravanTrip(start - 1, L) === null, "trước khi tới: không có đoàn ngựa");

// điểm trên đường gấp khúc, chia theo độ dài thật
const pts: [number, number][] = [[0, 0], [10, 0], [10, 10]];
const a = alongPath(pts, 0.25, 1, 1), b = alongPath(pts, 0.75, 1, 1);
ok(near(a.x, 5) && near(a.y, 0) && a.dir === 1, "1/4 đường: giữa đoạn đầu, đi sang phải");
ok(near(b.x, 10) && near(b.y, 5), "3/4 đường: giữa đoạn hai");
ok(near(alongPath(pts, 1, 1, 1).y, 10) && near(alongPath(pts, 2, 1, 1).y, 10), "t ≥ 1: dừng ở cuối");
ok(alongPath([[10, 0], [0, 0]], 0.5, 1, 1).dir === -1, "đi sang trái: dir = -1");
// tỉ lệ khung: đoạn dọc trong khung 16:9 ngắn hơn đoạn ngang cùng số %
const w = alongPath([[0, 0], [10, 0], [10, 10]], 0.5, 16, 9);
// ngang 10% × 16 = 160, dọc 10% × 9 = 90 → nửa đường = 125 → x = 125/16
ok(w.y === 0 && near(w.x, 125 / 16), "khung 16:9: nửa đường vẫn ở đoạn ngang (dài hơn)");

// dữ liệu đường: hai bản cùng số khúc, khúc sau bắt đầu ở trạm cuối của khúc trước
ok(CARAVAN_LEGS.tall.length === CARAVAN_LEGS.wide.length, "dọc và ngang cùng số khúc");
for (const legs of [CARAVAN_LEGS.tall, CARAVAN_LEGS.wide]) ok(legs.every((l, i) => !i || String(l[0]) === String(legs[i - 1].at(-1))), "các khúc nối liền nhau");

console.log(fail ? `${fail} lỗi` : "caravanTrip: qua hết");
if (fail) process.exit(1);
