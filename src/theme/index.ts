import { useColorScheme } from 'react-native';
import { colors } from './colors';
import { typography } from './typography';
import { spacing } from './spacing';
import { shadows } from './shadows';
import { useStore } from '../store';
import { getPresetById } from './presets';

export function useTheme() {
  const mode = useStore((state) => state.mode);
  const activePresetId = useStore((state) => state.activePresetId);
  const systemColorScheme = useColorScheme();

  const isDark = mode === 'system' ? systemColorScheme === 'dark' : mode === 'dark';
  const preset = getPresetById(activePresetId);
  const resolvedColors = isDark ? preset.colors.dark : preset.colors.light;

  return {
    colors: resolvedColors,
    typography,
    spacing,
    shadows,
    isDark,
  };
}
export type Theme = ReturnType<typeof useTheme>;
export { colors } from './colors';
export { typography } from './typography';
export { spacing } from './spacing';
export { shadows } from './shadows';
