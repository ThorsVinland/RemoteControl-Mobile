export const colors = {
  dark: {
    background: '#121212',
    surface: '#1E1E1E',
    surfaceVariant: '#2C2C2C',
    border: '#333333',
    text: '#FFFFFF',
    textSecondary: '#AAAAAA',
    textDisabled: '#555555',

    power: '#C62828',
    powerLight: '#EF5350',
    apps: '#1565C0',
    appsLight: '#42A5F5',
    volume: '#2E7D32',
    volumeLight: '#66BB6A',
    media: '#E65100',
    mediaLight: '#FFA726',
    server: '#4A148C',
    serverLight: '#AB47BC',

    success: '#4CAF50',
    error: '#F44336',
    warning: '#FF9800',
    info: '#2196F3',

    statusConnected: '#4CAF50',
    statusDisconnected: '#F44336',

    scanButton: '#1565C0',
    reloadButton: '#607D8B',
    saveButton: '#2E7D32',
    stopServer: '#B71C1C',

    cardBackground: '#1E1E1E',
    cardBorder: '#333333',
    inputBackground: '#2C2C2C',
    inputBorder: '#444444',
    inputText: '#FFFFFF',
    placeholder: '#666666',
  },
  light: {
    background: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceVariant: '#EEEEEE',
    border: '#DDDDDD',
    text: '#111111',
    textSecondary: '#555555',
    textDisabled: '#AAAAAA',

    power: '#D32F2F',
    powerLight: '#EF9A9A',
    apps: '#1976D2',
    appsLight: '#90CAF9',
    volume: '#388E3C',
    volumeLight: '#A5D6A7',
    media: '#F57C00',
    mediaLight: '#FFCC80',
    server: '#6A1B9A',
    serverLight: '#CE93D8',

    success: '#388E3C',
    error: '#D32F2F',
    warning: '#F57C00',
    info: '#1976D2',

    statusConnected: '#388E3C',
    statusDisconnected: '#D32F2F',

    scanButton: '#1976D2',
    reloadButton: '#546E7A',
    saveButton: '#388E3C',
    stopServer: '#C62828',

    cardBackground: '#FFFFFF',
    cardBorder: '#DDDDDD',
    inputBackground: '#F5F5F5',
    inputBorder: '#CCCCCC',
    inputText: '#111111',
    placeholder: '#999999',
  },
} as const;

export type ThemeColors = typeof colors.dark;
