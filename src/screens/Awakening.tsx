import { useEffect, useRef, useState } from "react";
import { GRADES, GRADE_BY_ID, stepsFromPercent } from "../data/aptitude";
import { rollAptitude } from "../game/aptitude";
import type { Aptitude, Gender } from "../game/types";
import seaArt from "../assets/art/bien-hoa-nguyet-lan.jpg";
import { WALK_IN_ART } from "../data/charArt";
import { FLOWER_SPRITES, plantFlowers, drawFlower, toneSprites, hazeOver, type SeaShape } from "../art/flowerSea";
import { seeded } from "../game/trade";
import StepScreen, { StepDots } from "./StepScreen";

/** Nhịp một bước chân (ms); 6 bước cuối chậm dần đều, tới bước cuối thêm 720ms (`steps` là vị trí liên tục, không nhảy nấc) */
const STEP_MS = 300;
const stepDelay = (steps: number, target: number) => STEP_MS + Math.max(0, steps - target + 6) * 120;

/** Ảnh nền hang KK-03a (hoa do code trồng, `art/flowerSea.ts`); toạ độ là phần của bề ngang / chiều cao ảnh, đo trên ảnh */
const SEA_RATIO = 1290 / 720;
const HORIZON_Y = 0.455;   // mép xa của thảm sương, dưới quầng linh tuyền
const PATH_NEAR_X = 0.5;   // người lội thẳng giữa hoa (không có đường mòn), từ giữa đáy ảnh
const PATH_FAR_X = 0.545;  // tới quầng linh tuyền
/** Đứng trên bờ cao nhìn xuống → đầu người thấp hơn chân trời: người cao bằng phần này của khoảng chân → chân trời */
const PERSON_H = 0.9;
/** Thẻ nổi che phần cận cảnh → nhân vật xuất phát ngay trên thẻ (người chơi chốt 22% từ đáy) */
const WALK_START_Y = 0.78;
/** Phối cảnh thật: mỗi bước là một quãng như nhau trên mặt đất; đi 50 bước còn 30% cỡ ban đầu */
const SCALE_AT_50 = 0.3;

/** Vị trí chân (x, y) trên đường mòn sau `s` bước, và chiều cao người `h` (ảnh vẽ ở tầm mắt người đứng → đầu chạm chân trời) */
function placeAt(s: number) {
  const z = 1 + (s * (1 / SCALE_AT_50 - 1)) / 50;
  const y = HORIZON_Y + (WALK_START_Y - HORIZON_Y) / z;
  const t = (1 - y) / (1 - HORIZON_Y);
  return { x: PATH_NEAR_X + (PATH_FAR_X - PATH_NEAR_X) * t, y, h: (y - HORIZON_Y) * PERSON_H };
}

/** Hình biển hoa trên ảnh nền: giữa hai vách hang ở xa, tràn hết bề ngang ở gần (Game: đo trên ảnh KK-03a) */
const SEA_SHAPE: SeaShape = {
  ratio: SEA_RATIO, horizon: HORIZON_Y, nearY: 0.8,
  personAt: (y) => (y - HORIZON_Y) * PERSON_H,
  farX: [0.17, 0.84], nearX: [-0.04, 1.04],
  pathX: (y) => PATH_NEAR_X + (PATH_FAR_X - PATH_NEAR_X) * ((1 - y) / (1 - HORIZON_Y)),
  pathFarY: placeAt(50).y,
  liveDepth: 1.6,
};
/** Gió hang: lay (rad) và nhịp (rad/ms); người lội qua làm hoa ngả ra tối đa (rad) */
const SWAY = 0.05, SWAY_SPEED = 0.0011, PUSH = 0.45;

interface Props {
  name: string;
  gender: Gender;
  aptitude?: Aptitude;            // đã random rồi thì không cho random lại
  onRolled: (a: Aptitude) => void;
  onNext: () => void;
}

export default function Awakening({ name, gender, aptitude, onRolled, onNext }: Props) {
  const [phase, setPhase] = useState<"ready" | "walking" | "done">(aptitude ? "done" : "ready");
  const [steps, setSteps] = useState(aptitude ? stepsFromPercent(aptitude.percent) : 0);
  const result = useRef<Aptitude | undefined>(aptitude);
  const walker = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const farCv = useRef<HTMLCanvasElement>(null), backCv = useRef<HTMLCanvasElement>(null), frontCv = useRef<HTMLCanvasElement>(null);
  const stepsNow = useRef(steps);
  stepsNow.current = steps;
  const walking = useRef(false);

  const begin = () => {
    const a = rollAptitude();
    result.current = a;
    onRolled(a); // lưu ngay để tải lại trang không random lại được
    walking.current = true;
    setPhase("walking");
  };

  useEffect(() => {
    if (phase !== "walking" || !result.current) return;
    const target = stepsFromPercent(result.current.percent);
    if (steps < target) return; // số bước do vòng vẽ bên dưới đẩy lên
    const t = setTimeout(() => setPhase("done"), 500);
    return () => clearTimeout(t);
  }, [phase, steps]);

  // Dáng đi vẽ theo từng khung hình, chính vòng vẽ đẩy người đi và đếm bước (hẹn giờ riêng hay trễ → người đứng chờ → khựng);
  // càng về sau càng chậm, tạo cảm giác hồi hộp; dừng thì bước nốt tới thế đứng.
  // Không nhún / lắc thêm bằng code: khung vẽ đã có dáng đi, lắc thêm làm người rung.
  useEffect(() => {
    let pos = stepsNow.current, phase = 0, last = performance.now(), id = 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // biển hoa: hoa xa vẽ một lần; hoa gần và hoa dọc đường đi vẽ lại mỗi khung (lay gió, ngả khi người lội qua),
    // bông nào gần hơn chân người thì vẽ lên lớp trước để che chân (người lội giữa hoa)
    const flowers = plantFlowers(SEA_SHAPE, seeded("bien-hoa-nguyet-lan"));
    const live = flowers.filter((f) => f.live);
    const raw = FLOWER_SPRITES.map((s) => { const im = new Image(); im.src = s.src; return im; });
    let imgs: CanvasImageSource[][] = [], W = 0, H = 0;
    const fit = () => {
      const st = stage.current, cvs = [farCv.current, backCv.current, frontCv.current];
      if (!st || cvs.some((c) => !c)) return;
      const dpr = Math.min(2, devicePixelRatio || 1), r = st.getBoundingClientRect();
      W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
      for (const c of cvs) { c!.width = W; c!.height = H; }
      const ctx = farCv.current!.getContext("2d")!;
      for (const f of flowers) if (!f.live) drawFlower(ctx, imgs, f, W, H, 0);
      hazeOver(ctx, W, H, HORIZON_Y, SEA_SHAPE.pathFarY);
    };
    let loaded = 0;
    for (const im of raw) im.onload = () => { if (++loaded === raw.length) { imgs = toneSprites(raw); fit(); } };
    const ro = new ResizeObserver(() => loaded === raw.length && fit());
    if (stage.current) ro.observe(stage.current);
    const frame = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const goal = result.current ? stepsFromPercent(result.current.percent) : 0;
      if (walking.current && pos < goal) {
        const d = Math.min(goal - pos, dt / stepDelay(pos, goal));
        pos += d;
        phase += d * Math.PI;
        const s = Math.floor(pos + 1e-6);
        if (s !== stepsNow.current) { stepsNow.current = s; setSteps(s); }
      } else {
        // chỉ tiến tới thế đứng kế tiếp (lùi pha thì chân bước ngược)
        const stand = Math.ceil(phase / Math.PI - 1e-6) * Math.PI;
        phase = stand - phase < 0.02 ? stand : phase + (stand - phase) * Math.min(1, dt / 250);
      }
      const el = walker.current;
      if (el) {
        const p = placeAt(pos);
        el.style.left = `${p.x * 100}%`;
        el.style.top = `${p.y * 100}%`;
        el.style.height = `${p.h * 100}%`;
        el.style.transform = "translate(-50%, -100%)";
        // đổi khung theo pha bước: cả bộ khung = 2 bước, cắt dứt khoát (hoà hai khung thì hai dáng chồng nhau thành bóng mờ).
        // Các khung đã nạp sẵn, xếp chồng → bật / tắt không chớp.
        const fr = el.children, n = fr.length, i = Math.floor((((phase / (2 * Math.PI)) * n) % n + n) % n);
        for (let k = 0; k < n; k++) (fr[k] as HTMLElement).style.opacity = k === i ? "1" : "0";
        const back = backCv.current?.getContext("2d"), front = frontCv.current?.getContext("2d");
        if (back && front && W) {
          for (const c of [back, front]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); }
          for (const f of live) {
            let lean = still ? 0 : SWAY * Math.sin(now * SWAY_SPEED + f.phase);
            // người lội qua: hoa sát chân ngả sang hai bên
            const dx = (f.x - p.x) * SEA_RATIO, dy = Math.abs(f.y - p.y), reach = p.h * 0.35;
            if (dy < reach * 0.4 && Math.abs(dx) < reach) lean += Math.sign(dx) * PUSH * (1 - Math.abs(dx) / reach) * (1 - dy / (reach * 0.4));
            drawFlower(f.y > p.y ? front : back, imgs, f, W, H, lean);
          }
        }
      }
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(id); ro.disconnect(); };
  }, []);

  const grade = result.current ? GRADE_BY_ID[result.current.grade] : null;

  return (
    <StepScreen className="awakening">
      <header className="screen-head">
        <span />
        <h2>Lễ khai khiếu</h2>
        <StepDots at={3} />
      </header>

      <div className={`flower-sea ${phase}`}>
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} className="petal" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.53) % 6}s` }} />
        ))}
        {/* khung theo đúng tỉ lệ ảnh, phủ kín màn: nhân vật đặt theo toạ độ ảnh nên luôn đi trên đường mòn */}
        <div className="sea-stage" ref={stage} style={{ backgroundImage: `url("${seaArt}")`, ["--sea-ratio" as string]: SEA_RATIO }}>
          <canvas className="sea-flowers far" ref={farCv} />
          <canvas className="sea-flowers back" ref={backCv} />
          {/* mỗi bước chân để lại một vòng gợn nơi hoa rẽ ra */}
          {Array.from({ length: Math.min(steps, 6) }).map((_, i) => {
            const s = steps - i, pt = placeAt(s);
            return (
              <span key={s} className="step-glow"
                style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%`, transform: `translate(-50%, -50%) scale(${pt.h / placeAt(0).h})` }} />
            );
          })}
          <div className="walker" ref={walker}>
            {WALK_IN_ART[gender].map((src) => <img key={src} src={src} alt="" />)}
          </div>
          <canvas className="sea-flowers front" ref={frontCv} />
        </div>
        <div className="step-counter">
          <small>Bước thứ</small>
          <strong>{steps}</strong>
        </div>
      </div>

      {phase === "ready" && (
        <div className="card soft center">
          <p><b>{name}</b> đứng trước biển hoa nguyệt lan. Hy Vọng Cổ sẽ nhập thể; lực cản tăng theo từng bước chân.</p>
          <button className="btn btn-primary btn-block" onClick={begin}>Bước vào biển hoa</button>
        </div>
      )}

      {phase === "walking" && <p className="center muted">Đang tiến bước…</p>}

      {phase === "done" && grade && result.current && (
        <div className="card result-card" style={{ borderColor: grade.color }}>
          <div className="grade-badge" style={{ background: grade.color }}>{grade.name}</div>
          <h3>Tư chất {grade.name} đẳng</h3>
          <p>Chân nguyên chiếm <b>{result.current.percent}%</b> không khiếu. Càng cao, chân nguyên càng dồi dào và hồi phục càng nhanh.</p>
          <p className="muted">{grade.outlook}</p>
          <div className="grade-table">
            {GRADES.map((g) => (
              <span key={g.id} className={g.id === grade.id ? "on" : ""} style={{ color: g.color }}>
                {g.name} {g.weight}%
              </span>
            ))}
          </div>
          <button className="btn btn-primary btn-block" onClick={onNext}>Tới học đường nhận Cổ</button>
        </div>
      )}
    </StepScreen>
  );
}
