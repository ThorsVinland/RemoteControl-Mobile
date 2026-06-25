import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { useAutoRetry } from '../hooks/useAutoRetry';
import { useCommand } from '../hooks/useCommand';
import { showToast } from '../utils/toast';
import { StatusBar } from '../components/StatusBar';
import { SectionHeader } from '../components/SectionHeader';
import { CommandButton } from '../components/CommandButton';
import { COMMANDS } from '../utils/constants';
import { ApiService } from '../services/ApiService';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type ControlScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Control'>;

interface ControlScreenProps {
  navigation: ControlScreenNavigationProp;
}

export function ControlScreen({ navigation }: ControlScreenProps) {
  const { colors, spacing } = useTheme();
  const connectedPC = useStore((state) => state.connectedPC);
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const { isConnected, isChecking, checkConnection } = useAutoRetry();
  const { executeCommand, isLoading } = useCommand();

  // Update navigation header title to PC hostname, fallback to Home Screen if null
  useEffect(() => {
    if (connectedPC) {
      navigation.setOptions({
        title: connectedPC.name,
        headerRight: () => (
          <TouchableOpacity
            onPress={() => navigation.navigate('ScreenShare', { ip: connectedPC.ip, pcName: connectedPC.name })}
            style={{ marginRight: 16 }}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.apps }}>📺 Screen</Text>
          </TouchableOpacity>
        ),
      });
    } else {
      navigation.navigate('Home');
    }
  }, [connectedPC, navigation]);

  const handleDisconnect = async () => {
    if (!connectedPC) return;
    const pcName = connectedPC.name;
    const pcIp = connectedPC.ip;

    try {
      // Send GET /disconnect to server
      await ApiService.disconnect(pcIp);
    } catch (error) {
      console.warn('Network disconnect endpoint failed (PC server may be offline):', error);
    } finally {
      // Disconnect locally
      setConnectedPC(null);
      showToast(`Disconnected from ${pcName}`);
    }
  };

  if (!connectedPC) {
    return null;
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <StatusBar isConnected={isConnected} isChecking={isChecking} onReload={checkConnection} />

        {/* Power Section */}
        <View style={[styles.section, { marginBottom: spacing.md }]}>
          <SectionHeader icon="⚡" title="Power" />
          <View style={styles.row}>
            <CommandButton
              title="Power Off"
              onPress={() => executeCommand(COMMANDS.POWER_OFF)}
              backgroundColor={colors.power}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Restart"
              onPress={() => executeCommand(COMMANDS.RESTART)}
              backgroundColor={colors.power}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
          </View>
          <View style={styles.row}>
            <CommandButton
              title="Hibernate"
              onPress={() => executeCommand(COMMANDS.HIBERNATE)}
              backgroundColor={colors.power}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Lock"
              onPress={() => executeCommand(COMMANDS.LOCK)}
              backgroundColor={colors.power}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
          </View>
        </View>

        {/* Apps Section */}
        <View style={[styles.section, { marginBottom: spacing.md }]}>
          <SectionHeader icon="🖥️" title="Apps" />
          <View style={styles.row}>
            <CommandButton
              title="Notepad"
              onPress={() => executeCommand(COMMANDS.NOTEPAD)}
              backgroundColor={colors.apps}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Notepad++"
              onPress={() => executeCommand(COMMANDS.NOTEPAD_PP)}
              backgroundColor={colors.apps}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Calculator"
              onPress={() => executeCommand(COMMANDS.CALCULATOR)}
              backgroundColor={colors.apps}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
          </View>
        </View>

        {/* Volume Section */}
        <View style={[styles.section, { marginBottom: spacing.md }]}>
          <SectionHeader icon="🔊" title="Volume" />
          <View style={styles.row}>
            <CommandButton
              title="Vol +"
              onPress={() => executeCommand(COMMANDS.VOLUME_UP)}
              backgroundColor={colors.volume}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Vol -"
              onPress={() => executeCommand(COMMANDS.VOLUME_DOWN)}
              backgroundColor={colors.volume}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Mute"
              onPress={() => executeCommand(COMMANDS.MUTE)}
              backgroundColor={colors.volume}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
          </View>
        </View>

        {/* Media Section */}
        <View style={[styles.section, { marginBottom: spacing.md }]}>
          <SectionHeader icon="🎵" title="Media" />
          <View style={styles.row}>
            <CommandButton
              title="⏮ Prev"
              onPress={() => executeCommand(COMMANDS.PREVIOUS)}
              backgroundColor={colors.media}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="⏯ Play/Pause"
              onPress={() => executeCommand(COMMANDS.PLAY_PAUSE)}
              backgroundColor={colors.media}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
            <CommandButton
              title="Next ⏭"
              onPress={() => executeCommand(COMMANDS.NEXT)}
              backgroundColor={colors.media}
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.gridButton}
            />
          </View>
        </View>

        {/* Connection Section */}
        <View style={[styles.section, { marginBottom: spacing.md }]}>
          <SectionHeader icon="🖧" title="Connection" />
          <View style={styles.row}>
            <CommandButton
              title="Disconnect"
              onPress={handleDisconnect}
              backgroundColor={colors.reloadButton}
              textColor="#FFFFFF"
              disabled={isLoading}
            />
          </View>
        </View>

        {/* Navigation Section */}
        <View style={[styles.section, { marginBottom: spacing.lg }]}>
          <SectionHeader icon="🎮" title="Navigation" color="#283593" />
          
          <View style={styles.dpadContainer}>
            {/* Row 1: [empty] [▲ Up] [empty] */}
            <View style={styles.dpadRow}>
              <View style={styles.dpadEmpty} />
              <CommandButton
                title="▲ Up"
                onPress={() => executeCommand(COMMANDS.ARROW_UP)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <View style={styles.dpadEmpty} />
            </View>

            {/* Row 2: [◀ Left] [● Enter] [▶ Right] */}
            <View style={styles.dpadRow}>
              <CommandButton
                title="◀ Left"
                onPress={() => executeCommand(COMMANDS.ARROW_LEFT)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <CommandButton
                title="● Enter"
                onPress={() => executeCommand(COMMANDS.ENTER)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <CommandButton
                title="▶ Right"
                onPress={() => executeCommand(COMMANDS.ARROW_RIGHT)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
            </View>

            {/* Row 3: [empty] [▼ Down] [empty] */}
            <View style={styles.dpadRow}>
              <View style={styles.dpadEmpty} />
              <CommandButton
                title="▼ Down"
                onPress={() => executeCommand(COMMANDS.ARROW_DOWN)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <View style={styles.dpadEmpty} />
            </View>
          </View>

          {/* Row 4: [Esc] [Space] */}
          <View style={styles.row}>
            <CommandButton
              title="Esc"
              onPress={() => executeCommand(COMMANDS.ESCAPE)}
              backgroundColor="#5C6BC0"
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.navBarButton}
            />
            <CommandButton
              title="Space"
              onPress={() => executeCommand(COMMANDS.SPACE)}
              backgroundColor="#5C6BC0"
              textColor="#FFFFFF"
              disabled={isLoading || !isConnected}
              style={styles.navBarButton}
            />
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  gridButton: {
    marginHorizontal: 4,
  },
  dpadContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  dpadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadCircleButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginHorizontal: 6,
    paddingVertical: 0,
    paddingHorizontal: 0,
    flex: 0,
  },
  dpadEmpty: {
    width: 72,
    height: 72,
    marginHorizontal: 6,
  },
  navBarButton: {
    height: 52,
    borderRadius: 8,
    marginHorizontal: 4,
    flex: 1,
  },
});
export default ControlScreen;
