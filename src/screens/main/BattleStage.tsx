/**
 * Sân diễn trận đấu phong cách thủy mặc Thanh Mao Sơn Chiến:
 * - Nền canvas rừng trúc sương mù, trăng mờ, lá trúc bay.
 * - Lớp canvas VFX thời gian thực: Nguyệt Nhận / luồng chiêu theo màu lưu phái, vòng xung kích, hạt bùng nổ, xoáy chân nguyên.
 * - Rung màn hình theo lực đánh, hào quang Hộ thể ngọc bích, chữ sát thương bay kịch tính và âm thanh Web Audio.
 */
import type { MoveIcon } from "../../art/moveIcons";
import { useFx } from "../../game/fxLevel";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Character } from "../../game/types";
import type { BattleEvent, BattleOutcome, EnemyDef } from "../../combat/battle";
import type { StatusId } from "../../data/pathTraits";
import { beastParts, toDataUri } from "../../art/ink";
import { FX_CATALOG, battleAttackFx, statusFxOf, type FxId } from "../../art/pixelFx";
import PixelFxCanvas from "../PixelFxCanvas";
import { BEAST_ART } from "../../data/beastArt";
import { GU_GAME } from "../../data/guGame";
import { guArtOf } from "../../data/guArt";
import { KILLER_MOVES } from "../../data/killerMoves";
import { PATHS, type PathId } from "../../data/paths";
import { fightArt, FIGHT_FRAME, type FightPose } from "../../data/fightArt";
import { boxerArt, type BoxerPose } from "../../data/arenaArt";
import { playBattleSfx } from "../../combat/battleSfx";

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

const BEAT = 920, BEAT_FAST = 640, BEAT_RUSH = 5;
const HERO_REF_H = 121, BEAST_W_DEFAULT = 130;
/** Game (tự chế, người chơi chốt 2026-12-18): vệt mực trúng đòn trên nền giấy mờ hết sau ngần này ms; thú bị hạ để lại vũng mực lâu hơn */
const INK_FADE_MS = 2000, INK_POOL_MS = 3200;
/** Game (tự chế, người chơi chốt 2026-12-18): bạo kích thì cả cảnh khựng lại ngần này ms đúng lúc chạm */
const HITSTOP_MS = 80;

type Float = { id: number; side: "p" | "e"; text: string; label?: string; tone: "dmg" | "crit" | "heal" | "miss" | "info" | "move" };
/** Vệt mực bắn trên nền giấy (vẽ ở canvas nền, nằm sau hình) */
type InkSplat = { x: number; y: number; blobs: { dx: number; dy: number; r: number; red: boolean }[]; born: number; ttl: number };
type Act = { id: number; p: string; e: string; color?: string };

type VfxItem =
  | { type: "particle"; x: number; y: number; vx: number; vy: number; size: number; color: string; life: number; decay: number }
  | { type: "ring"; x: number; y: number; r: number; maxR: number; color: string; life: number; decay: number }
  | { type: "blade"; x: number; y: number; tx: number; ty: number; color: string; progress: number; crescent: boolean; land: () => void; hit?: { side: "p" | "e"; crit: boolean } };

function stageEvent(ev: BattleEvent, id: number, enemyPath?: PathId): {
  act: Act;
  floats: Omit<Float, "id">[];
  vfx?: { kind: "blade" | "claw" | "burst" | "shield" | "heal"; side: "p" | "e"; color: string; crescent?: boolean };
  /** đòn trúng: mực bắn ở bên bị đánh, bạo kích thì dừng khung */
  hit?: { side: "p" | "e"; crit: boolean };
  pfx?: { fx: FxId; side: "p" | "e"; flip?: boolean };
  guCast?: { id: string; name: string; src: string; color: string };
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
        : { side: tgt, text: `−${ev.damage}`, label: ev.crit ? "Bạo kích" : undefined, tone: ev.crit ? "crit" : "dmg" }
    );
    if (ev.status && !ev.dodged) floats.push({ side: tgt, text: ev.status, tone: "info" });
    return {
      act: { ...act, color: col },
      floats,
      vfx: mine
        ? { kind: skillColor(ev.skill) ? "blade" : "burst", side: "e", color: col, crescent: isCrescent }
        : { kind: "claw", side: "p", color: "#ef4444" },
      hit: ev.dodged ? undefined : { side: tgt, crit: !!ev.crit },
      pfx: ev.dodged
        ? undefined
        : {
            fx: battleAttackFx(mine ? SKILL_PATH[ev.skill] : enemyPath, ev.skill, ev.crit, !mine),
            side: tgt,
            flip: !mine,
          },
      guCast: mine ? SKILL_GU[ev.skill] : undefined,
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
    if (ev.good) {
      playBattleSfx("shield");
      act[side] = "cast";
      return { act, floats: [{ side, text: "Thủ thế", tone: "move" }], vfx: { kind: "shield", side, color: "#10b981" }, pfx: { fx: "divine-shield", side } };
    }
    act[side] = "hit";
    floats.push({ side, text: ev.text.length > 24 ? ev.text.slice(0, 22) + "…" : ev.text, tone: "info" });
    return { act, floats, vfx: { kind: "burst", side, color: "#a855f7" }, pfx: { fx: "cursed", side } };
  }
  return { act, floats };
}

/** Nền rừng trúc vẽ bằng nét: trời, trăng, hai lớp núi, thân trúc đung đưa */
function paintGrove(bgCtx: CanvasRenderingContext2D, w: number, h: number, time: number, bamboo: { x: number; w: number; ph: number; a: number }[]) {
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
  fast = false,
  onBusyChange,
  onLanded,
  skip = 0,
  intent,
  partsOf,
  scene,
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
  /** Bật tốc độ nhanh 2× khi người chơi muốn đánh lẹ */
  fast?: boolean;
  /** Báo cho màn chiến đấu biết sân diễn còn đang chạy hiệu ứng hay đã xong */
  onBusyChange?: (busy: boolean) => void;
  /** Báo số sự kiện đã chạm (đòn bay tới nơi mới tính) để khí huyết tụt đúng lúc trúng đòn */
  onLanded?: (count: number) => void;
  /** Tăng lên một là bỏ qua phần diễn còn lại */
  skip?: number;
  /** Nhãn ý định trên đầu địch */
  intent?: { tone: string; text: string } | null;
  /** Các Cổ thành phần của một sát chiêu, để diễn cảnh hợp chiêu */
  partsOf?: (move: string) => MoveIcon[];
  /** Tranh nền thay cho rừng trúc vẽ bằng nét (sân đấu võ) */
  scene?: string;
}) {
  const seen = useRef(0); // từ đầu trận: thú ra đòn trước cũng được diễn
  const queue = useRef<BattleEvent[]>([]);
  const nextId = useRef(0);
  const [act, setAct] = useState<Act>({ id: -1, p: "", e: "" });
  const [floats, setFloats] = useState<Float[]>([]);
  const [busy, setBusy] = useState(false);
  const [pfxList, setPfxList] = useState<{ id: number; fx: FxId; side: "p" | "e"; flip?: boolean }[]>([]);
  const [guCasts, setGuCasts] = useState<{ key: number; name: string; src: string; color: string }[]>([]);

  const [merge, setMerge] = useState<{ key: number; icons: MoveIcon[] } | null>(null);
  const level = useFx(), rich = useRef(false);
  rich.current = level !== "tat";

  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const vfxRef = useRef<HTMLCanvasElement>(null);
  const vfxItems = useRef<VfxItem[]>([]);
  const inkItems = useRef<InkSplat[]>([]);
  const freezeUntil = useRef(0);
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
      // dừng khung (bạo kích): giữ nguyên hình đang có, không cập nhật gì
      if (performance.now() < freezeUntil.current) { raf = requestAnimationFrame(draw); return; }
      const w = bg.width, h = bg.height;
      if (scene) bgCtx.clearRect(0, 0, w, h); // nền là tranh có sẵn, lớp này chỉ còn lá bay và vệt mực
      else paintGrove(bgCtx, w, h, time, bamboo);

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

      // Vệt mực trúng đòn: loang trên giấy sau lưng hình rồi nhạt dần
      const now = performance.now(), inks = inkItems.current;
      for (let i = inks.length - 1; i >= 0; i--) {
        const k = inks[i], left = 1 - (now - k.born) / k.ttl;
        if (left <= 0) { inks.splice(i, 1); continue; }
        for (const b of k.blobs) {
          bgCtx.fillStyle = b.red ? `rgba(173, 52, 40, ${0.7 * left})` : `rgba(23, 19, 13, ${0.55 * left})`;
          bgCtx.beginPath();
          bgCtx.arc(k.x + b.dx, k.y + b.dy, b.r, 0, Math.PI * 2);
          bgCtx.fill();
        }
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
          if (rich.current) { // ánh lưỡi nguyệt nhận hắt xuống đất và vệt sáng kéo sau
            vfxCtx.save(); vfxCtx.globalCompositeOperation = "lighter"; vfxCtx.fillStyle = it.color;
            for (let q = 0; q < 6; q++) { vfxCtx.globalAlpha = 0.07; vfxCtx.beginPath(); vfxCtx.ellipse(cx, vfx.height * 0.87, 70 - q * 10, 15 - q * 2, 0, 0, Math.PI * 2); vfxCtx.fill(); }
            for (let q = 1; q < 6; q++) { vfxCtx.globalAlpha = 0.3 - q * 0.05; vfxCtx.beginPath(); vfxCtx.ellipse(cx - (it.tx - it.x) * 0.045 * q, cy, 20 - q * 2, 11 - q, 0, 0, Math.PI * 2); vfxCtx.fill(); }
            vfxCtx.restore();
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
            if (it.hit) landHit(it.hit.side, it.hit.crit);
            it.land();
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
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [scene]);

  /** Chỗ đứng giữa thân hai bên trên canvas (toạ độ pixel canvas) */
  const sideAt = (side: "p" | "e", w: number, h: number): [number, number] => [w * (side === "e" ? 0.76 : 0.24), h * 0.56];

  /** Mực bắn sau lưng bên bị đánh, văng xa khỏi bên ra đòn; `size` > 1 cho vũng mực lúc thú bị hạ */
  const spawnInk = (side: "p" | "e", crit: boolean, size = 1, ttl = INK_FADE_MS) => {
    const el = bgRef.current;
    if (!el) return;
    const [x, y] = sideAt(side, el.width, el.height), away = side === "e" ? 1 : -1, k = (crit ? 1.4 : 1) * size;
    const blobs: InkSplat["blobs"] = [{ dx: 0, dy: 0, r: 16 * k, red: false }];
    for (let i = 0; i < 7; i++) blobs.push({ dx: away * (8 + Math.random() * 22) * k, dy: (Math.random() - 0.5) * 30 * k, r: (5 + Math.random() * 7) * k, red: false });
    for (let i = 0; i < 9; i++) blobs.push({ dx: away * (24 + Math.random() * 44) * k, dy: (Math.random() - 0.5) * 50 * k, r: 1.5 + Math.random() * 3 * k, red: crit && i % 3 === 0 });
    inkItems.current.push({ x, y, blobs, born: performance.now(), ttl });
  };

  /** Đòn chạm: mực bắn; bạo kích thì khựng cả cảnh HITSTOP_MS (canvas thôi vẽ, hoạt ảnh CSS dừng) */
  const landHit = (side: "p" | "e", crit: boolean) => {
    spawnInk(side, crit);
    if (!crit) return;
    freezeUntil.current = performance.now() + HITSTOP_MS;
    stageRef.current?.classList.add("is-hitstop");
    window.setTimeout(() => stageRef.current?.classList.remove("is-hitstop"), HITSTOP_MS);
  };

  const spawnVfx = (v: NonNullable<ReturnType<typeof stageEvent>["vfx"]>, hit: ReturnType<typeof stageEvent>["hit"], land: () => void) => {
    const el = vfxRef.current;
    if (!el) return;
    const w = el.width, h = el.height;
    const px = w * 0.24, py = h * 0.56;
    const ex = w * 0.76, ey = h * 0.56;
    const tx = v.side === "e" ? ex : px;
    const ty = v.side === "e" ? ey : py;
    const list = vfxItems.current;

    if (v.kind === "blade") {
      // đường chém bay tới mới chạm: mực bắn / dừng khung lúc tới nơi
      list.push({ type: "blade", x: px + 24, y: py - 8, tx, ty, color: v.color, progress: 0, crescent: !!v.crescent, hit, land });
      return;
    }
    if (hit) landHit(hit.side, hit.crit);
    if (v.kind === "claw") {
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
  const landRef = useRef(() => {});
  useEffect(() => () => clearTimeout(timer.current), []);
  const stageBusy = busy || pending > 0;
  useEffect(() => { onBusyChange?.(stageBusy); }, [stageBusy, onBusyChange]);
  useEffect(() => {
    if (busy || !queue.current.length) return;
    const ev = queue.current.shift()!;
    const id = nextId.current++;
    const res = stageEvent(ev, id, enemyPath);
    setAct(res.act);
    const count = seen.current - queue.current.length;
    let landed = false;
    const land = () => {
      if (landed) return;
      landed = true;
      setFloats((f) => [...f.slice(-6), ...res.floats.map((x, i) => ({ ...x, id: id * 10 + i }))]);
      onLanded?.(count);
    };
    landRef.current = land;
    if (res.vfx?.kind !== "blade") land(); // đường chém thì đợi bay tới nơi
    if (res.vfx) spawnVfx(res.vfx, res.hit, land);
    else if (res.hit) landHit(res.hit.side, res.hit.crit);
    if (res.guCast) {
      setGuCasts((list) => [...list.slice(-2), { key: id, name: res.guCast!.name, src: res.guCast!.src, color: res.guCast!.color }]);
    }
    if (rich.current && ev.type === "move" && !ev.fail) { const icons = partsOf?.(ev.name) ?? []; if (icons.length) setMerge({ key: id, icons }); }
    if (res.pfx) setPfxList((list) => [...list.slice(-4), { id: id * 100 + 2, ...res.pfx! }]);
    setBusy(true);
    const fxSec = res.pfx ? (FX_CATALOG[res.pfx.fx]?.meta?.duration ?? 0.9) : 0.7;
    const baseMs = queue.current.length > BEAT_RUSH
      ? BEAT_FAST
      : Math.min(1300, Math.max(BEAT, Math.round(fxSec * 920)));
    const waitMs = fast ? Math.max(360, Math.round(baseMs * 0.55)) : baseMs;
    timer.current = window.setTimeout(() => { land(); setBusy(false); }, waitMs);
  }, [busy, pending, fast]);

  useEffect(() => {
    if (!skip) return;
    clearTimeout(timer.current);
    queue.current = [];
    vfxItems.current = [];
    landRef.current(); // đòn đang bay: coi như đã chạm, lần báo sau khỏi kéo số đếm lùi
    onLanded?.(seen.current);
    setAct({ id: nextId.current++, p: "", e: "" });
    setBusy(false);
  }, [skip]); // eslint-disable-line react-hooks/exhaustive-deps

  const end = !pending && !busy && outcome ? outcome : "";
  useEffect(() => {
    if (!end || outcomePlayed.current) return;
    outcomePlayed.current = true;
    if (end === "win") { playBattleSfx("victory"); spawnInk("e", false, 1.8, INK_POOL_MS); } // thú tan thành mực, để lại vũng mực
    else if (end === "death") playBattleSfx("defeat");
  }, [end]);

  const beastImg = enemy.human ? undefined : BEAST_ART[enemy.id];
  const beast = useMemo(() => {
    if (beastImg || enemy.human) return null;
    const b = beastParts(enemy.art.kind, enemy.art.tone, enemy.color);
    return [b.tail, b.legsBack, b.body, b.legsFront, b.head].map((s) => toDataUri(s));
  }, [beastImg, enemy]);

  const pEnd = end === "death" ? "down" : end === "retreat" ? "gone" : "";
  const eEnd = end === "win" ? "down" : "";
  const POSE: Record<string, FightPose> = { atk: "dam", cast: "chieu", fail: "chieu", hit: "trung", stumble: "trung", flee: "chay" };
  const pose: FightPose = pEnd === "down" ? "trung" : end === "win" ? "thang" : POSE[act.p] ?? "thu";

  const foePose: BoxerPose = eEnd === "down" || act.e === "hit" || act.e === "stumble" ? "trung" : pEnd === "down" ? "troi" : act.e === "atk" ? "dam" : act.e === "cast" ? "chieu" : "thu";

  const pStatusFx = statusFxOf(playerSt);
  const eStatusFx = statusFxOf(enemySt);

  return (
    <div ref={stageRef} className={`bstage bstage-ink${rich.current && enemySt?.freeze ? " foe-ice" : ""}${level === "day-du" && enemySt?.burn ? " foe-heat" : ""}`} aria-hidden="true">
      {scene && <img className="bstage-scene" src={scene} alt="" draggable={false} />}
      <canvas ref={bgRef} className="bstage-bg" />
      <canvas ref={vfxRef} className="bstage-vfx" />
      <div className="bstage-mist" />
      {!end && !scene && <div className="bstage-vs">ĐẤU</div>}
      {!outcome && intent && <span className={`bstage-intent is-${intent.tone}`}>{intent.text}</span>}

      <div className={`bfig bfig-p ${pEnd ? `end-${pEnd}` : ""}`} style={{ ["--frame" as string]: String(FIGHT_FRAME) }}>
        {playerShield > 0 && <span className="bfig-aura is-jade" />}
        <img className={`bfig-pose pose-${pose}`} src={fightArt(pose)} alt="" draggable={false} />
        {pStatusFx && <PixelFxCanvas fx={pStatusFx} loop className="pfx-status" fps={18} lightK={0.75} />}
        <span className="bfig-name">{c.name}</span>
      </div>

      <div
        key={`e${act.id}`}
        className={`bfig bfig-e a-${act.e} ${eEnd ? `end-${eEnd}` : ""} ${beastImg?.fly ? "fly" : ""} ${enemy.human ? "human" : ""} ${enemy.human?.look ? "is-look" : ""}`}
        style={{ ["--bw" as string]: String((beastImg?.w ?? BEAST_W_DEFAULT) / HERO_REF_H) }}
      >
        {enemyShield > 0 && <span className="bfig-aura is-armor" />}
        {enemy.human ? (
          <img src={boxerArt({ who: { regionId: c.regionId, gender: enemy.human.gender }, look: enemy.human.look }, foePose)} alt="" draggable={false} />
        ) : beastImg ? (
          <img src={beastImg.src} alt="" draggable={false} />
        ) : (
          <span className="bfig-layers">{beast!.map((s, i) => <img key={i} src={s} alt="" />)}</span>
        )}
        {eStatusFx && <PixelFxCanvas fx={eStatusFx} loop className="pfx-status" fps={18} lightK={0.75} />}
        <span className="bfig-name foe">{enemy.name}</span>
      </div>

      {level === "day-du" && enemySt?.burn && (
        <svg width="0" height="0" style={{ position: "absolute" }}><filter id="bstage-heat"><feTurbulence type="turbulence" baseFrequency="0.012 0.05" numOctaves="1" seed="4"><animate attributeName="baseFrequency" dur="2.4s" values="0.012 0.05;0.016 0.08;0.012 0.05" repeatCount="indefinite" /></feTurbulence><feDisplacementMap in="SourceGraphic" scale="7" /></filter></svg>
      )}
      {merge && (
        <div key={merge.key} className="bstage-merge" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setMerge(null); }}>
          {merge.icons.map((m, i) => <span key={i} style={{ ["--i" as string]: String(i), ["--a" as string]: `${(i / merge.icons.length) * 360 - 90}deg`, ["--c" as string]: `rgb(${m.rgb})` }}><img src={m.src} alt="" draggable={false} /></span>)}
        </div>
      )}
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
          {f.label && <small>{f.label}</small>}
          {f.text}
        </span>
      ))}
      {end && <b className={`bstage-end o-${end}`}>{{ win: "THẮNG", death: "BẠI", retreat: scene ? "XIN THUA" : "THOÁT", draw: "HOÀ" }[end]}</b>}
    </div>
  );
}
