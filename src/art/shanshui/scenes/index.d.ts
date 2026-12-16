export type ShanshuiSceneKey = "s01" | "s02" | "s03" | "s04" | "s05" | "s06" | "s07" | "s08" | "s09" | "s10";
export const SCENES: Record<ShanshuiSceneKey, () => Promise<{ default: { duration?: number; title?: string } }>>;
export const REF: Record<ShanshuiSceneKey, string>;
