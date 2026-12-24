import { useEffect, useState } from "react";
import { RULES } from "./data/config.js";
import { beginBossFight, chooseRelic, createRun, createTierRun, descend, drinkPotion, enterDoor, finishLevelUp, proceed, rerollDoors, takeRelic, trainStat } from "./game/run.js";
import CombatScreen from "./screens/CombatScreen.jsx";
import { BossIntroScreen, DoorScreen, EndScreen, LevelUpScreen, RewardScreen, RoomScreen, TierScreen } from "./screens/OtherScreens.jsx";
import TitleScreen from "./screens/TitleScreen.jsx";

const SAVE_KEY = "verdant-depths-save-v1";

function loadSave() {
  try {
    const run = JSON.parse(localStorage.getItem(SAVE_KEY));
    return run && { tier: 1, divingRods: RULES.divingRods, trained: {}, trainingTier: null, cellarTier: null, levelUp: null, ...run }; // saves from before Tier 2 have no tier; before Divining Rods, none; before the Training Room, none; before the Dank Cellar, none; before the Level Up screen, no pending level
  } catch {
    return null;
  }
}

export default function App() {
  const [saved, setSaved] = useState(loadSave);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    try {
      if (saved) localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
      else localStorage.removeItem(SAVE_KEY);
    } catch {
      // Storage unavailable: the game still works, it just will not resume.
    }
  }, [saved]);

  const tier = playing && saved ? saved.tier : 1;
  useEffect(() => {
    document.body.dataset.tier = tier;
  }, [tier]);

  if (!playing || !saved) {
    return (
      <TitleScreen
        savedRun={saved}
        onContinue={() => setPlaying(true)}
        onStart={(name, classId) => {
          setSaved(createRun(name, classId));
          setPlaying(true);
        }}
        onDevStart={
          import.meta.env.DEV
            ? (name, classId, tier) => {
                setSaved(createTierRun(name, classId, tier));
                setPlaying(true);
              }
            : null
        }
      />
    );
  }

  // Updaters are computed once here (not inside setState) so random rolls happen exactly once.
  const go = (next) => setSaved(next);

  if (saved.screen === "combat") {
    return <CombatScreen key={`${saved.tier}-${saved.level}`} run={saved} onCommit={go} onProceed={() => go(proceed(saved))} />;
  }
  if (saved.screen === "doorways") return <DoorScreen run={saved} onEnter={(type) => go(enterDoor(saved, type))} onReroll={() => go(rerollDoors(saved))} />;
  if (saved.screen === "room") {
    return <RoomScreen run={saved} onDrink={(id) => go(drinkPotion(saved, id))} onTake={(id) => go(takeRelic(saved, id))} onTrain={(id) => go(trainStat(saved, id))} onProceed={() => go(proceed(saved))} />;
  }
  if (saved.screen === "bossintro") return <BossIntroScreen run={saved} onContinue={() => go(beginBossFight(saved))} />;
  if (saved.screen === "levelup") return <LevelUpScreen run={saved} onContinue={() => go(finishLevelUp(saved))} />;
  if (saved.screen === "reward") return <RewardScreen run={saved} onChoose={(id) => go(chooseRelic(saved, id))} />;
  if (saved.screen === "tierclear") return <TierScreen run={saved} onDescend={() => go(descend(saved))} />;
  return (
    <EndScreen
      run={saved}
      onHome={() => {
        setSaved(null);
        setPlaying(false);
      }}
    />
  );
}
