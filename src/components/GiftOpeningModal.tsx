import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GiftKind, GiftReward, RARITY_META } from '../config/gifts';

export interface GiftRequest {
  kind: GiftKind;
  milestoneStars?: number;
}

interface GiftOpeningModalProps {
  request: GiftRequest | null;
  hapticsEnabled: boolean;
  onClaim: (kind: GiftKind, milestoneStars?: number) => GiftReward | null;
  onClose: (reward: GiftReward | null) => void;
}

type Stage = 'closed' | 'bursting' | 'revealed';

const PARTICLE_SYMBOLS = ['🪙', '✨', '★', '💎', '🪙', '✨', '★', '🎉'];
const PARTICLE_COUNT = 24;

const INITIAL_BOX_PALETTES: Record<
  GiftKind,
  {
    header: string;
    boxColors: [string, string, string];
    lidColors: [string, string];
    ribbon: string;
    glow: string;
  }
> = {
  daily: {
    header: 'DAILY MANOR GIFT',
    boxColors: ['#f43f5e', '#e11d48', '#881337'],
    lidColors: ['#fb7185', '#e11d48'],
    ribbon: '#fde047',
    glow: 'rgba(251, 113, 133, 0.55)',
  },
  chest: {
    header: 'TREASURE CHEST',
    boxColors: ['#f59e0b', '#d97706', '#78350f'],
    lidColors: ['#fde047', '#d97706'],
    ribbon: '#38bdf8',
    glow: 'rgba(250, 204, 21, 0.6)',
  },
  milestone: {
    header: 'ROYAL STAR VAULT',
    boxColors: ['#a855f7', '#7c3aed', '#4c1d95'],
    lidColors: ['#d8b4fe', '#7c3aed'],
    ribbon: '#fde047',
    glow: 'rgba(192, 132, 252, 0.65)',
  },
};

export function GiftOpeningModal({
  request,
  hapticsEnabled,
  onClaim,
  onClose,
}: GiftOpeningModalProps) {
  const [taps, setTaps] = useState<0 | 1 | 2 | 3>(0);
  const [stage, setStage] = useState<Stage>('closed');
  const [reward, setReward] = useState<GiftReward | null>(null);
  const [displayedCoins, setDisplayedCoins] = useState(0);

  // Native-driver animation values
  const entranceY = useRef(new Animated.Value(-70)).current;
  const entranceScale = useRef(new Animated.Value(0.45)).current;
  const idleBob = useRef(new Animated.Value(0)).current;
  const boxScaleX = useRef(new Animated.Value(1)).current;
  const boxScaleY = useRef(new Animated.Value(1)).current;
  const boxRotate = useRef(new Animated.Value(0)).current;
  const boxOpacity = useRef(new Animated.Value(1)).current;

  const lidY = useRef(new Animated.Value(0)).current;
  const lidX = useRef(new Animated.Value(0)).current;
  const lidRotate = useRef(new Animated.Value(0)).current;
  const lidOpacity = useRef(new Animated.Value(1)).current;

  const seamGlowOpacity = useRef(new Animated.Value(0.15)).current;
  const shockScale = useRef(new Animated.Value(0.2)).current;
  const shockOpacity = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;

  const revealScale = useRef(new Animated.Value(0.5)).current;
  const revealOpacity = useRef(new Animated.Value(0)).current;
  const ctaPulse = useRef(new Animated.Value(1)).current;

  const particles = useRef(
    Array.from({ length: PARTICLE_COUNT }, (_, idx) => {
      const angle = (idx / PARTICLE_COUNT) * Math.PI * 2 + (idx % 2) * 0.14;
      const dist = 95 + (idx % 4) * 32;
      return {
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 34,
        rot: ((idx % 2 === 0 ? 1 : -1) * (120 + (idx % 3) * 90)),
        symbol: PARTICLE_SYMBOLS[idx % PARTICLE_SYMBOLS.length],
        x: new Animated.Value(0),
        y: new Animated.Value(0),
        scale: new Animated.Value(0),
        opacity: new Animated.Value(0),
      };
    })
  ).current;

  const miniSparks = useRef(
    Array.from({ length: 8 }, (_, idx) => ({
      tx: Math.cos((idx / 8) * Math.PI * 2) * 74,
      ty: Math.sin((idx / 8) * Math.PI * 2) * 46 - 20,
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const idleLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const spinLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const fireHaptic = (kind: 'light' | 'medium' | 'heavy' | 'success') => {
    if (!hapticsEnabled || Platform.OS === 'web') return;
    if (kind === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (kind === 'heavy') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    } else if (kind === 'medium') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  // Reset and play entrance animations whenever a gift request opens
  useEffect(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    idleLoopRef.current?.stop();
    spinLoopRef.current?.stop();
    pulseLoopRef.current?.stop();

    if (!request) return;

    setTaps(0);
    setStage('closed');
    setReward(null);
    setDisplayedCoins(0);

    entranceY.setValue(-75);
    entranceScale.setValue(0.45);
    idleBob.setValue(0);
    boxScaleX.setValue(1);
    boxScaleY.setValue(1);
    boxRotate.setValue(0);
    boxOpacity.setValue(1);
    lidY.setValue(0);
    lidX.setValue(0);
    lidRotate.setValue(0);
    lidOpacity.setValue(1);
    seamGlowOpacity.setValue(0.18);
    shockScale.setValue(0.2);
    shockOpacity.setValue(0);
    spinAnim.setValue(0);
    revealScale.setValue(0.5);
    revealOpacity.setValue(0);
    ctaPulse.setValue(1);

    particles.forEach((p) => {
      p.x.setValue(0);
      p.y.setValue(0);
      p.scale.setValue(0);
      p.opacity.setValue(0);
    });
    miniSparks.forEach((s) => {
      s.x.setValue(0);
      s.y.setValue(0);
      s.opacity.setValue(0);
    });

    Animated.parallel([
      Animated.spring(entranceY, {
        toValue: 0,
        friction: 5.5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.spring(entranceScale, {
        toValue: 1,
        friction: 5,
        tension: 130,
        useNativeDriver: true,
      }),
    ]).start();

    const idle = Animated.loop(
      Animated.sequence([
        Animated.timing(idleBob, {
          toValue: -7,
          duration: 780,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(idleBob, {
          toValue: 0,
          duration: 780,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    idleLoopRef.current = idle;
    idle.start();

    const spin = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 8500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoopRef.current = spin;
    spin.start();

    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      idle.stop();
      spin.stop();
      pulseLoopRef.current?.stop();
    };
  }, [request]);

  // Smooth coin counter rollup when revealed
  useEffect(() => {
    if (stage !== 'revealed' || !reward) return;
    let step = 0;
    const totalSteps = 22;
    const iv = setInterval(() => {
      step++;
      const eased = 1 - Math.pow(1 - step / totalSteps, 3);
      setDisplayedCoins(Math.round(reward.coins * eased));
      if (step >= totalSteps) {
        setDisplayedCoins(reward.coins);
        clearInterval(iv);
      }
    }, 22);
    return () => clearInterval(iv);
  }, [stage, reward]);

  const fireMiniSparks = () => {
    miniSparks.forEach((s) => {
      s.x.setValue(0);
      s.y.setValue(0);
      s.opacity.setValue(1);
      Animated.parallel([
        Animated.timing(s.x, {
          toValue: s.tx,
          duration: 380,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(s.y, {
          toValue: s.ty,
          duration: 380,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(140),
          Animated.timing(s.opacity, { toValue: 0, duration: 240, useNativeDriver: true }),
        ]),
      ]).start();
    });
  };

  const handleBoxTap = () => {
    if (!request || stage !== 'closed') return;

    if (taps === 0) {
      setTaps(1);
      fireHaptic('medium');
      fireMiniSparks();
      Animated.parallel([
        Animated.sequence([
          Animated.timing(boxScaleX, { toValue: 1.18, duration: 75, useNativeDriver: true }),
          Animated.spring(boxScaleX, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(boxScaleY, { toValue: 0.84, duration: 75, useNativeDriver: true }),
          Animated.spring(boxScaleY, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(boxRotate, { toValue: -10, duration: 55, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: 10, duration: 60, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: -5, duration: 55, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: 0, duration: 55, useNativeDriver: true }),
        ]),
        Animated.spring(lidY, { toValue: -7, friction: 5, tension: 140, useNativeDriver: true }),
        Animated.timing(seamGlowOpacity, { toValue: 0.6, duration: 180, useNativeDriver: true }),
      ]).start();
      return;
    }

    if (taps === 1) {
      setTaps(2);
      fireHaptic('heavy');
      fireMiniSparks();
      Animated.parallel([
        Animated.sequence([
          Animated.timing(boxScaleX, { toValue: 1.24, duration: 75, useNativeDriver: true }),
          Animated.spring(boxScaleX, { toValue: 1, friction: 3.8, tension: 200, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(boxScaleY, { toValue: 0.78, duration: 75, useNativeDriver: true }),
          Animated.spring(boxScaleY, { toValue: 1, friction: 3.8, tension: 200, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(boxRotate, { toValue: -15, duration: 50, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: 15, duration: 55, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: -9, duration: 50, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: 6, duration: 50, useNativeDriver: true }),
          Animated.timing(boxRotate, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]),
        Animated.spring(lidY, { toValue: -16, friction: 5, tension: 150, useNativeDriver: true }),
        Animated.spring(lidRotate, { toValue: 6, friction: 5, tension: 150, useNativeDriver: true }),
        Animated.timing(seamGlowOpacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
      return;
    }

    // Tap 3 -> Claim reward & unleash burst animation!
    setTaps(3);
    setStage('bursting');
    idleLoopRef.current?.stop();

    const claimed = onClaim(request.kind, request.milestoneStars);
    if (!claimed) {
      onClose(null);
      return;
    }
    setReward(claimed);
    fireHaptic('heavy');

    // Charge-compress before pop
    Animated.parallel([
      Animated.timing(boxScaleX, { toValue: 1.28, duration: 95, useNativeDriver: true }),
      Animated.timing(boxScaleY, { toValue: 0.72, duration: 95, useNativeDriver: true }),
    ]).start();

    const tBurst = setTimeout(() => {
      fireHaptic('success');

      // Lid rockets off + shockwave expands + box fades
      Animated.parallel([
        Animated.timing(lidY, {
          toValue: -190,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lidX, {
          toValue: -36,
          duration: 420,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(lidRotate, {
          toValue: -34,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(lidOpacity, {
          toValue: 0,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(boxScaleX, { toValue: 1.15, duration: 120, useNativeDriver: true }),
          Animated.timing(boxOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(boxScaleY, { toValue: 1.15, duration: 120, useNativeDriver: true }),
          Animated.timing(boxScaleY, { toValue: 0.85, duration: 220, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(shockOpacity, { toValue: 0.95, duration: 40, useNativeDriver: true }),
          Animated.timing(shockOpacity, { toValue: 0, duration: 420, useNativeDriver: true }),
        ]),
        Animated.timing(shockScale, {
          toValue: 2.7,
          duration: 440,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      // 24 confetti / coin / star fountain particles
      particles.forEach((p, idx) => {
        p.x.setValue(0);
        p.y.setValue(0);
        p.scale.setValue(0.4);
        p.opacity.setValue(1);
        Animated.parallel([
          Animated.timing(p.x, {
            toValue: p.tx,
            duration: 720,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(p.y, {
              toValue: p.ty,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(p.y, {
              toValue: p.ty + 64 + (idx % 3) * 14,
              duration: 340,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(p.scale, {
            toValue: 1.15,
            duration: 320,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(380),
            Animated.timing(p.opacity, { toValue: 0, duration: 360, useNativeDriver: true }),
          ]),
        ]).start();
      });

      const tReveal = setTimeout(() => {
        setStage('revealed');
        Animated.parallel([
          Animated.spring(revealScale, {
            toValue: 1,
            friction: 5.2,
            tension: 125,
            useNativeDriver: true,
          }),
          Animated.timing(revealOpacity, {
            toValue: 1,
            duration: 240,
            useNativeDriver: true,
          }),
        ]).start();

        const pulse = Animated.loop(
          Animated.sequence([
            Animated.timing(ctaPulse, {
              toValue: 1.05,
              duration: 600,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(ctaPulse, {
              toValue: 1,
              duration: 600,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
          ])
        );
        pulseLoopRef.current = pulse;
        pulse.start();
      }, 240);
      timersRef.current.push(tReveal);
    }, 95);

    timersRef.current.push(tBurst);
  };

  if (!request) return null;

  const basePalette = INITIAL_BOX_PALETTES[request.kind];
  const rarityMeta = reward ? RARITY_META[reward.rarity] : null;
  const activeGlow = rarityMeta ? rarityMeta.glowColor : basePalette.glow;
  const activeBoxColors = rarityMeta ? rarityMeta.boxColors : basePalette.boxColors;
  const activeLidColors = rarityMeta ? rarityMeta.lidColors : basePalette.lidColors;
  const activeRibbon = rarityMeta ? rarityMeta.ribbonColor : basePalette.ribbon;

  const boxRotateStr = boxRotate.interpolate({
    inputRange: [-20, 20],
    outputRange: ['-20deg', '20deg'],
  });
  const lidRotateStr = lidRotate.interpolate({
    inputRange: [-45, 45],
    outputRange: ['-45deg', '45deg'],
  });
  const spinRotateStr = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const tapPrompt =
    taps === 0
      ? 'TAP THE GIFT TO UNBOX! (3 TAPS)'
      : taps === 1
        ? "IT'S SHAKING! TAP AGAIN (2 LEFT)"
        : 'ALMOST OPEN! ONE MORE TAP!';

  return (
    <Modal
      transparent
      visible={Boolean(request)}
      animationType="fade"
      onRequestClose={() => {
        if (stage === 'revealed') onClose(reward);
      }}
    >
      <View style={styles.backdrop}>
        {/* Ambient radial sunburst behind center stage */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sunburstWrap,
            { transform: [{ rotate: spinRotateStr }] },
          ]}
        >
          {[0, 30, 60, 90, 120, 150].map((deg) => (
            <View
              key={deg}
              style={[
                styles.sunRay,
                { backgroundColor: activeGlow, transform: [{ rotate: `${deg}deg` }] },
              ]}
            />
          ))}
        </Animated.View>

        {/* Shockwave Ring on Unbox */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shockRing,
            {
              borderColor: activeRibbon,
              opacity: shockOpacity,
              transform: [{ scale: shockScale }],
            },
          ]}
        />

        {/* Mini Sparkles on Tap 1 & 2 */}
        <View style={styles.particleOrigin} pointerEvents="none">
          {miniSparks.map((s, idx) => (
            <Animated.Text
              key={`ms-${idx}`}
              style={[
                styles.miniSparkText,
                {
                  opacity: s.opacity,
                  transform: [{ translateX: s.x }, { translateY: s.y }],
                },
              ]}
            >
              ✦
            </Animated.Text>
          ))}
        </View>

        {/* 24-Particle Burst Fountain on Tap 3 */}
        <View style={styles.particleOrigin} pointerEvents="none">
          {particles.map((p, idx) => (
            <Animated.Text
              key={`pt-${idx}`}
              style={[
                styles.burstParticle,
                {
                  opacity: p.opacity,
                  transform: [
                    { translateX: p.x },
                    { translateY: p.y },
                    { scale: p.scale },
                  ],
                },
              ]}
            >
              {p.symbol}
            </Animated.Text>
          ))}
        </View>

        {/* Stage 1 & 2: Interactive Layered 3D-Style Gift Box */}
        {stage !== 'revealed' && (
          <View style={styles.closedStage}>
            <View style={styles.kindPill}>
              <Text style={styles.kindPillText}>
                {request.kind === 'milestone' && request.milestoneStars
                  ? `${basePalette.header} • ★ ${request.milestoneStars}`
                  : basePalette.header}
              </Text>
            </View>

            <Pressable onPress={handleBoxTap} style={styles.boxTapZone}>
              <Animated.View
                style={[
                  styles.boxRoot,
                  {
                    opacity: boxOpacity,
                    transform: [
                      { translateY: entranceY },
                      { translateY: idleBob },
                      { scale: entranceScale },
                      { scaleX: boxScaleX },
                      { scaleY: boxScaleY },
                      { rotate: boxRotateStr },
                    ],
                  },
                ]}
              >
                {/* Ground Shadow */}
                <View style={styles.boxGroundShadow} />

                {/* Floating/Hinged Lid + Bow */}
                <Animated.View
                  style={[
                    styles.lidWrap,
                    {
                      opacity: lidOpacity,
                      transform: [
                        { translateX: lidX },
                        { translateY: lidY },
                        { rotate: lidRotateStr },
                      ],
                    },
                  ]}
                >
                  {/* Dual Looped Bow */}
                  <View style={styles.bowRow}>
                    <View style={[styles.bowLoop, styles.bowLeft, { borderColor: activeRibbon }]} />
                    <View style={[styles.bowKnot, { backgroundColor: activeRibbon }]} />
                    <View style={[styles.bowLoop, styles.bowRight, { borderColor: activeRibbon }]} />
                  </View>

                  <LinearGradient
                    colors={activeLidColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.lidBox}
                  >
                    <View style={[styles.lidRibbonV, { backgroundColor: activeRibbon }]} />
                    <View style={styles.lidSpecular} />
                  </LinearGradient>
                </Animated.View>

                {/* Inner Seam Golden Glow */}
                <Animated.View
                  pointerEvents="none"
                  style={[styles.seamGlow, { opacity: seamGlowOpacity }]}
                />

                {/* Gift Box Body */}
                <LinearGradient
                  colors={activeBoxColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0.2, y: 1 }}
                  style={styles.bodyBox}
                >
                  <View style={[styles.bodyRibbonV, { backgroundColor: activeRibbon }]} />
                  <View style={[styles.bodyRibbonH, { backgroundColor: activeRibbon }]} />
                  <View style={styles.claspPlate}>
                    <View style={styles.claspHole} />
                  </View>
                  <View style={styles.bodySpecular} />
                </LinearGradient>
              </Animated.View>
            </Pressable>

            <View style={styles.tapProgressRow}>
              {[0, 1, 2].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.tapDot,
                    taps > idx && { backgroundColor: '#fde047', borderColor: '#ffffff' },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.tapPromptText}>{tapPrompt}</Text>
          </View>
        )}

        {/* Stage 3: Reward Reveal Card */}
        {stage === 'revealed' && reward && rarityMeta && (
          <Animated.View
            style={[
              styles.revealOuter,
              {
                opacity: revealOpacity,
                transform: [{ scale: revealScale }],
              },
            ]}
          >
            <LinearGradient
              colors={['#2a205a', '#191c3d', '#11152b']}
              style={[styles.revealCard, { borderColor: rarityMeta.badgeColors[0] }]}
            >
              {/* Rarity Pill */}
              <LinearGradient
                colors={rarityMeta.badgeColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.rarityRibbon}
              >
                <Text style={styles.rarityRibbonText}>{rarityMeta.label}</Text>
              </LinearGradient>

              {reward.isCritical && (
                <View style={styles.critBadge}>
                  <Text style={styles.critBadgeText}>⚡ LUCKY JACKPOT BONUS!</Text>
                </View>
              )}

              <Text style={styles.revealTitle}>{reward.title}</Text>
              <Text style={styles.revealSub}>{reward.subtitle}</Text>

              {/* Loot Reward Cards */}
              <View style={styles.lootRow}>
                <LinearGradient
                  colors={['rgba(250, 204, 21, 0.24)', 'rgba(217, 119, 6, 0.14)']}
                  style={styles.lootCard}
                >
                  <Text style={styles.lootEmoji}>🪙</Text>
                  <Text style={styles.lootAmount}>+{displayedCoins}</Text>
                  <Text style={styles.lootLabel}>COINS</Text>
                </LinearGradient>

                {reward.hintTokens > 0 && (
                  <LinearGradient
                    colors={['rgba(56, 189, 248, 0.24)', 'rgba(37, 99, 235, 0.14)']}
                    style={[styles.lootCard, styles.lootCardHint]}
                  >
                    <Text style={styles.lootEmoji}>💡</Text>
                    <Text style={[styles.lootAmount, styles.lootAmountHint]}>
                      +{reward.hintTokens}
                    </Text>
                    <Text style={[styles.lootLabel, styles.lootLabelHint]}>
                      {reward.hintTokens === 1 ? 'FREE HINT' : 'FREE HINTS'}
                    </Text>
                  </LinearGradient>
                )}
              </View>

              <Animated.View style={[styles.collectWrap, { transform: [{ scale: ctaPulse }] }]}>
                <Pressable
                  onPress={() => onClose(reward)}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={['#fde047', '#f59e0b']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.collectBtn}
                  >
                    <Text style={styles.collectBtnText}>COLLECT REWARD</Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            </LinearGradient>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 9, 22, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  sunburstWrap: {
    position: 'absolute',
    width: 440,
    height: 440,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunRay: {
    position: 'absolute',
    width: 34,
    height: 440,
    opacity: 0.22,
    borderRadius: 18,
  },
  shockRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 5,
  },
  particleOrigin: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniSparkText: {
    position: 'absolute',
    color: '#fde047',
    fontSize: 18,
    fontWeight: '900',
  },
  burstParticle: {
    position: 'absolute',
    fontSize: 22,
  },
  closedStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(253, 224, 71, 0.45)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 24,
  },
  kindPillText: {
    color: '#fef08a',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  boxTapZone: {
    padding: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxRoot: {
    width: 152,
    height: 158,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  boxGroundShadow: {
    position: 'absolute',
    bottom: -10,
    width: 132,
    height: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  lidWrap: {
    position: 'absolute',
    top: 8,
    alignItems: 'center',
    zIndex: 4,
  },
  bowRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: -4,
  },
  bowLoop: {
    width: 26,
    height: 18,
    borderRadius: 12,
    borderWidth: 4.5,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  bowLeft: {
    transform: [{ rotate: '-18deg' }],
    marginRight: -3,
  },
  bowRight: {
    transform: [{ rotate: '18deg' }],
    marginLeft: -3,
  },
  bowKnot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    zIndex: 2,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  lidBox: {
    width: 150,
    height: 34,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  lidRibbonV: {
    width: 24,
    height: '100%',
  },
  lidSpecular: {
    position: 'absolute',
    top: 3,
    left: 8,
    right: 8,
    height: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  seamGlow: {
    position: 'absolute',
    top: 50,
    width: 136,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#fef08a',
    zIndex: 3,
  },
  bodyBox: {
    width: 136,
    height: 102,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bodyRibbonV: {
    position: 'absolute',
    width: 24,
    top: 0,
    bottom: 0,
  },
  bodyRibbonH: {
    position: 'absolute',
    height: 18,
    left: 0,
    right: 0,
    opacity: 0.92,
  },
  claspPlate: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#fef08a',
    borderWidth: 2,
    borderColor: '#b45309',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  claspHole: {
    width: 7,
    height: 9,
    borderRadius: 3.5,
    backgroundColor: '#451a03',
  },
  bodySpecular: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 12,
    bottom: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  tapProgressRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    marginBottom: 10,
  },
  tapDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  tapPromptText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  revealOuter: {
    width: '100%',
    maxWidth: 344,
  },
  revealCard: {
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 20,
    alignItems: 'center',
    borderWidth: 2.5,
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  rarityRibbon: {
    position: 'absolute',
    top: -16,
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  rarityRibbonText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  critBadge: {
    backgroundColor: 'rgba(250, 204, 21, 0.2)',
    borderWidth: 1,
    borderColor: '#fde047',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 8,
  },
  critBadgeText: {
    color: '#fde047',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  revealTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  revealSub: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  lootRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 18,
    marginBottom: 18,
  },
  lootCard: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(250, 204, 21, 0.5)',
  },
  lootCardHint: {
    borderColor: 'rgba(56, 189, 248, 0.5)',
  },
  lootEmoji: { fontSize: 28, marginBottom: 4 },
  lootAmount: { color: '#fef08a', fontSize: 22, fontWeight: '900' },
  lootAmountHint: { color: '#bae6fd' },
  lootLabel: { color: '#fde047', fontSize: 10, fontWeight: '900', letterSpacing: 0.8, marginTop: 2 },
  lootLabelHint: { color: '#7dd3fc' },
  collectWrap: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  collectBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectBtnText: {
    color: '#1e1b4b',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.97 }],
  },
});
