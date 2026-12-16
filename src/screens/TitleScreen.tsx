import { useState } from "react";
import ShanshuiCanvas, { preloadShanshuiScene } from "./ShanshuiCanvas";

// Bắt đầu tải sẵn cảnh s09 nếu chưa có file video
preloadShanshuiScene("s09");

export default function TitleScreen({ onStart }: { onStart: () => void }) {
  const [sceneReady, setSceneReady] = useState(false);
  return (
    <div className={`screen title-screen${sceneReady ? " is-scene-ready" : ""}`}>
      {/* Cảnh đỉnh núi giữa biển mây thủy mặc động (s09) */}
      <ShanshuiCanvas sceneId="s09" scale={0.32} speed={0.35} onReady={() => setSceneReady(true)} className="scene-bg shanshui-title" />
      <div className="title-block">
        <span className="title-hanzi" aria-hidden="true">蠱真人</span>
        <h1 className="game-title">Cổ Chân Nhân</h1>
        <p className="subtitle">Nhân giả, vạn vật chi linh. Cổ giả, thiên địa chi tinh.</p>
      </div>
      <button className="btn btn-primary btn-lg" onClick={onStart}>Bắt đầu tu hành</button>
      <p className="hint">Game idle · chơi trên web và điện thoại</p>
    </div>
  );
}
