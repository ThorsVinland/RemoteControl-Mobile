import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

interface SectionHeaderProps {
  icon?: string;
  title: string;
  color?: string;
}

export function SectionHeader({ icon, title, color }: SectionHeaderProps) {
  const { colors, typography, spacing } = useTheme();

  return (
    <View style={[styles.container, { marginVertical: spacing.sm }]}>
      {icon && <Text style={[styles.icon, { marginRight: spacing.sm }]}>{icon}</Text>}
      <Text style={[styles.title, { fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, color: color || colors.text }]}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 20,
  },
  title: {
    // Basic structural styles
  },
});
export default SectionHeader;
