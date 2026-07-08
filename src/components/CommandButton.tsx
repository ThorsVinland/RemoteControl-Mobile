import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, Platform, Image, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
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
  icon?: React.ComponentProps<typeof Feather>['name']; // Feather icon name
}

export function CommandButton({
  title,
  onPress,
  backgroundColor,
  textColor,
  disabled = false,
  style,
  iconName,
  icon,
}: CommandButtonProps) {
  const { colors, typography, spacing, shadows, isDark } = useTheme();

  const shadowStyle = Platform.OS === 'ios' ? shadows.small.ios : shadows.small.android;

  const finalTextColor = textColor || colors.text;

  let content = (
    <View style={styles.contentContainer}>
      {icon && (
        <Feather
          name={icon}
          size={18}
          color={finalTextColor}
          style={{ marginRight: spacing.sm }}
        />
      )}
      <Text
        style={[
          styles.text,
          {
            fontSize: typography.button.fontSize,
            fontWeight: typography.button.fontWeight,
            color: finalTextColor,
          },
        ]}
      >
        {title}
      </Text>
    </View>
  );

  if (iconName && Icons[iconName]) {
    // Fallback to existing image icon system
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
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    textAlign: 'center',
  },
});
export default CommandButton;
