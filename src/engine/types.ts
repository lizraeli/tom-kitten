import type { CSSFontSize, CSSFontWeight } from '../types/css';

export type FontSize =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | CSSFontSize;

// A single line of validated HTML
export type TextLine = string;

export type TextBlock = {
  lines: TextLine[];
  size?: FontSize;
  weight?: CSSFontWeight;
  style?: 'normal' | 'italic';
  uppercase?: boolean;
  // When true, lines in this block never wrap to multiple visual rows.
  // The renderer's fit-pass will shrink the font-size to keep the line
  // within the viewport instead.
  nowrap?: boolean;
  // When true, lines are scaled UP to fill the container width (slabtext effect).
  // Best combined with nowrap so shrink and fill both apply.
  fill?: boolean;
};

export type MediaType = 'video' | 'image' | 'svg';
export type MediaRole = 'background' | 'overlay';

export type Media = {
  src: string;
  type: MediaType;
  role: MediaRole;
};

export type Transition = 'replace' | 'append';
export type AppendTarget = 'new-block' | 'last-block';
export type TextAlign = 'left' | 'center' | 'center-left';
export type VerticalAlign = 'top' | 'center' | 'top-center';
/**
 * Controls the width of the text container within the viewport.
 *   'block'     — prose block (~75vw mobile, ~50vw desktop), centered on screen.
 *   'eye-block' — narrower block (~70vw mobile, ~45vw desktop), centered on screen.
 * When omitted the text container fills the full available width.
 */
export type ContentLayout = 'block' | 'eye-block';

export type Beat = {
  id: number;
  text: TextBlock[];
  background: string; // resolved against palette, then as raw CSS color
  color?: string; // text color; derived from background by default if omitted
  contentLayout?: ContentLayout;
  /** Space-separated CSS classes for book-specific visual effects on #app. */
  className?: string;
  textAlign?: TextAlign;
  verticalAlign?: VerticalAlign;
  transition: Transition;
  appendTo?: AppendTarget; // only relevant when transition is 'append'; defaults to 'new-block'
  media?: Media;
};

export type SizeMap = Record<
  'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl',
  CSSFontSize
>;

export type ColorPalette = Record<string, string>;

/**
 * An optional title/cover screen shown before the first beat.
 *
 * `content` is html injected into a dedicated `.opening`
 * element. Include a `<button class="start-btn">` (see the `startButton`
 * helper) somewhere in it to advance into the book.
 */
export type OpeningScreen = {
  content: string;
  /** Palette key or CSS color for the opening background. */
  background?: string;
  /** Palette key or CSS color for the opening text. Derived from background if omitted. */
  color?: string;
};

export type Book = {
  id: string;
  title: string;
  author: string;
  attribution?: string;
  allowRestart?: boolean; // defaults to true
  palette?: ColorPalette;
  sizeMap?: Partial<SizeMap>;
  opening?: OpeningScreen;
  beats: Beat[];
};

export type RenderState = {
  previousBlockCount: number;
  /**
   * Font sizes computed by text-fit for the last rendered block.
   *
   * When the next beat uses `transition: 'append'` + `appendTo: 'last-block'`
   * (grow text in place, e.g. "loving" → "loving something"), these sizes are
   * applied to the replacement block so the text doesn't jump in size.
   */
  lastBlockLineFontSizes: string[];
};
