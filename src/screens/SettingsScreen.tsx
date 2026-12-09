import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Platform, TouchableOpacity, Switch, Linking, ToastAndroid, Alert, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { CommandButton } from '../components/CommandButton';
import { showToast } from '../utils/toast';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { getContrastColor } from '../utils/colors';

import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { THEME_PRESETS } from '../theme/presets';
import { FileTransferService } from '../services/FileTransferService';
import { NotificationService, PermissionItem, SyncDiagnostics } from '../services/NotificationService';

const DESKTOP_DOWNLOAD_URL = 'https://github.com/ThorsVinland/RemoteControl-PC/releases/latest';

type SettingsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Settings'>;

interface SettingsScreenProps {
  navigation: SettingsScreenNavigationProp;
}

export function SettingsScreen({ navigation }: SettingsScreenProps) {
  const { colors, typography, spacing } = useTheme();
  const uuid = useStore((state) => state.uuid);
  const deviceName = useStore((state) => state.deviceName);
  const setDeviceName = useStore((state) => state.setDeviceName);
  const mode = useStore((state) => state.mode);
  const setMode = useStore((state) => state.setMode);
  const activePresetId = useStore((state) => state.activePresetId);
  const soundsEnabled = useStore((state) => state.soundsEnabled);
  const setSoundsEnabled = useStore((state) => state.setSoundsEnabled);
  const clipboardSyncEnabled = useStore((state) => state.clipboardSyncEnabled);
  const setClipboardSyncEnabled = useStore((state) => state.setClipboardSyncEnabled);

  const [inputName, setInputName] = useState(deviceName);
  const [downloadFolderLabel, setDownloadFolderLabel] = useState('Downloads/RemotePC');
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [syncDiagnostics, setSyncDiagnostics] = useState<SyncDiagnostics | null>(null);

  const refreshSystemStatus = useCallback(async () => {
    FileTransferService.getDownloadFolderLabel().then(setDownloadFolderLabel).catch(() => {});
    if (Platform.OS === 'android') {
      NotificationService.getPermissionsStatus().then(setPermissions).catch(() => {});
      NotificationService.getSyncDiagnostics().then(setSyncDiagnostics).catch(() => {});
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshSystemStatus();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          refreshSystemStatus();
        }
      });
      return () => sub.remove();
    }, [refreshSystemStatus])
  );

  const missingPermissions = permissions.filter((p) => !p.granted);
  const grantedPermissions = permissions.filter((p) => p.granted);
  const batteryItem = permissions.find((p) => p.id === 'battery_optimization');
  const batteryUnrestricted = batteryItem ? batteryItem.granted : true;

  useEffect(() => {
    setInputName(deviceName);
  }, [deviceName]);

  const handleNavigateToAbout = () => {
    navigation.navigate('About');
  };

  const handleSaveDeviceName = async () => {
    if (!inputName.trim()) {
      showToast('Device name cannot be empty');
      return;
    }
    try {
      await setDeviceName(inputName.trim());
      showToast('Device name saved.');
    } catch (error) {
      showToast('Failed to save device name');
    }
  };

  const renderThemeButton = (optionMode: 'dark' | 'light' | 'system', label: string) => {
    const isSelected = mode === optionMode;
    const buttonBg = isSelected ? colors.scanButton : colors.surfaceVariant;
    const labelColor = isSelected ? '#FFFFFF' : colors.text;

    return (
      <TouchableOpacity
        onPress={() => setMode(optionMode)}
        style={[
          styles.themeButton,
          {
            backgroundColor: buttonBg,
            borderColor: colors.border,
            paddingVertical: spacing.sm,
          },
        ]}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.themeButtonText,
            {
              fontSize: typography.button.fontSize,
              fontWeight: typography.button.fontWeight,
              color: labelColor,
            },
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md }}>
        {/* Device Info Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              marginBottom: spacing.md,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Device Info
          </Text>

          <View style={{ marginBottom: spacing.md }}>
            <Text
              style={[
                styles.label,
                {
                  fontSize: typography.label.fontSize,
                  fontWeight: typography.label.fontWeight,
                  color: colors.textSecondary,
                  marginBottom: spacing.xs,
                },
              ]}
            >
              Device UUID
            </Text>
            <View
              style={[
                styles.uuidContainer,
                { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder },
              ]}
            >
              <Text
                selectable={true}
                style={[
                  styles.uuidText,
                  {
                    fontSize: typography.bodySmall.fontSize,
                    fontWeight: typography.bodySmall.fontWeight,
                    color: colors.inputText,
                  },
                ]}
              >
                {uuid || 'Loading identity...'}
              </Text>
            </View>
          </View>

          <View>
            <Text
              style={[
                styles.label,
                {
                  fontSize: typography.label.fontSize,
                  fontWeight: typography.label.fontWeight,
                  color: colors.textSecondary,
                  marginBottom: spacing.xs,
                },
              ]}
            >
              Device Name
            </Text>
            <View style={styles.deviceNameInputRow}>
              <TextInput
                value={inputName}
                onChangeText={setInputName}
                placeholder="Enter device name"
                placeholderTextColor={colors.placeholder}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                    paddingHorizontal: spacing.md,
                    fontSize: typography.body.fontSize,
                  },
                ]}
              />
              <CommandButton
                title="Save"
                onPress={handleSaveDeviceName}
                backgroundColor={colors.scanButton}
                textColor="#FFFFFF"
                style={styles.saveButton}
              />
            </View>
          </View>
        </View>

        {/* Appearance Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              marginBottom: spacing.md,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Appearance
          </Text>

          <TouchableOpacity
            style={[
              styles.settingRow,
              {
                paddingVertical: spacing.md,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                marginBottom: spacing.md,
              }
            ]}
            onPress={() => navigation.navigate('Theme')}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: typography.body.fontSize, color: colors.text }}>
                Theme
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: typography.body.fontSize, color: colors.textSecondary, marginRight: spacing.sm }}>
                {THEME_PRESETS.find(p => p.id === activePresetId)?.name || 'Theme'}
              </Text>
              <Feather name="chevron-right" size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          <View style={[styles.themeToggleGroup, { borderColor: colors.border }]}>
            {renderThemeButton('dark', 'Dark')}
            {renderThemeButton('light', 'Light')}
            {renderThemeButton('system', 'System')}
          </View>
        </View>

        {/* Sound Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              marginBottom: spacing.md,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            🔊 Sound
          </Text>
          <View style={styles.soundRow}>
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: '600',
                  color: colors.text,
                }}
              >
                App Sounds
              </Text>
            </View>
            <Switch
              value={soundsEnabled}
              onValueChange={setSoundsEnabled}
              trackColor={{ false: colors.border, true: colors.scanButton }}
              thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
              ios_backgroundColor={colors.border}
            />
          </View>
        </View>


        {/* Received Files Folder Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              padding: spacing.md,
              marginBottom: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Received Files Folder
          </Text>
          <View
            style={{
              backgroundColor: colors.inputBackground,
              borderColor: colors.inputBorder,
              borderWidth: 1,
              padding: spacing.sm,
              borderRadius: 8,
              marginBottom: spacing.md,
            }}
          >
            <Text style={{ fontSize: typography.bodySmall.fontSize, color: colors.text }}>
              {downloadFolderLabel}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={async () => {
                try {
                  const res = await FileTransferService.pickDownloadFolder();
                  if (res.status === 'success' && res.label) {
                    setDownloadFolderLabel(res.label);
                    showToast('Received folder updated');
                  }
                } catch (e: any) {
                  showToast(e?.message || 'Failed to pick folder');
                }
              }}
              style={[
                styles.themeButton,
                {
                  backgroundColor: colors.scanButton,
                  borderColor: colors.border,
                  paddingVertical: spacing.sm,
                },
              ]}
              activeOpacity={0.7}
            >
              <Text style={[styles.themeButtonText, { fontSize: typography.button.fontSize, fontWeight: typography.button.fontWeight, color: '#FFFFFF' }]}>
                Change Folder
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                const def = await FileTransferService.resetDownloadFolder();
                setDownloadFolderLabel(def);
                showToast('Reset to default folder');
              }}
              style={[
                styles.themeButton,
                {
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border,
                  paddingVertical: spacing.sm,
                },
              ]}
              activeOpacity={0.7}
            >
              <Text style={[styles.themeButtonText, { fontSize: typography.button.fontSize, fontWeight: typography.button.fontWeight, color: colors.text }]}>
                Reset Default
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Permissions & Background Sync (Android) */}
        {Platform.OS === 'android' && (
          <>
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.cardBorder,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <View style={styles.permissionHeaderRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    {
                      fontSize: typography.h3.fontSize,
                      fontWeight: typography.h3.fontWeight,
                      color: colors.text,
                    },
                  ]}
                >
                  Permissions
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View
                    style={[
                      styles.statusBadgePill,
                      {
                        backgroundColor:
                          missingPermissions.length > 0
                            ? `${colors.error}20`
                            : `${colors.success}20`,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: missingPermissions.length > 0 ? colors.error : colors.success,
                      }}
                    >
                      {missingPermissions.length > 0
                        ? `${missingPermissions.length} Not Granted`
                        : `${grantedPermissions.length} Granted`}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={refreshSystemStatus}
                    style={[styles.refreshIconBtn, { backgroundColor: colors.surfaceVariant }]}
                    activeOpacity={0.7}
                  >
                    <Feather name="refresh-cw" size={14} color={colors.text} />
                  </TouchableOpacity>
                </View>
              </View>

              {missingPermissions.length > 0 && (
                <View style={{ marginTop: spacing.sm }}>
                  <Text style={[styles.permGroupLabel, { color: colors.error }]}>
                    NOT GRANTED ({missingPermissions.length})
                  </Text>
                  {missingPermissions.map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.permRow,
                        {
                          backgroundColor: colors.surfaceVariant,
                          borderColor: `${colors.error}44`,
                        },
                      ]}
                    >
                      <View style={styles.permInfoWrap}>
                        <View style={styles.permTitleRow}>
                          <Feather name="alert-circle" size={14} color={colors.error} />
                          <Text style={[styles.permTitle, { color: colors.text }]}>{item.title}</Text>
                        </View>
                        <Text style={[styles.permDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                          {item.description}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={async () => {
                          await NotificationService.requestPermissionItem(item);
                          refreshSystemStatus();
                          setTimeout(refreshSystemStatus, 600);
                        }}
                        style={[styles.grantBtn, { backgroundColor: colors.scanButton }]}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.grantBtnText}>Grant</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {grantedPermissions.length > 0 && (
                <View style={{ marginTop: spacing.sm }}>
                  <Text style={[styles.permGroupLabel, { color: colors.success }]}>
                    GRANTED ({grantedPermissions.length})
                  </Text>
                  {grantedPermissions.map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.permRow,
                        {
                          backgroundColor: colors.surfaceVariant,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.permInfoWrap}>
                        <View style={styles.permTitleRow}>
                          <Feather name="check-circle" size={14} color={colors.success} />
                          <Text style={[styles.permTitle, { color: colors.text }]}>{item.title}</Text>
                        </View>
                        <Text style={[styles.permDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                          {item.description}
                        </Text>
                      </View>
                      <View style={[styles.grantedPill, { backgroundColor: `${colors.success}20` }]}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: colors.success }}>
                          Granted
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                onPress={() => NotificationService.openAppSettings()}
                style={[
                  styles.themeButton,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingVertical: spacing.sm,
                    marginTop: spacing.sm,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.themeButtonText,
                    {
                      fontSize: typography.button.fontSize,
                      fontWeight: typography.button.fontWeight,
                      color: colors.text,
                    },
                  ]}
                >
                  Open App System Settings
                </Text>
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.cardBorder,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    fontSize: typography.h3.fontSize,
                    fontWeight: typography.h3.fontWeight,
                    color: colors.text,
                    marginBottom: spacing.sm,
                  },
                ]}
              >
                Background Sync Service
              </Text>

              {syncDiagnostics && (
                <View style={[styles.diagBox, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
                  <View style={styles.diagRow}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>Service</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: syncDiagnostics.serviceRunning ? colors.success : colors.textSecondary }}>
                      {syncDiagnostics.serviceRunning ? 'Active' : 'Standby'}
                    </Text>
                  </View>
                  <View style={styles.diagRow}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>Background Polling</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: syncDiagnostics.pollRunning ? colors.success : colors.textSecondary }}>
                      {syncDiagnostics.pollRunning
                        ? `Running (${syncDiagnostics.pollCount} polls)`
                        : 'Idle'}
                    </Text>
                  </View>
                  {syncDiagnostics.lastPollAgeMs >= 0 && (
                    <View style={styles.diagRow}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>Last Poll</Text>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>
                        {Math.round(syncDiagnostics.lastPollAgeMs / 1000)}s ago
                      </Text>
                    </View>
                  )}
                  {syncDiagnostics.lastError ? (
                    <Text style={{ fontSize: 11.5, color: colors.error, marginTop: 4 }}>
                      Last error: {syncDiagnostics.lastError}
                    </Text>
                  ) : null}
                </View>
              )}

              <TouchableOpacity
                onPress={() => {
                  NotificationService.requestIgnoreBatteryOptimizations();
                  setTimeout(refreshSystemStatus, 1200);
                }}
                style={[
                  styles.themeButton,
                  {
                    backgroundColor: batteryUnrestricted ? colors.surfaceVariant : colors.scanButton,
                    borderColor: colors.border,
                    borderRadius: 8,
                    paddingVertical: spacing.sm,
                    marginTop: spacing.sm,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.themeButtonText,
                    {
                      fontSize: typography.button.fontSize,
                      fontWeight: typography.button.fontWeight,
                      color: batteryUnrestricted ? colors.text : '#FFFFFF',
                    },
                  ]}
                >
                  {batteryUnrestricted ? 'Unrestricted Battery Enabled ✓' : 'Allow Unrestricted Battery'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Desktop Application Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              padding: spacing.md,
              marginBottom: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Desktop Application
          </Text>

          <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
            <QRCode
              value={DESKTOP_DOWNLOAD_URL}
              size={150}
              color={colors.text}
              backgroundColor={colors.cardBackground}
            />
          </View>

          <TouchableOpacity
            onPress={async () => {
              await Clipboard.setStringAsync(DESKTOP_DOWNLOAD_URL);
              if (Platform.OS === 'android') {
                ToastAndroid.show('Download link copied to clipboard', ToastAndroid.SHORT);
              } else {
                Alert.alert('Success', 'Download link copied to clipboard');
              }
            }}
            style={{
              backgroundColor: colors.inputBackground,
              borderColor: colors.inputBorder,
              borderWidth: 1,
              padding: spacing.sm,
              borderRadius: 8,
              marginBottom: spacing.md,
            }}
          >
            <Text
              style={{
                fontSize: typography.bodySmall.fontSize,
                color: colors.textSecondary,
                textAlign: 'center',
              }}
            >
              {DESKTOP_DOWNLOAD_URL}
            </Text>
          </TouchableOpacity>

        </View>

        {/* About Navigation Item */}
        <TouchableOpacity
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              padding: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
          ]}
          onPress={handleNavigateToAbout}
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Feather name="info" size={18} color={colors.text} style={{ marginRight: spacing.sm }} />
            <Text
              style={{
                fontSize: typography.body.fontSize,
                fontWeight: typography.body.fontWeight,
                color: colors.text,
              }}
            >
              About
            </Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionCard: {
    borderRadius: 12, // Card border radius rule
    borderWidth: 1,
  },
  sectionTitle: {
    // Style applied dynamically from typography
  },
  label: {
    // Style applied dynamically from typography
  },
  uuidContainer: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  uuidText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  deviceNameInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
  },
  saveButton: {
    marginLeft: 8,
    minHeight: 50,
    flex: 0,
    minWidth: 80,
  },
  themeToggleGroup: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  themeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeButtonText: {
    textAlign: 'center',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aboutLabel: {},
  aboutValue: {},
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoText: {},
  stepText: {
    marginVertical: 2,
  },
  permissionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statusBadgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  refreshIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permGroupLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    gap: 10,
  },
  permInfoWrap: {
    flex: 1,
  },
  permTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  permTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  permDesc: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  grantBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  grantBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  grantedPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  diagBox: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  diagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
export default SettingsScreen;
