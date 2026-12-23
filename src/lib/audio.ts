// Synthesized cheerful Christmas background music (Web Audio API),
// kid-friendly game sound effects, Web Speech pronunciation, and optional speech recognition.

const NOTE_FREQ: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// Cheerful Jingle Bells music-box chorus melody (note, duration in beats)
const JINGLE_BELLS_MELODY: Array<[string | null, number, string | null]> = [
  ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G4'],
  ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G4'],
  ['E5', 1, 'C4'], ['G5', 1, null], ['C5', 1.5, 'E4'], ['D5', 0.5, null],
  ['E5', 4, 'C4'],
  ['F5', 1, 'F4'], ['F5', 1, null], ['F5', 1.5, 'A4'], ['F5', 0.5, null],
  ['F5', 1, 'C4'], ['E5', 1, null], ['E5', 1, 'G4'], ['E5', 0.5, null], ['E5', 0.5, null],
  ['E5', 1, 'D4'], ['D5', 1, null], ['D5', 1, 'G4'], ['E5', 1, null],
  ['D5', 2, 'G4'], ['G5', 2, 'B4'],
  ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G4'],
  ['E5', 1, 'C4'], ['E5', 1, null], ['E5', 2, 'G4'],
  ['E5', 1, 'C4'], ['G5', 1, null], ['C5', 1.5, 'E4'], ['D5', 0.5, null],
  ['E5', 4, 'C4'],
  ['F5', 1, 'F4'], ['F5', 1, null], ['F5', 1.5, 'A4'], ['F5', 0.5, null],
  ['F5', 1, 'C4'], ['E5', 1, null], ['E5', 1, 'G4'], ['E5', 0.5, null], ['E5', 0.5, null],
  ['G5', 1, 'G4'], ['G5', 1, null], ['F5', 1, 'D4'], ['D5', 1, null],
  ['C5', 4, 'C4'],
];

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicPlaying = false;
  private loopTimer: number | null = null;
  private stepIndex = 0;
  private beatMs = 250; // ~120 BPM eighth/quarter cozy bounce
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.14 : 0;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.28 : 0;
      this.sfxGain.connect(this.ctx.destination);

      // Prepare tiny noise buffer for soft sleigh-bell jingle texture
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.08);
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.14 : 0, this.ctx.currentTime, 0.08);
    }
    if (enabled && !this.musicPlaying) {
      this.startMusic();
    } else if (!enabled && this.musicPlaying) {
      this.stopMusic();
    }
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.28 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public startMusic() {
    if (!this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this.scheduleNextNote();
  }

  public stopMusic() {
    this.musicPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private scheduleNextNote() {
    if (!this.musicPlaying || !this.musicEnabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;

    const [note, beats, bass] = JINGLE_BELLS_MELODY[this.stepIndex];
    const durationSec = (beats * this.beatMs) / 1000;
    const now = ctx.currentTime + 0.02;

    if (note && NOTE_FREQ[note]) {
      // Glockenspiel / music-box tone
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(NOTE_FREQ[note], now);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(NOTE_FREQ[note] * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.18;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.42, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(durationSec * 1.15, 0.28));

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      env.connect(this.musicGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + Math.max(durationSec * 1.2, 0.32));
      overtone.stop(now + Math.max(durationSec * 1.2, 0.32));
    }

    if (bass && NOTE_FREQ[bass]) {
      const bassOsc = ctx.createOscillator();
      const bassEnv = ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(NOTE_FREQ[bass] * 0.5, now);

      bassEnv.gain.setValueAtTime(0.0001, now);
      bassEnv.gain.linearRampToValueAtTime(0.24, now + 0.02);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      bassOsc.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.6);

      // Gentle sleigh bell tap on beat accent
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 6500;
        const bellGain = ctx.createGain();
        bellGain.gain.setValueAtTime(0.11, now);
        bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        src.connect(filter);
        filter.connect(bellGain);
        bellGain.connect(this.musicGain);
        src.start(now);
      }
    }

    this.stepIndex = (this.stepIndex + 1) % JINGLE_BELLS_MELODY.length;
    this.loopTimer = window.setTimeout(() => this.scheduleNextNote(), beats * this.beatMs);
  }

  public playLaunch() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.24);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.55, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playBounce(intensity = 0.5) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.45, Math.max(0.1, intensity * 0.45));
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playCorrectHit() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.42, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playWrongHit() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    env.gain.setValueAtTime(0.32, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playBonus() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [659.25, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.32, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playTick() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playFanfare() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const seq: Array<[number, number, number]> = [
      [523.25, 0, 0.14],
      [659.25, 0.12, 0.14],
      [783.99, 0.24, 0.14],
      [1046.5, 0.36, 0.48],
    ];
    seq.forEach(([freq, offset, dur]) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.4, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }
}

export const audioEngine = new ChristmasAudioEngine();

// Clear English pronunciation via Web Speech API
export function speakEnglish(text: string, rate = 0.86): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      utter.pitch = 1.08;
      utter.volume = 1;

      const voices = synth.getVoices();
      const preferred =
        voices.find((v) => /Samantha|Google US English|Aria|Jenny|Karen|Zira/i.test(v.name) && v.lang.startsWith('en')) ||
        voices.find((v) => v.lang === 'en-US') ||
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) {
        utter.voice = preferred;
      }

      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      synth.speak(utter);
    } catch {
      resolve();
    }
  });
}

// Optional browser speech recognition check for classroom follow-along reading
export interface SpeechCheckResult {
  supported: boolean;
  transcript: string;
  matched: boolean;
  error?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listenAndMatchWord(expectedWord: string): {
  promise: Promise<SpeechCheckResult>;
  stop: () => void;
} {
  if (!isSpeechRecognitionSupported()) {
    return {
      promise: Promise.resolve({
        supported: false,
        transcript: '',
        matched: false,
        error: '当前浏览器暂不支持语音识别，直接点击“我读好啦”即可！',
      }),
      stop: () => {},
    };
  }

  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  const Rec = w.SpeechRecognition || w.webkitSpeechRecognition!;
  const rec = new Rec();
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 3;

  const target = expectedWord.toLowerCase().trim();
  let settled = false;

  const promise = new Promise<SpeechCheckResult>((resolve) => {
    const finish = (res: SpeechCheckResult) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const timer = window.setTimeout(() => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
      finish({
        supported: true,
        transcript: '',
        matched: false,
        error: '没有听清，可以再试一次或直接点击“我读好啦！”',
      });
    }, 4800);

    rec.onresult = (event) => {
      window.clearTimeout(timer);
      const candidates: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        for (let j = 0; j < res.length; j++) {
          candidates.push(res[j].transcript.toLowerCase().trim());
        }
      }
      const best = candidates[0] || '';
      const matched = candidates.some((c) => c.includes(target));
      finish({
        supported: true,
        transcript: best,
        matched,
      });
    };

    rec.onerror = (event) => {
      window.clearTimeout(timer);
      finish({
        supported: true,
        transcript: '',
        matched: false,
        error:
          event.error === 'not-allowed'
            ? '未开启麦克风权限，直接点击“我读好啦！”也能继续哦。'
            : '没听清声音，再读一次或点击“我读好啦！”。',
      });
    };

    rec.onend = () => {
      window.clearTimeout(timer);
      finish({
        supported: true,
        transcript: '',
        matched: false,
      });
    };

    try {
      rec.start();
    } catch {
      window.clearTimeout(timer);
      finish({
        supported: true,
        transcript: '',
        matched: false,
        error: '麦克风启动失败，点击“我读好啦！”继续游戏。',
      });
    }
  });

  return {
    promise,
    stop: () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    },
  };
}
