import React from 'react';
import { View, Text, ScrollView, Linking, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useTheme } from '../theme';
import { CommandButton } from '../components/CommandButton';
import { getContrastColor } from '../utils/colors';

export function AboutScreen() {
  const { colors, typography, spacing } = useTheme();

  const handleContactDeveloper = async () => {
    try {
      await Linking.openURL('mailto:medadnane18@gmail.com?subject=PC%20Controller%20Support');
    } catch (error) {
      Alert.alert('Error', 'No email client available on this device.');
    }
  };

  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { padding: spacing.md }]} showsVerticalScrollIndicator={false}>
        {/* App Title & Description */}
        <View style={styles.section}>
          <Text style={[styles.appTitle, { fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight, color: colors.text }]}>
            Remote PC
          </Text>
          <Text style={[styles.description, { fontSize: typography.body.fontSize, color: colors.textSecondary, marginTop: spacing.sm }]}>
            Remote PC lets you control your Windows computer from your phone over local Wi-Fi, with live screen sharing, two-way file & clipboard transfer, full keyboard & shortcut control, and reliable background sync.
          </Text>
        </View>

        {/* Features Section */}
        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, padding: spacing.md, marginTop: spacing.md }]}>
          <View style={styles.sectionHeader}>
            <Feather name="star" size={16} color={colors.apps} />
            <Text style={[styles.sectionTitle, { fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, color: colors.text, marginLeft: spacing.sm }]}>
              Features
            </Text>
          </View>
          {[
            'Mouse Trackpad & Touch Controls',
            'Full PC Keyboard & Custom Shortcut Builder',
            'Live Screen Sharing (MJPEG Stream)',
            'Media, Volume & Quick App Launcher',
            'Power Controls (Lock, Sleep, Restart, Shutdown, Wake-on-LAN)',
            'Two-Way File Transfer with Custom Download Folder',
            'Clipboard Sync (Text & Images to PC Clipboard)',
            'Background Sync Service & Media Notification Controls',
            'QR Code / PIN Pairing & Synced Color Themes'
          ].map((feature, index) => (
            <View key={index} style={[styles.featureItem, { marginTop: index === 0 ? spacing.sm : spacing.xs }]}>
              <Feather name="check" size={14} color={colors.success} style={{ marginRight: spacing.sm, marginTop: 3 }} />
              <Text style={[styles.featureText, { fontSize: typography.body.fontSize, color: colors.text, flex: 1 }]}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        {/* Requirements Section */}
        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, padding: spacing.md, marginTop: spacing.md }]}>
          <View style={styles.sectionHeader}>
            <Feather name="wifi" size={16} color={colors.info} />
            <Text style={[styles.sectionTitle, { fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, color: colors.text, marginLeft: spacing.sm }]}>
              Requirements
            </Text>
          </View>
          {[
            'Phone and computer must be connected to the same local Wi-Fi network.',
            'The Remote PC JavaFX desktop server must be running on Windows.',
            'Allow Location, Notifications, and Unrestricted Battery on Android for network scanning and background sync.'
          ].map((requirement, index) => (
            <View key={index} style={[styles.requirementItem, { marginTop: index === 0 ? spacing.sm : spacing.xs }]}>
              <Feather name="info" size={14} color={colors.textSecondary} style={{ marginRight: spacing.sm, marginTop: 3 }} />
              <Text style={[styles.requirementText, { fontSize: typography.body.fontSize, color: colors.textSecondary }]}>
                {requirement}
              </Text>
            </View>
          ))}
        </View>

        {/* Privacy Section */}
        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, padding: spacing.md, marginTop: spacing.md }]}>
          <View style={styles.sectionHeader}>
            <Feather name="shield" size={16} color={colors.apps} />
            <Text style={[styles.sectionTitle, { fontSize: typography.h3.fontSize, fontWeight: typography.h3.fontWeight, color: colors.text, marginLeft: spacing.sm }]}>
              Privacy
            </Text>
          </View>
          <Text style={[styles.privacyText, { fontSize: typography.body.fontSize, color: colors.textSecondary, marginTop: spacing.sm }]}>
            Remote PC does not collect, store, or transmit personal data to external servers. All communication occurs directly between your phone and computer on your local network.
          </Text>
        </View>

        {/* Developer & Version */}
        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, padding: spacing.md, marginTop: spacing.md }]}>
          <View style={styles.infoRow}>
            <Feather name="user" size={16} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { fontSize: typography.body.fontSize, color: colors.text, marginLeft: spacing.sm }]}>
              Developer:
            </Text>
            <Text style={[styles.infoValue, { fontSize: typography.body.fontSize, color: colors.textSecondary, marginLeft: spacing.xs }]}>
              Mohamed Adnane Benahmida
            </Text>
          </View>
          <View style={[styles.infoRow, { marginTop: spacing.sm }]}>
            <Feather name="info" size={16} color={colors.textSecondary} />
            <Text style={[styles.infoLabel, { fontSize: typography.body.fontSize, color: colors.text, marginLeft: spacing.sm }]}>
              Version:
            </Text>
            <Text style={[styles.infoValue, { fontSize: typography.body.fontSize, color: colors.textSecondary, marginLeft: spacing.xs }]}>
              {version}
            </Text>
          </View>
        </View>

        {/* Contact Button */}
        <View style={{ marginTop: spacing.lg, marginBottom: spacing.lg }}>
          <CommandButton
            title="Contact Developer"
            onPress={handleContactDeveloper}
            backgroundColor={colors.apps}
            textColor={getContrastColor(colors.apps)}
            icon="mail"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  section: { alignItems: 'center', paddingVertical: 8 },
  appTitle: { textAlign: 'center' },
  description: { textAlign: 'center', lineHeight: 22 },
  card: { borderRadius: 12, borderWidth: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: {},
  featureItem: { flexDirection: 'row', alignItems: 'flex-start' },
  featureText: {},
  requirementItem: { flexDirection: 'row', alignItems: 'flex-start' },
  requirementText: { flex: 1 },
  privacyText: { lineHeight: 22 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoLabel: {},
  infoValue: {}
});

export default AboutScreen;
