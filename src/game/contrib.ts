// Cống hiến gia tộc: cộng điểm và ban lệnh bài khi tích luỹ đủ (module nhẹ, để questBoard / mainQuest gọi không vòng import)
import { TOKEN_PER_CONTRIB } from "../data/clanVault";
import type { ClanState, Progress } from "./types";

export const newClanState = (): ClanState => ({ contrib: 0, earned: 0, tokens: 0, bought: {}, donated: {} });

/** Cộng cống hiến (đột biến p — p phải là bản sao); đủ mốc thì ban lệnh bài. Trả về số lệnh bài vừa được ban. */
export function addContrib(p: Progress, n: number): number {
  if (n <= 0) return 0;
  const c = (p.clan = { ...p.clan });
  const before = Math.floor(c.earned / TOKEN_PER_CONTRIB);
  c.contrib += n; c.earned += n;
  const got = Math.floor(c.earned / TOKEN_PER_CONTRIB) - before;
  c.tokens += got;
  return got;
}
