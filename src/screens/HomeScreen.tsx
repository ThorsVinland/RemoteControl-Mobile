import React, { useEffect, useCallback, useState, useRef } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Alert, Platform, Modal, TextInput, KeyboardAvoidingView, Pressable, BackHandler } from 'react-native';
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
import { getContrastColor } from '../utils/colors';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useFocusEffect } from '@react-navigation/native';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
  navigation: HomeScreenNavigationProp;
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { colors, typography, spacing, shadows, isDark } = useTheme();
  const { showAlert } = useCustomAlert();
  const { startScan, stopScan, isScanning, scanProgress } = usePCScanner();
  const discoveredPCs = useStore((state) => state.discoveredPCs);
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const clearDiscoveredPCs = useStore((state) => state.clearDiscoveredPCs);
  const loadSavedPCs = useStore((state) => state.loadSavedPCs);
  const updatePCOnlineState = useStore((state) => state.updatePCOnlineState);
  const removeDiscoveredPC = useStore((state) => state.removeDiscoveredPC);
  const phoneId = useStore((state) => state.phoneId);
  const deviceName = useStore((state) => state.deviceName);

  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedPC, setSelectedPC] = useState<typeof discoveredPCs[0] | null>(null);
  const [pairingCode, setPairingCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const codeInputRef = useRef<TextInput>(null);
  const backPressCount = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (showCodeModal) {
          closeCodeModal();
          return true; // Prevent default behavior
        }
        
        if (backPressCount.current === 0) {
          backPressCount.current = 1;
          showToast('Press back again to exit');
          setTimeout(() => {
            backPressCount.current = 0;
          }, 2000); // Reset after 2 seconds
          return true; // Prevent default behavior (exit)
        } else {
          BackHandler.exitApp();
          return true;
        }
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () => subscription.remove();
    }, [showCodeModal])
  );

  useEffect(() => {
    loadSavedPCs();
  }, [loadSavedPCs]);

  useEffect(() => {
    if (showCodeModal) {
      setTimeout(() => {
        codeInputRef.current?.focus();
      }, 100);
    }
  }, [showCodeModal]);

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

  // Auto-scan is disabled per user request.
  // Instead, we ping known PCs in the background to update their status (online/offline/busy)
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      let intervalId: NodeJS.Timeout;

      const pollKnownPCs = async () => {
        if (!isActive || isScanning) return;
        const currentPCs = useStore.getState().discoveredPCs;
        
        for (const pc of currentPCs) {
          try {
            const res = await ApiService.ping(pc.ip);
            if (isActive) {
              updatePCOnlineState(pc.id, true, pc.ip, res.isBusy);
            }
          } catch (e) {
            if (isActive) {
              updatePCOnlineState(pc.id, false, pc.ip, false);
            }
          }
        }
      };

      // Poll immediately when screen comes into focus
      pollKnownPCs();
      
      // Then poll every 4 seconds
      intervalId = setInterval(pollKnownPCs, 4000);

      return () => {
        isActive = false;
        clearInterval(intervalId);
      };
    }, [isScanning, updatePCOnlineState])
  );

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
          updatePCOnlineState(offlinePC.id, true);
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
      const res = await ApiService.connect(pc.ip, phoneId, undefined, deviceName);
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
    handleSubmitCodeWithText(pairingCode);
  };

  const handleSubmitCodeWithText = async (code: string) => {
    if (!selectedPC || !phoneId) return;
    if (code.length !== 6) {
      setCodeError(true);
      return;
    }

    try {
      const res = await ApiService.connect(selectedPC.ip, phoneId, code, deviceName);
      if (res.status === 'success') {
        setShowCodeModal(false);
        setCodeError(false);
        proceedToConnect(selectedPC);
      }
    } catch (e: any) {
      setCodeError(true);
    }
  };

  const proceedToConnect = async (pc: typeof discoveredPCs[0]) => {
    setConnectedPC(pc);
    await SoundService.playConnectedSound();
    showToast(`Connected to ${pc.name}`);
    navigation.navigate('Control');
  };

  const closeCodeModal = () => {
    setShowCodeModal(false);
    setCodeError(false);
    setPairingCode('');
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
            textColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Scan QR FAB */}
      <TouchableOpacity
        style={[
          styles.fab,
          {
            backgroundColor: (colors as any).apps || colors.server,
            shadowColor: (colors as any).apps || colors.server,
            right: spacing.md,
            bottom: spacing.lg + 120,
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
        <MaterialCommunityIcons name="qrcode-scan" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {showCodeModal && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "padding"} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <View style={[styles.modalContent, { backgroundColor: colors.surface, padding: 32, borderRadius: 24, alignItems: 'center', width: '100%', maxWidth: 340 }]}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: isDark ? colors.surfaceVariant : '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
                 <MaterialCommunityIcons name="shield-lock-outline" size={28} color={(colors as any).apps || colors.server} />
              </View>

              <Text style={[styles.modalTitle, { color: colors.text, fontSize: 20, marginBottom: 8 }]}>
                Enter pairing code
              </Text>
              <Text style={[styles.modalText, { color: colors.textSecondary, marginBottom: 0 }]}>
                Enter the 6-digit code shown on
              </Text>
              <Text style={[styles.modalText, { color: colors.textSecondary }]}>
                {typeof selectedPC?.name === 'string' ? selectedPC?.name : (selectedPC?.name as any)?.name || 'Unknown PC'}'s screen
              </Text>

              <Pressable style={styles.codeInputContainer} onPress={() => codeInputRef.current?.focus()}>
                {[0, 1, 2, 3, 4, 5].map((index) => {
                  const isActive = pairingCode.length === index || (pairingCode.length === 6 && index === 5);
                  const isFilled = pairingCode.length > index;
                  
                  return (
                    <View 
                      key={index} 
                      style={[
                        styles.digitBox, 
                        { 
                          backgroundColor: isDark ? colors.background : '#F9FAFB',
                          borderColor: codeError ? colors.error : (isActive ? ((colors as any).apps || colors.server) : (isDark ? colors.border : '#E5E7EB')),
                        },
                        isActive && !codeError && styles.digitBoxActive
                      ]}
                    >
                      <Text style={[styles.digitText, { color: codeError ? colors.error : colors.text }]}>
                        {isFilled ? pairingCode[index] : ''}
                      </Text>
                    </View>
                  );
                })}
                
                <TextInput
                  ref={codeInputRef}
                  style={styles.hiddenInput}
                  value={pairingCode}
                  onChangeText={(text) => {
                    if (codeError) setCodeError(false);
                    const numericText = text.replace(/[^0-9]/g, '');
                    setPairingCode(numericText);
                    if (numericText.length === 6) {
                      setTimeout(() => handleSubmitCodeWithText(numericText), 100);
                    }
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  caretHidden
                />
              </Pressable>

              {codeError && (
                <Text style={{ color: colors.error, fontSize: 13, marginTop: -16, marginBottom: 16 }}>
                  Incorrect pairing code. Please try again.
                </Text>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => {
                    closeCodeModal();
                    navigation.navigate('Scanner');
                  }}
                >
                  <MaterialCommunityIcons name="qrcode-scan" size={18} color={(colors as any).apps || colors.server} style={{ marginRight: 6 }} />
                  <Text style={[styles.modalButtonText, { color: (colors as any).apps || colors.server }]}>Scan QR</Text>
                </TouchableOpacity>

                <View style={styles.dotSeparator} />

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: isDark ? 'rgba(255,107,94,0.14)' : 'rgba(229,73,60,0.14)' }]}
                  onPress={closeCodeModal}
                >
                  <Text style={[styles.modalButtonText, { color: colors.error }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </View>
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
  codeInputContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginVertical: 24,
    position: 'relative',
  },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
    zIndex: 10,
  },
  digitBox: {
    width: 42,
    height: 52,
    borderWidth: 1,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  digitBoxActive: {
    borderWidth: 2,
  },
  digitText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    fontWeight: 'bold',
  },
  dotSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
  }
});

export default HomeScreen;


