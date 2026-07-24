import type { Book, TextBlock, Beat } from './types';

/**
 * Growth sequences are beats where text grows in place via append/last-block,
 * e.g. "loving" → "loving something". The seed beat must be sized for the
 * final phrase so the word doesn't shrink or jump on the next click.
 */

/** True when the next beat continues this block via append/last-block. */
export function isGrowthSeed(book: Book, beatIndex: number): boolean {
  return getGrowthTerminalBlock(book, beatIndex) !== null;
}

/** True when the next beat adds blocks via append/new-block. */
export function isBlockAppendSeed(book: Book, beatIndex: number): boolean {
  const next = book.beats[beatIndex + 1];
  if (!next || next.transition !== 'append') return false;
  return (next.appendTo ?? 'new-block') === 'new-block';
}

/** Index of the last beat in a consecutive append/new-block chain. */
export function getBlockAppendTerminalIndex(
  book: Book,
  beatIndex: number,
): number | null {
  if (!isBlockAppendSeed(book, beatIndex)) return null;

  let terminal = beatIndex + 1;
  for (let j = beatIndex + 2; j < book.beats.length; j++) {
    const beat = book.beats[j];
    if (
      beat.transition !== 'append' ||
      (beat.appendTo ?? 'new-block') !== 'new-block'
    ) {
      break;
    }
    terminal = j;
  }
  return terminal;
}

/** Full text array from the terminal beat of a block-append chain. */
export function getBlockAppendTerminalText(
  book: Book,
  beatIndex: number,
): TextBlock[] | null {
  const terminalIndex = getBlockAppendTerminalIndex(book, beatIndex);
  if (terminalIndex === null) return null;
  return book.beats[terminalIndex].text;
}

/** Replace beat that starts the append/new-block chain containing beatIndex. */
export function getBlockAppendAnchorIndex(
  book: Book,
  beatIndex: number,
): number | null {
  const beat = book.beats[beatIndex];
  if (beat.transition !== 'append') return null;
  if ((beat.appendTo ?? 'new-block') !== 'new-block') return null;

  let anchor = beatIndex;
  while (
    anchor > 0 &&
    book.beats[anchor].transition === 'append' &&
    (book.beats[anchor].appendTo ?? 'new-block') === 'new-block'
  ) {
    anchor--;
  }

  if (book.beats[anchor].transition !== 'replace') return null;
  if (!isBlockAppendSeed(book, anchor)) return null;
  return anchor;
}

export function isCenterVertical(beat: Beat): boolean {
  return (beat.verticalAlign ?? 'center') === 'center';
}

/**
 * When true, the renderer pre-renders all terminal blocks on the seed beat
 * (hidden via visibility) so vertically centered text doesn't shift upward
 * as new blocks are revealed.
 */
export function usesCenterBlockReveal(book: Book, beatIndex: number): boolean {
  const beat = book.beats[beatIndex];
  if (beat.transition === 'replace') {
    return isBlockAppendSeed(book, beatIndex) && isCenterVertical(beat);
  }

  const anchor = getBlockAppendAnchorIndex(book, beatIndex);
  if (anchor === null) return false;
  return isCenterVertical(book.beats[anchor]);
}

/** The final TextBlock in a growth sequence starting at beatIndex. */
export function getGrowthTerminalBlock(
  book: Book,
  beatIndex: number,
): TextBlock | null {
  const next = book.beats[beatIndex + 1];
  if (!next || next.transition !== 'append' || next.appendTo !== 'last-block') {
    return null;
  }

  let terminal = next.text[next.text.length - 1];
  for (let j = beatIndex + 2; j < book.beats.length; j++) {
    const beat = book.beats[j];
    if (beat.transition !== 'append' || beat.appendTo !== 'last-block') {
      break;
    }
    terminal = beat.text[beat.text.length - 1];
  }
  return terminal;
}

/**
 * For a growth seed beat, map each line element to the terminal text it should
 * be measured against (wider than what's currently displayed).
 */
export function buildGrowthMeasureMap(
  book: Book,
  beatIndex: number,
  textContainer: HTMLElement,
): Map<HTMLElement, string> | undefined {
  const terminal = getGrowthTerminalBlock(book, beatIndex);
  if (!terminal) {
    return undefined;
  }

  const blocks = textContainer.querySelectorAll('.beat-block');
  const growingBlock = blocks[blocks.length - 1];
  if (!growingBlock) {
    return undefined;
  }

  const lineEls = growingBlock.querySelectorAll<HTMLElement>('.beat-line');
  const map = new Map<HTMLElement, string>();

  lineEls.forEach((lineEl, i) => {
    if (terminal.lines[i]) {
      map.set(lineEl, terminal.lines[i]);
    } else if (lineEls.length === 1) {
      const longest = terminal.lines.reduce((a, b) =>
        a.length >= b.length ? a : b,
      );
      map.set(lineEl, longest);
    }
  });

  return map.size > 0 ? map : undefined;
}
