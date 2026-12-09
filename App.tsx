import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, View, StyleSheet, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useStore } from './src/store';
import * as Clipboard from 'expo-clipboard';
import AppNavigator from './src/navigation/AppNavigator';
import { NotificationService } from './src/services/NotificationService';
import { FileTransferService } from './src/services/FileTransferService';
import { showToast } from './src/utils/toast';

import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  const initializeDevice = useStore((state) => state.initializeDevice);
  const uuid = useStore((state) => state.uuid);
  const mode = useStore((state) => state.mode);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    async function init() {
      try {
        NotificationService.setup().catch(() => {});
        await initializeDevice();
      } catch (err) {
        console.error('Failed to initialize app state on load:', err);
      } finally {
        setIsInitializing(false);
      }
    }
    init();
  }, [initializeDevice]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'background') {
        const pc = useStore.getState().connectedPC;
        NotificationService.show(pc?.name, pc?.ip);
      } else if (nextState === 'active') {
        NotificationService.dismiss();
        FileTransferService.notifyReceivedFilesChanged();
        try {
          const pendingText = await FileTransferService.consumePendingClipboardText();
          if (pendingText) {
            await Clipboard.setStringAsync(pendingText);
            if (useStore.getState().incomingAlertsEnabled) {
              showToast('Text received from PC copied to clipboard');
            }
          }
        } catch {}
      }
    });

    return () => subscription.remove();
  }, []);

  const colorScheme = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && colorScheme === 'dark');

  if (isInitializing || !uuid) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={[styles.loadingContainer, { backgroundColor: '#121212' }]}>
          <ActivityIndicator size="large" color="#1565C0" />
        </View>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
