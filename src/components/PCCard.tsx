import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Platform } from 'react-native';
import { useTheme } from '../theme';

interface PCCardProps {
  name: string;
  ip: string;
  isOnline?: boolean;
  onPress: () => void;
  onWake?: () => void;
}

export function PCCard({ name, ip, isOnline = true, onPress, onWake }: PCCardProps) {
  const { colors, typography, spacing, shadows } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const shadowStyle = Platform.OS === 'ios' ? shadows.small.ios : shadows.small.android;

  return (
    <TouchableOpacity
      onPress={isOnline ? onPress : undefined}
      style={[
        styles.card,
        {
          backgroundColor: colors.cardBackground,
          borderColor: colors.cardBorder,
          padding: spacing.md,
          marginVertical: spacing.sm,
          opacity: isOnline ? 1 : 0.6,
        },
        shadowStyle,
      ]}
      activeOpacity={0.7}
      disabled={!isOnline}
    >
      <View style={[styles.iconContainer, { backgroundColor: colors.surfaceVariant, marginRight: spacing.md }]}>
        <Text style={styles.icon}>🖥️</Text>
      </View>
      <View style={styles.infoContainer}>
        <View style={styles.nameRow}>
          <View style={[styles.statusDot, { backgroundColor: isOnline ? colors.statusConnected : colors.statusDisconnected }]} />
          <Text
            style={[styles.name, { fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, color: colors.text }]}
            numberOfLines={1}
          >
            {name}
          </Text>
        </View>
        <Text style={[styles.ip, { fontSize: typography.bodySmall.fontSize, color: colors.textSecondary }]}>
          {ip}
        </Text>
      </View>
      {!isOnline && onWake && (
        <TouchableOpacity
          style={styles.wakeButton}
          onPress={onWake}
          activeOpacity={0.8}
        >
          <Text style={styles.wakeButtonText}>⚡ Wake</Text>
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
});
export default PCCard;
