import * as Haptics from 'expo-haptics';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { buildGameHtml, ResolvedAssetPayload } from '../game/buildGameHtml';
import { LevelBlueprint } from '../levels/types';

interface WebViewInstance {
  injectJavaScript: (script: string) => void;
}

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewInstance> }
>;

export interface GameStageHandle {
  reset: () => void;
  triggerHint: () => void;
  updateAssets: (assets: ResolvedAssetPayload) => void;
}

interface GameStageProps {
  level: LevelBlueprint;
  assets: ResolvedAssetPayload;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onMovesChange: (moves: number) => void;
  onCombo?: (combo: number, label: string, bonusCoins: number) => void;
  onStatusChange: (
    status: 'won' | 'lost',
    reason: string,
    moves: number,
    stars: number,
    earnedCoins: number
  ) => void;
}

export const GameStage = forwardRef<GameStageHandle, GameStageProps>(function GameStage(
  { level, assets, soundEnabled, hapticsEnabled, onMovesChange, onCombo, onStatusChange },
  ref
) {
  const webViewRef = useRef<WebViewInstance | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Build HTML once per level mount; subsequent asset/sound updates stream cleanly via bridge!
  const html = useMemo(() => buildGameHtml(level, assets, soundEnabled), [level.id]);

  const sendCommand = useCallback((cmdObj: Record<string, unknown>) => {
    const json = JSON.stringify(cmdObj);
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(json, '*');
    } else {
      webViewRef.current?.injectJavaScript(
        `window.dispatchEvent(new MessageEvent('message', { data: ${JSON.stringify(json)} })); true;`
      );
    }
  }, []);

  useEffect(() => {
    sendCommand({ cmd: 'updateAssets', assets });
  }, [assets, sendCommand]);

  useEffect(() => {
    sendCommand({ cmd: 'setSound', enabled: soundEnabled });
  }, [soundEnabled, sendCommand]);

  useImperativeHandle(
    ref,
    () => ({
      reset: () => sendCommand({ cmd: 'reset' }),
      triggerHint: () => sendCommand({ cmd: 'hint' }),
      updateAssets: (nextAssets) => sendCommand({ cmd: 'updateAssets', assets: nextAssets }),
    }),
    [sendCommand]
  );

  const handlePayload = useCallback(
    (raw: string) => {
      try {
        const msg = JSON.parse(raw);
        if (!msg || !msg.type) return;
        if (msg.type === 'haptic' && hapticsEnabled && Platform.OS !== 'web') {
          if (msg.style === 'success') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          } else if (msg.style === 'error') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
          } else if (msg.style === 'heavy') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          } else if (msg.style === 'medium') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          } else {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }
        } else if (msg.type === 'pin_toggle') {
          onMovesChange(msg.moves ?? 0);
        } else if (msg.type === 'combo') {
          onCombo?.(msg.combo ?? 1, msg.label ?? '', msg.bonusCoins ?? 0);
        } else if (msg.type === 'status') {
          onStatusChange(
            msg.status,
            msg.reason ?? '',
            msg.moves ?? 0,
            msg.stars ?? 0,
            msg.earnedCoins ?? 0
          );
        }
      } catch {}
    },
    [hapticsEnabled, onMovesChange, onCombo, onStatusChange]
  );

  const onWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      handlePayload(event.nativeEvent.data);
    },
    [handlePayload]
  );

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onMessage = (e: MessageEvent) => {
      if (typeof e.data === 'string') handlePayload(e.data);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handlePayload]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        {React.createElement('iframe', {
          ref: iframeRef,
          srcDoc: html,
          style: { width: '100%', height: '100%', border: 'none', display: 'block' },
          sandbox: 'allow-scripts allow-same-origin',
          title: `Pin Escape - ${level.name}`,
        })}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <NativeWebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        onMessage={onWebViewMessage}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141824',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
});
