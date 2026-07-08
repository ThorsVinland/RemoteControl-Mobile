import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Platform, TouchableOpacity, Switch } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { CommandButton } from '../components/CommandButton';
import { OnboardingWirelessDebugModal } from '../components/OnboardingWirelessDebugModal';
import { showToast } from '../utils/toast';
import { STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN } from '../utils/constants';

export function SettingsScreen() {
  const { colors, typography, spacing } = useTheme();
  const uuid = useStore((state) => state.uuid);
  const deviceName = useStore((state) => state.deviceName);
  const setDeviceName = useStore((state) => state.setDeviceName);
  const mode = useStore((state) => state.mode);
  const setMode = useStore((state) => state.setMode);
  const soundsEnabled = useStore((state) => state.soundsEnabled);
  const setSoundsEnabled = useStore((state) => state.setSoundsEnabled);

  const [inputName, setInputName] = useState(deviceName);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  const handleShowOnboarding = async () => {
    // Clear stored state to re-show
    try {
      await AsyncStorage.removeItem(STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN);
    } catch (e) {
      console.warn('Failed to clear onboarding state:', e);
    }
    setShowOnboardingModal(true);
  };

  const handleCloseOnboarding = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY_ONBOARDING_WIRELESS_DEBUG_SHOWN, 'true');
    } catch (e) {
      console.warn('Failed to save onboarding status:', e);
    }
    setShowOnboardingModal(false);
  };

  const handleSaveDeviceName = async () => {
    if (!inputName.trim()) {
      showToast('Device name cannot be empty');
      return;
    }
    try {
      await setDeviceName(inputName.trim());
      showToast('Device name saved.');
    } catch (error) {
      showToast('Failed to save device name');
    }
  };

  const renderThemeButton = (optionMode: 'dark' | 'light' | 'system', label: string) => {
    const isSelected = mode === optionMode;
    const buttonBg = isSelected ? colors.scanButton : colors.surfaceVariant;
    const labelColor = isSelected ? colors.surface : colors.text;

    return (
      <TouchableOpacity
        onPress={() => setMode(optionMode)}
        style={[
          styles.themeButton,
          {
            backgroundColor: buttonBg,
            borderColor: colors.border,
            paddingVertical: spacing.sm,
          },
        ]}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.themeButtonText,
            {
              fontSize: typography.button.fontSize,
              fontWeight: typography.button.fontWeight,
              color: labelColor,
            },
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md }}>
        {/* Device Info Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              marginBottom: spacing.md,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Device Info
          </Text>

          <View style={{ marginBottom: spacing.md }}>
            <Text
              style={[
                styles.label,
                {
                  fontSize: typography.label.fontSize,
                  fontWeight: typography.label.fontWeight,
                  color: colors.textSecondary,
                  marginBottom: spacing.xs,
                },
              ]}
            >
              Device UUID (Long-press to copy)
            </Text>
            <View
              style={[
                styles.uuidContainer,
                { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder },
              ]}
            >
              <Text
                selectable={true}
                style={[
                  styles.uuidText,
                  {
                    fontSize: typography.bodySmall.fontSize,
                    fontWeight: typography.bodySmall.fontWeight,
                    color: colors.inputText,
                  },
                ]}
              >
                {uuid || 'Loading identity...'}
              </Text>
            </View>
          </View>

          <View>
            <Text
              style={[
                styles.label,
                {
                  fontSize: typography.label.fontSize,
                  fontWeight: typography.label.fontWeight,
                  color: colors.textSecondary,
                  marginBottom: spacing.xs,
                },
              ]}
            >
              Device Name
            </Text>
            <View style={styles.deviceNameInputRow}>
              <TextInput
                value={inputName}
                onChangeText={setInputName}
                placeholder="Enter device name"
                placeholderTextColor={colors.placeholder}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                    paddingHorizontal: spacing.md,
                    fontSize: typography.body.fontSize,
                  },
                ]}
              />
              <CommandButton
                title="Save"
                onPress={handleSaveDeviceName}
                backgroundColor={colors.scanButton}
                textColor={colors.surface}
                style={styles.saveButton}
              />
            </View>
          </View>
        </View>

        {/* Appearance Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              marginBottom: spacing.md,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Appearance
          </Text>
          <View style={[styles.themeToggleGroup, { borderColor: colors.border }]}>
            {renderThemeButton('dark', 'Dark')}
            {renderThemeButton('light', 'Light')}
            {renderThemeButton('system', 'System')}
          </View>
        </View>

        {/* Sound Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              marginBottom: spacing.md,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            🔊 Sound
          </Text>
          <View style={styles.soundRow}>
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: '600',
                  color: colors.text,
                  marginBottom: 2,
                }}
              >
                App Sounds
              </Text>
              <Text
                style={{
                  fontSize: typography.bodySmall.fontSize,
                  color: colors.textSecondary,
                }}
              >
                Mute all app sounds
              </Text>
            </View>
            <Switch
              value={soundsEnabled}
              onValueChange={setSoundsEnabled}
              trackColor={{ false: colors.border, true: colors.scanButton }}
              thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
              ios_backgroundColor={colors.border}
            />
          </View>
        </View>

        {/* About Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            About
          </Text>
          <View style={styles.aboutRow}>
            <Text
              style={[
                styles.aboutLabel,
                { fontSize: typography.body.fontSize, fontWeight: typography.body.fontWeight, color: colors.textSecondary },
              ]}
            >
              App Version
            </Text>
            <Text
              style={[
                styles.aboutValue,
                { fontSize: typography.body.fontSize, fontWeight: '700', color: colors.text },
              ]}
            >
              1.0.0
            </Text>
          </View>
          <View style={[styles.aboutRow, { marginTop: spacing.sm }]}>
            <Text
              style={[
                styles.aboutLabel,
                { fontSize: typography.body.fontSize, fontWeight: typography.body.fontWeight, color: colors.textSecondary },
              ]}
            >
              Port
            </Text>
            <Text
              style={[
                styles.aboutValue,
                { fontSize: typography.body.fontSize, fontWeight: '700', color: colors.text },
              ]}
            >
              5000
            </Text>
          </View>
        </View>

        {/* Re-show Onboarding Section */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
              padding: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: typography.h3.fontSize,
                fontWeight: typography.h3.fontWeight,
                color: colors.text,
                marginBottom: spacing.md,
              },
            ]}
          >
            Tips
          </Text>
          <CommandButton
            title="Show Wireless Debugging Tip"
            onPress={handleShowOnboarding}
            backgroundColor={colors.surfaceVariant}
            textColor={colors.text}
          />
        </View>
      </ScrollView>

      <OnboardingWirelessDebugModal
        visible={showOnboardingModal}
        onClose={handleCloseOnboarding}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionCard: {
    borderRadius: 12, // Card border radius rule
    borderWidth: 1,
  },
  sectionTitle: {
    // Style applied dynamically from typography
  },
  label: {
    // Style applied dynamically from typography
  },
  uuidContainer: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  uuidText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  deviceNameInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
  },
  saveButton: {
    marginLeft: 8,
    minHeight: 50,
    flex: 0,
    minWidth: 80,
  },
  themeToggleGroup: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  themeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeButtonText: {
    textAlign: 'center',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aboutLabel: {},
  aboutValue: {},
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
export default SettingsScreen;
