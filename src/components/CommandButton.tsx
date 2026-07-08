import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, Platform, Image } from 'react-native';
import { useTheme } from '../theme';
import { Icons, IconName } from '../theme/icons';

interface CommandButtonProps {
  title: string;
  onPress: () => void;
  backgroundColor: string;
  textColor?: string;
  disabled?: boolean;
  style?: ViewStyle;
  iconName?: IconName;
}

export function CommandButton({
  title,
  onPress,
  backgroundColor,
  textColor,
  disabled = false,
  style,
  iconName,
}: CommandButtonProps) {
  const { colors, typography, spacing, shadows, isDark } = useTheme();

  const shadowStyle = Platform.OS === 'ios' ? shadows.small.ios : shadows.small.android;

  let content = (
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
  );

  if (iconName && Icons[iconName]) {
    // Determine which icon source to use based on theme mode
    const source = isDark ? Icons[iconName].light : Icons[iconName].dark;
    content = (
      <Image
        source={source}
        style={{ width: 48, height: 48, resizeMode: 'contain' }}
      />
    );
  }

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
      {content}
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
