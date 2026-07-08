import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, TextInput, Platform } from 'react-native';
import { useTheme } from '../theme';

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

const MODIFIERS = ['ctrl', 'alt', 'shift', 'win'];

export function ShortcutModal({ visible, onClose, onSave }: ShortcutModalProps) {
  const { colors, typography, spacing, shadows } = useTheme();
  const [selectedModifiers, setSelectedModifiers] = useState<Set<string>>(new Set());
  const [mainKey, setMainKey] = useState('');

  const toggleModifier = (mod: string) => {
    setSelectedModifiers((prev) => {
      const next = new Set(prev);
      if (next.has(mod)) {
        next.delete(mod);
      } else {
        next.add(mod);
      }
      return next;
    });
  };

  const handleSave = () => {
    const key = mainKey.trim().toLowerCase();
    if (selectedModifiers.size === 0 && !key) return;

    const keys = Array.from(selectedModifiers);
    if (key) {
      keys.push(key);
    }

    const display = keys.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(' + ');
    
    onSave({
      id: Date.now().toString(),
      keys,
      display
    });
    
    setSelectedModifiers(new Set());
    setMainKey('');
    onClose();
  };

  const handleClose = () => {
    setSelectedModifiers(new Set());
    setMainKey('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={[
          styles.modalContainer,
          { backgroundColor: colors.background, borderColor: colors.border },
          Platform.OS === 'ios' ? shadows.large.ios : shadows.large.android
        ]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }]}>
              Add Shortcut
            </Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Text style={{ color: colors.textSecondary, fontSize: 18 }}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={{ color: colors.text, marginBottom: spacing.sm, fontWeight: '600' }}>Modifiers</Text>
            <View style={styles.modifiersRow}>
              {MODIFIERS.map(mod => {
                const isSelected = selectedModifiers.has(mod);
                return (
                  <TouchableOpacity
                    key={mod}
                    style={[
                      styles.modButton,
                      { backgroundColor: isSelected ? colors.scanButton : colors.surfaceVariant }
                    ]}
                    onPress={() => toggleModifier(mod)}
                    activeOpacity={0.7}
                  >
                    <Text style={{ color: isSelected ? colors.surface : colors.text }}>
                      {mod.charAt(0).toUpperCase() + mod.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm, fontWeight: '600' }}>Main Key</Text>
            <TextInput
              style={[
                styles.input,
                { 
                  backgroundColor: colors.surface,
                  color: colors.text,
                  borderColor: colors.border
                }
              ]}
              placeholder="e.g. c, left, enter"
              placeholderTextColor={colors.textSecondary}
              value={mainKey}
              onChangeText={setMainKey}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity onPress={handleClose} style={[styles.footerBtn, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={{ color: colors.text }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleSave} 
              style={[styles.footerBtn, { backgroundColor: colors.scanButton, marginLeft: spacing.sm }]}
              disabled={selectedModifiers.size === 0 && !mainKey.trim()}
            >
              <Text style={{ color: colors.surface, opacity: (selectedModifiers.size === 0 && !mainKey.trim()) ? 0.5 : 1 }}>
                Save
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
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    textAlign: 'center',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  modifiersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
