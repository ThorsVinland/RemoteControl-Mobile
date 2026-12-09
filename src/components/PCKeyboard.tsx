import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { getContrastColor } from '../utils/colors';

export interface PCKeyDef {
  id: string;
  key: string;
  label: string;
  displayLabel?: string;
  flex?: number;
  kind?: 'alpha' | 'mod' | 'fn' | 'nav' | 'accent' | 'spacer';
  icon?: React.ComponentProps<typeof Feather>['name'];
}

export const PC_KEYBOARD_ROWS: PCKeyDef[][] = [
  [
    { id: 'esc', key: 'esc', label: 'Esc', displayLabel: 'Esc', flex: 1, kind: 'accent' },
    { id: 'prtsc', key: 'printscreen', label: 'PrtSc', displayLabel: 'PrtSc', flex: 1, kind: 'nav' },
    { id: 'ins', key: 'insert', label: 'Ins', displayLabel: 'Ins', flex: 1, kind: 'nav' },
    { id: 'del', key: 'delete', label: 'Del', displayLabel: 'Del', flex: 1, kind: 'nav' },
    { id: 'home', key: 'home', label: 'Home', displayLabel: 'Home', flex: 1, kind: 'nav' },
    { id: 'end', key: 'end', label: 'End', displayLabel: 'End', flex: 1, kind: 'nav' },
    { id: 'pgup', key: 'pageup', label: 'PgUp', displayLabel: 'PgUp', flex: 1, kind: 'nav' },
    { id: 'pgdn', key: 'pagedown', label: 'PgDn', displayLabel: 'PgDn', flex: 1, kind: 'nav' },
  ],
  [
    { id: 'f1', key: 'f1', label: 'F1', flex: 1, kind: 'fn' },
    { id: 'f2', key: 'f2', label: 'F2', flex: 1, kind: 'fn' },
    { id: 'f3', key: 'f3', label: 'F3', flex: 1, kind: 'fn' },
    { id: 'f4', key: 'f4', label: 'F4', flex: 1, kind: 'fn' },
    { id: 'f5', key: 'f5', label: 'F5', flex: 1, kind: 'fn' },
    { id: 'f6', key: 'f6', label: 'F6', flex: 1, kind: 'fn' },
    { id: 'f7', key: 'f7', label: 'F7', flex: 1, kind: 'fn' },
    { id: 'f8', key: 'f8', label: 'F8', flex: 1, kind: 'fn' },
    { id: 'f9', key: 'f9', label: 'F9', flex: 1, kind: 'fn' },
    { id: 'f10', key: 'f10', label: 'F10', flex: 1, kind: 'fn' },
    { id: 'f11', key: 'f11', label: 'F11', flex: 1, kind: 'fn' },
    { id: 'f12', key: 'f12', label: 'F12', flex: 1, kind: 'fn' },
  ],
  [
    { id: 'grave', key: '`', label: '`', flex: 1, kind: 'alpha' },
    { id: '1', key: '1', label: '1', flex: 1, kind: 'alpha' },
    { id: '2', key: '2', label: '2', flex: 1, kind: 'alpha' },
    { id: '3', key: '3', label: '3', flex: 1, kind: 'alpha' },
    { id: '4', key: '4', label: '4', flex: 1, kind: 'alpha' },
    { id: '5', key: '5', label: '5', flex: 1, kind: 'alpha' },
    { id: '6', key: '6', label: '6', flex: 1, kind: 'alpha' },
    { id: '7', key: '7', label: '7', flex: 1, kind: 'alpha' },
    { id: '8', key: '8', label: '8', flex: 1, kind: 'alpha' },
    { id: '9', key: '9', label: '9', flex: 1, kind: 'alpha' },
    { id: '0', key: '0', label: '0', flex: 1, kind: 'alpha' },
    { id: 'minus', key: '-', label: '-', flex: 1, kind: 'alpha' },
    { id: 'equal', key: '=', label: '=', flex: 1, kind: 'alpha' },
    { id: 'backspace', key: 'backspace', label: 'Backspace', displayLabel: '⌫', flex: 1.6, kind: 'mod', icon: 'delete' },
  ],
  [
    { id: 'tab', key: 'tab', label: 'Tab', displayLabel: 'Tab', flex: 1.4, kind: 'mod' },
    { id: 'q', key: 'q', label: 'Q', flex: 1, kind: 'alpha' },
    { id: 'w', key: 'w', label: 'W', flex: 1, kind: 'alpha' },
    { id: 'e', key: 'e', label: 'E', flex: 1, kind: 'alpha' },
    { id: 'r', key: 'r', label: 'R', flex: 1, kind: 'alpha' },
    { id: 't', key: 't', label: 'T', flex: 1, kind: 'alpha' },
    { id: 'y', key: 'y', label: 'Y', flex: 1, kind: 'alpha' },
    { id: 'u', key: 'u', label: 'U', flex: 1, kind: 'alpha' },
    { id: 'i', key: 'i', label: 'I', flex: 1, kind: 'alpha' },
    { id: 'o', key: 'o', label: 'O', flex: 1, kind: 'alpha' },
    { id: 'p', key: 'p', label: 'P', flex: 1, kind: 'alpha' },
    { id: 'lbracket', key: '[', label: '[', flex: 1, kind: 'alpha' },
    { id: 'rbracket', key: ']', label: ']', flex: 1, kind: 'alpha' },
    { id: 'bslash', key: '\\', label: '\\', flex: 1.2, kind: 'alpha' },
  ],
  [
    { id: 'caps', key: 'capslock', label: 'Caps', displayLabel: 'Caps', flex: 1.6, kind: 'mod' },
    { id: 'a', key: 'a', label: 'A', flex: 1, kind: 'alpha' },
    { id: 's', key: 's', label: 'S', flex: 1, kind: 'alpha' },
    { id: 'd', key: 'd', label: 'D', flex: 1, kind: 'alpha' },
    { id: 'f', key: 'f', label: 'F', flex: 1, kind: 'alpha' },
    { id: 'g', key: 'g', label: 'G', flex: 1, kind: 'alpha' },
    { id: 'h', key: 'h', label: 'H', flex: 1, kind: 'alpha' },
    { id: 'j', key: 'j', label: 'J', flex: 1, kind: 'alpha' },
    { id: 'k', key: 'k', label: 'K', flex: 1, kind: 'alpha' },
    { id: 'l', key: 'l', label: 'L', flex: 1, kind: 'alpha' },
    { id: 'semi', key: ';', label: ';', flex: 1, kind: 'alpha' },
    { id: 'quote', key: "'", label: "'", flex: 1, kind: 'alpha' },
    { id: 'enter', key: 'enter', label: 'Enter', displayLabel: '↵', flex: 1.85, kind: 'accent', icon: 'corner-down-left' },
  ],
  [
    // Total left = 11.35 + right inverted-T top (spacer 1, UP 1, spacer 1) = 14.35
    { id: 'shift_l', key: 'shift', label: 'Shift', displayLabel: '⇧', flex: 1.35, kind: 'mod' },
    { id: 'z', key: 'z', label: 'Z', flex: 1, kind: 'alpha' },
    { id: 'x', key: 'x', label: 'X', flex: 1, kind: 'alpha' },
    { id: 'c', key: 'c', label: 'C', flex: 1, kind: 'alpha' },
    { id: 'v', key: 'v', label: 'V', flex: 1, kind: 'alpha' },
    { id: 'b', key: 'b', label: 'B', flex: 1, kind: 'alpha' },
    { id: 'n', key: 'n', label: 'N', flex: 1, kind: 'alpha' },
    { id: 'm', key: 'm', label: 'M', flex: 1, kind: 'alpha' },
    { id: 'comma', key: ',', label: ',', flex: 1, kind: 'alpha' },
    { id: 'dot', key: '.', label: '.', flex: 1, kind: 'alpha' },
    { id: 'slash', key: '/', label: '/', flex: 1, kind: 'alpha' },
    { id: 'arrow_sp_l', key: '', label: '', flex: 1, kind: 'spacer' },
    { id: 'up', key: 'up', label: 'Up', flex: 1, kind: 'nav', icon: 'arrow-up' },
    { id: 'arrow_sp_r', key: '', label: '', flex: 1, kind: 'spacer' },
  ],
  [
    { id: 'ctrl_l', key: 'ctrl', label: 'Ctrl', displayLabel: 'Ctrl', flex: 1.4, kind: 'mod' },
    { id: 'win', key: 'win', label: 'Win', displayLabel: 'Win', flex: 1.2, kind: 'mod' },
    { id: 'alt_l', key: 'alt', label: 'Alt', displayLabel: 'Alt', flex: 1.2, kind: 'mod' },
    { id: 'space', key: 'space', label: 'Space', displayLabel: 'Space', flex: 6.35, kind: 'alpha' },
    { id: 'alt_r', key: 'alt', label: 'Alt', displayLabel: 'Alt', flex: 1.2, kind: 'mod' },
    { id: 'left', key: 'left', label: 'Left', flex: 1, kind: 'nav', icon: 'arrow-left' },
    { id: 'down', key: 'down', label: 'Down', flex: 1, kind: 'nav', icon: 'arrow-down' },
    { id: 'right', key: 'right', label: 'Right', flex: 1, kind: 'nav', icon: 'arrow-right' },
  ],
];

interface PCKeyboardProps {
  activeKeys?: string[];
  uppercase?: boolean;
  onKeyPress?: (keyDef: PCKeyDef) => void;
  onKeyPressIn?: (keyDef: PCKeyDef) => void;
  onKeyPressOut?: (keyDef: PCKeyDef) => void;
  compact?: boolean;
}

export function PCKeyboard({
  activeKeys = [],
  uppercase = false,
  onKeyPress,
  onKeyPressIn,
  onKeyPressOut,
  compact = false,
}: PCKeyboardProps) {
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();

  const accentColor = (colors as any).apps || colors.server;
  const accentTextColor = getContrastColor(accentColor);
  const activeSet = new Set(activeKeys.map((k) => k.toLowerCase()));

  const isCompactWidth = width < 380;
  const baseKeyHeight = compact
    ? Math.max(30, Math.min(38, Math.round(height * 0.044)))
    : Math.max(34, Math.min(44, Math.round(height * 0.052)));
  const fnKeyHeight = Math.max(26, Math.round(baseKeyHeight * 0.78));

  const chassisBg = isDark ? '#11141B' : '#DFE4EE';
  const chassisBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.12)';
  const alphaBg = isDark ? '#252A36' : '#FFFFFF';
  const modBg = isDark ? '#1B1F2A' : '#CBD3E2';
  const navBg = isDark ? '#1E2432' : '#D5DCEA';
  const keyBorder = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.12)';
  const keyBevel = isDark ? '#0B0D12' : '#9AA5BC';

  const renderKey = (item: PCKeyDef, isTopUtilityRow: boolean = false) => {
    if (item.kind === 'spacer') {
      return (
        <View
          key={item.id}
          style={{ flex: item.flex ?? 1, marginHorizontal: 1.5, height: baseKeyHeight }}
        />
      );
    }

    const isActive = activeSet.has(item.key.toLowerCase()) || activeSet.has(item.id.toLowerCase());

    let restingBg = alphaBg;
    if (item.kind === 'mod' || item.kind === 'fn') restingBg = modBg;
    else if (item.kind === 'nav') restingBg = navBg;
    else if (item.kind === 'accent') restingBg = isDark ? '#2B2438' : '#E5E1F6';

    const bgColor = isActive ? accentColor : restingBg;
    const fgColor = isActive ? accentTextColor : colors.text;
    const borderCol = isActive ? accentColor : keyBorder;
    const bottomBevelColor = isActive ? accentColor : keyBevel;

    let shownText = item.displayLabel ?? item.label;
    if (item.key.length === 1 && /[a-z]/i.test(item.key)) {
      shownText = uppercase || isActive ? item.key.toUpperCase() : item.key.toLowerCase();
    } else if (item.key === 'space') {
      shownText = isCompactWidth ? '' : 'SPACE';
    }

    const keyHeight = isTopUtilityRow ? fnKeyHeight : baseKeyHeight;
    const fontSize = isTopUtilityRow
      ? (isCompactWidth ? 9 : 10)
      : item.key.length > 1
        ? (isCompactWidth ? 9 : 10.5)
        : (isCompactWidth ? 11.5 : 13);

    return (
      <TouchableOpacity
        key={item.id}
        activeOpacity={0.85}
        onPress={onKeyPress ? () => onKeyPress(item) : undefined}
        onPressIn={onKeyPressIn ? () => onKeyPressIn(item) : undefined}
        onPressOut={onKeyPressOut ? () => onKeyPressOut(item) : undefined}
        style={[
          styles.keycap,
          {
            flex: item.flex ?? 1,
            height: keyHeight,
            backgroundColor: bgColor,
            borderColor: borderCol,
            borderBottomColor: bottomBevelColor,
            borderBottomWidth: isActive ? 1.5 : 3,
            transform: isActive ? [{ translateY: 1.5 }] : [],
            shadowColor: isActive ? accentColor : '#000',
            shadowOpacity: isActive ? 0.55 : 0.14,
            shadowRadius: isActive ? 6 : 2,
            elevation: isActive ? 6 : 1,
          },
        ]}
      >
        {isActive && (
          <View
            style={[
              styles.activeIndicatorDot,
              { backgroundColor: accentTextColor },
            ]}
          />
        )}
        {item.icon ? (
          <View style={styles.iconKeyInner}>
            <Feather
              name={item.icon}
              size={item.kind === 'nav' && item.flex === 1 ? 14 : 13}
              color={fgColor}
            />
          </View>
        ) : (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.55}
            style={[
              styles.keyText,
              {
                color: fgColor,
                fontSize,
                fontWeight: isActive || item.kind === 'mod' || item.kind === 'accent' ? '700' : '600',
              },
            ]}
          >
            {shownText}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const upperRows = PC_KEYBOARD_ROWS.slice(0, 5);
  const shiftRowLeft = PC_KEYBOARD_ROWS[5].slice(0, 11);
  const shiftRowArrows = PC_KEYBOARD_ROWS[5].slice(11);
  const bottomRowLeft = PC_KEYBOARD_ROWS[6].slice(0, 5);
  const bottomRowArrows = PC_KEYBOARD_ROWS[6].slice(5);

  return (
    <View
      style={[
        styles.chassis,
        {
          backgroundColor: chassisBg,
          borderColor: chassisBorder,
        },
      ]}
    >
      {upperRows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((item) => renderKey(item, rowIndex <= 1))}
        </View>
      ))}
      <View style={styles.bottomSplitRow}>
        <View style={styles.bottomLeftBlock}>
          <View style={styles.row}>
            {shiftRowLeft.map((item) => renderKey(item, false))}
          </View>
          <View style={[styles.row, { marginBottom: 0 }]}>
            {bottomRowLeft.map((item) => renderKey(item, false))}
          </View>
        </View>
        <View style={styles.bottomRightArrowsBlock}>
          <View style={styles.row}>
            {shiftRowArrows.map((item) => renderKey(item, false))}
          </View>
          <View style={[styles.row, { marginBottom: 0 }]}>
            {bottomRowArrows.map((item) => renderKey(item, false))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chassis: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  bottomSplitRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  bottomLeftBlock: {
    flex: 11.35,
  },
  bottomRightArrowsBlock: {
    flex: 3,
  },
  keycap: {
    marginHorizontal: 1.5,
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 2,
    shadowOffset: { width: 0, height: 2 },
    position: 'relative',
  },
  keyText: {
    letterSpacing: 0.1,
    textAlign: 'center',
  },
  iconKeyInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIndicatorDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
    opacity: 0.9,
  },
});
