export const colors = {
  dark: {
    background: '#12151C',
    surface: '#1A1E27',
    surfaceVariant: '#232836',
    border: '#2A2F3A',
    text: '#EDEFF3',
    textSecondary: '#8A93A6',
    textDisabled: '#565E70',

    power: '#C9483D',
    powerLight: '#FF6B5E',
    apps: '#1FAF9B',
    appsLight: '#2FD9C4',
    volume: '#1FAF9B',
    volumeLight: '#2FD9C4',
    media: '#C9820F',
    mediaLight: '#F5A93F',
    server: '#5B4FC4',
    serverLight: '#8B7CF6',

    success: '#2FD9C4',
    error: '#FF6B5E',
    warning: '#F5A93F',
    info: '#4FA3E0',

    statusConnected: '#2FD9C4',
    statusDisconnected: '#FF6B5E',

    scanButton: '#1FAF9B',
    reloadButton: '#4B5566',
    saveButton: '#1FAF9B',
    stopServer: '#C9483D',

    cardBackground: '#1A1E27',
    cardBorder: '#2A2F3A',
    inputBackground: '#232836',
    inputBorder: '#333B4A',
    inputText: '#EDEFF3',
    placeholder: '#565E70',
  },
  light: {
    background: '#F4F5F8',
    surface: '#FFFFFF',
    surfaceVariant: '#EEF0F4',
    border: '#DDE1E8',
    text: '#171A21',
    textSecondary: '#6B7280',
    textDisabled: '#A1A8B5',

    power: '#E5493C',
    powerLight: '#F2837A',
    apps: '#12A893',
    appsLight: '#4FD9C4',
    volume: '#12A893',
    volumeLight: '#4FD9C4',
    media: '#C9820F',
    mediaLight: '#E8A94A',
    server: '#6D5BD0',
    serverLight: '#9C8FE8',

    success: '#12A893',
    error: '#E5493C',
    warning: '#C9820F',
    info: '#2A7FC9',

    statusConnected: '#12A893',
    statusDisconnected: '#E5493C',

    scanButton: '#12A893',
    reloadButton: '#748097',
    saveButton: '#12A893',
    stopServer: '#C9382C',

    cardBackground: '#FFFFFF',
    cardBorder: '#DDE1E8',
    inputBackground: '#F4F5F8',
    inputBorder: '#CDD2DB',
    inputText: '#171A21',
    placeholder: '#9AA1AD',
  },
} as const;

export type ThemeColors = typeof colors.dark;