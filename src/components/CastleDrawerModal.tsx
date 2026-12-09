import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ROOM_THEMES } from '../config/assets';
import { ResolvedCastle } from '../config/campaign';
import { LevelBlueprint } from '../levels/types';
import { CastleEmblemSvg } from './CastleEmblemSvg';

interface CastleDrawerModalProps {
  castle: ResolvedCastle | null;
  highestUnlocked: number;
  starsByLevel: Record<number, number>;
  roomBackgroundUris: Record<number, string | null>;
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}

export function CastleDrawerModal({
  castle,
  highestUnlocked,
  starsByLevel,
  roomBackgroundUris,
  onSelectLevel,
  onClose,
}: CastleDrawerModalProps) {
  const slideY = useRef(new Animated.Value(380)).current;

  useEffect(() => {
    if (castle) {
      slideY.setValue(380);
      Animated.spring(slideY, {
        toValue: 0,
        friction: 7.5,
        tension: 95,
        useNativeDriver: true,
      }).start();
    }
  }, [castle]);

  if (!castle) return null;

  const castleStars = castle.levels.reduce((sum, l) => sum + (starsByLevel[l.id] ?? 0), 0);
  const castleMaxStars = castle.levels.length * 3;
  const starPct = Math.min(100, Math.round((castleStars / Math.max(1, castleMaxStars)) * 100));
  const clearedCount = castle.levels.filter((l) => (starsByLevel[l.id] ?? 0) > 0).length;
  const conquered = clearedCount === castle.levels.length;

  const nextPlayableLevel =
    castle.levels.find((l) => l.id === highestUnlocked) ??
    castle.levels.find((l) => l.id <= highestUnlocked && (starsByLevel[l.id] ?? 0) === 0) ??
    castle.levels[castle.levels.length - 1] ??
    castle.levels[0];

  const canPlayNext = nextPlayableLevel && nextPlayableLevel.id <= highestUnlocked;
  const targetLevel = canPlayNext ? nextPlayableLevel : castle.levels[0];

  const renderChamberRow = (level: LevelBlueprint) => {
    const unlocked = level.id <= highestUnlocked;
    const stars = starsByLevel[level.id] ?? 0;
    const palette = ROOM_THEMES[level.theme];
    const isNext = level.id === highestUnlocked;
    const hasPng = Boolean(roomBackgroundUris[level.id]);
    const isFinalChamber = Boolean(castle.isFinalBoss && level.id === castle.levels[castle.levels.length - 1]?.id);

    return (
      <Pressable
        key={level.id}
        disabled={!unlocked}
        onPress={() => onSelectLevel(level.id)}
        style={({ pressed }) => [
          styles.chamberCard,
          isNext && styles.chamberCardNext,
          !unlocked && styles.chamberCardLocked,
          pressed && unlocked && styles.pressed,
        ]}
      >
        <LinearGradient
          colors={[palette.skyTop, palette.skyMid, palette.roofMid]}
          style={styles.chamberSwatch}
        >
          <Text style={styles.chamberNum}>{unlocked ? level.id : '🔒'}</Text>
        </LinearGradient>

        <View style={styles.chamberInfo}>
          <View style={styles.chamberTopRow}>
            <Text style={styles.chamberFloor} numberOfLines={1}>
              {level.floorLabel}
            </Text>
            {isNext && (
              <View style={styles.nextChip}>
                <Text style={styles.nextChipText}>NEXT</Text>
              </View>
            )}
            {isFinalChamber && !isNext && (
              <View style={styles.bossChip}>
                <Text style={styles.bossChipText}>FINAL BOSS</Text>
              </View>
            )}
            {hasPng && (
              <View style={styles.pngChip}>
                <Text style={styles.pngChipText}>PNG</Text>
              </View>
            )}
          </View>
          <Text style={styles.chamberName} numberOfLines={1}>
            {level.name}
          </Text>
          <Text style={styles.chamberSub} numberOfLines={1}>
            {level.subtitle}
          </Text>
        </View>

        <View style={styles.chamberRight}>
          <Text style={styles.chamberStars}>
            {[1, 2, 3].map((s) => (s <= stars ? '★' : '☆')).join('')}
          </Text>
          <Text style={styles.chamberPar}>Par {level.parMoves}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <Modal visible={Boolean(castle)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <Animated.View style={[styles.sheetWrap, { transform: [{ translateY: slideY }] }]}>
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <View style={styles.handleBar} />

            {/* Castle Header */}
            <View style={styles.header}>
              <View style={styles.emblemBox}>
                <CastleEmblemSvg
                  silhouette={castle.silhouette}
                  state={conquered ? 'conquered' : 'active'}
                  accent={castle.accent}
                  isFinalBoss={castle.isFinalBoss}
                  size={54}
                />
              </View>

              <View style={styles.headerText}>
                <View style={styles.eyebrowRow}>
                  <Text style={[styles.eyebrow, { color: castle.accent }]}>
                    CASTLE {castle.order} • {castle.regionLabel.toUpperCase()}
                  </Text>
                  {castle.bossName && (
                    <View style={styles.bossTag}>
                      <Text style={styles.bossTagText}>👑 {castle.bossName}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.title}>{castle.name}</Text>
                <Text style={styles.storyHook} numberOfLines={2}>
                  {castle.storyHook}
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            {/* Castle Star Bar */}
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>
                {clearedCount}/{castle.levels.length} Chambers Cleared
              </Text>
              <Text style={[styles.progressStars, { color: castle.accent }]}>
                ★ {castleStars}/{castleMaxStars}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${starPct}%`, backgroundColor: castle.accent },
                ]}
              />
            </View>

            {/* Chambers List */}
            <ScrollView
              style={styles.chambersScroll}
              contentContainerStyle={styles.chambersList}
              showsVerticalScrollIndicator={false}
            >
              {castle.levels.map(renderChamberRow)}
            </ScrollView>

            {/* Quick Launch Footer */}
            {targetLevel && (
              <Pressable
                onPress={() => onSelectLevel(targetLevel.id)}
                style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={
                    castle.isFinalBoss
                      ? ['#e11d48', '#be123c']
                      : ['#22c55e', '#16a34a']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaBtn}
                >
                  <Text style={styles.ctaText}>
                    {castle.isFinalBoss && targetLevel.id === castle.levels[castle.levels.length - 1]?.id
                      ? `Storm Boss Chamber ${targetLevel.id} ▶`
                      : `Play Chamber ${targetLevel.id}: ${targetLevel.name} ▶`}
                  </Text>
                </LinearGradient>
              </Pressable>
            )}
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    width: '100%',
    maxHeight: '82%',
  },
  sheet: {
    backgroundColor: '#f6edd5',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 2.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: '#8d724c',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
  },
  handleBar: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#b7a078',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  emblemBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#eadab7',
    borderWidth: 1.5,
    borderColor: '#a68b62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  bossTag: {
    backgroundColor: '#ffe4e6',
    borderWidth: 1,
    borderColor: '#fda4af',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  bossTagText: {
    color: '#be123c',
    fontSize: 9,
    fontWeight: '900',
  },
  title: {
    color: '#3d2817',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 1,
  },
  storyHook: {
    color: '#6b5235',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 16,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e5d4b0',
    borderWidth: 1.2,
    borderColor: '#9e835d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#3d2817',
    fontSize: 14,
    fontWeight: '900',
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 5,
  },
  progressLabel: {
    color: '#6b5235',
    fontSize: 11,
    fontWeight: '800',
  },
  progressStars: {
    fontSize: 12,
    fontWeight: '900',
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#dfd0ae',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#c3ad85',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  chambersScroll: {
    maxHeight: 340,
  },
  chambersList: {
    gap: 8,
    paddingBottom: 10,
  },
  chamberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fbf5e6',
    borderRadius: 15,
    padding: 10,
    borderWidth: 1.4,
    borderColor: '#cab38b',
    gap: 11,
  },
  chamberCardNext: {
    backgroundColor: '#fffbeb',
    borderColor: '#d97706',
    borderWidth: 1.8,
  },
  chamberCardLocked: {
    opacity: 0.55,
    backgroundColor: '#eadcc0',
  },
  chamberSwatch: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(61, 40, 23, 0.3)',
  },
  chamberNum: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  chamberInfo: {
    flex: 1,
  },
  chamberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chamberFloor: {
    color: '#8b5e34',
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  nextChip: {
    backgroundColor: '#fde047',
    borderWidth: 1,
    borderColor: '#ca8a04',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  nextChipText: {
    color: '#451a03',
    fontSize: 8.5,
    fontWeight: '900',
  },
  bossChip: {
    backgroundColor: '#ffe4e6',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  bossChipText: {
    color: '#be123c',
    fontSize: 8.5,
    fontWeight: '900',
  },
  pngChip: {
    backgroundColor: '#d1fae5',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  pngChipText: {
    color: '#065f46',
    fontSize: 8.5,
    fontWeight: '800',
  },
  chamberName: {
    color: '#3d2817',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 1,
  },
  chamberSub: {
    color: '#785c3b',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  chamberRight: {
    alignItems: 'flex-end',
  },
  chamberStars: {
    color: '#d97706',
    fontSize: 13,
    letterSpacing: 1,
  },
  chamberPar: {
    color: '#8c7250',
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
  },
  ctaWrap: {
    marginTop: 6,
  },
  ctaBtn: {
    borderRadius: 15,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  ctaText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
