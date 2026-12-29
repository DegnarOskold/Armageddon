import React, { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { audioEngine } from './audio/audioEngine';
import { MainMenu } from './components/MainMenu';
import { RulesScreen } from './components/RulesScreen';
import { TutorialHub } from './components/TutorialHub';
import { TopHud } from './components/TopHud';
import { TutorialOverlay } from './components/TutorialOverlay';
import { BoardMap } from './components/BoardMap';
import { BottomDock } from './components/BottomDock';
import { StrategyModal } from './components/StrategyModal';
import { BuildDrawer } from './components/BuildDrawer';
import { SpecialCardTray } from './components/SpecialCardTray';
import { AiReplayBanner } from './components/AiReplayBanner';
import { BattleLogModal } from './components/BattleLogModal';
import { VictoryModal } from './components/VictoryModal';
import { AudioControlsModal } from './components/AudioControlsModal';

export const App: React.FC = () => {
  const { screen, codexOpen, setScreen, setCodexOpen } = useGameStore();

  // Unlock iOS Safari Web Audio cleanly on first user interaction anywhere in the app
  useEffect(() => {
    const unlockOnce = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
    };
  }, []);

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#0d1117] text-slate-100 flex flex-col">
      {screen === 'menu' && <MainMenu />}

      {screen === 'rules' && <RulesScreen mode="screen" onClose={() => setScreen('menu')} />}

      {screen === 'tutorials' && <TutorialHub />}

      {screen === 'game' && (
        <div className="h-full w-full flex flex-col overflow-hidden">
          <TopHud />
          <TutorialOverlay />
          <BoardMap />
          <AiReplayBanner />
          <BottomDock />

          <StrategyModal />
          <BuildDrawer />
          <SpecialCardTray />
          <BattleLogModal />
          <VictoryModal />
          {codexOpen && <RulesScreen mode="modal" onClose={() => setCodexOpen(false)} />}
        </div>
      )}

      {/* Global Audio & 8 Martial Soundtracks Modal (accessible from Menu & In-Game HUD) */}
      <AudioControlsModal />
    </div>
  );
};

export default App;
