import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Platform, Linking } from 'react-native';
import { useTheme } from '../theme';

export interface OnboardingWirelessDebugModalProps {
  visible: boolean;
  onClose: () => void;
}

export function OnboardingWirelessDebugModal({ visible, onClose }: OnboardingWirelessDebugModalProps) {
  const { colors, typography, spacing, shadows } = useTheme();

  const handleOpenSettings = () => {
    if (Platform.OS === 'android') {
      // Try to open Developer Options, fallback to main Settings
      const developerIntent = 'android.settings.APPLICATION_DEVELOPMENT_SETTINGS';
      Linking.openSettings().catch(() => {
        // If openSettings fails, try general settings
        Linking.openURL('app-settings:').catch(() => {});
      });
    } else {
      // iOS doesn't have direct Developer Options access
      Linking.openSettings();
    }
    onClose();
  };

  const handleSkip = () => {
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            Platform.OS === 'ios' ? shadows.large.ios : shadows.large.android,
          ]}
        >
          <Text style={[styles.title, { color: colors.text, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }]}>
            Before You Start
          </Text>
          <Text style={[styles.message, { color: colors.textSecondary, fontSize: typography.body.fontSize }]}>
            For better network scanning accuracy, please enable "Wireless Debugging" in your Android phone's Developer Options.
          </Text>
          <Text style={[styles.subMessage, { color: colors.textSecondary, fontSize: typography.bodySmall.fontSize, marginTop: spacing.sm }]}>
            Steps: Settings → Developer Options → Wireless Debugging
          </Text>
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.skipButton, { backgroundColor: colors.surfaceVariant }]}
              onPress={handleSkip}
              activeOpacity={0.7}
            >
              <Text style={[styles.buttonText, { color: colors.text }]}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.apps, marginLeft: spacing.sm }]}
              onPress={handleOpenSettings}
              activeOpacity={0.7}
            >
              <Text style={[styles.buttonText, { color: colors.surface }]}>Open Settings</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
  },
  title: {
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    marginBottom: 8,
    textAlign: 'center',
  },
  subMessage: {
    marginBottom: 24,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButton: {
    borderWidth: 1,
    borderColor: 'transparent', // uses border color from theme but we don't need
  },
  buttonText: {
    fontWeight: '600',
    fontSize: 16,
  },
});
