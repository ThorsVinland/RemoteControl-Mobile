import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../theme';
import { getContrastColor } from '../utils/colors';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  onRequestClose?: () => void;
}

export function CustomAlert({ visible, title, message, buttons, onRequestClose }: CustomAlertProps) {
  const { colors, typography, spacing, shadows } = useTheme();

  if (!visible) return null;

  const stackVertically = buttons.length > 2;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onRequestClose}
    >
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onRequestClose}>
        <TouchableOpacity activeOpacity={1}
          style={[
            styles.alertBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            Platform.OS === 'ios' ? shadows.large.ios : shadows.large.android,
          ]}
        >
          <Text style={[styles.title, { color: colors.text, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }]}>
            {title}
          </Text>
          <Text style={[styles.message, { color: colors.textSecondary, fontSize: typography.body.fontSize }]}>
            {message}
          </Text>
          <View style={stackVertically ? styles.buttonStack : styles.buttonContainer}>
            {buttons.map((btn, index) => {
              let btnBgColor: string = colors.apps;
              let textColor: string = getContrastColor(colors.apps);
              if (btn.style === 'cancel') {
                btnBgColor = colors.surfaceVariant;
                textColor = colors.text;
              } else if (btn.style === 'destructive') {
                btnBgColor = colors.power;
                textColor = getContrastColor(colors.power);
              }

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    stackVertically ? styles.stackedButton : styles.button,
                    {
                      backgroundColor: btnBgColor,
                      marginLeft: !stackVertically && index > 0 ? spacing.sm : 0,
                      marginTop: stackVertically && index > 0 ? 8 : 0,
                    },
                  ]}
                  onPress={btn.onPress}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.buttonText, { color: textColor }]}>{btn.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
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
  alertBox: {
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
    marginBottom: 24,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  buttonStack: {
    flexDirection: 'column',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackedButton: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontWeight: '600',
    fontSize: 16,
  },
});
