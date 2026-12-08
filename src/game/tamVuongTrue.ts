// Chân truyền Tam Vương — chỉ người đầu tiên qua vòng 100 mỗi mùa của mỗi cột được nhận (người chơi chốt 2026-12-08, phương án b).
// Nguyên tác: mỗi truyền thừa chỉ một người lấy. Ai là người đầu tiên do kho chung (bảng xếp hạng mùa, trường claimedBy) chốt —
// sau này chuyển lên máy chủ. Qua vòng 100: trạng thái cột ghi `claim: "cho"`; giao diện báo kho chung rồi gọi settleTrueClaim.
import type { Progress } from "./types";
import type { WorldStore } from "./worldStore";
import { newGu } from "./guSystem";
import { addPet } from "./noDao";
import { kvReport, type KvBoard, type Pillar } from "./khuyenVuong";
import { ENEMIES } from "../combat/battle";
import { KV_ROUNDS, KV_TRUE_DOGS } from "../data/khuyenVuong";
import { TV_TRUE_GU } from "../data/tinVuong";
import { BV_TRUE_GU } from "../data/baoVuong";

/** "cho": đã qua vòng 100, chờ kho chung chốt; "nhan": đã nhận chân truyền; "truot": người khác lấy trước */
export type TrueClaim = "cho" | "nhan" | "truot";
const KEY = { khuyen: "khuyenVuong", tin: "tinVuong", bao: "baoVuong" } as const;
const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, 40); };

export const trueClaimOf = (p: Progress, pillar: Pillar): TrueClaim | undefined => p[KEY[pillar]]?.claim;

/** Báo kho chung đã qua vòng 100; trả true nếu ta là người đầu tiên của mùa (kho trả lại bảng sau khi ghi) */
export async function claimTrue(store: WorldStore, season: number, pillar: Pillar, tag: string, name: string, now = Date.now()) {
  const b = (await kvReport(store, season, tag, name, KV_ROUNDS, now, pillar)) as unknown as KvBoard | null;
  return b?.claimedBy?.tag === tag;
}

/** Áp kết quả chốt (bất biến). Thắng: nhận chân truyền của cột; thua: chỉ ghi nhận. Trả tên phần thưởng (nếu có). */
export function settleTrueClaim(p0: Progress, pillar: Pillar, won: boolean, rand: () => number = Math.random): { progress: Progress; reward: string | null } {
  const st = p0[KEY[pillar]];
  if (st?.claim !== "cho") return { progress: p0, reward: null };
  const p: Progress = { ...p0, log: [...p0.log], gu: [...p0.gu], pets: [...(p0.pets ?? [])], [KEY[pillar]]: { ...st, claim: won ? "nhan" : "truot" } };
  if (!won) {
    log(p, "Qua vòng 100 nhưng chân truyền mùa này đã có người lấy trước.");
    return { progress: p, reward: null };
  }
  let reward: string;
  if (pillar === "khuyen") {
    const id = KV_TRUE_DOGS[Math.floor(rand() * KV_TRUE_DOGS.length)];
    const enemy = ENEMIES.find((e) => e.id === id)!;
    const gu = { ...newGu("dog-enslave-gu", "hoang", p.rank), refined: true };
    addPet(p, enemy, false, gu, `kh-${Math.floor(rand() * 1e9)}`);
    p.pets = p.pets.map((x) => (x.enemyId === id ? { ...x, hp: enemy.hp } : x)); // khuyển hoàng theo về còn nguyên khí huyết
    reward = enemy.name;
  } else {
    const id = pillar === "tin" ? TV_TRUE_GU : BV_TRUE_GU;
    const g = newGu(id, "hoang", p.rank);
    p.gu.push(g);
    reward = id;
  }
  log(p, `Chân truyền Tam Vương: ${pillar === "khuyen" ? reward : "nhận Cổ"} — người đầu tiên mùa này qua vòng 100.`);
  return { progress: p, reward };
}
