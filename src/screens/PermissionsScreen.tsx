import React, { useCallback, useState } from 'react';
import {
  AppState,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../theme';
import {
  NotificationService,
  PermissionItem,
  SyncDiagnostics,
} from '../services/NotificationService';

export function PermissionsScreen() {
  const { colors, typography, spacing } = useTheme();
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [syncDiagnostics, setSyncDiagnostics] = useState<SyncDiagnostics | null>(null);

  const refreshSystemStatus = useCallback(async () => {
    if (Platform.OS === 'android') {
      NotificationService.getPermissionsStatus().then(setPermissions).catch(() => {});
      NotificationService.getSyncDiagnostics().then(setSyncDiagnostics).catch(() => {});
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshSystemStatus();
      const pollTimer = setInterval(() => {
        NotificationService.getSyncDiagnostics().then(setSyncDiagnostics).catch(() => {});
      }, 2000);
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          refreshSystemStatus();
        }
      });
      return () => {
        clearInterval(pollTimer);
        sub.remove();
      };
    }, [refreshSystemStatus])
  );

  const missingPermissions = permissions.filter((p) => !p.granted);
  const grantedPermissions = permissions.filter((p) => p.granted);
  const batteryItem = permissions.find((p) => p.id === 'battery_optimization');
  const batteryUnrestricted = batteryItem ? batteryItem.granted : true;

  if (Platform.OS !== 'android') {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['bottom', 'left', 'right']}
      >
        <View style={[styles.emptyWrap, { padding: spacing.lg }]}>
          <Feather name="shield" size={32} color={colors.textSecondary} />
          <Text
            style={{
              fontSize: typography.body.fontSize,
              color: colors.textSecondary,
              textAlign: 'center',
              marginTop: spacing.sm,
            }}
          >
            System permission checks and background sync diagnostics are only required on Android.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md }} showsVerticalScrollIndicator={false}>
        {/* Permissions Card */}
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
              style={{
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                flex: 1,
              }}
            >
              App Permissions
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
                      <Text style={[styles.permTitle, { color: colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </View>
                    <Text style={[styles.permDesc, { color: colors.textSecondary }]}>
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
                      <Text style={[styles.permTitle, { color: colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </View>
                    <Text style={[styles.permDesc, { color: colors.textSecondary }]}>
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
              styles.fullWidthBtn,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.border,
                borderWidth: 1,
                marginTop: spacing.sm,
              },
            ]}
            activeOpacity={0.7}
          >
            <Feather name="sliders" size={15} color={colors.text} style={{ marginRight: 8 }} />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={{
                fontSize: typography.button.fontSize,
                fontWeight: typography.button.fontWeight,
                color: colors.text,
              }}
            >
              Open System App Settings
            </Text>
          </TouchableOpacity>
        </View>

        {/* Background Sync Service Card */}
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
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={{
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                flex: 1,
                marginRight: 8,
              }}
            >
              Background Sync Service
            </Text>
            <View
              style={[
                styles.statusBadgePill,
                {
                  backgroundColor: syncDiagnostics?.serviceRunning
                    ? `${colors.success}20`
                    : `${colors.textSecondary}20`,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: syncDiagnostics?.serviceRunning ? colors.success : colors.textSecondary,
                }}
              >
                {syncDiagnostics?.serviceRunning ? 'Active' : 'Standby'}
              </Text>
            </View>
          </View>

          <Text
            style={{
              fontSize: typography.bodySmall.fontSize,
              color: colors.textSecondary,
              lineHeight: 19,
              marginTop: 4,
              marginBottom: spacing.sm,
            }}
          >
            Keeps clipboard and file transfers syncing when the app runs in the background.
          </Text>

          {syncDiagnostics && (
            <View
              style={[
                styles.diagBox,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.inputBorder,
                },
              ]}
            >
              <View style={styles.diagRow}>
                <Text style={[styles.diagLabel, { color: colors.textSecondary }]}>Service</Text>
                <Text
                  style={[
                    styles.diagValue,
                    {
                      color: syncDiagnostics.serviceRunning ? colors.success : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {syncDiagnostics.serviceRunning ? 'Active' : 'Standby'}
                </Text>
              </View>
              <View style={styles.diagRow}>
                <Text style={[styles.diagLabel, { color: colors.textSecondary }]}>Polling</Text>
                <Text
                  style={[
                    styles.diagValue,
                    {
                      color: syncDiagnostics.pollRunning ? colors.success : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {syncDiagnostics.pollRunning
                    ? `Running (${syncDiagnostics.pollCount})`
                    : 'Idle'}
                </Text>
              </View>
              {syncDiagnostics.lastPollAgeMs >= 0 && (
                <View style={styles.diagRow}>
                  <Text style={[styles.diagLabel, { color: colors.textSecondary }]}>Last Poll</Text>
                  <Text style={[styles.diagValue, { color: colors.text }]} numberOfLines={1}>
                    {Math.round(syncDiagnostics.lastPollAgeMs / 1000)}s ago
                  </Text>
                </View>
              )}
              {syncDiagnostics.lastError ? (
                <Text style={{ fontSize: 11.5, color: colors.error, marginTop: 4, lineHeight: 16 }}>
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
              styles.fullWidthBtn,
              {
                backgroundColor: batteryUnrestricted ? colors.surfaceVariant : colors.scanButton,
                borderColor: colors.border,
                borderWidth: batteryUnrestricted ? 1 : 0,
                marginTop: spacing.sm,
              },
            ]}
            activeOpacity={0.7}
          >
            <Feather
              name={batteryUnrestricted ? 'check-circle' : 'battery-charging'}
              size={15}
              color={batteryUnrestricted ? colors.success : '#FFFFFF'}
              style={{ marginRight: 8 }}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={{
                fontSize: typography.button.fontSize,
                fontWeight: typography.button.fontWeight,
                color: batteryUnrestricted ? colors.text : '#FFFFFF',
                flexShrink: 1,
              }}
            >
              {batteryUnrestricted ? 'Battery Unrestricted' : 'Allow Unrestricted Battery'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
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
    flexShrink: 1,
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
    paddingVertical: 10,
    gap: 6,
  },
  diagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  diagLabel: {
    fontSize: 12.5,
  },
  diagValue: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  fullWidthBtn: {
    width: '100%',
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default PermissionsScreen;
