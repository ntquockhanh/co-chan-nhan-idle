/**
 * Danh mục tài nguyên hình ảnh.
 *
 * Hiện tại toàn bộ là SVG thủy mặc vẽ bằng code (src/art/ink.ts).
 * Khi có art thật, thêm mục kiểu "image" / "atlas" / "spine" vào đây —
 * bộ nạp (loader.ts) và combat sẽ tự dùng, không phải sửa scene.
 *
 *  - image : 1 file PNG/WebP, đặt trong public/assets/...
 *  - atlas : nhiều hình gộp 1 tấm (xuất từ Free Texture Packer, định dạng "Phaser 3 / JSON hash")
 *  - spine : nhân vật Spine (.skel/.json + .atlas) — cần cài thêm @esotericsoftware/spine-phaser-v4
 */
import {
  beastParts, figureParts, fx, landscape, FIGURE_FRAME, BEAST_FRAME, type BeastKind,
} from "../art/ink";
import type { Gender } from "../game/types";
import cultivatorNam from "./sprites/cultivator-nam.png";
import cultivatorNu from "./sprites/cultivator-nu.png";
import wolfSheet from "./sprites/wolf.png";
import thunderWolfSheet from "./sprites/thunder-wolf.png";

/**
 * Phong cách A: nền & tu luyện thủy mặc, nhân vật/yêu thú pixel.
 * Đặt false để quay về nhân vật thủy mặc cắt bộ phận.
 */
export const USE_PIXEL_SPRITES = true;

/** Màu giữ chỗ trong sprite pixel → đổi sang màu lưu phái của phe */
export const PLACEHOLDER = { main: "#ff00ff", dark: "#aa00aa" };

export type AssetEntry =
  | { key: string; kind: "svg"; svg: string }
  | { key: string; kind: "spritesheet"; url: string; frameWidth: number; frameHeight: number; recolor?: [string, string][] }
  | { key: string; kind: "image"; url: string }
  | { key: string; kind: "atlas"; png: string; json: string }
  | { key: string; kind: "spine"; skeleton: string; atlas: string };

/** Một bộ phận của rig cắt bộ phận (cutout) */
export interface RigPart {
  name: string;
  texture: string;
  pivot: { x: number; y: number };
}
export interface RigDef {
  kind?: "rig";
  frame: { w: number; h: number };
  anchor: { x: number; y: number }; // điểm đặt nhân vật xuống đất
  parts: RigPart[];                 // theo thứ tự vẽ (sau → trước)
}

/** Nhân vật pixel: spritesheet + bảng khung hình cho từng tư thế */
export interface SpriteDef {
  kind: "sprite";
  texture: string;
  frameW: number;
  frameH: number;
  scale: number;                       // phóng to nguyên lần (3 = mỗi pixel thành 3×3)
  frames: Record<string, number>;      // tư thế → số khung
  idle: number[];
}
export type ActorDef = RigDef | SpriteDef;

const CULT_FRAMES = { idle0: 0, idle1: 1, windup: 2, strike: 3, recover: 4, cast0: 5, cast1: 6, hit: 7 };
const WOLF_FRAMES = { idle0: 0, idle1: 1, lunge: 2, hit: 3 };

function darken(hex: string, t = 0.35) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (sh: number) => Math.round(((n >> sh) & 255) * (1 - t));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

export function figureActor(gender: Gender, accent: string): { assets: AssetEntry[]; def: ActorDef } {
  if (!USE_PIXEL_SPRITES) { const r = figureRig(gender, accent); return { assets: r.assets, def: r.rig }; }
  const key = `px-cult-${gender}-${accent.slice(1)}`;
  return {
    assets: [{
      key, kind: "spritesheet", url: gender === "nam" ? cultivatorNam : cultivatorNu, frameWidth: 32, frameHeight: 48,
      recolor: [[PLACEHOLDER.main, accent], [PLACEHOLDER.dark, darken(accent)]],
    }],
    def: { kind: "sprite", texture: key, frameW: 32, frameH: 48, scale: 4, frames: CULT_FRAMES, idle: [0, 1] },
  };
}

export function beastActor(kind: BeastKind, tone: string): { assets: AssetEntry[]; def: ActorDef } {
  if (USE_PIXEL_SPRITES && (kind === "wolf" || kind === "thunder-wolf")) {
    const key = `px-${kind}`;
    return {
      assets: [{ key, kind: "spritesheet", url: kind === "wolf" ? wolfSheet : thunderWolfSheet, frameWidth: 48, frameHeight: 32 }],
      def: { kind: "sprite", texture: key, frameW: 48, frameH: 32, scale: kind === "thunder-wolf" ? 4 : 3, frames: WOLF_FRAMES, idle: [0, 1] },
    };
  }
  // chưa có sprite pixel (vd. heo rừng) → dùng bản thủy mặc cắt bộ phận
  const r = beastRig(kind, tone);
  return { assets: r.assets, def: r.rig };
}

export function figureRig(gender: Gender, accent: string): { assets: AssetEntry[]; rig: RigDef } {
  const id = `fig-${gender}-${accent.slice(1)}`;
  const p = figureParts(gender, accent);
  const pivots = { armBack: { x: 68, y: 74 }, body: { x: 80, y: 214 }, head: { x: 80, y: 62 }, armFront: { x: 92, y: 74 } };
  const order = ["armBack", "body", "head", "armFront"] as const;
  return {
    assets: order.map((n) => ({ key: `${id}-${n}`, kind: "svg" as const, svg: p[n] })),
    rig: {
      frame: FIGURE_FRAME,
      anchor: { x: 80, y: 214 },
      parts: order.map((n) => ({ name: n, texture: `${id}-${n}`, pivot: pivots[n] })),
    },
  };
}

export function beastRig(kind: BeastKind, tone: string): { assets: AssetEntry[]; rig: RigDef } {
  const id = `beast-${kind}-${tone.slice(1)}`;
  const p = beastParts(kind, tone);
  const pivots = {
    tail: { x: 198, y: 72 }, legsBack: { x: 184, y: 92 }, body: { x: 130, y: 132 },
    legsFront: { x: 92, y: 95 }, head: { x: 80, y: 74 },
  };
  const order = ["tail", "legsBack", "body", "legsFront", "head"] as const;
  return {
    assets: order.map((n) => ({ key: `${id}-${n}`, kind: "svg" as const, svg: p[n] })),
    rig: {
      frame: BEAST_FRAME,
      anchor: { x: 130, y: 132 },
      parts: order.map((n) => ({ name: n, texture: `${id}-${n}`, pivot: pivots[n] })),
    },
  };
}

export const COMMON_ASSETS: AssetEntry[] = [
  { key: "bg-battle", kind: "svg", svg: landscape(800, 480, 3) },
  { key: "fx-moon", kind: "svg", svg: fx.moonBlade() },
  { key: "fx-splash", kind: "svg", svg: fx.inkSplash() },
  { key: "fx-slash", kind: "svg", svg: fx.slash() },
  { key: "fx-seal-win", kind: "svg", svg: fx.seal("勝") },
  { key: "fx-seal-lose", kind: "svg", svg: fx.seal("敗") },
];
