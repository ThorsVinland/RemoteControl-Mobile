import React from 'react';
import { View, Text, ScrollView, Linking, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useTheme } from '../theme';
import { CommandButton } from '../components/CommandButton';

export function AboutScreen() {
  const { colors, typography, spacing } = useTheme();

  const handleContactDeveloper = async () => {
    try {
      const supported = await Linking.canOpenURL('mailto:medadnane18@gmail.com?subject=PC%20Controller%20Support');
      if (supported) {
        await Linking.openURL('mailto:medadnane18@gmail.com?subject=PC%20Controller%20Support');
      } else {
        Alert.alert('Error', 'No email client available on this device.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open email client.');
    }
  };

  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { padding: spacing.md }]} showsVerticalScrollIndicator={false}>
        {/* App Title & Description */}
        <View style={styles.section}>
          <Text style={[styles.appTitle, { fontSize: typography.h1.fontSize, fontWeight: typography.h1.fontWeight, color: colors.text }]}>
            PC Controller
          </Text>
          <Text style={[styles.description, { fontSize: typography.body.fontSize, color: colors.textSecondary, marginTop: spacing.sm }]}>
            PC Controller allows you to control your computer directly from your phone over your local network. The application provides a simple and responsive interface for remote computer control.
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
            'Mouse Control',
            'Keyboard Input',
            'Media Controls',
            'Quick Actions',
            'Local Network Connection'
          ].map((feature, index) => (
            <View key={index} style={[styles.featureItem, { marginTop: index === 0 ? spacing.sm : spacing.xs }]}>
              <Feather name="check" size={14} color={colors.success} style={{ marginRight: spacing.sm }} />
              <Text style={[styles.featureText, { fontSize: typography.body.fontSize, color: colors.text }]}>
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
            'Phone and computer must be connected to the same Wi-Fi network.',
            'The desktop server application must be running on the computer.'
          ].map((requirement, index) => (
            <View key={index} style={[styles.requirementItem, { marginTop: index === 0 ? spacing.sm : spacing.xs }]}>
              <Feather name="info" size={14} color={colors.textSecondary} style={{ marginRight: spacing.sm }} />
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
            PC Controller does not collect, store, or transmit personal data to external servers. Communication occurs directly between your phone and computer on your local network.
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
            textColor={colors.surface}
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
  featureItem: { flexDirection: 'row', alignItems: 'center' },
  featureText: {},
  requirementItem: { flexDirection: 'row', alignItems: 'flex-start' },
  requirementText: { flex: 1 },
  privacyText: { lineHeight: 22 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoLabel: {},
  infoValue: {}
});

export default AboutScreen;
