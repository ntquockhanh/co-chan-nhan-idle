import { useEffect, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { ENEMIES, simulateBattle, playerFighter, type BattleResult, type EnemyDef } from "../../combat/battle";
import PhaserStage from "../../combat/PhaserStage";
import { combatAnimating, updateProgress } from "../../game/gameStore";
import { capacityOf, setActivity } from "../../game/progression";
import { applyWear, combatGu, defOf } from "../../game/guSystem";
import { applyBattleHp, dieAndRevive } from "../../game/vitality";
import VitalityCard from "./VitalityCard";

const ENTRY_COST_RATIO = 0.2; // mỗi trận tốn 20% chân nguyên (chống farm vô hạn)

export default function CombatTab({ c, p }: { c: Character; p: Progress }) {
  const [battle, setBattle] = useState<BattleResult | null>(null);
  const [battleId, setBattleId] = useState(0);
  const [animDone, setAnimDone] = useState(false);
  const [useAnim, setUseAnim] = useState(true);
  const [phaserOk, setPhaserOk] = useState(true);
  const [speed, setSpeed] = useState(1);
  const me = playerFighter(c, p);

  const entryCost = capacityOf(c, p) * ENTRY_COST_RATIO;
  const inSeclusion = p.activity === "tu-luyen";
  const canFight = p.chanNguyen >= entryCost && !inSeclusion && !p.injured;

  const fight = (e: EnemyDef) => {
    if (!canFight) return;
    // 1. Tính kết quả ngay bằng logic thuần
    const r = simulateBattle(c, { ...p, chanNguyen: p.chanNguyen - entryCost }, e);
    // 2. Áp dụng phần thưởng / tiêu hao ngay (animation chỉ để xem)
    updateProgress((_c, pp0) => {
      const pp = applyWear(pp0, r.guUses); // Cổ chiến đấu mất độ bền theo số lần dùng
      const msg = {
        win: `Đánh bại ${e.name}: +${r.reward} nguyên thạch.`,
        retreat: `Bại dưới tay ${e.name}, may mắn thoát thân.`,
        draw: `Bất phân thắng bại với ${e.name}, rút lui.`,
        death: `Bị ${e.name} giết chết.`,
      }[r.outcome];
      const next: Progress = {
        ...pp,
        nguyenThach: pp.nguyenThach + r.reward,
        chanNguyen: Math.max(0, pp.chanNguyen - entryCost - r.essenceUsed),
        log: [msg, ...pp.log].slice(0, 40),
      };
      if (r.outcome === "death") return dieAndRevive(next, `bị ${e.name} giết`);
      applyBattleHp(next, r.hpAfter);
      return next;
    });
    setAnimDone(false);
    setBattleId((n) => n + 1);
    setBattle(r);
  };

  const showAnim = battle && useAnim && phaserOk;
  const finished = battle && (!showAnim || animDone);
  const animating = !!(showAnim && !animDone);
  useEffect(() => { combatAnimating.set(animating); }, [animating]);
  useEffect(() => () => combatAnimating.set(false), []);

  return (
    <div className="tab-content">
      <div className="card">
        <div className="row-between">
          <h4>Chiến đấu</h4>
          <div className="row-gap">
            <button className={`toggle ${useAnim ? "on" : ""}`} onClick={() => setUseAnim((v) => !v)}>
              {useAnim ? "Hoạt ảnh: bật" : "Hoạt ảnh: tắt"}
            </button>
            {useAnim && (
              <button className="toggle on" onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}>×{speed}</button>
            )}
          </div>
        </div>
        <p className="muted small">
          Khí huyết {Math.floor(Math.min(p.hp, me.hp))}/{me.hp} · Công {me.atk} · Thủ {me.def}. Mỗi trận tốn {Math.round(entryCost)} chân nguyên; Cổ chiến đấu tiêu thêm chân nguyên và mất độ bền mỗi lần dùng, hết thì dùng quyền cước.
          {" "}{combatGu(p).length ? `Cổ chiến đấu: ${combatGu(p).map((g) => `${defOf(g).name} (bền ${Math.round(g.durability)})`).join(", ")}.` : "Chưa có Cổ chiến đấu đã luyện hóa."}
        </p>
        {inSeclusion && (
          <div className="notice-inline">
            <span>Đang bế quan tu luyện — xuất quan mới có thể chiến đấu.</span>
            <button className="btn" onClick={() => updateProgress((_c, pp) => setActivity(pp, "nghi"))}>Xuất quan</button>
          </div>
        )}
        {p.injured && <p className="small error">Đang trọng thương — dưỡng thương xong mới chiến đấu được.</p>}
        {!phaserOk && <p className="small error">Chưa tải được Phaser ở bản này — hiển thị trận đấu bằng nhật ký.</p>}
      </div>

      <VitalityCard p={p} compact />

      {showAnim && (
        <PhaserStage
          key={battleId}
          result={battle}
          speed={speed}
          onDone={() => setAnimDone(true)}
          onUnavailable={() => setPhaserOk(false)}
        />
      )}

      {showAnim && !animDone && (
        <button className="btn btn-block" onClick={() => setAnimDone(true)}>Bỏ qua ›</button>
      )}

      {battle && finished && (
        <div className={`card result ${battle.winner}`}>
          <h4>{{
            win: `Thắng ${battle.enemy.name}!`,
            retreat: `Thua ${battle.enemy.name} — thoát thân`,
            draw: `Bất phân thắng bại`,
            death: `Tử vong dưới tay ${battle.enemy.name}`,
          }[battle.outcome]}</h4>
          {battle.winner === "player" && <p>+{battle.reward} nguyên thạch</p>}
          <p className="small muted">Khí huyết {battle.startHp} → {Math.max(0, battle.hpAfter)}</p>
          <div className="battle-log">
            {battle.events.map((ev, i) =>
              ev.type === "attack" ? (
                <p key={i} className={ev.actor}>
                  {ev.actor === "player" ? c.name : battle.enemy.name} dùng {ev.skill}: −{ev.damage}
                  {ev.crit ? " (bạo kích)" : ""}
                </p>
              ) : ev.type === "escape" ? (
                <p key={i} className="player"><i>{ev.success ? "Thoát thân thành công" : "Thoát thân thất bại — phải liều chết"} ({Math.round(ev.chance * 100)}%)</i></p>
              ) : null
            )}
          </div>
        </div>
      )}

      <h4 className="section-title">Yêu thú quanh vùng</h4>
      <div className="faction-list">
        {ENEMIES.map((e) => (
          <div key={e.id} className="enemy-card">
            <div>
              <b style={{ color: e.color }}>{e.name}</b>
              <p className="muted small">Chuyển {e.rank} · Sinh lực {e.hp} · Công {e.atk} · Thưởng {e.reward[0]}–{e.reward[1]} ◆
                {e.rank > p.rank && <span className="danger-tag"> · Nguy hiểm</span>}</p>
            </div>
            <button className="btn btn-primary" disabled={(!!battle && !finished) || !canFight} onClick={() => fight(e)}>
              {inSeclusion ? "Đang bế quan" : p.injured ? "Trọng thương" : canFight ? "Khiêu chiến" : "Hồi chân nguyên"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
