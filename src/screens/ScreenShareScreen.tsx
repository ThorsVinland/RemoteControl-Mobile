import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, PanResponder, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import Slider from '@react-native-community/slider';
import { ApiService } from '../services/ApiService';
import { useFocusEffect } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { getContrastColor } from '../utils/colors';
import WebView from 'react-native-webview/lib/WebView';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Feather } from '@expo/vector-icons';

type Props = StackScreenProps<RootStackParamList, 'ScreenShare'>;

// Movement sensitivity: every pixel moved by finger = this many pixels on the computer screen
const TOUCHPAD_SENSITIVITY = 1.6;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function ScreenShareScreen({ route, navigation }: Props) {
  const { ip, pcName } = route.params;
  const { colors } = useTheme();

  const [mode, setMode] = useState<'view' | 'control'>('control');
  const [intervalMs, setIntervalMs] = useState(500);
  const [quality] = useState(80);
  const [fps, setFps] = useState(0);
  const [pcScreenSize, setPcScreenSize] = useState({ width: 1920, height: 1080 });

  const [imageKey, setImageKey] = useState(Date.now());
  const framesCountRef = useRef(0);
  const pollingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTap = useRef<number>(0);
  const lastMoveTime = useRef<number>(0);
  const isDragging = useRef<boolean>(false);
  const touchStart = useRef<{ time: number } | null>(null);
  const prevDelta = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  // Last virtual mouse position (tracked locally because touchpad is relative, not absolute)
  const virtualMousePos = useRef({ x: pcScreenSize.width / 2, y: pcScreenSize.height / 2 });
  const singleTapTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeRef = useRef(mode);

  const pcScreenSizeRef = useRef(pcScreenSize);
  const viewportSizeRef = useRef({ width: 0, height: 0 });
  const cursorAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    pcScreenSizeRef.current = pcScreenSize;
  }, [pcScreenSize]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    navigation.setOptions({
      title: `${pcName} Screen`,
    });

    ApiService.getScreenSize(ip)
      .then((size) => {
        if (size && size.width && size.height) {
          setPcScreenSize(size);
          virtualMousePos.current = { x: size.width / 2, y: size.height / 2 };
        }
      })
      .catch(() => {});
  }, [ip, pcName, navigation]);

  useFocusEffect(
    React.useCallback(() => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});

      return () => {
        ScreenOrientation.unlockAsync().catch(() => {});
      };
    }, [])
  );

  useEffect(() => {
    return () => {
      if (singleTapTimeout.current) {
        clearTimeout(singleTapTimeout.current);
      }
    };
  }, []);

  // Polling loop
  useEffect(() => {
    let active = true;

    const poll = async () => {
      if (!active) return;
      setImageKey(Date.now());
      framesCountRef.current += 1;
      pollingRef.current = setTimeout(poll, intervalMs);
    };

    poll();

    return () => {
      active = false;
      if (pollingRef.current) clearTimeout(pollingRef.current);
    };
  }, [intervalMs, ip]);

  // FPS calculation
  useEffect(() => {
    const fpsTimer = setInterval(() => {
      setFps(framesCountRef.current);
      framesCountRef.current = 0;
    }, 1000);
    return () => clearInterval(fpsTimer);
  }, []);

  const streamUrl = `http://${ip}:5000/stream?quality=${quality}`;

  const handleKeyPress = (e: any) => {
    const key = e.nativeEvent.key;
    if (key === 'Enter' || key === 'Backspace' || key === 'Escape') {
      ApiService.pressKey(ip, key).catch(() => {});
    }
  };

  const handleTextChange = (text: string) => {
    if (text) {
      ApiService.typeText(ip, text.slice(-1)).catch(() => {});
    }
  };

  const handleMouseButton = (button: 'left' | 'right' | 'middle') => {
    ApiService.clickMouse(ip, button).catch(() => {});
  };

  const handleScrollButton = (amount: number) => {
    ApiService.scroll(ip, amount).catch(() => {});
  };

  // Touchpad area: works relatively (like laptop trackpad)
  // Every finger movement translates to a delta added to a local virtual mouse position
  const touchPadResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => modeRef.current === 'control',
      onMoveShouldSetPanResponder: () => modeRef.current === 'control',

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

        // gestureState.dx/dy are cumulative since touch start, calculate delta manually from last update
        const deltaX = dx - prevDelta.current.x;
        const deltaY = dy - prevDelta.current.y;
        prevDelta.current = { x: dx, y: dy };

        virtualMousePos.current = {
          x: clamp(virtualMousePos.current.x + deltaX * TOUCHPAD_SENSITIVITY, 0, pcScreenSizeRef.current.width),
          y: clamp(virtualMousePos.current.y + deltaY * TOUCHPAD_SENSITIVITY, 0, pcScreenSizeRef.current.height),
        };

        const pcSize = pcScreenSizeRef.current;
        const viewSize = viewportSizeRef.current;

        if (pcSize.width > 0 && pcSize.height > 0 && viewSize.width > 0 && viewSize.height > 0) {
          const pcRatio = pcSize.width / pcSize.height;
          const viewRatio = viewSize.width / viewSize.height;

          let drawnWidth = viewSize.width;
          let drawnHeight = viewSize.height;
          let offsetX = 0;
          let offsetY = 0;

          if (pcRatio > viewRatio) {
            drawnWidth = viewSize.width;
            drawnHeight = viewSize.width / pcRatio;
            offsetY = (viewSize.height - drawnHeight) / 2;
          } else {
            drawnHeight = viewSize.height;
            drawnWidth = viewSize.height * pcRatio;
            offsetX = (viewSize.width - drawnWidth) / 2;
          }

          const phoneX = offsetX + (virtualMousePos.current.x / pcSize.width) * drawnWidth;
          const phoneY = offsetY + (virtualMousePos.current.y / pcSize.height) * drawnHeight;
          cursorAnim.setValue({ x: phoneX, y: phoneY });
        }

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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      {/* Top Bar */}
      <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, mode === 'control' && { borderBottomColor: colors.apps, borderBottomWidth: 2 }]}
            onPress={() => setMode('control')}
          >
            <Text style={[styles.tabText, { color: mode === 'control' ? colors.apps : colors.text }]}>🖱 Control</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.stats}>
          <Text style={{ color: colors.text }}>{fps} FPS</Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.content}>
        <View style={styles.viewModeContainer}>
          <View 
            style={styles.streamViewport}
            onLayout={(e) => {
              viewportSizeRef.current = { width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height };
              cursorAnim.setValue({ x: e.nativeEvent.layout.width / 2, y: e.nativeEvent.layout.height / 2 });
            }}
          >
            <WebView
              source={{ uri: streamUrl }}
              style={{ flex: 1, backgroundColor: colors.background }}
              scrollEnabled={false}
              bounces={false}
              cacheEnabled={false}
              originWhitelist={['*']}
              pointerEvents="none"
              mediaPlaybackRequiresUserAction={false}
              allowsInlineMediaPlayback={true}
              javaScriptEnabled={false}
            />
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                transform: [
                  { translateX: cursorAnim.x },
                  { translateY: cursorAnim.y }
                ],
                pointerEvents: 'none',
                zIndex: 100,
              }}
            >
              <Feather 
                name="mouse-pointer" 
                size={15} 
                color="white" 
                style={{
                  textShadowColor: 'black',
                  textShadowOffset: { width: 1, height: 1 },
                  textShadowRadius: 2,
                }} 
              />
            </Animated.View>
          </View>

          {mode === 'view' ? (
            <View style={styles.floatingControls} pointerEvents="box-none">
              <View style={[styles.sliderContainer, { backgroundColor: colors.surface }]}>
                <Text style={{ color: colors.text, marginBottom: 8 }}>Polling Interval: {intervalMs}ms</Text>
                <Slider
                  style={{ width: '100%', height: 40 }}
                  minimumValue={200}
                  maximumValue={2000}
                  step={100}
                  value={intervalMs}
                  onValueChange={(val) => setIntervalMs(val)}
                  minimumTrackTintColor={colors.apps}
                  maximumTrackTintColor={colors.textSecondary}
                />
              </View>
            </View>
          ) : null}

          {mode === 'control' ? (
            <View style={[styles.controlPanel, { backgroundColor: colors.surface }]} pointerEvents="auto">
              {/* Scroll up button + middle button */}
              <View style={styles.scrollButtonsRow}>
                <TouchableOpacity
                  style={[styles.wheelButton, { backgroundColor: colors.apps }]}
                  onPress={() => handleScrollButton(-3)}
                >
                  <Text style={[styles.controlButtonText, { color: getContrastColor(colors.apps) }]}>▲ Scroll Up</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.middleButton, { backgroundColor: colors.apps }]}
                  onPress={() => handleMouseButton('middle')}
                >
                  <Text style={[styles.controlButtonText, { color: getContrastColor(colors.apps) }]}>M</Text>
                </TouchableOpacity>
              </View>

              {/* Main row: left button - touchpad area - right button */}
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

              {/* Scroll down button */}
              <View style={styles.scrollButtonsRow}>
                <TouchableOpacity
                  style={[styles.wheelButton, { backgroundColor: colors.apps }]}
                  onPress={() => handleScrollButton(3)}
                >
                  <Text style={[styles.controlButtonText, { color: getContrastColor(colors.apps) }]}>▼ Scroll Down</Text>
                </TouchableOpacity>

                {/* <TouchableOpacity
                  style={[styles.keyboardBtn, { backgroundColor: colors.apps }]}
                  onPress={() => inputRef.current?.focus()}
                >
                  <Text style={{ color: getContrastColor(colors.apps) }}>⌨️ Keyboard</Text>
                </TouchableOpacity> */}
              </View>
            </View>
          ) : null}

          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            autoCorrect={false}
            autoCapitalize="none"
            value=""
            onChangeText={handleTextChange}
            onKeyPress={handleKeyPress}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 50,
  },
  tabs: {
    flexDirection: 'row',
    height: '100%',
  },
  tab: {
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  tabText: {
    fontWeight: 'bold',
  },
  stats: {
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  viewModeContainer: {
    flex: 1,
  },
  streamViewport: {
    flex: 1,
    position: 'relative',
  },
  floatingControls: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 16,
    zIndex: 30,
    elevation: 30,
  },
  sliderContainer: {
    padding: 16,
    borderRadius: 16,
    opacity: 0.96,
  },
  // New control panel at the bottom of the entire screen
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
  keyboardBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  controlButtonText: {
    fontWeight: '700',
    fontSize: 12,
  },
  hiddenInput: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
  },
});