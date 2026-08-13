import React from 'react';
import { View, StyleSheet } from 'react-native';
import WebView from 'react-native-webview/lib/WebView';
import { useTheme } from '../theme';

interface ScreenViewerProps {
  ip: string;
  intervalMs?: number;
  quality?: number;
}

export function ScreenViewer({ ip, quality = 80 }: ScreenViewerProps) {
  const { colors } = useTheme();
  
  // No need for polling! The Java server sends a multipart/x-mixed-replace MJPEG stream.
  // The WebView will natively process this stream and update the image at 20 FPS automatically.
  const streamUrl = `http://${ip}:5000/stream?quality=${quality}`;

  const htmlContent = `
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <style>
          body { margin: 0; padding: 0; background-color: #000; display: flex; align-items: center; justify-content: center; height: 100vh; overflow: hidden; }
          img { max-width: 100%; max-height: 100%; object-fit: contain; }
        </style>
      </head>
      <body>
        <img src="${streamUrl}" />
      </body>
    </html>
  `;

  return (
    <View style={[styles.container, { backgroundColor: '#000', borderColor: colors.border }]}>
      <WebView
        source={{ html: htmlContent }}
        style={styles.webview}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 220, // Fixed height for the sticky header
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 16,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
