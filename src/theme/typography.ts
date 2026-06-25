export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const },
  h2: { fontSize: 22, fontWeight: '700' as const },
  h3: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodySmall: { fontSize: 13, fontWeight: '400' as const },
  caption: { fontSize: 11, fontWeight: '400' as const },
  button: { fontSize: 14, fontWeight: '600' as const },
  label: { fontSize: 12, fontWeight: '500' as const },
} as const;

export type TypographyType = typeof typography;
export type TypographyKey = keyof TypographyType;
