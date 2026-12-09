import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameStage, GameStageHandle } from '../../components/GameStage';
import { VictoryOverlay } from '../../components/VictoryOverlay';
import { ROOM_THEMES } from '../../config/assets';
import { ResolvedAssetPayload } from '../../game/buildGameHtml';
import { getLevelById, LEVELS } from '../../levels/levels';
import { useGameStore } from '../../store/GameStoreProvider';

export default function PlayRoomScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const levelId = Number(params.id) || 1;
  const level = useMemo(() => getLevelById(levelId), [levelId]);
  const theme = ROOM_THEMES[level.theme];

  const {
    soundEnabled,
    hapticsEnabled,
    streak,
    chestProgress,
    pendingChests,
    hintTokens,
    assets,
    recordLevelWin,
    addBonusCoins,
    claimGift,
    consumeHintToken,
    recordLevelFail,
    resolveAssetsForLevel,
  } = useGameStore();

  const stageRef = useRef<GameStageHandle>(null);
  const [resolvedAssets, setResolvedAssets] = useState<ResolvedAssetPayload | null>(null);
  const [moves, setMoves] = useState(0);
  const [showHintText, setShowHintText] = useState(false);
  const [comboBanner, setComboBanner] = useState<{ combo: number; label: string } | null>(null);
  const [outcome, setOutcome] = useState<{
    status: 'won' | 'lost';
    reason: string;
    moves: number;
    stars: number;
    earnedCoins: number;
    streakAfter: number;
    chestAfter: number;
    pendingChestsAfter: number;
    justEarnedChest: boolean;
  } | null>(null);

  const comboTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    resolveAssetsForLevel(level).then((res) => {
      if (active) setResolvedAssets(res);
    });
    return () => {
      active = false;
    };
  }, [level, assets, resolveAssetsForLevel]);

  useEffect(() => {
    setMoves(0);
    setOutcome(null);
    setShowHintText(false);
    setComboBanner(null);
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
  }, [level.id]);

  useEffect(() => {
    return () => {
      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, []);

  const handleCombo = useCallback((combo: number, label: string) => {
    setComboBanner({ combo, label });
    if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
    comboTimerRef.current = setTimeout(() => setComboBanner(null), 1600);
  }, []);

  const handleStatusChange = useCallback(
    (
      status: 'won' | 'lost',
      reason: string,
      finalMoves: number,
      stars: number,
      earnedCoins: number
    ) => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);

      if (status === 'won') {
        const nextStreak = streak + 1;
        const nextRaw = chestProgress + 1;
        const justEarnedChest = nextRaw >= 3;
        const nextChest = justEarnedChest ? 3 : nextRaw;
        const pendingChestsAfter = pendingChests + (justEarnedChest ? 1 : 0);
        const streakBonus = nextStreak >= 2 ? nextStreak * 25 : 0;
        const total = earnedCoins + streakBonus;
        recordLevelWin(level.id, stars, total);
        // Let the confetti cannon & hero dance breathe for 680ms before slamming in the Victory Stage!
        revealTimerRef.current = setTimeout(() => {
          setOutcome({
            status,
            reason,
            moves: finalMoves,
            stars,
            earnedCoins: total,
            streakAfter: nextStreak,
            chestAfter: nextChest,
            pendingChestsAfter,
            justEarnedChest,
          });
        }, 680);
      } else {
        recordLevelFail();
        revealTimerRef.current = setTimeout(() => {
          setOutcome({
            status,
            reason,
            moves: finalMoves,
            stars: 0,
            earnedCoins: 0,
            streakAfter: 0,
            chestAfter: chestProgress,
            pendingChestsAfter: pendingChests,
            justEarnedChest: false,
          });
        }, 420);
      }
    },
    [level.id, streak, chestProgress, pendingChests, recordLevelWin, recordLevelFail]
  );

  const handleReset = useCallback(() => {
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    setOutcome(null);
    setMoves(0);
    setComboBanner(null);
    stageRef.current?.reset();
  }, []);

  const handleHint = useCallback(() => {
    if (!showHintText) {
      consumeHintToken();
    }
    setShowHintText(true);
    stageRef.current?.triggerHint();
  }, [showHintText, consumeHintToken]);

  const hasNextLevel = level.id < LEVELS.length;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.skyTop }]} edges={['top', 'bottom']}>
      {/* Non-overlapping Top HUD Bar */}
      <View style={[styles.hudWrap, { backgroundColor: theme.skyTop }]}>
        <View style={styles.hudBar}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.hudBtn, pressed && styles.pressed]}
          >
            <Text style={styles.hudBtnText}>← Map</Text>
          </Pressable>

          <View style={styles.hudCenter}>
            <Text style={styles.hudRoom} numberOfLines={1}>
              {level.id}. {level.name}
            </Text>
            <View style={styles.hudSubRow}>
              <Text style={styles.hudMoves}>
                Moves {moves} • Par {level.parMoves}
              </Text>
              {streak > 0 && <Text style={styles.hudStreak}>🔥 {streak}</Text>}
            </View>
          </View>

          <View style={styles.hudRight}>
            <Pressable
              onPress={handleHint}
              style={({ pressed }) => [styles.hudIconBtn, pressed && styles.pressed]}
            >
              <Text style={styles.hudIconText}>?</Text>
              {hintTokens > 0 && (
                <View style={styles.hintTokenBadge}>
                  <Text style={styles.hintTokenBadgeText}>{hintTokens}</Text>
                </View>
              )}
            </Pressable>
            <Pressable
              onPress={() => router.push('/customize')}
              style={({ pressed }) => [styles.hudIconBtn, pressed && styles.pressed]}
            >
              <Text style={styles.hudIconText}>🎨</Text>
            </Pressable>
            <Pressable
              onPress={handleReset}
              style={({ pressed }) => [styles.hudIconBtn, pressed && styles.pressed]}
            >
              <Text style={styles.hudIconText}>↻</Text>
            </Pressable>
          </View>
        </View>

        {showHintText && !outcome && (
          <View style={styles.hintBanner}>
            <Text style={styles.hintText}>{level.hint}</Text>
            <Pressable onPress={() => setShowHintText(false)}>
              <Text style={styles.hintClose}>✕</Text>
            </Pressable>
          </View>
        )}

        {comboBanner && !outcome && (
          <View style={styles.comboPillWrap} pointerEvents="none">
            <View style={styles.comboPill}>
              <Text style={styles.comboPillText}>
                {comboBanner.combo >= 2
                  ? `⚡ x${comboBanner.combo} CHAIN • ${comboBanner.label}`
                  : `✨ ${comboBanner.label}`}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Live 3D Vector + Pixel-Physics Stage */}
      <View style={styles.stageWrap}>
        {resolvedAssets ? (
          <GameStage
            ref={stageRef}
            level={level}
            assets={resolvedAssets}
            soundEnabled={soundEnabled}
            hapticsEnabled={hapticsEnabled}
            onMovesChange={setMoves}
            onCombo={handleCombo}
            onStatusChange={handleStatusChange}
          />
        ) : (
          <View style={styles.loader}>
            <ActivityIndicator color="#fbbf24" size="large" />
          </View>
        )}
      </View>

      {/* Subtle Bottom Tip */}
      {!outcome && (
        <View style={styles.bottomTipWrap} pointerEvents="none">
          <View style={styles.bottomTip}>
            <Text style={styles.bottomTipText}>
              Tap or slide any pin ring • Tap again to re-insert mid-flow
            </Text>
          </View>
        </View>
      )}

      {/* Living Animated Victory / Fail Loop */}
      {outcome && (
        <VictoryOverlay
          status={outcome.status}
          reason={outcome.reason}
          moves={outcome.moves}
          parMoves={level.parMoves}
          stars={outcome.stars}
          baseCoins={outcome.earnedCoins}
          streakAfter={outcome.streakAfter}
          chestProgress={outcome.chestAfter}
          pendingChests={outcome.pendingChestsAfter}
          justEarnedChest={outcome.justEarnedChest}
          hasNextLevel={hasNextLevel}
          hapticsEnabled={hapticsEnabled}
          onClaimMultiplier={addBonusCoins}
          onClaimChestGift={() => claimGift('chest')}
          onReplay={handleReset}
          onNext={() => router.replace(`/play/${level.id + 1}`)}
          onHouseMap={() => router.replace('/')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#6ec6f5' },
  stageWrap: { flex: 1 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hudWrap: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: '#6ec6f5',
    zIndex: 10,
  },
  hudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(30, 48, 68, 0.86)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    shadowColor: '#1e3044',
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    gap: 8,
  },
  hudBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 13,
    backgroundColor: 'rgba(51, 65, 95, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.18)',
  },
  hudBtnText: { color: '#f8fafc', fontSize: 12, fontWeight: '800' },
  hudCenter: { flex: 1, alignItems: 'center' },
  hudRoom: { color: '#fef9c3', fontSize: 14, fontWeight: '900', letterSpacing: 0.1 },
  hudSubRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  hudMoves: { color: '#93c5fd', fontSize: 11, fontWeight: '700' },
  hudStreak: { color: '#fb923c', fontSize: 11, fontWeight: '900' },
  hudRight: { flexDirection: 'row', gap: 6 },
  hudIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(51, 65, 95, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudIconText: { color: '#fef3c7', fontSize: 14, fontWeight: '900' },
  hintTokenBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: '#38bdf8',
    borderWidth: 1.5,
    borderColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintTokenBadgeText: {
    color: '#0f172a',
    fontSize: 9,
    fontWeight: '900',
  },
  hintBanner: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(254, 243, 199, 0.96)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: '#f59e0b',
  },
  hintText: { flex: 1, color: '#451a03', fontSize: 12, fontWeight: '700', lineHeight: 17 },
  hintClose: { color: '#92400e', fontSize: 14, fontWeight: '900', padding: 2 },
  comboPillWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -36,
    alignItems: 'center',
  },
  comboPill: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#fef08a',
  },
  comboPillText: { color: '#1e1b4b', fontSize: 12, fontWeight: '900', letterSpacing: 0.4 },
  bottomTipWrap: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bottomTip: {
    backgroundColor: 'rgba(30, 48, 68, 0.86)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    shadowColor: '#1e3044',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  bottomTipText: { color: '#e2e8f0', fontSize: 11, fontWeight: '700' },
  pressed: { opacity: 0.84, transform: [{ scale: 0.97 }] },
});
