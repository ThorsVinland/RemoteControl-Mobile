import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, Image, Platform } from 'react-native';
import { useTheme } from '../theme';
import { ApiService } from '../services/ApiService';
import { useAutoRetry } from '../hooks/useAutoRetry';

export interface AppItem {
  id: string;
  name: string;
  iconUrl: string | null;
}

interface AppsModalProps {
  visible: boolean;
  ip: string;
  savedAppsIds: string[];
  onClose: () => void;
  onSave: (apps: AppItem[]) => void;
}

export function AppsModal({ visible, ip, savedAppsIds, onClose, onSave }: AppsModalProps) {
  const { colors, typography, spacing, shadows } = useTheme();
  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (visible && ip) {
      fetchApps();
    }
  }, [visible, ip]);

  const fetchApps = async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedApps = await ApiService.listApps(ip);
      setApps(fetchedApps);
    } catch (err) {
      setError('Failed to fetch apps. The server endpoint might not be ready yet.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelection = (id: string) => {
    if (savedAppsIds.includes(id)) return; // Already saved, can't select/deselect
    
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSave = () => {
    const selectedApps = apps.filter(app => selectedIds.has(app.id));
    onSave(selectedApps);
    setSelectedIds(new Set());
    onClose();
  };

  const renderItem = ({ item }: { item: AppItem }) => {
    const isSaved = savedAppsIds.includes(item.id);
    const isSelected = selectedIds.has(item.id);
    const disabled = isSaved;

    return (
      <TouchableOpacity
        style={[
          styles.itemRow,
          { borderBottomColor: colors.border },
          (isSelected || isSaved) && { backgroundColor: colors.surfaceVariant },
          disabled && { opacity: 0.5 }
        ]}
        onPress={() => toggleSelection(item.id)}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Image
          source={item.iconUrl ? { uri: item.iconUrl } : require('../../assets/icons/default.png')}
          style={styles.appIcon}
          onError={(e) => {
            // Fallback is handled by not throwing, image just won't show or shows empty
            // In a more robust setup, we'd use state to track image loading errors per item
          }}
        />
        <Text style={[styles.appName, { color: colors.text, fontSize: typography.body.fontSize }]}>
          {item.name}
        </Text>
        <View style={styles.checkboxContainer}>
          {isSaved ? (
            <Text style={{ color: colors.textSecondary }}>Saved</Text>
          ) : (
            <View style={[
              styles.checkbox,
              { borderColor: colors.scanButton },
              isSelected && { backgroundColor: colors.scanButton }
            ]} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[
          styles.modalContainer,
          { backgroundColor: colors.background, borderColor: colors.border },
          Platform.OS === 'ios' ? shadows.large.ios : shadows.large.android
        ]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text, fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight }]}>
              Add Applications
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={{ color: colors.textSecondary, fontSize: 18 }}>✕</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color={colors.scanButton} />
            </View>
          ) : error ? (
            <View style={styles.centerContent}>
              <Text style={{ color: colors.error, textAlign: 'center', marginBottom: spacing.md }}>{error}</Text>
              <TouchableOpacity onPress={fetchApps} style={[styles.retryBtn, { backgroundColor: colors.scanButton }]}>
                <Text style={{ color: colors.surface }}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={apps}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={{ paddingBottom: spacing.lg }}
              ListEmptyComponent={() => (
                <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: spacing.lg }}>
                  No apps found
                </Text>
              )}
            />
          )}

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity onPress={onClose} style={[styles.footerBtn, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={{ color: colors.text }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleSave} 
              style={[styles.footerBtn, { backgroundColor: colors.scanButton, marginLeft: spacing.sm }]}
              disabled={selectedIds.size === 0}
            >
              <Text style={{ color: colors.surface, opacity: selectedIds.size === 0 ? 0.5 : 1 }}>
                Add ({selectedIds.size})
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
    justifyContent: 'flex-end',
  },
  modalContainer: {
    width: '100%',
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    textAlign: 'center',
  },
  closeButton: {
    padding: 4,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  appIcon: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
    marginRight: 16,
  },
  appName: {
    flex: 1,
    fontWeight: '500',
  },
  checkboxContainer: {
    width: 50,
    alignItems: 'flex-end',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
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
