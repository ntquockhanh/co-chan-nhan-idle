export const PAPER: number[];
export const INK: number[];
export const VERMILION: number[];
export const MAPLE: number[];
export function stroke(ctx: CanvasRenderingContext2D, pts: [number, number][], opts?: Record<string, unknown>): void;
export function dryStroke(ctx: CanvasRenderingContext2D, pts: [number, number][], opts?: Record<string, unknown>): void;
export function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, opts?: Record<string, unknown>): void;
export function dots(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, n: number, opts?: Record<string, unknown>): void;
