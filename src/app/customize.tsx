import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS } from '../levels/levels';
import { useGameStore } from '../store/GameStoreProvider';

async function pickPngFromLibrary(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.9,
    base64: true,
  });
  if (result.canceled || !result.assets?.length) return null;
  const item = result.assets[0];
  if (item.base64) {
    const mime = item.mimeType || 'image/png';
    return `data:${mime};base64,${item.base64}`;
  }
  return item.uri ?? null;
}

export default function CustomizeScreen() {
  const {
    assets,
    soundEnabled,
    hapticsEnabled,
    setSoundEnabled,
    setHapticsEnabled,
    updateAssets,
    setRoomBackground,
    resetAssets,
    unlockAllLevels,
    resetProgress,
  } = useGameStore();

  const [selectedRoomId, setSelectedRoomId] = useState(1);
  const [heroUrlDraft, setHeroUrlDraft] = useState(
    assets.characterUri?.startsWith('http') ? assets.characterUri : ''
  );
  const [bgUrlDraft, setBgUrlDraft] = useState(
    assets.globalBackgroundUri?.startsWith('http') ? assets.globalBackgroundUri : ''
  );

  const selectedRoomBg = assets.roomBackgroundUris[selectedRoomId] ?? null;

  return (
    <LinearGradient colors={['#1d2440', '#14182b', '#0f1220']} style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Text style={styles.backBtnText}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>PNG & Visual Studio</Text>
          <Pressable
            onPress={resetAssets}
            style={({ pressed }) => [styles.resetLink, pressed && styles.pressed]}
          >
            <Text style={styles.resetLinkText}>Reset PNGs</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Hero Character PNG */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Hero Character PNG</Text>
            <Text style={styles.cardSub}>
              Swap the default vector hero for any transparent PNG sprite.
            </Text>

            <View style={styles.previewRow}>
              <View style={styles.previewBox}>
                {assets.characterUri ? (
                  <Image
                    source={{ uri: assets.characterUri }}
                    style={styles.previewImgContain}
                    resizeMode="contain"
                  />
                ) : (
                  <Text style={styles.previewFallback}>Vector{'\n'}Default</Text>
                )}
              </View>

              <View style={styles.previewActions}>
                <Pressable
                  onPress={async () => {
                    const uri = await pickPngFromLibrary();
                    if (uri) updateAssets({ characterUri: uri });
                  }}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryBtnText}>Pick PNG Photo</Text>
                </Pressable>
                {assets.characterUri && (
                  <Pressable
                    onPress={() => {
                      setHeroUrlDraft('');
                      updateAssets({ characterUri: null });
                    }}
                    style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.ghostBtnText}>Use Vector Default</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.urlRow}>
              <TextInput
                value={heroUrlDraft}
                onChangeText={setHeroUrlDraft}
                placeholder="Or paste PNG image URL (https://...)"
                placeholderTextColor="#64748b"
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable
                onPress={() => updateAssets({ characterUri: heroUrlDraft.trim() || null })}
                style={styles.applyBtn}
              >
                <Text style={styles.applyBtnText}>Set</Text>
              </Pressable>
            </View>

            {/* Scale adjuster */}
            <View style={styles.stepperRow}>
              <Text style={styles.stepperLabel}>
                Character Size: {Math.round(assets.characterScale * 100)}%
              </Text>
              <View style={styles.stepperBtns}>
                <Pressable
                  onPress={() =>
                    updateAssets({
                      characterScale: Math.max(0.7, Number((assets.characterScale - 0.1).toFixed(1))),
                    })
                  }
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    updateAssets({
                      characterScale: Math.min(1.5, Number((assets.characterScale + 0.1).toFixed(1))),
                    })
                  }
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Burglar / Enemy PNG */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Enemy / Burglar PNG</Text>
            <Text style={styles.cardSub}>
              Optional custom PNG for enemies (used in Rooms 5 & 8).
            </Text>
            <View style={styles.previewRow}>
              <View style={styles.previewBox}>
                {assets.enemyUri ? (
                  <Image
                    source={{ uri: assets.enemyUri }}
                    style={styles.previewImgContain}
                    resizeMode="contain"
                  />
                ) : (
                  <Text style={styles.previewFallback}>Vector{'\n'}Burglar</Text>
                )}
              </View>
              <View style={styles.previewActions}>
                <Pressable
                  onPress={async () => {
                    const uri = await pickPngFromLibrary();
                    if (uri) updateAssets({ enemyUri: uri });
                  }}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryBtnText}>Pick Enemy PNG</Text>
                </Pressable>
                {assets.enemyUri && (
                  <Pressable
                    onPress={() => updateAssets({ enemyUri: null })}
                    style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.ghostBtnText}>Clear Enemy PNG</Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {/* Global Background PNG */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Global Background PNG</Text>
            <Text style={styles.cardSub}>
              Applies behind every room (unless overridden per room below).
            </Text>

            <View style={styles.previewRow}>
              <View style={styles.previewBox}>
                {assets.globalBackgroundUri ? (
                  <Image
                    source={{ uri: assets.globalBackgroundUri }}
                    style={styles.previewImgCover}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.previewFallback}>Vector{'\n'}Backdrop</Text>
                )}
              </View>

              <View style={styles.previewActions}>
                <Pressable
                  onPress={async () => {
                    const uri = await pickPngFromLibrary();
                    if (uri) updateAssets({ globalBackgroundUri: uri });
                  }}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryBtnText}>Pick Background PNG</Text>
                </Pressable>
                {assets.globalBackgroundUri && (
                  <Pressable
                    onPress={() => {
                      setBgUrlDraft('');
                      updateAssets({ globalBackgroundUri: null });
                    }}
                    style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.ghostBtnText}>Use Vector Default</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.urlRow}>
              <TextInput
                value={bgUrlDraft}
                onChangeText={setBgUrlDraft}
                placeholder="Or paste Background PNG URL (https://...)"
                placeholderTextColor="#64748b"
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable
                onPress={() => updateAssets({ globalBackgroundUri: bgUrlDraft.trim() || null })}
                style={styles.applyBtn}
              >
                <Text style={styles.applyBtnText}>Set</Text>
              </Pressable>
            </View>

            <View style={styles.stepperRow}>
              <Text style={styles.stepperLabel}>
                Backdrop Dimming: {Math.round(assets.backgroundDim * 100)}%
              </Text>
              <View style={styles.stepperBtns}>
                <Pressable
                  onPress={() =>
                    updateAssets({
                      backgroundDim: Math.max(0, Number((assets.backgroundDim - 0.05).toFixed(2))),
                    })
                  }
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    updateAssets({
                      backgroundDim: Math.min(0.5, Number((assets.backgroundDim + 0.05).toFixed(2))),
                    })
                  }
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Per-Room Background PNG */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Per-Room Background PNG</Text>
            <Text style={styles.cardSub}>
              Give each room its own illustrated PNG backdrop.
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.roomChips}
            >
              {LEVELS.map((lvl) => {
                const active = lvl.id === selectedRoomId;
                const hasImg = Boolean(assets.roomBackgroundUris[lvl.id]);
                return (
                  <Pressable
                    key={lvl.id}
                    onPress={() => setSelectedRoomId(lvl.id)}
                    style={[styles.roomChip, active && styles.roomChipActive]}
                  >
                    <Text style={[styles.roomChipText, active && styles.roomChipTextActive]}>
                      R{lvl.id} {hasImg ? '●' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.previewRow}>
              <View style={styles.previewBox}>
                {selectedRoomBg ? (
                  <Image
                    source={{ uri: selectedRoomBg }}
                    style={styles.previewImgCover}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.previewFallback}>Room {selectedRoomId}{'\n'}Default</Text>
                )}
              </View>
              <View style={styles.previewActions}>
                <Pressable
                  onPress={async () => {
                    const uri = await pickPngFromLibrary();
                    if (uri) setRoomBackground(selectedRoomId, uri);
                  }}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryBtnText}>Pick Room {selectedRoomId} PNG</Text>
                </Pressable>
                {selectedRoomBg && (
                  <Pressable
                    onPress={() => setRoomBackground(selectedRoomId, null)}
                    style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.ghostBtnText}>Clear Room {selectedRoomId} PNG</Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {/* Static Project Config Note */}
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>Bundling Static PNGs in Code</Text>
            <Text style={styles.infoText}>
              Drop PNGs into assets/backgrounds/ or assets/characters/ and wire them in
              src/config/assets.ts so they ship directly inside the app bundle.
            </Text>
          </View>

          {/* Audio, Haptics & Testing Tools */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Gameplay & Testing</Text>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Sound Effects</Text>
              <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Haptic Feedback</Text>
              <Switch value={hapticsEnabled} onValueChange={setHapticsEnabled} />
            </View>
            <View style={styles.toolBtns}>
              <Pressable onPress={unlockAllLevels} style={styles.ghostBtn}>
                <Text style={styles.ghostBtnText}>Unlock All {LEVELS.length} Rooms</Text>
              </Pressable>
              <Pressable onPress={resetProgress} style={styles.ghostBtn}>
                <Text style={styles.ghostBtnText}>Reset Progress</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 14,
  },
  backBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  backBtnText: { color: '#f8fafc', fontSize: 13, fontWeight: '800' },
  title: { color: '#f8fafc', fontSize: 18, fontWeight: '900' },
  resetLink: { paddingHorizontal: 8, paddingVertical: 6 },
  resetLinkText: { color: '#fca5a5', fontSize: 12, fontWeight: '700' },
  content: { gap: 14, paddingBottom: 36 },
  card: {
    backgroundColor: '#1e253d',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 10,
  },
  cardTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '800' },
  cardSub: { color: '#94a3b8', fontSize: 12, lineHeight: 17 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewBox: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: '#121629',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImgContain: { width: 64, height: 64 },
  previewImgCover: { width: 72, height: 72 },
  previewFallback: { color: '#64748b', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  previewActions: { flex: 1, gap: 8 },
  primaryBtn: {
    backgroundColor: '#fbbf24',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#1e1b4b', fontSize: 13, fontWeight: '900' },
  ghostBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  ghostBtnText: { color: '#e2e8f0', fontSize: 12, fontWeight: '700' },
  urlRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#121629',
    color: '#f8fafc',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  applyBtn: {
    backgroundColor: '#38bdf8',
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: 'center',
  },
  applyBtnText: { color: '#0f172a', fontSize: 12, fontWeight: '900' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  stepperLabel: { color: '#cbd5e1', fontSize: 12, fontWeight: '700' },
  stepperBtns: { flexDirection: 'row', gap: 8 },
  stepBtn: {
    width: 32,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { color: '#f8fafc', fontSize: 16, fontWeight: '800' },
  roomChips: { gap: 6, paddingVertical: 2 },
  roomChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  roomChipActive: { backgroundColor: '#fbbf24' },
  roomChipText: { color: '#cbd5e1', fontSize: 12, fontWeight: '800' },
  roomChipTextActive: { color: '#1e1b4b' },
  infoBox: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    gap: 4,
  },
  infoTitle: { color: '#7dd3fc', fontSize: 13, fontWeight: '800' },
  infoText: { color: '#bae6fd', fontSize: 12, lineHeight: 17 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: { color: '#e2e8f0', fontSize: 13, fontWeight: '700' },
  toolBtns: { flexDirection: 'row', gap: 8, marginTop: 4 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
