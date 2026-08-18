import React, { useState, useRef } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Dimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { getContrastColor } from '../utils/colors';

interface PCKeyboardModalProps {
  visible: boolean;
  onClose: () => void;
  onKeyPress: (key: string, modifiers: string[]) => void;
}

const { width } = Dimensions.get('window');

// Define keyboard rows
const KEYBOARD_ROWS = [
  ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Backspace'],
  ['Tab', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['Caps', 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'", 'Enter'],
  ['Shift', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'ShiftRight'],
  ['Ctrl', 'Win', 'Alt', 'Space', 'AltRight', 'CtrlRight', 'Left', 'Up', 'Down', 'Right']
];

export function PCKeyboardModal({ visible, onClose, onKeyPress }: PCKeyboardModalProps) {
  const { colors } = useTheme();
  
  const [shiftActive, setShiftActive] = useState(false);
  const [ctrlActive, setCtrlActive] = useState(false);
  const [altActive, setAltActive] = useState(false);
  const [winActive, setWinActive] = useState(false);

  // Track currently pressed standard keys for visual feedback and multi-touch
  const [activeKeys, setActiveKeys] = useState<string[]>([]);

  // Track if a modifier was used in a combination
  const modifiersUsed = useRef({ shift: false, ctrl: false, alt: false, win: false });

  const handleModifierIn = (key: string) => {
    if (key === 'Shift' || key === 'ShiftRight') { setShiftActive(true); modifiersUsed.current.shift = false; }
    if (key === 'Ctrl' || key === 'CtrlRight') { setCtrlActive(true); modifiersUsed.current.ctrl = false; }
    if (key === 'Alt' || key === 'AltRight') { setAltActive(true); modifiersUsed.current.alt = false; }
    if (key === 'Win') { setWinActive(true); modifiersUsed.current.win = false; }
  };

  const handleModifierOut = (key: string) => {
    if (key === 'Shift' || key === 'ShiftRight') { 
      setShiftActive(false); 
      if (!modifiersUsed.current.shift) onKeyPress(key.replace('Right', ''), []);
    }
    if (key === 'Ctrl' || key === 'CtrlRight') { 
      setCtrlActive(false); 
      if (!modifiersUsed.current.ctrl) onKeyPress(key.replace('Right', ''), []);
    }
    if (key === 'Alt' || key === 'AltRight') { 
      setAltActive(false); 
      if (!modifiersUsed.current.alt) onKeyPress(key.replace('Right', ''), []);
    }
    if (key === 'Win') { 
      setWinActive(false); 
      if (!modifiersUsed.current.win) onKeyPress('Win', []);
    }
  };

  const handlePressIn = (key: string) => {
    setActiveKeys(prev => [...prev, key]);

    if (['Shift', 'ShiftRight', 'Ctrl', 'CtrlRight', 'Alt', 'AltRight', 'Win'].includes(key)) {
      handleModifierIn(key);
      return;
    }

    let finalKey = key;
    const modifiers: string[] = [];
    
    if (ctrlActive || key === 'Ctrl' || key === 'CtrlRight') { modifiers.push('ctrl'); modifiersUsed.current.ctrl = true; }
    if (altActive || key === 'Alt' || key === 'AltRight') { modifiers.push('alt'); modifiersUsed.current.alt = true; }
    if (shiftActive || key === 'Shift' || key === 'ShiftRight') { modifiers.push('shift'); modifiersUsed.current.shift = true; }
    if (winActive || key === 'Win') { modifiers.push('win'); modifiersUsed.current.win = true; }

    // Adjust letters for Shift
    if (key.length === 1 && key.match(/[a-z]/i)) {
      if (shiftActive) {
        finalKey = key.toUpperCase();
      }
    }

    onKeyPress(finalKey, modifiers);
  };

  const handlePressOut = (key: string) => {
    setActiveKeys(prev => prev.filter(k => k !== key));
    
    if (['Shift', 'ShiftRight', 'Ctrl', 'CtrlRight', 'Alt', 'AltRight', 'Win'].includes(key)) {
      handleModifierOut(key);
    }
  };

  const renderKey = (key: string, index: number) => {
    // Determine key width based on type
    let keyFlex = 1;
    let label = key;
    
    if (label.endsWith('Right')) {
      label = label.replace('Right', '');
    }

    if (key === 'Backspace' || key === 'Enter' || key === 'Shift' || key === 'ShiftRight' || key === 'Caps' || key === 'Tab') {
      keyFlex = 1.5;
    }
    if (key === 'Space') {
      keyFlex = 4;
      label = '';
    }

    const isToggleActive = (key === 'Shift' || key === 'ShiftRight' ? shiftActive : false) || 
                           (key === 'Ctrl' || key === 'CtrlRight' ? ctrlActive : false) || 
                           (key === 'Alt' || key === 'AltRight' ? altActive : false) || 
                           (key === 'Win' ? winActive : false);
                           
    const isPressed = activeKeys.includes(key) || isToggleActive;
    
    // Display uppercase if shift is active
    if (key.length === 1 && key.match(/[a-z]/i) && shiftActive) {
      label = key.toUpperCase();
    }

    const renderContent = () => {
      const activeTextCol = getContrastColor((colors as any).apps || colors.server);
      if (key === 'Up') return <Feather name="arrow-up" size={16} color={isPressed ? activeTextCol : colors.text} />;
      if (key === 'Down') return <Feather name="arrow-down" size={16} color={isPressed ? activeTextCol : colors.text} />;
      if (key === 'Left') return <Feather name="arrow-left" size={16} color={isPressed ? activeTextCol : colors.text} />;
      if (key === 'Right') return <Feather name="arrow-right" size={16} color={isPressed ? activeTextCol : colors.text} />;
      return (
        <Text style={[styles.keyText, { color: isPressed ? activeTextCol : colors.text }]}>
          {label}
        </Text>
      );
    };

    const isModifier = ['Shift', 'ShiftRight', 'Ctrl', 'CtrlRight', 'Alt', 'AltRight', 'Win'].includes(key);

    return (
      <TouchableOpacity
        key={`${key}-${index}`}
        style={[
          styles.keyBtn,
          { flex: keyFlex, backgroundColor: isPressed ? ((colors as any).apps || colors.server) : colors.surfaceVariant, borderColor: colors.border }
        ]}
        activeOpacity={1.0}
        onPressIn={() => handlePressIn(key)}
        onPressOut={() => handlePressOut(key)}
      >
        {renderContent()}
      </TouchableOpacity>
    );
  };

  if (!visible) return null;

  return (
    <View style={styles.modalOverlay} pointerEvents="box-none">
      <View style={[styles.keyboardContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>PC Keyboard</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Feather name="chevron-down" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.keyboardBody}>
          {KEYBOARD_ROWS.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.keyRow}>
              {row.map((key, index) => renderKey(key, index))}
            </View>
          ))}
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
    elevation: 10,
    zIndex: 100,
  },
  keyboardContainer: {
    width: '100%',
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  closeBtn: {
    padding: 4,
  },
  keyboardBody: {
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 6,
  },
  keyBtn: {
    height: 38,
    marginHorizontal: 2,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

