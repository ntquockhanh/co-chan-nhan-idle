/**
 * Sân diễn trận đấu phong cách thủy mặc Thanh Mao Sơn Chiến:
 * - Nền canvas rừng trúc sương mù, trăng mờ, lá trúc bay.
 * - Lớp canvas VFX thời gian thực: Nguyệt Nhận / luồng chiêu theo màu lưu phái, vòng xung kích, hạt bùng nổ, xoáy chân nguyên.
 * - Rung màn hình theo lực đánh, hào quang Hộ thể ngọc bích, chữ sát thương bay kịch tính và âm thanh Web Audio.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Character } from "../../game/types";
import type { BattleEvent, BattleOutcome, EnemyDef } from "../../combat/battle";
import type { StatusId } from "../../data/pathTraits";
import { beastParts, figureParts, toDataUri } from "../../art/ink";
import { FX_CATALOG, battleAttackFx, statusFxOf, type FxId } from "../../art/pixelFx";
import PixelFxCanvas from "../PixelFxCanvas";
import ShanshuiCanvas, { regionShanshuiScene } from "../ShanshuiCanvas";
import type { RegionId } from "../../data/regions";
import { CHAR_ART } from "../../data/charArt";
import { BEAST_ART } from "../../data/beastArt";
<<<<<<< Updated upstream
import { GU_GAME } from "../../data/guGame";
import { guArtOf } from "../../data/guArt";
=======
import { GU_GAME, ITEMS } from "../../data/guGame";
>>>>>>> Stashed changes
import { KILLER_MOVES } from "../../data/killerMoves";
import { PATHS, type PathId } from "../../data/paths";
import { FIGHT_ART, FIGHT_FRAME, type FightPose } from "../../data/fightArt";
import { playBattleSfx } from "../../combat/battleSfx";
import { drawInkFx, inkFxOfPath, type InkFx, type InkFxKind } from "../../combat/inkFx";

/** Màu chiêu theo lưu phái của Cổ (tên Cổ) hoặc của Cổ hạch tâm (tên sát chiêu) */
const SKILL_COLOR: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const g of Object.values(GU_GAME)) {
    if (g.path && PATHS[g.path]) m[g.name] = PATHS[g.path].color;
    if (g.combat && g.path && PATHS[g.path]) m[g.combat.skill] = PATHS[g.path].color;
  }
  for (const k of KILLER_MOVES) {
    const g = GU_GAME[k.core];
    if (g?.path && PATHS[g.path]) m[k.name] = PATHS[g.path].color;
  }
  return m;
})();
/** Lưu phái của Cổ / sát chiêu để chọn hiệu ứng pixelfx tương ứng */
const SKILL_PATH: Record<string, PathId> = (() => {
  const m: Record<string, PathId> = {};
  for (const g of Object.values(GU_GAME)) {
    if (g.path) m[g.name] = g.path;
    if (g.combat && g.path) m[g.combat.skill] = g.path;
  }
  for (const k of KILLER_MOVES) {
    const g = GU_GAME[k.core];
    if (g?.path) m[k.name] = g.path;
  }
  return m;
})();
/** Thông tin Cổ trùng theo tên chiêu / tên Cổ / tên sát chiêu để hiện hình Cổ khi thúc giục */
const SKILL_GU: Record<string, { id: string; name: string; src: string; color: string }> = (() => {
  const m: Record<string, { id: string; name: string; src: string; color: string }> = {};
  for (const g of Object.values(GU_GAME)) {
    const color = (g.path && PATHS[g.path]?.color) ?? "#c89b3c";
    const info = { id: g.id, name: g.name, src: guArtOf(g.id, g.path), color };
    m[g.name] = info;
    if (g.combat) m[g.combat.skill] = info;
  }
  for (const k of KILLER_MOVES) {
    const g = GU_GAME[k.core];
    if (g) {
      const color = (g.path && PATHS[g.path]?.color) ?? "#c89b3c";
      m[k.name] = { id: g.id, name: g.name, src: guArtOf(g.id, g.path), color };
    }
  }
  return m;
})();
const skillColor = (name: string) => SKILL_COLOR[name] ?? null;
/** Lưu phái theo tên Cổ / tên chiêu Cổ / tên sát chiêu (chọn hiệu ứng nét mực) */
const SKILL_PATH: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const g of Object.values(GU_GAME)) {
    if (!g.path) continue;
    m[g.name] = g.path;
    if (g.combat) m[g.combat.skill] = g.path;
  }
  for (const k of KILLER_MOVES) { const p = GU_GAME[k.core]?.path; if (p) m[k.name] = p; }
  // vật phẩm ném (Tiêu Lôi Thổ Đậu → sét)
  for (const it of Object.values(ITEMS)) if (it.bomb) m[it.name] = it.bomb.path;
  return m;
})();

const BEAT = 920, BEAT_FAST = 640, BEAT_RUSH = 5;
const HERO_REF_H = 121, BEAST_W_DEFAULT = 130;

type Float = { id: number; side: "p" | "e"; text: string; tone: "dmg" | "crit" | "heal" | "miss" | "info" | "move" };
type Act = { id: number; p: string; e: string; color?: string };

type VfxItem =
  | { type: "particle"; x: number; y: number; vx: number; vy: number; size: number; color: string; life: number; decay: number }
  | { type: "ring"; x: number; y: number; r: number; maxR: number; color: string; life: number; decay: number }
  | { type: "blade"; x: number; y: number; tx: number; ty: number; color: string; progress: number; crescent: boolean };

function stageEvent(ev: BattleEvent, id: number, enemyPath?: PathId): {
  act: Act;
  floats: Omit<Float, "id">[];
  shake?: "light" | "heavy";
<<<<<<< Updated upstream
  vfx?: { kind: "blade" | "claw" | "burst" | "shield" | "heal"; side: "p" | "e"; color: string; crescent?: boolean };
  pfx?: { fx: FxId; side: "p" | "e"; flip?: boolean };
  guCast?: { id: string; name: string; src: string; color: string };
=======
  vfx?: { kind: "blade" | "claw" | "burst" | "shield" | "heal"; side: "p" | "e"; color: string; crescent?: boolean; ink?: InkFxKind | null };
>>>>>>> Stashed changes
} {
  const act: Act = { id, p: "", e: "" };
  const floats: Omit<Float, "id">[] = [];
  if (ev.type === "attack") {
    const mine = ev.actor !== "enemy";
    const tgt: "p" | "e" = mine ? "e" : "p";
    act[mine ? "p" : "e"] = "atk";
    act[tgt] = ev.dodged ? "dodge" : "hit";
    const col = mine ? (skillColor(ev.skill) ?? "#f59e0b") : "#ef4444";
    const isCrescent = /nguyệt/i.test(ev.skill);
    if (mine) {
      playBattleSfx(skillColor(ev.skill) ? "gu" : "impact");
    } else {
      playBattleSfx("impact");
    }
    floats.push(
      ev.dodged
        ? { side: tgt, text: "Né!", tone: "miss" }
        : { side: tgt, text: `${ev.crit ? "Bạo kích " : ""}−${ev.damage}`, tone: ev.crit ? "crit" : "dmg" }
    );
    if (ev.status && !ev.dodged) floats.push({ side: tgt, text: ev.status, tone: "info" });
    return {
      act: { ...act, color: col },
      floats,
      shake: ev.dodged ? undefined : ev.crit || ev.damage >= 28 ? "heavy" : "light",
      vfx: mine
<<<<<<< Updated upstream
        ? { kind: skillColor(ev.skill) ? "blade" : "burst", side: "e", color: col, crescent: isCrescent }
        : { kind: "claw", side: "p", color: "#ef4444" },
      pfx: ev.dodged
        ? undefined
        : {
            fx: battleAttackFx(mine ? SKILL_PATH[ev.skill] : enemyPath, ev.skill, ev.crit, !mine),
            side: tgt,
            flip: !mine,
          },
      guCast: mine ? SKILL_GU[ev.skill] : undefined,
=======
        ? { kind: skillColor(ev.skill) ? "blade" : "burst", side: "e", color: col, crescent: isCrescent, ink: inkFxOfPath(SKILL_PATH[ev.skill]) }
        : { kind: "claw", side: "p", color: "#ef4444", ink: "vuot" },
>>>>>>> Stashed changes
    };
  }
  if (ev.type === "move") {
    act.p = ev.fail ? "fail" : "cast";
    const col = skillColor(ev.name) ?? (ev.shield ? "#10b981" : "#f59e0b");
    playBattleSfx(ev.shield ? "shield" : ev.heal ? "heal" : "move");
    floats.push({ side: "p", text: ev.fail ? `${ev.name} hỏng!` : ev.name, tone: "move" });
    if (ev.heal) floats.push({ side: "p", text: `+${ev.heal} Khí huyết`, tone: "heal" });
    if (ev.shield) floats.push({ side: "p", text: `+${ev.shield} Hộ thể`, tone: "heal" });
    return {
      act: { ...act, color: col },
      floats,
      shake: ev.fail ? "light" : undefined,
      vfx: { kind: ev.shield ? "shield" : ev.heal ? "heal" : "burst", side: "p", color: col },
      pfx: ev.fail
        ? undefined
        : ev.shield
          ? { fx: "divine-shield", side: "p" }
          : ev.heal
            ? { fx: "healing-bloom", side: "p" }
            : { fx: battleAttackFx(SKILL_PATH[ev.name], ev.name), side: "e" },
      guCast: ev.fail ? undefined : SKILL_GU[ev.name],
    };
  }
  if (ev.type === "escape") {
    act.p = ev.success ? "flee" : "stumble";
    floats.push({ side: "p", text: ev.success ? "Thoát thân!" : "Chạy không thoát", tone: "info" });
    return { act, floats };
  }
  if (ev.type === "status") {
    const side = ev.target === "enemy" ? "e" : "p";
    act[side] = "hit";
    floats.push({ side, text: ev.text.length > 24 ? ev.text.slice(0, 22) + "…" : ev.text, tone: "info" });
    return { act, floats, shake: "light", vfx: { kind: "burst", side, color: "#a855f7" }, pfx: { fx: "cursed", side } };
  }
  return { act, floats };
}

export default function BattleStage({
  c,
  enemy,
  events,
  outcome,
  playerShield = 0,
  enemyShield = 0,
  playerSt,
  enemySt,
  enemyPath,
  regionId,
  fast = false,
  onBusyChange,
}: {
  c: Character;
  enemy: EnemyDef;
  events: BattleEvent[];
  outcome?: BattleOutcome;
  playerShield?: number;
  enemyShield?: number;
  playerSt?: Partial<Record<StatusId, { turns: number }>>;
  enemySt?: Partial<Record<StatusId, { turns: number }>>;
  enemyPath?: PathId;
  regionId?: RegionId;
  /** Bật tốc độ nhanh 2× khi người chơi muốn đánh lẹ */
  fast?: boolean;
  /** Báo cho màn chiến đấu biết sân diễn còn đang chạy hiệu ứng hay đã xong */
  onBusyChange?: (busy: boolean) => void;
}) {
  const seen = useRef(events.length);
  const queue = useRef<BattleEvent[]>([]);
  const nextId = useRef(0);
  const [act, setAct] = useState<Act>({ id: -1, p: "", e: "" });
  const [floats, setFloats] = useState<Float[]>([]);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState<"" | "light" | "heavy">("");
  const [pfxList, setPfxList] = useState<{ id: number; fx: FxId; side: "p" | "e"; flip?: boolean }[]>([]);
  const [guCasts, setGuCasts] = useState<{ key: number; name: string; src: string; color: string }[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const vfxRef = useRef<HTMLCanvasElement>(null);
  const vfxItems = useRef<VfxItem[]>([]);
  /** hiệu ứng nét mực (combat/inkFx.ts) đang chạy */
  const inkItems = useRef<InkFx[]>([]);
  const inkSeed = useRef(1);
  const outcomePlayed = useRef(false);

  if (events.length > seen.current) {
    queue.current.push(...events.slice(seen.current));
    seen.current = events.length;
  }
  const pending = queue.current.length;

  // Vẽ nền rừng trúc Thanh Mao Sơn + lớp VFX trên canvas
  useEffect(() => {
    const stage = stageRef.current;
    const bg = bgRef.current;
    const vfx = vfxRef.current;
    if (!stage || !bg || !vfx) return;
    const bgCtx = bg.getContext("2d");
    const vfxCtx = vfx.getContext("2d");
    if (!bgCtx || !vfxCtx) return;

    let bamboo: { x: number; w: number; ph: number; a: number }[] = [];
    const leaves = Array.from({ length: 18 }, () => ({
      x: Math.random() * 640,
      y: Math.random() * 260,
      vx: -0.35 - Math.random() * 0.5,
      vy: 0.28 + Math.random() * 0.45,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.03,
      size: 5 + Math.random() * 6,
      a: 0.16 + Math.random() * 0.25,
    }));

    const resize = () => {
      const r = stage.getBoundingClientRect();
      const w = Math.max(300, Math.round(r.width));
      const h = Math.max(180, Math.round(r.height));
      bg.width = w; bg.height = h;
      vfx.width = w; vfx.height = h;
      const count = Math.max(6, Math.floor(w / 95));
      bamboo = Array.from({ length: count }, (_, i) => ({
        x: (i / count) * w + ((i * 37) % 45) - 20,
        w: 5 + ((i * 13) % 8),
        ph: i * 1.1,
        a: 0.09 + ((i * 7) % 10) * 0.012,
      }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let raf = 0;
    const draw = (time: number) => {
      const w = bg.width, h = bg.height;
      // Nền trời tranh thủy mặc giấy tuyên ấm (để cả nhân vật lẫn thú mực tối đều nổi bật tự nhiên)
      const sky = bgCtx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#ede4ce");
      sky.addColorStop(0.58, "#e3d7bc");
      sky.addColorStop(1, "#d3c4a5");
      bgCtx.fillStyle = sky;
      bgCtx.fillRect(0, 0, w, h);

      // Vầng trăng nhạt & sương sáng sau đỉnh núi
      const mx = w * 0.72, my = h * 0.28;
      const mg = bgCtx.createRadialGradient(mx, my, 10, mx, my, Math.min(w, h) * 0.65);
      mg.addColorStop(0, "rgba(255, 252, 242, 0.85)");
      mg.addColorStop(0.45, "rgba(246, 238, 218, 0.35)");
      mg.addColorStop(1, "rgba(246, 238, 218, 0)");
      bgCtx.fillStyle = mg;
      bgCtx.fillRect(0, 0, w, h);

      // Rặng núi thủy mặc xa (mực loãng)
      bgCtx.fillStyle = "rgba(74, 66, 52, 0.16)";
      bgCtx.beginPath();
      bgCtx.moveTo(0, h);
      bgCtx.lineTo(0, h * 0.68);
      bgCtx.quadraticCurveTo(w * 0.22, h * 0.42, w * 0.46, h * 0.64);
      bgCtx.quadraticCurveTo(w * 0.72, h * 0.36, w, h * 0.6);
      bgCtx.lineTo(w, h);
      bgCtx.closePath();
      bgCtx.fill();

      // Lớp núi gần mờ hơn
      bgCtx.fillStyle = "rgba(56, 50, 38, 0.11)";
      bgCtx.beginPath();
      bgCtx.moveTo(0, h);
      bgCtx.lineTo(0, h * 0.78);
      bgCtx.quadraticCurveTo(w * 0.32, h * 0.62, w * 0.62, h * 0.76);
      bgCtx.quadraticCurveTo(w * 0.86, h * 0.64, w, h * 0.74);
      bgCtx.lineTo(w, h);
      bgCtx.closePath();
      bgCtx.fill();

      // Thân trúc thủy mặc đung đưa
      for (const b of bamboo) {
        const sway = Math.sin(time * 0.0008 + b.ph) * 10;
        bgCtx.strokeStyle = `rgba(52, 68, 56, ${b.a * 0.9})`;
        bgCtx.lineWidth = b.w;
        bgCtx.beginPath();
        bgCtx.moveTo(b.x, h);
        bgCtx.quadraticCurveTo(b.x + sway * 0.5, h * 0.5, b.x + sway, 0);
        bgCtx.stroke();
      }

      // Lá trúc bay
      for (const l of leaves) {
        l.x += l.vx + Math.sin(time * 0.001 + l.y * 0.02) * 0.25;
        l.y += l.vy;
        l.rot += l.vrot;
        if (l.y > h + 14) { l.y = -14; l.x = Math.random() * w; }
        if (l.x < -14) l.x = w + 14;
        bgCtx.save();
        bgCtx.translate(l.x, l.y);
        bgCtx.rotate(l.rot);
        bgCtx.fillStyle = `rgba(60, 102, 78, ${l.a * 0.95})`;
        bgCtx.beginPath();
        bgCtx.ellipse(0, 0, l.size, l.size * 0.25, 0, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }

      // Cập nhật & vẽ VFX
      vfxCtx.clearRect(0, 0, vfx.width, vfx.height);
      const list = vfxItems.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i];
        if (it.type === "particle") {
          it.x += it.vx; it.y += it.vy;
          it.vx *= 0.95; it.vy *= 0.95;
          it.life -= it.decay;
          if (it.life <= 0) { list.splice(i, 1); continue; }
          vfxCtx.save();
          vfxCtx.globalAlpha = it.life;
          vfxCtx.fillStyle = it.color;
          vfxCtx.shadowBlur = 10;
          vfxCtx.shadowColor = it.color;
          vfxCtx.beginPath();
          vfxCtx.arc(it.x, it.y, it.size, 0, Math.PI * 2);
          vfxCtx.fill();
          vfxCtx.restore();
        } else if (it.type === "ring") {
          it.r += (it.maxR - it.r) * 0.22;
          it.life -= it.decay;
          if (it.life <= 0) { list.splice(i, 1); continue; }
          vfxCtx.save();
          vfxCtx.globalAlpha = it.life;
          vfxCtx.strokeStyle = it.color;
          vfxCtx.lineWidth = 3.5 * it.life;
          vfxCtx.shadowBlur = 14;
          vfxCtx.shadowColor = it.color;
          vfxCtx.beginPath();
          vfxCtx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
          vfxCtx.stroke();
          vfxCtx.restore();
        } else if (it.type === "blade") {
          it.progress += 0.085;
          const cx = it.x + (it.tx - it.x) * it.progress;
          const cy = it.y + (it.ty - it.y) * it.progress;
          if (Math.random() < 0.75) {
            list.push({
              type: "particle", x: cx, y: cy + (Math.random() - 0.5) * 16,
              vx: -2.2, vy: (Math.random() - 0.5) * 2, size: 2.3, color: it.color, life: 0.7, decay: 0.06,
            });
          }
          vfxCtx.save();
          vfxCtx.translate(cx, cy);
          vfxCtx.shadowBlur = 20;
          vfxCtx.shadowColor = it.color;
          vfxCtx.fillStyle = "#f0f9ff";
          vfxCtx.beginPath();
          if (it.crescent) {
            vfxCtx.arc(0, 0, 24, -Math.PI * 0.45, Math.PI * 0.45, false);
            vfxCtx.arc(-9, 0, 20, Math.PI * 0.4, -Math.PI * 0.4, true);
          } else {
            vfxCtx.ellipse(0, 0, 22, 7, 0, 0, Math.PI * 2);
          }
          vfxCtx.closePath();
          vfxCtx.fill();
          vfxCtx.restore();
          if (it.progress >= 1) {
            for (let k = 0; k < 22; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 1.6 + Math.random() * 5.2;
              list.push({ type: "particle", x: it.tx, y: it.ty, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 2 + Math.random() * 3.5, color: it.color, life: 1, decay: 0.03 + Math.random() * 0.025 });
            }
            list.push({ type: "ring", x: it.tx, y: it.ty, r: 8, maxR: 72, color: it.color, life: 1, decay: 0.05 });
            list.splice(i, 1);
          }
        }
      }
      inkItems.current = inkItems.current.filter((f) => drawInkFx(vfxCtx, f, performance.now()));
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const spawnVfx = (v: NonNullable<ReturnType<typeof stageEvent>["vfx"]>) => {
    const el = vfxRef.current;
    if (!el) return;
    const w = el.width, h = el.height;
    const px = w * 0.24, py = h * 0.56;
    const ex = w * 0.76, ey = h * 0.56;
    const tx = v.side === "e" ? ex : px;
    const ty = v.side === "e" ? ey : py;
    const list = vfxItems.current;

    if (v.ink) {
      // nét mực: chém / vuốt / sét / nước (cỡ theo chiều cao sân, nhân vật cao ~ nửa sân)
      const fromP = v.side === "e";
      inkItems.current.push({
        kind: v.ink, x0: fromP ? px + 24 : ex - 24, y0: (fromP ? py : ey) - 8, x1: tx, y1: ty - 6,
        scale: Math.max(0.8, Math.min(1.6, h / 240)), seed: inkSeed.current++, start: performance.now(),
      });
      return;
    }
    if (v.kind === "blade") {
      list.push({ type: "blade", x: px + 24, y: py - 8, tx, ty, color: v.color, progress: 0, crescent: !!v.crescent });
    } else if (v.kind === "claw") {
      for (let i = 0; i < 18; i++) {
        list.push({ type: "particle", x: ex - Math.random() * 30, y: ey + (Math.random() - 0.5) * 44, vx: -5 - Math.random() * 5, vy: (Math.random() - 0.5) * 2.4, size: 2.5 + Math.random() * 3.5, color: v.color, life: 1, decay: 0.042 });
      }
      list.push({ type: "ring", x: tx, y: ty, r: 10, maxR: 78, color: v.color, life: 1, decay: 0.05 });
    } else if (v.kind === "shield" || v.kind === "heal") {
      for (let i = 0; i < 20; i++) {
        list.push({ type: "particle", x: tx + (Math.random() - 0.5) * 58, y: ty + 26 + Math.random() * 14, vx: (Math.random() - 0.5) * 1.1, vy: -2 - Math.random() * 2.2, size: 2.2 + Math.random() * 3, color: v.color, life: 1, decay: 0.025 });
      }
      list.push({ type: "ring", x: tx, y: ty, r: 10, maxR: 68, color: v.color, life: 1, decay: 0.045 });
    } else {
      for (let i = 0; i < 20; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 4.8;
        list.push({ type: "particle", x: tx, y: ty, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 2 + Math.random() * 3.2, color: v.color, life: 1, decay: 0.032 });
      }
      list.push({ type: "ring", x: tx, y: ty, r: 8, maxR: 66, color: v.color, life: 1, decay: 0.05 });
    }
  };

  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const stageBusy = busy || pending > 0;
  useEffect(() => { onBusyChange?.(stageBusy); }, [stageBusy, onBusyChange]);
  useEffect(() => {
    if (busy || !queue.current.length) return;
    const ev = queue.current.shift()!;
    const id = nextId.current++;
    const res = stageEvent(ev, id, enemyPath);
    setAct(res.act);
    setFloats((f) => [...f.slice(-6), ...res.floats.map((x, i) => ({ ...x, id: id * 10 + i }))]);
    if (res.vfx) spawnVfx(res.vfx);
    if (res.guCast) {
      setGuCasts((list) => [...list.slice(-2), { key: id, name: res.guCast!.name, src: res.guCast!.src, color: res.guCast!.color }]);
    }
    if (res.pfx) setPfxList((list) => [...list.slice(-4), { id: id * 100 + 2, ...res.pfx! }]);
    if (res.shake) {
      setShake(res.shake);
      window.setTimeout(() => setShake(""), 380);
    }
    setBusy(true);
    const fxSec = res.pfx ? (FX_CATALOG[res.pfx.fx]?.meta?.duration ?? 0.9) : 0.7;
    const baseMs = queue.current.length > BEAT_RUSH
      ? BEAT_FAST
      : Math.min(1300, Math.max(BEAT, Math.round(fxSec * 920)));
    const waitMs = fast ? Math.max(360, Math.round(baseMs * 0.55)) : baseMs;
    timer.current = window.setTimeout(() => setBusy(false), waitMs);
  }, [busy, pending, fast]);

  const end = !pending && !busy && outcome ? outcome : "";
  useEffect(() => {
    if (!end || outcomePlayed.current) return;
    outcomePlayed.current = true;
    if (end === "win") playBattleSfx("victory");
    else if (end === "death") playBattleSfx("defeat");
  }, [end]);

  const foeArt = enemy.human ? CHAR_ART[enemy.human.gender] : undefined;
  const beastImg = enemy.human ? undefined : BEAST_ART[enemy.id];
  const beast = useMemo(() => {
    if (beastImg || foeArt) return null;
    if (enemy.human) {
      const f = figureParts(enemy.human.gender, enemy.human.accent);
      return [f.armBack, f.body, f.head, f.armFront].map((s) => toDataUri(s));
    }
    const b = beastParts(enemy.art.kind, enemy.art.tone, enemy.color);
    return [b.tail, b.legsBack, b.body, b.legsFront, b.head].map((s) => toDataUri(s));
  }, [beastImg, foeArt, enemy]);

  const pEnd = end === "death" ? "down" : end === "retreat" ? "gone" : "";
  const eEnd = end === "win" ? "down" : "";
  const POSE: Record<string, FightPose> = { atk: "dam", cast: "chieu", fail: "chieu", hit: "trung", stumble: "trung", flee: "chay" };
  const pose: FightPose = pEnd === "down" ? "trung" : end === "win" ? "thang" : POSE[act.p] ?? "thu";

  const pStatusFx = statusFxOf(playerSt);
  const eStatusFx = statusFxOf(enemySt);

  return (
    <div ref={stageRef} className={`bstage bstage-ink${shake ? ` is-shake-${shake}` : ""}`} aria-hidden="true">
      <canvas ref={bgRef} className="bstage-bg" />
      <ShanshuiCanvas sceneId={regionShanshuiScene(regionId ?? c.regionId)} scale={0.34} speed={0.5} className="bstage-shanshui" />
      <canvas ref={vfxRef} className="bstage-vfx" />
      <div className="bstage-mist" />
      {!end && <div className="bstage-vs">ĐẤU</div>}

      <div className={`bfig bfig-p ${pEnd ? `end-${pEnd}` : ""}`} style={{ ["--frame" as string]: String(FIGHT_FRAME) }}>
        {playerShield > 0 && <span className="bfig-aura is-jade" />}
        <img className={`bfig-pose pose-${pose}`} src={FIGHT_ART[pose]} alt="" draggable={false} />
        {pStatusFx && <PixelFxCanvas fx={pStatusFx} loop className="pfx-status" fps={18} lightK={0.75} />}
        <span className="bfig-name">{c.name}</span>
      </div>

      <div
        key={`e${act.id}`}
        className={`bfig bfig-e a-${act.e} ${eEnd ? `end-${eEnd}` : ""} ${beastImg?.fly ? "fly" : ""} ${enemy.human ? "human" : ""}`}
        style={{ ["--bw" as string]: String((beastImg?.w ?? BEAST_W_DEFAULT) / HERO_REF_H) }}
      >
        {enemyShield > 0 && <span className="bfig-aura is-armor" />}
        {foeArt ? (
          <img src={foeArt[eEnd === "down" || act.e === "hit" || act.e === "stumble" ? "hurt" : "fight"].src} alt="" draggable={false} style={{ height: `calc(${foeArt.fight.h} * 100%)` }} />
        ) : beastImg ? (
          <img src={beastImg.src} alt="" draggable={false} />
        ) : (
          <span className="bfig-layers">{beast!.map((s, i) => <img key={i} src={s} alt="" />)}</span>
        )}
        {eStatusFx && <PixelFxCanvas fx={eStatusFx} loop className="pfx-status" fps={18} lightK={0.75} />}
        <span className="bfig-name foe">{enemy.name}</span>
      </div>

      {guCasts.map((g) => (
        <div
          key={g.key}
          className="bstage-gu-cast"
          style={{ ["--gu-c" as string]: g.color }}
          onAnimationEnd={() => setGuCasts((list) => list.filter((x) => x.key !== g.key))}
        >
          <span className="bstage-gu-ring" />
          <img className="bstage-gu-img" src={g.src} alt="" draggable={false} />
          <span className="bstage-gu-label">{g.name}</span>
        </div>
      ))}

      {pfxList.map((item) => (
        <PixelFxCanvas
          key={item.id}
          fx={item.fx}
          playKey={item.id}
          className={`pfx-battle at-${item.side}${item.flip ? " is-flip" : ""}`}
          fps={26}
          lightK={0.95}
          onDone={() => setPfxList((list) => list.filter((x) => x.id !== item.id))}
        />
      ))}
      {floats.map((f) => (
        <span
          key={f.id}
          className={`bfloat at-${f.side} t-${f.tone}`}
          style={{ ["--i" as string]: String(f.id % 10) }}
          onAnimationEnd={() => setFloats((all) => all.filter((x) => x.id !== f.id))}
        >
          {f.text}
        </span>
      ))}
      {end && <b className={`bstage-end o-${end}`}>{{ win: "THẮNG", death: "BẠI", retreat: "THOÁT", draw: "HOÀ" }[end]}</b>}
    </div>
  );
}
