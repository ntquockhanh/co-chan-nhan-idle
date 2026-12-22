/**
 * Thẻ sự kiện thám hiểm đang chờ chọn: tranh + tên trên tranh, chỉ số thú dạng chip, lựa chọn dạng nút icon.
 * Kết quả của từng lựa chọn hiện một dòng nhỏ dưới nút (thông tin cần để quyết định).
 */
import type { Progress } from "../../game/types";
import { canUseObstacle, encounterEnemy, pendingDef, tollOf } from "../../game/explore";
import { confirmSpend } from "../../game/gameStore";
import { OBSTACLE_ART } from "../../data/obstacleArt";
import { OBSTACLE_STR, type ObstacleNeed } from "../../data/obstacles";
import { EVENT_ART, CHOICE_ICON } from "../../data/exploreArt";
import { UiIcon } from "../../art/uiIcons";
import { BEAST_ART } from "../../data/beastArt";
import { GU_GAME, ITEMS } from "../../data/guGame";
import { PATHS } from "../../data/paths";
import { ENEMIES } from "../../combat/battle";
import { DANGER_LABEL, SPECIES_LABEL, beastTrait, dangerOf } from "../../data/beastTraits";
import { counterMult } from "../../data/pathTraits";
import { enslaveCheck } from "../../game/noDao";
import { mainPath } from "../../game/paths";

/** Lý do khoá lựa chọn cần Cổ / sức */
const NEED_NOTE: Record<ObstacleNeed, string> = { light: "Cần Cổ chiếu sáng đã luyện hoá.", scout: "Cần Cổ trinh sát đã luyện hoá.", str: `Cần sức lực ${OBSTACLE_STR}.` };

export default function ExploreEventCard({ p, onChoose }: { p: Progress; onChoose: (choiceId: string) => void }) {
  const ev = pendingDef(p)!;
  const enemy = p.pendingEvent?.enemyId ? encounterEnemy(p.pendingEvent) : null;
  const trait = enemy ? beastTrait(enemy.id) : null, danger = enemy && dangerOf(enemy, p.rank);
  const tame = enemy ? enslaveCheck(p, enemy, !!enemy.king, ENEMIES) : null;
  const hasEnslaveGu = p.gu.some((g) => g.refined && GU_GAME[g.defId]?.enslave);
  const myPath = mainPath(p);
  const offer = p.pendingEvent?.offer;
  const hasHealFood = Object.values(ITEMS).some((i) => i.heal && (p.items[i.id] ?? 0) > 0);
  const art = EVENT_ART[ev.id] ?? OBSTACLE_ART[ev.id];
  const plain = !enemy && (ev.obstacle || !art); // chướng ngại, hoặc sự kiện chưa có tranh: tên và lời dẫn bằng chữ

  return (
    <div className={`card event-card xev ${ev.obstacle ? "is-obstacle" : ""} ${enemy ? "has-beast" : ""}${danger ? ` dg-${danger}` : ""}`}>
      {/* gặp thú: bố cục 2 cột gọn (hình thú bên trái + tên, chỉ số, mô tả bên phải), không thừa khoảng trống */}
      {enemy ? (
        <div className="xev-beast-header">
          <div className="xev-beast-pic">
            {BEAST_ART[enemy.id] ? (
              <img className="xev-beast-img" src={BEAST_ART[enemy.id].src} alt="" draggable={false} />
            ) : (
              <span className="xev-glyph" aria-hidden="true">?</span>
            )}
          </div>
          <div className="xev-beast-meta">
            <h4 className="xev-beast-name">{enemy.king ? "♛ " : ""}{enemy.name}</h4>
            <div className="xev-chips small">
              <span className="chip">{enemy.rank} chuyển</span>
              <span className="chip" title="Sinh lực">♥ {enemy.hp}</span>
              <span className="chip" title="Công">⚔ {enemy.atk}</span>
              {trait?.path && <span className="chip" style={{ color: PATHS[trait.path].color }}>{PATHS[trait.path].name}</span>}
              {danger && <span className="chip danger">{DANGER_LABEL[danger]}</span>}
              {trait?.path && counterMult(myPath, trait.path) > 1 && <span className="chip good">Ta khắc nó</span>}
              {trait?.path && counterMult(trait.path, myPath) > 1 && <span className="chip danger">Nó khắc ta</span>}
            </div>
            {/* gặp cả bầy thì tả cả bầy, không phải "một con" */}
            {ev.text && <p className="xev-beast-desc">{p.pendingEvent?.pack ? "Cả bầy dã thú chắn đường, mắt đỏ ngầu." : ev.text}</p>}
          </div>
        </div>
      ) : plain ? <h4 className="xev-title-plain">{ev.name}</h4> : (
        <div className="xev-hero">
          {art ? <img src={art} alt="" draggable={false} /> : <span className="xev-glyph" aria-hidden="true">?</span>}
          <h4 className="xev-title" title={ev.text}>{ev.name}</h4>
        </div>
      )}
      {plain && <p className="xev-text small">{ev.text}</p>}
      {offer && <div className="xev-chips small"><span className="chip">{ITEMS[offer.item].name} ×{offer.qty} · {offer.price} ◆</span></div>}
      <div className="xev-choices">
        {ev.choices!.filter((ch) => ch.id !== "thu-phuc" || hasEnslaveGu).map((ch, i) => {
          const lacks = !!ch.need && !canUseObstacle(p, ch.need);
          const noFood = ev.obstacle && ch.id === "nop" && !hasHealFood;
          const disabled = (ch.id === "mua" && (!offer || p.nguyenThach < offer.price)) || (ch.id === "giup" && !ev.obstacle && !hasHealFood) || (ch.id === "thu-phuc" && !tame?.ok) || lacks || noFood;
          const note = lacks ? NEED_NOTE[ch.need!] : noFood ? "Không có đồ ăn để nộp." : ch.id === "thu-phuc" && tame && !tame.ok
            ? (tame.gu ? "Hồn lực không đủ." : `Thiếu Nô đạo Cổ cho ${SPECIES_LABEL[trait!.species]}.`) : ch.outcome;
          // lựa chọn tốn nguyên thạch thì hỏi lại trước
          const cost = ch.id === "mua" && offer ? offer.price : ev.id === "tan-tu" && ch.id === "nop" ? tollOf(p) : 0;
          const pick = () => (cost > 0 ? confirmSpend(cost, ch.id === "mua" ? `Mua ${ITEMS[offer!.item].name} ×${offer!.qty}` : "Nộp lộ phí cho tán tu", () => onChoose(ch.id)) : onChoose(ch.id));
          return (
            <button key={ch.id} type="button" className={`xev-choice ${i === 0 ? "primary" : ""}`} disabled={disabled} title={note} onClick={pick}>
              <div className="xev-choice-head">
                <span className="xev-seal"><UiIcon name={CHOICE_ICON[ch.id] ?? "hint"} /></span>
                <b>{ch.label}</b>
              </div>
              {note && <small>{note}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
