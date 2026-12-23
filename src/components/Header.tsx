import type { AppView } from '../types/game';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onStartGame: () => void;
}

export function Header({ currentView, onNavigate, onStartGame }: HeaderProps) {
  return (
    <header className="w-full border-b border-sky-200/70 bg-white/85 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1260px] items-center justify-between gap-8 px-4 sm:px-6 py-4">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('TITLE_MENU')}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Santa Word Sling
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('TITLE_MENU')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 ${
              currentView === 'TITLE_MENU' ? 'text-rose-700 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            听单词
          </button>
          <button
            type="button"
            onClick={() => onNavigate('LEADERBOARD')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 ${
              currentView === 'LEADERBOARD' ? 'text-rose-700 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            排行榜
          </button>
          <button
            type="button"
            onClick={() => onNavigate('GUIDE')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 ${
              currentView === 'GUIDE' ? 'text-rose-700 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            老师指南
          </button>
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartGame}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white shadow-xs hover:bg-rose-700 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            开始游戏
          </button>
        </div>
      </div>
    </header>
  );
}
