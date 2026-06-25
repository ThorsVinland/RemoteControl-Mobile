export const shadows = {
  small: {
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.18,
      shadowRadius: 1.0,
    },
    android: {
      elevation: 2,
    },
  },
  medium: {
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    android: {
      elevation: 5,
    },
  },
  large: {
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.34,
      shadowRadius: 6.27,
    },
    android: {
      elevation: 10,
    },
  },
} as const;

export type ShadowsType = typeof shadows;
export type ShadowsKey = keyof ShadowsType;
export type ShadowStyle = typeof shadows.small.ios | typeof shadows.small.android;
export type ShadowPreset = typeof shadows.small;
