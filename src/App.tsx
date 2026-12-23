import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { LeaderboardView } from './components/LeaderboardView';
import { RoundSummary } from './components/RoundSummary';
import { SlingshotGame } from './components/SlingshotGame';
import { TeacherGuide } from './components/TeacherGuide';
import { TitleScreen } from './components/TitleScreen';
import { audioEngine } from './lib/audio';
import {
  clearLeaderboard,
  loadLeaderboard,
  loadPreferences,
  saveLeaderboardEntry,
  savePreferences,
} from './lib/storage';
import type {
  AppView,
  GameMode,
  LeaderboardEntry,
  RoundResult,
} from './types/game';

export default function App() {
  const initialPrefs = loadPreferences();
  const [view, setView] = useState<AppView>('TITLE_MENU');
  const [selectedMode, setSelectedMode] = useState<GameMode>('combined');
  const [activeMode, setActiveMode] = useState<GameMode>('combined');
  const [roundNonce, setRoundNonce] = useState(0);
  const [playerName, setPlayerName] = useState(initialPrefs.lastPlayerName);
  const [musicEnabled, setMusicEnabled] = useState(initialPrefs.musicEnabled);
  const [showWordHint, setShowWordHint] = useState(initialPrefs.showWordHint);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboard()
  );

  // Persist user preferences cleanly
  useEffect(() => {
    savePreferences({
      musicEnabled,
      sfxEnabled: true,
      showWordHint,
      lastPlayerName: playerName,
    });
  }, [musicEnabled, showWordHint, playerName]);

  // Keep Web Audio music engine synced with user toggle
  useEffect(() => {
    audioEngine.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  useEffect(() => {
    return () => {
      audioEngine.stopMusic();
    };
  }, []);

  const handleToggleMusic = () => {
    audioEngine.unlock();
    const next = !musicEnabled;
    setMusicEnabled(next);
    if (next) {
      audioEngine.startMusic();
    } else {
      audioEngine.stopMusic();
    }
  };

  const handleStartGame = (mode?: GameMode) => {
    const chosen = mode ?? selectedMode;
    setSelectedMode(chosen);
    setActiveMode(chosen);
    setRoundNonce((n) => n + 1);
    audioEngine.unlock();
    if (musicEnabled) {
      audioEngine.startMusic();
    }
    setView('PLAYING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRoundComplete = (result: RoundResult) => {
    setRoundResult(result);
    setView('ROUND_SUMMARY');
  };

  const handleSaveScore = (name: string) => {
    if (!roundResult) return;
    setPlayerName(name);
    const updated = saveLeaderboardEntry({
      playerName: name,
      mode: roundResult.mode,
      score: roundResult.score,
      correctHits: roundResult.correctHits,
      totalShots: roundResult.totalShots,
      readsCompleted: roundResult.readsCompleted,
      bestStreak: roundResult.bestStreak,
      playedAt: roundResult.playedAt,
    });
    setLeaderboard(updated);
  };

  const handleClearLeaderboard = () => {
    setLeaderboard(clearLeaderboard());
  };

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#eaf4fb] text-slate-900">
      <Header
        currentView={view}
        onNavigate={handleNavigate}
        onStartGame={() => handleStartGame(selectedMode)}
      />

      {/* Mobile compact navigation links (only visible below md) */}
      <nav
        aria-label="页面导航"
        className="md:hidden flex items-center justify-center gap-6 py-2.5 text-sm font-bold text-slate-600 bg-white/60 border-b border-sky-200/60"
      >
        <button
          type="button"
          onClick={() => handleNavigate('TITLE_MENU')}
          className={view === 'TITLE_MENU' ? 'text-rose-700' : ''}
        >
          听单词
        </button>
        <button
          type="button"
          onClick={() => handleNavigate('LEADERBOARD')}
          className={view === 'LEADERBOARD' ? 'text-rose-700' : ''}
        >
          排行榜
        </button>
        <button
          type="button"
          onClick={() => handleNavigate('GUIDE')}
          className={view === 'GUIDE' ? 'text-rose-700' : ''}
        >
          老师指南
        </button>
      </nav>

      <div className="flex-1">
        {view === 'TITLE_MENU' && (
          <TitleScreen
            selectedMode={selectedMode}
            playerName={playerName}
            musicEnabled={musicEnabled}
            onSelectMode={setSelectedMode}
            onPlayerNameChange={setPlayerName}
            onToggleMusic={handleToggleMusic}
            onStartGame={handleStartGame}
          />
        )}

        {view === 'PLAYING' && (
          <div className="pt-4">
            <SlingshotGame
              key={`${activeMode}_${roundNonce}`}
              mode={activeMode}
              playerName={playerName}
              musicEnabled={musicEnabled}
              showWordHint={showWordHint}
              onToggleMusic={handleToggleMusic}
              onToggleWordHint={() => setShowWordHint((v) => !v)}
              onExit={() => handleNavigate('TITLE_MENU')}
              onRoundComplete={handleRoundComplete}
            />
          </div>
        )}

        {view === 'ROUND_SUMMARY' && roundResult && (
          <RoundSummary
            result={roundResult}
            onSaveScore={handleSaveScore}
            onPlayAgain={handleStartGame}
            onViewLeaderboard={() => handleNavigate('LEADERBOARD')}
          />
        )}

        {view === 'LEADERBOARD' && (
          <LeaderboardView
            entries={leaderboard}
            onClear={handleClearLeaderboard}
            onStartGame={() => handleStartGame(selectedMode)}
          />
        )}

        {view === 'GUIDE' && (
          <TeacherGuide onStartGroup={(mode) => handleStartGame(mode)} />
        )}
      </div>

      <footer className="mt-auto border-t border-sky-200/70 bg-white/60 py-4 text-center text-xs font-medium text-slate-500">
        Santa Word Sling <span aria-hidden="true">·</span> 圣诞英语单词课堂互动游戏
        <span aria-hidden="true"> · </span>
        Christmas gift / candle / tree / cake
      </footer>
    </div>
  );
}
