import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { speakEnglish } from '../lib/audio';
import type { VocabWord } from '../types/game';

interface WordCardProps {
  word: VocabWord;
  onListen?: (word: VocabWord) => void;
  compact?: boolean;
}

export function WordCard({ word, onListen, compact = false }: WordCardProps) {
  const [speaking, setSpeaking] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleClick = async () => {
    setSpeaking(true);
    onListen?.(word);
    await speakEnglish(word.fullPhrase, 0.86);
    setSpeaking(false);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`group flex flex-col items-center text-center rounded-3xl bg-white border transition cursor-pointer hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${
        speaking ? 'border-rose-400 shadow-md' : 'border-slate-200/90 shadow-xs'
      } ${compact ? 'p-3.5' : 'p-5'}`}
    >
      <div
        className={`relative flex w-full items-center justify-center rounded-2xl overflow-hidden ${
          compact ? 'h-28 p-2' : 'h-36 sm:h-40 p-3'
        }`}
        style={{ backgroundColor: word.softBg }}
      >
        {!imgFailed ? (
          <img
            src={word.imageUrl}
            alt={word.fullPhrase}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <span
            className="font-display text-2xl font-bold"
            style={{ color: word.accentColor }}
          >
            {word.cue}
          </span>
        )}

        <span
          aria-hidden="true"
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-xs transition ${
            speaking ? 'text-rose-600 scale-110' : 'text-slate-500 group-hover:text-rose-600'
          }`}
        >
          <Volume2 className="h-4 w-4" />
        </span>
      </div>

      <h3
        className={`font-display font-bold tracking-tight text-slate-900 ${
          compact ? 'mt-2.5 text-lg' : 'mt-3.5 text-xl'
        }`}
      >
        {word.fullPhrase}
      </h3>
      <p className="mt-0.5 text-sm font-medium text-slate-500">
        {word.zhMeaning} <span aria-hidden="true">·</span> {word.cue}
      </p>
    </button>
  );
}
