import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, Text, Image, Dimensions, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import Slider from '@react-native-community/slider';
import { ApiService } from '../services/ApiService';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';

type Props = StackScreenProps<RootStackParamList, 'ScreenShare'>;

export function ScreenShareScreen({ route, navigation }: Props) {
  const { ip, pcName } = route.params;
  const { colors, typography } = useTheme();

  const [mode, setMode] = useState<'view' | 'control'>('view');
  const [intervalMs, setIntervalMs] = useState(500);
  const [fps, setFps] = useState(0);
  const [pcScreenSize, setPcScreenSize] = useState({ width: 1920, height: 1080 });
  
  const [imageKey, setImageKey] = useState(Date.now());
  const framesCountRef = useRef(0);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    navigation.setOptions({
      title: `${pcName} Screen`,
    });

    ApiService.getScreenSize(ip)
      .then(size => {
        if (size && size.width && size.height) {
          setPcScreenSize(size);
        }
      })
      .catch(err => console.warn('Failed to get screen size:', err));
  }, [ip, pcName, navigation]);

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

  const imageUrl = `${ApiService.getScreenshotUrl(ip)}?t=${imageKey}`;

  const sendMove = useCallback((x: number, y: number) => {
    ApiService.moveMouse(ip, Math.round(x), Math.round(y)).catch(() => {});
  }, [ip]);

  const sendClick = useCallback((btn: string) => {
    ApiService.clickMouse(ip, btn).catch(() => {});
  }, [ip]);

  const sendDoubleClick = useCallback((btn: string) => {
    ApiService.doubleClick(ip, btn).catch(() => {});
  }, [ip]);

  const sendScroll = useCallback((amount: number) => {
    ApiService.scroll(ip, amount).catch(() => {});
  }, [ip]);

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

  // Gestures
  const tapGesture = Gesture.Tap()
    .onEnd(() => sendClick('left'));

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => sendDoubleClick('left'));

  const longPressGesture = Gesture.LongPress()
    .onEnd(() => sendClick('right'));

  const panGesture = Gesture.Pan()
    .minPointers(1)
    .maxPointers(1)
    .onUpdate((e) => {
      // Calculate absolute coordinate based on the image container size
      // We assume the Image container takes the full width and a specific height
      // The image is resizeMode contain, so we need to map the container touch to PC screen
      const containerWidth = Dimensions.get('window').width;
      const containerHeight = Dimensions.get('window').height - 150; // approximate
      
      const pcX = (e.x / containerWidth) * pcScreenSize.width;
      const pcY = (e.y / containerHeight) * pcScreenSize.height;
      sendMove(pcX, pcY);
    });

  const scrollGesture = Gesture.Pan()
    .minPointers(2)
    .maxPointers(2)
    .onUpdate((e) => {
      // e.velocityY can be used to determine scroll direction and amount
      // Scroll amount depends on velocity
      const amount = Math.round(e.velocityY / 100);
      if (amount !== 0) sendScroll(amount);
    });

  const composedGestures = Gesture.Simultaneous(
    tapGesture,
    doubleTapGesture,
    longPressGesture,
    panGesture,
    scrollGesture
  );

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
        {mode === 'view' ? (
          <View style={styles.viewModeContainer}>
            <Image
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="contain"
            />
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
        ) : (
          <GestureHandlerRootView style={styles.controlModeContainer}>
            <GestureDetector gesture={composedGestures}>
              <View style={styles.gestureArea}>
                <Image
                  source={{ uri: imageUrl }}
                  style={styles.image}
                  resizeMode="contain"
                />
              </View>
            </GestureDetector>
            <TouchableOpacity style={[styles.keyboardBtn, { backgroundColor: colors.apps }]} onPress={() => inputRef.current?.focus()}>
              <Text style={{ color: '#fff' }}>⌨️ Keyboard</Text>
            </TouchableOpacity>
            <TextInput
              ref={inputRef}
              style={styles.hiddenInput}
              autoCorrect={false}
              autoCapitalize="none"
              value=""
              onChangeText={handleTextChange}
              onKeyPress={handleKeyPress}
            />
          </GestureHandlerRootView>
        )}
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
  controlModeContainer: {
    flex: 1,
  },
  gestureArea: {
    flex: 1,
  },
  image: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  sliderContainer: {
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  keyboardBtn: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  hiddenInput: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
  },
});
