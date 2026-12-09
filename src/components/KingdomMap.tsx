import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { ResolvedCastle } from '../config/campaign';
import { CastleEmblemSvg, CastleVisualState, PushPinSvg } from './CastleEmblemSvg';

interface KingdomMapProps {
  castles: ResolvedCastle[];
  highestUnlocked: number;
  starsByLevel: Record<number, number>;
  totalLevels: number;
  clearedLevelsCount: number;
  selectedCastleId?: string;
  lockedToast?: string | null;
  onSelectCastle: (castle: ResolvedCastle) => void;
  onLockedCastlePress: (castle: ResolvedCastle, prevCastle: ResolvedCastle | null) => void;
}

interface CastleNodePoint {
  castle: ResolvedCastle;
  x: number;
  y: number;
  unlocked: boolean;
  conquered: boolean;
  isActive: boolean;
  state: CastleVisualState;
  earnedStars: number;
  maxStars: number;
  clearedCount: number;
}

const LEFT_PAD = 58;
const STEP_X = 96;
const RIGHT_PAD = 64;
const Y_PATTERN = [0.62, 0.36, 0.63, 0.37];

/**
 * Generates a smooth closed organic SVG path around control vertices
 * using quadratic midpoints (hand-drawn coastline look).
 */
function buildClosedSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length < 3) return '';
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const firstMid = mid(pts[pts.length - 1], pts[0]);
  let d = `M ${firstMid.x.toFixed(1)} ${firstMid.y.toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const m = mid(curr, next);
    d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}, ${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

/**
 * Builds an organic horizontal island outline wrapping the West -> East castle route.
 */
function buildHorizontalIslandCoastline(
  nodes: CastleNodePoint[],
  contentW: number,
  mapH: number
): {
  islandPath: string;
  isletCx: number;
  isletCy: number;
  waves: Array<{ x: number; y: number; w: number }>;
} {
  const cy = mapH / 2;
  const westX = Math.max(18, (nodes[0]?.x ?? LEFT_PAD) - 40);
  const eastX = Math.min(contentW - 18, (nodes[nodes.length - 1]?.x ?? contentW - RIGHT_PAD) + 42);

  const topMargin = 14;
  const botMargin = Math.max(topMargin + 36, mapH - 16);
  const bands = Math.max(5, nodes.length + 2);

  const northShore: Array<{ x: number; y: number }> = [];
  const southShore: Array<{ x: number; y: number }> = [];

  for (let b = 0; b <= bands; b++) {
    const t = b / bands;
    const x = westX + (eastX - westX) * t;
    const swell = Math.sin(t * Math.PI);
    const northCove = Math.sin(b * 2.15) * 9;
    const southCove = Math.cos(b * 1.85 + 0.6) * 9;
    const halfSpan = mapH * (0.28 + 0.14 * swell);

    northShore.push({
      x,
      y: Math.max(topMargin, cy - halfSpan + northCove),
    });
    southShore.push({
      x,
      y: Math.min(botMargin, cy + halfSpan + southCove),
    });
  }

  // Western peninsula lobe (mirrors reference island)
  const westCap = [
    { x: Math.max(14, westX - 18), y: cy + mapH * 0.14 },
    { x: Math.max(12, westX - 24), y: cy - mapH * 0.04 },
    { x: westX - 6, y: cy - mapH * 0.2 },
  ];

  // Eastern sovereign headland
  const eastCap = [
    { x: eastX + 6, y: cy - mapH * 0.17 },
    { x: Math.min(contentW - 14, eastX + 20), y: cy },
    { x: eastX + 4, y: cy + mapH * 0.18 },
  ];

  const loop = [...westCap, ...northShore, ...eastCap, ...southShore.reverse()];
  const islandPath = buildClosedSmoothPath(loop);

  const isletCx = Math.min(contentW - 24, eastX - 20);
  const isletCy = Math.min(mapH - 18, cy + mapH * 0.34);

  const waves: Array<{ x: number; y: number; w: number }> = [];
  const waveCount = Math.max(4, nodes.length);
  for (let wIdx = 0; wIdx < waveCount; wIdx++) {
    const frac = (wIdx + 0.45) / waveCount;
    const wx = westX + (eastX - westX) * frac;
    const isNorth = wIdx % 2 === 0;
    waves.push({
      x: Math.max(14, Math.min(contentW - 48, wx - 14)),
      y: isNorth ? Math.max(12, topMargin + 3) : Math.min(mapH - 14, botMargin - 3),
      w: 24,
    });
  }

  return { islandPath, isletCx, isletCy, waves };
}

export function KingdomMap({
  castles,
  highestUnlocked,
  starsByLevel,
  totalLevels,
  clearedLevelsCount,
  selectedCastleId,
  lockedToast,
  onSelectCastle,
  onLockedCastlePress,
}: KingdomMapProps) {
  const [viewport, setViewport] = useState({ width: 340, height: 218 });
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const measuredRef = useRef(false);
  const lastCenteredCastleId = useRef<string | null>(null);

  const pinBob = useRef(new Animated.Value(0)).current;
  const activeRingPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pinBob, {
          toValue: -6,
          duration: 540,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pinBob, {
          toValue: 0,
          duration: 540,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    bobLoop.start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(activeRingPulse, {
          toValue: 1,
          duration: 1350,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(activeRingPulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => {
      bobLoop.stop();
      pulseLoop.stop();
    };
  }, []);

  const mapHeight = viewport.height;
  const contentWidth = useMemo(
    () => Math.max(viewport.width, LEFT_PAD + Math.max(0, castles.length - 1) * STEP_X + RIGHT_PAD),
    [viewport.width, castles.length]
  );

  const nodes: CastleNodePoint[] = useMemo(() => {
    const count = castles.length;
    const minY = 56;
    const maxY = Math.max(minY + 10, mapHeight - 48);

    return castles.map((castle, i) => {
      const firstId = castle.levels[0]?.id ?? castle.minLevelId;
      const unlocked = highestUnlocked >= firstId;
      const clearedCount = castle.levels.filter((l) => (starsByLevel[l.id] ?? 0) > 0).length;
      const conquered = castle.levels.length > 0 && clearedCount === castle.levels.length;
      const earnedStars = castle.levels.reduce((sum, l) => sum + (starsByLevel[l.id] ?? 0), 0);
      const maxStars = castle.levels.length * 3;
      const containsNext = castle.levels.some((l) => l.id === highestUnlocked);
      const isActive =
        containsNext || (highestUnlocked > totalLevels && i === count - 1);

      const state: CastleVisualState = !unlocked
        ? 'locked'
        : isActive
          ? 'active'
          : conquered
            ? 'conquered'
            : 'unlocked';

      const x = LEFT_PAD + i * STEP_X;
      const yFrac = i === count - 1 ? 0.48 : Y_PATTERN[i % Y_PATTERN.length];
      const rawY = mapHeight * yFrac;
      const y = Math.min(maxY, Math.max(minY, rawY));

      return {
        castle,
        x,
        y,
        unlocked,
        conquered,
        isActive,
        state,
        earnedStars,
        maxStars,
        clearedCount,
      };
    });
  }, [castles, highestUnlocked, starsByLevel, totalLevels, mapHeight]);

  const activeNode = useMemo(() => nodes.find((n) => n.isActive) ?? nodes[0], [nodes]);

  const scrollToActive = useCallback(
    (animated: boolean) => {
      if (!activeNode || !scrollRef.current) return;
      const maxScroll = Math.max(0, contentWidth - viewport.width);
      const targetX = Math.min(maxScroll, Math.max(0, activeNode.x - viewport.width * 0.48));
      scrollRef.current.scrollTo({ x: targetX, y: 0, animated });
    },
    [activeNode, contentWidth, viewport.width]
  );

  // Auto-center active castle once measured, or when active castle changes
  useEffect(() => {
    if (!measuredRef.current || !activeNode) return;
    if (lastCenteredCastleId.current !== activeNode.castle.id) {
      const isFirstCenter = lastCenteredCastleId.current === null;
      lastCenteredCastleId.current = activeNode.castle.id;
      const timer = setTimeout(() => scrollToActive(!isFirstCenter), isFirstCenter ? 40 : 120);
      return () => clearTimeout(timer);
    }
  }, [activeNode, scrollToActive]);

  const coast = useMemo(
    () => buildHorizontalIslandCoastline(nodes, contentWidth, mapHeight),
    [nodes, contentWidth, mapHeight]
  );

  const gridLines = useMemo(() => {
    const step = 32;
    const vertical: number[] = [];
    const horizontal: number[] = [];
    for (let x = step; x < contentWidth - 8; x += step) vertical.push(x);
    for (let y = step; y < mapHeight - 8; y += step) horizontal.push(y);
    return { vertical, horizontal };
  }, [contentWidth, mapHeight]);

  const foldPositions = useMemo(() => {
    const folds: number[] = [];
    const foldSpan = Math.max(260, viewport.width);
    for (let fx = foldSpan * 0.5; fx < contentWidth - 40; fx += foldSpan) {
      folds.push(fx);
    }
    return folds;
  }, [contentWidth, viewport.width]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    const h = Math.round(e.nativeEvent.layout.height);
    if (w > 180 && h > 160) {
      measuredRef.current = true;
      if (Math.abs(w - viewport.width) > 2 || Math.abs(h - viewport.height) > 2) {
        setViewport({ width: w, height: h });
      }
    }
  };

  const ringScale = activeRingPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.48],
  });
  const ringOpacity = activeRingPulse.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0.65, 0.45, 0],
  });

  const isScrollable = contentWidth > viewport.width + 12;

  return (
    <View style={styles.outerFrame}>
      {/* Subtle cartographer tool strap accent on the left parchment margin */}
      <View pointerEvents="none" style={styles.leftToolRail}>
        <View style={styles.pencilBody}>
          <View style={styles.pencilTip} />
        </View>
        <View style={styles.crayonBody} />
        <View style={styles.leatherStrap} />
      </View>

      <View onLayout={handleLayout} style={styles.parchmentCard}>
        <ScrollView
          ref={scrollRef}
          horizontal
          bounces
          decelerationRate="fast"
          showsHorizontalScrollIndicator={Platform.OS === 'web' && isScrollable}
          contentContainerStyle={{ width: contentWidth, height: mapHeight }}
          style={styles.hScroll}
        >
          {/* SVG Cartographic Layer */}
          <Svg width={contentWidth} height={mapHeight} style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgLinearGradient id="paperGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#f8f0da" />
                <Stop offset="0.52" stopColor="#f1e4c6" />
                <Stop offset="1" stopColor="#e6d3ad" />
              </SvgLinearGradient>
              <SvgLinearGradient id="landGrad" x1="0" y1="0" x2="0.2" y2="1">
                <Stop offset="0" stopColor="#e5d5b1" />
                <Stop offset="0.6" stopColor="#d8c094" />
                <Stop offset="1" stopColor="#c9ab7a" />
              </SvgLinearGradient>
              <SvgLinearGradient id="foldShadow" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="rgba(120, 88, 48, 0)" />
                <Stop offset="0.48" stopColor="rgba(120, 88, 48, 0.12)" />
                <Stop offset="0.52" stopColor="rgba(255, 250, 236, 0.28)" />
                <Stop offset="1" stopColor="rgba(120, 88, 48, 0)" />
              </SvgLinearGradient>
            </Defs>

            {/* Parchment Base */}
            <Rect x="0" y="0" width={contentWidth} height={mapHeight} fill="url(#paperGrad)" />

            {/* Cartographer Grid */}
            <G opacity={0.28}>
              {gridLines.vertical.map((gx) => (
                <Line
                  key={`vg_${gx}`}
                  x1={gx}
                  y1={8}
                  x2={gx}
                  y2={mapHeight - 8}
                  stroke="#b39b72"
                  strokeWidth={1}
                />
              ))}
              {gridLines.horizontal.map((gy) => (
                <Line
                  key={`hg_${gy}`}
                  x1={8}
                  y1={gy}
                  x2={contentWidth - 8}
                  y2={gy}
                  stroke="#b39b72"
                  strokeWidth={1}
                />
              ))}
            </G>

            {/* Organic Kingdom Island */}
            <Path
              d={coast.islandPath}
              fill="rgba(130, 96, 56, 0.14)"
              transform="translate(3, 5)"
            />
            <Path
              d={coast.islandPath}
              fill="url(#landGrad)"
              stroke="#785c3b"
              strokeWidth={2.2}
              strokeLinejoin="round"
            />

            {/* Offshore Islet */}
            <Circle
              cx={coast.isletCx}
              cy={coast.isletCy}
              r="6"
              fill="url(#landGrad)"
              stroke="#785c3b"
              strokeWidth={1.6}
            />

            {/* Hand-drawn shoreline ripples */}
            <G stroke="#937652" strokeWidth={1.3} fill="none" strokeLinecap="round" opacity={0.62}>
              {coast.waves.map((w, idx) => (
                <G key={`wv_${idx}`}>
                  <Path
                    d={`M ${w.x} ${w.y} Q ${w.x + w.w * 0.25} ${w.y - 3.5}, ${w.x + w.w * 0.5} ${w.y} T ${w.x + w.w} ${w.y}`}
                  />
                  <Path
                    d={`M ${w.x + 5} ${w.y + 6} Q ${w.x + 5 + w.w * 0.22} ${w.y + 3}, ${w.x + 5 + w.w * 0.44} ${w.y + 6}`}
                  />
                </G>
              ))}
            </G>

            {/* Parchment Fold Creases */}
            {foldPositions.map((fx) => (
              <Rect
                key={`fold_${fx}`}
                x={fx - 14}
                y={0}
                width={28}
                height={mapHeight}
                fill="url(#foldShadow)"
              />
            ))}

            {/* Dotted West -> East Campaign Trail */}
            {nodes.map((node, idx) => {
              if (idx >= nodes.length - 1) return null;
              const next = nodes[idx + 1];
              const midX = (node.x + next.x) / 2;
              const d = `M ${node.x} ${node.y} C ${midX} ${node.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
              const pathUnlocked = next.unlocked;
              return (
                <G key={`trail_${node.castle.id}`}>
                  <Path
                    d={d}
                    fill="none"
                    stroke={pathUnlocked ? 'rgba(139, 58, 43, 0.2)' : 'rgba(120, 100, 74, 0.14)'}
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  <Path
                    d={d}
                    fill="none"
                    stroke={pathUnlocked ? '#8b3a2b' : '#8c785c'}
                    strokeWidth={pathUnlocked ? 2.8 : 2}
                    strokeDasharray={pathUnlocked ? '7 6' : '4 7'}
                    strokeLinecap="round"
                    opacity={pathUnlocked ? 0.92 : 0.45}
                  />
                </G>
              );
            })}
          </Svg>

          {/* Interactive Castle Nodes */}
          {nodes.map((node, idx) => {
            const prevCastle = idx > 0 ? nodes[idx - 1].castle : null;
            const markerLeft = node.x - 51;
            const markerTop = node.y - 26;
            const isSelected = Boolean(node.unlocked && selectedCastleId === node.castle.id);

            return (
              <Pressable
                key={node.castle.id}
                onPress={() => {
                  if (node.unlocked) {
                    onSelectCastle(node.castle);
                  } else {
                    onLockedCastlePress(node.castle, prevCastle);
                  }
                }}
                style={({ pressed }) => [
                  styles.castleMarker,
                  { left: markerLeft, top: markerTop },
                  pressed && styles.markerPressed,
                ]}
              >
                {/* Selected Castle Subtle Ring (when viewing another unlocked castle) */}
                {isSelected && !node.isActive && (
                  <View
                    pointerEvents="none"
                    style={[styles.selectedHalo, { borderColor: node.castle.accent }]}
                  />
                )}

                {/* Active Pulsing Target Halo */}
                {node.isActive && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.activeHalo,
                      {
                        borderColor: node.castle.accent,
                        opacity: ringOpacity,
                        transform: [{ scale: ringScale }],
                      },
                    ]}
                  />
                )}

                {/* Castle Emblem */}
                <View style={styles.castleEmblemWrap}>
                  <CastleEmblemSvg
                    silhouette={node.castle.silhouette}
                    state={node.state}
                    accent={node.castle.accent}
                    isFinalBoss={node.castle.isFinalBoss}
                    size={38}
                  />

                  {!node.unlocked ? (
                    <View style={styles.lockBadge}>
                      <Text style={styles.badgeText}>🔒</Text>
                    </View>
                  ) : node.conquered ? (
                    <View style={styles.conqueredBadge}>
                      <Text style={styles.conqueredText}>✓</Text>
                    </View>
                  ) : node.isActive ? (
                    <View style={[styles.activeBadge, { backgroundColor: node.castle.accent }]}>
                      <Text style={styles.activeBadgeText}>⚔️</Text>
                    </View>
                  ) : null}

                  {/* Red Push-Pin Stuck Into the Active Castle */}
                  {node.isActive && (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.pushPinWrap,
                        { transform: [{ translateY: pinBob }, { rotate: '11deg' }] },
                      ]}
                    >
                      <PushPinSvg size={22} />
                    </Animated.View>
                  )}
                </View>

                {/* Parchment Nameplate Pill */}
                <View
                  style={[
                    styles.nameplate,
                    node.isActive && styles.nameplateActive,
                    isSelected && [styles.nameplateSelected, { borderColor: node.castle.accent }],
                    !node.unlocked && styles.nameplateLocked,
                    node.castle.isFinalBoss && node.unlocked && styles.nameplateBoss,
                  ]}
                >
                  <View style={styles.nameRow}>
                    {node.castle.isFinalBoss && (
                      <View style={styles.bossPill}>
                        <Text style={styles.bossPillText}>BOSS</Text>
                      </View>
                    )}
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.castleName,
                        !node.unlocked && styles.castleNameLocked,
                        node.castle.isFinalBoss && node.unlocked && styles.castleNameBoss,
                      ]}
                    >
                      {node.castle.name}
                    </Text>
                  </View>

                  <Text style={[styles.castleMeta, !node.unlocked && styles.castleMetaLocked]}>
                    {node.unlocked
                      ? `★ ${node.earnedStars}/${node.maxStars} • ${node.clearedCount}/${node.castle.levels.length}`
                      : `Ch. ${node.castle.levels[0]?.id ?? node.castle.minLevelId}–${
                          node.castle.levels[node.castle.levels.length - 1]?.id ??
                          node.castle.maxLevelId
                        }`}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Pinned Inner Hand-Inked Border */}
        <View pointerEvents="none" style={styles.innerBorderOverlay} />

        {/* Pinned Compass Rose (Top-Left) */}
        <View pointerEvents="none" style={styles.compassWrap}>
          <Svg width={30} height={30} viewBox="-19 -19 38 38">
            <Circle
              cx="0"
              cy="0"
              r="14"
              fill="rgba(248, 240, 218, 0.86)"
              stroke="#8c714e"
              strokeWidth="1.2"
            />
            <Polygon points="0,-12 3,-2.8 0,-5 -3,-2.8" fill="#b91c1c" />
            <Polygon points="0,12 2.6,2.8 0,4.8 -2.6,2.8" fill="#785c3b" />
            <Polygon points="-10,0 -2.8,-2.3 -4.2,0 -2.8,2.3" fill="#785c3b" />
            <Polygon points="10,0 2.8,-2.3 4.2,0 2.8,2.3" fill="#785c3b" />
            <SvgText
              x="0"
              y="-14.2"
              fill="#6e5232"
              fontSize="7.5"
              fontWeight="900"
              textAnchor="middle"
            >
              N
            </SvgText>
          </Svg>
        </View>

        {/* Pinned Map Title Stamp + Swipe Cue (Top-Right) */}
        <View pointerEvents="none" style={styles.mapStamp}>
          <Text style={styles.mapStampEyebrow}>
            {isScrollable ? 'SWIPE MAP ➔' : 'REALM CHART'}
          </Text>
          <Text style={styles.mapStampTitle}>The {castles.length} Castles</Text>
        </View>

        {/* Quick Jump-to-Active Pin Button (Bottom-Left) */}
        {isScrollable && activeNode && (
          <Pressable
            onPress={() => scrollToActive(true)}
            style={({ pressed }) => [styles.jumpPinBtn, pressed && styles.markerPressed]}
          >
            <Text style={styles.jumpPinText}>📍 Active</Text>
          </Pressable>
        )}

        {/* Pinned Scale Bar (Bottom-Right) */}
        <View pointerEvents="none" style={styles.scaleBarWrap}>
          <Svg width={84} height={20} viewBox="0 -14 96 24">
            <SvgText
              x="48"
              y="-4"
              fill="#5d4428"
              fontSize="9"
              fontWeight="800"
              textAnchor="middle"
            >
              {clearedLevelsCount}/{totalLevels} chambers
            </SvgText>
            <Rect
              x="2"
              y="0"
              width="92"
              height="6.5"
              rx="1.5"
              fill="#fdf8ea"
              stroke="#785c3b"
              strokeWidth="1.2"
            />
            <Rect x="2" y="0" width="18.4" height="6.5" fill="#785c3b" />
            <Rect x="38.8" y="0" width="18.4" height="6.5" fill="#785c3b" />
            <Rect x="75.6" y="0" width="18.4" height="6.5" fill="#785c3b" />
          </Svg>
        </View>

        {/* Floating Locked Castle Toast inside Map Frame */}
        {lockedToast && (
          <View pointerEvents="none" style={styles.lockedToast}>
            <Text style={styles.lockedToastText}>🔒 {lockedToast}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    height: 218,
    position: 'relative',
    marginBottom: 8,
  },
  leftToolRail: {
    position: 'absolute',
    left: -9,
    top: 28,
    width: 16,
    height: 82,
    zIndex: 0,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    opacity: 0.92,
  },
  pencilBody: {
    width: 20,
    height: 9,
    borderRadius: 3,
    backgroundColor: '#f59e0b',
    borderWidth: 1.4,
    borderColor: '#78350f',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  pencilTip: {
    width: 6,
    height: 5.5,
    borderRadius: 2,
    backgroundColor: '#fde68a',
    marginRight: 2,
  },
  crayonBody: {
    width: 18,
    height: 9,
    borderRadius: 4,
    backgroundColor: '#22c55e',
    borderWidth: 1.4,
    borderColor: '#14532d',
  },
  leatherStrap: {
    width: 12,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#9a5b32',
    borderWidth: 1.4,
    borderColor: '#451a03',
  },
  parchmentCard: {
    flex: 1,
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#8d724c',
    backgroundColor: '#f1e4c6',
    shadowColor: '#1e1b18',
    shadowOpacity: 0.32,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 9,
  },
  hScroll: {
    flex: 1,
  },
  innerBorderOverlay: {
    position: 'absolute',
    top: 6,
    left: 6,
    right: 6,
    bottom: 6,
    borderRadius: 13,
    borderWidth: 1.3,
    borderColor: 'rgba(158, 136, 102, 0.58)',
  },
  compassWrap: {
    position: 'absolute',
    top: 9,
    left: 10,
  },
  mapStamp: {
    position: 'absolute',
    top: 9,
    right: 10,
    alignItems: 'flex-end',
    backgroundColor: 'rgba(248, 240, 218, 0.88)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(139, 110, 72, 0.45)',
  },
  mapStampEyebrow: {
    color: '#8b3a2b',
    fontSize: 7.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  mapStampTitle: {
    color: '#3d2817',
    fontSize: 11,
    fontWeight: '900',
  },
  jumpPinBtn: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    backgroundColor: 'rgba(251, 245, 230, 0.94)',
    borderWidth: 1.2,
    borderColor: '#b91c1c',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    shadowColor: '#3d2817',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  jumpPinText: {
    color: '#991b1b',
    fontSize: 9,
    fontWeight: '900',
  },
  scaleBarWrap: {
    position: 'absolute',
    bottom: 7,
    right: 10,
    backgroundColor: 'rgba(248, 240, 218, 0.72)',
    borderRadius: 6,
    paddingHorizontal: 3,
    paddingTop: 1,
  },
  lockedToast: {
    position: 'absolute',
    bottom: 38,
    alignSelf: 'center',
    backgroundColor: '#3d2817',
    borderWidth: 1.5,
    borderColor: '#fde047',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: '90%',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  lockedToastText: {
    color: '#fef3c7',
    fontSize: 11.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  castleMarker: {
    position: 'absolute',
    width: 102,
    alignItems: 'center',
  },
  markerPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  activeHalo: {
    position: 'absolute',
    top: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    backgroundColor: 'rgba(251, 191, 36, 0.16)',
  },
  selectedHalo: {
    position: 'absolute',
    top: -1,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  castleEmblemWrap: {
    width: 42,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    bottom: 1,
    right: 0,
    backgroundColor: '#e7dcc5',
    borderWidth: 1.2,
    borderColor: '#7c6b54',
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 8.5,
  },
  conqueredBadge: {
    position: 'absolute',
    bottom: 1,
    right: 0,
    backgroundColor: '#16a34a',
    borderWidth: 1.2,
    borderColor: '#fef9c3',
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conqueredText: {
    color: '#ffffff',
    fontSize: 8.5,
    fontWeight: '900',
  },
  activeBadge: {
    position: 'absolute',
    bottom: 1,
    right: 0,
    borderWidth: 1.2,
    borderColor: '#ffffff',
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadgeText: {
    fontSize: 8.5,
  },
  pushPinWrap: {
    position: 'absolute',
    top: -14,
    right: 1,
  },
  nameplate: {
    marginTop: -1,
    backgroundColor: '#fbf5e6',
    borderWidth: 1.3,
    borderColor: '#8d724c',
    borderRadius: 8,
    paddingHorizontal: 5.5,
    paddingVertical: 2.5,
    alignItems: 'center',
    maxWidth: 102,
    shadowColor: '#3d2817',
    shadowOpacity: 0.14,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1.5 },
    elevation: 2,
  },
  nameplateActive: {
    backgroundColor: '#fffbeb',
    borderColor: '#dc2626',
    borderWidth: 1.6,
  },
  nameplateSelected: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
  },
  nameplateLocked: {
    backgroundColor: 'rgba(232, 219, 194, 0.88)',
    borderColor: '#a69374',
  },
  nameplateBoss: {
    backgroundColor: '#3b0d1b',
    borderColor: '#fb7185',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bossPill: {
    backgroundColor: '#e11d48',
    paddingHorizontal: 3.5,
    paddingVertical: 0.5,
    borderRadius: 3.5,
  },
  bossPillText: {
    color: '#ffffff',
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  castleName: {
    color: '#3d2817',
    fontSize: 9.5,
    fontWeight: '900',
    flexShrink: 1,
  },
  castleNameLocked: {
    color: '#6b5a44',
  },
  castleNameBoss: {
    color: '#ffe4e6',
  },
  castleMeta: {
    color: '#785c3b',
    fontSize: 8,
    fontWeight: '800',
    marginTop: 0.5,
  },
  castleMetaLocked: {
    color: '#8a785f',
  },
});
