import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameStoreProvider } from '../store/GameStoreProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GameStoreProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: '#151929' },
          }}
        />
      </GameStoreProvider>
    </SafeAreaProvider>
  );
}
