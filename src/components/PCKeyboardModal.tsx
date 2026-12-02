import React, { useState, useRef } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { PCKeyboard, PCKeyDef } from './PCKeyboard';
import { getContrastColor } from '../utils/colors';

interface PCKeyboardModalProps {
  visible: boolean;
  onClose: () => void;
  onKeyPress: (key: string, modifiers: string[]) => void;
}

const MODIFIER_KEYS = new Set(['shift', 'ctrl', 'alt', 'win']);

export function PCKeyboardModal({ visible, onClose, onKeyPress }: PCKeyboardModalProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const accentColor = (colors as any).apps || colors.server;

  const [shiftActive, setShiftActive] = useState(false);
  const [ctrlActive, setCtrlActive] = useState(false);
  const [altActive, setAltActive] = useState(false);
  const [winActive, setWinActive] = useState(false);
  const [pressedIds, setPressedIds] = useState<string[]>([]);
  const [lastKeyBadge, setLastKeyBadge] = useState<string | null>(null);

  const modifiersUsed = useRef({ shift: false, ctrl: false, alt: false, win: false });
  const badgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashBadge = (text: string) => {
    setLastKeyBadge(text);
    if (badgeTimer.current) clearTimeout(badgeTimer.current);
    badgeTimer.current = setTimeout(() => setLastKeyBadge(null), 900);
  };

  const handleModifierIn = (keyLower: string) => {
    if (keyLower === 'shift') { setShiftActive(true); modifiersUsed.current.shift = false; }
    if (keyLower === 'ctrl') { setCtrlActive(true); modifiersUsed.current.ctrl = false; }
    if (keyLower === 'alt') { setAltActive(true); modifiersUsed.current.alt = false; }
    if (keyLower === 'win') { setWinActive(true); modifiersUsed.current.win = false; }
  };

  const handleModifierOut = (keyLower: string, label: string) => {
    if (keyLower === 'shift') {
      setShiftActive(false);
      if (!modifiersUsed.current.shift) onKeyPress('Shift', []);
    }
    if (keyLower === 'ctrl') {
      setCtrlActive(false);
      if (!modifiersUsed.current.ctrl) onKeyPress('Ctrl', []);
    }
    if (keyLower === 'alt') {
      setAltActive(false);
      if (!modifiersUsed.current.alt) onKeyPress('Alt', []);
    }
    if (keyLower === 'win') {
      setWinActive(false);
      if (!modifiersUsed.current.win) onKeyPress('Win', []);
    }
    flashBadge(label);
  };

  const handlePressIn = (item: PCKeyDef) => {
    const keyLower = item.key.toLowerCase();
    setPressedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));

    if (MODIFIER_KEYS.has(keyLower)) {
      handleModifierIn(keyLower);
      return;
    }

    const modifiers: string[] = [];
    if (ctrlActive) { modifiers.push('ctrl'); modifiersUsed.current.ctrl = true; }
    if (altActive) { modifiers.push('alt'); modifiersUsed.current.alt = true; }
    if (shiftActive) { modifiers.push('shift'); modifiersUsed.current.shift = true; }
    if (winActive) { modifiers.push('win'); modifiersUsed.current.win = true; }

    let finalKey = item.key;
    if (finalKey.length === 1 && /[a-z]/i.test(finalKey) && shiftActive) {
      finalKey = finalKey.toUpperCase();
    }

    const comboLabel = [...modifiers.map((m) => m.charAt(0).toUpperCase() + m.slice(1)), item.label].join(' + ');
    flashBadge(comboLabel);
    onKeyPress(finalKey, modifiers);
  };

  const handlePressOut = (item: PCKeyDef) => {
    setPressedIds((prev) => prev.filter((id) => id !== item.id));
    const keyLower = item.key.toLowerCase();
    if (MODIFIER_KEYS.has(keyLower)) {
      handleModifierOut(keyLower, item.label);
    }
  };

  if (!visible) return null;

  const activeKeys: string[] = [...pressedIds];
  if (shiftActive) activeKeys.push('shift');
  if (ctrlActive) activeKeys.push('ctrl');
  if (altActive) activeKeys.push('alt');
  if (winActive) activeKeys.push('win');

  return (
    <View style={styles.modalOverlay} pointerEvents="box-none">
      <View
        style={[
          styles.keyboardContainer,
          {
            backgroundColor: isDark ? '#171A23' : '#EEF1F7',
            borderColor: colors.border,
            paddingBottom: Math.max(18, insets.bottom + 8),
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={styles.headerLeft}>
            <Feather name="command" size={16} color={accentColor} />
            <Text style={[styles.headerTitle, { color: colors.text }]}>PC Keyboard</Text>
          </View>

          {lastKeyBadge && (
            <View style={[styles.activeBadge, { backgroundColor: accentColor }]}>
              <Text style={[styles.activeBadgeText, { color: getContrastColor(accentColor) }]}>
                {lastKeyBadge}
              </Text>
            </View>
          )}

          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.surfaceVariant }]}>
            <Feather name="chevron-down" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.keyboardBody}>
          <PCKeyboard
            activeKeys={activeKeys}
            uppercase={shiftActive}
            onKeyPressIn={handlePressIn}
            onKeyPressOut={handlePressOut}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'flex-end',
    elevation: 14,
    zIndex: 100,
  },
  keyboardContainer: {
    width: '100%',
    borderTopWidth: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  activeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activeBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardBody: {
    paddingHorizontal: 6,
    paddingTop: 8,
  },
});
