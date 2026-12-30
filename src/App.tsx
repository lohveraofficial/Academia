import { useState } from 'react';
import { CommandCenterView } from './components/CommandCenterView';
import { ItSprintView } from './components/ItSprintView';
import { LanguagesLabView } from './components/LanguagesLabView';
import { MathsArenaView } from './components/MathsArenaView';
import { MistakeVaultView } from './components/MistakeVaultView';
import { ScienceSstView } from './components/ScienceSstView';
import { Sidebar } from './components/Sidebar';
import { AcademiaProvider } from './store/useAcademiaStore';
import type { NextDrillTarget, TabId } from './types/academia';

interface RouteIntent {
  itemId?: string | null;
  discipline?: string | null;
  language?: 'English' | 'Hindi' | null;
  nonce: number;
}

function AcademiaShell() {
  const [activeTab, setActiveTab] = useState<TabId>('command');
  const [intent, setIntent] = useState<RouteIntent>({ nonce: 0 });

  const handleNavigateTab = (
    tab: TabId,
    options?: { itemId?: string; discipline?: string; language?: 'English' | 'Hindi' }
  ) => {
    setActiveTab(tab);
    setIntent({
      itemId: options?.itemId ?? null,
      discipline: options?.discipline ?? null,
      language: options?.language ?? null,
      nonce: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNextDrill = (target: NextDrillTarget) => {
    handleNavigateTab(target.tab, {
      itemId: target.itemId,
      language:
        target.subject === 'English' || target.subject === 'Hindi'
          ? target.subject
          : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#162447] flex flex-col lg:flex-row">
      <Sidebar activeTab={activeTab} onSelectTab={(tab) => handleNavigateTab(tab)} />

      <main className="flex-1 min-w-0 px-4 pt-6 pb-24 sm:px-8 sm:pt-8 lg:px-12 lg:py-10">
        <div className="max-w-[1040px] mx-auto">
          {activeTab === 'command' && (
            <CommandCenterView
              onNavigateTab={handleNavigateTab}
              onStartNextDrill={handleStartNextDrill}
            />
          )}
          {activeTab === 'science-sst' && (
            <ScienceSstView
              key={`sci-${intent.nonce}`}
              initialItemId={intent.itemId}
              initialDiscipline={intent.discipline}
            />
          )}
          {activeTab === 'maths' && (
            <MathsArenaView key={`math-${intent.nonce}`} initialItemId={intent.itemId} />
          )}
          {activeTab === 'languages' && (
            <LanguagesLabView
              key={`lang-${intent.nonce}`}
              initialLanguage={intent.language}
              initialItemId={intent.itemId}
            />
          )}
          {activeTab === 'it' && (
            <ItSprintView key={`it-${intent.nonce}`} initialItemId={intent.itemId} />
          )}
          {activeTab === 'vault' && <MistakeVaultView />}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AcademiaProvider>
      <AcademiaShell />
    </AcademiaProvider>
  );
}
