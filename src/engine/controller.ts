import type { Book, RenderState } from './types';
import { createRenderer, type RenderOptions } from './renderer';

export type ControllerOptions = {
  container: HTMLElement;
  book: Book;
};

const INITIAL_RENDER_STATE: RenderState = {
  previousBlockCount: 0,
  lastBlockLineFontSizes: [],
};

export function createController({ container, book }: ControllerOptions) {
  const renderer = createRenderer({ container, book });
  let renderState: Readonly<RenderState> = { ...INITIAL_RENDER_STATE };
  let nextIndex = 0;
  /** Index of the beat currently shown, or null before the first beat renders. */
  let currentBeatIndex: number | null = null;
  // Gates navigation until the book has actually begun. False only while the
  // opening screen is showing; deep links and openingless essays start true.
  let started = false;

  function renderNextBeat(options: RenderOptions = {}): void {
    const beat = book.beats[nextIndex];
    renderState = renderer.render({
      beat,
      prevBeatIndex: options.fromBeatIndex ?? null,
      state: renderState,
      beatIndex: nextIndex,
      options,
    });
  }

  function advance(): void {
    if (nextIndex >= book.beats.length) {
      return;
    }

    renderNextBeat({ fromBeatIndex: currentBeatIndex });
    currentBeatIndex = nextIndex;
    history.replaceState(null, '', `#${nextIndex}`);
    nextIndex++;
  }

  function jumpTo(targetIndex: number): void {
    if (targetIndex === currentBeatIndex) {
      return;
    }

    const fromBeatIndex = currentBeatIndex;

    // Find the last replace beat at or before targetIndex (the "anchor").
    // Append beats depend on prior DOM state, so we must replay from the
    // nearest replace beat to build up the correct DOM before the target.
    let anchor = targetIndex;
    while (anchor > 0 && book.beats[anchor].transition === 'append') {
      anchor--;
    }

    nextIndex = anchor;
    renderState = { ...INITIAL_RENDER_STATE };

    while (nextIndex <= targetIndex) {
      const isFinal = nextIndex === targetIndex;
      renderNextBeat({
        silent: !isFinal,
        fromBeatIndex: isFinal ? fromBeatIndex : null,
      });
      nextIndex++;
    }

    currentBeatIndex = targetIndex;
    history.replaceState(null, '', `#${targetIndex}`);
  }

  function restart(): void {
    nextIndex = 0;
    currentBeatIndex = null;
    renderState = { ...INITIAL_RENDER_STATE };
    advance();
  }

  /** Dismiss the opening screen and render the first beat. */
  function begin(): void {
    if (started) {
      return;
    }

    started = true;
    container.querySelector('.opening')?.remove();
    delete container.dataset.opening;
    advance();
  }

  function handleInput(): void {
    if (!started) {
      return;
    }

    if (nextIndex < book.beats.length) {
      advance();
    }
  }

  function bindRestartButton(): void {
    container.addEventListener('click', (e) => {
      const targetElement = e.target;
      if (!targetElement || !(targetElement instanceof Element)) {
        return;
      }

      const restartButton = targetElement.closest('.restart-btn');
      if (!restartButton || !started) {
        return;
      }

      e.stopPropagation();
      restart();
    });
  }

  function createNavZones(): void {
    const prevZone = document.createElement('div');
    prevZone.className = 'nav-zone nav-zone--prev';
    prevZone.setAttribute('aria-label', 'Previous');
    prevZone.setAttribute('role', 'button');
    const prevArrow = document.createElement('span');
    prevArrow.className = 'nav-zone__arrow';
    prevArrow.setAttribute('aria-hidden', 'true');
    prevArrow.textContent = '‹';
    prevZone.appendChild(prevArrow);

    const nextZone = document.createElement('div');
    nextZone.className = 'nav-zone nav-zone--next';
    nextZone.setAttribute('aria-label', 'Next');
    nextZone.setAttribute('role', 'button');
    const nextArrow = document.createElement('span');
    nextArrow.className = 'nav-zone__arrow';
    nextArrow.setAttribute('aria-hidden', 'true');
    nextArrow.textContent = '›';
    nextZone.appendChild(nextArrow);

    prevZone.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!started || currentBeatIndex === null || currentBeatIndex <= 0) {
        return;
      }
      jumpTo(currentBeatIndex - 1);
    });

    nextZone.addEventListener('click', (e) => {
      e.stopPropagation();
      handleInput();
    });

    container.appendChild(prevZone);
    container.appendChild(nextZone);
  }

  function bindStartButton(): void {
    const startBtn = container.querySelector('.start-btn');
    startBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      begin();
    });
  }

  /** Return to the opening/cover screen and reset to the beginning. */
  function goHome(): void {
    if (!book.opening) {
      restart();
      return;
    }

    nextIndex = 0;
    currentBeatIndex = null;
    renderState = { ...INITIAL_RENDER_STATE };
    started = false;
    container.dataset.opening = 'true';
    history.replaceState(null, '', ' ');
    renderer.renderOpening(book.opening);
    bindStartButton();
  }

  /** Create the persistent title label (bottom-left) that doubles as a home button. */
  function renderTitleBar(): void {
    if (!book.opening) return;

    const el = document.createElement('div');
    el.className = 'book-title';
    el.textContent = book.title;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'Return to title page');
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      goHome();
    });
    renderer.getFooter().appendChild(el);
  }

  function bindInput(): void {
    bindRestartButton();
    createNavZones();

    document.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleInput();
      }

      if (
        started &&
        e.key === 'ArrowLeft' &&
        currentBeatIndex !== null &&
        currentBeatIndex > 0
      ) {
        e.preventDefault();
        jumpTo(currentBeatIndex - 1);
      }
    });
  }

  function start(): void {
    container.dataset.book = book.id;
    bindInput();
    bindHashNav();
    renderTitleBar();

    const hashIndex = parseHash();
    if (hashIndex !== null) {
      // Deep link: skip the opening and jump straight to the target beat.
      started = true;
      jumpTo(hashIndex);
    } else if (book.opening) {
      container.dataset.opening = 'true';
      renderer.renderOpening(book.opening);
      bindStartButton();
    } else {
      started = true;
      advance();
    }
  }

  function parseHash(): number | null {
    const raw = window.location.hash.slice(1);
    const index = parseInt(raw, 10);
    if (isNaN(index) || index < 0 || index >= book.beats.length) {
      return null;
    }

    return index;
  }

  function bindHashNav(): void {
    window.addEventListener('hashchange', () => {
      const index = parseHash();
      if (index !== null) {
        started = true;
        container.querySelector('.opening')?.remove();
        delete container.dataset.opening;
        jumpTo(index);
      }
    });
  }

  return { start, restart, jumpTo };
}
