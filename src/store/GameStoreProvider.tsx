import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BUNDLED_BACKGROUNDS, BUNDLED_CHARACTERS } from '../config/assets';
import {
  getLocalDateKey,
  GiftKind,
  GiftReward,
  isYesterday,
  rollGiftReward,
  STAR_MILESTONES,
} from '../config/gifts';
import { ResolvedAssetPayload } from '../game/buildGameHtml';
import { LEVELS } from '../levels/levels';
import { CustomAssetsConfig, LevelBlueprint } from '../levels/types';
import { normalizeUserImageUri, resolveBundledImageToUri } from '../utils/imageResolver';

const STORAGE_KEY = 'pin_escape_state_v1';

interface PersistedState {
  highestUnlocked: number;
  starsByLevel: Record<number, number>;
  coins: number;
  streak: number;
  bestStreak: number;
  chestProgress: number; // 0..2, fills to 3 -> pendingChests++
  pendingChests: number;
  chestsOpened: number;
  hintTokens: number;
  lastDailyGiftDate: string | null;
  dailyGiftStreak: number;
  claimedStarMilestones: number[];
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  assets: CustomAssetsConfig;
}

const DEFAULT_ASSETS: CustomAssetsConfig = {
  globalBackgroundUri: null,
  roomBackgroundUris: {},
  characterUri: null,
  enemyUri: null,
  characterScale: 1,
  backgroundDim: 0.14,
};

const DEFAULT_STATE: PersistedState = {
  highestUnlocked: 1,
  starsByLevel: {},
  coins: 0,
  streak: 0,
  bestStreak: 0,
  chestProgress: 0,
  pendingChests: 0,
  chestsOpened: 0,
  hintTokens: 3,
  lastDailyGiftDate: null,
  dailyGiftStreak: 0,
  claimedStarMilestones: [],
  soundEnabled: true,
  hapticsEnabled: true,
  assets: DEFAULT_ASSETS,
};

interface GameStoreContextValue {
  ready: boolean;
  highestUnlocked: number;
  starsByLevel: Record<number, number>;
  totalStars: number;
  coins: number;
  streak: number;
  bestStreak: number;
  chestProgress: number;
  pendingChests: number;
  chestsOpened: number;
  hintTokens: number;
  lastDailyGiftDate: string | null;
  dailyGiftStreak: number;
  dailyGiftAvailable: boolean;
  claimedStarMilestones: number[];
  nextClaimableMilestone: number | null;
  nextUpcomingMilestone: number | null;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  assets: CustomAssetsConfig;
  recordLevelWin: (levelId: number, stars: number, earnedCoins: number) => void;
  addBonusCoins: (amount: number) => void;
  claimTreasureChest: (bonusCoins: number) => void;
  claimGift: (kind: GiftKind, milestoneStars?: number) => GiftReward | null;
  consumeHintToken: () => boolean;
  recordLevelFail: () => void;
  setSoundEnabled: (v: boolean) => void;
  setHapticsEnabled: (v: boolean) => void;
  updateAssets: (patch: Partial<CustomAssetsConfig>) => void;
  setRoomBackground: (levelId: number, uri: string | null) => void;
  resetAssets: () => void;
  unlockAllLevels: () => void;
  resetProgress: () => void;
  resolveAssetsForLevel: (level: LevelBlueprint) => Promise<ResolvedAssetPayload>;
}

const GameStoreContext = createContext<GameStoreContextValue | null>(null);

export function GameStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        const rawProgress = parsed.chestProgress ?? 0;
        const convertedPending = rawProgress >= 3 ? Math.floor(rawProgress / 3) : 0;
        setState({
          highestUnlocked: parsed.highestUnlocked ?? 1,
          starsByLevel: parsed.starsByLevel ?? {},
          coins: parsed.coins ?? 0,
          streak: parsed.streak ?? 0,
          bestStreak: parsed.bestStreak ?? 0,
          chestProgress: rawProgress >= 3 ? rawProgress % 3 : rawProgress,
          pendingChests: (parsed.pendingChests ?? 0) + convertedPending,
          chestsOpened: parsed.chestsOpened ?? 0,
          hintTokens: parsed.hintTokens ?? 3,
          lastDailyGiftDate: parsed.lastDailyGiftDate ?? null,
          dailyGiftStreak: parsed.dailyGiftStreak ?? 0,
          claimedStarMilestones: Array.isArray(parsed.claimedStarMilestones)
            ? parsed.claimedStarMilestones
            : [],
          soundEnabled: parsed.soundEnabled ?? true,
          hapticsEnabled: parsed.hapticsEnabled ?? true,
          assets: { ...DEFAULT_ASSETS, ...(parsed.assets ?? {}) },
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const recordLevelWin = useCallback(
    (levelId: number, stars: number, earnedCoins: number) => {
      persist((prev) => {
        const prevStars = prev.starsByLevel[levelId] ?? 0;
        const nextUnlock = Math.min(LEVELS.length, Math.max(prev.highestUnlocked, levelId + 1));
        const nextStreak = prev.streak + 1;
        const nextRaw = prev.chestProgress + 1;
        const earnedChest = nextRaw >= 3 ? 1 : 0;
        return {
          ...prev,
          highestUnlocked: nextUnlock,
          coins: prev.coins + Math.max(10, earnedCoins),
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          chestProgress: nextRaw >= 3 ? nextRaw - 3 : nextRaw,
          pendingChests: prev.pendingChests + earnedChest,
          starsByLevel: {
            ...prev.starsByLevel,
            [levelId]: Math.max(prevStars, stars),
          },
        };
      });
    },
    [persist]
  );

  const addBonusCoins = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      persist((prev) => ({ ...prev, coins: prev.coins + amount }));
    },
    [persist]
  );

  const claimTreasureChest = useCallback(
    (bonusCoins: number) => {
      persist((prev) => ({
        ...prev,
        coins: prev.coins + bonusCoins,
        chestProgress: 0,
        pendingChests: Math.max(0, prev.pendingChests - 1),
        chestsOpened: prev.chestsOpened + 1,
      }));
    },
    [persist]
  );

  const totalStars = useMemo(
    () => Object.values(state.starsByLevel).reduce((sum, s) => sum + s, 0),
    [state.starsByLevel]
  );

  const claimGift = useCallback(
    (kind: GiftKind, milestoneStars?: number): GiftReward | null => {
      const todayKey = getLocalDateKey();

      if (kind === 'daily') {
        if (state.lastDailyGiftDate === todayKey) return null;
        const nextDailyStreak = isYesterday(state.lastDailyGiftDate, todayKey)
          ? state.dailyGiftStreak + 1
          : 1;
        const reward = rollGiftReward({
          kind: 'daily',
          dailyStreak: nextDailyStreak,
          chestsOpened: state.chestsOpened,
        });
        persist((prev) => ({
          ...prev,
          coins: prev.coins + reward.coins,
          hintTokens: prev.hintTokens + reward.hintTokens,
          lastDailyGiftDate: todayKey,
          dailyGiftStreak: nextDailyStreak,
        }));
        return reward;
      }

      if (kind === 'milestone') {
        const target = milestoneStars ?? 0;
        if (!target || totalStars < target || state.claimedStarMilestones.includes(target)) {
          return null;
        }
        const reward = rollGiftReward({
          kind: 'milestone',
          dailyStreak: state.dailyGiftStreak,
          chestsOpened: state.chestsOpened,
          milestoneStars: target,
        });
        persist((prev) => ({
          ...prev,
          coins: prev.coins + reward.coins,
          hintTokens: prev.hintTokens + reward.hintTokens,
          claimedStarMilestones: prev.claimedStarMilestones.includes(target)
            ? prev.claimedStarMilestones
            : [...prev.claimedStarMilestones, target],
        }));
        return reward;
      }

      // Treasure chest gift
      if (state.pendingChests <= 0) return null;
      const reward = rollGiftReward({
        kind: 'chest',
        dailyStreak: state.dailyGiftStreak,
        chestsOpened: state.chestsOpened,
      });
      persist((prev) => ({
        ...prev,
        coins: prev.coins + reward.coins,
        hintTokens: prev.hintTokens + reward.hintTokens,
        pendingChests: Math.max(0, prev.pendingChests - 1),
        chestsOpened: prev.chestsOpened + 1,
      }));
      return reward;
    },
    [state.lastDailyGiftDate, state.dailyGiftStreak, state.chestsOpened, state.claimedStarMilestones, state.pendingChests, totalStars, persist]
  );

  const consumeHintToken = useCallback((): boolean => {
    if (state.hintTokens <= 0) return false;
    persist((prev) => ({
      ...prev,
      hintTokens: Math.max(0, prev.hintTokens - 1),
    }));
    return true;
  }, [state.hintTokens, persist]);

  const recordLevelFail = useCallback(() => {
    persist((prev) => ({ ...prev, streak: 0 }));
  }, [persist]);

  const setSoundEnabled = useCallback(
    (v: boolean) => persist((p) => ({ ...p, soundEnabled: v })),
    [persist]
  );

  const setHapticsEnabled = useCallback(
    (v: boolean) => persist((p) => ({ ...p, hapticsEnabled: v })),
    [persist]
  );

  const updateAssets = useCallback(
    (patch: Partial<CustomAssetsConfig>) =>
      persist((p) => ({ ...p, assets: { ...p.assets, ...patch } })),
    [persist]
  );

  const setRoomBackground = useCallback(
    (levelId: number, uri: string | null) =>
      persist((p) => ({
        ...p,
        assets: {
          ...p.assets,
          roomBackgroundUris: {
            ...p.assets.roomBackgroundUris,
            [levelId]: uri,
          },
        },
      })),
    [persist]
  );

  const resetAssets = useCallback(
    () => persist((p) => ({ ...p, assets: DEFAULT_ASSETS })),
    [persist]
  );

  const unlockAllLevels = useCallback(
    () => persist((p) => ({ ...p, highestUnlocked: LEVELS.length })),
    [persist]
  );

  const resetProgress = useCallback(
    () =>
      persist((p) => ({
        ...p,
        highestUnlocked: 1,
        starsByLevel: {},
        coins: 0,
        streak: 0,
        chestProgress: 0,
        pendingChests: 0,
        chestsOpened: 0,
        hintTokens: 3,
        lastDailyGiftDate: null,
        dailyGiftStreak: 0,
        claimedStarMilestones: [],
      })),
    [persist]
  );

  const resolveAssetsForLevel = useCallback(
    async (level: LevelBlueprint): Promise<ResolvedAssetPayload> => {
      // Priority: 1) Runtime per-room PNG -> 2) Runtime global PNG -> 3) Bundled theme PNG -> 4) Bundled default PNG -> null (Soft 3D procedural)
      const runtimeRoomBg = state.assets.roomBackgroundUris[level.id];
      const runtimeGlobalBg = state.assets.globalBackgroundUri;

      let backgroundUri: string | null = null;
      if (runtimeRoomBg) {
        backgroundUri = await normalizeUserImageUri(runtimeRoomBg);
      } else if (runtimeGlobalBg) {
        backgroundUri = await normalizeUserImageUri(runtimeGlobalBg);
      } else {
        const bundledThemeBg = BUNDLED_BACKGROUNDS[level.theme] ?? BUNDLED_BACKGROUNDS.default ?? null;
        backgroundUri = await resolveBundledImageToUri(bundledThemeBg);
      }

      const characterUri = state.assets.characterUri
        ? await normalizeUserImageUri(state.assets.characterUri)
        : await resolveBundledImageToUri(BUNDLED_CHARACTERS.hero);

      const enemyUri = state.assets.enemyUri
        ? await normalizeUserImageUri(state.assets.enemyUri)
        : await resolveBundledImageToUri(BUNDLED_CHARACTERS.enemy);

      return {
        backgroundUri,
        characterUri,
        enemyUri,
        characterScale: state.assets.characterScale,
        backgroundDim: state.assets.backgroundDim,
      };
    },
    [state.assets]
  );

  const todayKey = getLocalDateKey();
  const dailyGiftAvailable = state.lastDailyGiftDate !== todayKey;
  const nextClaimableMilestone = useMemo(
    () =>
      STAR_MILESTONES.find(
        (m) => totalStars >= m && !state.claimedStarMilestones.includes(m)
      ) ?? null,
    [totalStars, state.claimedStarMilestones]
  );
  const nextUpcomingMilestone = useMemo(
    () => STAR_MILESTONES.find((m) => !state.claimedStarMilestones.includes(m)) ?? null,
    [state.claimedStarMilestones]
  );

  return (
    <GameStoreContext.Provider
      value={{
        ready,
        highestUnlocked: state.highestUnlocked,
        starsByLevel: state.starsByLevel,
        totalStars,
        coins: state.coins,
        streak: state.streak,
        bestStreak: state.bestStreak,
        chestProgress: state.chestProgress,
        pendingChests: state.pendingChests,
        chestsOpened: state.chestsOpened,
        hintTokens: state.hintTokens,
        lastDailyGiftDate: state.lastDailyGiftDate,
        dailyGiftStreak: state.dailyGiftStreak,
        dailyGiftAvailable,
        claimedStarMilestones: state.claimedStarMilestones,
        nextClaimableMilestone,
        nextUpcomingMilestone,
        soundEnabled: state.soundEnabled,
        hapticsEnabled: state.hapticsEnabled,
        assets: state.assets,
        recordLevelWin,
        addBonusCoins,
        claimTreasureChest,
        claimGift,
        consumeHintToken,
        recordLevelFail,
        setSoundEnabled,
        setHapticsEnabled,
        updateAssets,
        setRoomBackground,
        resetAssets,
        unlockAllLevels,
        resetProgress,
        resolveAssetsForLevel,
      }}
    >
      {children}
    </GameStoreContext.Provider>
  );
}

export function useGameStore(): GameStoreContextValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) throw new Error('useGameStore must be used inside GameStoreProvider');
  return ctx;
}
