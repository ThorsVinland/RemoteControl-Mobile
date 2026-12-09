import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, PanResponder, Image, Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { useAutoRetry } from '../hooks/useAutoRetry';
import { useCommand } from '../hooks/useCommand';
import { useHoldRepeat } from '../hooks/useHoldRepeat';
import { useKeepAlive } from '../hooks/useKeepAlive';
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
import { FileTransferProgress, FileTransferService, ReceivedFileItem } from '../services/FileTransferService';
import { NotificationService } from '../services/NotificationService';
import { ScreenViewer } from '../components/ScreenViewer';
import { PCKeyboardModal } from '../components/PCKeyboardModal';
import { getContrastColor } from '../utils/colors';

type ControlScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Control'>;

interface ControlScreenProps {
  navigation: ControlScreenNavigationProp;
}

const TOUCHPAD_SENSITIVITY = 1.6;

type FeatherName = React.ComponentProps<typeof Feather>['name'];

const SectionLabel = ({
  title,
  icon,
  color,
}: {
  title: string;
  icon?: FeatherName;
  color: string;
}) => (
  <View style={styles.sectionLabelRow}>
    {icon ? <Feather name={icon} size={13} color={color} style={{ marginRight: 6 }} /> : null}
    <Text style={[styles.sectionLabelText, { color }]}>{title.toUpperCase()}</Text>
  </View>
);

const IconTrackButton = ({
  icon,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  active,
  filled,
  activeColor,
  inactiveColor,
  size = 24,
}: {
  icon: FeatherName;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  disabled?: boolean;
  active?: boolean;
  filled?: boolean;
  activeColor: string;
  inactiveColor: string;
  size?: number;
}) => (
  <TouchableOpacity
    onPress={onPress}
    onPressIn={onPressIn}
    onPressOut={onPressOut}
    disabled={disabled}
    activeOpacity={0.6}
    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
    style={styles.iconTrackBtn}
  >
    <Feather
      name={icon}
      size={size}
      color={active ? activeColor : inactiveColor}
      style={filled ? { opacity: 1 } : undefined}
    />
  </TouchableOpacity>
);

export function ControlScreen({ navigation }: ControlScreenProps) {
  useKeepAlive();
  const volumeUpHold = useHoldRepeat(() => executeCommand(COMMANDS.VOLUME_UP, true), 150);
  const volumeDownHold = useHoldRepeat(() => executeCommand(COMMANDS.VOLUME_DOWN, true), 150);
  const scrollUpHold = useHoldRepeat(() => handleScrollButton(-3), 100);
  const scrollDownHold = useHoldRepeat(() => handleScrollButton(3), 100);

  const { spacing, colors, isDark } = useTheme();
  const { showAlert } = useCustomAlert();
  const connectedPC = useStore((state) => state.connectedPC);
  const ip = connectedPC?.ip ?? '';
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const setMode = useStore((state) => state.setMode);
  const { isConnected, isChecking, pingMs, checkConnection } = useAutoRetry();
  const { executeCommand, isLoading } = useCommand();
  const clipboardSyncEnabled = useStore((state) => state.clipboardSyncEnabled);

  useEffect(() => {
    if (!isConnected) {
      volumeUpHold.stop();
      volumeDownHold.stop();
      scrollUpHold.stop();
      scrollDownHold.stop();
    }
  }, [isConnected, volumeUpHold.stop, volumeDownHold.stop, scrollUpHold.stop, scrollDownHold.stop]);

  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [fileProgress, setFileProgress] = useState<FileTransferProgress | null>(null);
  const [receivedFiles, setReceivedFiles] = useState<ReceivedFileItem[]>([]);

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

  const exitToHome = useCallback((message?: string) => {
    if (isDisconnecting.current) return;
    isDisconnecting.current = true;
    if (message) {
      showToast(message);
    }
    NotificationService.clearSession();
    NotificationService.dismiss().catch(() => {});
    setConnectedPC(null);
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  }, [navigation, setConnectedPC]);

  useEffect(() => {
    if (connectedPC) {
      NotificationService.setSession(connectedPC.name, connectedPC.ip);
      NotificationService.isIgnoringBatteryOptimizations().then(async (ignoring) => {
        if (!ignoring) {
          const prompted = await AsyncStorage.getItem('@battery_exempt_prompted');
          if (prompted !== 'true') {
            showAlert(
              'Background Sync',
              'Allow unrestricted battery so files and text arrive in the background.',
              [
                { text: 'Later', style: 'cancel' },
                {
                  text: 'Allow',
                  onPress: async () => {
                    await AsyncStorage.setItem('@battery_exempt_prompted', 'true');
                    NotificationService.requestIgnoreBatteryOptimizations();
                  },
                },
              ]
            );
          }
        }
      }).catch(() => {});
    } else {
      NotificationService.clearSession();
    }
  }, [connectedPC, showAlert]);

  const loadReceivedFiles = useCallback(() => {
    FileTransferService.getReceivedFiles().then(setReceivedFiles).catch(() => {});
  }, []);

  useEffect(() => {
    const unsubProgress = FileTransferService.subscribe(setFileProgress);
    const unsubFiles = FileTransferService.subscribeReceivedFiles(loadReceivedFiles);
    const unsubSync = NotificationService.subscribeSyncEvents(async (ev) => {
      const alertsEnabled = useStore.getState().incomingAlertsEnabled;
      if (ev.type === 'text' && ev.text) {
        try {
          await Clipboard.setStringAsync(ev.text);
          if (alertsEnabled) {
            showToast('Text received from PC');
          }
        } catch {}
      } else if (ev.type === 'file' || ev.type === 'image') {
        FileTransferService.notifyReceivedFilesChanged();
        if (alertsEnabled) {
          showToast(`Saved ${ev.fileName || 'file'}`);
        }
      }
    });
    loadReceivedFiles();
    return () => {
      unsubProgress();
      unsubFiles();
      unsubSync();
    };
  }, [loadReceivedFiles]);

  useEffect(() => {
    if (!connectedPC || AppState.currentState !== 'active') return;
    if (!isConnected && !isChecking) {
      failedPings.current += 1;
      if (failedPings.current >= 2) {
        exitToHome(`Lost connection to ${connectedPC.name}`);
      }
    } else if (isConnected) {
      failedPings.current = 0;
    }
  }, [isConnected, isChecking, connectedPC, exitToHome]);

  // Helper colors mapped to the main theme
  const accentDim = `${(colors as any).apps || colors.server}24`; // 14% opacity hex
  const border = colors.border;
  const borderStrong = colors.border;
  const accentText = getContrastColor((colors as any).apps || colors.server);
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
            NotificationService.clearSession();
            NotificationService.dismiss().catch(() => {});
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
    const updated = [...savedApps];
    for (const app of newApps) {
      if (!updated.some(a => a.id === app.id)) {
        updated.push(app);
      }
    }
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
    const updated = [...savedShortcuts];
    if (!updated.some(s => s.id === newShortcut.id)) {
      updated.push(newShortcut);
    }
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
      const safeName = typeof connectedPC.name === 'string' ? connectedPC.name : (connectedPC.name as any)?.name || 'Unknown PC';
      navigation.setOptions({
        title: safeName,
        headerRight: () => (
          <TouchableOpacity
            onPress={() => setIsScreenSharing((prev) => !prev)}
            style={[styles.headerShareBtn, { backgroundColor: isScreenSharing ? '#EF4B5F33' : (colors as any).apps || colors.server }]}
            activeOpacity={0.7}
          >
            <Feather name={isScreenSharing ? "x-square" : "monitor"} size={14} color={isScreenSharing ? '#EF4B5F' : getContrastColor((colors as any).apps || colors.server)} />
            <Text style={[styles.headerShareText, { color: isScreenSharing ? '#EF4B5F' : getContrastColor((colors as any).apps || colors.server) }]}>
              {isScreenSharing ? 'Stop Share' : 'Share Screen'}
            </Text>
          </TouchableOpacity>
        ),
      });
    } else if (!isDisconnecting.current) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Home' }],
      });
    }
  }, [connectedPC, navigation, colors, isScreenSharing]);

  const handleDisconnect = () => {
    if (!connectedPC) return;
    showAlert('Disconnect', 'Are you sure you want to disconnect from this PC?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          try {
            await ApiService.disconnect(connectedPC.ip);
          } catch (error) {}
          exitToHome(`Disconnected from ${connectedPC.name}`);
        },
      },
    ]);
  };

  const handleKillServer = () => {
    if (!connectedPC) return;
    showAlert('Stop Server', 'Are you sure you want to stop the server on this PC?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Stop Server',
        style: 'destructive',
        onPress: async () => {
          try {
            await ApiService.killServer(connectedPC.ip);
            exitToHome('Server stopped');
          } catch (e) {
            console.warn('Failed to stop server:', e);
            showToast('Failed to stop server');
          }
        },
      },
    ]);
  };

  const handleSendFile = async () => {
    if (!connectedPC) return;
    try {
      const res = await FileTransferService.pickAndSendFile(connectedPC.ip);
      if (res.status === 'success') {
        showToast(`Sent ${res.fileName || 'file'} to PC`);
      }
    } catch (e: any) {
      showToast(e?.message || 'Failed to send file');
    }
  };

  const handleOpenReceivedFile = async (item: ReceivedFileItem) => {
    try {
      await FileTransferService.openFile(item.uri, item.mimeType);
    } catch (e: any) {
      showToast(e?.message || 'No app found to open this file');
    }
  };

  if (!connectedPC) {
    return null;
  }

  const statusColor = isChecking ? colors.warning : isConnected ? colors.success : colors.error;
  const statusLabel = isChecking ? 'Checking...' : isConnected ? 'Connected' : 'Offline';

  const pingColor =
    pingMs === null
      ? colors.textSecondary
      : pingMs < 50
        ? colors.success
        : pingMs < 150
          ? colors.warning
          : colors.error;

  const formattedPing = pingMs !== null ? `${pingMs} ms` : '-- ms';

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
    executeCommand(COMMANDS.PLAY_PAUSE);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      {/* Top Status & Bare Ping Bar (no card/container around ping) */}
      <View
        style={[
          styles.topTelemetryBar,
          {
            borderBottomColor: border,
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        <TouchableOpacity onPress={checkConnection} activeOpacity={0.7} style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
          <Feather name="refresh-cw" size={12} color={statusColor} style={{ marginLeft: 6 }} />
        </TouchableOpacity>

        <TouchableOpacity onPress={checkConnection} activeOpacity={0.7}>
          <Text style={[styles.pingPlainText, { color: pingColor }]}>{formattedPing}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }} 
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        {/* Sticky Header: Screen Viewer */}
        <View style={{ backgroundColor: colors.background, paddingBottom: isScreenSharing ? 16 : 0, zIndex: 10 }}>
          {isScreenSharing && <ScreenViewer ip={ip} />}
        </View>

        {/* Quick Settings Card */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
          <SectionLabel title="Quick Settings" icon="settings" color={colors.textSecondary} />
          <View style={styles.tileRow}>
            <Text style={{ color: colors.text, fontWeight: 'bold' }}>Theme & Colors</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity 
                onPress={() => navigation.navigate('Theme')} 
                style={[styles.iconTrackBtn, { backgroundColor: colors.surfaceVariant, padding: 8, borderRadius: 20 }]}
              >
                <Feather name="aperture" size={16} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setMode(isDark ? 'light' : 'dark')} 
                style={[styles.iconTrackBtn, { backgroundColor: colors.surfaceVariant, padding: 8, borderRadius: 20 }]}
              >
                <Feather name={isDark ? "moon" : "sun"} size={16} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Clipboard & File Transfer */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
          <SectionLabel title="Clipboard & Files" icon="clipboard" color={colors.textSecondary} />
          <View style={styles.twoColRow}>
            <TouchableOpacity
              style={[styles.actionColBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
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
                          const success = await ClipboardSyncService.pushTextToPc(connectedPC.ip);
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
                            quality: 0.7,
                          });
                          if (!pickerResult.canceled && pickerResult.assets && pickerResult.assets.length > 0) {
                            const asset = pickerResult.assets[0];
                            let base64ToSend: string | null = null;
                            try {
                              base64ToSend = await FileTransferService.prepareClipboardImage(asset.uri);
                            } catch {
                              base64ToSend = null;
                            }
                            if (!base64ToSend) {
                              base64ToSend = asset.base64 ?? null;
                            }
                            if (!base64ToSend) {
                              showToast('Could not read selected image');
                              return;
                            }
                            await ApiService.setClipboardImage(connectedPC.ip, base64ToSend);
                            showToast('Image copied to PC clipboard!');
                          }
                        } catch (e: any) {
                          showToast(e?.message ? `Failed to send image: ${e.message}` : 'Failed to send image');
                        }
                      }
                    },
                    {
                      text: 'File',
                      onPress: handleSendFile
                    },
                    { text: 'Cancel', style: 'cancel' }
                  ]
                );
              }}
              activeOpacity={0.7}
            >
              <Feather name="upload" size={17} color={colors.text} />
              <Text style={[styles.powerBtnText, { color: colors.text }]}>Send to PC</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionColBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
              onPress={async () => {
                try {
                  if (connectedPC) {
                    const success = await ClipboardSyncService.pullTextFromPc(connectedPC.ip);
                    showToast(success ? 'Text copied from PC' : 'No text on PC clipboard');
                  }
                } catch (e) {
                  showToast('Failed to receive text');
                }
              }}
              activeOpacity={0.7}
            >
              <Feather name="download" size={17} color={colors.text} />
              <Text style={[styles.powerBtnText, { color: colors.text }]}>Receive Text</Text>
            </TouchableOpacity>
          </View>

          {fileProgress && (
            <View style={styles.progressWrap}>
              <View style={styles.progressHeaderRow}>
                <Text style={[styles.progressFileName, { color: colors.text }]} numberOfLines={1}>
                  {fileProgress.direction === 'upload' ? 'Sending: ' : 'Receiving: '}
                  {fileProgress.fileName}
                </Text>
                <Text style={[styles.progressPercentText, { color: (colors as any).apps || colors.server }]}>
                  {fileProgress.percent}%
                </Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceVariant, borderColor: border }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.max(0, Math.min(100, fileProgress.percent))}%`,
                      backgroundColor: (colors as any).apps || colors.server,
                    },
                  ]}
                />
              </View>
            </View>
          )}

          {receivedFiles.length > 0 && (
            <View style={styles.receivedFilesSection}>
              <View style={styles.tileRow}>
                <Text style={[styles.sectionLabelText, { color: colors.textSecondary }]}>
                  RECEIVED FILES ({receivedFiles.length})
                </Text>
                <TouchableOpacity onPress={() => FileTransferService.clearReceivedFiles()} activeOpacity={0.7}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.error }}>Clear</Text>
                </TouchableOpacity>
              </View>
              <View style={{ gap: 6, marginTop: 8 }}>
                {receivedFiles.slice(0, 5).map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => handleOpenReceivedFile(item)}
                    activeOpacity={0.7}
                    style={[styles.receivedFileRow, { backgroundColor: colors.surfaceVariant, borderColor: border }]}
                  >
                    <Feather name="file" size={14} color={(colors as any).apps || colors.server} />
                    <Text style={[styles.receivedFileName, { color: colors.text }]} numberOfLines={1}>
                      {item.fileName}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: colors.textSecondary }}>
                      {item.size > 1024 * 1024
                        ? `${(item.size / (1024 * 1024)).toFixed(1)} MB`
                        : `${Math.max(1, Math.round(item.size / 1024))} KB`}
                    </Text>
                    <Feather name="external-link" size={13} color={colors.textSecondary} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Media & Volume (Directly below Clipboard) */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
          <SectionLabel title="Media & Volume" icon="music" color={colors.textSecondary} />
          <View style={[styles.iconTrack, { backgroundColor: colors.surfaceVariant, borderColor: border, marginBottom: 10 }]}>
            <IconTrackButton
              icon="volume-x"
              onPress={() => executeCommand(COMMANDS.MUTE)}
              disabled={!isConnected}
              activeColor={colors.apps}
              inactiveColor={colors.textSecondary}
            />
            <IconTrackButton
              icon="volume-1"
              onPressIn={volumeDownHold.onPressIn}
              onPressOut={volumeDownHold.onPressOut}
              disabled={!isConnected}
              activeColor={colors.apps}
              inactiveColor={colors.textSecondary}
            />
            <IconTrackButton
              icon="volume-2"
              onPressIn={volumeUpHold.onPressIn}
              onPressOut={volumeUpHold.onPressOut}
              disabled={!isConnected}
              activeColor={colors.apps}
              inactiveColor={colors.textSecondary}
            />
          </View>
          <View style={[styles.iconTrack, { backgroundColor: colors.surfaceVariant, borderColor: border }]}>
            <IconTrackButton
              icon="skip-back"
              onPress={() => executeCommand(COMMANDS.PREVIOUS)}
              disabled={!isConnected}
              activeColor={colors.apps}
              inactiveColor={colors.textSecondary}
            />
            <IconTrackButton
              icon={isPlaying ? "pause" : "play"}
              onPress={handlePlayPause}
              disabled={!isConnected}
              active
              filled
              activeColor={colors.apps}
              inactiveColor={colors.textSecondary}
            />
            <IconTrackButton
              icon="skip-forward"
              onPress={() => executeCommand(COMMANDS.NEXT)}
              disabled={!isConnected}
              activeColor={colors.apps}
              inactiveColor={colors.textSecondary}
            />
          </View>
        </View>

        {/* Navigation panel */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
          <SectionLabel title="Navigation" icon="move" color={colors.textSecondary} />

          <View style={styles.dpadWrap}>
            <View style={[styles.dpad, { backgroundColor: colors.surfaceVariant, borderColor: colors.apps }]}>
              <TouchableOpacity style={[styles.dpadBtn, styles.dpadUp]} onPress={() => executeCommand(COMMANDS.ARROW_UP)} disabled={!isConnected}>
                <Feather name="chevron-up" size={22} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dpadBtn, styles.dpadDown]} onPress={() => executeCommand(COMMANDS.ARROW_DOWN)} disabled={!isConnected}>
                <Feather name="chevron-down" size={22} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dpadBtn, styles.dpadLeft]} onPress={() => executeCommand(COMMANDS.ARROW_LEFT)} disabled={!isConnected}>
                <Feather name="chevron-left" size={22} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dpadBtn, styles.dpadRight]} onPress={() => executeCommand(COMMANDS.ARROW_RIGHT)} disabled={!isConnected}>
                <Feather name="chevron-right" size={22} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dpadCenter, { backgroundColor: colors.apps }]} onPress={() => executeCommand(COMMANDS.ENTER)} disabled={!isConnected}>
                <Text style={[styles.dpadCenterText, { color: accentText }]}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.keyRow}>
            <TouchableOpacity style={[styles.keyBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => executeCommand(COMMANDS.CTRL)} disabled={!isConnected}>
              <Text style={[styles.keyBtnText, { color: colors.text }]}>Ctrl</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.keyBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => executeCommand(COMMANDS.ESCAPE)} disabled={!isConnected}>
              <Text style={[styles.keyBtnText, { color: colors.text }]}>Esc</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.keyBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => executeCommand(COMMANDS.SPACE)} disabled={!isConnected}>
              <Text style={[styles.keyBtnText, { color: colors.text }]}>Space</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Apps + Shortcuts */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: border }]}>
          <View style={styles.tileRow}>
            <SectionLabel title="Apps" icon="grid" color={colors.textSecondary} />
            <TouchableOpacity style={[styles.addTile, { backgroundColor: colors.surfaceVariant, borderColor: borderStrong }]} onPress={() => setAppsModalVisible(true)} activeOpacity={0.7}>
              <Feather name="plus" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.wrapRow}>
            {savedApps.map((app, index) => (
              <TouchableOpacity key={`${app.id}-${index}`} style={[styles.appButton, { backgroundColor: colors.surfaceVariant }]} onPress={() => executeCommand(app.id as any)} onLongPress={() => confirmRemoveApp(app)} activeOpacity={0.7}>
                <Image source={app.iconUrl ? { uri: app.iconUrl } : require('../../assets/icons/default.png')} style={styles.appButtonIcon} />
                <Text style={[styles.appButtonText, { color: colors.text }]} numberOfLines={1}>{app.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.tileRow, { marginTop: spacing.sm }]}>
            <SectionLabel title="Shortcuts" icon="zap" color={colors.textSecondary} />
            <TouchableOpacity style={[styles.addTile, { backgroundColor: colors.surfaceVariant, borderColor: borderStrong }]} onPress={() => setShortcutModalVisible(true)} activeOpacity={0.7}>
              <Feather name="plus" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.wrapRow}>
            {savedShortcuts.map((shortcut, index) => (
              <TouchableOpacity key={`${shortcut.id}-${index}`} style={[styles.shortcutButton, { backgroundColor: colors.surfaceVariant }]} onPress={() => handlePressShortcut(shortcut)} onLongPress={() => confirmRemoveShortcut(shortcut)} activeOpacity={0.7}>
                <Text style={[styles.shortcutButtonText, { color: colors.text }]}>{shortcut.display}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Mouse Trackpad */}
        <View style={[styles.panel, styles.trackpadPanel, { backgroundColor: colors.surface, borderColor: border }]}>
          <SectionLabel title="Mouse" icon="mouse-pointer" color={colors.textSecondary} />

          <TouchableOpacity
            style={[styles.scrollBar, { backgroundColor: colors.surfaceVariant }]}
            onPressIn={scrollUpHold.onPressIn}
            onPressOut={scrollUpHold.onPressOut}
            disabled={!isConnected}
            activeOpacity={0.7}
          >
            <Feather name="chevron-up" size={12} color={colors.text} />
            <Text style={[styles.scrollBarText, { color: colors.text }]}>Scroll Up</Text>
          </TouchableOpacity>

          <View style={styles.trackpadBody}>
            <TouchableOpacity style={[styles.clickZone, { backgroundColor: colors.surfaceVariant }]} onPress={() => handleMouseButton('left')} activeOpacity={0.7}>
              <Text style={[styles.clickZoneText, { color: colors.text }]}>L</Text>
            </TouchableOpacity>

            <View style={[styles.padSurface, { backgroundColor: colors.surfaceVariant }]} {...touchPadResponder.panHandlers}>
              <Feather name="mouse-pointer" size={20} color={colors.text} style={{ opacity: 0.5 }} />
            </View>

            <TouchableOpacity style={[styles.clickZone, { backgroundColor: colors.surfaceVariant }]} onPress={() => handleMouseButton('right')} activeOpacity={0.7}>
              <Text style={[styles.clickZoneText, { color: colors.text }]}>R</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.scrollBar, { backgroundColor: colors.surfaceVariant }]}
            onPressIn={scrollDownHold.onPressIn}
            onPressOut={scrollDownHold.onPressOut}
            disabled={!isConnected}
            activeOpacity={0.7}
          >
            <Text style={[styles.scrollBarText, { color: colors.text }]}>Scroll Down</Text>
            <Feather name="chevron-down" size={12} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Disconnect + Power */}
        <View style={styles.appsPowerGrid}>
          <View style={{ flex: 1.1, gap: 8 }}>
            <TouchableOpacity style={[styles.disconnectBtn, { flex: 1, backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={handleDisconnect} disabled={isLoading} activeOpacity={0.8}>
              <Feather name="power" size={17} color={colors.text} />
              <Text style={[styles.disconnectText, { color: colors.text }]}>Disconnect</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.disconnectBtn, { flex: 1, backgroundColor: dangerDim, borderColor: dangerBorder }]} onPress={handleKillServer} disabled={isLoading} activeOpacity={0.8}>
              <Feather name="stop-circle" size={17} color={colors.error} />
              <Text style={[styles.disconnectText, { color: colors.error }]}>Kill Server</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.panel, styles.powerPanel, { backgroundColor: colors.surface, borderColor: border }]}>
            <SectionLabel title="Power" color={colors.textSecondary} />
            <View style={styles.powerGrid}>
              <TouchableOpacity style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => showAlert('Hibernate', 'Are you sure you want to hibernate the PC?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Hibernate', style: 'destructive', onPress: async () => { await executeCommand(COMMANDS.HIBERNATE); exitToHome('PC is hibernating'); } }])} disabled={!isConnected} activeOpacity={0.7}>
                <Feather name="moon" size={17} color={colors.text} />
                <Text style={[styles.powerBtnText, { color: colors.text }]}>Sleep</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => showAlert('Restart', 'Are you sure you want to restart the PC?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Restart', style: 'destructive', onPress: async () => { await executeCommand(COMMANDS.RESTART); exitToHome('PC is restarting'); } }])} disabled={!isConnected} activeOpacity={0.7}>
                <Feather name="refresh-cw" size={17} color={colors.text} />
                <Text style={[styles.powerBtnText, { color: colors.text }]}>Restart</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => showAlert('Power Off', 'Are you sure you want to power off the PC?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Power Off', style: 'destructive', onPress: async () => { await executeCommand(COMMANDS.POWER_OFF); exitToHome('PC is shutting down'); } }])} disabled={!isConnected} activeOpacity={0.7}>
                <Feather name="power" size={17} color={colors.text} />
                <Text style={[styles.powerBtnText, { color: colors.text }]}>Shutdown</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.powerBtn, { backgroundColor: colors.surfaceVariant, borderColor: border }]} onPress={() => showAlert('Lock PC', 'Are you sure you want to lock the PC?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Lock', style: 'destructive', onPress: () => executeCommand(COMMANDS.LOCK) }])} disabled={!isConnected} activeOpacity={0.7}>
                <Feather name="lock" size={17} color={colors.text} />
                <Text style={[styles.powerBtnText, { color: colors.text }]}>Lock</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

      </ScrollView>

      {/* Floating Keyboard Button */}
      {!isKeyboardVisible && (
        <TouchableOpacity 
          style={{
            position: 'absolute',
            bottom: spacing.md + 60, // Moved up to avoid system nav bar and be more reachable
            right: 20,
            backgroundColor: (colors as any).apps || colors.server, // Uses theme primary color
            width: 56,
            height: 56,
            borderRadius: 28,
            justifyContent: 'center',
            alignItems: 'center',
            elevation: 5,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 3,
            zIndex: 1000,
          }}
          onPress={() => setKeyboardVisible(true)}
        >
          <Feather name="command" size={24} color={getContrastColor((colors as any).apps || colors.server)} />
        </TouchableOpacity>
      )}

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

      <PCKeyboardModal
        visible={isKeyboardVisible}
        onClose={() => setKeyboardVisible(false)}
        onKeyPress={(key, modifiers) => {
           if (modifiers && modifiers.length > 0) {
             const keys = [...modifiers, key.toLowerCase()];
             ApiService.pressShortcut(ip, keys).catch(() => {});
           } else if (key.length === 1) {
             ApiService.typeText(ip, key).catch(() => {});
           } else {
             ApiService.pressKey(ip, key).catch(() => {});
           }
        }}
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

  topTelemetryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  pingPlainText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  progressWrap: {
    marginTop: 12,
    gap: 6,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  progressFileName: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
  },
  progressPercentText: {
    fontSize: 12,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionColBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 5,
  },
  receivedFilesSection: {
    marginTop: 14,
  },
  receivedFileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  receivedFileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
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
    minWidth: 48,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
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

