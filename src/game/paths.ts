/**
 * Cảnh giới lưu phái (nhiều lưu phái trên một nhân vật) và bí pháp trộn lưu phái cho sát chiêu.
 *
 * Nguyên tác: cảnh giới lưu phái là nhận thức của Cổ Sư, cô đọng từ kinh nghiệm nuôi, dùng, luyện Cổ.
 * Bậc: bình thường → chuẩn đại sư → đại sư → chuẩn tông sư → tông sư → … Bình thường là mức đa số Cổ Sư đạt cả đời,
 * chuẩn đại sư đã hiếm. Cách tăng trong game (đã chốt với người chơi):
 *  A thực hành (dùng / luyện hóa / nuôi / hợp luyện Cổ) · B sáng tạo sát chiêu (suy diễn) — đường thường, trần Chuẩn đại sư;
 *  C chân truyền · D mộng cảnh — đột phá hiếm (nguồn: bí cảnh, sắp mở), trần phàm cấp MORTAL_REALM_CAP;
 *  E ngộ đạo xuyên lưu phái — lưu phái liên quan cao hơn thì lĩnh ngộ nhanh hơn.
 */
import { GU_GAME } from "../data/guGame";
import {
  DREAM_FAIL_HP, DREAM_SUCCESS, INHERIT_PATHS, LINK_BONUS, MORTAL_REALM_CAP, NORMAL_REALM_CAP, PATH_LINKS, REALM_NAMES, REALM_POWER,
  XP_SIDE_PATH_MULT, XP_TO_QUASI_MASTER,
} from "../data/pathTraits";
import { PATHS, type PathId } from "../data/paths";
export { INHERIT_PATHS };
import type { PathState, Progress } from "./types";

export const newPathState = (): PathState => ({ realm: {}, xp: {}, mix: 1 });

/** Bí pháp trộn lưu phái: vật phẩm, đọc để lĩnh ngộ (nguồn: bí cảnh và nhiệm vụ khó — sẽ mở sau) */
export const MIX_BOOKS: Record<string, number> = { "bi-phap-tron-2": 2, "bi-phap-tron-3": 3, "bi-phap-tron-4": 4 };
export const inheritId = (path: PathId) => `chan-truyen-${path}`;
export const dreamId = (path: PathId) => `mong-canh-${path}`;
export const pathOfInherit = (itemId: string) => INHERIT_PATHS.find((x) => inheritId(x) === itemId);
export const pathOfDream = (itemId: string) => INHERIT_PATHS.find((x) => dreamId(x) === itemId);

export const realmOf = (p: Progress, path: PathId | null | undefined) => (path ? p.paths?.realm[path] ?? 0 : 0);
export const xpOf = (p: Progress, path: PathId | null | undefined) => (path ? p.paths?.xp?.[path] ?? 0 : 0);
export const realmMult = (p: Progress, path: PathId | null | undefined) => 1 + REALM_POWER * realmOf(p, path);
export const realmName = (lv: number) => REALM_NAMES[Math.min(lv, REALM_NAMES.length - 1)];

const score = (p: Progress, path: string) => (p.paths?.realm[path] ?? 0) * 1e6 + (p.paths?.xp?.[path] ?? 0);

/** Lưu phái chính: cảnh giới / lĩnh ngộ cao nhất; chưa có thì theo bản mệnh Cổ, rồi Cổ chiến đấu đầu tiên */
export function mainPath(p: Progress): PathId | null {
  const keys = new Set([...Object.keys(p.paths?.realm ?? {}), ...Object.keys(p.paths?.xp ?? {})]);
  const best = [...keys].filter((k) => score(p, k) > 0).sort((a, b) => score(p, b) - score(p, a))[0];
  if (best) return best as PathId;
  const vital = p.gu.find((g) => g.vital && g.refined);
  if (vital && GU_GAME[vital.defId]?.path) return GU_GAME[vital.defId].path;
  const c = p.gu.find((g) => g.refined && GU_GAME[g.defId]?.combat && GU_GAME[g.defId].path);
  return c ? GU_GAME[c.defId].path : null;
}

/** E: lưu phái liên quan có cảnh giới cao hơn → nhân tốc độ lĩnh ngộ */
export function linkMult(p: Progress, path: PathId) {
  const mine = realmOf(p, path);
  let best = mine;
  for (const grp of PATH_LINKS) if (grp.includes(path)) for (const o of grp) if (o !== path) best = Math.max(best, realmOf(p, o));
  return 1 + LINK_BONUS * Math.max(0, best - mine);
}

/** Hệ số lĩnh ngộ thực nhận: lưu phái phụ × XP_SIDE_PATH_MULT, lưu phái liên quan đã cao thì được cộng (linkMult) */
export const pathXpMult = (p: Progress, path: PathId) => {
  const main = mainPath(p);
  return (main && main !== path ? XP_SIDE_PATH_MULT : 1) * linkMult(p, path);
};
/** Số lĩnh ngộ thực nhận (làm tròn) — để giao diện, nhật ký hiện đúng số */
export const pathXpGain = (p: Progress, path: PathId, amount: number) => Math.round(amount * pathXpMult(p, path));

/** Cộng điểm lĩnh ngộ (đột biến p, sao chép paths trước khi sửa). Đường thường chỉ tới Chuẩn đại sư. */
export function gainPathXp(p: Progress, path: PathId | null | undefined, amount: number, doLog = true) {
  if (!path || amount <= 0 || !p.paths) return;
  const lv = realmOf(p, path);
  if (lv >= NORMAL_REALM_CAP) return; // đường thường đã chạm trần
  const xp = Math.min(XP_TO_QUASI_MASTER, xpOf(p, path) + amount * pathXpMult(p, path));
  p.paths = { ...p.paths, xp: { ...p.paths.xp, [path]: xp }, realm: { ...p.paths.realm } };
  if (xp >= XP_TO_QUASI_MASTER && lv < NORMAL_REALM_CAP) {
    p.paths.realm[path] = NORMAL_REALM_CAP;
    if (doLog) p.log = [`Cảnh giới ${PATHS[path].name} đạt ${realmName(NORMAL_REALM_CAP)}! Muốn tiến xa hơn phải tìm chân truyền hoặc mộng cảnh.`, ...p.log].slice(0, 40);
  }
}

/** Cộng nhiều lưu phái cùng lúc (kết quả trận đấu) — trả về Progress mới */
export function applyPathXp(p: Progress, xp: Record<string, number>): Progress {
  if (!Object.keys(xp).length) return p;
  const next: Progress = { ...p, log: [...p.log] };
  for (const [k, v] of Object.entries(xp)) gainPathXp(next, k as PathId, v);
  return next;
}

/** Đọc bí pháp trộn lưu phái */
export function readMixBook(p: Progress, itemId: string): Progress {
  const n = MIX_BOOKS[itemId];
  if (!n || (p.items[itemId] ?? 0) < 1 || (p.paths?.mix ?? 1) >= n) return p;
  return {
    ...p,
    items: { ...p.items, [itemId]: p.items[itemId] - 1 },
    paths: { ...p.paths, realm: { ...p.paths.realm }, mix: n },
    log: [`Lĩnh ngộ bí pháp trộn ${n} lưu phái: sát chiêu được dùng Cổ của ${n} lưu phái khác nhau.`, ...p.log].slice(0, 40),
  };
}

/** C · chân truyền: đọc là tăng một bậc (vượt trần đường thường, tới trần phàm cấp) */
export function readInheritance(p: Progress, itemId: string): Progress {
  const path = pathOfInherit(itemId);
  if (!path || (p.items[itemId] ?? 0) < 1 || realmOf(p, path) >= MORTAL_REALM_CAP) return p;
  const lv = realmOf(p, path) + 1;
  return {
    ...p,
    items: { ...p.items, [itemId]: p.items[itemId] - 1 },
    paths: { ...p.paths, realm: { ...p.paths.realm, [path]: lv }, xp: { ...p.paths.xp, [path]: Math.max(xpOf(p, path), XP_TO_QUASI_MASTER) } },
    log: [`Đọc chân truyền ${PATHS[path].name}: cảnh giới lên ${realmName(lv)}.`, ...p.log].slice(0, 40),
  };
}

/** D · mộng cảnh: thành thì tăng một bậc; thất bại tổn hồn phách (mất khí huyết, trọng thương). maxHp truyền vào để tránh vòng import. */
export function enterDream(p: Progress, itemId: string, maxHp: number, rand: () => number = Math.random): { progress: Progress; message: string } {
  const path = pathOfDream(itemId);
  if (!path || (p.items[itemId] ?? 0) < 1 || realmOf(p, path) >= MORTAL_REALM_CAP || p.injured) return { progress: p, message: "" };
  const base: Progress = { ...p, items: { ...p.items, [itemId]: p.items[itemId] - 1 } };
  if (rand() < DREAM_SUCCESS) {
    const lv = realmOf(p, path) + 1;
    const msg = `Thoát khỏi mộng cảnh ${PATHS[path].name}: cảnh giới lên ${realmName(lv)}!`;
    return { progress: { ...base, paths: { ...p.paths, realm: { ...p.paths.realm, [path]: lv }, xp: { ...p.paths.xp, [path]: Math.max(xpOf(p, path), XP_TO_QUASI_MASTER) } }, log: [msg, ...p.log].slice(0, 40) }, message: msg };
  }
  const msg = `Lạc trong mộng cảnh ${PATHS[path].name}, hồn phách tổn thương: −${Math.round(DREAM_FAIL_HP * 100)}% khí huyết, trọng thương.`;
  return { progress: { ...base, hp: Math.max(1, p.hp - maxHp * DREAM_FAIL_HP), injured: true, activity: "nghi", log: [msg, ...p.log].slice(0, 40) }, message: msg };
}
