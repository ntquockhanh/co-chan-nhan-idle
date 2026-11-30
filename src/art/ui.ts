/** Art dùng cho giao diện React (nền giấy, tranh núi, vòng ensō) — tạo một lần, dùng lại. */
import { INK, landscape, toDataUri } from "./ink";

let cache: Record<string, string> = {};
const memo = (k: string, f: () => string) => (cache[k] ??= f());

/** Vân giấy Tuyên (xơ giấy nhẹ), lát kín nền */
export const paperUri = () => memo("paper", () => toDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="p"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.09 0"/></filter><rect width="240" height="240" filter="url(#p)"/><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.08" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.33  0 0 0 0 0.25  0 0 0 0.05 0"/></filter><rect width="240" height="240" filter="url(#f)"/></svg>`
));

export const landscapeUri = (variant = 1, sun = true) =>
  memo(`land-${variant}-${sun}`, () => toDataUri(landscape(800, 420, variant, sun)));

/** Vòng ensō (một nét bút lông khép gần kín) */
export const ensoUri = () => memo("enso", () => toDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><filter id="r"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="2"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter><path d="M150 40 C120 14 66 18 38 52 C12 84 22 140 62 166 C102 190 160 176 178 128 C190 96 182 70 162 52" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" filter="url(#r)" opacity=".9"/></svg>`
));

export function applyPaperBackground() {
  document.body.style.backgroundImage = `url("${paperUri()}")`;
}
