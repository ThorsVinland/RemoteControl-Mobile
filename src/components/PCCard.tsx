import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme';

interface PCCardProps {
  name: string;
  ip: string;
  isOnline?: boolean;
  isBusy?: boolean;
  onPress: () => void;
  onWake?: () => void;
  onDelete?: () => void;
}

export function PCCard({ name, ip, isOnline = true, isBusy = false, onPress, onWake, onDelete }: PCCardProps) {
  const { colors, typography, spacing, shadows } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const shadowStyle = Platform.OS === 'ios' ? shadows.small.ios : shadows.small.android;

  return (
    <TouchableOpacity
      onPress={isOnline && !isBusy ? onPress : undefined}
      style={[
        styles.card,
        {
          backgroundColor: colors.cardBackground,
          borderColor: colors.cardBorder,
          padding: spacing.md,
          marginVertical: spacing.sm,
          opacity: isOnline ? (isBusy ? 0.7 : 1) : 0.6,
        },
        shadowStyle,
      ]}
      activeOpacity={0.7}
      disabled={!isOnline || isBusy}
    >
      <View style={[styles.iconContainer, { backgroundColor: colors.surfaceVariant, marginRight: spacing.md }]}>
        <Text style={styles.icon}>🖥️</Text>
      </View>
      <View style={styles.infoContainer}>
        <View style={styles.nameRow}>
          <View style={[styles.statusDot, { backgroundColor: isOnline ? (isBusy ? colors.warning : colors.statusConnected) : colors.statusDisconnected }]} />
          <Text
            style={[styles.name, { fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, color: colors.text }]}
            numberOfLines={1}
          >
            {typeof name === 'string' ? name : (name as any)?.name || 'Unknown PC'}
          </Text>
        </View>
        <Text style={[styles.ip, { fontSize: typography.bodySmall.fontSize, color: colors.textSecondary }]}>
          {ip} {isBusy ? ' (Connected to another device)' : ''}
        </Text>
      </View>
      {/* {!isOnline && onWake && (
        <TouchableOpacity
          style={styles.wakeButton}
          onPress={onWake}
          activeOpacity={0.8}
        >
          <Text style={styles.wakeButtonText}>⚡ Wake</Text>
        </TouchableOpacity>
      )} */}
      {onDelete && (
        <TouchableOpacity style={styles.deleteButton} onPress={onDelete} activeOpacity={0.7}>
          <Feather name="trash-2" size={20} color={colors.error} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12, // Card border radius rule
    borderWidth: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 24,
  },
  infoContainer: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  name: {
    flex: 1,
  },
  ip: {
    // Stylings applied dynamically
  },
  wakeButton: {
    backgroundColor: colors.media,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 8,
  },
  wakeButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
});
export default PCCard;
