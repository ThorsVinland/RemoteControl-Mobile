import React, { useEffect, useCallback, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Alert, Platform, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { useCustomAlert } from '../hooks/useCustomAlert';
import { usePCScanner } from '../hooks/usePCScanner';
import { PCCard } from '../components/PCCard';
import { CommandButton } from '../components/CommandButton';
import { SoundService } from '../services/SoundService';
import { ApiService } from '../services/ApiService';
import { NotificationService } from '../services/NotificationService';
import { showToast } from '../utils/toast';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useFocusEffect } from '@react-navigation/native';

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
  const removeDiscoveredPC = useStore((state) => state.removeDiscoveredPC);
  const phoneId = useStore((state) => state.phoneId);

  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedPC, setSelectedPC] = useState<typeof discoveredPCs[0] | null>(null);
  const [pairingCode, setPairingCode] = useState('');

  useEffect(() => {
    loadSavedPCs();
  }, [loadSavedPCs]);

  const handleDeletePC = (pcId: string, pcName: string) => {
    showAlert('Delete PC', `Are you sure you want to remove ${pcName} from your saved devices?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
          removeDiscoveredPC(pcId);
          showToast(`${pcName} removed.`);
        }
      }
    ]);
  };

  // Auto-scan is disabled per user request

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

    if (!phoneId) {
      showToast('Phone ID not found, please restart the app');
      return;
    }

    try {
      const res = await ApiService.connect(pc.ip, phoneId);
      if (res.status === 'success') {
        proceedToConnect(pc);
      }
    } catch (e: any) {
      if (e.message.includes('Unauthorized')) {
        setSelectedPC(pc);
        setPairingCode('');
        setShowCodeModal(true);
      } else {
        if (e.message.includes('another device')) { showAlert('Busy', 'This PC is currently connected to another device.'); } else { showToast('Connection failed: ' + e.message); }
      }
    }
  };

  const handleSubmitCode = async () => {
    if (!selectedPC || !phoneId) return;
    if (pairingCode.length !== 6) {
      showToast('Please enter a 6-digit code');
      return;
    }

    try {
      const res = await ApiService.connect(selectedPC.ip, phoneId, pairingCode);
      if (res.status === 'success') {
        setShowCodeModal(false);
        proceedToConnect(selectedPC);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Invalid pairing code');
    }
  };

  const proceedToConnect = async (pc: typeof discoveredPCs[0]) => {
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
          keyExtractor={(item, index) => `${item.id}-${item.ip}-${index}`}
          renderItem={({ item }) => (
            <PCCard
              name={item.name}
              ip={item.ip}
              isOnline={item.isOnline}
              isBusy={item.isBusy}
              onPress={() => handleSelectPC(item)}
              onWake={() => handleWakePC(item)}
              onDelete={() => handleDeletePC(item.id, item.name)}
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

      {/* Scan QR FAB */}
      <TouchableOpacity
        style={[
          styles.fab,
          {
            backgroundColor: colors.server,
            right: spacing.md,
            bottom: discoveredPCs.length > 0 ? spacing.lg + 180 : spacing.lg + 120,
            width: 56,
            height: 56,
            borderRadius: 28,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 0,
          },
          Platform.OS === 'ios' ? shadows.medium.ios : shadows.medium.android,
        ]}
        onPress={() => navigation.navigate('Scanner')}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons name="qrcode-scan" size={24} color="white" />
      </TouchableOpacity>

      <Modal visible={showCodeModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text, fontSize: typography.h2.fontSize }]}>
              Enter Pairing Code
            </Text>
            <Text style={[styles.modalText, { color: colors.textSecondary }]}>
              Enter the 6-digit code shown on {typeof selectedPC?.name === 'string' ? selectedPC?.name : (selectedPC?.name as any)?.name || 'Unknown PC'}'s screen to pair.
            </Text>
            <TextInput
              style={[styles.codeInput, { color: colors.text, borderColor: colors.border }]}
              value={pairingCode}
              onChangeText={setPairingCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="000000"
              placeholderTextColor={colors.textSecondary}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: 'transparent' }]}
                onPress={() => setShowCodeModal(false)}
              >
                <Text style={{ color: colors.server, fontWeight: 'bold' }}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.surfaceVariant, flexDirection: 'row', alignItems: 'center' }]}
                onPress={() => {
                  setShowCodeModal(false);
                  navigation.navigate('Scanner');
                }}
              >
                <MaterialCommunityIcons name="qrcode-scan" size={16} color={colors.server} style={{ marginRight: 6 }} />
                <Text style={{ color: colors.server, fontWeight: 'bold' }}>Scan</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.server }]}
                onPress={handleSubmitCode}
              >
                <Text style={{ color: 'white', fontWeight: 'bold' }}>Pair</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    padding: 24,
    borderRadius: 16,
  },
  modalTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalText: {
    marginBottom: 16,
    textAlign: 'center',
    lineHeight: 20,
  },
  codeInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  }
});

export default HomeScreen;


