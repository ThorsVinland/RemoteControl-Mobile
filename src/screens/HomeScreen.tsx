import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { useCustomAlert } from '../hooks/useCustomAlert';
import { usePCScanner } from '../hooks/usePCScanner';
import { PCCard } from '../components/PCCard';
import { CommandButton } from '../components/CommandButton';
import { OnboardingWirelessDebugModal } from '../components/OnboardingWirelessDebugModal';
import { SoundService } from '../services/SoundService';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';
import { STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN } from '../utils/constants';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
  navigation: HomeScreenNavigationProp;
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { colors, typography, spacing, shadows } = useTheme();
  const { showAlert } = useCustomAlert();
  const { startScan, stopScan, isScanning, scanProgress } = usePCScanner();
  const discoveredPCs = useStore((state) => state.discoveredPCs);
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const clearDiscoveredPCs = useStore((state) => state.clearDiscoveredPCs);
  const loadSavedPCs = useStore((state) => state.loadSavedPCs);
  const updatePCOnlineState = useStore((state) => state.updatePCOnlineState);

  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  useEffect(() => {
    loadSavedPCs();
    checkOnboarding();
  }, [loadSavedPCs]);

  const checkOnboarding = async () => {
    try {
      const hasSeen = await AsyncStorage.getItem(STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN);
      if (!hasSeen) {
        setShowOnboardingModal(true);
      }
    } catch (e) {
      console.warn('Failed to check onboarding status:', e);
    }
  };

  const handleCloseOnboarding = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN, 'true');
    } catch (e) {
      console.warn('Failed to save onboarding status:', e);
    }
    setShowOnboardingModal(false);
  };

  const handleWakePC = async (offlinePC: typeof discoveredPCs[0]) => {
    if (!offlinePC.mac) {
      showAlert('Error', 'No MAC address saved for this PC. Cannot wake it up.', [{ text: 'OK' }]);
      return;
    }

    const onlinePC = discoveredPCs.find((pc) => pc.isOnline);
    if (!onlinePC) {
      showAlert(
        '⚠️ No Online PC',
        'At least one PC must be online to send a Wake signal.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    try {
      await ApiService.wakeup(onlinePC.ip, offlinePC.mac);
      showToast(`Wake signal sent to ${offlinePC.name}`);

      let attempts = 0;
      const maxAttempts = 20;
      const intervalId = setInterval(async () => {
        attempts++;
        try {
          await ApiService.ping(offlinePC.ip);
          clearInterval(intervalId);
          updatePCOnlineState(offlinePC.ip, true);
          showToast(`✅ ${offlinePC.name} is now online!`);
        } catch (e) {
          if (attempts >= maxAttempts) {
            clearInterval(intervalId);
            showToast('⏱ Wake timeout');
          }
        }
      }, 3000);
    } catch (e) {
      showToast('Failed to send wake signal');
      console.warn('Wake failed', e);
    }
  };

  const handleSelectPC = async (pc: typeof discoveredPCs[0]) => {
    if (isScanning) {
      stopScan();
    }

    setConnectedPC(pc);
    await SoundService.playConnectedSound();
    showToast(`Connected to ${pc.name}`);
    navigation.navigate('Control');
  };

  const handleKillAllServers = () => {
    const count = discoveredPCs.length;
    if (count === 0) {
      showToast('No discovered servers to kill');
      return;
    }

    showAlert(
      'Kill All Servers',
      `This will stop the Java server on all ${count} discovered PC(s). Are you sure?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Kill All',
          style: 'destructive',
          onPress: async () => {
            if (isScanning) {
              stopScan();
            }

            const killPromises = discoveredPCs.map(async (pc) => {
              try {
                await ApiService.killServer(pc.ip);
              } catch (error) {
                console.warn(`Failed to send kill signal to PC at ${pc.ip}:`, error);
              }
            });

            await Promise.all(killPromises);
            clearDiscoveredPCs();
            showToast(`Kill signal sent to ${count} PC(s)`);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <View style={[styles.content, { padding: spacing.md }]}>
        {isScanning && (
          <View style={[styles.progressContainer, { marginBottom: spacing.md }]}>
            <ActivityIndicator size="large" color={colors.scanButton} style={{ marginBottom: spacing.sm }} />
            <Text
              style={[
                styles.progressText,
                { fontSize: typography.body.fontSize, color: colors.textSecondary },
              ]}
            >
              {scanProgress}
            </Text>
          </View>
        )}

        <FlatList
          data={discoveredPCs}
          keyExtractor={(item) => item.ip}
          renderItem={({ item }) => (
            <PCCard
              name={item.name}
              ip={item.ip}
              isOnline={item.isOnline}
              onPress={() => handleSelectPC(item)}
              // onWake={() => handleWakePC(item)}
            />
          )}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 100 }}
          ListEmptyComponent={
            !isScanning ? (
              <View style={styles.emptyContainer}>
                <Text
                  style={[
                    styles.emptyText,
                    {
                      fontSize: typography.body.fontSize,
                      color: colors.textSecondary,
                      marginBottom: spacing.md,
                    },
                  ]}
                >
                  No PCs found. Tap Scan to search.
                </Text>
              </View>
            ) : null
          }
        />

        <View style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          paddingHorizontal: spacing.md,
          paddingBottom: spacing.lg,
          paddingTop: spacing.sm,
          backgroundColor: colors.background,
        }}>
          <CommandButton
            title={isScanning ? 'Stop Scanning' : 'Scan Network'}
            onPress={isScanning ? stopScan : startScan}
            backgroundColor={colors.scanButton}
            textColor={colors.surface}
          />
        </View>
      </View>

      {discoveredPCs.length > 0 && (
        <TouchableOpacity
          style={[
            styles.fab,
            {
              backgroundColor: colors.stopServer,
              right: spacing.md,
              bottom: spacing.lg + 120,
            },
            Platform.OS === 'ios' ? shadows.medium.ios : shadows.medium.android,
          ]}
          onPress={handleKillAllServers}
          activeOpacity={0.8}
        >
          {/* <Text style={styles.fabIcon}>⚠️</Text> */}
          <Text
            style={[
              styles.fabText,
              { fontSize: typography.button.fontSize, fontWeight: typography.button.fontWeight, color: colors.surface },
            ]}
          >
            Kill All Servers
          </Text>
        </TouchableOpacity>
      )}

      <OnboardingWirelessDebugModal
        visible={showOnboardingModal}
        onClose={handleCloseOnboarding}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  listContent: {
    flexGrow: 1,
  },
  progressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressText: {
    fontWeight: '500',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    textAlign: 'center',
  },
  footer: {
    width: '100%',
  },
  fab: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 28,
  },
  fabIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  fabText: {
  },
});

export default HomeScreen;