import { Fragment } from "react";
import { GU_GAME, ITEMS, RECIPES, academyChoices, type GuGameDef, type RecipeDef } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { SPECIES_LABEL } from "../../data/beastTraits";
import { hostable } from "../../game/wildGuHost";

/** Cẩm nang Cổ: số liệu trong game (data/guGame.ts) — vai trò, thức ăn, luyện hóa, chiêu, bị động, tiện ích, cách có được, cổ phương */

const ROLE_LABEL = { combat: "Chiến đấu", passive: "Bị động", cultivate: "Tu luyện", heal: "Trị liệu", enslave: "Nô đạo" } as const;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const itemName = (id: string) => ITEMS[id]?.name ?? lootName(id);
const guName = (id: string) => GU_GAME[id]?.name ?? id;
/** Cổ học đường có thể trao (mọi gia tộc) */
const ACADEMY = new Set(["co-nguyet", "bach", "hung", ""].flatMap((f) => academyChoices(f)));

function food(d: GuGameDef) {
  const f = d.food;
  if (!f.drainPerDay) return "Không cần cho ăn";
  const perDay = (f.amount * f.drainPerDay) / f.restores;
  const every = Math.round(1 / perDay);
  const per = perDay >= 1 || every <= 1 ? `khoảng ${+Math.max(1, perDay).toFixed(1)} mỗi ngày` : `khoảng 1 mỗi ${every} ngày`;
  return `${itemName(f.item)} · mỗi bữa ${f.amount}, ${per}`;
}

function inputs(r: RecipeDef) {
  const parts = [
    ...r.gu.map(guName),
    ...Object.entries(r.items).map(([id, n]) => `${itemName(id)} ×${n}`),
    ...Object.entries(r.mats ?? {}).map(([id, n]) => `${lootName(id)} ×${n}`),
  ];
  if (r.stones) parts.push(`${r.stones} nguyên thạch`);
  return parts.join(" + ");
}

function effects(d: GuGameDef): string[] {
  const out: string[] = [];
  const c = d.combat;
  if (c?.ctrl) out.push(`${c.skill}: khống chế ${c.ctrl.turns} lượt${c.ctrl.slow ? ", trói chân" : ""}${c.ctrl.dodge ? `, +${pct(c.ctrl.dodge)} né` : ""}; tốn ${pct(c.costRatio)} chân nguyên`);
  else if (c && c.power > 0) out.push(`${c.skill}: uy lực ×${c.power}, tốn ${pct(c.costRatio)} chân nguyên, mòn ${c.wear} độ bền mỗi lần${c.crit ? `, +${pct(c.crit)} bạo kích` : ""}`);
  if (d.guard) out.push(`Đỡ ${d.guard.block} sát thương mỗi đòn, tốn ${pct(d.guard.costRatio)} chân nguyên, mòn ${d.guard.wear} độ bền`);
  const p = d.passive ?? {};
  if (p.hp) out.push(`+${p.hp} khí huyết`);
  if (p.atk) out.push(`+${p.atk} công`);
  if (p.def) out.push(`+${p.def} thủ`);
  if (p.speed) out.push(`+${p.speed} tốc độ`);
  if (p.moonBoost) out.push(`Nguyệt nhận mạnh thêm ${pct(p.moonBoost)}`);
  if (d.cultivate) out.push(`Ôn dưỡng khiếu bích nhanh thêm ${pct(d.cultivate.nurture)}`);
  if (d.heal) out.push(`Hồi khí huyết nhanh thêm ${pct(d.heal.regen)}${d.heal.leafPerHour ? `, mọc ${d.heal.leafPerHour} lá sinh cơ mỗi giờ` : ""}`);
  if (d.enslave) out.push(`Nô dịch ${d.enslave.species.map((s) => SPECIES_LABEL[s]).join(", ")} (Cổ chuyển R nô dịch thú chuyển ≤ R)`);
  const u = d.util ?? {};
  if (u.vault) out.push(`Giữ an toàn ${u.vault} nguyên thạch khi tử vong`);
  if (u.storage) out.push(`+${u.storage} chỗ chứa ở nhà`);
  if (u.houseRegen) out.push(`Đang thám hiểm vẫn hồi khí huyết bằng ${pct(u.houseRegen)} lúc nghỉ`);
  if (u.stealth) out.push(`Ít gặp thú mạnh hơn mình (−${pct(u.stealth)})`);
  if (u.deduce) out.push(`Suy diễn sát chiêu nhanh thêm ${pct(u.deduce.speed)}, thêm ${pct(u.deduce.chance)} thành công${u.deduce.oneUse ? " (dùng một lần)" : ""}`);
  if (u.brood) out.push(`Ấp ra ${itemName(u.brood.item)} mỗi ${u.brood.hours} giờ`);
  if (u.soulClue) out.push(`Lục thi thể Cổ Sư: ${pct(u.soulClue)} ra manh mối truyền thừa`);
  if (u.light) out.push("Soi sáng hang tối, bớt nguy hiểm");
  if (u.scout) out.push("Thấy trước một bước ở ngã rẽ thám hiểm");
  return out;
}

export default function GuGameFacts({ id }: { id: string }) {
  const d = GU_GAME[id];
  if (!d) return <p className="small muted">Cổ này chưa dùng được trong game.</p>;
  const eff = effects(d);
  const makes = RECIPES.filter((r) => r.result === id);
  const usedIn = RECIPES.filter((r) => r.gu.includes(id) && r.result !== id);
  const get = [
    ACADEMY.has(id) && "Học đường trao khi khai khiếu",
    d.price ? `Chợ, đấu giá (giá gốc ${d.price.toLocaleString("vi-VN")} nguyên thạch)` : null,
    hostable(d) && "Dã Cổ ký sinh trên thú vương",
    makes.length > 0 && "Hợp luyện",
  ].filter(Boolean) as string[];
  return (
    <>
      <h4>Trong game</h4>
      <dl className="gu-facts">
        <dt>Vai trò</dt><dd>{ROLE_LABEL[d.role]}</dd>
        <dt>Thức ăn</dt><dd>{food(d)}</dd>
        <dt>Luyện hóa</dt><dd>Ý chí {d.will.toLocaleString("vi-VN")} chân nguyên</dd>
        {eff.length > 0 && <><dt>Tác dụng</dt><dd>{eff.map((t) => <div key={t}>{t}</div>)}</dd></>}
        {d.combat?.trait && !d.combat.ctrl && <><dt>Sở trường</dt><dd>{d.combat.trait}</dd></>}
        <dt>Có được ở</dt><dd>{get.length ? get.join(" · ") : <span className="muted">Chưa có nguồn trong game</span>}</dd>
        {makes.map((r) => <Fragment key={r.id}><dt>Cổ phương</dt><dd>{inputs(r)}{r.minRank > 1 ? ` · từ ${r.minRank} chuyển` : ""}{r.src === "nguyen-tac" ? " · nguyên tác" : ""}</dd></Fragment>)}
        {usedIn.length > 0 && <><dt>Dùng để luyện</dt><dd>{usedIn.map((r) => guName(r.result)).join(", ")}</dd></>}
      </dl>
    </>
  );
}
