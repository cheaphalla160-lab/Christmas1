import type { GameMode, ModeConfig, VocabWord, WordId } from '../types/game';

export const ASSETS = {
  background: '/src/assets/images/bg_winter_stage_1798008081927.jpg',
  santa: '/src/assets/images/santa_projectile_1798008081386.jpg',
  gift: '/src/assets/images/christmas_gift_1798008080173.jpg',
  candle: '/src/assets/images/christmas_candle_1798008083251.jpg',
  tree: '/src/assets/images/christmas_tree_1798008084301.jpg',
  cake: '/src/assets/images/christmas_cake_1798008084904.jpg',
} as const;

export const VOCAB_WORDS: Record<WordId, VocabWord> = {
  gift: {
    id: 'gift',
    cue: 'gift',
    fullPhrase: 'Christmas gift',
    zhMeaning: '圣诞礼物',
    group: 1,
    imageUrl: ASSETS.gift,
    accentColor: '#c9333f',
    softBg: '#fdf0f1',
    phoneticHint: '/ɡɪft/',
  },
  candle: {
    id: 'candle',
    cue: 'candle',
    fullPhrase: 'Christmas candle',
    zhMeaning: '圣诞蜡烛',
    group: 1,
    imageUrl: ASSETS.candle,
    accentColor: '#d97706',
    softBg: '#fef6e7',
    phoneticHint: '/ˈkændl/',
  },
  tree: {
    id: 'tree',
    cue: 'tree',
    fullPhrase: 'Christmas tree',
    zhMeaning: '圣诞树',
    group: 2,
    imageUrl: ASSETS.tree,
    accentColor: '#1e7e53',
    softBg: '#ecf7f1',
    phoneticHint: '/triː/',
  },
  cake: {
    id: 'cake',
    cue: 'cake',
    fullPhrase: 'Christmas cake',
    zhMeaning: '圣诞蛋糕',
    group: 2,
    imageUrl: ASSETS.cake,
    accentColor: '#9a5b35',
    softBg: '#faf2ec',
    phoneticHint: '/keɪk/',
  },
};

export const ALL_WORDS: VocabWord[] = [
  VOCAB_WORDS.gift,
  VOCAB_WORDS.candle,
  VOCAB_WORDS.tree,
  VOCAB_WORDS.cake,
];

export const GROUP_1_WORDS: VocabWord[] = [VOCAB_WORDS.gift, VOCAB_WORDS.candle];
export const GROUP_2_WORDS: VocabWord[] = [VOCAB_WORDS.tree, VOCAB_WORDS.cake];

export const GAME_MODES: Record<GameMode, ModeConfig> = {
  combined: {
    id: 'combined',
    title: '完整一分钟挑战：第一组 + 第二组',
    shortTitle: '一分钟挑战',
    subtitle: '共 60 秒 · 先玩第一组（gift/candle），自动进入第二组（tree/cake）',
    wordIds: ['gift', 'candle', 'tree', 'cake'],
    durationSec: 60,
  },
  group1: {
    id: 'group1',
    title: '单练第一组：礼物与蜡烛',
    shortTitle: '第一组',
    subtitle: '听 gift / candle，撞击并跟读完整短语',
    wordIds: ['gift', 'candle'],
    durationSec: 60,
  },
  group2: {
    id: 'group2',
    title: '单练第二组：圣诞树与蛋糕',
    shortTitle: '第二组',
    subtitle: '听 tree / cake，撞击并跟读完整短语',
    wordIds: ['tree', 'cake'],
    durationSec: 60,
  },
  mixed: {
    id: 'mixed',
    title: '四词同台挑战',
    shortTitle: '四词同台',
    subtitle: 'gift · candle · tree · cake 同时出现',
    wordIds: ['gift', 'candle', 'tree', 'cake'],
    durationSec: 60,
  },
};

export const MODE_LIST: ModeConfig[] = [
  GAME_MODES.combined,
  GAME_MODES.group1,
  GAME_MODES.group2,
  GAME_MODES.mixed,
];
