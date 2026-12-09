import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CastleChambersPanel } from '../components/CastleChambersPanel';
import { GiftOpeningModal, GiftRequest } from '../components/GiftOpeningModal';
import { KingdomMap } from '../components/KingdomMap';
import {
  getCastleForLevel,
  getWarriorRank,
  resolveCampaignCastles,
  ResolvedCastle,
} from '../config/campaign';
import { getChestTierLabel, GiftReward } from '../config/gifts';
import { LEVELS } from '../levels/levels';
import { useGameStore } from '../store/GameStoreProvider';

export default function KingdomMapScreen() {
  const {
    highestUnlocked,
    starsByLevel,
    totalStars,
    coins,
    streak,
    hintTokens,
    chestProgress,
    pendingChests,
    chestsOpened,
    dailyGiftStreak,
    dailyGiftAvailable,
    nextClaimableMilestone,
    nextUpcomingMilestone,
    hapticsEnabled,
    assets,
    claimGift,
  } = useGameStore();

  const castles = useMemo(() => resolveCampaignCastles(LEVELS), []);
  const maxStars = LEVELS.length * 3;
  const nextLevelId = Math.min(LEVELS.length, highestUnlocked);
  const nextLevel = LEVELS[nextLevelId - 1] ?? LEVELS[0];
  const activeCastle = useMemo(
    () => getCastleForLevel(nextLevel, castles) ?? castles[0],
    [nextLevel, castles]
  );

  const clearedLevelsCount = useMemo(
    () => LEVELS.filter((l) => (starsByLevel[l.id] ?? 0) > 0).length,
    [starsByLevel]
  );

  const [focusedCastleId, setFocusedCastleId] = useState<string>(activeCastle.id);
  const [lockedToast, setLockedToast] = useState<string | null>(null);
  const [giftRequest, setGiftRequest] = useState<GiftRequest | null>(null);
  const [displayedCoins, setDisplayedCoins] = useState(coins);

  useEffect(() => {
    setFocusedCastleId(activeCastle.id);
  }, [activeCastle.id]);

  const focusedCastle = useMemo(
    () => castles.find((c) => c.id === focusedCastleId) ?? activeCastle,
    [castles, focusedCastleId, activeCastle]
  );

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ambient & interactive UI animations (all useNativeDriver: true)
  const giftWobble = useRef(new Animated.Value(0)).current;
  const giftHop = useRef(new Animated.Value(0)).current;
  const badgePulse = useRef(new Animated.Value(1)).current;
  const coinPillScale = useRef(new Animated.Value(1)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const contentSlide = useRef(new Animated.Value(12)).current;

  const rankTitle = getWarriorRank(totalStars, maxStars);
  const overallStarPct = Math.min(100, Math.round((totalStars / Math.max(1, maxStars)) * 100));
  const nextDailyDay = dailyGiftAvailable ? Math.max(1, dailyGiftStreak + 1) : dailyGiftStreak;
  const chestTierLabel = getChestTierLabel(chestsOpened);

  const isBossChamber = Boolean(
    activeCastle?.isFinalBoss &&
      nextLevelId === activeCastle.levels[activeCastle.levels.length - 1]?.id
  );
  const hasCustomSkin = Boolean(assets.characterUri || assets.globalBackgroundUri);

  // Smooth coin counter rollup on balance change
  useEffect(() => {
    if (coins === displayedCoins) return;
    const start = displayedCoins;
    const diff = coins - start;
    if (Math.abs(diff) <= 5) {
      setDisplayedCoins(coins);
      return;
    }
    let step = 0;
    const steps = 16;
    const iv = setInterval(() => {
      step++;
      setDisplayedCoins(Math.round(start + (diff * step) / steps));
      if (step >= steps) {
        setDisplayedCoins(coins);
        clearInterval(iv);
      }
    }, 24);
    return () => clearInterval(iv);
  }, [coins]);

  // Entrance & ambient animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(contentSlide, {
        toValue: 0,
        friction: 7.5,
        tension: 85,
        useNativeDriver: true,
      }),
    ]).start();

    const wobbleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(giftWobble, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.timing(giftWobble, { toValue: -1, duration: 110, useNativeDriver: true }),
        Animated.timing(giftWobble, { toValue: 0.7, duration: 95, useNativeDriver: true }),
        Animated.timing(giftWobble, { toValue: 0, duration: 140, useNativeDriver: true }),
        Animated.delay(950),
      ])
    );
    wobbleLoop.start();

    const hopLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(giftHop, {
          toValue: -4,
          duration: 280,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(giftHop, {
          toValue: 0,
          duration: 280,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(840),
      ])
    );
    hopLoop.start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(badgePulse, {
          toValue: 1.05,
          duration: 620,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(badgePulse, {
          toValue: 1,
          duration: 620,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => {
      wobbleLoop.stop();
      hopLoop.stop();
      pulseLoop.stop();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleGiftClose = (reward: GiftReward | null) => {
    setGiftRequest(null);
    if (reward) {
      Animated.sequence([
        Animated.timing(coinPillScale, { toValue: 1.24, duration: 140, useNativeDriver: true }),
        Animated.spring(coinPillScale, {
          toValue: 1,
          friction: 4.5,
          tension: 160,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const handleLockedCastlePress = (
    castle: ResolvedCastle,
    prevCastle: ResolvedCastle | null
  ) => {
    if (hapticsEnabled && Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
    const msg = prevCastle
      ? `Conquer ${prevCastle.name} to unlock ${castle.name}!`
      : `Unlock earlier chambers to reach ${castle.name}!`;
    setLockedToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setLockedToast(null), 2400);
  };

  const wobbleDeg = giftWobble.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-10deg', '10deg'],
  });

  return (
    <LinearGradient
      colors={['#2b78b8', '#52a7df', '#72b886', '#3d6b4b']}
      locations={[0, 0.34, 0.7, 1]}
      style={styles.worldBg}
    >
      {/* Soft distant cloud puffs */}
      <View pointerEvents="none" style={styles.cloudLeft} />
      <View pointerEvents="none" style={styles.cloudRight} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        {/* Top Warrior & Currency HUD */}
        <View style={styles.header}>
          <View style={styles.titleCol}>
            <Text style={styles.eyebrow}>{rankTitle.toUpperCase()}</Text>
            <Text style={styles.title}>Pin Escape</Text>
            <View style={styles.masterBarTrack}>
              <View style={[styles.masterBarFill, { width: `${overallStarPct}%` }]} />
            </View>
          </View>

          <View style={styles.headerActions}>
            {streak > 0 && (
              <View style={styles.streakPill}>
                <Text style={styles.streakText}>🔥 {streak}</Text>
              </View>
            )}
            <Animated.View style={[styles.coinPill, { transform: [{ scale: coinPillScale }] }]}>
              <Text style={styles.coinText}>🪙 {displayedCoins}</Text>
            </Animated.View>
            <View style={styles.hintPill}>
              <Text style={styles.hintPillText}>💡 {hintTokens}</Text>
            </View>
            <View style={styles.starPill}>
              <Text style={styles.starText}>★ {totalStars}</Text>
            </View>
            <Pressable
              onPress={() => router.push('/customize')}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Text style={styles.iconBtnText}>🎨</Text>
            </Pressable>
          </View>
        </View>

        {/* Zero-Vertical-Scroll Single-Screen Hub */}
        <Animated.View
          style={[
            styles.mainCol,
            { opacity: contentFade, transform: [{ translateY: contentSlide }] },
          ]}
        >
          {/* Taped Sticky-Note Quest Objective */}
          <View style={styles.noteContainer}>
            <View pointerEvents="none" style={styles.maskingTape} />
            <View style={styles.questNote}>
              <View pointerEvents="none" style={styles.perforationRow}>
                {Array.from({ length: 12 }).map((_, i) => (
                  <View key={i} style={styles.perfHole} />
                ))}
              </View>

              <View style={styles.questBody}>
                <View style={styles.questTextCol}>
                  <Text style={styles.questEyebrow} numberOfLines={1}>
                    CASTLE {activeCastle.order} • {activeCastle.name.toUpperCase()}
                  </Text>
                  <Text style={styles.questTitle} numberOfLines={1}>
                    Ch. {nextLevelId}: {nextLevel.name}
                  </Text>
                  <Text style={styles.questSub} numberOfLines={1}>
                    {activeCastle.storyHook}
                  </Text>
                </View>

                <Animated.View style={{ transform: [{ scale: badgePulse }] }}>
                  <Pressable
                    onPress={() => router.push(`/play/${nextLevelId}`)}
                    style={({ pressed }) => [styles.questCtaWrap, pressed && styles.pressed]}
                  >
                    <LinearGradient
                      colors={
                        isBossChamber
                          ? ['#e11d48', '#be123c']
                          : ['#22c55e', '#16a34a']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.questCta}
                    >
                      <Text style={styles.questCtaText}>
                        {isBossChamber ? 'Boss ▶' : `Play #${nextLevelId} ▶`}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>

          {/* Compact Supply Dock (Daily Gift + Treasure Chest) */}
          <View style={styles.giftRow}>
            <Pressable
              disabled={!dailyGiftAvailable}
              onPress={() => setGiftRequest({ kind: 'daily' })}
              style={({ pressed }) => [
                styles.giftTileWrap,
                pressed && dailyGiftAvailable && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={
                  dailyGiftAvailable
                    ? ['#f43f5e', '#be123c']
                    : ['rgba(30, 41, 59, 0.72)', 'rgba(15, 23, 42, 0.84)']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.giftTile,
                  dailyGiftAvailable ? styles.giftTileReadyDaily : styles.giftTileDone,
                ]}
              >
                <Animated.Text
                  style={[
                    styles.giftTileIcon,
                    dailyGiftAvailable && {
                      transform: [{ translateY: giftHop }, { rotate: wobbleDeg }],
                    },
                  ]}
                >
                  {dailyGiftAvailable ? '🎁' : '✅'}
                </Animated.Text>
                <View style={styles.giftInfoCol}>
                  <Text style={styles.giftTileTitle}>Daily Gift</Text>
                  <Text style={styles.giftTileSub} numberOfLines={1}>
                    {dailyGiftAvailable ? `Day ${nextDailyDay} ready` : `${dailyGiftStreak}d streak`}
                  </Text>
                </View>
                {dailyGiftAvailable && (
                  <View style={styles.claimChip}>
                    <Text style={styles.claimChipText}>CLAIM</Text>
                  </View>
                )}
              </LinearGradient>
            </Pressable>

            <Pressable
              disabled={pendingChests <= 0}
              onPress={() => setGiftRequest({ kind: 'chest' })}
              style={({ pressed }) => [
                styles.giftTileWrap,
                pressed && pendingChests > 0 && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={
                  pendingChests > 0
                    ? ['#f59e0b', '#b45309']
                    : ['rgba(30, 41, 59, 0.72)', 'rgba(15, 23, 42, 0.84)']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.giftTile,
                  pendingChests > 0 ? styles.giftTileReadyChest : styles.giftTileDone,
                ]}
              >
                <Animated.Text
                  style={[
                    styles.giftTileIcon,
                    pendingChests > 0 && {
                      transform: [{ translateY: giftHop }, { rotate: wobbleDeg }],
                    },
                  ]}
                >
                  🧰
                </Animated.Text>
                <View style={styles.giftInfoCol}>
                  <Text style={styles.giftTileTitle} numberOfLines={1}>
                    {chestTierLabel}
                  </Text>
                  {pendingChests > 0 ? (
                    <Text style={styles.giftTileSub}>
                      {pendingChests > 1 ? `×${pendingChests} ready!` : 'Tap to unbox!'}
                    </Text>
                  ) : (
                    <View style={styles.pipRow}>
                      {[0, 1, 2].map((idx) => (
                        <View
                          key={idx}
                          style={[styles.pip, idx < chestProgress && styles.pipFilled]}
                        />
                      ))}
                      <Text style={styles.pipLabel}>{chestProgress}/3</Text>
                    </View>
                  )}
                </View>
                {pendingChests > 0 && (
                  <View style={styles.claimChipGold}>
                    <Text style={styles.claimChipGoldText}>OPEN</Text>
                  </View>
                )}
              </LinearGradient>
            </Pressable>
          </View>

          {/* Star Milestone Vault Banner (only when claimable) */}
          {nextClaimableMilestone !== null && (
            <Pressable
              onPress={() =>
                setGiftRequest({ kind: 'milestone', milestoneStars: nextClaimableMilestone })
              }
              style={({ pressed }) => [styles.milestoneBannerWrap, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#9333ea', '#6d28d9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.milestoneBannerReady}
              >
                <Animated.Text
                  style={[
                    styles.milestoneIcon,
                    { transform: [{ translateY: giftHop }, { rotate: wobbleDeg }] },
                  ]}
                >
                  👑
                </Animated.Text>
                <View style={styles.milestoneTextCol}>
                  <Text style={styles.milestoneTitleReady}>
                    STAR VAULT UNLOCKED (★ {nextClaimableMilestone})!
                  </Text>
                  <Text style={styles.milestoneSubReady}>
                    Tap to unbox coins + free hint tokens
                  </Text>
                </View>
                <View style={styles.claimChipGold}>
                  <Text style={styles.claimChipGoldText}>UNBOX!</Text>
                </View>
              </LinearGradient>
            </Pressable>
          )}

          {/* Horizontal Parchment Kingdom Map */}
          <KingdomMap
            castles={castles}
            highestUnlocked={highestUnlocked}
            starsByLevel={starsByLevel}
            totalLevels={LEVELS.length}
            clearedLevelsCount={clearedLevelsCount}
            selectedCastleId={focusedCastle.id}
            lockedToast={lockedToast}
            onSelectCastle={(castle) => {
              if (hapticsEnabled && Platform.OS !== 'web') {
                Haptics.selectionAsync().catch(() => {});
              }
              setFocusedCastleId(castle.id);
            }}
            onLockedCastlePress={handleLockedCastlePress}
          />

          {/* Inline Castle Chambers Panel (fills remaining screen height!) */}
          <CastleChambersPanel
            castle={focusedCastle}
            highestUnlocked={highestUnlocked}
            starsByLevel={starsByLevel}
            roomBackgroundUris={assets.roomBackgroundUris}
            onSelectLevel={(levelId) => router.push(`/play/${levelId}`)}
          />

          {/* Compact Bottom Footer Strip */}
          {(nextClaimableMilestone === null && nextUpcomingMilestone !== null) || hasCustomSkin ? (
            <View style={styles.footerRow}>
              {nextClaimableMilestone === null && nextUpcomingMilestone !== null && (
                <View style={styles.milestoneTeaser}>
                  <Text style={styles.milestoneTeaserIcon}>✨</Text>
                  <View style={styles.milestoneTextCol}>
                    <Text style={styles.milestoneTeaserText} numberOfLines={1}>
                      Next Vault ★ {nextUpcomingMilestone} ({totalStars}/{nextUpcomingMilestone})
                    </Text>
                    <View style={styles.milestoneBarTrack}>
                      <View
                        style={[
                          styles.milestoneBarFill,
                          {
                            width: `${Math.min(
                              100,
                              Math.round((totalStars / nextUpcomingMilestone) * 100)
                            )}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              )}

              {hasCustomSkin && (
                <Pressable
                  onPress={() => router.push('/customize')}
                  style={({ pressed }) => [styles.customPill, pressed && styles.pressed]}
                >
                  <Text style={styles.customPillText}>🎨 PNG</Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </Animated.View>
      </SafeAreaView>

      {/* Interactive 3-Tap Gift Unboxing Modal */}
      <GiftOpeningModal
        request={giftRequest}
        hapticsEnabled={hapticsEnabled}
        onClaim={claimGift}
        onClose={handleGiftClose}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  worldBg: {
    flex: 1,
  },
  cloudLeft: {
    position: 'absolute',
    top: 46,
    left: -26,
    width: 140,
    height: 60,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  cloudRight: {
    position: 'absolute',
    top: 86,
    right: -30,
    width: 165,
    height: 66,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  safe: {
    flex: 1,
    paddingHorizontal: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 8,
    gap: 8,
  },
  titleCol: { flex: 1, paddingRight: 4 },
  eyebrow: {
    color: '#fef08a',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.9,
    textShadowColor: 'rgba(15, 23, 42, 0.45)',
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  title: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(15, 23, 42, 0.35)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 2 },
  },
  masterBarTrack: {
    marginTop: 3,
    height: 4.5,
    width: '90%',
    maxWidth: 132,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
    overflow: 'hidden',
  },
  masterBarFill: {
    height: '100%',
    backgroundColor: '#fde047',
    borderRadius: 999,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 5,
  },
  streakPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(251, 146, 60, 0.65)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
  },
  streakText: { color: '#fdba74', fontSize: 11, fontWeight: '900' },
  coinPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  coinText: { color: '#fef08a', fontSize: 11.5, fontWeight: '900' },
  hintPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.6)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
  },
  hintPillText: { color: '#bae6fd', fontSize: 11, fontWeight: '900' },
  starPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  starText: { color: '#fde047', fontSize: 11, fontWeight: '900' },
  iconBtn: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    width: 30,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: { fontSize: 13 },

  mainCol: {
    flex: 1,
    paddingBottom: 6,
  },
  noteContainer: {
    position: 'relative',
    marginBottom: 8,
    paddingTop: 6,
  },
  maskingTape: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 62,
    height: 14,
    borderRadius: 3,
    backgroundColor: 'rgba(241, 231, 196, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(166, 145, 108, 0.55)',
    transform: [{ rotate: '-3deg' }],
    zIndex: 4,
  },
  questNote: {
    backgroundColor: '#fbf4df',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#bca47b',
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 9,
    transform: [{ rotate: '-0.5deg' }],
    shadowColor: '#1e1b18',
    shadowOpacity: 0.22,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  perforationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
    paddingHorizontal: 4,
  },
  perfHole: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(141, 114, 76, 0.26)',
  },
  questBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  questTextCol: {
    flex: 1,
  },
  questEyebrow: {
    color: '#8b3a2b',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  questTitle: {
    color: '#3d2817',
    fontSize: 15.5,
    fontWeight: '900',
    marginTop: 1,
  },
  questSub: {
    color: '#6b5235',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  questCtaWrap: {
    borderRadius: 12,
    shadowColor: '#15803d',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  questCta: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  questCtaText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '900',
  },

  giftRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  giftTileWrap: { flex: 1 },
  giftTile: {
    borderRadius: 13,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  giftTileReadyDaily: {
    borderColor: 'rgba(253, 164, 175, 0.85)',
  },
  giftTileReadyChest: {
    borderColor: 'rgba(253, 224, 71, 0.85)',
  },
  giftTileDone: {
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  giftTileIcon: { fontSize: 18 },
  giftInfoCol: { flex: 1 },
  giftTileTitle: { color: '#f8fafc', fontSize: 11.5, fontWeight: '900' },
  giftTileSub: { color: '#e2e8f0', fontSize: 10, fontWeight: '600' },
  claimChip: {
    backgroundColor: '#fde047',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 7,
  },
  claimChipText: { color: '#4c0519', fontSize: 8.5, fontWeight: '900' },
  claimChipGold: {
    backgroundColor: '#fde047',
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 7,
  },
  claimChipGoldText: { color: '#1e1b4b', fontSize: 8.5, fontWeight: '900' },
  pipRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1.5 },
  pip: {
    width: 7.5,
    height: 7.5,
    borderRadius: 4,
    backgroundColor: 'rgba(148, 163, 184, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  pipFilled: {
    backgroundColor: '#facc15',
    borderColor: '#fef9c3',
  },
  pipLabel: {
    color: '#cbd5e1',
    fontSize: 9.5,
    fontWeight: '700',
    marginLeft: 2,
  },

  milestoneBannerWrap: { marginBottom: 8 },
  milestoneBannerReady: {
    borderRadius: 13,
    paddingHorizontal: 11,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(233, 213, 255, 0.75)',
  },
  milestoneIcon: { fontSize: 18 },
  milestoneTextCol: { flex: 1, gap: 3 },
  milestoneTitleReady: { color: '#fef08a', fontSize: 11, fontWeight: '900' },
  milestoneSubReady: { color: '#e9d5ff', fontSize: 10, fontWeight: '600' },

  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  milestoneTeaser: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  milestoneTeaserIcon: { fontSize: 14 },
  milestoneTeaserText: { color: '#f1f5f9', fontSize: 10.5, fontWeight: '800' },
  milestoneBarTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    overflow: 'hidden',
  },
  milestoneBarFill: {
    height: '100%',
    backgroundColor: '#fde047',
    borderRadius: 999,
  },
  customPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    borderColor: 'rgba(186, 230, 253, 0.42)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  customPillText: { color: '#bae6fd', fontSize: 11, fontWeight: '900' },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
});
