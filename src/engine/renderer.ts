import type {
  Beat,
  ColorPalette,
  Book,
  OpeningScreen,
  RenderState,
  SizeMap,
  TextBlock,
} from './types';
import {
  resolveColor,
  resolveSize,
  buildSizeMap,
  deriveTextColor,
} from './theme';
import {
  applyLineFontSizes,
  createTextFitter,
  getLineFontSizes,
} from './text-fit';
import {
  getBlockAppendTerminalText,
  usesCenterBlockReveal,
} from './append-chain';
import {
  withViewTransition,
  type ViewTransitionType,
  prefersReducedMotion,
} from './view-transition';
import { prefetchNextBeatMedia } from './prefetch-media';

export const PENDING_BLOCK_CLASS = 'beat-block--pending';
export const BACKGROUND_VIEW_TRANSITION = 'beat-background';

export type RendererOptions = {
  container: HTMLElement;
  book: Book;
};

export type RenderOptions = {
  /** When true, suppresses fade-in animation. Used during silent replay in jumpTo. */
  silent?: boolean;
  /** Beat the user was on before this render; drives page-forward/backward transitions. */
  fromBeatIndex?: number | null;
};

export function createRenderer({ container, book }: RendererOptions) {
  const sizeMap: Readonly<SizeMap> = buildSizeMap(book.sizeMap);
  const palette: Readonly<ColorPalette> = book.palette ?? {};
  const textFitter = createTextFitter(container, book);
  let activeBeatClasses: string[] = [];

  function applyBeatClasses(className?: string): void {
    for (const cls of activeBeatClasses) {
      container.classList.remove(cls);
    }

    activeBeatClasses = className
      ? className.trim().split(/\s+/).filter(Boolean)
      : [];

    for (const cls of activeBeatClasses) {
      container.classList.add(cls);
    }
  }

  function renderBlock(block: TextBlock, pending = false): HTMLElement {
    const elem = document.createElement('div');
    elem.className = 'beat-block';

    if (pending) {
      elem.classList.add(PENDING_BLOCK_CLASS);
    }

    elem.style.fontSize = resolveSize(block.size, sizeMap);
    if (block.weight) {
      elem.style.fontWeight = String(block.weight);
    }

    if (block.style === 'italic') {
      elem.style.fontStyle = 'italic';
    }

    if (block.uppercase) {
      elem.style.textTransform = 'uppercase';
    }

    if (block.nowrap) {
      elem.style.whiteSpace = 'nowrap';
    }

    if (block.fill) {
      elem.dataset.fill = 'true';
    }

    block.lines.forEach((line) => {
      const lineEl = document.createElement('div');
      lineEl.className = 'beat-line';
      lineEl.innerHTML = line;
      elem.appendChild(lineEl);
    });

    return elem;
  }

  function renderMedia(beat: Beat): void {
    const existing = container.querySelector('.beat-media');
    if (existing) {
      existing.remove();
    }

    if (!beat.media) {
      return;
    }

    const { src, type, role } = beat.media;

    if (type === 'video' && role === 'background') {
      const video = document.createElement('video');
      video.className = 'beat-media beat-media--background';
      video.src = src;
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      container.prepend(video);
    } else if (type === 'image') {
      const img = document.createElement('img');
      img.className = 'beat-media beat-media--background';
      img.src = src;
      container.prepend(img);
    } else if (type === 'svg') {
      const svg = document.createElement('img');
      svg.className = 'beat-media beat-media--background';
      svg.src = src;
      container.prepend(svg);
    }
  }

  function applyFadeIn(silent: boolean, isFirst: boolean): void {
    if (silent || !isFirst) {
      return;
    }

    container.classList.add('fade-in');
    requestAnimationFrame(() => {
      container.addEventListener(
        'animationend',
        () => container.classList.remove('fade-in'),
        { once: true },
      );
    });
  }

  /** The background layer that carries beat colors and book bg-images. */
  function getBackgroundLayer(): HTMLElement {
    let layer = container.querySelector<HTMLElement>('.beat-background');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'beat-background';
      layer.setAttribute('aria-hidden', 'true');
      container.prepend(layer);
    }
    return layer;
  }

  /** Persistent footer chrome (title + page indicator). */
  function getFooter(): HTMLElement {
    let footer = container.querySelector<HTMLElement>('.book-footer');
    if (!footer) {
      footer = document.createElement('footer');
      footer.className = 'book-footer';
      container.appendChild(footer);
    }
    return footer;
  }

  function getPageIndicator(): HTMLElement {
    let el = container.querySelector<HTMLElement>('.beat-page');
    if (!el) {
      el = document.createElement('div');
      el.className = 'beat-page';
      el.setAttribute('aria-hidden', 'true');
      getFooter().appendChild(el);
    }
    return el;
  }

  function renderPageIndicator(beatIndex: number): void {
    const el = getPageIndicator();
    el.textContent = `${beatIndex + 1} / ${book.beats.length}`;
  }

  /**
   * Render the opening/cover screen into a dedicated scrollable `.opening`
   * element. Paints the opening background/text colors and injects raw HTML.
   * The caller is responsible for removing `.opening` when the book begins.
   */
  function renderOpening(opening: OpeningScreen): void {
    // Clear any beat content left over from a previous reading
    container.querySelector('.beat-media')?.remove();
    const textContainer = container.querySelector<HTMLElement>('.beat-text');
    if (textContainer) {
      textContainer.innerHTML = '';
    }

    const layer = getBackgroundLayer();
    if (opening.background) {
      layer.style.backgroundColor = resolveColor(opening.background, palette);
    }
    container.style.color = opening.color
      ? resolveColor(opening.color, palette)
      : opening.background
        ? deriveTextColor(resolveColor(opening.background, palette))
        : '';

    container.querySelector('.opening')?.remove();

    const el = document.createElement('div');
    el.className = 'opening';
    el.innerHTML = opening.content;
    container.appendChild(el);
  }

  /** Reveal pre-rendered blocks up to visibleCount (center-reveal sequences). */
  function revealPendingBlocks(
    textContainer: HTMLElement,
    visibleCount: number,
  ): void {
    textContainer.querySelectorAll('.beat-block').forEach((block, i) => {
      if (i < visibleCount) {
        block.classList.remove(PENDING_BLOCK_CLASS);
      }
    });
  }

  /** Capture the font sizes of the last .beat-block in the text container. */
  function captureLastBlockFontSizes(): string[] {
    const textContainer = container.querySelector<HTMLElement>('.beat-text');
    if (!textContainer) return [];
    const blocks = textContainer.querySelectorAll('.beat-block');
    const last = blocks[blocks.length - 1];
    return last ? getLineFontSizes(last) : [];
  }

  function scrollMainAfterRender(append: boolean): void {
    const main = container.querySelector<HTMLElement>('.beat-main');
    if (!main) {
      return;
    }

    if (!append) {
      main.scrollTop = 0;
      return;
    }

    const lastBlock = container.querySelector<HTMLElement>(
      '.beat-text .beat-block:last-child',
    );

    if (!lastBlock) {
      return;
    }

    const port = main.getBoundingClientRect();
    const block = lastBlock.getBoundingClientRect();

    if (block.bottom > port.bottom) {
      lastBlock.scrollIntoView({
        block: 'start',
        behavior: prefersReducedMotion() ? 'instant' : 'smooth',
      });
    }
  }

  function render({
    beat,
    state,
    beatIndex,
    prevBeatIndex,
    options = {},
  }: {
    beat: Beat;
    state: Readonly<RenderState>;
    beatIndex: number;
    prevBeatIndex?: number | null;
    options?: RenderOptions;
  }): RenderState {
    const { previousBlockCount, lastBlockLineFontSizes } = state;
    const { silent = false } = options;
    const append = beat.transition === 'append';
    const isFirst = beatIndex === 0;

    if (import.meta.env.DEV) {
      console.log('rendering beat at index', beatIndex);
      console.log('beat', beat);
    }

    function setupText(): void {
      if (append) {
        return;
      }

      applyBeatClasses(beat.className);
      container.style.color = beat.color
        ? resolveColor(beat.color, palette)
        : deriveTextColor(resolveColor(beat.background, palette));

      container.dataset.textAlign = beat.textAlign ?? 'center';
      container.dataset.verticalAlign = beat.verticalAlign ?? 'center';
      if (beat.contentLayout) {
        container.dataset.contentLayout = beat.contentLayout;
      } else {
        delete container.dataset.contentLayout;
      }
    }

    function paintBackground(): void {
      const backgroundLayer = getBackgroundLayer();
      backgroundLayer.style.viewTransitionName = BACKGROUND_VIEW_TRANSITION;
      backgroundLayer.style.backgroundColor = resolveColor(
        beat.background,
        palette,
      );
    }

    function beatHasText(index: number): boolean {
      return book.beats[index].text.length > 0;
    }

    function transitionType(): ViewTransitionType | null {
      if (prevBeatIndex == null) {
        return null;
      }

      if (!beatHasText(prevBeatIndex) || !beatHasText(beatIndex)) {
        return null;
      }

      return prevBeatIndex < beatIndex ? 'page-forward' : 'page-backward';
    }

    function applyReplaceBeat(): void {
      setupText();
      renderText();
      renderMedia(beat);
      paintBackground();
    }

    function renderText(): void {
      const textContainer = container.querySelector<HTMLElement>('.beat-text')!;

      if (!append) {
        // Replace scene
        textContainer.innerHTML = '';
        if (usesCenterBlockReveal(book, beatIndex)) {
          const terminalText = getBlockAppendTerminalText(book, beatIndex)!;
          const visibleCount = beat.text.length;
          terminalText.forEach((block, i) =>
            textContainer.appendChild(renderBlock(block, i >= visibleCount)),
          );
        } else {
          beat.text.forEach((block) =>
            textContainer.appendChild(renderBlock(block)),
          );
        }
        textFitter.fitAfterBeatRender(beatIndex);
      } else if ((beat.appendTo ?? 'new-block') === 'new-block') {
        if (usesCenterBlockReveal(book, beatIndex)) {
          revealPendingBlocks(textContainer, beat.text.length);
        } else {
          // Render new blocks
          const newBlocks = beat.text.slice(previousBlockCount);
          if (newBlocks.length === 0 && import.meta.env.DEV) {
            console.warn(
              `Beat ${beat.id} (index ${beatIndex}): append/new-block produced no new blocks ` +
                `(previousBlockCount=${previousBlockCount}, text.length=${beat.text.length}). ` +
                `Did you mean appendTo: 'last-block' or transition: 'replace'?`,
            );
          }

          newBlocks.forEach((block) =>
            textContainer.appendChild(renderBlock(block)),
          );
        }
        textFitter.fitAfterBeatRender(beatIndex);
      } else {
        // append/last-block: grow text in place (e.g. "loving" → "loving something")
        const updatedBlock = beat.text[beat.text.length - 1];
        const existingBlocks = textContainer.querySelectorAll('.beat-block');
        const lastExistingBlock = existingBlocks[existingBlocks.length - 1];

        if (lastExistingBlock) {
          lastExistingBlock.replaceWith(renderBlock(updatedBlock));
          const newBlock =
            textContainer.querySelectorAll('.beat-block')[
              existingBlocks.length - 1
            ];

          // Use sizes from state rather than reading the old DOM node, so that
          // jumpTo() replay produces the same result as sequential advancement.
          applyLineFontSizes(newBlock, lastBlockLineFontSizes);
          textFitter.fitAfterGrowthAppend(beatIndex);
        } else {
          textContainer.appendChild(renderBlock(updatedBlock));
          textFitter.fitAfterBeatRender(beatIndex);
        }
      }
    }

    if (!append) {
      const isImageToTextTransition =
        prevBeatIndex != null && !beatHasText(prevBeatIndex);

      withViewTransition(applyReplaceBeat, {
        skip: silent || isFirst || isImageToTextTransition,
        type: transitionType(),
      });
    } else {
      setupText();
      renderText();
      renderMedia(beat);
    }

    renderPageIndicator(beatIndex);
    applyFadeIn(silent, isFirst);
    if (!silent) {
      scrollMainAfterRender(append);
      prefetchNextBeatMedia(book, beatIndex);
    }

    return {
      previousBlockCount: beat.text.length,
      lastBlockLineFontSizes: captureLastBlockFontSizes(),
    };
  }

  return { render, renderOpening, getFooter };
}
