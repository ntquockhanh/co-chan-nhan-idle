import titleArt from "../assets/art/nen-tieu-de.jpg";

export default function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="screen title-screen">
      {/* MD-TD v2: Thanh Mao Sơn đêm mưa xuân, dải đèn sơn trại dọc sườn núi (ch. 1); thuỷ mặc tả ý, mực chủ đạo */}
      <img className="scene-bg" src={titleArt} alt="" aria-hidden="true" style={{ objectPosition: "28% 50%" }} />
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
