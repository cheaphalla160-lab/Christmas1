import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Music,
  Volume2,
  VolumeX,
  RotateCcw,
  Home,
} from 'lucide-react';
import { GAME_MODES, VOCAB_WORDS } from '../data/words';
import { audioEngine, speakEnglish } from '../lib/audio';
import { loadSprites, type SpriteBundle } from '../lib/spriteLoader';
import type { GameMode, HitWordEvent, RoundResult, WordId } from '../types/game';
import { FollowAlongModal } from './FollowAlongModal';

interface SlingshotGameProps {
  mode: GameMode;
  playerName: string;
  musicEnabled: boolean;
  showWordHint: boolean;
  onToggleMusic: () => void;
  onToggleWordHint: () => void;
  onExit: () => void;
  onRoundComplete: (result: RoundResult) => void;
}

const STAGE_W = 1200;
const STAGE_H = 620;
const GROUND_Y = 536;
const SLING_X = 210;
const SLING_Y = 414;
const MAX_PULL = 128;
const LAUNCH_POWER = 10.6;
const GRAVITY = 1080;
const SANTA_RADIUS = 30;

interface PhysicsBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  angle: number;
  va: number;
  kind: 'wood' | 'ice' | 'snowCrate';
  staticBase?: boolean;
}

interface TargetEntity {
  id: string;
  wordId: WordId;
  x: number;
  y: number;
  radius: number;
  hit: boolean;
  hitScale: number;
  bobPhase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star';
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  drift: number;
  alpha: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type StagePhase = 'group1' | 'group2' | 'mixed';

function getPhaseWordIds(phase: StagePhase): WordId[] {
  if (phase === 'group1') return ['gift', 'candle'];
  if (phase === 'group2') return ['tree', 'cake'];
  return ['gift', 'candle', 'tree', 'cake'];
}

function buildWave(phase: StagePhase): { targets: TargetEntity[]; blocks: PhysicsBlock[] } {
  const wordIds = shuffle(getPhaseWordIds(phase));
  const blocks: PhysicsBlock[] = [];
  const targets: TargetEntity[] = [];

  if (phase === 'mixed') {
    // Two-column, two-tier festive snowy castle holding all 4 targets
    const slots = [
      { x: 755, y: 452, pillarH: 48, beamW: 136 },
      { x: 1005, y: 452, pillarH: 48, beamW: 136 },
      { x: 755, y: 266, pillarH: 138, beamW: 136 },
      { x: 1005, y: 266, pillarH: 138, beamW: 136 },
    ];

    // Left lower & upper platforms
    blocks.push(
      { x: 696, y: 486, w: 22, h: 100, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
      { x: 814, y: 486, w: 22, h: 100, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
      { x: 755, y: 318, w: 148, h: 20, vx: 0, vy: 0, angle: 0, va: 0, kind: 'ice', staticBase: true },
      // Right lower & upper platforms
      { x: 946, y: 486, w: 22, h: 100, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
      { x: 1064, y: 486, w: 22, h: 100, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
      { x: 1005, y: 318, w: 148, h: 20, vx: 0, vy: 0, angle: 0, va: 0, kind: 'ice', staticBase: true },
      // Decorative knockable snow crates between towers
      { x: 880, y: 508, w: 46, h: 52, vx: 0, vy: 0, angle: 0, va: 0, kind: 'snowCrate' },
      { x: 880, y: 454, w: 42, h: 46, vx: 0, vy: 0, angle: 0, va: 0, kind: 'ice' }
    );

    wordIds.forEach((wordId, idx) => {
      const s = slots[idx];
      targets.push({
        id: `${wordId}_${Date.now()}_${idx}`,
        wordId,
        x: s.x,
        y: s.y,
        radius: 47,
        hit: false,
        hitScale: 1,
        bobPhase: idx * 1.4,
      });
    });
  } else {
    // Group 1 or Group 2: Two huge super-clear targets on cozy snowy towers
    const highLeft = Math.random() > 0.5;
    const positions = highLeft
      ? [
          { x: 745, y: 300 },
          { x: 1005, y: 422 },
        ]
      : [
          { x: 745, y: 422 },
          { x: 1005, y: 300 },
        ];

    // Left pedestal
    if (highLeft) {
      blocks.push(
        { x: 690, y: 448, w: 24, h: 176, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
        { x: 800, y: 448, w: 24, h: 176, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
        { x: 745, y: 356, w: 156, h: 22, vx: 0, vy: 0, angle: 0, va: 0, kind: 'ice', staticBase: true },
        // Right lower pedestal
        { x: 1005, y: 504, w: 152, h: 64, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true }
      );
    } else {
      blocks.push(
        { x: 745, y: 504, w: 152, h: 64, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
        // Right high pedestal
        { x: 950, y: 448, w: 24, h: 176, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
        { x: 1060, y: 448, w: 24, h: 176, vx: 0, vy: 0, angle: 0, va: 0, kind: 'wood', staticBase: true },
        { x: 1005, y: 356, w: 156, h: 22, vx: 0, vy: 0, angle: 0, va: 0, kind: 'ice', staticBase: true }
      );
    }

    // Playful destructible middle snow blocks for extra Angry Birds smash fun!
    blocks.push(
      { x: 874, y: 508, w: 48, h: 52, vx: 0, vy: 0, angle: 0, va: 0, kind: 'snowCrate' },
      { x: 874, y: 452, w: 44, h: 50, vx: 0, vy: 0, angle: 0, va: 0, kind: 'snowCrate' },
      { x: 874, y: 404, w: 36, h: 38, vx: 0, vy: 0, angle: 0, va: 0, kind: 'ice' }
    );

    wordIds.forEach((wordId, idx) => {
      const p = positions[idx];
      targets.push({
        id: `${wordId}_${Date.now()}_${idx}`,
        wordId,
        x: p.x,
        y: p.y,
        radius: 52,
        hit: false,
        hitScale: 1,
        bobPhase: idx * 2.1,
      });
    });
  }

  return { targets, blocks };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function SlingshotGame({
  mode,
  playerName,
  musicEnabled,
  showWordHint,
  onToggleMusic,
  onToggleWordHint,
  onExit,
  onRoundComplete,
}: SlingshotGameProps) {
  const modeCfg = GAME_MODES[mode];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<SpriteBundle | null>(null);
  const [spritesReady, setSpritesReady] = useState(false);

  // HUD React state (synced calmly with physics loop)
  const initialPhase: StagePhase = mode === 'combined' ? 'group1' : mode;
  const [stagePhase, setStagePhase] = useState<StagePhase>(initialPhase);
  const [timeLeft, setTimeLeft] = useState(modeCfg.durationSec);
  const [score, setScore] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);
  const [streak, setStreak] = useState(0);
  const [targetWordId, setTargetWordId] = useState<WordId>(getPhaseWordIds(initialPhase)[0]);
  const [activeHitEvent, setActiveHitEvent] = useState<HitWordEvent | null>(null);
  const [hasDraggedOnce, setHasDraggedOnce] = useState(false);

  // Mutable simulation refs (never cause React re-render per frame!)
  const simRef = useRef({
    santaX: SLING_X,
    santaY: SLING_Y,
    santaVx: 0,
    santaVy: 0,
    santaAngle: 0,
    santaVa: 0,
    phase: 'aiming' as 'aiming' | 'flying' | 'settling',
    isDragging: false,
    settleTimer: 0,
    trail: [] as Array<{ x: number; y: number }>,
    targets: [] as TargetEntity[],
    blocks: [] as PhysicsBlock[],
    particles: [] as Particle[],
    floatingTexts: [] as FloatingText[],
    snow: [] as SnowFlake[],
    shake: 0,
    paused: false,
    finished: false,
    stagePhase: initialPhase as StagePhase,
    phaseWordHits: new Set<WordId>(),
    pendingPhaseAdvance: false,
    bannerText: '' as string,
    bannerTimer: 0,
    shotsThisWord: 0,
    totalShots: 0,
    correctHits: 0,
    wrongHits: 0,
    readsCompleted: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    wordHits: { gift: 0, candle: 0, tree: 0, cake: 0 } as Record<WordId, number>,
    targetWordId: getPhaseWordIds(initialPhase)[0] as WordId,
    wordQueue: [] as WordId[],
    pendingHitTimer: 0,
    pendingHitEvent: null as HitWordEvent | null,
    showWordHint: showWordHint,
    timeFloat: modeCfg.durationSec,
    lastDisplayedSec: modeCfg.durationSec,
  });

  useEffect(() => {
    simRef.current.showWordHint = showWordHint;
  }, [showWordHint]);

  const pickNextWord = useCallback((phaseOverride?: StagePhase): WordId => {
    const sim = simRef.current;
    const phase = phaseOverride ?? sim.stagePhase;
    const pool = getPhaseWordIds(phase);
    if (sim.wordQueue.length === 0 || phaseOverride) {
      sim.wordQueue = shuffle(pool);
      if (sim.wordQueue.length > 1 && sim.wordQueue[0] === sim.targetWordId) {
        const tmp = sim.wordQueue[0];
        sim.wordQueue[0] = sim.wordQueue[1];
        sim.wordQueue[1] = tmp;
      }
    }
    const next = sim.wordQueue.shift() || pool[0];
    sim.targetWordId = next;
    sim.shotsThisWord = 0;
    setTargetWordId(next);
    return next;
  }, []);

  const resetSantaToSling = useCallback(() => {
    const sim = simRef.current;
    sim.santaX = SLING_X;
    sim.santaY = SLING_Y;
    sim.santaVx = 0;
    sim.santaVy = 0;
    sim.santaAngle = 0;
    sim.santaVa = 0;
    sim.phase = 'aiming';
    sim.isDragging = false;
    sim.settleTimer = 0;
    sim.trail = [];
  }, []);

  const spawnWave = useCallback((phaseOverride?: StagePhase) => {
    const phase = phaseOverride ?? simRef.current.stagePhase;
    const { targets, blocks } = buildWave(phase);
    simRef.current.targets = targets;
    simRef.current.blocks = blocks;
  }, []);

  const advanceCombinedPhase = useCallback(
    (nextPhase: StagePhase, bannerText: string) => {
      const sim = simRef.current;
      sim.stagePhase = nextPhase;
      sim.phaseWordHits = new Set<WordId>();
      sim.pendingPhaseAdvance = false;
      sim.bannerText = bannerText;
      sim.bannerTimer = 2.4;
      setStagePhase(nextPhase);
      audioEngine.playBonus();
      spawnWave(nextPhase);
      resetSantaToSling();
      const next = pickNextWord(nextPhase);
      window.setTimeout(() => speakEnglish(next, 0.85), 320);
    },
    [pickNextWord, resetSantaToSling, spawnWave]
  );

  const spawnBurst = (x: number, y: number, color: string, count = 18) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 90 + Math.random() * 240;
      sim.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 5 + Math.random() * 7,
        color: i % 3 === 0 ? '#fbbf24' : i % 3 === 1 ? '#ffffff' : color,
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        shape: i % 2 === 0 ? 'star' : 'circle',
      });
    }
  };

  // Initial load sprites & setup first wave
  useEffect(() => {
    let mounted = true;
    loadSprites().then((bundle) => {
      if (!mounted) return;
      spritesRef.current = bundle;
      setSpritesReady(true);
    });

    const sim = simRef.current;
    // Ambient gentle falling snow
    sim.snow = Array.from({ length: 42 }, () => ({
      x: Math.random() * STAGE_W,
      y: Math.random() * STAGE_H,
      r: 1.8 + Math.random() * 2.8,
      speedY: 18 + Math.random() * 26,
      drift: (Math.random() - 0.5) * 16,
      alpha: 0.4 + Math.random() * 0.45,
    }));

    const startPhase: StagePhase = mode === 'combined' ? 'group1' : mode;
    sim.score = 0;
    sim.correctHits = 0;
    sim.wrongHits = 0;
    sim.totalShots = 0;
    sim.readsCompleted = 0;
    sim.streak = 0;
    sim.bestStreak = 0;
    sim.wordHits = { gift: 0, candle: 0, tree: 0, cake: 0 };
    sim.timeFloat = modeCfg.durationSec;
    sim.lastDisplayedSec = modeCfg.durationSec;
    sim.finished = false;
    sim.paused = false;
    sim.stagePhase = startPhase;
    sim.phaseWordHits = new Set<WordId>();
    sim.pendingPhaseAdvance = false;
    sim.bannerText = mode === 'combined' ? '第一组开始：Gift & Candle' : '';
    sim.bannerTimer = mode === 'combined' ? 2.1 : 0;
    sim.pendingHitEvent = null;
    sim.pendingHitTimer = 0;
    sim.wordQueue = shuffle(getPhaseWordIds(startPhase));
    setStagePhase(startPhase);

    spawnWave(startPhase);
    resetSantaToSling();
    const firstWord = pickNextWord(startPhase);

    const speakTimer = window.setTimeout(() => {
      speakEnglish(firstWord, 0.85);
    }, 350);

    return () => {
      mounted = false;
      window.clearTimeout(speakTimer);
    };
  }, [mode, modeCfg.durationSec, pickNextWord, resetSantaToSling, spawnWave]);

  const finishRound = useCallback(() => {
    const sim = simRef.current;
    if (sim.finished) return;
    sim.finished = true;
    sim.paused = true;
    audioEngine.playFanfare();
    onRoundComplete({
      mode,
      playerName: playerName.trim() || '圣诞小勇士',
      score: sim.score,
      correctHits: sim.correctHits,
      totalShots: sim.totalShots,
      wrongHits: sim.wrongHits,
      readsCompleted: sim.readsCompleted,
      bestStreak: sim.bestStreak,
      wordHits: { ...sim.wordHits },
      playedAt: new Date().toISOString(),
    });
  }, [mode, onRoundComplete, playerName]);

  // Convert client pointer to logical canvas coords
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((e.clientY - rect.top) / rect.height) * STAGE_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (sim.paused || sim.finished || sim.phase !== 'aiming') return;
    audioEngine.unlock();
    const pt = getCanvasPoint(e);
    const dist = Math.hypot(pt.x - sim.santaX, pt.y - sim.santaY);
    if (dist <= 92) {
      sim.isDragging = true;
      setHasDraggedOnce(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim.isDragging || sim.paused || sim.finished) return;
    const pt = getCanvasPoint(e);
    let dx = pt.x - SLING_X;
    let dy = pt.y - SLING_Y;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_PULL) {
      dx = (dx / dist) * MAX_PULL;
      dy = (dy / dist) * MAX_PULL;
    }
    sim.santaX = SLING_X + dx;
    sim.santaY = SLING_Y + dy;
  };

  const handlePointerUp = () => {
    const sim = simRef.current;
    if (!sim.isDragging) return;
    sim.isDragging = false;
    const dx = SLING_X - sim.santaX;
    const dy = SLING_Y - sim.santaY;
    const pull = Math.hypot(dx, dy);
    if (pull < 24) {
      resetSantaToSling();
      return;
    }
    sim.santaVx = dx * LAUNCH_POWER;
    sim.santaVy = dy * LAUNCH_POWER;
    sim.santaVa = dx > 0 ? 7.5 : -7.5;
    sim.phase = 'flying';
    sim.totalShots += 1;
    sim.shotsThisWord += 1;
    sim.trail = [];
    audioEngine.playLaunch();
  };

  const handleFollowAlongContinue = (completedReadBonus: boolean) => {
    const sim = simRef.current;
    const wasCorrect = activeHitEvent?.isCorrect ?? false;
    if (completedReadBonus && wasCorrect) {
      sim.score += 30;
      sim.readsCompleted += 1;
      setScore(sim.score);
      audioEngine.playBonus();
    } else {
      sim.readsCompleted += 1;
    }

    setActiveHitEvent(null);
    sim.pendingHitEvent = null;
    sim.pendingHitTimer = 0;

    if (sim.timeFloat <= 0.1) {
      finishRound();
      return;
    }

    sim.paused = false;
    resetSantaToSling();

    if (wasCorrect) {
      if (mode === 'combined') {
        const hitWordId = activeHitEvent?.wordId;
        if (hitWordId) sim.phaseWordHits.add(hitWordId);

        if (sim.stagePhase === 'group1' && (sim.phaseWordHits.size >= 2 || sim.timeFloat <= 30)) {
          advanceCombinedPhase('group2', '进入第二组：Tree & Cake！');
          return;
        }
        if (sim.stagePhase === 'group2' && sim.phaseWordHits.size >= 2) {
          advanceCombinedPhase('mixed', '四词同台冲刺！');
          return;
        }
      }
      spawnWave();
      const next = pickNextWord();
      window.setTimeout(() => speakEnglish(next, 0.85), 240);
    } else {
      // Unmark the wrongly hit target so it remains clearly visible, and re-cue right word
      sim.targets.forEach((t) => {
        t.hit = false;
        t.hitScale = 1;
      });
      window.setTimeout(() => speakEnglish(sim.targetWordId, 0.85), 240);
    }
  };

  // Main 60fps animation & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const triggerTargetHit = (target: TargetEntity) => {
      const sim = simRef.current;
      if (target.hit || sim.pendingHitEvent) return;
      target.hit = true;
      sim.shake = 10;

      const isCorrect = target.wordId === sim.targetWordId;
      const word = VOCAB_WORDS[target.wordId];
      spawnBurst(target.x, target.y, isCorrect ? '#10b981' : word.accentColor, isCorrect ? 26 : 14);

      if (isCorrect) {
        const firstShotBonus = sim.shotsThisWord === 1;
        sim.streak += 1;
        if (sim.streak > sim.bestStreak) sim.bestStreak = sim.streak;
        const streakBonus = sim.streak > 1 ? (sim.streak - 1) * 20 : 0;
        const pointsEarned = 100 + (firstShotBonus ? 50 : 0) + streakBonus;

        sim.score += pointsEarned;
        sim.correctHits += 1;
        sim.wordHits[target.wordId] += 1;
        setScore(sim.score);
        setCorrectHits(sim.correctHits);
        setStreak(sim.streak);

        sim.floatingTexts.push({
          x: target.x,
          y: target.y - 35,
          vy: -65,
          text: `+${pointsEarned}`,
          color: '#047857',
          life: 0,
          maxLife: 1.0,
        });
        audioEngine.playCorrectHit();

        sim.pendingHitEvent = {
          wordId: target.wordId,
          isCorrect: true,
          targetWordId: sim.targetWordId,
          pointsEarned,
          firstShotBonus,
          streak: sim.streak,
          shotCount: sim.shotsThisWord,
        };
      } else {
        sim.streak = 0;
        sim.wrongHits += 1;
        setStreak(0);
        audioEngine.playWrongHit();

        sim.floatingTexts.push({
          x: target.x,
          y: target.y - 35,
          vy: -45,
          text: word.cue,
          color: '#b45309',
          life: 0,
          maxLife: 1.0,
        });

        sim.pendingHitEvent = {
          wordId: target.wordId,
          isCorrect: false,
          targetWordId: sim.targetWordId,
          pointsEarned: 0,
          firstShotBonus: false,
          streak: 0,
          shotCount: sim.shotsThisWord,
        };
      }

      sim.pendingHitTimer = 0.36;
    };

    const update = (dt: number) => {
      const sim = simRef.current;

      // Ambient snow always falls softly
      for (const f of sim.snow) {
        f.y += f.speedY * dt;
        f.x += f.drift * dt;
        if (f.y > STAGE_H + 10) {
          f.y = -8;
          f.x = Math.random() * STAGE_W;
        }
        if (f.x < -10) f.x = STAGE_W + 10;
        if (f.x > STAGE_W + 10) f.x = -10;
      }

      if (sim.shake > 0) {
        sim.shake = Math.max(0, sim.shake - dt * 28);
      }

      // Particles & floating texts update smoothly
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.life >= p.maxLife) sim.particles.splice(i, 1);
      }

      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatingTexts[i];
        ft.life += dt;
        ft.y += ft.vy * dt;
        if (ft.life >= ft.maxLife) sim.floatingTexts.splice(i, 1);
      }

      if (sim.bannerTimer > 0) {
        sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
      }

      if (sim.paused || sim.finished) return;

      // Countdown timer (only ticks while actively playing & not reading follow-along card)
      if (!sim.pendingHitEvent) {
        sim.timeFloat = Math.max(0, sim.timeFloat - dt);
        const displaySec = Math.ceil(sim.timeFloat);
        if (displaySec !== sim.lastDisplayedSec) {
          sim.lastDisplayedSec = displaySec;
          setTimeLeft(displaySec);
          if (displaySec > 0 && displaySec <= 10) {
            audioEngine.playTick();
          }
          // Guarantee Group 2 appears during the second half of the single 1-minute round!
          if (
            mode === 'combined' &&
            sim.stagePhase === 'group1' &&
            displaySec === 30
          ) {
            if (sim.phase === 'aiming' && !sim.isDragging) {
              advanceCombinedPhase('group2', '下半场：第二组 Tree & Cake！');
            } else {
              sim.pendingPhaseAdvance = true;
            }
          }
          if (displaySec === 0) {
            finishRound();
            return;
          }
        }
      }

      // Pending follow-along celebration brief delay
      if (sim.pendingHitEvent) {
        sim.pendingHitTimer -= dt;
        if (sim.pendingHitTimer <= 0) {
          sim.paused = true;
          setActiveHitEvent(sim.pendingHitEvent);
        }
      }

      // Target gentle bob animation
      for (const t of sim.targets) {
        t.bobPhase += dt * 2.4;
        if (t.hit && t.hitScale > 0) {
          t.hitScale = Math.max(0, t.hitScale - dt * 2.2);
        }
      }

      // Non-static blocks simple gravity & tumble
      for (const b of sim.blocks) {
        if (b.staticBase) continue;
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.va * dt;
        const floor = GROUND_Y - b.h / 2;
        if (b.y > floor) {
          b.y = floor;
          if (Math.abs(b.vy) > 90) {
            b.vy = -b.vy * 0.25;
            b.vx *= 0.72;
            b.va *= 0.65;
          } else {
            b.vy = 0;
            b.vx *= 0.85;
            b.va *= 0.8;
          }
        }
      }

      // Santa physics
      if (sim.phase === 'flying' || sim.phase === 'settling') {
        sim.santaVy += GRAVITY * dt;
        sim.santaX += sim.santaVx * dt;
        sim.santaY += sim.santaVy * dt;
        sim.santaAngle += sim.santaVa * dt;

        // Add dotted flight trail
        if (sim.phase === 'flying') {
          const last = sim.trail[sim.trail.length - 1];
          if (!last || Math.hypot(sim.santaX - last.x, sim.santaY - last.y) > 22) {
            sim.trail.push({ x: sim.santaX, y: sim.santaY });
            if (sim.trail.length > 26) sim.trail.shift();
          }
        }

        // Ground bounce
        if (sim.santaY + SANTA_RADIUS > GROUND_Y) {
          sim.santaY = GROUND_Y - SANTA_RADIUS;
          if (Math.abs(sim.santaVy) > 140) {
            audioEngine.playBounce(Math.min(1, Math.abs(sim.santaVy) / 600));
            sim.santaVy = -sim.santaVy * 0.42;
            sim.santaVx *= 0.78;
            sim.santaVa = sim.santaVx * 0.025;
          } else {
            sim.santaVy = 0;
            sim.santaVx *= 0.9;
            sim.santaVa = sim.santaVx * 0.025;
          }
          sim.phase = 'settling';
        }

        // Collide with targets (generous kid-friendly hit radius!)
        for (const t of sim.targets) {
          if (t.hit) continue;
          const dist = Math.hypot(sim.santaX - t.x, sim.santaY - t.y);
          if (dist < SANTA_RADIUS + t.radius + 8) {
            triggerTargetHit(t);
            // Gentle playful bounce off hit target
            const nx = (sim.santaX - t.x) / (dist || 1);
            const ny = (sim.santaY - t.y) / (dist || 1);
            sim.santaVx = nx * 190;
            sim.santaVy = Math.min(-180, ny * 190);
            sim.phase = 'settling';
            break;
          }
        }

        // Collide with blocks
        for (const b of sim.blocks) {
          const halfW = b.w / 2;
          const halfH = b.h / 2;
          const closestX = Math.max(b.x - halfW, Math.min(sim.santaX, b.x + halfW));
          const closestY = Math.max(b.y - halfH, Math.min(sim.santaY, b.y + halfH));
          const dx = sim.santaX - closestX;
          const dy = sim.santaY - closestY;
          const distSq = dx * dx + dy * dy;

          if (distSq < SANTA_RADIUS * SANTA_RADIUS) {
            const dist = Math.sqrt(distSq) || 1;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = SANTA_RADIUS - dist;
            sim.santaX += nx * overlap;
            sim.santaY += ny * overlap;

            const speed = Math.hypot(sim.santaVx, sim.santaVy);
            if (speed > 110) {
              audioEngine.playBounce(Math.min(1, speed / 700));
            }

            if (!b.staticBase) {
              b.vx += sim.santaVx * 0.62;
              b.vy += sim.santaVy * 0.38 - 95;
              b.va += (Math.random() - 0.5) * 6;
              sim.santaVx *= 0.62;
              sim.santaVy *= 0.65;
            } else {
              const dot = sim.santaVx * nx + sim.santaVy * ny;
              sim.santaVx = (sim.santaVx - 2 * dot * nx) * 0.48;
              sim.santaVy = (sim.santaVy - 2 * dot * ny) * 0.48;
              sim.santaVa = sim.santaVx * 0.02;
            }
          }
        }

        // Reset Santa if off-screen or settled calmly
        const outOfBounds = sim.santaX > STAGE_W + 90 || sim.santaX < -90;
        const slow = Math.hypot(sim.santaVx, sim.santaVy) < 42;
        if (outOfBounds || (sim.phase === 'settling' && slow)) {
          sim.settleTimer += outOfBounds ? dt * 3 : dt;
          if (sim.settleTimer > 0.72 && !sim.pendingHitEvent) {
            if (sim.pendingPhaseAdvance && mode === 'combined' && sim.stagePhase === 'group1') {
              advanceCombinedPhase('group2', '下半场：第二组 Tree & Cake！');
            } else {
              resetSantaToSling();
            }
          }
        }
      }
    };

    const drawBlock = (b: PhysicsBlock) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      const x = -b.w / 2;
      const y = -b.h / 2;

      if (b.kind === 'wood') {
        const grad = ctx.createLinearGradient(x, y, x, y + b.h);
        grad.addColorStop(0, '#c08552');
        grad.addColorStop(1, '#8c5830');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, x, y, b.w, b.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#5d371a';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Snow cap on top
        ctx.fillStyle = '#f8fbff';
        drawRoundedRect(ctx, x - 2, y - 3, b.w + 4, 12, 6);
        ctx.fill();
      } else if (b.kind === 'ice') {
        const grad = ctx.createLinearGradient(x, y, x, y + b.h);
        grad.addColorStop(0, '#d8f1ff');
        grad.addColorStop(1, '#89c7eb');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, x, y, b.w, b.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#4f8db8';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        drawRoundedRect(ctx, x + 6, y + 4, b.w - 12, 5, 3);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fff5f5';
        drawRoundedRect(ctx, x, y, b.w, b.h, 10);
        ctx.fill();
        ctx.strokeStyle = '#d4878f';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Tiny red gift ribbon cross on crate
        ctx.fillStyle = '#d6333f';
        ctx.fillRect(-4, y + 2, 8, b.h - 4);
        ctx.fillRect(x + 2, -4, b.w - 4, 8);
      }

      ctx.restore();
    };

    const drawCandySlingshotBack = () => {
      // Base mound
      ctx.save();
      ctx.fillStyle = '#f1f8fd';
      ctx.beginPath();
      ctx.ellipse(SLING_X, GROUND_Y + 4, 72, 24, 0, Math.PI, 0);
      ctx.fill();

      // Back wooden/candy prong
      ctx.strokeStyle = '#7c3f1c';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y - 4);
      ctx.lineTo(SLING_X, SLING_Y + 42);
      ctx.lineTo(SLING_X + 26, SLING_Y - 12);
      ctx.stroke();

      // Inner warm highlight
      ctx.strokeStyle = '#b4693a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y - 8);
      ctx.lineTo(SLING_X, SLING_Y + 42);
      ctx.lineTo(SLING_X + 24, SLING_Y - 10);
      ctx.stroke();

      // Back elastic band when aiming
      if (simRef.current.phase === 'aiming') {
        ctx.strokeStyle = '#8b1e28';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(SLING_X + 24, SLING_Y - 8);
        ctx.lineTo(simRef.current.santaX + 6, simRef.current.santaY + 4);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawCandySlingshotFront = () => {
      ctx.save();
      if (simRef.current.phase === 'aiming') {
        ctx.strokeStyle = '#b82a37';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(SLING_X - 24, SLING_Y - 8);
        ctx.lineTo(simRef.current.santaX - 6, simRef.current.santaY + 6);
        ctx.stroke();
      }

      // Front fork prong
      ctx.strokeStyle = '#7c3f1c';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 44);
      ctx.lineTo(SLING_X - 26, SLING_Y - 12);
      ctx.stroke();

      ctx.strokeStyle = '#c57745';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 40);
      ctx.lineTo(SLING_X - 24, SLING_Y - 10);
      ctx.stroke();

      // Cute holly bow accent on slingshot stem
      ctx.fillStyle = '#d6333f';
      ctx.beginPath();
      ctx.arc(SLING_X, SLING_Y + 48, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawTrajectoryPreview = () => {
      const sim = simRef.current;
      if (!sim.isDragging) return;
      const dx = SLING_X - sim.santaX;
      const dy = SLING_Y - sim.santaY;
      if (Math.hypot(dx, dy) < 24) return;
      const vx = dx * LAUNCH_POWER;
      const vy = dy * LAUNCH_POWER;

      ctx.save();
      for (let i = 1; i <= 16; i++) {
        const t = i * 0.055;
        const px = sim.santaX + vx * t;
        const py = sim.santaY + vy * t + 0.5 * GRAVITY * t * t;
        if (py > GROUND_Y) break;
        const alpha = Math.max(0.18, 0.9 - i * 0.045);
        ctx.fillStyle = `rgba(214, 51, 63, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(3.5, 8 - i * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawSpriteFallbackTarget = (wordId: WordId, r: number) => {
      const word = VOCAB_WORDS[wordId];
      ctx.fillStyle = word.softBg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = word.accentColor;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = word.accentColor;
      ctx.font = '700 22px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word.cue, 0, 0);
    };

    const drawTarget = (t: TargetEntity) => {
      if (t.hitScale <= 0.02) return;
      const bobY = Math.sin(t.bobPhase) * 3.5;
      const word = VOCAB_WORDS[t.wordId];
      const sprite = spritesRef.current?.[t.wordId];
      const isHintTarget = simRef.current.showWordHint && t.wordId === simRef.current.targetWordId;

      ctx.save();
      ctx.translate(t.x, t.y + bobY);
      ctx.scale(t.hitScale, t.hitScale);

      // Soft warm glow ring beneath target ONLY when word hint mode is turned on
      if (isHintTarget && !t.hit) {
        const pulse = 1 + Math.sin(t.bobPhase * 2) * 0.06;
        ctx.save();
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, t.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft ground shadow oval
      ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, t.radius - 4, t.radius * 0.65, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      if (sprite && sprite.width > 0) {
        const maxDraw = t.radius * 2.08;
        const aspect = sprite.width / sprite.height;
        const dw = aspect >= 1 ? maxDraw : maxDraw * aspect;
        const dh = aspect >= 1 ? maxDraw / aspect : maxDraw;
        ctx.drawImage(sprite, -dw / 2, -dh / 2, dw, dh);
      } else {
        drawSpriteFallbackTarget(t.wordId, t.radius);
      }

      // Small crisp label tag beneath sprite ONLY when hint mode is enabled
      if (simRef.current.showWordHint && !t.hit) {
        ctx.font = '700 18px Fredoka, sans-serif';
        const tw = ctx.measureText(word.cue).width + 20;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        drawRoundedRect(ctx, -tw / 2, t.radius - 6, tw, 28, 10);
        ctx.fill();
        ctx.strokeStyle = isHintTarget ? '#f59e0b' : '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(word.cue, 0, t.radius + 8);
      }

      ctx.restore();
    };

    const drawSanta = () => {
      const sim = simRef.current;
      const sprite = spritesRef.current?.santa;
      ctx.save();
      ctx.translate(sim.santaX, sim.santaY);
      ctx.rotate(sim.santaAngle);

      // Gentle shadow when close to ground
      if (sim.santaY > GROUND_Y - 120) {
        const sScale = Math.max(0.3, 1 - (GROUND_Y - sim.santaY) / 140);
        ctx.save();
        ctx.rotate(-sim.santaAngle);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.14)';
        ctx.beginPath();
        ctx.ellipse(0, GROUND_Y - sim.santaY - 2, SANTA_RADIUS * sScale, 7 * sScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (sprite && sprite.width > 0) {
        const size = SANTA_RADIUS * 2.45;
        const aspect = sprite.width / sprite.height;
        const dw = aspect >= 1 ? size : size * aspect;
        const dh = aspect >= 1 ? size / aspect : size;
        ctx.drawImage(sprite, -dw / 2, -dh / 2, dw, dh);
      } else {
        ctx.fillStyle = '#d6333f';
        ctx.beginPath();
        ctx.arc(0, 0, SANTA_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 14px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Santa', 0, 0);
      }
      ctx.restore();
    };

    const render = () => {
      const sim = simRef.current;
      ctx.save();

      if (sim.shake > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * sim.shake,
          (Math.random() - 0.5) * sim.shake
        );
      }

      // 1. Background panoramic storybook winter scene
      const bg = spritesRef.current?.background;
      if (bg) {
        // Cover-fit maintaining proportion
        const bgAspect = bg.width / bg.height;
        const stageAspect = STAGE_W / STAGE_H;
        let dw = STAGE_W;
        let dh = STAGE_H;
        let ox = 0;
        let oy = 0;
        if (bgAspect > stageAspect) {
          dw = STAGE_H * bgAspect;
          ox = (STAGE_W - dw) / 2;
        } else {
          dh = STAGE_W / bgAspect;
          oy = (STAGE_H - dh) / 2;
        }
        ctx.drawImage(bg, ox, oy, dw, dh);
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
        sky.addColorStop(0, '#9bd7f5');
        sky.addColorStop(1, '#eaf6fd');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 2. Crisp snowy ground strip
      const snowGrad = ctx.createLinearGradient(0, GROUND_Y - 8, 0, STAGE_H);
      snowGrad.addColorStop(0, '#ffffff');
      snowGrad.addColorStop(0.25, '#eef6fc');
      snowGrad.addColorStop(1, '#d9eaf6');
      ctx.fillStyle = snowGrad;
      ctx.fillRect(0, GROUND_Y, STAGE_W, STAGE_H - GROUND_Y);

      ctx.strokeStyle = '#cde2f2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(STAGE_W, GROUND_Y);
      ctx.stroke();

      // 3. Soft falling snowflakes
      ctx.fillStyle = '#ffffff';
      for (const f of sim.snow) {
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Flight smoke trail
      for (let i = 0; i < sim.trail.length; i++) {
        const pt = sim.trail[i];
        const ratio = (i + 1) / sim.trail.length;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.28 + ratio * 0.55})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 + ratio * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Blocks & Targets
      for (const b of sim.blocks) drawBlock(b);
      for (const t of sim.targets) drawTarget(t);

      // 6. Slingshot & Santa
      drawTrajectoryPreview();
      drawCandySlingshotBack();
      drawSanta();
      drawCandySlingshotFront();

      // 7. Gentle drag cue arrow for first-time player
      if (!hasDraggedOnce && sim.phase === 'aiming' && !sim.isDragging) {
        ctx.save();
        ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
        drawRoundedRect(ctx, SLING_X - 96, SLING_Y - 96, 192, 34, 12);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 15px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('按住圣诞老人向后拉！', SLING_X, SLING_Y - 79);
        ctx.restore();
      }

      // 8. Celebration particles
      for (const p of sim.particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        if (p.shape === 'star') {
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const r = p.size;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 9. Floating score texts
      for (const ft of sim.floatingTexts) {
        const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 32px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 10. Brief joyful phase-transition banner ("第一组开始" / "进入第二组")
      if (sim.bannerTimer > 0 && sim.bannerText) {
        const alpha = sim.bannerTimer > 0.45 ? 1 : sim.bannerTimer / 0.45;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 28px Fredoka, "PingFang SC", "Microsoft YaHei", sans-serif';
        const bw = ctx.measureText(sim.bannerText).width + 64;
        const bx = (STAGE_W - bw) / 2;
        const by = 42;
        ctx.fillStyle = 'rgba(214, 51, 63, 0.94)';
        drawRoundedRect(ctx, bx, by, bw, 58, 20);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sim.bannerText, STAGE_W / 2, by + 30);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
      render();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [advanceCombinedPhase, finishRound, hasDraggedOnce, mode, resetSantaToSling]);

  const currentWord = VOCAB_WORDS[targetWordId];
  const timerUrgent = timeLeft <= 10;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto w-full max-w-[1260px] px-3 sm:px-6 pb-8">
      {/* Clean unobtrusive game HUD strip above canvas */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3 shadow-xs">
        {/* Left: Target audio cue button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => speakEnglish(currentWord.cue, 0.84)}
            className="inline-flex items-center gap-2.5 rounded-xl bg-rose-600 px-4 py-2.5 text-white font-bold text-sm sm:text-base hover:bg-rose-700 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Volume2 className="h-5 w-5" />
            <span>
              {showWordHint ? `听并撞击：${currentWord.cue}` : '听发音（点击重听）'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleWordHint}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer whitespace-nowrap"
            title={showWordHint ? '切换到纯听力模式' : '显示英文单词提示'}
          >
            {showWordHint ? <Eye className="h-4 w-4 text-sky-600" /> : <EyeOff className="h-4 w-4 text-slate-500" />}
            <span>{showWordHint ? '提示开' : '纯听力'}</span>
          </button>
        </div>

        {/* Center: Unboxed score / timer / hits */}
        <div className="flex items-center gap-5 text-sm font-semibold text-slate-600 tabular-nums">
          <div className="flex flex-col items-center leading-tight">
            <span className="text-[11px] font-medium text-slate-400">剩余时间</span>
            <span
              className={`font-display text-xl font-bold ${
                timerUrgent ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {formatTimer(timeLeft)}
            </span>
          </div>
          <span className="h-7 w-px bg-slate-200" aria-hidden="true" />
          <div className="flex flex-col items-center leading-tight">
            <span className="text-[11px] font-medium text-slate-400">当前得分</span>
            <span className="font-display text-xl font-bold text-emerald-700">{score}</span>
          </div>
          <span className="h-7 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
          <div className="hidden sm:flex flex-col items-center leading-tight">
            <span className="text-[11px] font-medium text-slate-400">命中 / 连胜</span>
            <span className="font-display text-xl font-bold text-slate-800">
              {correctHits} · x{streak}
            </span>
          </div>
        </div>

        {/* Right: Utility actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetSantaToSling}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
            title="立即把圣诞老人放回弹弓"
          >
            <RotateCcw className="h-4 w-4 text-slate-600" />
            <span className="hidden md:inline">重新拉弓</span>
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
              musicEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title={musicEnabled ? '关闭背景音乐' : '开启背景音乐'}
          >
            {musicEnabled ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden md:inline">{musicEnabled ? '音乐开' : '静音'}</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
            title="返回首页"
          >
            <Home className="h-4 w-4" />
            <span className="hidden md:inline">退出</span>
          </button>
        </div>
      </div>

      {/* Main interactive canvas frame */}
      <div className="relative w-full overflow-hidden rounded-3xl border-2 border-white bg-sky-100 shadow-lg">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block w-full h-auto touch-none select-none cursor-grab active:cursor-grabbing"
          aria-label="圣诞老人弹弓单词游戏画布"
        />

        {!spritesReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-sky-50/85 text-slate-700 font-bold">
            正在准备圣诞乐园画面…
          </div>
        )}
      </div>

      {/* Quiet inline metadata footer below canvas */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-medium text-slate-500">
        <span>
          {mode === 'combined' ? (
            <>
              当前阶段：
              <strong className="text-rose-700 font-bold">
                {stagePhase === 'group1'
                  ? '第一组（gift & candle）'
                  : stagePhase === 'group2'
                  ? '第二组（tree & cake）'
                  : '四词同台冲刺'}
              </strong>
              <span aria-hidden="true"> · </span>
              第一组 → 第二组（共 1 分钟）
            </>
          ) : (
            modeCfg.title
          )}{' '}
          <span aria-hidden="true">·</span> 小选手：{playerName || '圣诞小勇士'}
        </span>
        <span>
          玩法：先听英语发音 <span aria-hidden="true">→</span> 向后拖拽发射圣诞老人 <span aria-hidden="true">→</span> 撞击后大声跟读完整短语
        </span>
      </div>

      {activeHitEvent && (
        <FollowAlongModal event={activeHitEvent} onContinue={handleFollowAlongContinue} />
      )}
    </div>
  );
}
