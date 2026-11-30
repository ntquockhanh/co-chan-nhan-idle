import { useState } from "react";
import { game, startNewGame } from "./game/gameStore";
import { useStore } from "./game/store";
import type { Aptitude, Gender } from "./game/types";
import type { RegionId } from "./data/regions";
import TitleScreen from "./screens/TitleScreen";
import CreateCharacter from "./screens/CreateCharacter";
import Awakening from "./screens/Awakening";
import RegionSelect from "./screens/RegionSelect";
import MainScreen from "./screens/MainScreen";
import Academy from "./screens/Academy";

// thứ tự: tạo nhân vật → chọn nơi xuất phát → lễ khai khiếu → học đường (nhận Cổ chiến đấu)
type Step = "title" | "create" | "region" | "awaken" | "academy";

export interface Draft {
  name: string;
  gender: Gender;
  aptitude?: Aptitude;
  regionId?: RegionId;
  factionId?: string;
}

export default function App() {
  const state = useStore(game);
  const [step, setStep] = useState<Step>("title");
  const [draft, setDraft] = useState<Draft>({ name: "", gender: "nam" });

  if (state.character && state.progress) return <MainScreen />;

  switch (step) {
    case "title":
      return <TitleScreen onStart={() => setStep("create")} />;
    case "create":
      return (
        <CreateCharacter
          initial={draft}
          onBack={() => setStep("title")}
          onNext={(name, gender) => { setDraft((d) => ({ ...d, name, gender })); setStep("region"); }}
        />
      );
    case "region":
      return (
        <RegionSelect
          onConfirm={(regionId: RegionId, factionId: string) => {
            setDraft((d) => ({ ...d, regionId, factionId }));
            setStep(draft.aptitude ? "academy" : "awaken");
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
          onNext={() => setStep("academy")}
        />
      );
    case "academy":
      return (
        <Academy
          factionId={draft.factionId!}
          onBack={() => setStep("region")}
          onConfirm={(guId) =>
            startNewGame({
              name: draft.name,
              gender: draft.gender,
              aptitude: draft.aptitude!,
              regionId: draft.regionId!,
              factionId: draft.factionId!,
              createdAt: Date.now(),
            }, guId)
          }
        />
      );
  }
}
