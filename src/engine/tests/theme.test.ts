import { describe, it, expect } from 'vitest';
import {
  resolveColor,
  resolveSize,
  buildSizeMap,
  deriveTextColor,
  defaultSizeMap,
} from '../theme';
import type { ColorPalette, SizeMap } from '../types';

const PALETTE: ColorPalette = {
  yellow: '#f5e642',
  charcoal: '#2b2b2b',
  white: '#ffffff',
  black: '#000000',
};

// ---------------------------------------------------------------------------
// resolveColor
// ---------------------------------------------------------------------------

describe('resolveColor', () => {
  it('resolves a palette key to its hex value', () => {
    expect(resolveColor('yellow', PALETTE)).toBe('#f5e642');
    expect(resolveColor('charcoal', PALETTE)).toBe('#2b2b2b');
  });

  it('passes a raw hex value through when not in the palette', () => {
    expect(resolveColor('#aabbcc', PALETTE)).toBe('#aabbcc');
  });

  it('passes a raw CSS color through when not in the palette', () => {
    expect(resolveColor('rgba(0,0,0,0.5)', PALETTE)).toBe('rgba(0,0,0,0.5)');
  });

  it('passes the value through unchanged when palette is undefined', () => {
    expect(resolveColor('#123456', undefined)).toBe('#123456');
    expect(resolveColor('yellow', undefined)).toBe('yellow');
  });

  it('passes the value through when palette is empty', () => {
    expect(resolveColor('yellow', {})).toBe('yellow');
  });
});

// ---------------------------------------------------------------------------
// resolveSize
// ---------------------------------------------------------------------------

describe('resolveSize', () => {
  it('resolves each named token to a clamp() CSS value', () => {
    const tokens = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const;
    tokens.forEach((token) => {
      const result = resolveSize(token, defaultSizeMap);
      expect(result).toMatch(/^clamp\(/);
    });
  });

  it('returns the md default when size is undefined', () => {
    expect(resolveSize(undefined, defaultSizeMap)).toBe(defaultSizeMap.md);
  });

  it('passes a raw px value through when it is not a token', () => {
    expect(resolveSize('24px', defaultSizeMap)).toBe('24px');
  });

  it('passes a raw rem value through when it is not a token', () => {
    expect(resolveSize('1.5rem', defaultSizeMap)).toBe('1.5rem');
  });

  it('uses overridden values from a custom size map', () => {
    const custom: SizeMap = { ...defaultSizeMap, md: '2rem' };
    expect(resolveSize('md', custom)).toBe('2rem');
  });
});

// ---------------------------------------------------------------------------
// buildSizeMap
// ---------------------------------------------------------------------------

describe('buildSizeMap', () => {
  it('returns the default size map when no overrides are provided', () => {
    expect(buildSizeMap()).toEqual(defaultSizeMap);
    expect(buildSizeMap(undefined)).toEqual(defaultSizeMap);
  });

  it('merges overrides on top of defaults', () => {
    const result = buildSizeMap({ md: '2rem', xl: '4rem' });
    expect(result.md).toBe('2rem');
    expect(result.xl).toBe('4rem');
    // Unoverridden tokens remain at default
    expect(result.sm).toBe(defaultSizeMap.sm);
    expect(result['3xl']).toBe(defaultSizeMap['3xl']);
  });

  it('does not mutate the default size map', () => {
    const before = { ...defaultSizeMap };
    buildSizeMap({ md: '999rem' });
    expect(defaultSizeMap).toEqual(before);
  });
});

// ---------------------------------------------------------------------------
// deriveTextColor
// ---------------------------------------------------------------------------

describe('deriveTextColor', () => {
  it('returns dark text for a light background', () => {
    expect(deriveTextColor('#ffffff')).toBe('#333333'); // pure white
    expect(deriveTextColor('#f5e642')).toBe('#333333'); // bright yellow
  });

  it('returns light text for a dark background', () => {
    expect(deriveTextColor('#000000')).toBe('#ffffff'); // pure black
    expect(deriveTextColor('#2b2b2b')).toBe('#ffffff'); // dark charcoal
  });

  it('handles mid-luminance boundaries consistently', () => {
    // Exactly 50% luminance (0.5) → dark text (luminance > 0.5 is the condition)
    // Pure grey #808080: (0.299×128 + 0.587×128 + 0.114×128) / 255 ≈ 0.502 → dark
    expect(deriveTextColor('#808080')).toBe('#333333');
  });

  it('falls back to dark text for non-hex color formats', () => {
    expect(deriveTextColor('rgba(0,0,0,1)')).toBe('#333333');
    expect(deriveTextColor('black')).toBe('#333333');
    expect(deriveTextColor('white')).toBe('#333333');
  });

  it('handles a 6-digit hex without leading #', () => {
    // The function strips '#' before parsing, so bare hex also works
    expect(deriveTextColor('ffffff')).toBe('#333333');
    expect(deriveTextColor('000000')).toBe('#ffffff');
  });
});
