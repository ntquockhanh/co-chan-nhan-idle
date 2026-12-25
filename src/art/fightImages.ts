/** Ảnh dùng trong sân đấu: giữ một bản cho mỗi hình, tải và giải mã sẵn từ lúc gặp thú để vào trận không khựng */
import { BEAST_ART } from "../data/beastArt";
import { FIGHT_POSES, fightArt } from "../data/fightArt";

const images: Record<string, HTMLImageElement> = {};
export const image = (src: string) => (images[src] ??= Object.assign(new Image(), { src }));
export const ready = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;
/** Tải sẵn mọi tư thế, dải tranh của sân và con thú */
export function warmFight(strip: string, enemyId: string) {
  for (const src of [strip, BEAST_ART[enemyId]?.src, ...FIGHT_POSES.map(fightArt)]) if (src) image(src).decode().catch(() => {}); // hỏng thì vẽ sau, như trước
}
