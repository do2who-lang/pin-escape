import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

interface AmbientBackdropProps {
  children: React.ReactNode;
}

const MOTE_CONFIG = Array.from({ length: 14 }, (_, idx) => ({
  leftPct: ((idx * 17 + 7) % 90) + 4,
  topPct: ((idx * 23 + 11) % 86) + 6,
  size: idx % 3 === 0 ? 5 : idx % 2 === 0 ? 4 : 3,
  color: idx % 3 === 0 ? '#fde047' : idx % 3 === 1 ? '#7dd3fc' : '#f9a8d4',
  duration: 4200 + (idx % 5) * 900,
  delay: (idx % 6) * 420,
}));

export function AmbientBackdrop({ children }: AmbientBackdropProps) {
  const orbTopDrift = useRef(new Animated.Value(0)).current;
  const orbBotDrift = useRef(new Animated.Value(0)).current;

  const motes = useRef(
    MOTE_CONFIG.map((cfg) => ({
      ...cfg,
      prog: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    const loops: Animated.CompositeAnimation[] = [];

    const topLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(orbTopDrift, {
          toValue: 1,
          duration: 6200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(orbTopDrift, {
          toValue: 0,
          duration: 6200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    topLoop.start();
    loops.push(topLoop);

    const botLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(orbBotDrift, {
          toValue: 1,
          duration: 7400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(orbBotDrift, {
          toValue: 0,
          duration: 7400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    botLoop.start();
    loops.push(botLoop);

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    motes.forEach((m) => {
      const startLoop = () => {
        const l = Animated.loop(
          Animated.timing(m.prog, {
            toValue: 1,
            duration: m.duration,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        );
        l.start();
        loops.push(l);
      };
      if (m.delay > 0) {
        timers.push(setTimeout(startLoop, m.delay));
      } else {
        startLoop();
      }
    });

    return () => {
      timers.forEach(clearTimeout);
      loops.forEach((l) => l.stop());
    };
  }, []);

  const topOrbY = orbTopDrift.interpolate({ inputRange: [0, 1], outputRange: [0, 20] });
  const topOrbX = orbTopDrift.interpolate({ inputRange: [0, 1], outputRange: [0, -16] });
  const topOrbScale = orbTopDrift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  const botOrbY = orbBotDrift.interpolate({ inputRange: [0, 1], outputRange: [0, -24] });
  const botOrbX = orbBotDrift.interpolate({ inputRange: [0, 1], outputRange: [0, 18] });
  const botOrbScale = orbBotDrift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });

  return (
    <LinearGradient colors={['#1b1642', '#141d3d', '#0c1122']} style={styles.root}>
      {/* Storybook Mansion Roofline / Arch Glow */}
      <View pointerEvents="none" style={styles.archLayer}>
        <View style={styles.archGlow} />
        <View style={styles.archSpireLeft} />
        <View style={styles.archSpireCenter} />
        <View style={styles.archSpireRight} />
      </View>

      {/* Breathing Ambient Gradient Orbs */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbTopRight,
          {
            transform: [
              { translateX: topOrbX },
              { translateY: topOrbY },
              { scale: topOrbScale },
            ],
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbBottomLeft,
          {
            transform: [
              { translateX: botOrbX },
              { translateY: botOrbY },
              { scale: botOrbScale },
            ],
          },
        ]}
      />

      {/* Enchanted Floating Firefly Motes */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {motes.map((m, idx) => {
          const translateY = m.prog.interpolate({
            inputRange: [0, 1],
            outputRange: [16, -68],
          });
          const translateX = m.prog.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0, idx % 2 === 0 ? 10 : -10, 0],
          });
          const opacity = m.prog.interpolate({
            inputRange: [0, 0.25, 0.75, 1],
            outputRange: [0, 0.85, 0.65, 0],
          });
          return (
            <Animated.View
              key={idx}
              style={[
                styles.mote,
                {
                  left: `${m.leftPct}%`,
                  top: `${m.topPct}%`,
                  width: m.size,
                  height: m.size,
                  borderRadius: m.size / 2,
                  backgroundColor: m.color,
                  shadowColor: m.color,
                  opacity,
                  transform: [{ translateX }, { translateY }],
                },
              ]}
            />
          );
        })}
      </View>

      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  archLayer: {
    position: 'absolute',
    top: -18,
    left: 0,
    right: 0,
    height: 180,
    alignItems: 'center',
    opacity: 0.22,
  },
  archGlow: {
    position: 'absolute',
    top: 24,
    width: 320,
    height: 110,
    borderTopLeftRadius: 160,
    borderTopRightRadius: 160,
    backgroundColor: 'rgba(129, 140, 248, 0.22)',
  },
  archSpireLeft: {
    position: 'absolute',
    top: 38,
    left: 36,
    width: 28,
    height: 54,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
  },
  archSpireCenter: {
    position: 'absolute',
    top: 10,
    width: 44,
    height: 68,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: 'rgba(250, 204, 21, 0.16)',
  },
  archSpireRight: {
    position: 'absolute',
    top: 38,
    right: 36,
    width: 28,
    height: 54,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    backgroundColor: 'rgba(244, 114, 182, 0.16)',
  },
  orbTopRight: {
    position: 'absolute',
    top: -60,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -80,
    left: -70,
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
  },
  mote: {
    position: 'absolute',
    shadowOpacity: 0.9,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
});
