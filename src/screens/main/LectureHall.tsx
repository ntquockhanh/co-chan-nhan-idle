import { useState } from "react";
import type { Character, Progress } from "../../game/types";
import { GU_GAME, ITEMS } from "../../data/guGame";
import { PATHS, type PathId } from "../../data/paths";
import { RANK_NAMES } from "../../data/gu";
import { XP_TO_QUASI_MASTER } from "../../data/pathTraits";
import { BOOK_COST, BOOK_PER_WEEK, BOOK_XP, LECTURE_S, LECTURE_XP, QUIZ_ALL_BONUS, QUIZ_XP } from "../../data/academyLecture";
import { answerQuiz, booksLeft, lectureToday, quizFor, readBook, startLecture } from "../../game/academyLecture";
import { mainPath, pathXpGain, realmName, realmOf, xpOf } from "../../game/paths";
import { setActivity } from "../../game/progression";
import { updateProgress } from "../../game/gameStore";
import GoodThumb from "./GoodThumb";
import { HelpTip, Stat, fmtLeft } from "./Help";
import { CLAN_ART } from "../../data/clanArt";
import ClanScene from "./ClanScene";

/** Giảng đường (trong Học đường): nghe giảng, vấn đáp bằng hình, đọc Cổ kinh — tăng lĩnh ngộ lưu phái (số liệu: data/academyLecture.ts) */
export default function LectureHall({ p }: { c: Character; p: Progress }) {
  const l = lectureToday(p);
  const path = l.path as PathId;
  const def = PATHS[path];
  const main = mainPath(p);
  const listening = p.activity === "nghe-giang";
  return (
    <div className="tab-content">
      <div className="hall-split span-all">
        <div className="card">
          <div className="row-between">
            <h4>Giảng đường <HelpTip id="giang-duong" /></h4>
            <span className="path-chip" style={{ borderColor: def.color, color: def.color }}>Hôm nay: {def.name}</span>
          </div>
          <ClanScene
            src={CLAN_ART.giangDuong}
            onClick={!l.heard && !listening ? () => updateProgress((_c, pp) => startLecture(setActivity(pp, "nghe-giang"))) : undefined}
            ariaLabel={!l.heard && !listening ? `Chạm vào hình Giảng đường để ${l.left < LECTURE_S ? "nghe tiếp" : "nghe giảng"}` : undefined}
            hint={!l.heard && !listening ? `Chạm vào hình để ${l.left < LECTURE_S ? "nghe tiếp" : "nghe giảng"} · ${Math.ceil(l.left / 60)} phút · +${pathXpGain(p, path, LECTURE_XP)} lĩnh ngộ` : undefined}
            caption={l.heard ? "Hôm nay đã nghe xong" : main && main !== path ? "Không phải lưu phái chính · ½ lĩnh ngộ" : undefined}
          />
          {!l.heard && !listening && main && main !== path && <p className="clan-cap">Không phải lưu phái chính · ½ lĩnh ngộ</p>}
          <PathXp p={p} path={path} />
          {!l.heard && listening && (
            <div className="lecture-run">
              <div className="bar thin"><div className="bar-fill" style={{ width: `${(1 - l.left / LECTURE_S) * 100}%`, background: def.color }} /></div>
              <small className="muted">Đang nghe giảng · còn {fmtLeft(l.left * 1000)}</small>
            </div>
          )}
        </div>

        <div className="hall-col">
          {l.heard && <Quiz p={p} />}
          <Book p={p} />
        </div>
      </div>
    </div>
  );
}

function PathXp({ p, path }: { p: Progress; path: PathId }) {
  const lv = realmOf(p, path);
  const xp = xpOf(p, path);
  return (
    <div className="chip-row">
      <Stat icon="peak" label="Cảnh giới lưu phái">{realmName(lv)}</Stat>
      {lv < 1 && <Stat icon="hint" label={`Lĩnh ngộ tới ${realmName(1)}`}>{Math.floor(xp)}/{XP_TO_QUASI_MASTER}</Stat>}
    </div>
  );
}

/** Vấn đáp: lần lượt từng câu, chọn bằng hình */
function Quiz({ p }: { p: Progress }) {
  const l = lectureToday(p);
  const qs = quizFor(p);
  const def = PATHS[l.path as PathId];
  return (
    <div className="card">
      <div className="row-between">
        <h4>Vấn đáp</h4>
        <span className="small muted">{l.answers.filter((a, i) => a === qs[i].answer).length}/{qs.length} đúng · +{pathXpGain(p, l.path as PathId, QUIZ_XP)} mỗi câu, đúng hết thêm +{pathXpGain(p, l.path as PathId, QUIZ_ALL_BONUS)}</span>
      </div>
      {qs.map((q, i) => {
        if (i > l.answers.length) return null;
        const chosen = l.answers[i];
        const done = chosen != null;
        const prompt = q.kind === "path" ? `Cổ nào thuộc ${def.name}?` : q.kind === "food" ? `${GU_GAME[q.gu!].name} ăn gì?` : `${GU_GAME[q.gu!].name} là Cổ mấy chuyển?`;
        return (
          <div key={i} className="quiz-q">
            <div className="quiz-prompt">
              {q.gu && <GoodThumb kind="gu" id={q.gu} still />}
              <b>{prompt}</b>
            </div>
            <div className={`quiz-opts k-${q.kind}`}>
              {q.options.map((o, k) => {
                const mark = done ? (k === q.answer ? "right" : k === chosen ? "wrong" : "") : "";
                return (
                  <button key={k} className={`quiz-opt ${mark}`} disabled={done} aria-pressed={chosen === k}
                    onClick={() => updateProgress((_c, pp) => answerQuiz(pp, i, k))}>
                    {q.kind === "path" && <><GoodThumb kind="gu" id={String(o)} still /><small>{GU_GAME[String(o)].name}</small></>}
                    {q.kind === "food" && <><GoodThumb kind="item" id={String(o)} still /><small>{ITEMS[String(o)].name}</small></>}
                    {q.kind === "rank" && <b>{RANK_NAMES[Number(o)]}</b>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Cổ kinh: chọn lưu phái, trả cống hiến, có hạn mỗi tuần */
function Book({ p }: { p: Progress }) {
  const known = (Object.keys(PATHS) as PathId[]).sort((a, b) => xpOf(p, b) - xpOf(p, a));
  const [path, setPath] = useState<PathId>(mainPath(p) ?? known[0]);
  const left = booksLeft(p);
  return (
    <div className="card">
      <div className="row-between">
        <h4>Cổ kinh</h4>
        <span className="small muted">còn {left}/{BOOK_PER_WEEK} lần tuần này</span>
      </div>
      <div className="book-row">
        <select className="input" value={path} onChange={(e) => setPath(e.target.value as PathId)} aria-label="Lưu phái">
          {known.map((id) => <option key={id} value={id}>{PATHS[id].name}</option>)}
        </select>
        <button className="btn btn-primary" disabled={left < 1 || p.clan.contrib < BOOK_COST || realmOf(p, path) >= 1}
          onClick={() => updateProgress((_c, pp) => readBook(pp, path))}>
          Đọc ({BOOK_COST} cống hiến) · +{pathXpGain(p, path, BOOK_XP)}
        </button>
      </div>
      <PathXp p={p} path={path} />
    </div>
  );
}
