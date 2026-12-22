import { useEffect, useState } from "react";
import { game, startNewGame, wasReset } from "./game/gameStore";
import { useStore } from "./game/store";
import type { Aptitude, Gender } from "./game/types";
import { START_REGION, type RegionId } from "./data/regions";
import TitleScreen from "./screens/TitleScreen";
import CreateCharacter from "./screens/CreateCharacter";
import Awakening from "./screens/Awakening";
import RegionSelect from "./screens/RegionSelect";
import MainScreen from "./screens/MainScreen";
import PixelFxShowcase from "./screens/PixelFxShowcase";
import BgmPlayer from "./screens/BgmPlayer";
import AnnouncementDock from "./screens/AnnouncementDock";
import { useVeil } from "./screens/Veil";
import { DEBUG_ENABLED } from "./debug/debugState";
import { clearSave } from "./game/save";

// thứ tự: tạo nhân vật → chọn nơi xuất phát → lễ khai khiếu → vào game (bản mệnh Cổ nhận ở Kho gia tộc)
type Step = "title" | "create" | "region" | "awaken";

export interface Draft {
  name: string;
  gender: Gender;
  aptitude?: Aptitude;
  regionId?: RegionId;
  factionId?: string;
}

/** Tạm cho test: xoá save rồi tải lại để chơi từ đầu. Lệnh xoá gắn cả vào lúc rời trang, đăng ký sau cùng
 *  nên chạy sau lệnh lưu khi rời trang của MainScreen (không thì save bị ghi lại). */
function restart() {
  window.addEventListener("pagehide", clearSave);
  document.addEventListener("visibilitychange", clearSave);
  clearSave();
  location.reload();
}

export default function App() {
  const state = useStore(game);
  const [step, setStep] = useState<Step>("title");
  const [draft, setDraft] = useState<Draft>({ name: "", gender: "nam" });
  const [fxOpen, setFxOpen] = useState(() => new URLSearchParams(location.search).has("fx"));
  const { veiled, node: veil } = useVeil();
  // mọi lần chuyển bước đi qua màn loading để không khựng
  const go = (s: Step) => veiled(() => setStep(s));

  useEffect(() => {
    const onOpenFx = () => setFxOpen(true);
    window.addEventListener("ccn:open-fx", onOpenFx);
    return () => window.removeEventListener("ccn:open-fx", onOpenFx);
  }, []);

  const closeFx = () => {
    setFxOpen(false);
    const url = new URL(location.href);
    if (url.searchParams.has("fx")) {
      url.searchParams.delete("fx");
      history.replaceState(null, "", url.toString());
    }
  };

  if (fxOpen) return <PixelFxShowcase onBack={closeFx} />;

  return <>{screen()}{veil}<AnnouncementDock /><BgmPlayer />{DEBUG_ENABLED && <button className="dbg-fab dbg-reset" onClick={restart}>Xoá save</button>}</>;

  function screen() {
    if (state.character && state.progress) return <MainScreen />;

    switch (step) {
      case "title":
        return <TitleScreen reset={wasReset} onStart={() => go("create")} />;
      case "create":
        return (
          <CreateCharacter
            initial={draft}
            onBack={() => go("title")}
            onNext={(name, gender) => { setDraft((d) => ({ ...d, name, gender })); go("region"); }}
          />
        );
      case "region":
        return (
          <RegionSelect
            onBack={() => go("create")}
            onConfirm={(factionId) => {
              setDraft((d) => ({ ...d, regionId: START_REGION, factionId }));
              go("awaken");
            }}
          />
        );
      case "awaken":
        return (
          <Awakening
            name={draft.name}
            gender={draft.gender}
            aptitude={draft.aptitude}
            onRolled={(aptitude) => setDraft((d) => ({ ...d, aptitude }))}
            onNext={() => veiled(() =>
              startNewGame({
                name: draft.name,
                gender: draft.gender,
                aptitude: draft.aptitude!,
                regionId: draft.regionId!,
                factionId: draft.factionId!,
                createdAt: Date.now(),
              }))
            }
          />
        );
    }
  }
}
