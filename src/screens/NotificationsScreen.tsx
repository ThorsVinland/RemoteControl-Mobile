import React, { useCallback, useState } from 'react';
import {
  AppState,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { NotificationService, PermissionItem } from '../services/NotificationService';

export function NotificationsScreen() {
  const { colors, typography, spacing } = useTheme();
  const incomingAlertsEnabled = useStore((state) => state.incomingAlertsEnabled);
  const setIncomingAlertsEnabled = useStore((state) => state.setIncomingAlertsEnabled);
  const [notifPerm, setNotifPerm] = useState<PermissionItem | null>(null);

  const refreshNotificationPerm = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      const items = await NotificationService.getPermissionsStatus();
      const found = items.find((p) => p.id === 'notifications') ?? null;
      setNotifPerm(found);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshNotificationPerm();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          refreshNotificationPerm();
        }
      });
      return () => sub.remove();
    }, [refreshNotificationPerm])
  );

  const notifGranted = notifPerm ? notifPerm.granted : true;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md }} showsVerticalScrollIndicator={false}>
        {/* Primary Incoming Text & File Alerts Toggle */}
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
            style={{
              fontSize: typography.h3.fontSize,
              fontWeight: typography.h3.fontWeight,
              color: colors.text,
              marginBottom: spacing.md,
            }}
          >
            Incoming Text & Files
          </Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: spacing.md }}>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: '600',
                  color: colors.text,
                  marginBottom: 4,
                }}
              >
                Transfer Notifications
              </Text>
              <Text
                style={{
                  fontSize: typography.bodySmall.fontSize,
                  color: colors.textSecondary,
                  lineHeight: 19,
                }}
              >
                Show a notification whenever text, images, or files arrive from your PC. When disabled, items still arrive directly without alerts.
              </Text>
            </View>
            <Switch
              value={incomingAlertsEnabled}
              onValueChange={setIncomingAlertsEnabled}
              trackColor={{ false: colors.border, true: colors.scanButton }}
              thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
              ios_backgroundColor={colors.border}
            />
          </View>

          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.border,
                marginTop: spacing.md,
              },
            ]}
          >
            <Feather
              name={incomingAlertsEnabled ? 'bell' : 'bell-off'}
              size={15}
              color={incomingAlertsEnabled ? colors.apps : colors.textSecondary}
              style={{ marginRight: 8 }}
            />
            <Text
              style={{
                flex: 1,
                fontSize: 12,
                color: colors.textSecondary,
                lineHeight: 17,
              }}
            >
              {incomingAlertsEnabled
                ? 'Alerts active: you will receive a notification when text or files arrive.'
                : 'Silent mode: incoming text goes straight to your clipboard and files save directly without alerts.'}
            </Text>
          </View>
        </View>

        {/* System Notification Settings (Android) */}
        {Platform.OS === 'android' && (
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
            <View style={styles.headerRow}>
              <Text
                style={{
                  fontSize: typography.h3.fontSize,
                  fontWeight: typography.h3.fontWeight,
                  color: colors.text,
                  flex: 1,
                }}
              >
                Android Notification Settings
              </Text>
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor: notifGranted ? `${colors.success}20` : `${colors.error}20`,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: notifGranted ? colors.success : colors.error,
                  }}
                >
                  {notifGranted ? 'Allowed' : 'Blocked'}
                </Text>
              </View>
            </View>

            <Text
              style={{
                fontSize: typography.bodySmall.fontSize,
                color: colors.textSecondary,
                lineHeight: 19,
                marginTop: 6,
                marginBottom: spacing.md,
              }}
            >
              The ongoing session notification displays quick media & volume controls while keeping background sync connected.
            </Text>

            {!notifGranted && notifPerm && (
              <TouchableOpacity
                onPress={async () => {
                  await NotificationService.requestPermissionItem(notifPerm);
                  refreshNotificationPerm();
                  setTimeout(refreshNotificationPerm, 600);
                }}
                style={[
                  styles.fullWidthBtn,
                  {
                    backgroundColor: colors.scanButton,
                    marginBottom: spacing.sm,
                  },
                ]}
                activeOpacity={0.75}
              >
                <Feather name="bell" size={15} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text
                  style={{
                    fontSize: typography.button.fontSize,
                    fontWeight: typography.button.fontWeight,
                    color: '#FFFFFF',
                  }}
                >
                  Allow Notifications
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => NotificationService.openNotificationSettings()}
              style={[
                styles.fullWidthBtn,
                {
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border,
                  borderWidth: 1,
                },
              ]}
              activeOpacity={0.7}
            >
              <Feather name="settings" size={15} color={colors.text} style={{ marginRight: 8 }} />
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
                Open System Notification Settings
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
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

export default NotificationsScreen;
