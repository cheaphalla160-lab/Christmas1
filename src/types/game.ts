export type WordId = 'gift' | 'candle' | 'tree' | 'cake';

export type GameMode = 'combined' | 'group1' | 'group2' | 'mixed';

export type AppView = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY' | 'LEADERBOARD' | 'GUIDE';

export interface VocabWord {
  id: WordId;
  cue: string;
  fullPhrase: string;
  zhMeaning: string;
  group: 1 | 2;
  imageUrl: string;
  accentColor: string;
  softBg: string;
  phoneticHint: string;
}

export interface ModeConfig {
  id: GameMode;
  title: string;
  shortTitle: string;
  subtitle: string;
  wordIds: WordId[];
  durationSec: number;
}

export interface HitWordEvent {
  wordId: WordId;
  isCorrect: boolean;
  targetWordId: WordId;
  pointsEarned: number;
  firstShotBonus: boolean;
  streak: number;
  shotCount: number;
}

export interface RoundResult {
  mode: GameMode;
  playerName: string;
  score: number;
  correctHits: number;
  totalShots: number;
  wrongHits: number;
  readsCompleted: number;
  bestStreak: number;
  wordHits: Record<WordId, number>;
  playedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  mode: GameMode;
  score: number;
  correctHits: number;
  totalShots: number;
  readsCompleted: number;
  bestStreak: number;
  playedAt: string;
}

export interface GamePreferences {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  showWordHint: boolean;
  lastPlayerName: string;
}
