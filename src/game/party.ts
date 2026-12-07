// Tổ đội: dữ liệu tổ nằm ở kho chung (WorldStore, bộ sưu tập "party"); thuê Cổ Sư gia tộc nằm trong save người thuê
// và được ghi vào tổ để đếm giới hạn. Nguyên tác: lang triều tính chiến công theo tiểu tổ, mỗi tổ có tổ trưởng.
import type { Hire, Progress } from "./types";
import { HIRE_FIRST, HIRE_GIVEN, HIRE_MAX_PER_PARTY, HIRE_PRICE_PER_RANK_DAY, PARTY_MAX } from "../data/tide";
import { seeded } from "./inheritance";
import type { Doc, WorldStore } from "./worldStore";
import { newGu } from "./guSystem";
import { GU_GAME, ITEMS } from "../data/guGame";
import { lootName } from "../data/exploreLoot";

export interface Member { tag: string; name: string; rank: number; at: number }
export interface HireRef { owner: string; id: string; name: string; rank: number; until: number }
export interface Party {
  id: string; name: string; village: string; leader: string; members: Member[]; memberTags: string[]; requests: Member[]; hires: HireRef[];
  /** Kho tổ: chiến lợi phẩm trận tổ đội, tổ trưởng chia */
  chest?: Bundle;
  /** Đồ tổ trưởng đã chia, chờ người nhận lấy về (theo tag) */
  mail?: Record<string, Bundle>;
}
/** Một gói đồ: nguyên thạch, vật phẩm, vật liệu, Cổ (id, mỗi phần tử một con) */
export interface Bundle { stones?: number; items?: Record<string, number>; materials?: Record<string, number>; gu?: string[] }

const asParty = (d: Doc | null): Party | null => (d && d.id ? (d as unknown as Party) : null);
const liveHires = (pt: Party, now = Date.now()) => (pt.hires ?? []).filter((h) => h.until > now);
export const partySize = (pt: Party, now = Date.now()) => pt.members.length + liveHires(pt, now).length;
export const hireCount = (pt: Party, now = Date.now()) => liveHires(pt, now).length;

export async function myParty(store: WorldStore, tag: string): Promise<Party | null> {
  const list = await store.query("party", "memberTags", "array-contains", tag);
  return asParty(list[0] ?? null);
}
export async function villageParties(store: WorldStore, village: string): Promise<Party[]> {
  return (await store.query("party", "village", "==", village)).map(asParty).filter((x): x is Party => !!x && x.members.length > 0);
}

export async function createParty(store: WorldStore, me: Member, name: string, village: string): Promise<Party> {
  if (await myParty(store, me.tag)) throw new Error("Đã ở trong một tổ.");
  const id = `pt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const pt: Party = { id, name: name.trim().slice(0, 30) || `Tổ của ${me.name}`, village, leader: me.tag, members: [me], memberTags: [me.tag], requests: [], hires: [] };
  await store.mutate("party", id, () => pt as unknown as Doc);
  return pt;
}

/** Sửa tổ có khóa; `fn` ném lỗi để hủy */
async function edit(store: WorldStore, id: string, fn: (pt: Party) => void): Promise<Party | null> {
  let err: unknown = null;
  const d = await store.mutate("party", id, (prev) => {
    const pt = asParty(prev);
    if (!pt) { err = new Error("Tổ không còn."); return null; }
    try { fn(pt); } catch (e) { err = e; return null; }
    pt.memberTags = pt.members.map((m) => m.tag);
    return pt as unknown as Doc;
  });
  if (err) throw err;
  return asParty(d);
}

export const requestJoin = (store: WorldStore, id: string, me: Member) => edit(store, id, (pt) => {
  if (pt.memberTags.includes(me.tag)) throw new Error("Đã ở trong tổ.");
  if (partySize(pt) >= PARTY_MAX) throw new Error("Tổ đã đủ người.");
  pt.requests = [...pt.requests.filter((r) => r.tag !== me.tag), me];
});
/** Người rời / bị đuổi chưa lấy đồ được chia: trả lại kho tổ */
function returnMail(pt: Party, tag: string) {
  const b = pt.mail?.[tag];
  if (!b) return;
  pt.chest = mergeBundle(pt.chest, b);
  const mail = { ...pt.mail }; delete mail[tag]; pt.mail = mail;
}
const leaderOnly = (pt: Party, tag: string) => { if (pt.leader !== tag) throw new Error("Chỉ tổ trưởng làm được."); };
export const approve = (store: WorldStore, id: string, leader: string, tag: string) => edit(store, id, (pt) => {
  leaderOnly(pt, leader);
  const r = pt.requests.find((x) => x.tag === tag);
  pt.requests = pt.requests.filter((x) => x.tag !== tag);
  if (!r) return;
  if (partySize(pt) >= PARTY_MAX) throw new Error("Tổ đã đủ người.");
  pt.members.push({ ...r, at: Date.now() });
});
export const reject = (store: WorldStore, id: string, leader: string, tag: string) => edit(store, id, (pt) => {
  leaderOnly(pt, leader); pt.requests = pt.requests.filter((x) => x.tag !== tag);
});
export const kick = (store: WorldStore, id: string, leader: string, tag: string) => edit(store, id, (pt) => {
  leaderOnly(pt, leader);
  if (tag === leader) throw new Error("Không thể tự đuổi mình.");
  pt.members = pt.members.filter((m) => m.tag !== tag);
  returnMail(pt, tag);
  pt.hires = (pt.hires ?? []).filter((h) => h.owner !== tag);
});
export const transfer = (store: WorldStore, id: string, leader: string, tag: string) => edit(store, id, (pt) => {
  leaderOnly(pt, leader);
  if (!pt.memberTags.includes(tag)) throw new Error("Người này không ở trong tổ.");
  pt.leader = tag;
});
/** Rời tổ; tổ trưởng rời thì người vào lâu nhất lên thay; tổ trống thì giải tán */
export const leave = (store: WorldStore, id: string, tag: string) => edit(store, id, (pt) => {
  pt.members = pt.members.filter((m) => m.tag !== tag);
  returnMail(pt, tag);
  pt.hires = (pt.hires ?? []).filter((h) => h.owner !== tag);
  pt.requests = [];
  if (pt.leader === tag && pt.members.length) pt.leader = [...pt.members].sort((a, b) => a.at - b.at)[0].tag;
});

// ── Thuê Cổ Sư gia tộc ──
export const hirePrice = (rank: number) => HIRE_PRICE_PER_RANK_DAY * rank;
/** Người sẵn sàng cho thuê hôm nay (đổi mỗi ngày) */
export function hireCandidates(p: Progress, villageClans: string[], now = Date.now()): Hire[] {
  const day = Math.floor(now / 86400_000);
  const rand = seeded(`thue-${day}`);
  const out: Hire[] = [];
  for (let i = 0; i < 4; i++) {
    const rank = 1 + Math.floor(rand() * p.rank);
    const clan = villageClans.length ? villageClans[Math.floor(rand() * villageClans.length)] : HIRE_FIRST[0];
    let name = `${clan} ${HIRE_GIVEN[Math.floor(rand() * HIRE_GIVEN.length)]}`;
    while (out.some((x) => x.name === name)) name = `${clan} ${HIRE_GIVEN[Math.floor(rand() * HIRE_GIVEN.length)]}`;
    out.push({ id: `thue-${day}-${i}`, name, rank, until: 0 });
  }
  return out;
}
/** Thuê một ngày: ghi vào tổ (đếm giới hạn) rồi trừ tiền trong save. Trả save mới */
export async function hire(store: WorldStore, p: Progress, partyId: string, me: string, h: Hire, now = Date.now()): Promise<(p: Progress) => Progress> {
  if (p.nguyenThach < hirePrice(h.rank)) throw new Error("Không đủ nguyên thạch.");
  if (p.party.hires.some((x) => x.id === h.id && x.until > now)) throw new Error("Đã thuê người này.");
  const until = now + 86400_000;
  await edit(store, partyId, (pt) => {
    if (hireCount(pt, now) >= HIRE_MAX_PER_PARTY) throw new Error(`Mỗi tổ thuê tối đa ${HIRE_MAX_PER_PARTY} người.`);
    if (partySize(pt, now) >= PARTY_MAX) throw new Error("Tổ đã đủ người.");
    pt.hires = [...liveHires(pt, now), { owner: me, id: h.id, name: h.name, rank: h.rank, until }];
  });
  return (pp) => {
    if (pp.nguyenThach < hirePrice(h.rank)) return pp;
    return {
      ...pp, nguyenThach: pp.nguyenThach - hirePrice(h.rank),
      party: { ...pp.party, hires: [...pp.party.hires.filter((x) => x.until > now), { ...h, until }] },
      log: [`Thuê ${h.name} (${h.rank} chuyển) một ngày: −${hirePrice(h.rank)} nguyên thạch.`, ...pp.log].slice(0, 40),
    };
  };
}
/** Đồng bộ tổ viên thuê đã tử trận / hết hạn lên tổ */
export const syncHires = (store: WorldStore, partyId: string, me: string, mine: Hire[], now = Date.now()) => edit(store, partyId, (pt) => {
  pt.hires = [...(pt.hires ?? []).filter((h) => h.owner !== me && h.until > now), ...mine.filter((h) => h.until > now).map((h) => ({ owner: me, ...h }))];
});

// ── Kho tổ: chiến lợi phẩm trận tổ đội về tay tổ trưởng, tổ trưởng chia ──
const addMap = (a: Record<string, number> | undefined, b: Record<string, number> | undefined, sign = 1) => {
  const out = { ...(a ?? {}) };
  for (const [k, n] of Object.entries(b ?? {})) { out[k] = (out[k] ?? 0) + sign * n; if (out[k] <= 0) delete out[k]; }
  return out;
};
export const bundleEmpty = (b?: Bundle | null) => !b || (!(b.stones ?? 0) && !Object.keys(b.items ?? {}).length && !Object.keys(b.materials ?? {}).length && !(b.gu ?? []).length);
export const mergeBundle = (a: Bundle | undefined, b: Bundle): Bundle => ({
  stones: (a?.stones ?? 0) + (b.stones ?? 0), items: addMap(a?.items, b.items), materials: addMap(a?.materials, b.materials), gu: [...(a?.gu ?? []), ...(b.gu ?? [])],
});
/** Bớt b khỏi a; null nếu a không đủ */
export function takeBundle(a: Bundle | undefined, b: Bundle): Bundle | null {
  if ((b.stones ?? 0) > (a?.stones ?? 0)) return null;
  for (const [k, n] of Object.entries(b.items ?? {})) if (n <= 0 || (a?.items?.[k] ?? 0) < n) return null;
  for (const [k, n] of Object.entries(b.materials ?? {})) if (n <= 0 || (a?.materials?.[k] ?? 0) < n) return null;
  const gu = [...(a?.gu ?? [])];
  for (const id of b.gu ?? []) { const i = gu.indexOf(id); if (i < 0) return null; gu.splice(i, 1); }
  return { stones: (a?.stones ?? 0) - (b.stones ?? 0), items: addMap(a?.items, b.items, -1), materials: addMap(a?.materials, b.materials, -1), gu };
}
export function bundleText(b: Bundle): string {
  const out: string[] = [];
  if (b.stones) out.push(`${b.stones} nguyên thạch`);
  for (const [k, n] of Object.entries(b.items ?? {})) out.push(`${ITEMS[k]?.name ?? k} ×${n}`);
  for (const [k, n] of Object.entries(b.materials ?? {})) out.push(`${lootName(k)} ×${n}`);
  for (const id of b.gu ?? []) out.push(`dã Cổ ${GU_GAME[id]?.name ?? id}`);
  return out.join(", ");
}
/** Nhận gói đồ vào save (Cổ bắt được là dã Cổ, phải luyện hóa) */
export function applyBundle(p: Progress, b: Bundle): Progress {
  return {
    ...p, nguyenThach: p.nguyenThach + (b.stones ?? 0), items: addMap(p.items, b.items), materials: addMap(p.materials, b.materials),
    gu: [...p.gu, ...(b.gu ?? []).filter((id) => GU_GAME[id]).map((id) => newGu(id, "hoang", p.rank))],
  };
}
export const addToChest = (store: WorldStore, id: string, b: Bundle) => edit(store, id, (pt) => { pt.chest = mergeBundle(pt.chest, b); });
/** Tổ trưởng chia đồ trong kho cho một người trong tổ */
export const giveFromChest = (store: WorldStore, id: string, leader: string, to: string, b: Bundle) => edit(store, id, (pt) => {
  leaderOnly(pt, leader);
  if (!pt.memberTags.includes(to)) throw new Error("Người này không ở trong tổ.");
  const left = takeBundle(pt.chest, b);
  if (!left) throw new Error("Kho tổ không đủ.");
  pt.chest = left;
  pt.mail = { ...(pt.mail ?? {}), [to]: mergeBundle(pt.mail?.[to], b) };
});
/** Lấy đồ được chia về (bớt khỏi tổ trước, rồi mới cho vào save) */
export async function claimMail(store: WorldStore, id: string, tag: string): Promise<Bundle | null> {
  let got: Bundle | null = null;
  await edit(store, id, (pt) => {
    const b = pt.mail?.[tag];
    if (bundleEmpty(b)) throw new Error("");
    got = b!;
    const mail = { ...(pt.mail ?? {}) }; delete mail[tag]; pt.mail = mail;
  }).catch(() => null);
  return got;
}
