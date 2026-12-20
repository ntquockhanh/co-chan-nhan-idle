import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import { createBattle, type BattleEvent, type BattleResult, type BattleSession, type EnemyDef, type PlayerAction } from "../../combat/battle";
import { PATHS } from "../../data/paths";
import { RANK_NAMES } from "../../data/gu";
import { STATUS_LABEL, type StatusId } from "../../data/pathTraits";
import { MOVE_BY_ID, TAM_TAM_COST, TAM_TAM_LEAVE_TURNS } from "../../data/killerMoves";
import { GU_GAME } from "../../data/guGame";
import { guArtOf } from "../../data/guArt";
import { UiIcon } from "../../art/uiIcons";
import BattleStage from "./BattleStage";

export const describe = (ev: BattleEvent, me: string, enemy: string): string | null => {
  if (ev.type === "attack") {
    const who = ev.actor === "player" ? ev.who ?? me : ev.actor === "ally" ? `${ev.name}${ev.who ? ` (của ${ev.who})` : ""}` : enemy;
    if (ev.who && ev.actor === "enemy") return `${enemy} — ${ev.skill} vào ${ev.toAlly ? ev.name : ev.who}: ${ev.dodged ? "bị né" : `−${ev.damage}`}${ev.crit ? " (bạo kích)" : ""}${ev.status ? ` · ${ev.status}` : ""}`;
    const tgt = ev.toAlly ? ` vào ${ev.name}` : "";
    return `${who} — ${ev.skill}${tgt}: ${ev.dodged ? "bị né" : `−${ev.damage}`}${ev.crit ? " (bạo kích)" : ""}${ev.status ? ` · ${ev.status}` : ""}`;
  }
  if (ev.type === "move") return `${ev.who ? `${ev.who} — ` : ""}Sát chiêu ${ev.name}${ev.fail ? ` — thất bại, phản phệ${ev.backlash ? ` −${ev.backlash} khí huyết` : ""}${ev.cost ? `, −${ev.cost} chân nguyên` : ", nửa chân nguyên tiêu tan"}` : ""}${ev.heal ? ` · hồi ${ev.heal}` : ""}${ev.shield ? ` · hộ thể ${ev.shield}` : ""}`;
  if (ev.type === "status") return ev.text;
  if (ev.type === "escape") return (ev.who ? `${ev.who}: ` : "") + (ev.success ? `Bỏ chạy thành công (${Math.round(ev.chance * 100)}%)` : `Bỏ chạy thất bại (${Math.round(ev.chance * 100)}%)`);
  return null;
};

/** Phần trăm thanh (0–100) */
const barPct = (v: number, max: number) => Math.max(0, Math.min(100, (v / Math.max(max, 1)) * 100));

export function HpBar({ hp, max, shield, color }: { hp: number; max: number; shield?: number; color: string }) {
  return (
    <div className="mb-hp">
      <div className="bar"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, (hp / Math.max(max, 1)) * 100))}%`, background: color }} /></div>
      <small>{Math.max(0, Math.round(hp))}/{max}{shield ? ` · hộ thể ${Math.round(shield)}` : ""}</small>
    </div>
  );
}
export const statusText = (st: Partial<Record<StatusId, { turns: number }>>) =>
  Object.entries(st).map(([k, v]) => `${STATUS_LABEL[k as StatusId]} ${v!.turns}`).join(" · ");

export type BattleView = ReturnType<BattleSession["view"]>;

/** Các thẻ chiêu thức thôi động Cổ trùng (dùng chung cho trận một mình và trận tổ đội) */
const SKILL_PAGE = 5;
const ITEM_PAGE = 4;
type SkillCat = "all" | "cong" | "thu" | "phu";
const SKILL_CATS: [SkillCat, string][] = [["all", "Tất cả"], ["cong", "Công kích"], ["thu", "Thủ"], ["phu", "Phụ trợ"]];
const normVi = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export function ActionPanel({ v, disabled, onAct, onEnd }: { v: Omit<BattleView, "events">; disabled?: boolean; onAct: (a: PlayerAction) => void; onEnd: () => void }) {
  const [skillTab, setSkillTab] = useState<"gu" | "move">(() => (v.moves.some((m) => m.ok) ? "move" : "gu"));
  const [skillCat, setSkillCat] = useState<SkillCat>("all");
  const [skillQuery, setSkillQuery] = useState("");
  const [skillPage, setSkillPage] = useState(0);
  const [itemPage, setItemPage] = useState(0);

  const nq = normVi(skillQuery.trim());
  const matchCat = (cat: "cong" | "thu" | "phu") => skillCat === "all" || skillCat === cat;
  const matchText = (...parts: string[]) => !nq || parts.some((p) => normVi(p).includes(nq));

  // Chia riêng 2 mục: Cổ trùng (Cổ dùng được → Quyền cước → Cổ chưa đủ điều kiện) và Sát chiêu (dùng được trước), lọc theo nhóm + tìm tên
  const guCards = [
    ...v.gus.filter((g) => g.ok && matchCat(g.cat) && matchText(g.name, g.skill)).map((g) => ({ kind: "gu" as const, g })),
    ...(matchCat("cong") && matchText("Quyền cước", "Đánh tay") ? [{ kind: "fist" as const }] : []),
    ...v.gus.filter((g) => !g.ok && matchCat(g.cat) && matchText(g.name, g.skill)).map((g) => ({ kind: "gu" as const, g })),
  ];
  const moveCards = [
    ...v.moves.filter((m) => m.ok && matchCat(m.cat) && matchText(m.name)).map((m) => ({ kind: "move" as const, m })),
    ...v.moves.filter((m) => !m.ok && matchCat(m.cat) && matchText(m.name)).map((m) => ({ kind: "move" as const, m })),
  ];
  const activeCards = skillTab === "move" ? moveCards : guCards;
  const moveReady = v.moves.some((m) => m.ok);
  const skillPages = Math.max(1, Math.ceil(activeCards.length / SKILL_PAGE));
  const curSkillPage = Math.min(skillPage, skillPages - 1);
  const shownSkills = activeCards.slice(curSkillPage * SKILL_PAGE, (curSkillPage + 1) * SKILL_PAGE);

  // Vật phẩm dùng được (hoặc ném được) xếp trước
  const sortedItems = [...v.items].sort((a, b) => {
    const aOk = !a.heal || v.player.hp < v.player.maxHp ? 0 : 1;
    const bOk = !b.heal || v.player.hp < v.player.maxHp ? 0 : 1;
    return aOk - bOk;
  });
  const itemPages = Math.max(1, Math.ceil(sortedItems.length / ITEM_PAGE));
  const curItemPage = Math.min(itemPage, itemPages - 1);
  const shownItems = sortedItems.slice(curItemPage * ITEM_PAGE, (curItemPage + 1) * ITEM_PAGE);

  return (
    <div className="bskill-deck">
      <div className="bdark-panel-head-row">
        <div className="bskill-head-left">
          <div className="bskill-tabs" role="tablist" aria-label="Nhóm chiêu thức">
            <button type="button" role="tab" aria-selected={skillTab === "gu"}
              className={`bskill-tab${skillTab === "gu" ? " on" : ""}`}
              onClick={() => { setSkillTab("gu"); setSkillPage(0); }}>
              ☾ Cổ trùng <small>{v.gus.length}</small>
            </button>
            <button type="button" role="tab" aria-selected={skillTab === "move"}
              className={`bskill-tab is-move${skillTab === "move" ? " on" : ""}`}
              onClick={() => { setSkillTab("move"); setSkillPage(0); }}>
              ✧ Sát chiêu <small>{v.moves.length}</small>
              {moveReady && skillTab !== "move" && <i className="bskill-tab-dot" aria-hidden="true" />}
            </button>
          </div>
          {skillPages > 1 && (
            <div className="bskill-pager" aria-label="Chuyển trang chiêu thức">
              <button type="button" disabled={curSkillPage <= 0} onClick={() => setSkillPage(curSkillPage - 1)} aria-label="Trang trước">‹</button>
              <span>{curSkillPage + 1}/{skillPages}</span>
              <button type="button" disabled={curSkillPage >= skillPages - 1} onClick={() => setSkillPage(curSkillPage + 1)} aria-label="Trang sau">›</button>
            </div>
          )}
        </div>
        <div className="bskill-util-row">
          <button type="button" className="bskill-mini-btn" disabled={disabled} onClick={() => onAct({ type: "auto" })}>
            Tự đánh 1 lượt
          </button>
          <button type="button" className="bskill-mini-btn" disabled={disabled} onClick={() => onAct({ type: "escape" })}>
            Bỏ chạy ({v.escape}%)
          </button>
        </div>
      </div>

      {/* Bộ lọc Công kích / Thủ / Phụ trợ + tìm kiếm nhanh tên Cổ / Sát chiêu */}
      <div className="bskill-filter-row">
        <div className="bskill-cats" role="group" aria-label="Lọc loại chiêu">
          {SKILL_CATS.map(([id, label]) => (
            <button key={id} type="button" className={`bskill-cat${skillCat === id ? " on" : ""}`}
              onClick={() => { setSkillCat(id); setSkillPage(0); }}>
              {label}
            </button>
          ))}
        </div>
        <div className="bskill-search">
          <input type="text" value={skillQuery} placeholder={skillTab === "move" ? "Tìm sát chiêu…" : "Tìm Cổ / chiêu…"}
            aria-label="Tìm tên Cổ hoặc sát chiêu"
            onChange={(e) => { setSkillQuery(e.target.value); setSkillPage(0); }} />
          {skillQuery && (
            <button type="button" className="bskill-search-x" aria-label="Xóa từ khóa" onClick={() => { setSkillQuery(""); setSkillPage(0); }}>✕</button>
          )}
        </div>
      </div>

      {v.fuse && (
        <div className="bskill-extra">
          <span>
            <b>Tam Tâm Hợp Hồn</b>:{" "}
            {v.fuse.on
              ? (v.fuse.leaving > 0 ? `đang tách, còn ${v.fuse.leaving} lượt` : `mất ${TAM_TAM_LEAVE_TURNS} lượt`)
              : v.fuse.mine ? "đã ra chiêu — chờ đồng đội"
              : v.fuse.waiting.length ? `${v.fuse.waiting.join(", ")} đã ra chiêu!`
              : v.fuse.why ?? `cả ba cùng ra chiêu · −${Math.round(TAM_TAM_COST * 100)}% CN`}
          </span>
          {v.fuse.on ? (
            <button type="button" className="bskill-mini-btn" disabled={disabled || v.fuse.leaving > 0} onClick={() => onAct({ type: "unfuse" })}>Tách hồn</button>
          ) : (
            <button type="button" className="bskill-mini-btn is-primary" disabled={disabled || !!v.fuse.why} onClick={() => onAct({ type: "fuse" })}>Hợp hồn</button>
          )}
        </div>
      )}

      {v.combos?.map((cb) => (
        <div key={cb.id} className="bskill-extra">
          <span>
            <b>{cb.name}</b>:{" "}
            {cb.mine ? "đã ra chiêu — chờ đồng đội"
              : cb.waiting.length ? `${cb.waiting.join(", ")} đã ra chiêu!`
              : cb.why ?? `${cb.size} người cùng ra chiêu trong một lượt`}
          </span>
          <button type="button" className="bskill-mini-btn is-primary" disabled={disabled || cb.mine || !!cb.why} onClick={() => onAct({ type: "combo", id: cb.id })}>Hợp kích</button>
        </div>
      ))}

      {v.canExtra && (
        <div className="bskill-extra">
          <span>Tâm lực đủ: làm thêm việc {v.actions + 1}/{v.maxActions} (−{v.extraCost} tâm lực)</span>
          <button type="button" className="bskill-mini-btn is-primary" onClick={onEnd}>Kết thúc lượt</button>
        </div>
      )}

      {shownSkills.length === 0 ? (
        <div className="bskill-empty">
          {skillQuery || skillCat !== "all"
            ? "Không tìm thấy Cổ / sát chiêu khớp bộ lọc."
            : "Chưa trang bị sát chiêu nào. Có thể chuyển sang mục Cổ trùng để ra đòn."}
        </div>
      ) : (
        <div className="bskill-grid">
          {shownSkills.map((item) => {
            if (item.kind === "move") {
              const { m } = item;
              const coreId = MOVE_BY_ID[m.id]?.core;
              const coreSrc = coreId ? guArtOf(coreId, GU_GAME[coreId]?.path) : null;
              return (
                <button key={`m-${m.id}`} type="button" className={`bskill-btn ${m.guard ? "is-jade" : "is-gold"}`} disabled={!m.ok || disabled} onClick={() => onAct({ type: "move", id: m.id })}>
                  <div className="bskill-top">
                    {coreSrc ? <img className="bskill-gu-img" src={coreSrc} alt="" draggable={false} /> : <span className="bskill-ico">{m.guard ? "🛡" : "✧"}</span>}
                    <span className="bskill-cost">{m.cd > 0 ? `Hồi ${m.cd}` : `${m.cost} CN`}</span>
                  </div>
                  <div className="bskill-name">{m.name}</div>
                  <div className="bskill-desc">Sát chiêu{m.guard ? " thủ" : ""}{m.fail ? ` · ${m.fail}% hỏng` : ""}</div>
                </button>
              );
            }
            if (item.kind === "gu") {
              const { g } = item;
              return (
                <button key={`g-${g.uid}`} type="button" className="bskill-btn is-sky" disabled={!g.ok || disabled} onClick={() => onAct({ type: "gu", uid: g.uid })}>
                  <div className="bskill-top">
                    <img className="bskill-gu-img" src={guArtOf(g.defId, g.path)} alt="" draggable={false} />
                    <span className="bskill-cost">{g.cost} CN</span>
                  </div>
                  <div className="bskill-name">{g.skill}</div>
                  <div className="bskill-desc">{g.name} · bền {Math.round(g.wearLeft)}</div>
                  {g.mods.length > 0 && (
                    <div className="bskill-mods">
                      {g.mods.map((m, i) => <span key={i} className={`bmod ${m.tone}`}>{m.text}</span>)}
                    </div>
                  )}
                </button>
              );
            }
            return (
              <button key="fist" type="button" className="bskill-btn is-ink" disabled={disabled} onClick={() => onAct({ type: "fist" })}>
                <div className="bskill-top">
                  <span className="bskill-ico">⚔</span>
                  <span className="bskill-cost free">0 CN</span>
                </div>
                <div className="bskill-name">Quyền cước</div>
                <div className="bskill-desc">Không tốn chân nguyên</div>
              </button>
            );
          })}
        </div>
      )}

      {sortedItems.length > 0 && (
        <div className="bskill-items-row">
          <span className="bskill-items-lbl">Vật phẩm:</span>
          <div className="bskill-items-list">
            {shownItems.map((it) => (
              <button key={it.id} type="button" className="bskill-item-pill" disabled={disabled || (!!it.heal && v.player.hp >= v.player.maxHp)} onClick={() => onAct({ type: "item", id: it.id })}>
                <span className="bskill-item-ico">{it.heal ? "✚" : "✸"}</span>
                <b>{it.name}</b>
                <small>{it.heal ? `+${it.heal}` : "ném"} · ×{it.left}</small>
              </button>
            ))}
          </div>
          {itemPages > 1 && (
            <div className="bskill-pager is-sm" aria-label="Chuyển trang vật phẩm">
              <button type="button" disabled={curItemPage <= 0} onClick={() => setItemPage(curItemPage - 1)} aria-label="Trang trước">‹</button>
              <span>{curItemPage + 1}/{itemPages}</span>
              <button type="button" disabled={curItemPage >= itemPages - 1} onClick={() => setItemPage(curItemPage + 1)} aria-label="Trang sau">›</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const AUTO_GAP_MS = 320;
const AUTO_GAP_FAST_MS = 160;

export default function ManualBattle({ c, p, enemy, onFinish, onCancel, auto = false }: {
  c: Character; p: Progress; enemy: EnemyDef; onFinish: (r: BattleResult) => void; onCancel?: () => void; auto?: boolean;
}) {
  const ref = useRef<BattleSession | null>(null);
  if (!ref.current) ref.current = createBattle(c, p, enemy, Math.random, !auto);
  const s = ref.current;
  const [, setTick] = useState(0);
  const [autoAll, setAutoAll] = useState(auto);
  const [fast, setFast] = useState(false);
  const [stageBusy, setStageBusy] = useState(false);
  const [passivesOpen, setPassivesOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const v = s.view();
  const act = (a: PlayerAction) => { s.act(a); setTick((n) => n + 1); };

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); });
  useEffect(() => {
    if (!autoAll || s.done() || stageBusy) return;
    const t = setTimeout(() => act({ type: "auto" }), fast ? AUTO_GAP_FAST_MS : AUTO_GAP_MS);
    return () => clearTimeout(t);
  }, [autoAll, stageBusy, fast, v.events.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = s.done();
  const r = done ? s.result() : null;
  const finishedRef = useRef(false);
  const finishOnce = (res: BattleResult) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish(res);
  };
  useEffect(() => {
    if (!done || !r || r.outcome !== "win" || stageBusy || finishedRef.current) return;
    const t = setTimeout(() => finishOnce(r), fast ? 850 : 1350);
    return () => clearTimeout(t);
  }, [done, r, stageBusy, fast]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = v.events.map((ev) => describe(ev, c.name, v.enemy.name)).filter(Boolean) as string[];
  const turnNum = Math.max(1, v.events.filter((e) => e.type === "attack" && e.actor === "enemy").length + 1);

  return createPortal(
    <div className="modal-backdrop bdark-backdrop">
      <div className="modal bdark-modal" role="dialog" aria-label={`Chiến đấu với ${v.enemy.name}`}>
        {/* Thanh đầu: tên trận, hiệp, âm thanh, tự đánh */}
        <header className="bdark-head">
          <div className="bdark-title">
            <span className="bdark-emblem" aria-hidden="true">⚔</span>
            <div>
              <div className="bdark-name">
                <b>CHIẾN ĐẤU</b>
                <span>— {v.enemy.king ? "♛ " : ""}{v.enemy.name}</span>
              </div>
              <div className="bdark-sub">
                Hiệp <b>{turnNum}</b> · {done ? "Trận chiến kết thúc" : autoAll ? "Đang tự động giao chiến…" : `Lượt của ${c.name}`}
              </div>
            </div>
          </div>
          <div className="bdark-head-btns">
            {!done && (
              <button type="button" className={`bskill-mini-btn${fast ? " is-primary" : ""}`} onClick={() => setFast((f) => !f)} title="Chuyển tốc độ diễn chiêu thức">
                {fast ? "2×" : "1×"}
              </button>
            )}
            {!done && !auto && (
              <button type="button" className={`bskill-mini-btn${autoAll ? " is-primary" : ""}`} onClick={() => setAutoAll(!autoAll)}>
                {autoAll ? "Dừng tự đánh" : "Tự đánh"}
              </button>
            )}
            <button type="button" className={`bskill-mini-btn bdark-log-btn${logOpen ? " is-primary" : ""}`} title="Nhật ký chiến đấu" aria-label="Nhật ký chiến đấu" aria-expanded={logOpen} onClick={() => setLogOpen((o) => !o)}>
              <UiIcon name="scroll" />
            </button>
            {!done && onCancel && v.events.length === 0 && (
              <button type="button" className="bskill-mini-btn" onClick={onCancel}>Quay lại</button>
            )}
          </div>
          {logOpen && (
            <div className="bdark-log-pop" role="region" aria-label="Nhật ký chiến đấu">
              <div className="bdark-panel-head">NHẬT KÝ CHIẾN ĐẤU</div>
              <div className="bdark-log" ref={logRef}>
                {lines.length === 0 && <div className="bdark-log-line muted">Sương mù phủ kín. {v.enemy.name} lao ra chặn đường!</div>}
                {lines.map((l, i) => <div key={i} className="bdark-log-line">{l}</div>)}
              </div>
            </div>
          )}
        </header>

        {/* Sân đấu chính: 2 bảng chỉ số trên + sân diễn canvas ở giữa */}
        <div className="bdark-arena">
          {/* Thanh tốc độ chung: mọi bên chạy trên một thanh, ai chạm đích (phải) thì tới lượt */}
          <div className="batb" aria-label="Thanh tốc độ">
            <div className="batb-track">
              {v.atb.track.map((m, i) => (
                <span key={i} className={`batb-mark is-${m.side}${m.mine ? " is-mine" : ""}${m.acting ? " is-acting" : ""}`}
                  style={{ left: `${m.pct * 100}%`, zIndex: m.acting ? 3 : m.side === "enemy" ? 2 : 1 }}
                  title={`${m.name}: ${Math.round(m.pct * 100)}%`}>
                  {m.side === "player" && m.mine ? "Ta" : m.name.split(" ").slice(-1)[0]}
                </span>
              ))}
              <i className="batb-goal" aria-hidden="true" />
            </div>
            <div className="batb-order" aria-label="Thứ tự lượt sắp tới">
              <span>Lượt tới:</span>
              {v.atb.next.map((x, i) => <i key={i} className={`batb-pill is-${x.side}`}>{x.side === "player" && x.name === c.name ? "Ta" : x.name}</i>)}
            </div>
          </div>
          <div className="bdark-hud">
            {/* Bảng người chơi */}
            <div className="bdark-hud-card is-player">
              <div className="bdark-hud-top">
                <div>
                  <b>{c.name}</b>
                  <span className="bdark-rank">{RANK_NAMES[p.rank]}</span>
                </div>
                <div className="bdark-chips">
                  {v.player.shield > 0 && <span className="bdark-chip is-jade">🛡 {Math.round(v.player.shield)}</span>}
                  {statusText(v.player.st) && <span className="bdark-chip is-warn">{statusText(v.player.st)}</span>}
                </div>
              </div>
              <div className="bdark-bar-row">
                <div className="bdark-bar-label"><span className="c-hp">Khí Huyết</span><b>{Math.max(0, Math.round(v.player.hp))} / {v.player.maxHp}</b></div>
                <div className="bdark-bar"><i className="bdark-trail" style={{ width: `${barPct(v.player.hp, v.player.maxHp)}%` }} /><i className="fill-hp" style={{ width: `${barPct(v.player.hp, v.player.maxHp)}%` }} /></div>
              </div>
              <div className="bdark-bar-row">
                <div className="bdark-bar-label"><span className="c-mp">Chân Nguyên</span><b>{Math.round(v.essence)} / {Math.round(v.cap)}</b></div>
                <div className="bdark-bar"><i className="fill-mp" style={{ width: `${Math.max(0, Math.min(100, (v.essence / Math.max(v.cap, 1)) * 100))}%` }} /></div>
              </div>
              <div className="bdark-meta">
                <span>Tâm lực {Math.round(v.tam)}/{v.tamMax}{v.maxActions > 1 ? ` · ${v.maxActions} việc/lượt` : ""}</span>
                {v.allies.length > 0 && <span> · Thú hộ vệ {v.screen}</span>}
              </div>
              {v.player.effects.length > 0 && (
                <div className="bdark-effects" aria-label="Hiệu ứng hiện tại của nhân vật">
                  {v.player.effects.map((ef, i) => (
                    <span key={i} className={`beff is-${ef.kind}`} title={`${ef.kind === "buff" ? "Có lợi" : "Bất lợi"}: ${ef.name} — ${ef.detail}`}>
                      <b>{ef.kind === "buff" ? "▲" : "▼"} {ef.name}</b>
                      <small>{ef.detail}</small>
                    </span>
                  ))}
                </div>
              )}
              {v.passives.length > 0 && (
                <div className="bdark-passives">
                  {v.passives.slice(0, 2).map((pg) => (
                    <span key={pg.uid} className="bdark-pas">
                      <b>{pg.name}:</b>{" "}
                      {pg.tags.map((t, i) => <i key={i} className={`bmod ${t.tone}`}>{t.text}</i>)}
                    </span>
                  ))}
                  {v.passives.length > 2 && (
                    <button type="button" className={`bdark-pas-more${passivesOpen ? " on" : ""}`} onClick={() => setPassivesOpen((o) => !o)}>
                      +{v.passives.length - 2} Cổ {passivesOpen ? "▴" : "▾"}
                    </button>
                  )}
                  {passivesOpen && v.passives.length > 2 && (
                    <div className="bdark-passives-pop">
                      {v.passives.map((pg) => (
                        <span key={pg.uid} className="bdark-pas">
                          <b>{pg.name}:</b>{" "}
                          {pg.tags.map((t, i) => <i key={i} className={`bmod ${t.tone}`}>{t.text}</i>)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bảng địch */}
            <div className="bdark-hud-card is-enemy">
              <div className="bdark-hud-top">
                <div>
                  <b>{v.enemy.king ? "♛ " : ""}{v.enemy.name}</b>
                  <span className="bdark-rank is-enemy">Chuyển {v.enemy.rank}{v.enemy.path ? ` · ${PATHS[v.enemy.path].name}` : ""}</span>
                </div>
                <div className="bdark-chips">
                  {v.enemy.shield > 0 && <span className="bdark-chip is-armor">🛡 {Math.round(v.enemy.shield)}</span>}
                  {statusText(v.enemy.st) && <span className="bdark-chip is-warn">{statusText(v.enemy.st)}</span>}
                </div>
              </div>
              <div className="bdark-bar-row">
                <div className="bdark-bar-label"><span className="c-hp">Khí Huyết</span><b>{Math.max(0, Math.round(v.enemy.hp))} / {v.enemy.maxHp}</b></div>
                <div className="bdark-bar"><i className="bdark-trail" style={{ width: `${barPct(v.enemy.hp, v.enemy.maxHp)}%` }} /><i className="fill-enemy" style={{ width: `${barPct(v.enemy.hp, v.enemy.maxHp)}%` }} /></div>
              </div>
              <div className="bdark-intent">
                <span>Chiêu thức:</span>
                <b>⚔ {v.enemy.skill}</b>
              </div>
              {v.enemy.effects.length > 0 && (
                <div className="bdark-effects" aria-label="Hiệu ứng hiện tại của đối thủ">
                  {v.enemy.effects.map((ef, i) => (
                    <span key={i} className={`beff is-${ef.kind}`} title={`${ef.kind === "buff" ? "Có lợi" : "Bất lợi"}: ${ef.name} — ${ef.detail}`}>
                      <b>{ef.kind === "buff" ? "▲" : "▼"} {ef.name}</b>
                      <small>{ef.detail}</small>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <BattleStage
            c={c}
            enemy={enemy}
            events={v.events}
            outcome={r?.outcome}
            playerShield={v.player.shield}
            enemyShield={v.enemy.shield}
            playerSt={v.player.st}
            enemySt={v.enemy.st}
            enemyPath={v.enemy.path ?? undefined}
            fast={fast}
            onBusyChange={setStageBusy}
          />
        </div>

        {/* Khối dưới toàn chiều rộng: Thôi động Cổ trùng / Kết quả */}
        <div className="bdark-bottom is-single">
          <div className="bdark-panel bdark-skills">
            {done && r ? (
              <div className="bdark-end">
                <div className={`bdark-end-title o-${r.outcome}`}>
                  {{
                    win: `Trảm sát ${v.enemy.name}!`,
                    retreat: "Đã thoát thân an toàn",
                    draw: "Bất phân thắng bại",
                    death: "Thân tử đạo tiêu…",
                  }[r.outcome]}
                </div>
                <p className="bdark-end-sub">
                  {r.outcome === "win"
                    ? "Trận chiến hạ màn. Đang tự động thu chiến lợi phẩm…"
                    : r.outcome === "death"
                      ? "Khí huyết cạn kiệt, hồn phách bị kéo về sơn trại…"
                      : "Tạm rút lui bảo toàn thực lực."}
                </p>
                {r.outcome !== "win" && (
                  <button type="button" className="bskill-mini-btn is-primary is-lg" onClick={() => finishOnce(r)}>
                    Xong
                  </button>
                )}
              </div>
            ) : auto ? (
              <div className="bdark-end">
                <p className="bdark-end-sub">Đang tự động giao chiến theo chiến thuật…</p>
                <button type="button" className="bskill-mini-btn is-primary" onClick={() => { while (!s.done()) s.act({ type: "auto" }); setTick((n) => n + 1); }}>
                  Xem kết quả ngay
                </button>
              </div>
            ) : (
              <ActionPanel v={v} disabled={autoAll} onAct={act} onEnd={() => { s.endTurn(); setTick((n) => n + 1); }} />
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
