import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, PanResponder } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import Slider from '@react-native-community/slider';
import { ApiService } from '../services/ApiService';
import { useFocusEffect } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import WebView from 'react-native-webview/lib/WebView';
import * as ScreenOrientation from 'expo-screen-orientation';

type Props = StackScreenProps<RootStackParamList, 'ScreenShare'>;

export function ScreenShareScreen({ route, navigation }: Props) {
  const { ip, pcName } = route.params;
  const { colors } = useTheme();

  const [mode, setMode] = useState<'view' | 'control'>('view');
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
  const touchStart = useRef<{ x: number; y: number; time: number } | null>(null);
  const layoutRef = useRef<{ width: number; height: number }>({ width: 1, height: 1 });
  const singleTapTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeRef = useRef(mode);

  const inputRef = useRef<TextInput>(null);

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

  const moveMouseToTouch = (x: number, y: number) => {
    const viewportWidth = layoutRef.current.width;
    const viewportHeight = layoutRef.current.height;
    if (viewportWidth <= 0 || viewportHeight <= 0) {
      return false;
    }

    const streamAspect = pcScreenSize.width / pcScreenSize.height;
    const viewportAspect = viewportWidth / viewportHeight;

    let renderWidth = viewportWidth;
    let renderHeight = viewportHeight;
    let offsetX = 0;
    let offsetY = 0;

    // Match contain behavior and exclude black letterbox areas from touch mapping.
    if (viewportAspect > streamAspect) {
      renderWidth = viewportHeight * streamAspect;
      offsetX = (viewportWidth - renderWidth) / 2;
    } else {
      renderHeight = viewportWidth / streamAspect;
      offsetY = (viewportHeight - renderHeight) / 2;
    }

    if (x < offsetX || x > offsetX + renderWidth || y < offsetY || y > offsetY + renderHeight) {
      return false;
    }

    const ratioX = (x - offsetX) / renderWidth;
    const ratioY = (y - offsetY) / renderHeight;
    const mouseX = Math.round(ratioX * pcScreenSize.width);
    const mouseY = Math.round(ratioY * pcScreenSize.height);
    ApiService.moveMouse(ip, mouseX, mouseY).catch(() => {});
    return true;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => modeRef.current === 'control',
      onMoveShouldSetPanResponder: () => modeRef.current === 'control',

      onPanResponderGrant: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        touchStart.current = {
          x: locationX,
          y: locationY,
          time: Date.now(),
        };
        isDragging.current = false;
        moveMouseToTouch(locationX, locationY);
      },

      onPanResponderMove: (e, gestureState) => {
        const { dx, dy } = gestureState;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 5) {
          isDragging.current = true;
          const now = Date.now();
          if (now - lastMoveTime.current > 50) {
            lastMoveTime.current = now;
            const { locationX, locationY } = e.nativeEvent;
            moveMouseToTouch(locationX, locationY);
          }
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
          const moved = touchStart.current
            ? moveMouseToTouch(touchStart.current.x, touchStart.current.y)
            : false;
          if (moved) {
            ApiService.clickMouse(ip, 'right').catch(() => {});
          }
          touchStart.current = null;
          return;
        }

        const moved = touchStart.current
          ? moveMouseToTouch(touchStart.current.x, touchStart.current.y)
          : false;
        if (!moved) {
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
            style={[styles.tab, mode === 'view' && { borderBottomColor: colors.apps, borderBottomWidth: 2 }]}
            onPress={() => setMode('view')}
          >
            <Text style={[styles.tabText, { color: mode === 'view' ? colors.apps : colors.text }]}>👁 View Only</Text>
          </TouchableOpacity>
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
              layoutRef.current = {
                width: e.nativeEvent.layout.width,
                height: e.nativeEvent.layout.height,
              };
            }}
          >
          <WebView
            source={{ uri: streamUrl }}
            style={{ flex: 1, backgroundColor: '#000' }}
            scrollEnabled={false}
            bounces={false}
            cacheEnabled={false}
            originWhitelist={['*']}
            pointerEvents="none"
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback={true}
            javaScriptEnabled={false}
          />
            <View
              style={[
                StyleSheet.absoluteFill,
                { zIndex: 10 },
              ]}
              pointerEvents={mode === 'control' ? 'box-only' : 'none'}
              {...(mode === 'control' ? panResponder.panHandlers : {})}
            />
          </View>

          <View style={styles.floatingControls} pointerEvents="box-none">
            {mode === 'view' ? (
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
            ) : null}
            {mode === 'control' ? (
              <View style={styles.controlOverlayRow} pointerEvents="auto">
                <View style={[styles.mousePad, { backgroundColor: colors.surface }]}> 
                  <View style={styles.mouseButtonsRow}>
                    <TouchableOpacity
                      style={[styles.mouseButton, { backgroundColor: colors.apps }]}
                      onPress={() => handleMouseButton('left')}
                    >
                      <Text style={styles.controlButtonText}>L</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.mouseButton, { backgroundColor: colors.apps }]}
                      onPress={() => handleMouseButton('middle')}
                    >
                      <Text style={styles.controlButtonText}>M</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.mouseButton, { backgroundColor: colors.apps }]}
                      onPress={() => handleMouseButton('right')}
                    >
                      <Text style={styles.controlButtonText}>R</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.mouseButtonsRow}>
                    <TouchableOpacity
                      style={[styles.wheelButton, { backgroundColor: colors.apps }]}
                      onPress={() => handleScrollButton(-3)}
                    >
                      <Text style={styles.controlButtonText}>Wheel Up</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.wheelButton, { backgroundColor: colors.apps }]}
                      onPress={() => handleScrollButton(3)}
                    >
                      <Text style={styles.controlButtonText}>Wheel Down</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity style={[styles.keyboardBtn, { backgroundColor: colors.apps }]} onPress={() => inputRef.current?.focus()}>
                  <Text style={{ color: '#fff' }}>⌨️ Keyboard</Text>
                </TouchableOpacity>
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
    justifyContent: 'space-between',
    padding: 16,
    zIndex: 30,
    elevation: 30,
  },
  sliderContainer: {
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    opacity: 0.96,
  },
  keyboardBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    zIndex: 40,
    elevation: 40,
  },
  controlOverlayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
    zIndex: 40,
    elevation: 40,
  },
  mousePad: {
    borderRadius: 16,
    padding: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    flexShrink: 1,
    zIndex: 40,
    elevation: 40,
  },
  mouseButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mouseButton: {
    minWidth: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  wheelButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  controlButtonText: {
    color: '#fff',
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
