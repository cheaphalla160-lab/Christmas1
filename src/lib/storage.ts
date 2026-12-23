import type { GamePreferences, LeaderboardEntry } from '../types/game';

const LEADERBOARD_KEY = 'santa_word_sling_leaderboard_v1';
const PREFS_KEY = 'santa_word_sling_prefs_v1';

const DEFAULT_PREFS: GamePreferences = {
  musicEnabled: true,
  sfxEnabled: true,
  showWordHint: true,
  lastPlayerName: '',
};

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.score === 'number' && typeof item.playerName === 'string')
      .sort((a, b) => b.score - a.score);
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id'>): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const nextEntry: LeaderboardEntry = {
    ...entry,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    playerName: entry.playerName.trim() || '圣诞小勇士',
  };
  const updated = [...existing, nextEntry].sort((a, b) => b.score - a.score).slice(0, 50);
  try {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function clearLeaderboard(): LeaderboardEntry[] {
  try {
    window.localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // ignore
  }
  return [];
}

export function loadPreferences(): GamePreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: GamePreferences) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}
