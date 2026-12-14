import { useEffect, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { createBattle, type BattleEvent, type BattleResult, type BattleSession, type EnemyDef, type PlayerAction } from "../../combat/battle";
import { PATHS } from "../../data/paths";
import { STATUS_LABEL, type StatusId } from "../../data/pathTraits";
import { TAM_TAM_COST, TAM_TAM_LEAVE_TURNS } from "../../data/killerMoves";
import BattleStage from "./BattleStage";

export const describe = (ev: BattleEvent, me: string, enemy: string): string | null => {
  if (ev.type === "attack") {
    const who = ev.actor === "player" ? ev.who ?? me : ev.actor === "ally" ? `${ev.name}${ev.who ? ` (của ${ev.who})` : ""}` : enemy;
    if (ev.who && ev.actor === "enemy") return `${enemy} — ${ev.skill} vào ${ev.toAlly ? ev.name : ev.who}: ${ev.dodged ? "bị né" : `−${ev.damage}`}${ev.crit ? " (bạo kích)" : ""}${ev.status ? ` · ${ev.status}` : ""}`;
    const tgt = ev.toAlly ? ` vào ${ev.name}` : "";
    return `${who} — ${ev.skill}${tgt}: ${ev.dodged ? "bị né" : `−${ev.damage}`}${ev.crit ? " (bạo kích)" : ""}${ev.status ? ` · ${ev.status}` : ""}`;
  }
  if (ev.type === "move") return `${ev.who ? `${ev.who} — ` : ""}Sát chiêu ${ev.name}${ev.fail ? " — thất bại, nửa chân nguyên tiêu tan" : ""}${ev.heal ? ` · hồi ${ev.heal}` : ""}${ev.shield ? ` · hộ thể ${ev.shield}` : ""}`;
  if (ev.type === "status") return ev.text;
  if (ev.type === "escape") return (ev.who ? `${ev.who}: ` : "") + (ev.success ? `Bỏ chạy thành công (${Math.round(ev.chance * 100)}%)` : `Bỏ chạy thất bại (${Math.round(ev.chance * 100)}%)`);
  return null;
};

export function HpBar({ hp, max, shield, color }: { hp: number; max: number; shield?: number; color: string }) {
  return (
    <div className="mb-hp">
      <div className="bar"><div className="bar-fill" style={{ width: `${Math.max(0, (hp / max) * 100)}%`, background: color }} /></div>
      <small>{Math.max(0, Math.round(hp))}/{max}{shield ? ` · hộ thể ${Math.round(shield)}` : ""}</small>
    </div>
  );
}
export const statusText = (st: Partial<Record<StatusId, { turns: number }>>) =>
  Object.entries(st).map(([k, v]) => `${STATUS_LABEL[k as StatusId]} ${v!.turns}`).join(" · ");

export type BattleView = ReturnType<BattleSession["view"]>;
/** Các nút hành động trong lượt của mình (dùng chung cho trận một mình và trận tổ đội) */
export function ActionPanel({ v, disabled, onAct, onEnd }: { v: Omit<BattleView, "events">; disabled?: boolean; onAct: (a: PlayerAction) => void; onEnd: () => void }) {
  return (
    <>
    {v.fuse && <>
      <h5>Hợp kích</h5>
      <div className="mb-grid">
        {v.fuse.on
          ? <button className="btn btn-sm" disabled={disabled || v.fuse.leaving > 0} onClick={() => onAct({ type: "unfuse" })}>Tách hồn<small>{v.fuse.leaving > 0 ? `đang tách, còn ${v.fuse.leaving} lượt` : `mất ${TAM_TAM_LEAVE_TURNS} lượt`}</small></button>
          : <button className={`btn btn-sm guard ${v.fuse.waiting.length && !v.fuse.mine ? "btn-primary" : ""}`} disabled={disabled || !!v.fuse.why} onClick={() => onAct({ type: "fuse" })}>
              Tam Tâm Hợp Hồn
              <small>{v.fuse.mine ? "đã ra chiêu — chờ đồng đội cùng ra trong lượt này"
                : v.fuse.waiting.length ? `${v.fuse.waiting.join(", ")} đã ra chiêu — cùng ra ngay lượt này!`
                : v.fuse.why ?? `cả ba phải cùng ra chiêu trong một lượt, mỗi người dùng Cổ của mình · −${Math.round(TAM_TAM_COST * 100)}% chân nguyên (thất bại mất một nửa)`}</small>
            </button>}
      </div>
    </>}
    {v.canExtra && (
      <div className="notice-inline">
        <span>Tâm lực còn đủ: làm thêm việc thứ {v.actions + 1}/{v.maxActions} trong lượt này (−{v.extraCost} tâm lực), hoặc kết thúc lượt.</span>
        <button className="btn btn-sm btn-primary" onClick={onEnd}>Kết thúc lượt</button>
      </div>
    )}
    {v.moves.length > 0 && <>
      <h5>Sát chiêu</h5>
      <div className="mb-grid">
        {v.moves.map((m) => (
          <button key={m.id} className={`btn btn-sm ${m.guard ? "guard" : ""}`} disabled={!m.ok || disabled} onClick={() => onAct({ type: "move", id: m.id })}>
            {m.name}<small>{m.cd > 0 ? `hồi ${m.cd} lượt` : `${m.cost} chân nguyên${m.fail ? ` · ${m.fail}% hỏng` : ""}`}{m.guard ? " · thủ" : ""}</small>
          </button>
        ))}
      </div>
    </>}
    <h5>Đơn chiêu</h5>
    <div className="mb-grid">
      {v.gus.map((g) => (
        <button key={g.uid} className="btn btn-sm" disabled={!g.ok || disabled} onClick={() => onAct({ type: "gu", uid: g.uid })}>
          {g.skill}<small>{g.name} · {g.cost} chân nguyên · bền {Math.round(g.wearLeft)}</small>
        </button>
      ))}
      <button className="btn btn-sm" disabled={disabled} onClick={() => onAct({ type: "fist" })}>Quyền cước<small>không tốn chân nguyên</small></button>
    </div>
    {v.items.length > 0 && <>
      <h5>Hồi khí huyết</h5>
      <div className="mb-grid">
        {v.items.map((it) => (
          <button key={it.id} className="btn btn-sm" disabled={disabled || v.player.hp >= v.player.maxHp} onClick={() => onAct({ type: "item", id: it.id })}>
            {it.name}<small>{it.heal ? `+${it.heal}` : "ném"} · còn {it.left}</small>
          </button>
        ))}
      </div>
    </>}
    <div className="mb-grid">
      <button className="btn btn-sm" disabled={disabled} onClick={() => onAct({ type: "escape" })}>Bỏ chạy<small>{v.escape}% thoát</small></button>
      <button className="btn btn-sm" disabled={disabled} onClick={() => onAct({ type: "auto" })}>Tự đánh 1 lượt<small>theo chiến thuật</small></button>
    </div>
    </>
  );
}

/**
 * Trận tự thao tác: mỗi lượt của mình chọn đơn chiêu, sát chiêu (công / thủ / hồi phục), quyền cước, ăn đồ hồi khí huyết hoặc bỏ chạy.
 * Kết thúc thì trả BattleResult cho nơi gọi áp vào save (như trận tự động).
 */
/** Nhịp diễn mỗi lượt khi xem trận tự đánh (chậm hơn "tự đánh đến hết" để kịp đọc) */
const AUTO_VIEW_MS = 600;

/**
 * `auto`: lựa chọn tự đánh — trận y như mô phỏng tự động (kể cả tự bỏ chạy khi nguy), nhưng diễn từng lượt cho người chơi xem
 * thay vì tổng kết ngay; có nút xem kết quả ngay.
 */
export default function ManualBattle({ c, p, enemy, onFinish, onCancel, auto = false }: {
  c: Character; p: Progress; enemy: EnemyDef; onFinish: (r: BattleResult) => void; onCancel?: () => void; auto?: boolean;
}) {
  const ref = useRef<BattleSession | null>(null);
  if (!ref.current) ref.current = createBattle(c, p, enemy, Math.random, !auto);
  const s = ref.current;
  const [, setTick] = useState(0);
  const [autoAll, setAutoAll] = useState(auto);
  const logRef = useRef<HTMLDivElement>(null);
  const v = s.view();
  const act = (a: PlayerAction) => { s.act(a); setTick((n) => n + 1); };

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); });
  useEffect(() => {
    if (!autoAll || s.done()) return;
    const t = setTimeout(() => act({ type: "auto" }), auto ? AUTO_VIEW_MS : 350);
    return () => clearTimeout(t);
  });

  const done = s.done();
  const r = done ? s.result() : null;
  const lines = v.events.map((ev) => describe(ev, c.name, v.enemy.name)).filter(Boolean) as string[];

  return (
    <div className="modal-backdrop">
      <div className="modal manual-battle" role="dialog" aria-label={`Chiến đấu với ${v.enemy.name}`}>
        <div className="mb-sides">
          <div className="mb-side">
            <b>{c.name}</b>
            <HpBar hp={v.player.hp} max={v.player.maxHp} shield={v.player.shield} color="#4d6a5c" />
            <small className="muted">Chân nguyên {Math.round(v.essence)}/{Math.round(v.cap)}</small>
            {statusText(v.player.st) && <small className="mb-status">{statusText(v.player.st)}</small>}
            <small className="muted">Tâm lực {Math.round(v.tam)}/{v.tamMax}{v.maxActions > 1 ? ` · ${v.maxActions} việc / lượt` : ""}</small>
            {v.allies.length > 0 && <small className="muted">Che chắn {v.screen} con · địch lách được {v.bypass}{v.screen > v.bypass ? " (chủ an toàn)" : " (bị chém đầu)"}</small>}
            {v.allies.map((a, i) => <small key={i} className="muted">{a.name}: {Math.max(0, Math.round(a.hp))}/{a.maxHp}{a.hp > 0 && !a.controlled ? " · mất kiểm soát" : ""}</small>)}
          </div>
          <div className="mb-side right">
            <b>{v.enemy.king ? "♛ " : ""}{v.enemy.name}</b>
            <HpBar hp={v.enemy.hp} max={v.enemy.maxHp} shield={v.enemy.shield} color="#ad4336" />
            <small className="muted">Chuyển {v.enemy.rank}{v.enemy.path ? ` · ${PATHS[v.enemy.path].name}` : ""} · {v.enemy.skill}</small>
            {statusText(v.enemy.st) && <small className="mb-status">{statusText(v.enemy.st)}</small>}
          </div>
        </div>

        <BattleStage c={c} enemy={enemy} events={v.events} outcome={r?.outcome} />

        <div className="mb-log" ref={logRef}>
          {lines.length === 0 && <p className="muted small">{auto ? "Trận đấu bắt đầu." : "Trận đấu bắt đầu. Chọn hành động."}</p>}
          {lines.map((l, i) => <p key={i} className="small">{l}</p>)}
        </div>

        {done && r ? (
          <div className="mb-end">
            <h4>{{ win: `Thắng ${v.enemy.name}!`, retreat: "Đã thoát thân", draw: "Bất phân thắng bại", death: "Tử vong" }[r.outcome]}</h4>
            <button className="btn btn-primary btn-block" onClick={() => onFinish(r)}>Xong</button>
          </div>
        ) : (
          auto ? (
            <div className="mb-actions">
              <button className="btn btn-sm btn-block" onClick={() => { while (!s.done()) s.act({ type: "auto" }); setTick((n) => n + 1); }}>Xem kết quả ngay</button>
            </div>
          ) : <div className="mb-actions">
            <ActionPanel v={v} disabled={autoAll} onAct={act} onEnd={() => { s.endTurn(); setTick((n) => n + 1); }} />
            <div className="mb-grid">
              <button className={`btn btn-sm ${autoAll ? "btn-primary" : ""}`} onClick={() => setAutoAll(!autoAll)}>{autoAll ? "Dừng tự đánh" : "Tự đánh đến hết"}<small>có thể dừng giữa chừng</small></button>
            </div>
            {onCancel && v.events.length === 0 && <button className="btn btn-sm btn-block" onClick={onCancel}>Thôi, quay lại</button>}
          </div>
        )}
      </div>
    </div>
  );
}
