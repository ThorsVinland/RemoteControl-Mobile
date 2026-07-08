import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme';

interface StatusBarProps {
  isConnected: boolean;
  isChecking: boolean;
  onReload: () => void;
}

export function StatusBar({ isConnected, isChecking, onReload }: StatusBarProps) {
  const { colors, typography, spacing } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);

  const statusColor = isConnected ? colors.statusConnected : colors.statusDisconnected;
  const statusText = isConnected ? '✅ Connected' : '❌ Disconnected';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          padding: spacing.md,
          marginBottom: spacing.md,
        },
      ]}
    >
      <View style={styles.statusRow}>
        <View style={[styles.indicatorDot, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { fontSize: typography.body.fontSize, fontWeight: typography.body.fontWeight, color: colors.text }]}>
          {statusText}
        </Text>
      </View>

      <TouchableOpacity
        onPress={onReload}
        disabled={isChecking}
        style={[
          styles.reloadButton,
          {
            backgroundColor: colors.reloadButton,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.md,
          },
        ]}
        activeOpacity={0.7}
      >
        {isChecking ? (
          <ActivityIndicator size="small" color={colors.surface} />
        ) : (
          <Text style={[styles.reloadText, { fontSize: typography.label.fontSize, fontWeight: typography.label.fontWeight }]}>
            Reconnect
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12, // Card border radius
    borderWidth: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicatorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    // Styling from theme in component inline style
  },
  reloadButton: {
    borderRadius: 8, // Button border radius
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 90,
  },
  reloadText: {
    color: colors.surface,
  },
});
export default StatusBar;
