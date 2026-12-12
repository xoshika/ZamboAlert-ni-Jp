// src/theme/fontScale.ts
//
// Text size setting for the citizen and rescuer apps (Settings → Display → Text size).
// Pure helpers only (no expo / react-native imports) so `npm test` can load it.

export type FontScaleOptionId = 'small' | 'default' | 'large' | 'xlarge';

export type FontScaleOption = {
  id: FontScaleOptionId;
  label: string;
  multiplier: number;
};

export const FONT_SCALE_OPTIONS: readonly FontScaleOption[] = [
  { id: 'small', label: 'Small', multiplier: 0.9 },
  { id: 'default', label: 'Default', multiplier: 1 },
  { id: 'large', label: 'Large', multiplier: 1.15 },
  { id: 'xlarge', label: 'Extra large', multiplier: 1.3 },
];

export const DEFAULT_FONT_SCALE_OPTION: FontScaleOptionId = 'default';

/** expo-secure-store key holding the chosen option id (per device). */
export const FONT_SCALE_STORAGE_KEY = 'zamboalert_font_scale';

/** The stored option id, or 'default' when absent or unknown. */
export function parseFontScaleOption(raw: unknown): FontScaleOptionId {
  const found = FONT_SCALE_OPTIONS.find((o) => o.id === raw);
  return found ? found.id : DEFAULT_FONT_SCALE_OPTION;
}

/** The multiplier for an option id (1 for anything unknown). */
export function fontScaleFor(id: unknown): number {
  const found = FONT_SCALE_OPTIONS.find((o) => o.id === id);
  return found ? found.multiplier : 1;
}

/**
 * A font size (or line height) at the given scale, rounded to whole pixels.
 * At scale 1 the size is returned as is, so the Default setting keeps the
 * existing half-pixel sizes (e.g. 11.5) exactly.
 */
export function scaleFont(size: number, scale: number): number {
  if (scale === 1) return size;
  return Math.round(size * scale);
}

type ScaledToken<T> = {
  [P in keyof T]: P extends 'fontSize' | 'lineHeight' ? number : T[P];
};

export type ScaledTypography<T> = { [K in keyof T]: ScaledToken<T[K]> };

/** Copies typography tokens with every fontSize and lineHeight scaled. */
export function scaleTypography<T extends Record<string, object>>(
  tokens: T,
  scale: number,
): ScaledTypography<T> {
  const out: Record<string, object> = {};
  for (const key of Object.keys(tokens)) {
    const token = { ...(tokens[key] as Record<string, unknown>) };
    if (typeof token.fontSize === 'number') token.fontSize = scaleFont(token.fontSize, scale);
    if (typeof token.lineHeight === 'number') token.lineHeight = scaleFont(token.lineHeight, scale);
    out[key] = token;
  }
  return out as ScaledTypography<T>;
}
