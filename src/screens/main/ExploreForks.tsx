import type { Progress } from "../../game/types";
import { atFork, scoutSight } from "../../game/exploreForks";
import { chooseFork } from "../../game/progression";
import { updateProgress } from "../../game/gameStore";
import { EVENT_BY_ID } from "../../data/exploreEvents";
import { EVENT_ART } from "../../data/exploreArt";
import { OBSTACLE_ART } from "../../data/obstacleArt";
import { FOG_SCENE } from "../../data/forkArt";

const SIDE: Record<number, string[]> = { 2: ["Lối trái", "Lối phải"], 3: ["Lối trái", "Lối giữa", "Lối phải"] };

/**
 * Ngã rẽ: các lối của bước sắp tới. Không có Cổ điều tra thì lối nào cũng phủ sương (?);
 * có thì lật ra sự kiện ở cuối lối, tam chuyển trở lên thấy thêm bước sau.
 * Tự đi mà có Cổ điều tra: chỉ xem trước, không bấm.
 */
export default function ExploreForks({ p }: { p: Progress }) {
  const sight = scoutSight(p);
  const waiting = atFork(p);
  const steps = p.exploreForks?.steps;
  if (!steps || (!waiting && !sight)) return null;
  const [now, after] = steps;
  return (
    <div className={`xforks ${waiting ? "is-waiting" : ""}`}>
      {/* bản đồ lớn không còn cảnh lối rẽ: chọn lối ngay ở đây */}
      <div className="xforks-row" key={now.join() + p.totalExplores}>
        {now.map((id, i) => {
          const ev = sight ? EVENT_BY_ID[id] : null;
          return (
            <button key={i} type="button" className={`xfork ${ev ? "is-seen" : "is-fog"} ${id === "da-thu" && ev ? "is-beast" : ""}`}
              style={{ animationDelay: `${i * 90}ms` }} disabled={!waiting} aria-label={`${SIDE[now.length]?.[i] ?? `Lối ${i + 1}`}: ${ev ? ev.name : "chưa rõ"}`}
              onClick={() => updateProgress((cc, pp) => chooseFork(cc, pp, i))}>
              <span className="xfork-pic">
                {ev ? (EVENT_ART[id] ?? OBSTACLE_ART[id] ? <img src={EVENT_ART[id] ?? OBSTACLE_ART[id]} alt="" draggable={false} /> : <i>?</i>) : <img src={FOG_SCENE} alt="" draggable={false} />}
              </span>
              <small>{SIDE[now.length]?.[i] ?? `Lối ${i + 1}`}</small>
              <b>{ev ? ev.name : "Sương mù"}</b>
            </button>
          );
        })}
      </div>
      {sight >= 2 && after && (
        <p className="xforks-next small muted">Bước sau: {after.map((id) => EVENT_BY_ID[id]?.name ?? "?").join(" · ")}</p>
      )}
    </div>
  );
}
