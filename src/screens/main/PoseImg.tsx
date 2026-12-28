/** Một dáng của nhân vật đang chơi ở các màn ngoài trận: đứng giữa đáy khung, mọi dáng cùng tỉ lệ. `k`: người cao bằng phần này của khung */
import { BODY_AT, POSE_TALL, fightArt, type FightPose } from "../../data/fightArt";

export default function PoseImg({ pose, k = 1, className = "" }: { pose: FightPose; k?: number; className?: string }) {
  return <img key={pose} className={`pose-img ${className}`} src={fightArt(pose)} alt="" draggable={false} style={{ height: `${k * 90}%` }}
    onLoad={(e) => { e.currentTarget.style.height = `${(k * 100 * e.currentTarget.naturalHeight) / POSE_TALL}%`; }} />;
}
/** Vị trí (% khung vuông) của một điểm trên người vẽ bằng PoseImg cùng `k` */
export const onBody = ([x, up]: readonly [number, number], k = 1) => ({ x: 50 + (x * k * 100) / POSE_TALL, y: 100 - (up * k * 100) / POSE_TALL });
export { BODY_AT };
