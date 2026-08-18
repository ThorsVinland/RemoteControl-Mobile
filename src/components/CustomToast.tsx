import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text, StyleSheet, Platform, SafeAreaView, View } from 'react-native';
import { useTheme } from '../theme';
import { useToastStore } from '../hooks/useCustomToast';

export function CustomToast() {
  const { visible, message } = useToastStore();
  const { colors, typography, shadows } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;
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
          toValue: -20,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start(() => setRenderVisible(false));
    }
  }, [visible]);

  if (!renderVisible && !visible) return null;

  return (
    <SafeAreaView pointerEvents="none" style={styles.container}>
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
        <Text style={[styles.text, { color: colors.surface }]} numberOfLines={2}>
          {message}
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 100,
    maxWidth: '75%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  text: {
    fontWeight: '600',
    fontSize: 13,
    textAlign: 'center',
  },
});
