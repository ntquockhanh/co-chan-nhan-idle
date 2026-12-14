/**
 * Sòng đổ thạch (data/doThach.ts) — hàm thuần: nhận Progress / now / rand, trả bản mới.
 * Nội dung viên đá chốt lúc mua (bản ghi rõ ràng, sau này máy chủ quyết); mở ra mới biết.
 */
import type { Character, DenRock, Progress } from "./types";
import { COUNTER_BY_ID, DEN_BUYBACK, DEN_DEAD_SHARE, DEN_EMPTY, DEN_FOUND_SATIETY, DEN_GRIND_COST, DEN_MAX_ROCKS, DEN_POWDER_CHANCE, type CounterId } from "../data/doThach";
import { GU_GAME } from "../data/guGame";
import { essenceCapacity } from "../data/realms";
import { weightedPick } from "./rng";
import { basePrice, caravanState } from "./trade";
import { newGu } from "./guSystem";
import { atHome } from "./home";

/** Sòng chỉ mở khi thương đoàn đang ghé làng (nguyên tác: lều của thương đoàn Giả gia) */
export const denOpen = (now = Date.now()) => caravanState(now).here;

export type RockOutcome = { kind: "empty" } | { kind: "dead" } | { kind: "gu"; gu: string };

/** Quay nội dung một viên đá của quầy */
export function rollRock(counter: CounterId, rand: () => number = Math.random): Pick<DenRock, "gu" | "dead"> {
  if (rand() < DEN_EMPTY) return { gu: null };
  if (rand() < DEN_DEAD_SHARE) return { gu: null, dead: true };
  return { gu: weightedPick(COUNTER_BY_ID[counter].pool, ([, w]) => w, rand)[0] };
}

export function buyBlock(p: Progress, counter: CounterId, now = Date.now()): string | null {
  if (!denOpen(now)) return "Sòng đá đã theo thương đoàn rời đi.";
  if (!atHome(p)) return "Đang ở ngoài, không tới sòng được.";
  if (p.nguyenThach < COUNTER_BY_ID[counter].price) return "Không đủ nguyên thạch.";
  if (p.rocks.length >= DEN_MAX_ROCKS) return `Mang tối đa ${DEN_MAX_ROCKS} viên chưa mở.`;
  return null;
}

export function buyRock(p: Progress, counter: CounterId, rand: () => number = Math.random, now = Date.now()): Progress {
  if (buyBlock(p, counter, now)) return p;
  const rock: DenRock = { uid: `${now.toString(36)}-${Math.floor(rand() * 1e9).toString(36)}`, counter, boughtAt: now, ...rollRock(counter, rand) };
  return { ...p, nguyenThach: p.nguyenThach - COUNTER_BY_ID[counter].price, rocks: [...p.rocks, rock] };
}

const outcomeOf = (r: DenRock): RockOutcome => (r.gu ? { kind: "gu", gu: r.gu } : r.dead ? { kind: "dead" } : { kind: "empty" });

/** Tự mài: cần một Cổ chiến đấu đã luyện hóa và đủ chân nguyên */
export const grindCost = (c: Character, p: Progress) => Math.round(essenceCapacity(c.aptitude.percent, p.rank) * DEN_GRIND_COST);
export function grindBlock(c: Character, p: Progress): string | null {
  if (!atHome(p)) return "Đang ở ngoài, không mài đá được.";
  if (!p.gu.some((g) => g.refined && GU_GAME[g.defId]?.combat)) return "Cần một Cổ chiến đấu đã luyện hóa để mài đá.";
  if (p.chanNguyen < grindCost(c, p)) return "Không đủ chân nguyên để mài.";
  return null;
}

const foundGu = (p: Progress, id: string) => ({ ...newGu(id, "hoang", p.rank), satiety: DEN_FOUND_SATIETY });

export interface OpenResult { progress: Progress; out: RockOutcome | null; powder?: boolean }

/**
 * Mở một viên. `song`: nhờ sòng mở miễn phí (sòng phải còn); ra Cổ sống thì chủ quán trả giá mua lại (p.denOffer), chưa vào không khiếu.
 * `mai`: tự mài bằng Cổ chiến đấu, tốn chân nguyên; Cổ sống vào thẳng không khiếu; tử kim hóa thạch có phần được bột đá.
 */
export function openRock(c: Character, p: Progress, uid: string, mode: "song" | "mai", rand: () => number = Math.random, now = Date.now()): OpenResult {
  const rock = p.rocks.find((r) => r.uid === uid);
  if (!rock || p.denOffer) return { progress: p, out: null };
  if (mode === "song" ? !denOpen(now) || !atHome(p) : grindBlock(c, p)) return { progress: p, out: null };
  const out = outcomeOf(rock);
  const next: Progress = { ...p, rocks: p.rocks.filter((r) => r.uid !== uid) };
  let powder = false;
  if (mode === "song") {
    if (out.kind === "gu") next.denOffer = { gu: out.gu, price: Math.round(basePrice("gu", out.gu) * DEN_BUYBACK) };
  } else {
    next.chanNguyen = p.chanNguyen - grindCost(c, p);
    const mat = COUNTER_BY_ID[rock.counter].powder;
    if (mat && rand() < DEN_POWDER_CHANCE) { powder = true; next.materials = { ...p.materials, [mat]: (p.materials[mat] ?? 0) + 1 }; }
    if (out.kind === "gu") next.gu = [...p.gu, foundGu(p, out.gu)];
  }
  return { progress: next, out, powder };
}

/** Bán Cổ vừa mở cho chủ quán */
export function acceptOffer(p: Progress): Progress {
  if (!p.denOffer) return p;
  return { ...p, nguyenThach: p.nguyenThach + p.denOffer.price, denOffer: null };
}

/** Giữ lại Cổ vừa mở (chủ quán không được ép mua — luật sòng) */
export function keepOffer(p: Progress): Progress {
  if (!p.denOffer) return p;
  return { ...p, gu: [...p.gu, foundGu(p, p.denOffer.gu)], denOffer: null };
}
