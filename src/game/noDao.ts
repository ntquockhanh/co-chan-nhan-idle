/**
 * Nô đạo: nô dịch dã thú cùng chiến đấu.
 * Nguyên tác: Nô đạo Cổ theo loài, theo chuyển; điều khiển nhiều thú tốn tâm lực nên Cổ Sư Nô đạo luyện hồn phách,
 * hồn phách càng sâu nô dịch được càng nhiều. Điểm yếu: thân thể yếu, dựa vào thú.
 * Game: mỗi con thú trói buộc một Nô đạo Cổ; "hồn lực" giới hạn số thú theo chuyển (sau này Hồn đạo tăng thêm).
 */
import { GU_GAME, ITEMS } from "../data/guGame";
import { KING_MULT, beastTrait, kingName } from "../data/beastTraits";
import type { EnemyDef } from "../combat/battle";
import type { GuInstance, Pet, Progress } from "./types";
import { takeForUse } from "./home";

export const SOUL_BY_RANK: Record<number, number> = { 1: 2, 2: 3, 3: 5, 4: 8, 5: 12 };
export const petSoulCost = (rank: number, king: boolean) => rank * (king ? 2 : 1);
export const ENSLAVE_BASE = 0.6;
export const ENSLAVE_PER_RANK = 0.15;
export const ENSLAVE_MAX = 0.95;
export const PET_DRAIN_PER_DAY = 60;     // độ no mất mỗi ngày thực
export const PET_FOOD = "thit-thu";      // mỗi miếng hồi 50 no
export const PET_FOOD_RESTORE = 50;
export const PET_REST_FULL_SECONDS = 900;
export const PET_START_HP = 0.5;         // vừa thu phục: còn nửa khí huyết
export const PET_ATK_MULT = 0.7;         // thú nô dịch đánh yếu hơn khi còn hoang (nghe lệnh, không liều mạng)

// ── Tâm lực: chỉ số riêng, không dùng chân nguyên. Nguyên tác: điều khiển nhiều thú tốn tâm lực (Nô đạo tốn ít chân nguyên);
//    Cổ Sư giỏi vừa công vừa di chuyển vừa phòng thủ cùng lúc, chia chân nguyên cho từng việc. Game: tâm lực cao thì
//    một lượt làm được nhiều việc (vừa ra chiêu vừa hồi khí huyết…), thú nô dịch dùng chung nguồn tâm lực. Số liệu do game đặt. ──
export const TAM_LUC_BASE = 40;
export const TAM_LUC_PER_RANK = 30;
/** Trí đạo sửa đổi tâm trí, Hồn đạo bồi hồn phách (nguyên tác) → mỗi bậc cảnh giới hai lưu phái này thêm tâm lực (số liệu game) */
export const TAM_LUC_PER_MIND_REALM = 20;
export const maxTamLuc = (p: Progress) =>
  TAM_LUC_BASE + TAM_LUC_PER_RANK * p.rank + TAM_LUC_PER_MIND_REALM * ((p.paths?.realm.tri ?? 0) + (p.paths?.realm.hon ?? 0));
/** Làm nhiều việc cùng lúc: cứ đủ TAM_LUC_PER_EXTRA_ACTION tâm lực tối đa thì thêm một việc mỗi lượt; mỗi việc thêm tốn TAM_LUC_EXTRA_COST */
export const TAM_LUC_PER_EXTRA_ACTION = 80;
export const TAM_LUC_EXTRA_COST = 10;
export const MAX_EXTRA_ACTIONS = 3;
export const extraActions = (p: Progress) => Math.min(MAX_EXTRA_ACTIONS, Math.floor(maxTamLuc(p) / TAM_LUC_PER_EXTRA_ACTION));
/** Tâm lực mỗi lần thú ra đòn = chuyển của thú (thú vương ×2) × hệ số */
export const TAM_LUC_PER_ACT = 2;
export const petActCost = (rank: number, king: boolean) => rank * (king ? 2 : 1) * TAM_LUC_PER_ACT;
export const TAM_LUC_REST_FULL_SECONDS = 600; // nghỉ ngơi hồi đầy ~10 phút
export const TAM_LUC_BUSY_RATIO = 0.4;        // đang làm việc khác hồi chậm hơn

// ── Chém đầu: kẻ địch lách qua tối đa BYPASS_BASE con thú để đánh thẳng vào chủ;
//    bầy che chắn đông hơn thế thì phải hạ bớt thú trước. Thú mất kiểm soát không tính là che chắn. ──
export const BYPASS_BASE = 2;
/** Tăng / giảm số thú lách qua được (game, đã chốt với người chơi):
 *  + nhanh hơn chủ mỗi BYPASS_SPEED_STEP điểm tốc độ · + lưu phái thân pháp / ẩn nấp · + cao chuyển hơn mọi con thú che chắn
 *  − bầy có thú vương dẫn đàn · − mỗi con thú nhanh hơn kẻ địch (chặn đường) */
export const BYPASS_SPEED_STEP = 3;
export const BYPASS_PATHS: string[] = ["phong", "anh"];
export interface BypassInput { atkSpeed: number; atkPath: string | null; atkRank: number; masterSpeed: number; screen: { speed: number; rank: number; king?: boolean }[] }
export function bypassCount(b: BypassInput) {
  let n = BYPASS_BASE;
  n += Math.floor(Math.max(0, b.atkSpeed - b.masterSpeed) / BYPASS_SPEED_STEP);
  if (b.atkPath && BYPASS_PATHS.includes(b.atkPath)) n += 1;
  if (b.screen.length && b.atkRank > Math.max(...b.screen.map((x) => x.rank))) n += 1;
  if (b.screen.some((x) => x.king)) n -= 1;
  n -= b.screen.filter((x) => x.speed > b.atkSpeed).length;
  return Math.max(0, n);
}

const DAY = 86400;
const log = (p: Progress, msg: string) => { p.log = [msg, ...p.log].slice(0, 40); };

/** Chỉ số thực của một dã thú (có tính thú vương). ENEMIES truyền vào để tránh vòng import. */
export function beastStats(base: EnemyDef, king: boolean): EnemyDef {
  if (!king) return base;
  return {
    ...base, king: true, name: kingName(base.name),
    hp: Math.round(base.hp * KING_MULT.hp), atk: Math.round(base.atk * KING_MULT.atk), def: Math.round(base.def * KING_MULT.def),
    reward: [base.reward[0] * KING_MULT.reward, base.reward[1] * KING_MULT.reward],
  };
}

export const soulCap = (p: Progress) => SOUL_BY_RANK[p.rank] ?? 12;
export function soulUsed(p: Progress, enemies: EnemyDef[]) {
  return (p.pets ?? []).reduce((s, x) => s + petSoulCost(enemies.find((e) => e.id === x.enemyId)?.rank ?? 1, x.king), 0);
}

/** Cổ chuyển cần để nô dịch: thú chuyển R cần Cổ ≥ R; thú vương cần ≥ R+1 */
export const needGuRank = (beastRank: number, king: boolean) => beastRank + (king ? 1 : 0);

/** Nô đạo Cổ phù hợp nhất (vừa đủ chuyển) để nô dịch con thú này */
export function enslaveGuFor(p: Progress, enemy: EnemyDef, king: boolean): GuInstance | undefined {
  const sp = beastTrait(enemy.id).species;
  const need = needGuRank(enemy.rank, king);
  return p.gu.filter((g) => g.refined && GU_GAME[g.defId]?.enslave?.species.includes(sp) && GU_GAME[g.defId].rank >= need)
    .sort((a, b) => GU_GAME[a.defId].rank - GU_GAME[b.defId].rank)[0];
}

export function enslaveCheck(p: Progress, enemy: EnemyDef, king: boolean, enemies: EnemyDef[]) {
  const gu = enslaveGuFor(p, enemy, king);
  const soulOk = soulUsed(p, enemies) + petSoulCost(enemy.rank, king) <= soulCap(p);
  return { gu, soulOk, ok: !!gu && soulOk };
}

export const enslaveChance = (gu: GuInstance, enemy: EnemyDef, king: boolean) =>
  Math.min(ENSLAVE_MAX, ENSLAVE_BASE + ENSLAVE_PER_RANK * (GU_GAME[gu.defId].rank - needGuRank(enemy.rank, king)));

/** Thêm thú vào bầy (đột biến p): Cổ rời không khiếu, trói buộc với con thú */
export function addPet(p: Progress, enemy: EnemyDef, king: boolean, gu: GuInstance, uid: string) {
  p.gu = p.gu.filter((g) => g.uid !== gu.uid);
  const st = beastStats(enemy, king);
  p.pets = [...(p.pets ?? []), { uid, enemyId: enemy.id, king, hp: Math.round(st.hp * PET_START_HP), satiety: 100, gu: { ...gu } }];
}

export const petName = (pet: Pet, enemies: EnemyDef[]) => {
  const e = enemies.find((x) => x.id === pet.enemyId);
  return e ? beastStats(e, pet.king).name : pet.enemyId;
};
export const petMaxHp = (pet: Pet, enemies: EnemyDef[]) => {
  const e = enemies.find((x) => x.id === pet.enemyId);
  return e ? beastStats(e, pet.king).hp : 1;
};

/** Sau trận: cập nhật khí huyết thú; thú chết thì Nô đạo Cổ chết theo (đột biến p) */
export function applyPetHp(p: Progress, petHp: Record<string, number>, enemies: EnemyDef[], tamUsed = 0) {
  if (tamUsed) p.tamLuc = Math.max(0, (p.tamLuc ?? maxTamLuc(p)) - tamUsed);
  if (!Object.keys(petHp).length) return;
  const keep: Pet[] = [];
  for (const pet of p.pets ?? []) {
    const hp = petHp[pet.uid];
    if (hp == null) { keep.push(pet); continue; }
    if (hp <= 0) { log(p, `${petName(pet, enemies)} tử trận, ${GU_GAME[pet.gu.defId].name} chết theo.`); continue; }
    keep.push({ ...pet, hp });
  }
  p.pets = keep;
}

/** Bước tick: đói dần, tự ăn thịt thú nếu bật tự cho ăn, hồi máu khi không thám hiểm; đói lả thì bỏ đi (đột biến p) */
export function tickPets(p: Progress, dt: number, enemies: EnemyDef[], doLog = true) {
  const tMax = maxTamLuc(p);
  if ((p.tamLuc ?? tMax) < tMax) {
    const rate = (tMax / TAM_LUC_REST_FULL_SECONDS) * (p.activity === "nghi" ? 1 : TAM_LUC_BUSY_RATIO);
    p.tamLuc = Math.min(tMax, (p.tamLuc ?? tMax) + rate * dt);
  }
  if (!p.pets?.length) return;
  const keep: Pet[] = [];
  for (const pet0 of p.pets) {
    const pet = { ...pet0 };
    pet.satiety = Math.max(0, pet.satiety - (PET_DRAIN_PER_DAY / DAY) * dt);
    if (p.autoFeed && pet.satiety <= 100 - PET_FOOD_RESTORE && takeForUse(p, PET_FOOD, 1)) pet.satiety += PET_FOOD_RESTORE;
    if (p.activity !== "tham-hiem") pet.hp = Math.min(petMaxHp(pet, enemies), pet.hp + (petMaxHp(pet, enemies) / PET_REST_FULL_SECONDS) * dt);
    if (pet.satiety <= 0) {
      p.gu = [...p.gu, { ...pet.gu }];
      if (doLog) log(p, `${petName(pet, enemies)} đói lả, bỏ đi. ${GU_GAME[pet.gu.defId].name} trở về không khiếu.`);
      continue;
    }
    keep.push(pet);
  }
  p.pets = keep;
}

export function feedPet(p: Progress, uid: string): Progress {
  const next: Progress = { ...p };
  if (!takeForUse(next, PET_FOOD, 1)) return p;
  return { ...next, pets: p.pets.map((x) => (x.uid === uid ? { ...x, satiety: Math.min(100, x.satiety + PET_FOOD_RESTORE) } : x)) };
}

/** Thả thú: Nô đạo Cổ trở về không khiếu */
export function releasePet(p: Progress, uid: string, enemies: EnemyDef[]): Progress {
  const pet = p.pets.find((x) => x.uid === uid);
  if (!pet) return p;
  return {
    ...p, pets: p.pets.filter((x) => x.uid !== uid), gu: [...p.gu, { ...pet.gu }],
    log: [`Thả ${petName(pet, enemies)} về rừng, ${GU_GAME[pet.gu.defId].name} trở về không khiếu.`, ...p.log].slice(0, 40),
  };
}

export const PET_FOOD_NAME = () => ITEMS[PET_FOOD].name;
