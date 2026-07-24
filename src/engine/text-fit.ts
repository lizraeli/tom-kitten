import type { Book } from './types';
import { buildGrowthMeasureMap, isGrowthSeed } from './append-chain';

export type TextFitter = {
  /** Fit text after a normal beat render (replace or append-new-block). */
  fitAfterBeatRender: (beatIndex: number) => void;
  /** Fit text after an in-place growth append (sizes already copied to new lines). */
  fitAfterGrowthAppend: (beatIndex: number) => void;
};

type FitMode = 'normal' | 'growth-seed' | 'growth-append';

/** Read inline or computed font-size from each .beat-line in a block. */
export function getLineFontSizes(block: Element): string[] {
  return Array.from(block.querySelectorAll<HTMLElement>('.beat-line')).map(
    (line) =>
      line.style.fontSize || `${parseFloat(getComputedStyle(line).fontSize)}px`,
  );
}

/** Apply font sizes to each .beat-line in a block (by index). */
export function applyLineFontSizes(block: Element, sizes: string[]): void {
  Array.from(block.querySelectorAll<HTMLElement>('.beat-line')).forEach(
    (line, i) => {
      if (sizes[i]) {
        line.style.fontSize = sizes[i];
      }
    },
  );
}

function measureLineWidth(line: HTMLElement, text?: string): number {
  if (!text) {
    return line.scrollWidth;
  }
  const saved = line.innerHTML;
  line.innerHTML = text;
  const width = line.scrollWidth;
  line.innerHTML = saved;
  return width;
}

function applyFillWordSpacing(line: HTMLElement, available: number): void {
  const wordCount = (line.textContent ?? '').trim().split(/\s+/).length;
  if (wordCount > 1) {
    const residual = available - line.scrollWidth;
    if (Math.abs(residual) < 10) {
      line.style.wordSpacing = `${residual / (wordCount - 1)}px`;
    }
  }
}

function fitLines(
  container: HTMLElement,
  mode: FitMode,
  options?: { beatIndex?: number; book?: Book },
): void {
  const textContainer = container.querySelector<HTMLElement>('.beat-text');
  if (!textContainer) {
    return;
  }

  const main = container.querySelector<HTMLElement>('.beat-main');
  const measureEl = main ?? container;

  // Measure the scroll region's content box (clientWidth includes horizontal
  // padding; .beat-text shrink-wraps its text, so neither alone is the true
  // usable width). Subtracting padding gives the real text area width.
  const cs = getComputedStyle(measureEl);
  const available =
    measureEl.clientWidth -
    parseFloat(cs.paddingLeft) -
    parseFloat(cs.paddingRight);

  if (available <= 0) {
    return;
  }

  const resetFontSize = mode !== 'growth-append';
  const measureMap =
    mode === 'growth-seed' && options?.book && options.beatIndex !== undefined
      ? buildGrowthMeasureMap(options.book, options.beatIndex, textContainer)
      : undefined;

  textContainer.querySelectorAll<HTMLElement>('.beat-line').forEach((line) => {
    const block = line.closest<HTMLElement>('.beat-block');
    const isNowrap = block?.style.whiteSpace === 'nowrap';

    // Wrapping prose uses theme sizing only; shrink/fill apply to nowrap lines.
    if (!isNowrap) {
      return;
    }

    if (resetFontSize) {
      line.style.fontSize = '';
    }

    const isFill = block?.dataset.fill === 'true';

    const measureText = measureMap?.get(line);
    const scrollWidth = measureLineWidth(line, measureText);
    const currentPx = parseFloat(getComputedStyle(line).fontSize);
    if (!currentPx) {
      return;
    }

    if (measureText && isFill) {
      // Growth-seed + fill: scale so the *terminal* text fills the container.
      // scrollWidth already holds the terminal text width (measureText was used above).
      if (scrollWidth > 0) {
        const newPx = currentPx * (available / scrollWidth);
        line.style.fontSize = `${newPx}px`;
      }
      return;
    }

    if (scrollWidth <= available) {
      if (measureText) {
        // Growth-seed (no fill): pin the size so it doesn't bounce on append.
        line.style.fontSize = `${currentPx}px`;
      } else if (isFill) {
        // Fill: scale up to fill the container width.
        const newPx = currentPx * (available / scrollWidth);
        line.style.fontSize = `${newPx}px`;

        // Fine-tune word-spacing to close any sub-pixel residual gap,
        // matching the Mac slabtext behaviour.
        applyFillWordSpacing(line, available);
      }
      return;
    }

    // Line overflows — shrink it.
    const newPx = currentPx * (available / scrollWidth);
    line.style.fontSize = `${newPx}px`;

    // If this is also a fill line, apply word-spacing after shrinking.
    if (isFill) {
      applyFillWordSpacing(line, available);
    }
  });
}

export function createTextFitter(
  container: HTMLElement,
  book: Book,
): TextFitter {
  let lastBeatIndex = 0;

  function refit(beatIndex: number): void {
    if (!container.querySelector('.beat-text')) {
      return;
    }

    const mode: FitMode = isGrowthSeed(book, beatIndex)
      ? 'growth-seed'
      : 'normal';

    fitLines(container, mode, { beatIndex, book });
  }

  function fitAfterBeatRender(beatIndex: number): void {
    lastBeatIndex = beatIndex;
    refit(beatIndex);
  }

  function fitAfterGrowthAppend(beatIndex: number): void {
    lastBeatIndex = beatIndex;
    fitLines(container, 'growth-append');
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => refit(lastBeatIndex));
    const main = container.querySelector('.beat-main');
    ro.observe(main ?? container);
  }

  if (typeof document !== 'undefined' && document.fonts) {
    document.fonts.ready.then(() => refit(lastBeatIndex));
  }

  return { fitAfterBeatRender, fitAfterGrowthAppend };
}
