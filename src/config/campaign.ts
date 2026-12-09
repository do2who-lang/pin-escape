import { LevelBlueprint } from '../levels/types';

export type CastleSilhouette = 'outpost' | 'bastion' | 'clocktower' | 'foundry' | 'citadel';

export interface CastleDef {
  id: string;
  order: number;
  name: string;
  regionLabel: string;
  storyHook: string;
  bossName?: string;
  isFinalBoss?: boolean;
  silhouette: CastleSilhouette;
  accent: string;
  minLevelId: number;
  maxLevelId: number;
}

export interface ResolvedCastle extends CastleDef {
  levels: LevelBlueprint[];
}

export const CASTLES: CastleDef[] = [
  {
    id: 'outpost',
    order: 1,
    name: 'Outpost Keep',
    regionLabel: 'South Coast',
    storyHook: 'Breach the border garrison and begin your march north.',
    silhouette: 'outpost',
    accent: '#3b82f6',
    minLevelId: 1,
    maxLevelId: 8,
  },
  {
    id: 'bastion',
    order: 2,
    name: "Alchemist's Bastion",
    regionLabel: 'Venom Marsh',
    storyHook: 'Cross acid vats and burning oil canals to storm the lab.',
    silhouette: 'bastion',
    accent: '#10b981',
    minLevelId: 9,
    maxLevelId: 12,
  },
  {
    id: 'clocktower',
    order: 3,
    name: 'Clocktower Stronghold',
    regionLabel: 'Gear Ridge',
    storyHook: 'Climb three rigged stories and master split-pin routing.',
    silhouette: 'clocktower',
    accent: '#8b5cf6',
    minLevelId: 13,
    maxLevelId: 16,
  },
  {
    id: 'foundry',
    order: 4,
    name: 'Foundry Fortress',
    regionLabel: 'Ember Basin',
    storyHook: 'Survive pressurized flood valves and twin fire canals.',
    silhouette: 'foundry',
    accent: '#f59e0b',
    minLevelId: 17,
    maxLevelId: 21,
  },
  {
    id: 'citadel',
    order: 5,
    name: 'Apex Citadel',
    regionLabel: 'Crown Peak',
    storyHook: 'Storm the Sovereign’s fortress and end his reign.',
    bossName: 'The Iron Sovereign',
    isFinalBoss: true,
    silhouette: 'citadel',
    accent: '#e11d48',
    minLevelId: 22,
    maxLevelId: 26,
  },
];

const OVERFLOW_SILHOUETTES: CastleSilhouette[] = [
  'outpost',
  'bastion',
  'clocktower',
  'foundry',
  'citadel',
];

const OVERFLOW_ACCENTS = ['#0ea5e9', '#14b8a6', '#a855f7', '#f97316', '#f43f5e'];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function toRoman(n: number): string {
  return ROMAN_NUMERALS[n - 1] ?? String(n);
}

/**
 * Resolves levels into ordered campaign castles.
 * Matches explicit `level.castleId` first, then `minLevelId..maxLevelId`.
 * Any future levels added beyond configured CASTLES are automatically grouped
 * into 5-chamber expansion keeps so they appear on the map with zero extra wiring.
 */
export function resolveCampaignCastles(levels: LevelBlueprint[]): ResolvedCastle[] {
  const sortedLevels = [...levels].sort((a, b) => a.id - b.id);
  const buckets = new Map<string, LevelBlueprint[]>();
  for (const castle of CASTLES) {
    buckets.set(castle.id, []);
  }

  const overflowLevels: LevelBlueprint[] = [];

  for (const level of sortedLevels) {
    if (level.castleId && buckets.has(level.castleId)) {
      buckets.get(level.castleId)!.push(level);
      continue;
    }

    const matched = CASTLES.find(
      (c) => level.id >= c.minLevelId && level.id <= c.maxLevelId
    );
    if (matched) {
      buckets.get(matched.id)!.push(level);
    } else {
      overflowLevels.push(level);
    }
  }

  const resolved: ResolvedCastle[] = [];
  for (const castle of CASTLES) {
    const castleLevels = buckets.get(castle.id) ?? [];
    if (castleLevels.length > 0) {
      resolved.push({
        ...castle,
        levels: castleLevels,
      });
    }
  }

  // Synthesize expansion keeps in chunks of 5 for any future levels beyond CASTLES
  const CHUNK_SIZE = 5;
  for (let i = 0; i < overflowLevels.length; i += CHUNK_SIZE) {
    const chunk = overflowLevels.slice(i, i + CHUNK_SIZE);
    const idx = Math.floor(i / CHUNK_SIZE) + 1;
    resolved.push({
      id: `frontier_${idx}`,
      order: resolved.length + 1,
      name: `Uncharted Keep ${toRoman(idx)}`,
      regionLabel: 'Beyond the Peaks',
      storyHook: 'Push into newly charted strongholds beyond the Sovereign’s reach.',
      silhouette: OVERFLOW_SILHOUETTES[(idx - 1) % OVERFLOW_SILHOUETTES.length],
      accent: OVERFLOW_ACCENTS[(idx - 1) % OVERFLOW_ACCENTS.length],
      minLevelId: chunk[0].id,
      maxLevelId: chunk[chunk.length - 1].id,
      levels: chunk,
    });
  }

  return resolved;
}

export function getCastleForLevel(
  level: LevelBlueprint,
  castles?: ResolvedCastle[]
): ResolvedCastle | undefined {
  const list = castles ?? resolveCampaignCastles([level]);
  return list.find((c) => c.levels.some((l) => l.id === level.id));
}

export function getWarriorRank(totalStars: number, maxStars: number): string {
  const ratio = maxStars > 0 ? totalStars / maxStars : 0;
  if (ratio >= 0.85) return '⚡ Sovereign Slayer';
  if (ratio >= 0.62) return '👑 Warlord';
  if (ratio >= 0.38) return '🔥 Siege Breaker';
  if (ratio >= 0.18) return '🛡️ Vanguard';
  return '⚔️ Squire';
}
