import React, { useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { usePCScanner } from '../hooks/usePCScanner';
import { PCCard } from '../components/PCCard';
import { CommandButton } from '../components/CommandButton';
import { SoundService } from '../services/SoundService';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
  navigation: HomeScreenNavigationProp;
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { colors, typography, spacing, shadows } = useTheme();
  const { startScan, stopScan, isScanning, scanProgress } = usePCScanner();
  const discoveredPCs = useStore((state) => state.discoveredPCs);
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const clearDiscoveredPCs = useStore((state) => state.clearDiscoveredPCs);
  const loadSavedPCs = useStore((state) => state.loadSavedPCs);
  const updatePCOnlineState = useStore((state) => state.updatePCOnlineState);

  useEffect(() => {
    loadSavedPCs();
  }, [loadSavedPCs]);

  const testDirectPing = async () => {
    try {
      const result = await ApiService.ping('192.168.1.37');
      Alert.alert('Direct Ping', '✅ Found: ' + result);
    } catch (e: any) {
      Alert.alert('Direct Ping', '❌ Failed: ' + e.message);
    }
  };

  const testDirectFetch = async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch('http://192.168.1.37:5000/ping', {
        signal: controller.signal
      });
      clearTimeout(timeout);
      const text = await response.text();
      Alert.alert('Direct Fetch', '✅ Response: ' + text + '\nStatus: ' + response.status);
    } catch (e: any) {
      Alert.alert('Direct Fetch', '❌ Error: ' + e.message + '\nType: ' + e.name);
    }
  };

  const debugNetwork = async () => {
    try {
      const locPerm = await Location.getForegroundPermissionsAsync();
      const netInfo = await NetInfo.fetch();

      Alert.alert(
        'Network Debug',
        'Permission: ' + locPerm.status + '\n' +
        'Granted: ' + locPerm.granted + '\n' +
        'Type: ' + netInfo.type + '\n' +
        'Connected: ' + netInfo.isConnected + '\n' +
        'IP: ' + (netInfo.details as any)?.ipAddress + '\n' +
        'Subnet: ' + (netInfo.details as any)?.subnet + '\n' +
        'SSID: ' + (netInfo.details as any)?.ssid
      );
    } catch (e: any) {
      Alert.alert('Debug Error', e.message);
    }
  };

  const handleWakePC = async (offlinePC: typeof discoveredPCs[0]) => {
    if (!offlinePC.mac) {
      Alert.alert('Error', 'No MAC address saved for this PC. Cannot wake it up.');
      return;
    }
    const onlinePC = discoveredPCs.find(pc => pc.isOnline);
    if (!onlinePC) {
      Alert.alert(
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
    // Auto-stop ongoing scan when selecting a PC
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

    Alert.alert(
      'Kill All Servers',
      `This will stop the Java server on all ${count} discovered PC(s). Are you sure?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Kill All',
          style: 'destructive',
          onPress: async () => {
            // Stop scanning if running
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

            // Execute in parallel
            await Promise.all(killPromises);

            // Clear discoveredPCs in Zustand store
            clearDiscoveredPCs();

            showToast(`Kill signal sent to ${count} PC(s)`);
          },
        },
      ],
      { cancelable: true }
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
              onWake={() => handleWakePC(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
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

        <View style={[styles.footer, { marginTop: spacing.md }]}>
          <CommandButton
            title="🎯 Test Direct Ping"
            onPress={testDirectPing}
            backgroundColor="#2E7D32"
            textColor="#FFFFFF"
          />

          <View style={{ height: 8 }} />

          <CommandButton
            title="🌐 Test Direct Fetch"
            onPress={testDirectFetch}
            backgroundColor="#1565C0"
            textColor="#FFFFFF"
          />

          <View style={{ height: 8 }} />

          <CommandButton
            title="🔍 Debug Network"
            onPress={debugNetwork}
            backgroundColor="#607D8B"
            textColor="#FFFFFF"
          />

          <View style={{ height: 8 }} />

          <CommandButton
            title={isScanning ? 'Stop Scanning' : 'Scan Network'}
            onPress={isScanning ? stopScan : startScan}
            backgroundColor={colors.scanButton}
            textColor="#FFFFFF"
          />

          <View style={{ height: 80 }} />
        </View>
      </View>

      {discoveredPCs.length > 0 && (
        <TouchableOpacity
          style={[
            styles.fab,
            {
              backgroundColor: '#B71C1C',
              right: spacing.md,
              bottom: spacing.lg + 68, // Float above footer
            },
            Platform.OS === 'ios' ? shadows.medium.ios : shadows.medium.android,
          ]}
          onPress={handleKillAllServers}
          activeOpacity={0.8}
        >
          <Text style={styles.fabIcon}>⚠️</Text>
          <Text
            style={[
              styles.fabText,
              { fontSize: typography.button.fontSize, fontWeight: typography.button.fontWeight },
            ]}
          >
            Kill All Servers
          </Text>
        </TouchableOpacity>
      )}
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
    color: '#FFFFFF',
  },
});
export default HomeScreen;
