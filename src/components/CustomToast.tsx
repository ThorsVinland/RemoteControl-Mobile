import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text, StyleSheet, Platform, SafeAreaView, View } from 'react-native';
import { useTheme } from '../theme';
import { useToastStore } from '../hooks/useCustomToast';

export function CustomToast() {
  const { visible, message } = useToastStore();
  const { colors, typography, shadows } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  const [renderVisible, setRenderVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      setRenderVisible(true);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 20,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start(() => setRenderVisible(false));
    }
  }, [visible]);

  if (!renderVisible && !visible) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      <Animated.View
        style={[
          styles.toast,
          {
            backgroundColor: (colors as any).apps || colors.server,
          },
          Platform.OS === 'ios' ? shadows.medium.ios : shadows.medium.android,
          { opacity, transform: [{ translateY }] }
        ]}
      >
        <Text style={[styles.text, { color: colors.surface }]}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  toast: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    maxWidth: '80%',
  },
  text: {
    fontWeight: '600',
    fontSize: 14,
    textAlign: 'center',
  },
});
