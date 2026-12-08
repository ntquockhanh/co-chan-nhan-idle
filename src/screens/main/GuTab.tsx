import { useState } from "react";
import type { Character, GuInstance, Progress } from "../../game/types";
import { goTo, updateProgress } from "../../game/gameStore";
import { ItemLink } from "./ItemHelpModal";
import { capacityOf, nurtureMaxOf, formatDuration } from "../../game/progression";
import { springBlock, plantSpringEgg } from "../../game/linhTuyen";
import { LT_INTERVAL, LT_STONES } from "../../data/linhTuyen";
import {
  cancelRefining, canRefine, defOf, effectiveness, feedGu, hasVital, newGu, recipeReady, startRefining,
} from "../../game/guSystem";
import { GU_GAME, ITEMS, RECIPES, academyChoices, type GuGameDef, type RecipeDef } from "../../data/guGame";
import { ESSENCE_COLORS } from "../../data/realms";
import { RANK_NAMES } from "../../data/gu";
import CodexArt from "./CodexArt";
import { guArtSrcs } from "../../data/art";
import FusionSim from "./FusionSim";
import RefineSim from "./RefineSim";
import { lootName } from "../../data/exploreLoot";
import RefineStage from "./RefineStage";
import KillerMovesCard from "./KillerMovesCard";
import { usableCount } from "../../game/home";
import PetsCard from "./PetsCard";

const ROLE_LABEL = { combat: "Chiến đấu", passive: "Bị động", cultivate: "Tu luyện", heal: "Trị liệu", enslave: "Nô đạo" } as const;
const guArt = guArtSrcs;

function Art({ def, size = "" }: { def: GuGameDef; size?: string }) {
  return (
    <div className={`gu-mini-art ${size}`}>
      <CodexArt src={guArt(def.id)} alt={def.name} glyph={def.name.split(" ")[0]} color={ESSENCE_COLORS[def.rank - 1]} />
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
  return `${ITEMS[f.item].name} · ${per}`;
}

export default function GuTab({ c, p }: { c: Character; p: Progress }) {
  const [fusing, setFusing] = useState<RecipeDef | null>(null);
  const [taming, setTaming] = useState<string | null>(null); // uid Cổ đang luyện hóa chủ động
  const refined = p.gu.filter((g) => g.refined);
  const unrefined = p.gu.filter((g) => !g.refined);
  const rate = nurtureMaxOf(c, p);
  const known = RECIPES.filter((r) => (p.knownRecipes ?? []).includes(r.id));

  const chooseVital = (defId: string) =>
    updateProgress((_c, pp) => {
      if (hasVital(pp)) return pp;
      const def = GU_GAME[defId];
      const g = newGu(defId, "hoc-duong", pp.rank, true);
      return {
        ...pp,
        gu: [...pp.gu, g],
        items: { ...pp.items, [def.food.item]: (pp.items[def.food.item] ?? 0) + 12 },
        log: [`Nhận ${def.name} từ kho Cổ học đường làm bản mệnh Cổ — hãy luyện hóa nó.`, ...pp.log].slice(0, 40),
      };
    });

  return (
    <div className="tab-content">
      <RefineStage p={p} gender={c.gender} />
      {!hasVital(p) && (
        <div className="card">
          <h4>Kho Cổ học đường</h4>
          <p className="muted small">
            Chọn bản mệnh Cổ — Cổ đầu tiên ngươi luyện hóa, sinh mệnh gắn liền với nó. Bản mệnh Cổ chết sẽ bị phản phệ;
            đổi lại nó không chết khi hợp luyện thất bại (chỉ bị thương).
          </p>
          <div className="gu-choices">
            {academyChoices(c.factionId).map((id, i) => {
              const def = GU_GAME[id];
              return (
                <div key={id} className={`gu-choice ${i === 0 && def ? "featured" : ""}`}>
                  <Art def={def} />
                  <div>
                    <b>{def.name}</b> <small className="muted">{RANK_NAMES[def.rank]} · {ROLE_LABEL[def.role]}</small>
                    <p className="small">{def.desc}</p>
                    <small className="muted">{def.combat?.trait} · Thức ăn: {foodLabel(def)}</small>
                  </div>
                  <button className="btn" onClick={() => chooseVital(id)}>Chọn</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {unrefined.length > 0 && (
        <div className="card">
          <h4>Chờ luyện hóa</h4>
          <p className="muted small">
            Dùng chân nguyên mài mòn ý chí của Cổ. Đang luyện hóa thì không tu luyện / thám hiểm được; ngừng giữa chừng ý chí sẽ hồi lại.
            Cổ hoang có ý chí gấp đôi; Cổ cao chuyển hơn mình rất khó luyện. <b>Chủ động</b>: tự rót và củng cố, chơi tốt nhanh khoảng ×2,5.
          </p>
          {unrefined.map((g) => {
            const def = defOf(g);
            const active = p.activity === "luyen-hoa" && p.refiningUid === g.uid;
            const ok = canRefine(def, p.rank);
            return (
              <div key={g.uid} className="gu-row">
                <Art def={def} />
                <div className="gu-row-main">
                  <div className="gu-title"><b><ItemLink kind="gu" id={def.id} /></b>{g.vital && <span className="chip vital">Bản mệnh</span>}{active && <span className="chip">Đang luyện hóa</span>}</div>
                  <small className="muted">{RANK_NAMES[def.rank]} · {g.source === "hoang" ? "Cổ hoang" : g.source === "mua" ? "Mua" : "Học đường"}</small>
                  <Bar value={(g.will / g.willMax) * 100} color="#b8382a" label="Ý chí" />
                  <small className="muted">
                    Còn {Math.ceil(g.will).toLocaleString("vi-VN")} chân nguyên{rate > 0 && ` · nhanh nhất ~${formatDuration(g.will / rate)}`}
                  </small>
                </div>
                <div className="gu-row-btns">
                  {active ? (
                    <button className="btn btn-sm btn-danger" onClick={() => updateProgress((_c, pp) => cancelRefining(pp))}>Hủy luyện hóa</button>
                  ) : (
                    <button className="btn" disabled={!ok} onClick={() => updateProgress((_c, pp) => startRefining(pp, g.uid))}>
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

      <div className="card">
        <div className="row-between">
          <h4>Không khiếu · {refined.length} Cổ</h4>
          <button className={`toggle ${p.autoFeed ? "on" : ""}`} onClick={() => updateProgress((_c, pp) => ({ ...pp, autoFeed: !pp.autoFeed }))}>
            Tự cho ăn: {p.autoFeed ? "bật" : "tắt"}
          </button>
        </div>
        <p className="muted small">
          Độ no về 0 → Cổ chết. Cổ chiến đấu mất độ bền mỗi lần dùng; độ bền thấp thì hiệu quả thấp, về 0 → Cổ bị phá hủy.
          Cổ được ăn no (≥ 50) sẽ tự hồi độ bền chậm.
        </p>
        {refined.length === 0 && <p className="small muted">Chưa có Cổ nào được luyện hóa.</p>}
        {p.linhTuyen && (
          <p className="small">
            Suối linh (Tuyền Noãn Cổ): cứ mỗi {formatDuration(LT_INTERVAL)} cho <b>{LT_STONES}</b> nguyên thạch — lần tới sau {formatDuration(Math.max(0, LT_INTERVAL - p.linhTuyen.timer))}.
          </p>
        )}
        {refined.map((g) => <GuCard key={g.uid} c={c} g={g} p={p} />)}
      </div>

      <PetsCard p={p} />

      <KillerMovesCard c={c} p={p} />

      <div className="card">
        <h4>Hợp luyện</h4>
        <p className="muted small">Phân ý niệm giữ các Cổ, ném nguyên thạch giữ luồng sáng, cho vật liệu theo trình tự với đúng hỏa hầu. Tỉ lệ thành công theo chuyển Cổ và cảnh giới Luyện đạo; thất bại bị phản phệ.</p>
        {known.length === 0 && (
          <p className="small muted">
            Chưa có Cổ phương nào. Cổ phương thăng luyện bản mệnh do học đường trao khi đạt nhị chuyển; Cổ phương khác thỉnh thoảng lên sàn đấu giá.
          </p>
        )}
        {known.map((r) => {
          const st = recipeReady(p, r);
          const ready = st.parts && st.items && st.stones && st.rank;
          const ownedGu = (id: string) => p.gu.filter((g) => g.refined && g.defId === id).length;
          const guNeed = Object.entries(r.gu.reduce<Record<string, number>>((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {}));
          return (
            <div key={r.id} className="gu-recipe">
              <div>
                <b><ItemLink kind="gu" id={r.result} /></b> <small className="muted">{RANK_NAMES[GU_GAME[r.result].rank]}</small>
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
              <button className="btn" disabled={!ready} onClick={() => setFusing(r)}>Hợp luyện</button>
            </div>
          );
        })}
      </div>

      <div className="card soft row-between">
        <span className="small muted">Mua thức ăn, vật liệu và Cổ ở tab Giao dịch.</span>
        <button className="btn btn-sm" onClick={() => goTo("giao-dich", "cho")}>Tới Chợ</button>
      </div>

      {fusing && <FusionSim c={c} p={p} recipe={fusing} onClose={() => setFusing(null)} />}
      {taming && (() => { const g = p.gu.find((x) => x.uid === taming); return g ? <RefineSim c={c} p={p} g={g} onClose={() => setTaming(null)} /> : null; })()}
    </div>
  );
}

function GuCard({ c, g, p }: { c: Character; g: GuInstance; p: Progress }) {
  const def = defOf(g);
  const f = def.food;
  const stock = usableCount(p, f.item); // ở trong làng tính cả đồ cất ở nhà
  const eff = Math.round(effectiveness(g) * 100);
  const hoursLeft = f.drainPerDay > 0 ? (g.satiety / f.drainPerDay) * 24 : Infinity;
  const springNo = def.id === "spring-egg-gu" ? springBlock(p, g.uid, capacityOf(c, p)) : null;
  return (
    <div className={`gu-row ${g.satiety < 25 ? "danger" : ""}`}>
      <Art def={def} />
      <div className="gu-row-main">
        <div className="gu-title"><b><ItemLink kind="gu" id={def.id} /></b>{g.vital && <span className="chip vital">Bản mệnh</span>}</div>
        <small className="muted">{RANK_NAMES[def.rank]} · {ROLE_LABEL[def.role]}{def.role !== "cultivate" ? ` · hiệu quả ${eff}%` : ""}</small>
        {f.drainPerDay > 0 && <Bar value={g.satiety} color="#3f7a4a" label="No" />}
        {(def.role === "combat" || g.durability < 100) && <Bar value={g.durability} color="#a87a12" label="Bền" />}
        <small className="muted">
          {f.drainPerDay > 0
            ? <><ItemLink kind="item" id={f.item} short={stock < f.amount}>{foodLabel(def)}</ItemLink> · còn {stock} · {g.satiety > 0 ? `đói sau ~${hoursLeft >= 24 ? `${Math.floor(hoursLeft / 24)} ngày` : `${Math.max(1, Math.floor(hoursLeft))} giờ`}` : ""}</>
            : "Cổ dùng một lần — không phải nuôi."}
        </small>
        {def.id === "spring-egg-gu" && springNo && <small className="muted">{springNo}</small>}
      </div>
      {def.id === "spring-egg-gu" ? (
        <button className="btn btn-sm" disabled={!!springNo} onClick={() => updateProgress((cc, pp) => plantSpringEgg(pp, g.uid, capacityOf(cc, pp)))}>
          Chôn — sinh suối linh
        </button>
      ) : f.drainPerDay > 0 ? (
        <button className="btn btn-sm" disabled={stock < f.amount || g.satiety >= 100} onClick={() => updateProgress((_c, pp) => feedGu(pp, g.uid))}>
          Cho ăn
        </button>
      ) : null}
    </div>
  );
}
