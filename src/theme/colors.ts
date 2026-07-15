export const colors = {
  dark: {
    background: '#0A0E12',
    surface: '#131920',
    surfaceVariant: '#1C232C',
    border: '#252D38',
    text: '#E8EDF2',
    textSecondary: '#7C8A9A',
    textDisabled: '#4A5563',

    power: '#EF4B5F',
    powerLight: '#FF7E8E',
    apps: '#14B8A6',
    appsLight: '#5EEAD4',
    volume: '#3EA0DA',
    volumeLight: '#7BC5EE',
    media: '#F0994D',
    mediaLight: '#F7BB7F',
    server: '#7C6FE0',
    serverLight: '#A79AF0',

    success: '#14B8A6',
    error: '#EF4B5F',
    warning: '#F0994D',
    info: '#3EA0DA',

    statusConnected: '#14B8A6',
    statusDisconnected: '#EF4B5F',

    scanButton: '#3EA0DA',
    reloadButton: '#465060',
    saveButton: '#14B8A6',
    stopServer: '#BE2E42',

    cardBackground: '#131920',
    cardBorder: '#252D38',
    inputBackground: '#1C232C',
    inputBorder: '#2E3744',
    inputText: '#E8EDF2',
    placeholder: '#4A5563',
  },
  light: {
    background: '#F3F6F8',
    surface: '#FFFFFF',
    surfaceVariant: '#E9EEF2',
    border: '#D8E0E6',
    text: '#0F1720',
    textSecondary: '#5A6B78',
    textDisabled: '#9FADB8',

    power: '#DC2F45',
    powerLight: '#F28A97',
    apps: '#0F9C8C',
    appsLight: '#5DD9C7',
    volume: '#2381BC',
    volumeLight: '#7FBEE0',
    media: '#D97C1F',
    mediaLight: '#F0B36A',
    server: '#6552CC',
    serverLight: '#A597EA',

    success: '#0F9C8C',
    error: '#DC2F45',
    warning: '#D97C1F',
    info: '#2381BC',

    statusConnected: '#0F9C8C',
    statusDisconnected: '#DC2F45',

    scanButton: '#2381BC',
    reloadButton: '#71828F',
    saveButton: '#0F9C8C',
    stopServer: '#B0243A',

    cardBackground: '#FFFFFF',
    cardBorder: '#D8E0E6',
    inputBackground: '#F3F6F8',
    inputBorder: '#C7D1D9',
    inputText: '#0F1720',
    placeholder: '#93A2AF',
  },
} as const;

export type ThemeColors = typeof colors.dark;