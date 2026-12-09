export type GiftKind = 'daily' | 'chest' | 'milestone';
export type GiftRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface GiftReward {
  kind: GiftKind;
  rarity: GiftRarity;
  title: string;
  subtitle: string;
  coins: number;
  hintTokens: number;
  isCritical: boolean;
  milestoneStars?: number;
  dailyDay?: number;
  chestTierLabel?: string;
}

export const STAR_MILESTONES = [6, 15, 27, 42, 60, 75] as const;

export interface RarityVisualMeta {
  label: string;
  badgeColors: [string, string];
  glowColor: string;
  boxColors: [string, string, string];
  lidColors: [string, string];
  ribbonColor: string;
  textColor: string;
}

export const RARITY_META: Record<GiftRarity, RarityVisualMeta> = {
  common: {
    label: 'COMMON',
    badgeColors: ['#38bdf8', '#2563eb'],
    glowColor: 'rgba(56, 189, 248, 0.45)',
    boxColors: ['#2563eb', '#1d4ed8', '#1e3a8a'],
    lidColors: ['#60a5fa', '#2563eb'],
    ribbonColor: '#fde047',
    textColor: '#bae6fd',
  },
  rare: {
    label: 'RARE',
    badgeColors: ['#34d399', '#059669'],
    glowColor: 'rgba(52, 211, 153, 0.5)',
    boxColors: ['#10b981', '#059669', '#064e3b'],
    lidColors: ['#6ee7b7', '#10b981'],
    ribbonColor: '#fef08a',
    textColor: '#a7f3d0',
  },
  epic: {
    label: 'EPIC',
    badgeColors: ['#c084fc', '#7c3aed'],
    glowColor: 'rgba(192, 132, 252, 0.58)',
    boxColors: ['#9333ea', '#7e22ce', '#4c1d95'],
    lidColors: ['#d8b4fe', '#9333ea'],
    ribbonColor: '#fde047',
    textColor: '#e9d5ff',
  },
  legendary: {
    label: '★ LEGENDARY ★',
    badgeColors: ['#fef08a', '#f59e0b'],
    glowColor: 'rgba(251, 191, 36, 0.72)',
    boxColors: ['#f59e0b', '#d97706', '#92400e'],
    lidColors: ['#fef9c3', '#f59e0b'],
    ribbonColor: '#ffffff',
    textColor: '#fef08a',
  },
};

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isYesterday(prevKey: string | null, todayKey: string): boolean {
  if (!prevKey) return false;
  const parts = todayKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return false;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt) === prevKey;
}

export function getChestTierLabel(chestsOpened: number): string {
  if (chestsOpened >= 9) return 'Apex Vault';
  if (chestsOpened >= 5) return 'Royal Chest';
  if (chestsOpened >= 2) return 'Gilded Chest';
  return 'Wooden Chest';
}

const RARITY_MULT: Record<GiftRarity, number> = {
  common: 1,
  rare: 1.35,
  epic: 1.75,
  legendary: 2.3,
};

function pickRarity(weights: Array<[GiftRarity, number]>): GiftRarity {
  const total = weights.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [rarity, w] of weights) {
    r -= w;
    if (r <= 0) return rarity;
  }
  return weights[weights.length - 1][0];
}

export function rollGiftReward(params: {
  kind: GiftKind;
  dailyStreak: number;
  chestsOpened: number;
  milestoneStars?: number;
}): GiftReward {
  const { kind, dailyStreak, chestsOpened, milestoneStars = 6 } = params;

  if (kind === 'daily') {
    const day = Math.max(1, dailyStreak);
    const rarity: GiftRarity =
      day >= 5
        ? pickRarity([
            ['rare', 45],
            ['epic', 38],
            ['legendary', 17],
          ])
        : day >= 3
          ? pickRarity([
              ['rare', 65],
              ['epic', 35],
            ])
          : pickRarity([
              ['common', 62],
              ['rare', 38],
            ]);

    const baseCoins = 150 + Math.min(day, 7) * 45;
    const isCritical = Math.random() < 0.15;
    const rawCoins = baseCoins * RARITY_MULT[rarity] * (isCritical ? 1.5 : 1);
    const coins = Math.round(rawCoins / 5) * 5;
    const hintTokens = rarity === 'epic' || rarity === 'legendary' ? 2 : 1;

    return {
      kind: 'daily',
      rarity,
      title: day >= 2 ? `Day ${day} Daily Gift` : 'Daily Manor Gift',
      subtitle: day >= 2 ? `${day}-Day Streak Bonus!` : 'Come back tomorrow for bigger odds',
      coins,
      hintTokens,
      isCritical,
      dailyDay: day,
    };
  }

  if (kind === 'milestone') {
    const rarity: GiftRarity = milestoneStars >= 42 ? 'legendary' : 'epic';
    const isCritical = Math.random() < 0.18;
    const baseCoins = 500 + milestoneStars * 15;
    const coins = Math.round((baseCoins * (isCritical ? 1.5 : 1)) / 5) * 5;
    const hintTokens = milestoneStars >= 60 ? 4 : milestoneStars >= 27 ? 3 : 2;
    const title =
      milestoneStars >= 60
        ? 'Apex Star Treasury'
        : milestoneStars >= 27
          ? 'Royal Star Vault'
          : 'Grand Star Parcel';

    return {
      kind: 'milestone',
      rarity,
      title,
      subtitle: `Unlocked at ★ ${milestoneStars} Total Stars`,
      coins,
      hintTokens,
      isCritical,
      milestoneStars,
    };
  }

  // Treasure Chest reward
  const tierLabel = getChestTierLabel(chestsOpened);
  const rarity: GiftRarity =
    chestsOpened >= 3
      ? pickRarity([
          ['rare', 38],
          ['epic', 42],
          ['legendary', 20],
        ])
      : pickRarity([
          ['rare', 58],
          ['epic', 32],
          ['legendary', 10],
        ]);

  const baseCoins = 420 + Math.min(chestsOpened, 10) * 45;
  const isCritical = Math.random() < 0.2;
  const rawCoins = baseCoins * RARITY_MULT[rarity] * (isCritical ? 2 : 1);
  const coins = Math.round(rawCoins / 5) * 5;
  const hintTokens = rarity === 'legendary' ? 3 : rarity === 'epic' ? 2 : 1;

  return {
    kind: 'chest',
    rarity,
    title: `${tierLabel} Opened!`,
    subtitle: isCritical ? '⚡ Double Jackpot Roll!' : `3-Win Treasure Vault #${chestsOpened + 1}`,
    coins,
    hintTokens,
    isCritical,
    chestTierLabel: tierLabel,
  };
}
