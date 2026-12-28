import { memo, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { goTo, updateProgress } from "../../game/gameStore";
import { ItemLink } from "./ItemHelpModal";
import { capacityOf, nurtureMaxOf, formatDuration, regenOf } from "../../game/progression";
import type { NavPart } from "../../game/activityPlace";
import { fieldBonus } from "../../game/killerMoves";
import { regenPenalty } from "../../game/tidePenalty";
import { springMult } from "../../game/spring";
import { springBlock, plantSpringEgg } from "../../game/linhTuyen";
import { LT_INTERVAL, LT_STONES } from "../../data/linhTuyen";
import {
  cancelRefining, canRefine, defOf, effectiveness, feedGu, hasVital, recipeReady, refineEtaSeconds, startRefining,
} from "../../game/guSystem";
import { GU_GAME, ITEMS, RECIPES, type GuGameDef, type RecipeDef } from "../../data/guGame";
import { ESSENCE_COLORS } from "../../data/realms";
import { RANK_NAMES } from "../../data/gu";
import CodexArt from "./CodexArt";
import GoodThumb from "./GoodThumb";
import { guArtSrcs } from "../../data/art";
import FusionSim from "./FusionSim";
import RefineSim from "./RefineSim";
import { lootName } from "../../data/exploreLoot";
import RefineStage from "./RefineStage";
import KillerMovesCard from "./KillerMovesCard";
import { usableCount } from "../../game/home";
import PetsCard from "./PetsCard";
import DoThachCard from "./DoThachCard";
import { HelpTip } from "./Help";

const ROLE_LABEL = { combat: "Chiến đấu", passive: "Bị động", cultivate: "Tu luyện", heal: "Trị liệu", enslave: "Nô đạo" } as const;
const guArt = guArtSrcs;

function Art({ def, size = "" }: { def: GuGameDef; size?: string }) {
  return (
    <div className={`gu-mini-art ${size}`}>
      <CodexArt src={guArt(def.id, def.path)} alt={def.name} color={ESSENCE_COLORS[def.rank - 1]} animated noGlyph />
    </div>
  );
}

function Bar({ value, color, label }: { value: number; color: string; label: string }) {
  return (
    <div className="gu-stat">
      <span>{label}</span>
      <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></div>
      <b>{Math.floor(value)}</b>
    </div>
  );
}

function foodLabel(def: GuGameDef) {
  const f = def.food;
  const perDay = (f.amount * f.drainPerDay) / f.restores;
  const per = perDay >= 1 ? `${+perDay.toFixed(1)}/ngày` : `1 mỗi ${Math.round(1 / perDay)} ngày`;
  return `${ITEMS[f.item]?.name ?? lootName(f.item)} · ${per}`;
}

export default function GuTab({ c, p, part }: { c: Character; p: Progress; part?: NavPart }) {
  const [fusing, setFusing] = useState<RecipeDef | null>(null);
  const [taming, setTaming] = useState<string | null>(null); // uid Cổ đang luyện hóa chủ động
  const refined = p.gu.filter((g) => g.refined);
  const unrefined = p.gu.filter((g) => !g.refined);
  const refiningNow = p.activity === "luyen-hoa" && unrefined.some((g) => g.uid === p.refiningUid);
  const [sec, setSec] = useState<"kho" | "luyen" | "hop" | "sat-chieu" | "khac">(() =>
    part === "luyen" || part === "sat-chieu" ? part : refiningNow || (refined.length === 0 && unrefined.length > 0) ? "luyen" : "kho"
  );
  // thời gian còn lại: tính cả lúc bể chân nguyên cạn, chỉ còn luyện bằng phần tự hồi (game/guSystem refineEtaSeconds)
  const rate = nurtureMaxOf(c, p) * (1 + fieldBonus(p).refineSpeed);
  const regen = regenOf(c, p) * regenPenalty(p) * springMult(p);
  const eta = (will: number) => refineEtaSeconds(will, p.chanNguyen, rate, regen);
  const known = RECIPES.filter((r) => (p.knownRecipes ?? []).includes(r.id));
  const hasExtra = p.rocks.length > 0 || !!p.denOffer || (p.pets?.length ?? 0) > 0;
  const activeSec = sec === "khac" && !hasExtra ? "kho" : sec;
  const hungry = refined.some((g) => g.satiety < 25);

  return (
    <div className="tab-content">
      <div className="gu-sub-bar span-all">
        <div className="segmented" role="tablist" aria-label="Mục Cổ trùng">
          <button role="tab" aria-selected={activeSec === "kho"} className={activeSec === "kho" ? "on" : ""} onClick={() => setSec("kho")}>
            Không khiếu ({refined.length}){hungry && <i className="seg-dot" />}
          </button>
          <button role="tab" aria-selected={activeSec === "luyen"} className={activeSec === "luyen" ? "on" : ""} onClick={() => setSec("luyen")}>
            Luyện hóa ({unrefined.length}){refiningNow && <i className="seg-dot" />}
          </button>
          <button role="tab" aria-selected={activeSec === "hop"} className={activeSec === "hop" ? "on" : ""} onClick={() => setSec("hop")}>
            Hợp luyện ({known.length})
          </button>
          <button role="tab" aria-selected={activeSec === "sat-chieu"} className={activeSec === "sat-chieu" ? "on" : ""} onClick={() => setSec("sat-chieu")}>
            Sát chiêu
          </button>
          {hasExtra && (
            <button role="tab" aria-selected={activeSec === "khac"} className={activeSec === "khac" ? "on" : ""} onClick={() => setSec("khac")}>
              Thú &amp; Đá
            </button>
          )}
        </div>
        <button className="btn btn-sm" onClick={() => goTo("giao-dich")}>Tới Chợ</button>
      </div>

      {activeSec === "luyen" && (
        <div className={`${refiningNow ? "hall-split" : "hall-col"} span-all`}>
          {refiningNow && (
            <div className="card refine-stage-card">
              <RefineStage p={p} gender={c.gender} />
            </div>
          )}
          <div className="card">
            <div className="row-between" style={{ marginBottom: 6 }}>
              <h4 style={{ margin: 0 }}>Chờ luyện hóa ({unrefined.length}) <HelpTip id="luyen-hoa" /></h4>
              {!hasVital(p) && <button className="btn btn-sm btn-primary" onClick={() => goTo("kho-gia-toc")}>Tới Kho gia tộc</button>}
            </div>
            {unrefined.length === 0 ? (
              <p className="small muted">Không có Cổ nào chờ luyện hóa. Bắt Cổ hoang khi thám hiểm hoặc mua ở Chợ.</p>
            ) : (
              <div className={`${refiningNow ? "hall-col" : "compact-grid"} scroll-pane tall`}>
                {unrefined.map((g) => {
                  const def = defOf(g);
                  const active = p.activity === "luyen-hoa" && p.refiningUid === g.uid;
                  const ok = canRefine(def, p.rank);
                  return (
                    <div key={g.uid} className={`gu-row rarity-${Math.min(5, Math.max(1, def.rank))}`}>
                      <Art def={def} />
                      <div className="gu-row-main">
                        <div className="gu-title"><b><ItemLink kind="gu" id={def.id} /></b>{g.vital && <span className="chip vital">Bản mệnh</span>}{active && <span className="chip">Đang luyện hóa</span>}</div>
                        <small className="muted">{RANK_NAMES[def.rank]} · {g.source === "hoang" ? "Cổ hoang" : g.source === "mua" ? "Mua" : "Học đường"}</small>
                        <Bar value={(g.will / g.willMax) * 100} color="#ad4336" label="Ý chí" />
                        <small className="muted">
                          Còn {Math.ceil(g.will).toLocaleString("vi-VN")} chân nguyên{Number.isFinite(eta(g.will)) && ` · ~${formatDuration(eta(g.will))}`}
                          {active && p.chanNguyen < 1 && rate > regen && " · chân nguyên cạn, luyện chậm theo tốc độ hồi"}
                        </small>
                      </div>
                      <div className="gu-row-btns">
                        {active ? (
                          <button className="btn btn-sm btn-danger" onClick={() => updateProgress((_c, pp) => cancelRefining(pp))}>Hủy</button>
                        ) : (
                          <button className="btn btn-sm" disabled={!ok} onClick={() => updateProgress((_c, pp) => startRefining(pp, g.uid))}>
                            {ok ? "Luyện hóa" : "Quá chuyển"}
                          </button>
                        )}
                        {ok && <button className="btn btn-sm" onClick={() => setTaming(g.uid)}>Chủ động</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSec === "kho" && (
        <div className="span-all hall-col">
          {!hasVital(p) && (
            <div className="card home-top-bar">
              <span className="small">Chưa có bản mệnh Cổ. <HelpTip id="ban-menh" /></span>
              <button className="btn btn-sm btn-primary" onClick={() => goTo("kho-gia-toc")}>Tới Kho gia tộc</button>
            </div>
          )}

          <div className="card">
            <div className="row-between" style={{ marginBottom: 8 }}>
              <h4 style={{ margin: 0 }}>Không khiếu · {refined.length} Cổ <HelpTip id="nuoi-co" /></h4>
              <button
                type="button"
                role="switch"
                aria-checked={p.autoFeed}
                className={`af-toggle${p.autoFeed ? " on" : ""}`}
                onClick={() => updateProgress((_c, pp) => ({ ...pp, autoFeed: !pp.autoFeed }))}
              >
                <span className="af-track" aria-hidden="true"><i className="af-knob" /></span>
                <span className="af-label">Tự cho ăn</span>
                <span className="af-state">{p.autoFeed ? "Bật" : "Tắt"}</span>
              </button>
            </div>
            {refined.length === 0 && <p className="small muted">Chưa có Cổ nào được luyện hóa.</p>}
            {p.linhTuyen && (
              <p className="small" title={`Suối linh: cứ mỗi ${formatDuration(LT_INTERVAL)} cho ${LT_STONES} nguyên thạch`}>
                Suối linh · ◆{LT_STONES}/{formatDuration(LT_INTERVAL)} · lần tới sau {formatDuration(Math.max(0, LT_INTERVAL - p.linhTuyen.timer))}
              </p>
            )}
            <div className="compact-grid scroll-pane tall">
              {refined.map((g) => {
                const def = defOf(g);
                return <GuCard key={g.uid} uid={g.uid} def={def} vital={g.vital} satiety={floor1(g.satiety)} durability={floor1(g.durability)}
                  stock={usableCount(p, def.food.item)} // ở trong làng tính cả đồ cất ở nhà
                  springNo={def.id === "spring-egg-gu" ? springBlock(p, g.uid, capacityOf(c, p)) : null} />;
              })}
            </div>
          </div>
        </div>
      )}

      {activeSec === "hop" && (
        <div className="card span-all">
          <h4>Hợp luyện <HelpTip id="hop-luyen" /></h4>
          {known.length === 0 && <p className="small muted">Chưa có Cổ phương nào.</p>}
          <div className="compact-grid scroll-pane tall">
            {known.map((r) => {
              const st = recipeReady(p, r);
              const ready = st.parts && st.items && st.stones && st.rank;
              const ownedGu = (id: string) => p.gu.filter((g) => g.refined && g.defId === id).length;
              const guNeed = Object.entries(r.gu.reduce<Record<string, number>>((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {}));
              return (
                <div key={r.id} className="gu-recipe">
                  <div>
                    <div className="gu-recipe-head">
                      <GoodThumb kind="gu" id={r.result} />
                      <span><b><ItemLink kind="gu" id={r.result} /></b> <small className="muted">{RANK_NAMES[GU_GAME[r.result].rank]}</small></span>
                    </div>
                    <ul className="small req-list">
                      <li className={st.parts ? "ok" : ""}>Cổ (đã luyện hóa):{" "}
                        {guNeed.map(([id, n], i) => <span key={id}>{i > 0 && " + "}<ItemLink kind="gu" id={id} short={ownedGu(id) < n}>{GU_GAME[id].name}{n > 1 ? ` ×${n}` : ""} ({Math.min(ownedGu(id), n)}/{n})</ItemLink></span>)}
                      </li>
                      {(Object.keys(r.items).length > 0 || Object.keys(r.mats ?? {}).length > 0) && (
                        <li className={st.items ? "ok" : ""}>Vật liệu:{" "}
                          {Object.entries(r.items).map(([k, n], i) => <span key={k}>{i > 0 && ", "}<ItemLink kind="item" id={k} short={(p.items[k] ?? 0) < n}>{ITEMS[k].name} {Math.min(p.items[k] ?? 0, n)}/{n}</ItemLink></span>)}
                          {Object.entries(r.mats ?? {}).map(([k, n], i) => <span key={k}>{(i > 0 || Object.keys(r.items).length > 0) && ", "}<ItemLink kind="mat" id={k} short={(p.materials[k] ?? 0) < n}>{lootName(k)} {Math.min(p.materials[k] ?? 0, n)}/{n}</ItemLink></span>)}
                        </li>
                      )}
                      <li className={st.stones ? "ok" : ""}>{r.stones} nguyên thạch</li>
                      <li className={st.rank ? "ok" : ""}>Từ {RANK_NAMES[r.minRank]}</li>
                    </ul>
                    <small className="muted">{r.note}</small>
                    {(p.recipeGaps?.[r.id]?.length ?? 0) > 0 && <small className="warn"> Cổ phương tàn: thiếu hỏa hầu {p.recipeGaps[r.id].length} bước.</small>}
                  </div>
                  <button className="btn btn-sm" disabled={!ready} onClick={() => setFusing(r)}>Hợp luyện</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeSec === "sat-chieu" && (
        <div className="span-all"><KillerMovesCard c={c} p={p} /></div>
      )}

      {activeSec === "khac" && (
        <div className="hall-split is-even span-all">
          {(p.rocks.length > 0 || p.denOffer) && <DoThachCard c={c} p={p} />}
          <PetsCard p={p} />
        </div>
      )}

      {fusing && <FusionSim c={c} p={p} recipe={fusing} onClose={() => setFusing(null)} />}
      {taming && (() => { const g = p.gu.find((x) => x.uid === taming); return g ? <RefineSim c={c} p={p} g={g} onClose={() => setTaming(null)} /> : null; })()}
    </div>
  );
}

const floor1 = (n: number) => Math.floor(n * 10) / 10;

/** Chỉ nhận đúng số đang hiện, để mỗi giây không phải vẽ lại mọi thẻ */
const GuCard = memo(function GuCard({ uid, def, vital, satiety, durability, stock, springNo }: { uid: string; def: GuGameDef; vital: boolean; satiety: number; durability: number; stock: number; springNo: string | null }) {
  const f = def.food;
  const eff = Math.round(effectiveness({ durability }) * 100);
  const hoursLeft = f.drainPerDay > 0 ? (satiety / f.drainPerDay) * 24 : Infinity;
  return (
    <div className={`gu-row rarity-${Math.min(5, Math.max(1, def.rank))} ${satiety < 25 ? "danger" : ""}`}>
      <Art def={def} />
      <div className="gu-row-main">
        <div className="gu-title"><b><ItemLink kind="gu" id={def.id} /></b>{vital && <span className="chip vital">Bản mệnh</span>}</div>
        <small className="muted">{RANK_NAMES[def.rank]} · {ROLE_LABEL[def.role]}{def.role !== "cultivate" ? ` · hiệu quả ${eff}%` : ""}</small>
        {f.drainPerDay > 0 && <Bar value={satiety} color="#3f7a4a" label="No" />}
        {(def.role === "combat" || durability < 100) && <Bar value={durability} color="#8c7236" label="Bền" />}
        <small className="muted">
          {f.drainPerDay > 0
            ? <><ItemLink kind="item" id={f.item} short={stock < f.amount}>{foodLabel(def)}</ItemLink> · còn {stock} · {satiety > 0 ? `đói sau ~${hoursLeft >= 24 ? `${Math.floor(hoursLeft / 24)} ngày` : `${Math.max(1, Math.floor(hoursLeft))} giờ`}` : ""}</>
            : "Dùng một lần, không phải nuôi."}
        </small>
        {def.id === "spring-egg-gu" && springNo && <small className="muted">{springNo}</small>}
      </div>
      {def.id === "spring-egg-gu" ? (
        <button className="btn btn-sm" disabled={!!springNo} onClick={() => updateProgress((cc, pp) => plantSpringEgg(pp, uid, capacityOf(cc, pp)))}>
          Chôn — sinh suối linh
        </button>
      ) : f.drainPerDay > 0 ? (
        <button className="btn btn-sm" disabled={stock < f.amount || satiety >= 100} onClick={() => updateProgress((_c, pp) => feedGu(pp, uid))}>
          Cho ăn
        </button>
      ) : null}
    </div>
  );
});
