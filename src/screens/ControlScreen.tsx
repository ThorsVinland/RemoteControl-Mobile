import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, PanResponder, Image, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { useAutoRetry } from '../hooks/useAutoRetry';
import { useCommand } from '../hooks/useCommand';
import { useCustomAlert } from '../hooks/useCustomAlert';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { showToast } from '../utils/toast';
import { AppsModal, AppItem } from '../components/AppsModal';
import { ShortcutModal, ShortcutItem } from '../components/ShortcutModal';
import { COMMANDS, STORAGE_KEY_SAVED_APPS, STORAGE_KEY_SHORTCUTS } from '../utils/constants';
import { ApiService } from '../services/ApiService';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { ClipboardSyncService } from '../services/ClipboardSyncService';
import { NotificationService } from '../services/NotificationService';

type ControlScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Control'>;

interface ControlScreenProps {
  navigation: ControlScreenNavigationProp;
}

const TOUCHPAD_SENSITIVITY = 1.6;

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export function ControlScreen({ navigation }: ControlScreenProps) {
  const { spacing, colors, isDark } = useTheme();
  const { showAlert } = useCustomAlert();
  const connectedPC = useStore((state) => state.connectedPC);
  const ip = connectedPC?.ip ?? '';
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const { isConnected, isChecking, checkConnection } = useAutoRetry();
  const { executeCommand, isLoading } = useCommand();
  const clipboardSyncEnabled = useStore((state) => state.clipboardSyncEnabled);

  const [activeTab, setActiveTab] = useState<'nav' | 'apps'>('nav');

  const [isAppsModalVisible, setAppsModalVisible] = useState(false);
  const [savedApps, setSavedApps] = useState<AppItem[]>([]);
  const [isShortcutModalVisible, setShortcutModalVisible] = useState(false);
  const [savedShortcuts, setSavedShortcuts] = useState<ShortcutItem[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);

  const lastTap = useRef<number>(0);
  const lastMoveTime = useRef<number>(0);
  const isDragging = useRef<boolean>(false);
  const touchStart = useRef<{ time: number } | null>(null);
  const prevDelta = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const virtualMousePos = useRef({ x: 960, y: 540 });
  const singleTapTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDisconnecting = useRef(false);
  const failedPings = useRef(0);

  useEffect(() => {
    if (!connectedPC) return;
    if (!isConnected && !isChecking) {
      failedPings.current += 1;
      if (failedPings.current >= 3) {
        isDisconnecting.current = true;
        const name = connectedPC.name;
        showToast(`Lost connection to ${name}`);
        setConnectedPC(null);
        // NotificationService.dismiss().catch(() => {});
        navigation.navigate('Home');
      }
    } else if (isConnected) {
      failedPings.current = 0;
    }
  }, [isConnected, isChecking, connectedPC, navigation, setConnectedPC]);

  // Helper colors not in the main theme
  const accentDim = isDark ? 'rgba(47,217,196,0.14)' : 'rgba(18,168,147,0.14)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const borderStrong = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
  const accentText = isDark ? '#0b0d12' : '#ffffff';
  const amberDim = isDark ? 'rgba(245,169,63,0.14)' : 'rgba(201,130,15,0.14)';
  const dangerDim = isDark ? 'rgba(255,107,94,0.14)' : 'rgba(229,73,60,0.14)';
  const dangerBorder = isDark ? 'rgba(255,107,94,0.3)' : 'rgba(229,73,60,0.3)';

  useEffect(() => {
    return () => {
      if (singleTapTimeout.current) {
        clearTimeout(singleTapTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    // Clipboard manual push/pull replaces auto-sync
    // No need to startSync/stopSync anymore
  }, [connectedPC, clipboardSyncEnabled]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (isDisconnecting.current || !connectedPC) {
        return;
      }
      e.preventDefault();

      showAlert('Disconnect', 'Are you sure you want to disconnect from this PC?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            isDisconnecting.current = true;
            try {
              await ApiService.disconnect(connectedPC.ip);
            } catch (error) {}
            const name = connectedPC.name;
            setConnectedPC(null);
            showToast(`Disconnected from ${name}`);
            navigation.dispatch(e.data.action);
          },
        },
      ]);
    });
    return unsubscribe;
  }, [navigation, connectedPC, showAlert, setConnectedPC]);

  useEffect(() => {
    loadSavedApps();
    loadSavedShortcuts();
  }, []);

  const loadSavedShortcuts = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY_SHORTCUTS);
      if (data) {
        setSavedShortcuts(JSON.parse(data));
      }
    } catch (error) {
      console.warn('Failed to load shortcuts:', error);
    }
  };

  const loadSavedApps = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY_SAVED_APPS);
      if (data) {
        setSavedApps(JSON.parse(data));
      }
    } catch (error) {
      console.warn('Failed to load apps:', error);
    }
  };

  const handleSaveApps = async (newApps: AppItem[]) => {
    const updated = [...savedApps, ...newApps];
    setSavedApps(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY_SAVED_APPS, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save apps:', e);
    }
  };

  const confirmRemoveApp = (app: AppItem) => {
    showAlert('Remove App', `Are you sure you want to remove ${app.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = savedApps.filter((a) => a.id !== app.id);
          setSavedApps(updated);
          try {
            await AsyncStorage.setItem(STORAGE_KEY_SAVED_APPS, JSON.stringify(updated));
          } catch (e) {
            console.warn('Failed to save apps:', e);
          }
        },
      },
    ]);
  };

  const handleSaveShortcut = async (newShortcut: ShortcutItem) => {
    const updated = [...savedShortcuts, newShortcut];
    setSavedShortcuts(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY_SHORTCUTS, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save shortcuts:', e);
    }
  };

  const confirmRemoveShortcut = (shortcut: ShortcutItem) => {
    showAlert('Remove Shortcut', `Are you sure you want to remove ${shortcut.display}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = savedShortcuts.filter((s) => s.id !== shortcut.id);
          setSavedShortcuts(updated);
          try {
            await AsyncStorage.setItem(STORAGE_KEY_SHORTCUTS, JSON.stringify(updated));
          } catch (e) {
            console.warn('Failed to save shortcuts:', e);
          }
        },
      },
    ]);
  };

  const handlePressShortcut = (shortcut: ShortcutItem) => {
    ApiService.pressShortcut(ip, shortcut.keys).catch(() => {});
  };

  const handleMouseButton = (button: 'left' | 'right' | 'middle') => {
    ApiService.clickMouse(ip, button).catch(() => {});
  };

  const handleScrollButton = (amount: number) => {
    ApiService.scroll(ip, amount).catch(() => {});
  };

  const touchPadResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        isDragging.current = false;
        prevDelta.current = { x: 0, y: 0 };
        touchStart.current = { time: Date.now() };
      },

      onPanResponderMove: (_e, gestureState) => {
        const { dx, dy } = gestureState;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 5) {
          isDragging.current = true;
        }

        const deltaX = dx - prevDelta.current.x;
        const deltaY = dy - prevDelta.current.y;
        prevDelta.current = { x: dx, y: dy };

        virtualMousePos.current = {
          x: virtualMousePos.current.x + deltaX * TOUCHPAD_SENSITIVITY,
          y: virtualMousePos.current.y + deltaY * TOUCHPAD_SENSITIVITY,
        };

        const now = Date.now();
        if (now - lastMoveTime.current > 30) {
          lastMoveTime.current = now;
          ApiService.moveMouse(
            ip,
            Math.round(virtualMousePos.current.x),
            Math.round(virtualMousePos.current.y)
          ).catch(() => {});
        }
      },

      onPanResponderRelease: () => {
        if (isDragging.current) {
          isDragging.current = false;
          touchStart.current = null;
          return;
        }

        const duration = Date.now() - (touchStart.current?.time ?? 0);

        if (duration > 500) {
          ApiService.clickMouse(ip, 'right').catch(() => {});
          touchStart.current = null;
          return;
        }

        const now = Date.now();
        if (now - lastTap.current < 300) {
          if (singleTapTimeout.current) {
            clearTimeout(singleTapTimeout.current);
            singleTapTimeout.current = null;
          }
          ApiService.doubleClick(ip, 'left').catch(() => {});
          lastTap.current = 0;
        } else {
          lastTap.current = now;
          singleTapTimeout.current = setTimeout(() => {
            if (Date.now() - lastTap.current >= 280) {
              ApiService.clickMouse(ip, 'left').catch(() => {});
            }
          }, 300);
        }

        touchStart.current = null;
      },
    })
  ).current;

  // Update navigation header title to PC hostname, fallback to Home Screen if null
  useEffect(() => {
    if (connectedPC) {
      navigation.setOptions({
        title: connectedPC.name,
        headerRight: () => (
          <TouchableOpacity
            onPress={() => navigation.navigate('ScreenShare', { ip: connectedPC.ip, pcName: connectedPC.name })}
            style={[styles.headerShareBtn, { backgroundColor: colors.success }]}
            activeOpacity={0.7}
          >
            <Feather name="monitor" size={14} color={accentText} />
            <Text style={[styles.headerShareText, { color: accentText }]}>Screen Share</Text>
          </TouchableOpacity>
        ),
      });
    } else {
      navigation.navigate('Home');
    }
  }, [connectedPC, navigation, colors, accentText]);

  const handleDisconnect = () => {
    if (!connectedPC) return;
    showAlert('Disconnect', 'Are you sure you want to disconnect from this PC?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          isDisconnecting.current = true;
          try {
            await ApiService.disconnect(connectedPC.ip);
          } catch (error) {}
          const name = connectedPC.name;
          showToast(`Disconnected from ${name}`);
          setConnectedPC(null);
          // NotificationService.dismiss().catch(() => {});
          navigation.navigate('Home');
        },
      },
    ]);
  };

  if (!connectedPC) {
    return null;
  }

  const statusColor = isChecking ? colors.warning : isConnected ? colors.success : colors.error;
  const statusLabel = isChecking ? 'Checking...' : isConnected ? 'Connected' : 'Offline';

  // -------------------------------------------------------------------------
  // Small local presentational helpers (kept in-file so this screen has no
  // dependency on the old icon-bearing components)
  // -------------------------------------------------------------------------
  const SectionLabel = ({ title, icon }: { title: string; icon?: FeatherName }) => (
    <View style={styles.sectionLabelRow}>
      {icon ? <Feather name={icon} size={13} color={colors.textSecondary} style={{ marginRight: 6 }} /> : null}
      <Text style={[styles.sectionLabelText, { color: colors.textSecondary }]}>{title.toUpperCase()}</Text>
    </View>
  );

  const IconTrackButton = ({
    icon,
    onPress,
    active,
    filled,
    size = 24,
  }: {
    icon: FeatherName;
    onPress: () => void;
    active?: boolean;
    filled?: boolean;
    size?: number;
  }) => (
    <TouchableOpacity onPress={onPress} disabled={isLoading || !isConnected} activeOpacity={0.6} style={styles.iconTrackBtn}>
      <Feather
        name={icon}
        size={size}
        color={active ? colors.success : colors.textSecondary}
        style={filled ? { opacity: 1 } : undefined}
      />
    </TouchableOpacity>
  );

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
    executeCommand(COMMANDS.PLAY_PAUSE);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.sm }} showsVerticalScrollIndicator={false}>
        {/* Connection status */}
        <TouchableOpacity onPress={checkConnection} activeOpacity={0.7} style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
          <Feather name="refresh-cw" size={12} color={statusColor} style={{ marginLeft: 6 }} />
        </TouchableOpacity>

        {/* Tabs */}
        <View style={[styles.tabs, { backgroundColor: colors.surface, borderColor: border }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'nav' && { backgroundColor: accentDim }]}
            onPress={() => setActiveTab('nav')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, { color: activeTab === 'nav' ? colors.success : colors.textSecondary }]}>Navigate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'apps' && { backgroundColor: accentDim }]}
            onPress={() => setActiveTab('apps')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, { color: activeTab === 'apps' ? colors.success : colors.textSecondary }]}>Apps</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'nav' ? (
          <>
            {/* Navigation panel */}
            <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
              <SectionLabel title="Navigation" />

              <View style={styles.dpadWrap}>
                <View style={[styles.dpad, { backgroundColor: colors.surfaceVariant, borderColor: colors.success }]}>
                  <TouchableOpacity
                    style={[styles.dpadBtn, styles.dpadUp]}
                    onPress={() => executeCommand(COMMANDS.ARROW_UP)}
                    disabled={isLoading || !isConnected}
                  >
                    <Feather name="chevron-up" size={22} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.dpadBtn, styles.dpadDown]}
                    onPress={() => executeCommand(COMMANDS.ARROW_DOWN)}
                    disabled={isLoading || !isConnected}
                  >
                    <Feather name="chevron-down" size={22} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.dpadBtn, styles.dpadLeft]}
                    onPress={() => executeCommand(COMMANDS.ARROW_LEFT)}
                    disabled={isLoading || !isConnected}
                  >
                    <Feather name="chevron-left" size={22} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.dpadBtn, styles.dpadRight]}
                    onPress={() => executeCommand(COMMANDS.ARROW_RIGHT)}
                    disabled={isLoading || !isConnected}
                  >
                    <Feather name="chevron-right" size={22} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.dpadCenter, { backgroundColor: colors.success }]}
                    onPress={() => executeCommand(COMMANDS.ENTER)}
                    disabled={isLoading || !isConnected}
                  >
                    <Text style={[styles.dpadCenterText, { color: accentText }]}>OK</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.keyRow}>
                <TouchableOpacity
                  style={[styles.keyBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                  onPress={() => executeCommand(COMMANDS.CTRL)}
                  disabled={isLoading || !isConnected}
                >
                  <Text style={[styles.keyBtnText, { color: colors.text }]}>Ctrl</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.keyBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                  onPress={() => executeCommand(COMMANDS.ESCAPE)}
                  disabled={isLoading || !isConnected}
                >
                  <Text style={[styles.keyBtnText, { color: colors.text }]}>Esc</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.keyBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                  onPress={() => executeCommand(COMMANDS.SPACE)}
                  disabled={isLoading || !isConnected}
                >
                  <Text style={[styles.keyBtnText, { color: colors.text }]}>Space</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Volume + Media */}
            <View style={styles.rowsTwo}>
              <View style={[styles.panel, styles.panelHalf, { backgroundColor: colors.surface, borderColor: border }]}>
                <SectionLabel title="Volume" />
                <View style={[styles.iconTrack, { backgroundColor: colors.surfaceVariant, borderColor: border }]}>
                  <IconTrackButton icon="volume-x" onPress={() => executeCommand(COMMANDS.MUTE)} />
                  <IconTrackButton icon="volume-1" onPress={() => executeCommand(COMMANDS.VOLUME_DOWN)} />
                  <IconTrackButton icon="volume-2" onPress={() => executeCommand(COMMANDS.VOLUME_UP)} />
                </View>
              </View>
              <View style={[styles.panel, styles.panelHalf, { backgroundColor: colors.surface, borderColor: border }]}>
                <SectionLabel title="Media" />
                <View style={[styles.iconTrack, { backgroundColor: colors.surfaceVariant, borderColor: border }]}>
                  <IconTrackButton icon="skip-back" onPress={() => executeCommand(COMMANDS.PREVIOUS)} />
                  <IconTrackButton icon={isPlaying ? "pause" : "play"} onPress={handlePlayPause} active filled />
                  <IconTrackButton icon="skip-forward" onPress={() => executeCommand(COMMANDS.NEXT)} />
                </View>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* Clipboard Sync Tools */}
            <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border, paddingBottom: spacing.md }]}>
              <SectionLabel title="Clipboard Sync" />
              <View style={styles.powerGrid}>
                <TouchableOpacity
                  style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                  onPress={() => {
                    if (!connectedPC) return;
                    showAlert(
                      'Send to PC',
                      'What do you want to send?',
                      [
                        {
                          text: 'Text',
                          onPress: async () => {
                            try {
                              const success = await ClipboardSyncService.pushToPc(connectedPC.ip);
                              showToast(success ? 'Text pushed to PC' : 'No text in clipboard');
                            } catch (e) {
                              showToast('Failed to push text');
                            }
                          }
                        },
                        {
                          text: 'Image',
                          onPress: async () => {
                            try {
                              const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
                              if (permissionResult.granted === false) {
                                showToast('Permission to access camera roll is required!');
                                return;
                              }
                              const pickerResult = await ImagePicker.launchImageLibraryAsync({
                                mediaTypes: ['images'],
                                base64: true,
                                quality: 0.5,
                              });
                              if (!pickerResult.canceled && pickerResult.assets[0].base64) {
                                await ApiService.setClipboardImage(connectedPC.ip, pickerResult.assets[0].base64);
                                showToast('Image sent to PC!');
                              }
                            } catch (e) {
                              showToast('Failed to send image');
                            }
                          }
                        },
                        {
                          text: 'Cancel',
                          style: 'cancel'
                        }
                      ]
                    );
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="upload" size={17} color={colors.textSecondary} />
                  <Text style={[styles.powerBtnText, { color: colors.textSecondary }]}>Send to PC</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                  onPress={async () => {
                    try {
                      if (connectedPC) {
                        const success = await ClipboardSyncService.pullFromPc(connectedPC.ip);
                        showToast(success ? 'Pulled from PC clipboard' : 'Nothing new on PC');
                      }
                    } catch (e) {
                      showToast('Failed to pull clipboard');
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="download" size={17} color={colors.textSecondary} />
                  <Text style={[styles.powerBtnText, { color: colors.textSecondary }]}>Pull from PC</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Apps + Shortcuts */}
            <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
              <View style={styles.tileRow}>
                <SectionLabel title="Apps" />
                <TouchableOpacity style={[styles.addTile, { backgroundColor: colors.surfaceVariant, borderColor: borderStrong }]} onPress={() => setAppsModalVisible(true)} activeOpacity={0.7}>
                  <Feather name="plus" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <View style={styles.wrapRow}>
                {savedApps.map((app) => (
                  <TouchableOpacity
                    key={app.id}
                    style={[styles.appButton, { backgroundColor: colors.surfaceVariant }]}
                    onPress={() => executeCommand(app.id as any)}
                    onLongPress={() => confirmRemoveApp(app)}
                    activeOpacity={0.7}
                  >
                    <Image
                      source={app.iconUrl ? { uri: app.iconUrl } : require('../../assets/icons/default.png')}
                      style={styles.appButtonIcon}
                    />
                    <Text style={[styles.appButtonText, { color: colors.text }]} numberOfLines={1}>
                      {app.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={[styles.tileRow, { marginTop: spacing.sm }]}>
                <SectionLabel title="Shortcuts" />
                <TouchableOpacity style={[styles.addTile, { backgroundColor: colors.surfaceVariant, borderColor: borderStrong }]} onPress={() => setShortcutModalVisible(true)} activeOpacity={0.7}>
                  <Feather name="plus" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <View style={styles.wrapRow}>
                {savedShortcuts.map((shortcut) => (
                  <TouchableOpacity
                    key={shortcut.id}
                    style={[styles.shortcutButton, { backgroundColor: colors.surfaceVariant }]}
                    onPress={() => handlePressShortcut(shortcut)}
                    onLongPress={() => confirmRemoveShortcut(shortcut)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.shortcutButtonText, { color: colors.text }]}>{shortcut.display}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Disconnect + Power */}
            <View style={styles.appsPowerGrid}>
              <TouchableOpacity style={[styles.disconnectBtn, { backgroundColor: dangerDim, borderColor: dangerBorder }]} onPress={handleDisconnect} disabled={isLoading} activeOpacity={0.8}>
                <Feather name="power" size={17} color={colors.error} />
                <Text style={[styles.disconnectText, { color: colors.error }]}>Disconnect</Text>
              </TouchableOpacity>

              <View style={[styles.panel, styles.powerPanel, { backgroundColor: colors.surface, borderColor: border }]}>
                <SectionLabel title="Power" />
                <View style={styles.powerGrid}>
                  <TouchableOpacity
                    style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                    onPress={() =>
                      showAlert('Hibernate', 'Are you sure you want to hibernate the PC?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Hibernate', style: 'destructive', onPress: () => executeCommand(COMMANDS.HIBERNATE) },
                      ])
                    }
                    disabled={isLoading || !isConnected}
                    activeOpacity={0.7}
                  >
                    <Feather name="moon" size={17} color={colors.textSecondary} />
                    <Text style={[styles.powerBtnText, { color: colors.textSecondary }]}>Sleep</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                    onPress={() =>
                      showAlert('Restart', 'Are you sure you want to restart the PC?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Restart', style: 'destructive', onPress: () => executeCommand(COMMANDS.RESTART) },
                      ])
                    }
                    disabled={isLoading || !isConnected}
                    activeOpacity={0.7}
                  >
                    <Feather name="refresh-cw" size={17} color={colors.textSecondary} />
                    <Text style={[styles.powerBtnText, { color: colors.textSecondary }]}>Restart</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                    onPress={() =>
                      showAlert('Power Off', 'Are you sure you want to power off the PC?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Power Off', style: 'destructive', onPress: () => executeCommand(COMMANDS.POWER_OFF) },
                      ])
                    }
                    disabled={isLoading || !isConnected}
                    activeOpacity={0.7}
                  >
                    <Feather name="power" size={17} color={colors.textSecondary} />
                    <Text style={[styles.powerBtnText, { color: colors.textSecondary }]}>Shutdown</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                    onPress={() => executeCommand(COMMANDS.LOCK)}
                    disabled={isLoading || !isConnected}
                    activeOpacity={0.7}
                  >
                    <Feather name="lock" size={17} color={colors.textSecondary} />
                    <Text style={[styles.powerBtnText, { color: colors.textSecondary }]}>Lock</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </>
        )}

        {/* Mouse (persistent, shown under both tabs) */}
        <View style={[styles.panel, styles.trackpadPanel, { backgroundColor: colors.surface, borderColor: border }]}>
          <SectionLabel title="Mouse" />

          <TouchableOpacity style={[styles.scrollBar, { backgroundColor: colors.surfaceVariant }]} onPress={() => handleScrollButton(-3)} activeOpacity={0.7}>
            <Feather name="chevron-up" size={12} color={colors.textDisabled} />
            <Text style={[styles.scrollBarText, { color: colors.textDisabled }]}>Scroll Up</Text>
          </TouchableOpacity>

          <View style={styles.trackpadBody}>
            <TouchableOpacity style={[styles.clickZone, { backgroundColor: colors.surfaceVariant }]} onPress={() => handleMouseButton('left')} activeOpacity={0.7}>
              <Text style={[styles.clickZoneText, { color: colors.textDisabled }]}>L</Text>
            </TouchableOpacity>

            <View style={[styles.padSurface, { backgroundColor: colors.surfaceVariant }]} {...touchPadResponder.panHandlers}>
              <Feather name="mouse-pointer" size={20} color={colors.textDisabled} style={{ opacity: 0.5 }} />
            </View>

            <TouchableOpacity style={[styles.clickZone, { backgroundColor: colors.surfaceVariant }]} onPress={() => handleMouseButton('right')} activeOpacity={0.7}>
              <Text style={[styles.clickZoneText, { color: colors.textDisabled }]}>R</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.scrollBar, { backgroundColor: colors.surfaceVariant }]} onPress={() => handleScrollButton(3)} activeOpacity={0.7}>
            <Text style={[styles.scrollBarText, { color: colors.textDisabled }]}>Scroll Down</Text>
            <Feather name="chevron-down" size={12} color={colors.textDisabled} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <AppsModal
        visible={isAppsModalVisible}
        ip={ip}
        savedAppsIds={savedApps.map((a) => a.id)}
        onClose={() => setAppsModalVisible(false)}
        onSave={handleSaveApps}
      />

      <ShortcutModal
        visible={isShortcutModalVisible}
        onClose={() => setShortcutModalVisible(false)}
        onSave={handleSaveShortcut}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  headerShareBtn: {
    marginRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  headerShareText: {
    fontWeight: '700',
    fontSize: 12.5,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 12,
    paddingVertical: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },

  tabs: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 999,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  panel: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  panelHalf: {
    flex: 1,
  },

  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabelText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  dpadWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  dpad: {
    width: 172,
    height: 172,
    borderRadius: 86,
    borderWidth: 2,
    position: 'relative',
  },
  dpadBtn: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadUp: { top: 6, left: '50%', marginLeft: -28, width: 56, height: 44 },
  dpadDown: { bottom: 6, left: '50%', marginLeft: -28, width: 56, height: 44 },
  dpadLeft: { left: 6, top: '50%', marginTop: -28, width: 44, height: 56 },
  dpadRight: { right: 6, top: '50%', marginTop: -28, width: 44, height: 56 },
  dpadCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -28,
    marginLeft: -28,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadCenterText: {
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.5,
  },

  keyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  keyBtnText: {
    fontWeight: '700',
    fontSize: 12,
  },

  rowsTwo: {
    flexDirection: 'row',
    gap: 12,
  },
  iconTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  iconTrackBtn: {
    padding: 2,
  },

  tileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  appButton: {
    width: 78,
    height: 86,
    borderRadius: 14,
    marginRight: 10,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  appButtonIcon: {
    width: 36,
    height: 36,
    resizeMode: 'contain',
    marginBottom: 6,
  },
  appButtonText: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  shortcutButton: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    marginRight: 10,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutButtonText: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  appsPowerGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  disconnectBtn: {
    flex: 1.1,
    borderWidth: 1,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  disconnectText: {
    fontWeight: '700',
    fontSize: 14.5,
  },
  powerPanel: {
    flex: 1,
    marginBottom: 0,
  },
  powerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  powerBtn: {
    width: '47%',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 5,
  },
  powerBtnText: {
    fontSize: 10,
    fontWeight: '700',
  },

  trackpadPanel: {
    gap: 10,
  },
  scrollBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
  },
  scrollBarText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  trackpadBody: {
    flexDirection: 'row',
    gap: 10,
  },
  clickZone: {
    width: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clickZoneText: {
    fontSize: 11,
    fontWeight: '800',
  },
  padSurface: {
    flex: 1,
    minHeight: 130,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ControlScreen;