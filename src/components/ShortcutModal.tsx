import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { PCKeyboard, PCKeyDef } from './PCKeyboard';
import { getContrastColor } from '../utils/colors';

export interface ShortcutItem {
  id: string;
  keys: string[];
  display: string;
}

interface ShortcutModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (shortcut: ShortcutItem) => void;
}

interface SelectedKeyEntry {
  key: string;
  label: string;
}

export function ShortcutModal({ visible, onClose, onSave }: ShortcutModalProps) {
  const { colors, isDark } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [selectedKeys, setSelectedKeys] = useState<SelectedKeyEntry[]>([]);

  const accentColor = (colors as any).apps || colors.server;
  const accentTextColor = getContrastColor(accentColor);

  const toggleKey = (item: PCKeyDef) => {
    const canonical = item.key.toLowerCase();
    setSelectedKeys((prev) => {
      const exists = prev.some((entry) => entry.key === canonical);
      if (exists) {
        return prev.filter((entry) => entry.key !== canonical);
      }
      return [...prev, { key: canonical, label: item.label }];
    });
  };

  const removeKey = (keyToRemove: string) => {
    setSelectedKeys((prev) => prev.filter((entry) => entry.key !== keyToRemove));
  };

  const handleSave = () => {
    if (selectedKeys.length === 0) return;

    const keys = selectedKeys.map((entry) => entry.key);
    const display = selectedKeys.map((entry) => entry.label).join(' + ');

    onSave({
      id: Date.now().toString(),
      keys,
      display,
    });

    setSelectedKeys([]);
    onClose();
  };

  const handleClose = () => {
    setSelectedKeys([]);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              maxHeight: height * 0.92,
              paddingBottom: Math.max(14, insets.bottom + 8),
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIconBadge, { backgroundColor: `${accentColor}22` }]}>
                <Feather name="zap" size={16} color={accentColor} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Create Shortcut</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  Tap keys on the PC keyboard below
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={[styles.closeButton, { backgroundColor: colors.surfaceVariant }]}
              activeOpacity={0.7}
            >
              <Feather name="x" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            {/* Selected Keys Preview Bar */}
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor: isDark ? '#11141B' : colors.background,
                  borderColor: selectedKeys.length > 0 ? accentColor : colors.border,
                },
              ]}
            >
              <View style={styles.previewHeaderRow}>
                <Text style={[styles.previewHeading, { color: colors.textSecondary }]}>
                  SHORTCUT COMBINATION
                </Text>
                {selectedKeys.length > 0 && (
                  <TouchableOpacity onPress={() => setSelectedKeys([])} activeOpacity={0.7}>
                    <Text style={{ color: colors.error, fontSize: 11.5, fontWeight: '700' }}>Clear</Text>
                  </TouchableOpacity>
                )}
              </View>

              {selectedKeys.length === 0 ? (
                <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                  No keys selected yet — select any combination (e.g. Ctrl + Shift + Esc)
                </Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsScrollContent}
                >
                  {selectedKeys.map((entry, idx) => (
                    <View key={entry.key} style={styles.chipCluster}>
                      {idx > 0 && (
                        <Text style={[styles.plusSign, { color: colors.textSecondary }]}>+</Text>
                      )}
                      <TouchableOpacity
                        onPress={() => removeKey(entry.key)}
                        activeOpacity={0.75}
                        style={[
                          styles.keyChip,
                          {
                            backgroundColor: accentColor,
                          },
                        ]}
                      >
                        <Text style={[styles.keyChipText, { color: accentTextColor }]}>
                          {entry.label}
                        </Text>
                        <Feather name="x" size={12} color={accentTextColor} style={{ opacity: 0.85 }} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Full Modern PC Keyboard */}
            <View style={styles.keyboardSection}>
              <PCKeyboard
                activeKeys={selectedKeys.map((entry) => entry.key)}
                uppercase={selectedKeys.some((entry) => entry.key === 'shift')}
                onKeyPress={toggleKey}
                compact
              />
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              onPress={handleClose}
              style={[styles.footerBtn, { backgroundColor: colors.surfaceVariant }]}
              activeOpacity={0.75}
            >
              <Text style={[styles.footerBtnText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={selectedKeys.length === 0}
              activeOpacity={0.75}
              style={[
                styles.footerBtn,
                {
                  backgroundColor: accentColor,
                  opacity: selectedKeys.length === 0 ? 0.45 : 1,
                },
              ]}
            >
              <Feather name="check" size={16} color={accentTextColor} />
              <Text style={[styles.footerBtnText, { color: accentTextColor }]}>
                {selectedKeys.length > 0 ? `Save Shortcut (${selectedKeys.length})` : 'Save Shortcut'}
              </Text>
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
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBox: {
    marginHorizontal: 10,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.2,
    minHeight: 68,
    justifyContent: 'center',
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewHeading: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  placeholderText: {
    fontSize: 12,
    paddingVertical: 4,
  },
  chipsScrollContent: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  chipCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plusSign: {
    fontSize: 13,
    fontWeight: '700',
    marginHorizontal: 5,
  },
  keyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  keyChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  keyboardSection: {
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
