/** Ảnh nhỏ của một chiêu trong phòng tập: đúng hình, đúng màu sẽ hiện trên sân. Cuộn tới mới vẽ */
import { useEffect, useRef } from "react";
import { art, type Drawn } from "../art/motifSheet";
import { part, type PartId } from "../art/rigSheet";
import { stillBird } from "../art/skillBird";
import { motifOf, pellet } from "../art/skillMotif";
import { stillBlood } from "../art/skillBlood";
import { stillStream } from "../art/skillStream";
import { BEAST_ART } from "../data/beastArt";
import { SPIRIT } from "../screens/main/BoardStage";
import type { Skill } from "./skillInfo";

const SIDE = 112, MID = SIDE / 2, SHOT = new Set<string>(["bangtien", "loithuong", "cotthuong", "quyen", "hoacau"]); // SHOT: hình bay ngang thì đặt chếch lên cho dễ nhìn
/** Lưỡi cong nhọn hai đầu */
const blade = (g: CanvasRenderingContext2D, r: number, bow: number, fat: number) => { g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(bow + fat, 0, 0, r); g.quadraticCurveTo(bow, 0, 0, -r); g.fill(); g.stroke(); };
function draw(g: CanvasRenderingContext2D, s: Skill): boolean {
  const m = motifOf(s.form, s.path)!, c = s.form.c, c2 = s.form.c2 ?? c; g.setTransform(1, 0, 0, 1, 0, 0); g.shadowBlur = 0; g.clearRect(0, 0, SIDE, SIDE);
  if (m === "rong" || m === "ran") {
    const id = m === "rong" ? "rong" : s.form.v?.includes("ret") ? "ret" : "ran", head = part(`${id}-dau` as PartId, c, c2), jaw = part((id === "ret" ? "ret-cang" : `${id}-ham`) as PartId, c, c2); if (!head || !jaw) return false;
    const k = (SIDE - 10) / Math.max(head.w, head.h * 1.25); g.translate((SIDE - head.w * k) / 2 + head.px * k, (SIDE - head.h * 1.2 * k) / 2 + head.py * k); g.scale(k, k);
    for (const y of id === "ret" ? [1, -1] : [1]) { g.save(); g.scale(1, y); g.translate(jaw.dx, jaw.dy); g.rotate(0.1); g.drawImage(jaw.el, -jaw.px, -jaw.py); g.restore(); } g.drawImage(head.el, -head.px, -head.py); return true;
  }
  if (m === "chim") { if (!part("hac-canh", c, c2)) return false; stillBird(g, s.form, MID - 6, MID + 18, s.form.v ? 62 : 74); return true; }
  if (m === "nuoc") { stillStream(g, s.form, MID, MID, SIDE - 12); return true; }
  if (m === "mau") { stillBlood(g, s.form, MID, MID, SIDE - 8); return true; }
  g.translate(MID, MID); g.fillStyle = c; g.strokeStyle = "rgba(20, 14, 10, .75)"; g.lineWidth = 2; g.shadowColor = c; g.shadowBlur = 10;
  if (m === "nguyet") { g.rotate(-0.5); if (s.form.v === "tron") { g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill(); g.stroke(); } else blade(g, 46, 30, 34); return true; }
  if (m === "chem") { g.rotate(0.7); blade(g, 52, 16, 20); return true; }
  if (m === "vuot") { g.rotate(0.5); for (const x of [-24, 0, 24]) { g.save(); g.translate(x - 8, 0); blade(g, 46 - Math.abs(x) * 0.35, 10, 14); g.restore(); } return true; }
  if (m === "anhsang") { const q = g.createRadialGradient(0, 0, 4, 0, 0, 50); q.addColorStop(0, "#fff"); q.addColorStop(0.35, c); q.addColorStop(1, "transparent"); g.fillStyle = q; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 18 : 52; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); return true; }
  g.shadowBlur = 0; if (m === "khidan") { pellet(g, 0, 0, 24, 1); return true; }
  const el = art(m as Drawn, c); if (!el) return false; const turn = SHOT.has(m) ? -0.6 : 0, k = (SIDE - 4) / Math.max(el.width, el.height) * (turn ? 1.1 : 1); g.rotate(turn); g.scale(k, k); g.drawImage(el, -el.width / 2, -el.height / 2); return true;
}

export default function SkillThumb({ s }: { s: Skill }) {
  const ref = useRef<HTMLCanvasElement>(null), still = s.self || s.uses[0] === "ngoai" || !motifOf(s.form, s.path) || ["thu", "bay", "tay", "dan", "troi", "khi"].includes(motifOf(s.form, s.path)!), beast = s.self ? undefined : SPIRIT[[s.form.beast ?? []].flat()[0]];
  useEffect(() => {
    const c = ref.current; if (!c) return; let timer = 0; const go = () => { if (!draw(c.getContext("2d")!, s)) timer = window.setTimeout(go, 250); }; // tranh chưa tải xong thì thử lại
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); go(); } }); o.observe(c); return () => { o.disconnect(); clearTimeout(timer); };
  }, [s]);
  return still ? <img className="train-pic" src={beast ? BEAST_ART[beast].src : s.icon} alt="" loading="lazy" decoding="async" /> : <canvas className="train-pic" ref={ref} width={SIDE} height={SIDE} aria-hidden="true" />;
}
