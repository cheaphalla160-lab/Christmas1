import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff, Volume2, ArrowRight, RotateCcw } from 'lucide-react';
import { VOCAB_WORDS } from '../data/words';
import {
  isSpeechRecognitionSupported,
  listenAndMatchWord,
  speakEnglish,
  audioEngine,
} from '../lib/audio';
import type { HitWordEvent } from '../types/game';

interface FollowAlongModalProps {
  event: HitWordEvent;
  onContinue: (completedReadBonus: boolean) => void;
}

export function FollowAlongModal({ event, onContinue }: FollowAlongModalProps) {
  const hitWord = VOCAB_WORDS[event.wordId];
  const targetWord = VOCAB_WORDS[event.targetWordId];

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micStatus, setMicStatus] = useState<'idle' | 'matched' | 'retry' | 'unsupported'>('idle');
  const [micMessage, setMicMessage] = useState<string>('');
  const [micTranscript, setMicTranscript] = useState<string>('');
  const stopListenRef = useRef<(() => void) | null>(null);
  const speechSupported = isSpeechRecognitionSupported();

  // Auto-read the full phrase ("Christmas gift", etc.) as soon as the student hits it!
  useEffect(() => {
    let active = true;
    const playPhrase = async () => {
      setIsSpeaking(true);
      await speakEnglish(hitWord.fullPhrase, 0.84);
      if (active) setIsSpeaking(false);
    };
    const t = window.setTimeout(playPhrase, 120);
    return () => {
      active = false;
      window.clearTimeout(t);
      stopListenRef.current?.();
    };
  }, [hitWord.fullPhrase]);

  const handleReplay = async () => {
    setIsSpeaking(true);
    await speakEnglish(hitWord.fullPhrase, 0.82);
    setIsSpeaking(false);
  };

  const handleReplayTarget = async () => {
    setIsSpeaking(true);
    await speakEnglish(targetWord.cue, 0.84);
    setIsSpeaking(false);
  };

  const handleMicPractice = async () => {
    if (isListening) {
      stopListenRef.current?.();
      setIsListening(false);
      return;
    }
    setIsListening(true);
    setMicStatus('idle');
    setMicMessage('请大声读出：' + hitWord.fullPhrase);
    setMicTranscript('');

    const { promise, stop } = listenAndMatchWord(hitWord.cue);
    stopListenRef.current = stop;
    const res = await promise;
    setIsListening(false);
    stopListenRef.current = null;

    if (!res.supported) {
      setMicStatus('unsupported');
      setMicMessage(res.error || '当前设备不支持语音识别，点击下方按钮即可继续！');
      return;
    }

    if (res.transcript) {
      setMicTranscript(res.transcript);
    }

    if (res.matched) {
      setMicStatus('matched');
      setMicMessage('太棒啦！发音非常清楚，额外奖励 +30 分！');
      audioEngine.playBonus();
    } else {
      setMicStatus('retry');
      setMicMessage(res.error || '再大声试试看，或者直接点击下方按钮继续！');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="follow-along-title"
    >
      <div className="animate-gentle-pop w-full max-w-lg rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200/80 text-center">
        {/* Top outcome line — clean unboxed typography */}
        <p
          className={`text-sm font-bold tracking-wide mb-2 ${
            event.isCorrect ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {event.isCorrect ? (
            <>
              命中目标! +{event.pointsEarned} 分
              {event.firstShotBonus ? ' · 一击命中 +50' : ''}
              {event.streak > 1 ? ` · 连胜 x${event.streak}` : ''}
            </>
          ) : (
            <>
              哎呀，撞到了另一个宝贝！请先跟着读它再找{' '}
              <span className="font-display underline decoration-amber-400">
                {targetWord.cue}
              </span>
            </>
          )}
        </p>

        {/* Big crisp illustration */}
        <div
          className="mx-auto my-3 flex h-44 w-44 items-center justify-center rounded-3xl border border-slate-100 p-3"
          style={{ backgroundColor: hitWord.softBg }}
        >
          <img
            src={hitWord.imageUrl}
            alt={hitWord.fullPhrase}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain drop-shadow-sm"
          />
        </div>

        {/* Full phrase for mandatory repeat-after-me reading */}
        <h2
          id="follow-along-title"
          className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
        >
          {hitWord.fullPhrase}
        </h2>
        <p className="mt-1 text-base font-semibold text-slate-500">
          {hitWord.zhMeaning} <span aria-hidden="true">·</span>{' '}
          <span className="font-normal text-slate-400">{hitWord.phoneticHint}</span>
        </p>

        <p className="mt-3 text-sm font-bold text-rose-700 bg-rose-50 rounded-xl py-2 px-4 inline-block">
          请大声跟着读两遍：{hitWord.fullPhrase}!
        </p>

        {/* Audio & optional microphone feedback */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
          >
            <Volume2 className={`h-4 w-4 text-sky-600 ${isSpeaking ? 'animate-pulse' : ''}`} />
            再听一遍
          </button>

          {speechSupported && (
            <button
              type="button"
              onClick={handleMicPractice}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                isListening
                  ? 'border-rose-300 bg-rose-600 text-white'
                  : micStatus === 'matched'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4" />
                  停止听音
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-rose-600" />
                  跟读测一测
                </>
              )}
            </button>
          )}

          {!event.isCorrect && (
            <button
              type="button"
              onClick={handleReplayTarget}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              重听目标词
            </button>
          )}
        </div>

        {micMessage && (
          <div
            className={`mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              micStatus === 'matched'
                ? 'bg-emerald-50 text-emerald-800'
                : micStatus === 'retry' || micStatus === 'unsupported'
                ? 'bg-amber-50 text-amber-800'
                : 'bg-sky-50 text-sky-800'
            }`}
          >
            {micMessage}
            {micTranscript && (
              <span className="ml-1.5 text-slate-500">（听到：“{micTranscript}”）</span>
            )}
          </div>
        )}

        {/* Primary continue action */}
        <button
          type="button"
          onClick={() => onContinue(event.isCorrect)}
          className={`mt-5 w-full inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-bold text-white shadow-sm transition active:scale-[0.98] cursor-pointer ${
            event.isCorrect
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-rose-600 hover:bg-rose-700'
          }`}
        >
          {micStatus === 'matched' ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <ArrowRight className="h-5 w-5" />
          )}
          {event.isCorrect ? '我读好啦！继续下一题 (+30分)' : `我读好啦！再去找 ${targetWord.cue}`}
        </button>
      </div>
    </div>
  );
}
