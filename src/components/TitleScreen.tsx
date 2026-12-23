import { useState } from 'react';
import { Music, Play, Volume2, VolumeX } from 'lucide-react';
import {
  ASSETS,
  GROUP_1_WORDS,
  GROUP_2_WORDS,
} from '../data/words';
import { speakEnglish } from '../lib/audio';
import type { GameMode } from '../types/game';
import { WordCard } from './WordCard';

interface TitleScreenProps {
  selectedMode: GameMode;
  playerName: string;
  musicEnabled: boolean;
  onSelectMode: (mode: GameMode) => void;
  onPlayerNameChange: (name: string) => void;
  onToggleMusic: () => void;
  onStartGame: (mode?: GameMode) => void;
}

export function TitleScreen({
  selectedMode,
  playerName,
  musicEnabled,
  onSelectMode,
  onPlayerNameChange,
  onToggleMusic,
  onStartGame,
}: TitleScreenProps) {
  const [listeningAll, setListeningAll] = useState(false);

  const handleListenAll = async () => {
    if (listeningAll) return;
    setListeningAll(true);
    const list = [...GROUP_1_WORDS, ...GROUP_2_WORDS];
    for (const w of list) {
      await speakEnglish(w.cue, 0.82);
      await new Promise((r) => window.setTimeout(r, 260));
      await speakEnglish(w.fullPhrase, 0.84);
      await new Promise((r) => window.setTimeout(r, 380));
    }
    setListeningAll(false);
  };

  return (
    <main className="mx-auto w-full max-w-[1260px] px-4 sm:px-6 py-7 sm:py-9 space-y-8">
      {/* Storybook Hero Banner */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-white bg-sky-100 shadow-lg">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${ASSETS.background})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-white/92 via-white/82 to-white/35"
          aria-hidden="true"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center p-6 sm:p-10">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-sm font-bold text-emerald-800 tracking-wide">
              低年级圣诞英语课堂互动游戏 · 听音 · 瞄准 · 跟读
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-slate-900 max-w-2xl">
              帮圣诞老人弹弓撞击正确的圣诞宝贝！
            </h1>
            <p className="text-base sm:text-lg font-medium text-slate-700 max-w-xl leading-relaxed">
              一局共 1 分钟：先闯<strong>第一组（gift & candle）</strong>，完成或过半自动进入<strong>第二组（tree & cake）</strong>，撞击后大声跟读完整短语！
            </p>

            {/* Student name + Primary Start + Music Toggle */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center rounded-2xl bg-white border border-slate-200 px-3.5 py-2 shadow-xs sm:w-56">
                <label htmlFor="player-name-input" className="sr-only">
                  输入小朋友名字
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={16}
                  value={playerName}
                  onChange={(e) => onPlayerNameChange(e.target.value)}
                  placeholder="输入小朋友名字（可选）"
                  className="w-full bg-transparent text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => onStartGame(selectedMode)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-7 py-3 text-base font-bold text-white shadow-sm hover:bg-rose-700 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-current" />
                开始闯关
              </button>

              <button
                type="button"
                onClick={onToggleMusic}
                className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                  musicEnabled
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {musicEnabled ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                {musicEnabled ? '背景音乐已开' : '开启背景音乐'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <div className="animate-gentle-float relative flex h-44 w-44 sm:h-56 sm:w-56 items-center justify-center rounded-full bg-white/85 border-4 border-white shadow-md p-4">
              <img
                src={ASSETS.santa}
                alt="可爱的圣诞老人"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Unified 1-Minute Challenge Flow Overview */}
      <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-slate-900">一分钟闯关流程</h2>
          <span className="text-sm font-medium text-slate-500">第一组和第二组合在一起 · 总计 60 秒</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-4">
            <span className="text-xs font-bold text-rose-700">阶段 1 · 前半程</span>
            <p className="mt-1 font-display text-lg font-bold text-slate-900">第一组：gift & candle</p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              听音撞击礼物与蜡烛，每次跟读完整短语
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-4">
            <span className="text-xs font-bold text-emerald-700">阶段 2 · 后半程</span>
            <p className="mt-1 font-display text-lg font-bold text-slate-900">第二组：tree & cake</p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              完成第一组或倒计时至 0:30 自动无缝切换
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/70 border border-amber-100 p-4">
            <span className="text-xs font-bold text-amber-700">阶段 3 · 剩余时间</span>
            <p className="mt-1 font-display text-lg font-bold text-slate-900">四词同台冲刺</p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              两组合均通关后，4 个单词同台冲刺高分
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs font-semibold text-slate-500">
          <span>
            当前模式：
            <strong className="text-slate-800 ml-1">
              {selectedMode === 'combined'
                ? '一分钟完整挑战（第一组 + 第二组）'
                : selectedMode === 'group1'
                ? '单练第一组'
                : selectedMode === 'group2'
                ? '单练第二组'
                : '四词同台'}
            </strong>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectMode('combined')}
              className={`cursor-pointer hover:underline ${selectedMode === 'combined' ? 'text-rose-700 font-bold' : ''}`}
            >
              完整一分钟
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onSelectMode('group1')}
              className={`cursor-pointer hover:underline ${selectedMode === 'group1' ? 'text-rose-700 font-bold' : ''}`}
            >
              单练第一组
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onSelectMode('group2')}
              className={`cursor-pointer hover:underline ${selectedMode === 'group2' ? 'text-rose-700 font-bold' : ''}`}
            >
              单练第二组
            </button>
          </div>
        </div>
      </section>

      {/* Warm-up Listen First Shelf ("先听 gift, candle, tree, cake") */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/80 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              第一步：先听单词热身
            </h2>
            <p className="text-sm font-medium text-slate-600 mt-0.5">
              点击任意卡片听发音，跟读两遍后再进入弹弓挑战！
            </p>
          </div>

          <button
            type="button"
            onClick={handleListenAll}
            disabled={listeningAll}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-xs hover:bg-slate-50 disabled:opacity-60 transition cursor-pointer whitespace-nowrap"
          >
            <Volume2 className={`h-4 w-4 text-rose-600 ${listeningAll ? 'animate-pulse' : ''}`} />
            {listeningAll ? '正在依次朗读…' : '依次听全部 4 个单词'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Group 1 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">
                第一组 <span className="text-slate-400 font-normal">· gift & candle</span>
              </h3>
              <button
                type="button"
                onClick={() => onStartGame('group1')}
                className="text-sm font-bold text-rose-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                直接玩第一组 →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {GROUP_1_WORDS.map((word) => (
                <WordCard key={word.id} word={word} />
              ))}
            </div>
          </div>

          {/* Group 2 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">
                第二组 <span className="text-slate-400 font-normal">· tree & cake</span>
              </h3>
              <button
                type="button"
                onClick={() => onStartGame('group2')}
                className="text-sm font-bold text-emerald-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                直接玩第二组 →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {GROUP_2_WORDS.map((word) => (
                <WordCard key={word.id} word={word} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
