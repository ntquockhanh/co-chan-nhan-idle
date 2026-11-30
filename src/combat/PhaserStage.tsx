import { useEffect, useRef, useState } from "react";
import type { BattleResult } from "./battle";

interface Props {
  result: BattleResult;
  speed: number;
  onDone: () => void;
  onUnavailable: () => void; // Phaser không tải được → dùng nhật ký chữ
}

/** Nhúng canvas Phaser vào React. Phaser chỉ được tải khi component này xuất hiện. */
export default function PhaserStage({ result, speed, onDone, onUnavailable }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let gameInstance: any = null;

    // Lưới an toàn: nếu animation gặp lỗi, vẫn kết thúc trận sau một khoảng thời gian
    const safety = setTimeout(() => doneRef.current(), result.events.length * 1600 + 5000);

    (async () => {
      try {
        const [mod, scene, loader] = await Promise.all([
          import("phaser"), import("./CombatScene"), import("../assets/loader"),
        ]);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const Phaser: any = await Promise.resolve((mod as any).default ?? mod);
        await loader.rasterizeSvgAssets(scene.assetsForBattle(result)); // vẽ art thủy mặc
        if (cancelled || !host.current) return;
        const Scene = scene.makeCombatScene(Phaser);
        gameInstance = new Phaser.Game({
          type: Phaser.AUTO ?? Phaser.WEBGL,
          parent: host.current,
          width: scene.GAME_W,
          height: scene.GAME_H,
          backgroundColor: "#efe6d2",
          scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
          banner: false,
          roundPixels: true, // pixel art không bị nhoè khi di chuyển
        });
        gameInstance.scene.add("combat", Scene, true, { result, speed, onDone: () => doneRef.current() });
        setLoading(false);
      } catch {
        if (!cancelled) onUnavailable();
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(safety);
      gameInstance?.destroy(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  return (
    <div className="phaser-host" ref={host}>
      {loading && <div className="phaser-loading">Đang mài mực…</div>}
    </div>
  );
}
