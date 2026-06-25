import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useStore } from './src/store';
import { useTheme } from './src/theme';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  const initializeDevice = useStore((state) => state.initializeDevice);
  const uuid = useStore((state) => state.uuid);
  const [isInitializing, setIsInitializing] = useState(true);

  const { colors, isDark } = useTheme();

  useEffect(() => {
    async function init() {
      try {
        await initializeDevice();
      } catch (err) {
        console.error('Failed to initialize app state on load:', err);
      } finally {
        setIsInitializing(false);
      }
    }
    init();
  }, [initializeDevice]);

  if (isInitializing || !uuid) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: '#121212' }]}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
