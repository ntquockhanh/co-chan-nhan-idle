import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { atVillage } from "../../game/home";
import { formatDuration, setActivity } from "../../game/progression";
import { chestReward, claimDaily, dailyToday, openDailyChest, taskDone, taskHave, taskLabel, taskReward } from "../../game/daily";
import { startTraining, trainBlock, trainCap, trainingToday } from "../../game/training";
import { STAT_LABEL, TRAIN_KINDS, TRAIN_SECONDS, TRAIN_STAMINA } from "../../data/training";
import { DAILY_CHEST_CONTRIB, DAILY_CHEST_MATS, DAILY_CHEST_STONES, DAILY_COUNT, DAILY_TASK_CONTRIB, DAILY_TASK_STONES } from "../../data/daily";
import { HelpTip } from "./Help";

/** Nhiệm vụ hằng ngày (phát thưởng) và rèn luyện hằng ngày (tăng chỉ số có trần theo chuyển) */
export default function DailyCard({ c, p }: { c: Character; p: Progress }) {
  const d = dailyToday(p);
  const inVillage = atVillage(c, p);
  const allClaimed = d.tasks.every((t) => t.claimed);
  const tr = trainingToday(p);
  const job = p.activity === "ren-luyen" ? tr.job : null;
  const tw = taskReward(p), cw = chestReward(p);
  return (
    <>
      <div className="card span-all">
        <h4 style={{ margin: 0 }}>Việc hằng ngày <HelpTip id="hang-ngay" vars={{ count: DAILY_COUNT, stones: DAILY_TASK_STONES, contrib: DAILY_TASK_CONTRIB, chestStones: DAILY_CHEST_STONES, chestContrib: DAILY_CHEST_CONTRIB, chestMats: DAILY_CHEST_MATS }} /></h4>
        <p className="small muted" style={{ margin: "4px 0 8px" }}>
          Chấp sự gia tộc giao, mỗi việc {tw.stones} ◆ + {tw.contrib} cống hiến. Xong đủ thì mở rương. Trả ở sơn trại.
        </p>
        {d.tasks.map((t, i) => {
          const have = Math.min(taskHave(t), t.n);
          return (
            <div key={t.kind} className="home-row">
              <div style={{ flex: 1 }}>
                <b>{taskLabel(t)}</b> <small className="muted">{have} / {t.n}</small>
                <div className="bar thin"><div className="bar-fill" style={{ width: `${(have / t.n) * 100}%` }} /></div>
              </div>
              {t.claimed ? <small className="muted">Đã trả</small> : (
                <button className="btn btn-sm" disabled={!taskDone(t) || !inVillage}
                  title={inVillage ? undefined : "Cần ở sơn trại"}
                  onClick={() => updateProgress((_c, pp) => claimDaily(pp, i))}>Trả</button>
              )}
            </div>
          );
        })}
        <div className="home-row">
          <div style={{ flex: 1 }}>
            <b>Rương hằng ngày</b> <small className="muted">{cw.stones} ◆, {cw.contrib} cống hiến, {cw.mats} vật liệu</small>
          </div>
          {d.chest ? <small className="muted">Đã mở</small> : (
            <button className="btn btn-sm" disabled={!allClaimed || !inVillage}
              onClick={() => updateProgress((_c, pp) => openDailyChest(pp))}>Mở rương</button>
          )}
        </div>
      </div>

      <div className="card span-all">
        <h4 style={{ margin: 0 }}>Rèn luyện <HelpTip id="ren-luyen" vars={{ stamina: TRAIN_STAMINA, minutes: TRAIN_SECONDS / 60 }} /></h4>
        <p className="small muted" style={{ margin: "4px 0 8px" }}>
          Mỗi việc một buổi mỗi ngày, −{TRAIN_STAMINA} thể lực. Chỉ số tăng vĩnh viễn, ngẫu nhiên mỗi buổi, tới trần của chuyển.
        </p>
        {TRAIN_KINDS.map((k) => {
          const got = tr.gained[k.stat], cap = trainCap(k.stat, p.rank);
          const block = trainBlock(p, k.id);
          const mine = job?.kind === k.id;
          return (
            <div key={k.id} className="home-row" data-viec={mine || undefined}>
              <div style={{ flex: 1 }}>
                <b>{k.name}</b> <small className="muted">{STAT_LABEL[k.stat]} +{got.toFixed(1)} / {cap}</small>
                <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.min(100, (got / cap) * 100)}%`, background: "#a0522d" }} /></div>
                <small className="muted">{mine && job ? `Đang rèn, còn ${formatDuration(job.left)}` : block ?? k.desc}</small>
              </div>
              <button className="btn btn-sm" disabled={!!block}
                onClick={() => updateProgress((_c, pp) => startTraining(setActivity(pp, "ren-luyen"), k.id))}>Rèn</button>
            </div>
          );
        })}
      </div>
    </>
  );
}
