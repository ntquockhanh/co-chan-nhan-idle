/**
 * Tư thế của nhân vật trong trận tự né đòn: chọn dáng theo kiểu hiệu ứng, quay về phía con thú, tính điểm phát chiêu (đầu ngón tay, bàn tay, bàn chân).
 * Tư thế là game tự đặt (nguyên tác không tả từng thế tay). Chỉ để nhìn, không đụng luật trận.
 */
import type { DodgeSession } from "../combat/dodge";
import { FIGHT_BACK, FIGHT_TIP, type FightPose } from "../data/fightArt";
import { lookOf, type Look } from "./dodgeFx";

export const HERO_H = 132;            // chiều cao khung dáng chuẩn trên sân
export const FRAME_H = 439;           // chiều cao khung ấy trong ảnh
const PX = HERO_H / FRAME_H;          // một điểm ảnh của dáng = chừng này đơn vị sân
const SOLE = 14;                      // đế giày nằm dưới tâm chân
const BACK_SLOPE = 0.9;               // thú ở chếch lên dốc hơn mức này thì dùng dáng nhìn từ sau lưng
const LUNGE = 5;                      // nhoài tới lúc ra đòn: nhỏ thôi, người không được rời khỏi vòng chân (vùng chạm)
const LEAN = 0.26, LEAN_BACK = 0.12;   // nghiêng người tối đa theo hướng đòn (rad); dáng sau lưng tay đã chỉ lên sẵn
export const HIP = 58;                // tâm nghiêng: hông, để thân luôn nằm trên vòng chân

/** Thế ra đòn: [đòn thường, đổi qua lại], sát chiêu */
const STRIKE: Record<Look, [FightPose[], FightPose]> = {
  trang: [["chem"], "nhay"], gio: [["chem", "da"], "nhay"], nuoc: [["chem", "nem"], "chieu"], bang: [["thuong"], "dat"],
  thuong: [["thuong"], "thuong"], quyen: [["dam", "moc", "da"], "dat"], sao: [["thuong", "troi"], "troi"], lua: [["nem"], "chieu"],
  set: [["troi"], "troi"], la: [["nem", "an"], "an"], khoi: [["an"], "an"], nut: [["vuot"], "vuot"],
};
const AIMED = new Set<FightPose>(["chem", "nhay", "thuong", "nem", "vuot", "dam", "chieu", "da"]); // thế đánh thẳng: người nghiêng theo đường đánh

/** `to`: giữa thân con thú, chỗ chiêu nhắm tới */
export interface Stance { to: { x: number; y: number }; pose: FightPose; face: 1 | -1; lean: number; x: number; y: number; ang: number; tip: { x: number; y: number }; k: number }
export function stanceOf(w: DodgeSession["w"], won: boolean, bodyY = w.foes[0].y - 30): Stance {
  const h = w.hero, f = w.foes[0], act = h.cast > 0 ? h.act : null;
  const dx = f.x - h.x, dy = bodyY - (h.y - 40), ang = Math.atan2(dy, dx), k = act ? 1 - h.cast / act.dur : 0;
  const run = h.moving && !(act?.big), sideways = Math.abs(run ? Math.cos(h.go) : dx), up = -(run ? Math.sin(h.go) : dy);
  let pose: FightPose = "thu";
  if (won) pose = "thang";
  else if (h.stun > 0 || h.hurt > 0 || act?.kind === "hong") pose = "trung";
  else if (run) pose = "chay";
  else if (act?.kind === "thu") pose = "do";
  else if (act?.kind === "hoi") pose = "tu";
  else if (act) { const [normal, big] = STRIKE[lookOf(act.path)]; pose = act.big ? big : normal[act.n % normal.length]; }
  const back = sideways < up * BACK_SLOPE ? FIGHT_BACK[pose] : undefined;
  const face: 1 | -1 = run ? h.face : Math.abs(dx) < 6 ? h.face : dx > 0 ? 1 : -1;
  // hướng đòn nhìn trong khung đã lật mặt: 0 = thẳng trước mặt, dương = chúc xuống
  const tilt = Math.atan2(dy, Math.abs(dx)), most = back ? LEAN_BACK : LEAN, lean = act && AIMED.has(pose) ? Math.max(-most, Math.min(most, tilt * 0.4)) : 0;
  const beat = act ? Math.sin(Math.PI * Math.min(1, k * 1.5)) : 0; // nhún: bước tới theo hướng đòn rồi thu về
  const push = act && AIMED.has(pose) ? LUNGE * beat : 0, hop = pose === "nhay" ? 20 * beat : pose === "moc" ? 10 * beat : 0;
  const x = h.x + Math.cos(ang) * push, y = h.y + SOLE + Math.sin(ang) * push - hop;
  const [tx, ty] = FIGHT_TIP[back ?? pose] ?? [90, 280], c = Math.cos(lean), s = Math.sin(lean), px = tx * PX, py = HIP - ty * PX;
  return { to: { x: f.x, y: bodyY }, pose: back ?? pose, face, lean, x, y, ang, k, tip: { x: x + face * (px * c - py * s), y: y - HIP + px * s + py * c } };
}
