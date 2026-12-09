import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ROOM_THEMES } from '../config/assets';
import { ResolvedCastle } from '../config/campaign';
import { LevelBlueprint } from '../levels/types';
import { CastleEmblemSvg } from './CastleEmblemSvg';

interface CastleChambersPanelProps {
  castle: ResolvedCastle;
  highestUnlocked: number;
  starsByLevel: Record<number, number>;
  roomBackgroundUris: Record<number, string | null>;
  onSelectLevel: (levelId: number) => void;
}

export function CastleChambersPanel({
  castle,
  highestUnlocked,
  starsByLevel,
  roomBackgroundUris,
  onSelectLevel,
}: CastleChambersPanelProps) {
  const castleStars = castle.levels.reduce((sum, l) => sum + (starsByLevel[l.id] ?? 0), 0);
  const castleMaxStars = castle.levels.length * 3;
  const starPct = Math.min(100, Math.round((castleStars / Math.max(1, castleMaxStars)) * 100));
  const clearedCount = castle.levels.filter((l) => (starsByLevel[l.id] ?? 0) > 0).length;
  const conquered = clearedCount === castle.levels.length;

  const renderChamberRow = (level: LevelBlueprint) => {
    const unlocked = level.id <= highestUnlocked;
    const stars = starsByLevel[level.id] ?? 0;
    const palette = ROOM_THEMES[level.theme];
    const isNext = level.id === highestUnlocked;
    const hasPng = Boolean(roomBackgroundUris[level.id]);
    const isFinalChamber = Boolean(
      castle.isFinalBoss && level.id === castle.levels[castle.levels.length - 1]?.id
    );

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
            <Text style={styles.chamberName} numberOfLines={1}>
              {level.name}
            </Text>
            {isNext && (
              <View style={styles.nextChip}>
                <Text style={styles.nextChipText}>NEXT</Text>
              </View>
            )}
            {isFinalChamber && !isNext && (
              <View style={styles.bossChip}>
                <Text style={styles.bossChipText}>BOSS</Text>
              </View>
            )}
            {hasPng && (
              <View style={styles.pngChip}>
                <Text style={styles.pngChipText}>PNG</Text>
              </View>
            )}
          </View>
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
    <View style={styles.panel}>
      {/* Compact Castle Header */}
      <View style={styles.header}>
        <View style={styles.emblemBox}>
          <CastleEmblemSvg
            silhouette={castle.silhouette}
            state={conquered ? 'conquered' : 'active'}
            accent={castle.accent}
            isFinalBoss={castle.isFinalBoss}
            size={34}
          />
        </View>

        <View style={styles.headerText}>
          <View style={styles.topMetaRow}>
            <Text style={[styles.eyebrow, { color: castle.accent }]} numberOfLines={1}>
              CASTLE {castle.order} • {castle.regionLabel.toUpperCase()}
            </Text>
            {castle.bossName && (
              <View style={styles.bossTag}>
                <Text style={styles.bossTagText}>👑 {castle.bossName}</Text>
              </View>
            )}
          </View>

          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {castle.name}
            </Text>
            <Text style={[styles.starsSummary, { color: castle.accent }]}>
              ★ {castleStars}/{castleMaxStars}
            </Text>
          </View>

          <Text style={styles.storyHook} numberOfLines={1}>
            {castle.storyHook}
          </Text>
        </View>
      </View>

      {/* Thin Progress Bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${starPct}%`, backgroundColor: castle.accent },
          ]}
        />
      </View>

      {/* Scrollable Chambers List */}
      <ScrollView
        style={styles.chambersScroll}
        contentContainerStyle={styles.chambersList}
        showsVerticalScrollIndicator={false}
      >
        {castle.levels.map(renderChamberRow)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#f6edd5',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#8d724c',
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 8,
    marginBottom: 8,
    shadowColor: '#1e1b18',
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  emblemBox: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#eadab7',
    borderWidth: 1.4,
    borderColor: '#a68b62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  bossTag: {
    backgroundColor: '#ffe4e6',
    borderWidth: 1,
    borderColor: '#fda4af',
    paddingHorizontal: 5,
    paddingVertical: 0.5,
    borderRadius: 999,
  },
  bossTagText: {
    color: '#be123c',
    fontSize: 8.5,
    fontWeight: '900',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  title: {
    color: '#3d2817',
    fontSize: 15,
    fontWeight: '900',
    flexShrink: 1,
  },
  starsSummary: {
    fontSize: 11,
    fontWeight: '900',
  },
  storyHook: {
    color: '#6b5235',
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#dfd0ae',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#c3ad85',
    marginTop: 7,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  chambersScroll: {
    flex: 1,
    minHeight: 0,
  },
  chambersList: {
    gap: 6,
    paddingBottom: 2,
  },
  chamberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fbf5e6',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1.3,
    borderColor: '#cab38b',
    gap: 9,
  },
  chamberCardNext: {
    backgroundColor: '#fffbeb',
    borderColor: '#d97706',
    borderWidth: 1.7,
  },
  chamberCardLocked: {
    opacity: 0.52,
    backgroundColor: '#eadcc0',
  },
  chamberSwatch: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.3,
    borderColor: 'rgba(61, 40, 23, 0.28)',
  },
  chamberNum: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  chamberInfo: {
    flex: 1,
    minWidth: 0,
  },
  chamberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chamberName: {
    color: '#3d2817',
    fontSize: 13,
    fontWeight: '900',
    flexShrink: 1,
  },
  nextChip: {
    backgroundColor: '#fde047',
    borderWidth: 1,
    borderColor: '#ca8a04',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  nextChipText: {
    color: '#451a03',
    fontSize: 7.5,
    fontWeight: '900',
  },
  bossChip: {
    backgroundColor: '#ffe4e6',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  bossChipText: {
    color: '#be123c',
    fontSize: 7.5,
    fontWeight: '900',
  },
  pngChip: {
    backgroundColor: '#d1fae5',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  pngChipText: {
    color: '#065f46',
    fontSize: 7.5,
    fontWeight: '800',
  },
  chamberSub: {
    color: '#785c3b',
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  chamberRight: {
    alignItems: 'flex-end',
  },
  chamberStars: {
    color: '#d97706',
    fontSize: 11.5,
    letterSpacing: 0.8,
  },
  chamberPar: {
    color: '#8c7250',
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 1,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
});
