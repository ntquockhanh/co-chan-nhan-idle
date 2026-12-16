declare module "pixelfx" {
  export interface PixelFrame {
    w: number;
    h: number;
    color: Uint32Array;
    light: Uint32Array;
  }
  export interface PixelFxMeta {
    name?: string;
    size?: [number, number];
    origin?: [number, number];
    duration?: number;
    loop?: boolean;
    fps?: number;
    options?: Record<string, unknown>;
  }
  export interface PixelFxModule {
    meta?: PixelFxMeta;
    create?: (options?: Record<string, unknown>) => unknown;
    draw?: (...args: unknown[]) => void;
    drawBack?: (...args: unknown[]) => void;
  }
  export interface PixelFxInstance {
    update(dt: number): void;
    draw(frame: PixelFrame, layer?: "back" | "front"): void;
    done?: boolean;
  }
  export function createFrame(w: number, h: number): PixelFrame;
  export function clearFrame(frame: PixelFrame): void;
  export function createFx(mod: PixelFxModule, opts?: Record<string, unknown>): PixelFxInstance;
  export function composite(frame: PixelFrame, out: Uint8ClampedArray, bg?: number | Uint32Array | null, lightK?: number): void;
}

declare module "pixelfx/fx/index" {
  import type { PixelFxModule } from "pixelfx";
  export const categories: { id: string; name: string; blurb: string }[];
  export const effects: Record<string, PixelFxModule>;
}

declare module "pixelfx/fx/*" {
  import type { PixelFxModule } from "pixelfx";
  export const meta: PixelFxModule["meta"];
  export const create: PixelFxModule["create"];
  export const draw: PixelFxModule["draw"];
  export const drawBack: PixelFxModule["drawBack"];
}
