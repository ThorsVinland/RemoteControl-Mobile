import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, PanResponder } from 'react-native';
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

const TOUCHPAD_SENSITIVITY = 1.6;

export function ControlScreen({ navigation }: ControlScreenProps) {
  const { colors, spacing } = useTheme();
  const connectedPC = useStore((state) => state.connectedPC);
  const ip = connectedPC?.ip ?? '';
  const setConnectedPC = useStore((state) => state.setConnectedPC);
  const { isConnected, isChecking, checkConnection } = useAutoRetry();
  const { executeCommand, isLoading } = useCommand();

  const lastTap = useRef<number>(0);
  const lastMoveTime = useRef<number>(0);
  const isDragging = useRef<boolean>(false);
  const touchStart = useRef<{ time: number } | null>(null);
  const prevDelta = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const virtualMousePos = useRef({ x: 960, y: 540 });
  const singleTapTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (singleTapTimeout.current) {
        clearTimeout(singleTapTimeout.current);
      }
    };
  }, []);

  const handleMouseButton = (button: 'left' | 'right' | 'middle') => {
    ApiService.clickMouse(ip, button).catch(() => {});
  };

  const handleScrollButton = (amount: number) => {
    ApiService.scroll(ip, amount).catch(() => {});
  };

  const touchPadResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        isDragging.current = false;
        prevDelta.current = { x: 0, y: 0 };
        touchStart.current = { time: Date.now() };
      },

      onPanResponderMove: (_e, gestureState) => {
        const { dx, dy } = gestureState;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 5) {
          isDragging.current = true;
        }

        const deltaX = dx - prevDelta.current.x;
        const deltaY = dy - prevDelta.current.y;
        prevDelta.current = { x: dx, y: dy };

        virtualMousePos.current = {
          x: virtualMousePos.current.x + deltaX * TOUCHPAD_SENSITIVITY,
          y: virtualMousePos.current.y + deltaY * TOUCHPAD_SENSITIVITY,
        };

        const now = Date.now();
        if (now - lastMoveTime.current > 30) {
          lastMoveTime.current = now;
          ApiService.moveMouse(
            ip,
            Math.round(virtualMousePos.current.x),
            Math.round(virtualMousePos.current.y)
          ).catch(() => {});
        }
      },

      onPanResponderRelease: () => {
        if (isDragging.current) {
          isDragging.current = false;
          touchStart.current = null;
          return;
        }

        const duration = Date.now() - (touchStart.current?.time ?? 0);

        if (duration > 500) {
          ApiService.clickMouse(ip, 'right').catch(() => {});
          touchStart.current = null;
          return;
        }

        const now = Date.now();
        if (now - lastTap.current < 300) {
          if (singleTapTimeout.current) {
            clearTimeout(singleTapTimeout.current);
            singleTapTimeout.current = null;
          }
          ApiService.doubleClick(ip, 'left').catch(() => {});
          lastTap.current = 0;
        } else {
          lastTap.current = now;
          singleTapTimeout.current = setTimeout(() => {
            if (Date.now() - lastTap.current >= 280) {
              ApiService.clickMouse(ip, 'left').catch(() => {});
            }
          }, 300);
        }

        touchStart.current = null;
      },
    })
  ).current;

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
          <SectionHeader title="Power" />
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
          <SectionHeader title="Apps" />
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
          <SectionHeader title="Volume" />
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
          <SectionHeader title="Media" />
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
          <SectionHeader title="Connection" />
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

        {/* Mouse Section */}
        <View style={[styles.section, { marginBottom: spacing.md }]}>
          <SectionHeader title="Mouse" />
          <View style={[styles.controlPanel, { backgroundColor: colors.surface }]} pointerEvents="auto">
            {/* Scroll Up + Middle */}
            <View style={styles.scrollButtonsRow}>
              <TouchableOpacity
                style={[styles.wheelButton, { backgroundColor: colors.apps }]}
                onPress={() => handleScrollButton(-3)}
              >
                <Text style={styles.controlButtonText}>▲ Scroll Up</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.middleButton, { backgroundColor: colors.apps }]}
                onPress={() => handleMouseButton('middle')}
              >
                <Text style={styles.controlButtonText}>M</Text>
              </TouchableOpacity>
            </View>

            {/* Left - TouchPad - Right */}
            <View style={styles.padRow}>
              <TouchableOpacity
                style={[styles.sideMouseButton, { backgroundColor: colors.apps }]}
                onPress={() => handleMouseButton('left')}
              >
                <Text style={styles.controlButtonText}>L</Text>
              </TouchableOpacity>

              <View
                style={[styles.touchPad, { backgroundColor: colors.background, borderColor: colors.border }]}
                {...touchPadResponder.panHandlers}
              >
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}></Text>
              </View>

              <TouchableOpacity
                style={[styles.sideMouseButton, { backgroundColor: colors.apps }]}
                onPress={() => handleMouseButton('right')}
              >
                <Text style={styles.controlButtonText}>R</Text>
              </TouchableOpacity>
            </View>

            {/* Scroll Down */}
            <View style={styles.scrollButtonsRow}>
              <TouchableOpacity
                style={[styles.wheelButton, { backgroundColor: colors.apps }]}
                onPress={() => handleScrollButton(3)}
              >
                <Text style={styles.controlButtonText}>▼ Scroll Down</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Navigation Section */}
        <View style={[styles.section, { marginBottom: spacing.lg }]}>
          <SectionHeader title="Navigation" color="#283593" />
          
          <View style={styles.dpadContainer}>
            {/* Row 1: [empty] [▲] [empty] */}
            <View style={styles.dpadRow}>
              <View style={styles.dpadEmpty} />
              <CommandButton
                title="▲"
                onPress={() => executeCommand(COMMANDS.ARROW_UP)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <View style={styles.dpadEmpty} />
            </View>

            {/* Row 2: [◀] [Enter] [▶] */}
            <View style={styles.dpadRow}>
              <CommandButton
                title="◀"
                onPress={() => executeCommand(COMMANDS.ARROW_LEFT)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <CommandButton
                title="Enter"
                onPress={() => executeCommand(COMMANDS.ENTER)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
              <CommandButton
                title="▶"
                onPress={() => executeCommand(COMMANDS.ARROW_RIGHT)}
                backgroundColor="#5C6BC0"
                textColor="#FFFFFF"
                disabled={isLoading || !isConnected}
                style={styles.dpadCircleButton}
              />
            </View>

            {/* Row 3: [empty] [▼] [empty] */}
            <View style={styles.dpadRow}>
              <View style={styles.dpadEmpty} />
              <CommandButton
                title="▼"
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
  controlPanel: {
    padding: 12,
    gap: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 6,
    zIndex: 40,
    elevation: 40,
  },
  scrollButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  padRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  touchPad: {
    flex: 1,
    height: 130,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sideMouseButton: {
    width: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  middleButton: {
    width: 44,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  wheelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  controlButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
});
export default ControlScreen;
