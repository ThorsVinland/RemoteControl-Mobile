import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { THEME_PRESETS, ThemePreset } from '../theme/presets';
import { Feather } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type ThemeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Theme'>;

interface ThemeScreenProps {
  navigation: ThemeScreenNavigationProp;
}

export function ThemeScreen({ navigation }: ThemeScreenProps) {
  const { colors, typography, spacing, isDark } = useTheme();
  const activePresetId = useStore((state) => state.activePresetId);
  const setPresetId = useStore((state) => state.setPresetId);

  const renderColorBubble = (color: string) => (
    <View
      style={[
        styles.colorBubble,
        {
          backgroundColor: color,
          borderColor: colors.border,
        },
      ]}
    />
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md }}>
        {THEME_PRESETS.map((preset: ThemePreset) => {
          const isSelected = activePresetId === preset.id;
          const presetColors = isDark ? preset.colors.dark : preset.colors.light;

          return (
            <TouchableOpacity
              key={preset.id}
              onPress={() => setPresetId(preset.id)}
              activeOpacity={0.7}
              style={[
                styles.presetCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isSelected ? presetColors.scanButton : colors.border,
                  borderWidth: isSelected ? 2 : 1,
                  marginBottom: spacing.md,
                  padding: spacing.md,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.presetName,
                      {
                        fontSize: typography.h3.fontSize,
                        fontWeight: typography.h3.fontWeight,
                        color: colors.text,
                      },
                    ]}
                  >
                    {preset.name}
                  </Text>
                  <Text
                    style={[
                      styles.presetDescription,
                      {
                        fontSize: typography.body.fontSize,
                        color: colors.textSecondary,
                        marginTop: spacing.xs,
                      },
                    ]}
                  >
                    {preset.description}
                  </Text>
                </View>
                {isSelected && (
                  <Feather name="check-circle" size={24} color={presetColors.scanButton} style={{ marginLeft: spacing.sm }} />
                )}
              </View>

              <View style={[styles.colorPreviewContainer, { marginTop: spacing.md }]}>
                {renderColorBubble(presetColors.background)}
                {renderColorBubble(presetColors.surface)}
                {renderColorBubble(presetColors.power)}
                {renderColorBubble(presetColors.apps)}
                {renderColorBubble(presetColors.volume)}
                {renderColorBubble(presetColors.scanButton)}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  presetCard: {
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  presetName: {
    // defined dynamically
  },
  presetDescription: {
    // defined dynamically
  },
  colorPreviewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
});
