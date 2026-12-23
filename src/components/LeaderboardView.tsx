import { useState } from 'react';
import { Trash2, Trophy } from 'lucide-react';
import { GAME_MODES } from '../data/words';
import type { GameMode, LeaderboardEntry } from '../types/game';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  onClear: () => void;
  onStartGame: () => void;
}

type FilterKey = 'all' | GameMode;

export function LeaderboardView({
  entries,
  onClear,
  onStartGame,
}: LeaderboardViewProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered =
    filter === 'all' ? entries : entries.filter((e) => e.mode === filter);

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return `${d.getMonth() + 1}/${d.getDate()} ${d
        .getHours()
        .toString()
        .padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1000px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            班级圣诞排行榜
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            成绩保存在当前设备浏览器中，方便课堂轮流挑战记录高分。
          </p>
        </div>

        {/* Mode filter segmented control */}
        <div className="flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
          {([
            ['all', '全部'],
            ['combined', '一分钟挑战'],
            ['group1', '第一组'],
            ['group2', '第二组'],
          ] as Array<[FilterKey, string]>).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                filter === key
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Leaderboard table or honest empty state */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-800">
              还没有小朋友上榜哦
            </h2>
            <p className="text-sm font-medium text-slate-500 max-w-sm mx-auto">
              快来玩一局圣诞老人弹弓游戏，保存成绩成为今天的第一个单词小冠军！
            </p>
            <button
              type="button"
              onClick={onStartGame}
              className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-700 transition cursor-pointer"
            >
              立即开始挑战
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-500">
                  <th className="py-3.5 pl-5 pr-3">名次</th>
                  <th className="py-3.5 px-3">小选手</th>
                  <th className="py-3.5 px-3">挑战组别</th>
                  <th className="py-3.5 px-3 text-right">得分</th>
                  <th className="py-3.5 px-3 text-right">命中 / 跟读</th>
                  <th className="py-3.5 px-3 text-right">连胜</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((entry, idx) => (
                  <tr key={entry.id} className="hover:bg-sky-50/40 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 font-display font-bold tabular-nums text-slate-700">
                      {idx === 0 ? '第 1 名' : idx === 1 ? '第 2 名' : idx === 2 ? '第 3 名' : `${idx + 1}`}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-900">
                      {entry.playerName}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 font-medium">
                      {GAME_MODES[entry.mode]?.shortTitle ?? entry.mode}
                    </td>
                    <td className="py-3.5 px-3 text-right font-display text-lg font-bold text-emerald-700 tabular-nums">
                      {entry.score}
                    </td>
                    <td className="py-3.5 px-3 text-right text-slate-600 tabular-nums">
                      {entry.correctHits} / {entry.readsCompleted}
                    </td>
                    <td className="py-3.5 px-3 text-right text-amber-700 font-bold tabular-nums">
                      x{entry.bestStreak}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(entry.playedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inline teacher reset confirmation */}
      {entries.length > 0 && (
        <div className="flex items-center justify-end gap-3 text-xs">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-rose-700 font-semibold cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空本班记录
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5">
              <span className="text-rose-800 font-bold">确定清空全部排行吗？</span>
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setConfirmClear(false);
                }}
                className="font-bold text-rose-700 hover:underline cursor-pointer"
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="font-semibold text-slate-600 hover:underline cursor-pointer"
              >
                取消
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
