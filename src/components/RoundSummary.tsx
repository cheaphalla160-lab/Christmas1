import { useState } from 'react';
import { Trophy, RotateCcw, ArrowRight, CheckCircle2 } from 'lucide-react';
import { GAME_MODES, VOCAB_WORDS } from '../data/words';
import type { GameMode, RoundResult } from '../types/game';
import { WordCard } from './WordCard';

interface RoundSummaryProps {
  result: RoundResult;
  onSaveScore: (name: string) => void;
  onPlayAgain: (mode: GameMode) => void;
  onViewLeaderboard: () => void;
}

export function RoundSummary({
  result,
  onSaveScore,
  onPlayAgain,
  onViewLeaderboard,
}: RoundSummaryProps) {
  const [nameInput, setNameInput] = useState(result.playerName);
  const [saved, setSaved] = useState(false);

  const modeCfg = GAME_MODES[result.mode];
  const nextMode: GameMode = 'combined';
  const nextLabel =
    result.mode === 'combined' ? '再来一局（1 分钟挑战）' : '进入完整一分钟挑战';

  const accuracy =
    result.totalShots > 0
      ? Math.round((result.correctHits / result.totalShots) * 100)
      : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (saved) return;
    onSaveScore(nameInput.trim() || '圣诞小勇士');
    setSaved(true);
  };

  return (
    <main className="mx-auto w-full max-w-[920px] px-4 sm:px-6 py-8">
      <div className="rounded-[2rem] bg-white border border-slate-200 shadow-lg p-6 sm:p-10 space-y-7">
        {/* Header */}
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-emerald-700">
            {modeCfg.title} · 挑战完成
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900">
            得分 {result.score} 分！
          </h1>
          <p className="text-base font-medium text-slate-600">
            命中 {result.correctHits} 次 <span aria-hidden="true">·</span> 跟读 {result.readsCompleted} 次{' '}
            <span aria-hidden="true">·</span> 最高连胜 x{result.bestStreak}{' '}
            <span aria-hidden="true">·</span> 命中率 {accuracy}%
          </p>
        </div>

        {/* Save to classroom leaderboard */}
        <form
          onSubmit={handleSave}
          className="mx-auto max-w-md flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-2xl bg-sky-50 border border-sky-200/80 p-3.5"
        >
          <input
            type="text"
            maxLength={16}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            disabled={saved}
            placeholder="输入小朋友名字记录榜首"
            className="flex-1 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-400 disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={saved}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:bg-emerald-600 transition cursor-pointer whitespace-nowrap"
          >
            {saved ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                已上榜！
              </>
            ) : (
              <>
                <Trophy className="h-4 w-4" />
                保存成绩
              </>
            )}
          </button>
        </form>

        {/* Word review shelf */}
        <div className="space-y-3 border-t border-slate-100 pt-6">
          <h2 className="font-display text-xl font-bold text-slate-900 text-center">
            再点击复习本组圣诞单词
          </h2>
          <div className={`grid gap-4 ${modeCfg.wordIds.length === 2 ? 'grid-cols-2 max-w-md mx-auto' : 'grid-cols-2 sm:grid-cols-4'}`}>
            {modeCfg.wordIds.map((wid) => (
              <div key={wid} className="space-y-1">
                <WordCard word={VOCAB_WORDS[wid]} compact />
                <p className="text-center text-xs font-semibold text-slate-500 tabular-nums">
                  本局撞中 {result.wordHits[wid] || 0} 次
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onPlayAgain(nextMode)}
            className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-6 py-3 text-base font-bold text-white hover:bg-rose-700 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="h-5 w-5" />
            {nextLabel}
          </button>
          <button
            type="button"
            onClick={() => onPlayAgain(result.mode)}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-base font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            再玩一次
          </button>
          <button
            type="button"
            onClick={onViewLeaderboard}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-base font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 text-amber-600" />
            查看排行榜
          </button>
        </div>
      </div>
    </main>
  );
}
