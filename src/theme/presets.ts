export interface ThemeColorSet {
  background: string;
  surface: string;
  surfaceVariant: string;
  border: string;
  text: string;
  textSecondary: string;
  textDisabled: string;

  power: string;
  powerLight: string;
  apps: string;
  appsLight: string;
  volume: string;
  volumeLight: string;
  media: string;
  mediaLight: string;
  server: string;
  serverLight: string;

  success: string;
  error: string;
  warning: string;
  info: string;

  statusConnected: string;
  statusDisconnected: string;

  scanButton: string;
  reloadButton: string;
  saveButton: string;
  stopServer: string;

  cardBackground: string;
  cardBorder: string;
  inputBackground: string;
  inputBorder: string;
  inputText: string;
  placeholder: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  colors: {
    dark: ThemeColorSet;
    light: ThemeColorSet;
  };
}

// ============================================================
// ============================================================
const original: ThemePreset = {
  id: 'original',
  name: 'Classic',
  description: 'The default look of the app — bold primary colors per section.',
  colors: {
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
  },
};

// ============================================================
// ============================================================
const deepIndigo: ThemePreset = {
  id: 'deep_indigo',
  name: 'Deep Indigo',
  description: 'Calm, professional dark blue-violet tones.',
  colors: {
    dark: {
      background: '#0F1117',
      surface: '#181B24',
      surfaceVariant: '#22262F',
      border: '#2C303B',
      text: '#F0F1F5',
      textSecondary: '#9297A6',
      textDisabled: '#565B68',

      power: '#E23744',
      powerLight: '#FF6B76',
      apps: '#6366F1',
      appsLight: '#8B8EF7',
      volume: '#22C55E',
      volumeLight: '#4ADE80',
      media: '#F59E0B',
      mediaLight: '#FBBF24',
      server: '#A855F7',
      serverLight: '#C084FC',

      success: '#22C55E',
      error: '#EF4444',
      warning: '#F59E0B',
      info: '#38BDF8',

      statusConnected: '#22C55E',
      statusDisconnected: '#EF4444',

      scanButton: '#6366F1',
      reloadButton: '#4B5061',
      saveButton: '#22C55E',
      stopServer: '#B91C1C',

      cardBackground: '#181B24',
      cardBorder: '#2C303B',
      inputBackground: '#22262F',
      inputBorder: '#343945',
      inputText: '#F0F1F5',
      placeholder: '#565B68',
    },
    light: {
      background: '#F6F7FB',
      surface: '#FFFFFF',
      surfaceVariant: '#EDEFF6',
      border: '#DCDFE8',
      text: '#12141B',
      textSecondary: '#5C6270',
      textDisabled: '#A4A9B5',

      power: '#DC2626',
      powerLight: '#F87171',
      apps: '#4F46E5',
      appsLight: '#818CF8',
      volume: '#16A34A',
      volumeLight: '#4ADE80',
      media: '#D97706',
      mediaLight: '#FBBF24',
      server: '#9333EA',
      serverLight: '#C084FC',

      success: '#16A34A',
      error: '#DC2626',
      warning: '#D97706',
      info: '#0284C7',

      statusConnected: '#16A34A',
      statusDisconnected: '#DC2626',

      scanButton: '#4F46E5',
      reloadButton: '#6B7280',
      saveButton: '#16A34A',
      stopServer: '#B91C1C',

      cardBackground: '#FFFFFF',
      cardBorder: '#DCDFE8',
      inputBackground: '#F6F7FB',
      inputBorder: '#CBCFDA',
      inputText: '#12141B',
      placeholder: '#9CA1AD',
    },
  },
};

// ============================================================
// ============================================================
const warmSlate: ThemePreset = {
  id: 'warm_slate',
  name: 'Warm Slate',
  description: 'Warm neutral grays with amber accents, calm tech feel.',
  colors: {
    dark: {
      background: '#141312',
      surface: '#1D1B19',
      surfaceVariant: '#282521',
      border: '#332F29',
      text: '#F2EFEA',
      textSecondary: '#A39C8E',
      textDisabled: '#5C574D',

      power: '#D4453A',
      powerLight: '#FF7A6E',
      apps: '#3D8FDB',
      appsLight: '#6FB3F0',
      volume: '#5FA36B',
      volumeLight: '#84C98F',
      media: '#DB8A2E',
      mediaLight: '#F0AC5A',
      server: '#8A6FD1',
      serverLight: '#AE97EA',

      success: '#5FA36B',
      error: '#FF7A6E',
      warning: '#F0AC5A',
      info: '#6FB3F0',

      statusConnected: '#5FA36B',
      statusDisconnected: '#FF7A6E',

      scanButton: '#3D8FDB',
      reloadButton: '#544E44',
      saveButton: '#5FA36B',
      stopServer: '#A6382F',

      cardBackground: '#1D1B19',
      cardBorder: '#332F29',
      inputBackground: '#282521',
      inputBorder: '#3D3830',
      inputText: '#F2EFEA',
      placeholder: '#5C574D',
    },
    light: {
      background: '#FAF8F5',
      surface: '#FFFFFF',
      surfaceVariant: '#F0ECE5',
      border: '#E2DCD1',
      text: '#1E1B16',
      textSecondary: '#75695A',
      textDisabled: '#B0A796',

      power: '#C13B2F',
      powerLight: '#E8837A',
      apps: '#2472B8',
      appsLight: '#7FB3E0',
      volume: '#3F7D4B',
      volumeLight: '#8CC498',
      media: '#B96F1E',
      mediaLight: '#E6A85C',
      server: '#6F55B5',
      serverLight: '#AB93E0',

      success: '#3F7D4B',
      error: '#C13B2F',
      warning: '#B96F1E',
      info: '#2472B8',

      statusConnected: '#3F7D4B',
      statusDisconnected: '#C13B2F',

      scanButton: '#2472B8',
      reloadButton: '#8A7F6E',
      saveButton: '#3F7D4B',
      stopServer: '#A02E23',

      cardBackground: '#FFFFFF',
      cardBorder: '#E2DCD1',
      inputBackground: '#FAF8F5',
      inputBorder: '#D6CDBD',
      inputText: '#1E1B16',
      placeholder: '#A79C89',
    },
  },
};

// ============================================================
// ============================================================
const midnightTeal: ThemePreset = {
  id: 'midnight_teal',
  name: 'Midnight Teal',
  description: 'Deep navy background with teal accents, modern and clean.',
  colors: {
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
  },
};

// ============================================================
// ============================================================
const ember: ThemePreset = {
  id: 'ember',
  name: 'Ember',
  description: 'Bold warm red-orange palette, energetic feel.',
  colors: {
    dark: {
      background: '#141110',
      surface: '#1E1917',
      surfaceVariant: '#2A2320',
      border: '#362D28',
      text: '#F5EEE9',
      textSecondary: '#A69488',
      textDisabled: '#5E5249',

      power: '#E5433A',
      powerLight: '#FF7A6C',
      apps: '#E8823D',
      appsLight: '#F5A85F',
      volume: '#D9A441',
      volumeLight: '#F0C56A',
      media: '#E5433A',
      mediaLight: '#FF7A6C',
      server: '#C2542E',
      serverLight: '#E8804F',

      success: '#5FA36B',
      error: '#FF5E51',
      warning: '#F0C56A',
      info: '#4F9BC7',

      statusConnected: '#5FA36B',
      statusDisconnected: '#FF5E51',

      scanButton: '#E8823D',
      reloadButton: '#59504A',
      saveButton: '#5FA36B',
      stopServer: '#B32E26',

      cardBackground: '#1E1917',
      cardBorder: '#362D28',
      inputBackground: '#2A2320',
      inputBorder: '#3F352E',
      inputText: '#F5EEE9',
      placeholder: '#5E5249',
    },
    light: {
      background: '#FBF7F4',
      surface: '#FFFFFF',
      surfaceVariant: '#F3EBE4',
      border: '#E6D9CD',
      text: '#221A15',
      textSecondary: '#7A6A5C',
      textDisabled: '#B7A796',

      power: '#D1382F',
      powerLight: '#EF897F',
      apps: '#D5731F',
      appsLight: '#EEAA6C',
      volume: '#B8873A',
      volumeLight: '#E0BC7C',
      media: '#D1382F',
      mediaLight: '#EF897F',
      server: '#AC4526',
      serverLight: '#D8865E',

      success: '#3F7D4B',
      error: '#D1382F',
      warning: '#B8873A',
      info: '#2A7FA8',

      statusConnected: '#3F7D4B',
      statusDisconnected: '#D1382F',

      scanButton: '#D5731F',
      reloadButton: '#8C7C6A',
      saveButton: '#3F7D4B',
      stopServer: '#A62A22',

      cardBackground: '#FFFFFF',
      cardBorder: '#E6D9CD',
      inputBackground: '#FBF7F4',
      inputBorder: '#D9C9B8',
      inputText: '#221A15',
      placeholder: '#A99887',
    },
  },
};

// ============================================================
// ============================================================
const crimson: ThemePreset = {
  id: 'crimson',
  name: 'Crimson',
  description: 'Red as the dominant tone, distinguished by shade per section.',
  colors: {
    dark: {
      background: '#120E0F',
      surface: '#1C1517',
      surfaceVariant: '#281D20',
      border: '#35262A',
      text: '#F5EAEC',
      textSecondary: '#A38A8F',
      textDisabled: '#5C4A4E',

      power: '#E6293F',
      powerLight: '#FF6376',
      apps: '#C43A4A',
      appsLight: '#E86C7A',
      volume: '#9C4550',
      volumeLight: '#C97984',
      media: '#D94438',
      mediaLight: '#F27C6C',
      server: '#7A3140',
      serverLight: '#A85A6A',

      success: '#4E9B63',
      error: '#FF4757',
      warning: '#E0A542',
      info: '#5B8FBD',

      statusConnected: '#4E9B63',
      statusDisconnected: '#FF4757',

      scanButton: '#C43A4A',
      reloadButton: '#5A4B4D',
      saveButton: '#4E9B63',
      stopServer: '#B01F30',

      cardBackground: '#1C1517',
      cardBorder: '#35262A',
      inputBackground: '#281D20',
      inputBorder: '#3F2E32',
      inputText: '#F5EAEC',
      placeholder: '#5C4A4E',
    },
    light: {
      background: '#FBF4F4',
      surface: '#FFFFFF',
      surfaceVariant: '#F4E7E8',
      border: '#E8D3D5',
      text: '#241315',
      textSecondary: '#7D5D61',
      textDisabled: '#B99B9E',

      power: '#D01E35',
      powerLight: '#F0808F',
      apps: '#B23346',
      appsLight: '#DD8894',
      volume: '#8A3E48',
      volumeLight: '#C0838B',
      media: '#C93A2F',
      mediaLight: '#E88E82',
      server: '#6E2C39',
      serverLight: '#A56672',

      success: '#3F8552',
      error: '#D01E35',
      warning: '#C08A2E',
      info: '#3E76A8',

      statusConnected: '#3F8552',
      statusDisconnected: '#D01E35',

      scanButton: '#B23346',
      reloadButton: '#8A6F72',
      saveButton: '#3F8552',
      stopServer: '#A61627',

      cardBackground: '#FFFFFF',
      cardBorder: '#E8D3D5',
      inputBackground: '#FBF4F4',
      inputBorder: '#DCC0C2',
      inputText: '#241315',
      placeholder: '#AD9093',
    },
  },
};

// ============================================================
// ============================================================
const graphiteCyan: ThemePreset = {
  id: 'graphite_cyan',
  name: 'Graphite Cyan',
  description: 'Sharp technical look, dark graphite with electric cyan accents.',
  colors: {
    dark: {
      background: '#0D0F12',
      surface: '#16191E',
      surfaceVariant: '#1F232A',
      border: '#2A2F38',
      text: '#EDF0F3',
      textSecondary: '#8B93A0',
      textDisabled: '#4E5560',

      power: '#F2495C',
      powerLight: '#FF8091',
      apps: '#00D4C8',
      appsLight: '#5CEEE3',
      volume: '#5B8DEF',
      volumeLight: '#8FB2F5',
      media: '#FFA53E',
      mediaLight: '#FFC475',
      server: '#9D6FE0',
      serverLight: '#C1A0F0',

      success: '#00D4C8',
      error: '#F2495C',
      warning: '#FFA53E',
      info: '#5B8DEF',

      statusConnected: '#00D4C8',
      statusDisconnected: '#F2495C',

      scanButton: '#00D4C8',
      reloadButton: '#454B56',
      saveButton: '#00D4C8',
      stopServer: '#C7273A',

      cardBackground: '#16191E',
      cardBorder: '#2A2F38',
      inputBackground: '#1F232A',
      inputBorder: '#333A44',
      inputText: '#EDF0F3',
      placeholder: '#4E5560',
    },
    light: {
      background: '#F5F7F9',
      surface: '#FFFFFF',
      surfaceVariant: '#EAEDF1',
      border: '#DBE0E6',
      text: '#10131A',
      textSecondary: '#586270',
      textDisabled: '#9CA4B0',

      power: '#DC2C40',
      powerLight: '#F2818E',
      apps: '#009488',
      appsLight: '#5FCFC4',
      volume: '#3A6FD8',
      volumeLight: '#8AAEED',
      media: '#DB841C',
      mediaLight: '#F0B564',
      server: '#7A4FCF',
      serverLight: '#B196E8',

      success: '#009488',
      error: '#DC2C40',
      warning: '#DB841C',
      info: '#3A6FD8',

      statusConnected: '#009488',
      statusDisconnected: '#DC2C40',

      scanButton: '#009488',
      reloadButton: '#707B89',
      saveButton: '#009488',
      stopServer: '#B0212F',

      cardBackground: '#FFFFFF',
      cardBorder: '#DBE0E6',
      inputBackground: '#F5F7F9',
      inputBorder: '#CAD0D8',
      inputText: '#10131A',
      placeholder: '#98A0AC',
    },
  },
};

// ============================================================
// ============================================================
const amberDust: ThemePreset = {
  id: 'amber_dust',
  name: 'Amber Dust',
  description: 'Muted mustard and olive tones, warm and understated (no bright yellow).',
  colors: {
    dark: {
      background: '#131210',
      surface: '#1D1B17',
      surfaceVariant: '#282521',
      border: '#35312A',
      text: '#F2EEE5',
      textSecondary: '#A79E8A',
      textDisabled: '#5D5648',

      power: '#D65C4A',
      powerLight: '#F08977',
      apps: '#C9A227',
      appsLight: '#E3C158',
      volume: '#8E9B4E',
      volumeLight: '#B4C177',
      media: '#B9832F',
      mediaLight: '#DAAB61',
      server: '#8A7148',
      serverLight: '#B39A6E',

      success: '#8E9B4E',
      error: '#E0665A',
      warning: '#D4A83A',
      info: '#5B8FA8',

      statusConnected: '#8E9B4E',
      statusDisconnected: '#E0665A',

      scanButton: '#C9A227',
      reloadButton: '#524C42',
      saveButton: '#8E9B4E',
      stopServer: '#B0392A',

      cardBackground: '#1D1B17',
      cardBorder: '#35312A',
      inputBackground: '#282521',
      inputBorder: '#3E392F',
      inputText: '#F2EEE5',
      placeholder: '#5D5648',
    },
    light: {
      background: '#FAF8F2',
      surface: '#FFFFFF',
      surfaceVariant: '#F1ECDE',
      border: '#E3DAC4',
      text: '#211E14',
      textSecondary: '#726A54',
      textDisabled: '#AFA98E',

      power: '#C7492F',
      powerLight: '#E68F7D',
      apps: '#A6841E',
      appsLight: '#D2B45E',
      volume: '#707D3B',
      volumeLight: '#A6B478',
      media: '#9C6D22',
      mediaLight: '#CCA05B',
      server: '#6E5A38',
      serverLight: '#A38E68',

      success: '#707D3B',
      error: '#C7492F',
      warning: '#B08926',
      info: '#3F7791',

      statusConnected: '#707D3B',
      statusDisconnected: '#C7492F',

      scanButton: '#A6841E',
      reloadButton: '#867C63',
      saveButton: '#707D3B',
      stopServer: '#A22F20',

      cardBackground: '#FFFFFF',
      cardBorder: '#E3DAC4',
      inputBackground: '#FAF8F2',
      inputBorder: '#D6CBA9',
      inputText: '#211E14',
      placeholder: '#A69A7C',
    },
  },
};

// ============================================================
// ============================================================
const monoAccent: ThemePreset = {
  id: 'mono_accent',
  name: 'Mono Accent',
  description: 'Neutral gray buttons, one accent color used for icons only. Requires using *Light values as icon tint, not button background.',
  colors: {
    dark: {
      background: '#0B0C0E',
      surface: '#161719',
      surfaceVariant: '#1F2023',
      border: '#2A2B2F',
      text: '#EDEDEF',
      textSecondary: '#8B8D93',
      textDisabled: '#4A4B50',

      power: '#3A3C41',
      powerLight: '#F04E4E',
      apps: '#3A3C41',
      appsLight: '#4E8CF0',
      volume: '#3A3C41',
      volumeLight: '#4E8CF0',
      media: '#3A3C41',
      mediaLight: '#4E8CF0',
      server: '#3A3C41',
      serverLight: '#4E8CF0',

      success: '#3DBE72',
      error: '#F04E4E',
      warning: '#E8A93A',
      info: '#4E8CF0',

      statusConnected: '#3DBE72',
      statusDisconnected: '#F04E4E',

      scanButton: '#4E8CF0',
      reloadButton: '#3A3C41',
      saveButton: '#3DBE72',
      stopServer: '#C7333A',

      cardBackground: '#161719',
      cardBorder: '#2A2B2F',
      inputBackground: '#1F2023',
      inputBorder: '#333438',
      inputText: '#EDEDEF',
      placeholder: '#4A4B50',
    },
    light: {
      background: '#F7F7F8',
      surface: '#FFFFFF',
      surfaceVariant: '#EEEEF0',
      border: '#DFE0E3',
      text: '#101113',
      textSecondary: '#616269',
      textDisabled: '#A2A3A9',

      power: '#E9E9EC',
      powerLight: '#DC2E2E',
      apps: '#E9E9EC',
      appsLight: '#2563EB',
      volume: '#E9E9EC',
      volumeLight: '#2563EB',
      media: '#E9E9EC',
      mediaLight: '#2563EB',
      server: '#E9E9EC',
      serverLight: '#2563EB',

      success: '#1C9A54',
      error: '#DC2E2E',
      warning: '#C2841E',
      info: '#2563EB',

      statusConnected: '#1C9A54',
      statusDisconnected: '#DC2E2E',

      scanButton: '#2563EB',
      reloadButton: '#E9E9EC',
      saveButton: '#1C9A54',
      stopServer: '#B5232B',

      cardBackground: '#FFFFFF',
      cardBorder: '#DFE0E3',
      inputBackground: '#F7F7F8',
      inputBorder: '#D2D3D8',
      inputText: '#101113',
      placeholder: '#9CA0A9',
    },
  },
};

// ============================================================
// ============================================================
export const THEME_PRESETS: ThemePreset[] = [
  original,
  deepIndigo,
  warmSlate,
  midnightTeal,
  ember,
  crimson,
  graphiteCyan,
  amberDust,
  monoAccent,
];

export const DEFAULT_PRESET_ID = original.id;

export function getPresetById(id: string): ThemePreset {
  return THEME_PRESETS.find((p) => p.id === id) ?? original;
}