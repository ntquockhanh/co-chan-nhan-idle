export const W: number;
export const H: number;
export class Engine {
  scale: number;
  exportMode?: boolean;
  gl: WebGL2RenderingContext;
  gradeOverride: Record<string, unknown> | null;
  constructor(canvas: HTMLCanvasElement, opts?: { scale?: number });
  buildScene(
    mod: { default: { duration?: number; title?: string } },
    opts?: Record<string, unknown>,
  ): Promise<{ buildMs: number; layers: unknown[]; duration?: number }>;
  renderSceneFrame(scene: unknown, t: number, opts?: { samples?: number; shutter?: number; fps?: number }): void;
  disposeScene(scene: unknown): void;
  info(): Record<string, unknown>;
}
