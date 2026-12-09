import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GiftReward } from '../config/gifts';
import { GiftOpeningModal, GiftRequest } from './GiftOpeningModal';

interface VictoryOverlayProps {
  status: 'won' | 'lost';
  reason: string;
  moves: number;
  parMoves: number;
  stars: number;
  baseCoins: number;
  streakAfter: number;
  chestProgress: number; // 0..2 or 3 when justEarnedChest is true
  pendingChests: number;
  justEarnedChest: boolean;
  hasNextLevel: boolean;
  hapticsEnabled: boolean;
  onClaimMultiplier: (extraCoins: number) => void;
  onClaimChestGift: () => GiftReward | null;
  onReplay: () => void;
  onNext: () => void;
  onHouseMap: () => void;
}

function getZoneMultiplier(pos01: number): { mult: number; label: string; color: string } {
  // Center sweet spot (0.42..0.58) = 5x! Inner ring (0.24..0.76) = 3x! Outer = 2x!
  const d = Math.abs(pos01 - 0.5);
  if (d <= 0.1) return { mult: 5, label: '5x JACKPOT!', color: '#fde047' };
  if (d <= 0.27) return { mult: 3, label: '3x AWESOME!', color: '#4ade80' };
  return { mult: 2, label: '2x BONUS!', color: '#38bdf8' };
}

export function VictoryOverlay({
  status,
  reason,
  moves,
  parMoves,
  stars,
  baseCoins,
  streakAfter,
  chestProgress,
  pendingChests,
  justEarnedChest,
  hasNextLevel,
  hapticsEnabled,
  onClaimMultiplier,
  onClaimChestGift,
  onReplay,
  onNext,
  onHouseMap,
}: VictoryOverlayProps) {
  const isWin = status === 'won';

  const cardScale = useRef(new Animated.Value(0.65)).current;
  const cardShake = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const ctaPulse = useRef(new Animated.Value(1)).current;
  const chestWobble = useRef(new Animated.Value(0)).current;
  const startChestPct = justEarnedChest ? 2 / 3 : Math.max(0, chestProgress - 1) / 3;
  const chestBarWidth = useRef(new Animated.Value(startChestPct)).current;

  const starScales = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  // Interactive Bonus Multiplier Needle (oscillates 0 -> 1 -> 0)
  const needleAnim = useRef(new Animated.Value(0)).current;
  const needlePosRef = useRef(0.5);
  const needleLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const [multResult, setMultResult] = useState<{ mult: number; label: string; color: string } | null>(null);
  const [displayedCoins, setDisplayedCoins] = useState(0);
  const [totalCoinsTarget, setTotalCoinsTarget] = useState(baseCoins);
  const [chestModalReq, setChestModalReq] = useState<GiftRequest | null>(null);
  const [claimedChestReward, setClaimedChestReward] = useState<GiftReward | null>(null);

  // Flying coin particles on Claim!
  const coinParticles = useRef(
    Array.from({ length: 10 }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      op: new Animated.Value(0),
    }))
  ).current;

  const triggerHaptic = (style: 'light' | 'medium' | 'heavy' | 'success') => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    if (style === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else if (style === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    else if (style === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  // Entrance & ambient loops
  useEffect(() => {
    Animated.spring(cardScale, {
      toValue: 1,
      friction: 5.5,
      tension: 120,
      useNativeDriver: true,
    }).start();

    if (!isWin) {
      // Quick fail shake!
      Animated.sequence([
        Animated.timing(cardShake, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(cardShake, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(cardShake, { toValue: 6, duration: 45, useNativeDriver: true }),
        Animated.timing(cardShake, { toValue: 0, duration: 45, useNativeDriver: true }),
      ]).start();
      return;
    }

    // Slow rotating golden sunburst aura behind crown
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();

    // Pulsing Next Room CTA
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ctaPulse, { toValue: 1.045, duration: 620, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(ctaPulse, { toValue: 1.0, duration: 620, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    pulseLoop.start();

    // Sequential slamming stars with micro-thump!
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < 3; i++) {
      timers.push(
        setTimeout(() => {
          starScales[i].setValue(2.3);
          Animated.spring(starScales[i], {
            toValue: 1,
            friction: 4.2,
            tension: 150,
            useNativeDriver: true,
          }).start();
          if (i < stars) {
            triggerHaptic(i === 2 ? 'heavy' : 'medium');
            Animated.sequence([
              Animated.timing(cardShake, { toValue: 3.5, duration: 35, useNativeDriver: true }),
              Animated.timing(cardShake, { toValue: 0, duration: 55, useNativeDriver: true }),
            ]).start();
          }
        }, 120 + i * 210)
      );
    }

    // Animate Treasure Chest progress bar filling up
    Animated.timing(chestBarWidth, {
      toValue: justEarnedChest || pendingChests > 0 ? 1 : Math.min(1, chestProgress / 3),
      duration: 650,
      delay: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    // Wobble the chest if ready to open!
    let wobbleLoop: Animated.CompositeAnimation | null = null;
    if (pendingChests > 0) {
      wobbleLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(chestWobble, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.timing(chestWobble, { toValue: -1, duration: 120, useNativeDriver: true }),
          Animated.timing(chestWobble, { toValue: 0, duration: 240, useNativeDriver: true }),
        ])
      );
      wobbleLoop.start();
    }

    // Oscillating 2x | 3x | 5x | 3x | 2x multiplier needle!
    const listenerId = needleAnim.addListener(({ value }) => {
      needlePosRef.current = value;
    });
    const needleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(needleAnim, { toValue: 1, duration: 760, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(needleAnim, { toValue: 0, duration: 760, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ])
    );
    needleLoopRef.current = needleLoop;
    needleLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
      wobbleLoop?.stop();
      needleLoop.stop();
      needleAnim.removeListener(listenerId);
      timers.forEach(clearTimeout);
    };
  }, [isWin]);

  // Smooth coin counter rollup whenever totalCoinsTarget increases
  useEffect(() => {
    if (!isWin) return;
    const start = displayedCoins;
    const diff = totalCoinsTarget - start;
    if (diff <= 0) return;
    let step = 0;
    const steps = 18;
    const iv = setInterval(() => {
      step++;
      setDisplayedCoins(Math.round(start + (diff * step) / steps));
      if (step >= steps) clearInterval(iv);
    }, 24);
    return () => clearInterval(iv);
  }, [totalCoinsTarget, isWin]);

  const fireCoinBurst = () => {
    coinParticles.forEach((p, idx) => {
      p.x.setValue(0);
      p.y.setValue(0);
      p.op.setValue(1);
      const spreadX = (idx - 4.5) * 26 + (Math.random() - 0.5) * 16;
      const riseY = -95 - Math.random() * 75;
      Animated.parallel([
        Animated.timing(p.x, { toValue: spreadX, duration: 540, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(p.y, { toValue: riseY, duration: 540, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(260),
          Animated.timing(p.op, { toValue: 0, duration: 280, useNativeDriver: true }),
        ]),
      ]).start();
    });
  };

  const handleStopMultiplier = () => {
    if (multResult) return;
    needleLoopRef.current?.stop();
    const res = getZoneMultiplier(needlePosRef.current);
    setMultResult(res);
    const extra = baseCoins * (res.mult - 1);
    setTotalCoinsTarget((prev) => prev + extra);
    onClaimMultiplier(extra);
    fireCoinBurst();
    triggerHaptic(res.mult === 5 ? 'success' : 'heavy');
  };

  const handleOpenChest = () => {
    if (claimedChestReward || pendingChests <= 0) return;
    setChestModalReq({ kind: 'chest' });
  };

  const handleChestModalClose = (reward: GiftReward | null) => {
    setChestModalReq(null);
    if (!reward) return;
    setClaimedChestReward(reward);
    setTotalCoinsTarget((prev) => prev + reward.coins);
    fireCoinBurst();
    triggerHaptic('success');
  };

  const spinRotate = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const chestRotate = chestWobble.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] });
  const needleLeft = needleAnim.interpolate({ inputRange: [0, 1], outputRange: ['4%', '92%'] });
  const chestFillPct = chestBarWidth.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  const winHeadline =
    stars === 3 ? 'PERFECT ESCAPE!' : stars === 2 ? 'GREAT ESCAPE!' : 'ROOM CLEARED!';

  return (
    <View style={styles.backdrop}>
      {/* Spinning Golden Sunburst Rays behind the Victory Stage */}
      {isWin && (
        <Animated.View
          pointerEvents="none"
          style={[styles.sunburstWrap, { transform: [{ rotate: spinRotate }] }]}
        >
          {[0, 30, 60, 90, 120, 150].map((deg) => (
            <View
              key={deg}
              style={[styles.sunRay, { transform: [{ rotate: `${deg}deg` }] }]}
            />
          ))}
        </Animated.View>
      )}

      <Animated.View
        style={[
          styles.cardOuter,
          { transform: [{ scale: cardScale }, { translateX: cardShake }] },
        ]}
      >
        <LinearGradient
          colors={isWin ? ['#2b215a', '#1b1d3d', '#12152b'] : ['#3d1927', '#231629', '#141222']}
          style={[styles.card, isWin ? styles.cardWinBorder : styles.cardLoseBorder]}
        >
          {/* Floating Ribbon Badge */}
          <LinearGradient
            colors={isWin ? ['#fde047', '#f59e0b'] : ['#fb7185', '#dc2626']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ribbon}
          >
            <Text style={[styles.ribbonText, !isWin && styles.ribbonTextLose]}>
              {isWin ? `👑 ${winHeadline}` : '💥 SO CLOSE!'}
            </Text>
          </LinearGradient>

          {/* Stars or Fail Emoji */}
          {isWin ? (
            <View style={styles.starsRow}>
              {[0, 1, 2].map((i) => {
                const earned = i < stars;
                return (
                  <Animated.Text
                    key={i}
                    style={[
                      styles.starIcon,
                      i === 1 && styles.starCenter,
                      !earned && styles.starEmpty,
                      { transform: [{ scale: starScales[i] }] },
                    ]}
                  >
                    {earned ? '★' : '☆'}
                  </Animated.Text>
                );
              })}
            </View>
          ) : (
            <Text style={styles.failEmoji}>😵</Text>
          )}

          <Text style={styles.reasonText}>
            {isWin ? `${moves} moves (Par ${parMoves})` : reason}
          </Text>

          {/* LIVE COIN ROLLUP + STREAK */}
          {isWin && (
            <View style={styles.rewardRow}>
              <View style={styles.coinBankPill}>
                <Text style={styles.coinBankText}>🪙 +{displayedCoins}</Text>
              </View>
              {streakAfter >= 2 && (
                <View style={styles.streakPill}>
                  <Text style={styles.streakText}>🔥 {streakAfter} Streak</Text>
                </View>
              )}
            </View>
          )}

          {/* Flying Coin Burst Layer */}
          <View style={styles.burstAnchor} pointerEvents="none">
            {coinParticles.map((p, idx) => (
              <Animated.Text
                key={idx}
                style={[
                  styles.flyingCoin,
                  {
                    opacity: p.op,
                    transform: [{ translateX: p.x }, { translateY: p.y }],
                  },
                ]}
              >
                🪙
              </Animated.Text>
            ))}
          </View>

          {/* INTERACTIVE 2x | 3x | 5x BONUS MULTIPLIER BAR! */}
          {isWin && (
            <View style={styles.multBox}>
              <Text style={styles.multTitle}>
                {multResult ? multResult.label : '⚡ STOP THE NEEDLE TO MULTIPLY COINS!'}
              </Text>
              <View style={styles.multTrack}>
                <View style={[styles.zone, styles.zone2x]}><Text style={styles.zoneTxt}>2x</Text></View>
                <View style={[styles.zone, styles.zone3x]}><Text style={styles.zoneTxt}>3x</Text></View>
                <View style={[styles.zone, styles.zone5x]}><Text style={styles.zoneTxt5}>5x</Text></View>
                <View style={[styles.zone, styles.zone3x]}><Text style={styles.zoneTxt}>3x</Text></View>
                <View style={[styles.zone, styles.zone2x]}><Text style={styles.zoneTxt}>2x</Text></View>
                <Animated.View style={[styles.needle, { left: needleLeft }]} />
              </View>

              {!multResult ? (
                <Pressable
                  onPress={handleStopMultiplier}
                  style={({ pressed }) => [styles.multBtn, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={['#38bdf8', '#2563eb']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.multBtnGrad}
                  >
                    <Text style={styles.multBtnText}>⚡ CLAIM BONUS MULTIPLIER</Text>
                  </LinearGradient>
                </Pressable>
              ) : (
                <Text style={[styles.multClaimedText, { color: multResult.color }]}>
                  Claimed {multResult.mult}x Bonus! (+{baseCoins * (multResult.mult - 1)} 🪙)
                </Text>
              )}
            </View>
          )}

          {/* 3-ROOM TREASURE CHEST PROGRESS LOOP */}
          {isWin && (
            <View style={styles.chestBox}>
              <View style={styles.chestRow}>
                <Animated.Text style={[styles.chestEmoji, { transform: [{ rotate: chestRotate }] }]}>
                  {claimedChestReward ? '🎉' : '🧰'}
                </Animated.Text>
                <View style={styles.chestInfo}>
                  <Text style={styles.chestLabel}>
                    {claimedChestReward
                      ? `UNBOXED! +${claimedChestReward.coins} 🪙${
                          claimedChestReward.hintTokens > 0
                            ? ` & +${claimedChestReward.hintTokens} 💡`
                            : ''
                        }`
                      : pendingChests > 0
                        ? `TREASURE CHEST READY!${pendingChests > 1 ? ` (×${pendingChests})` : ''}`
                        : `Treasure Chest: ${chestProgress}/3 wins`}
                  </Text>
                  <View style={styles.chestTrack}>
                    <Animated.View style={[styles.chestFill, { width: chestFillPct }]} />
                  </View>
                </View>
                {pendingChests > 0 && !claimedChestReward && (
                  <Animated.View style={{ transform: [{ scale: ctaPulse }] }}>
                    <Pressable onPress={handleOpenChest} style={styles.chestOpenBtn}>
                      <Text style={styles.chestOpenBtnText}>
                        {pendingChests > 1 ? `UNBOX ×${pendingChests}` : 'UNBOX!'}
                      </Text>
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            </View>
          )}

          {/* ACTION BUTTONS (Pulsing Primary CTA!) */}
          <View style={styles.btnRow}>
            <Pressable
              onPress={onReplay}
              style={({ pressed }) => [
                isWin ? styles.secondaryBtn : styles.retryPrimaryWrap,
                pressed && styles.pressed,
              ]}
            >
              {isWin ? (
                <Text style={styles.secondaryBtnText}>↻ Replay</Text>
              ) : (
                <LinearGradient colors={['#fbbf24', '#f59e0b']} style={styles.primaryGrad}>
                  <Text style={styles.primaryBtnText}>↻ Instant Retry</Text>
                </LinearGradient>
              )}
            </Pressable>

            {isWin && hasNextLevel ? (
              <Animated.View style={[styles.nextWrap, { transform: [{ scale: ctaPulse }] }]}>
                <Pressable
                  onPress={onNext}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={['#4ade80', '#16a34a']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryGrad}
                  >
                    <Text style={styles.nextBtnText}>Next Chamber →</Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            ) : (
              <Pressable
                onPress={onHouseMap}
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryBtnText}>Kingdom Map</Text>
              </Pressable>
            )}
          </View>
        </LinearGradient>
      </Animated.View>

      <GiftOpeningModal
        request={chestModalReq}
        hapticsEnabled={hapticsEnabled}
        onClaim={() => onClaimChestGift()}
        onClose={handleChestModalClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 11, 24, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sunburstWrap: {
    position: 'absolute',
    width: 420,
    height: 420,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunRay: {
    position: 'absolute',
    width: 36,
    height: 420,
    backgroundColor: 'rgba(250, 204, 21, 0.12)',
    borderRadius: 18,
  },
  cardOuter: {
    width: '100%',
    maxWidth: 356,
  },
  card: {
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 26,
    paddingBottom: 18,
    alignItems: 'center',
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  cardWinBorder: { borderColor: 'rgba(253, 224, 71, 0.65)' },
  cardLoseBorder: { borderColor: 'rgba(251, 113, 133, 0.55)' },
  ribbon: {
    position: 'absolute',
    top: -17,
    paddingHorizontal: 20,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  ribbonText: { color: '#1e1b4b', fontSize: 13, fontWeight: '900', letterSpacing: 0.8 },
  ribbonTextLose: { color: '#ffffff' },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  starIcon: {
    color: '#fde047',
    fontSize: 42,
    textShadowColor: 'rgba(250, 204, 21, 0.75)',
    textShadowRadius: 14,
    textShadowOffset: { width: 0, height: 2 },
  },
  starCenter: { fontSize: 54, marginBottom: 4 },
  starEmpty: { color: '#475569', textShadowRadius: 0 },
  failEmoji: { fontSize: 48, marginTop: 6 },
  reasonText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  coinBankPill: {
    backgroundColor: 'rgba(250, 204, 21, 0.2)',
    borderWidth: 1.5,
    borderColor: '#fde047',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  coinBankText: { color: '#fef08a', fontSize: 16, fontWeight: '900' },
  streakPill: {
    backgroundColor: 'rgba(251, 146, 60, 0.22)',
    borderWidth: 1.5,
    borderColor: '#fb923c',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  streakText: { color: '#fdba74', fontSize: 13, fontWeight: '900' },
  burstAnchor: {
    position: 'absolute',
    top: '48%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flyingCoin: { position: 'absolute', fontSize: 20 },
  multBox: {
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    gap: 8,
  },
  multTitle: {
    color: '#fef08a',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  multTrack: {
    height: 28,
    borderRadius: 10,
    overflow: 'hidden',
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
  },
  zone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  zone2x: { backgroundColor: '#1d4ed8' },
  zone3x: { backgroundColor: '#15803d' },
  zone5x: { backgroundColor: '#eab308', flex: 0.85 },
  zoneTxt: { color: '#ffffff', fontSize: 11, fontWeight: '900' },
  zoneTxt5: { color: '#1e1b4b', fontSize: 12, fontWeight: '900' },
  needle: {
    position: 'absolute',
    top: -2,
    bottom: -2,
    width: 6,
    backgroundColor: '#ffffff',
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#0f172a',
    shadowColor: '#ffffff',
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  multBtn: { borderRadius: 12, overflow: 'hidden' },
  multBtnGrad: { paddingVertical: 9, alignItems: 'center' },
  multBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  multClaimedText: { fontSize: 12, fontWeight: '900', textAlign: 'center' },
  chestBox: {
    width: '100%',
    backgroundColor: 'rgba(250, 204, 21, 0.1)',
    borderRadius: 14,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.3)',
  },
  chestRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chestEmoji: { fontSize: 26 },
  chestInfo: { flex: 1, gap: 5 },
  chestLabel: { color: '#fef08a', fontSize: 11, fontWeight: '800' },
  chestTrack: {
    height: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  chestFill: {
    height: '100%',
    backgroundColor: '#facc15',
    borderRadius: 999,
  },
  chestOpenBtn: {
    backgroundColor: '#facc15',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  chestOpenBtnText: { color: '#1e1b4b', fontSize: 11, fontWeight: '900' },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: '#f8fafc', fontSize: 13, fontWeight: '800' },
  nextWrap: { flex: 1.45, borderRadius: 15, overflow: 'hidden' },
  retryPrimaryWrap: { flex: 1.45, borderRadius: 15, overflow: 'hidden' },
  primaryGrad: { paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#1e1b4b', fontSize: 14, fontWeight: '900' },
  nextBtnText: { color: '#052e16', fontSize: 15, fontWeight: '900' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.96 }] },
});
