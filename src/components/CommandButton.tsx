import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, Platform } from 'react-native';
import { useTheme } from '../theme';

interface CommandButtonProps {
  title: string;
  onPress: () => void;
  backgroundColor: string;
  textColor?: string;
  disabled?: boolean;
  style?: ViewStyle;
}

export function CommandButton({
  title,
  onPress,
  backgroundColor,
  textColor,
  disabled = false,
  style,
}: CommandButtonProps) {
  const { colors, typography, spacing, shadows } = useTheme();

  const shadowStyle = Platform.OS === 'ios' ? shadows.small.ios : shadows.small.android;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        {
          backgroundColor: disabled ? colors.textDisabled : backgroundColor,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.md,
        },
        shadowStyle,
        style,
      ]}
      activeOpacity={0.7}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: typography.button.fontSize,
            fontWeight: typography.button.fontWeight,
            color: textColor || colors.text,
          },
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 50,
  },
  text: {
    textAlign: 'center',
  },
});
export default CommandButton;
