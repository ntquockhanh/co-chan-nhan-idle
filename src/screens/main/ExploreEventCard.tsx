/**
 * Thẻ sự kiện thám hiểm đang chờ chọn: tranh + tên trên tranh, chỉ số thú dạng chip, lựa chọn dạng nút icon.
 * Kết quả của từng lựa chọn hiện một dòng nhỏ dưới nút (thông tin cần để quyết định).
 */
import type { Progress } from "../../game/types";
import { canUseObstacle, encounterEnemy, pendingDef } from "../../game/explore";
import { OBSTACLE_ART } from "../../data/obstacleArt";
import { OBSTACLE_STR, type ObstacleNeed } from "../../data/obstacles";
import { EVENT_ART, CHOICE_ICON } from "../../data/exploreArt";
import { UiIcon } from "../../art/uiIcons";
import { BEAST_ART } from "../../data/beastArt";
import { GU_GAME, ITEMS } from "../../data/guGame";
import { PATHS } from "../../data/paths";
import { ENEMIES } from "../../combat/battle";
import { SPECIES_LABEL, beastTrait } from "../../data/beastTraits";
import { counterMult } from "../../data/pathTraits";
import { enslaveCheck } from "../../game/noDao";
import { mainPath } from "../../game/paths";

/** Lý do khoá lựa chọn cần Cổ / sức */
const NEED_NOTE: Record<ObstacleNeed, string> = { light: "Cần Cổ chiếu sáng đã luyện hoá.", scout: "Cần Cổ trinh sát đã luyện hoá.", str: `Cần sức lực ${OBSTACLE_STR}.` };

export default function ExploreEventCard({ p, onChoose }: { p: Progress; onChoose: (choiceId: string) => void }) {
  const ev = pendingDef(p)!;
  const enemy = p.pendingEvent?.enemyId ? encounterEnemy(p.pendingEvent) : null;
  const trait = enemy ? beastTrait(enemy.id) : null;
  const tame = enemy ? enslaveCheck(p, enemy, !!enemy.king, ENEMIES) : null;
  const hasEnslaveGu = p.gu.some((g) => g.refined && GU_GAME[g.defId]?.enslave);
  const myPath = mainPath(p);
  const offer = p.pendingEvent?.offer;
  const hasHealFood = Object.values(ITEMS).some((i) => i.heal && (p.items[i.id] ?? 0) > 0);
  const art = EVENT_ART[ev.id] ?? OBSTACLE_ART[ev.id];

  return (
    <div className={`card event-card xev ${ev.obstacle ? "is-obstacle" : ""} ${enemy ? "has-beast" : ""}`}>
      {/* chướng ngại đã vẽ trên đường (màn lên đường dọc): thẻ chỉ cần tên + lựa chọn */}
      {ev.obstacle ? <h4 className="xev-title-plain">{ev.name}</h4> : <div className="xev-hero">
        {art ? <img src={art} alt="" draggable={false} /> : <span className="xev-glyph" aria-hidden="true">?</span>}
        {enemy && BEAST_ART[enemy.id] && <img className="event-hero-beast" src={BEAST_ART[enemy.id].src} alt="" draggable={false} />}
        <h4 className="xev-title" title={ev.text}>{enemy ? enemy.name : ev.name}</h4>
      </div>}
      {enemy && (
        <div className="xev-chips small">
          <span className="chip">{enemy.rank} chuyển</span>
          <span className="chip" title="Sinh lực">♥ {enemy.hp}</span>
          <span className="chip" title="Công">⚔ {enemy.atk}</span>
          {trait?.path && <span className="chip" style={{ color: PATHS[trait.path].color }}>{PATHS[trait.path].name}</span>}
          {enemy.king && <span className="chip danger">Thú vương</span>}
          {enemy.rank > p.rank && !enemy.king && <span className="chip danger">Mạnh hơn ta</span>}
          {trait?.path && counterMult(myPath, trait.path) > 1 && <span className="chip good">Ta khắc nó</span>}
          {trait?.path && counterMult(trait.path, myPath) > 1 && <span className="chip danger">Nó khắc ta</span>}
        </div>
      )}
      {ev.obstacle && <p className="xev-text small">{ev.text}</p>}
      {offer && <div className="xev-chips small"><span className="chip">{ITEMS[offer.item].name} ×{offer.qty} · {offer.price} ◆</span></div>}
      <div className="xev-choices">
        {ev.choices!.filter((ch) => ch.id !== "thu-phuc" || hasEnslaveGu).map((ch, i) => {
          const lacks = !!ch.need && !canUseObstacle(p, ch.need);
          const noFood = ev.obstacle && ch.id === "nop" && !hasHealFood;
          const disabled = (ch.id === "mua" && (!offer || p.nguyenThach < offer.price)) || (ch.id === "giup" && !ev.obstacle && !hasHealFood) || (ch.id === "thu-phuc" && !tame?.ok) || lacks || noFood;
          const note = lacks ? NEED_NOTE[ch.need!] : noFood ? "Không có đồ ăn để nộp." : ch.id === "thu-phuc" && tame && !tame.ok
            ? (tame.gu ? "Hồn lực không đủ." : `Thiếu Nô đạo Cổ cho ${SPECIES_LABEL[trait!.species]}.`) : ch.outcome;
          return (
            <button key={ch.id} type="button" className={`xev-choice ${i === 0 ? "primary" : ""}`} disabled={disabled} title={note} onClick={() => onChoose(ch.id)}>
              <span className="xev-seal"><UiIcon name={CHOICE_ICON[ch.id] ?? "hint"} /></span>
              <b>{ch.label}</b>
              {note && <small>{note}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
