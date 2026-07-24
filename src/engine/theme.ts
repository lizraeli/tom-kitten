import type { ColorPalette, SizeMap, FontSize } from './types';

// Each token is clamp(min, ideal-vw, max). The vw ideal scales with viewport
// width so body text grows on large screens; min/max bound phone and 4K.
// The fit pass may shrink individual nowrap lines further if they overflow.
export const defaultSizeMap: SizeMap = {
  xs: 'clamp(0.9rem, 1.2vw, 0.9rem)',
  sm: 'clamp(1rem, 1.8vw, 1.2rem)',
  md: 'clamp(1.25rem, 3.5vw, 2.25rem)',
  lg: 'clamp(1.6rem, 4vw, 3rem)',
  xl: 'clamp(2.4rem, 6vw, 5rem)',
  '2xl': 'clamp(3.5rem, 10vw, 8rem)',
  '3xl': 'clamp(5rem, 14vw, 11rem)',
};

export function resolveColor(color: string, palette?: ColorPalette): string {
  if (palette && color in palette) {
    return palette[color];
  }

  return color;
}

// Resolve a FontSize token to a CSS value
export function resolveSize(
  size: FontSize | undefined,
  sizeMap: SizeMap,
): string {
  if (!size) {
    return sizeMap['md'];
  }

  if (size in sizeMap) {
    return sizeMap[size as keyof SizeMap];
  }

  return size; // raw px or rem value passes through
}

// Merge book-level sizeMap overrides with engine defaults
export function buildSizeMap(overrides?: Partial<SizeMap>): SizeMap {
  return { ...defaultSizeMap, ...overrides };
}

// Derive a text color from a background color when not explicitly set.
// Simple luminance check: dark background → white text, light background → dark text.
export function deriveTextColor(resolvedBg: string): string {
  // Try to parse hex
  const hex = resolvedBg.replace('#', '');
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#333333' : '#ffffff';
  }
  // Fallback for named colors or other formats
  return '#333333';
}
