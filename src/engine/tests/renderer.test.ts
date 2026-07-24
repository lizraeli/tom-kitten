import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
  type Mock,
} from 'vitest';
import { createRenderer, PENDING_BLOCK_CLASS } from '../renderer';
import type { Beat, Book, RenderState } from '../types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeContainer(): HTMLElement {
  const container = document.createElement('div');
  const main = document.createElement('main');
  main.className = 'beat-main';
  const textContainer = document.createElement('div');
  textContainer.className = 'beat-text';
  main.appendChild(textContainer);
  container.appendChild(main);
  document.body.appendChild(container);
  return container;
}

function makeEssay(beats: Beat[]): Book {
  return {
    id: 'test',
    title: 'Test',
    author: 'Test',
    palette: { yellow: '#f5e642', dark: '#111111' },
    beats,
  };
}

function makeReplaceBeat(
  id: number,
  options: {
    lines?: string[];
    background?: string;
    textAlign?: Beat['textAlign'];
    verticalAlign?: Beat['verticalAlign'];
  } = {},
): Beat {
  return {
    id,
    text: [{ lines: options.lines ?? ['Hello'] }],
    background: options.background ?? '#ffffff',
    transition: 'replace',
    textAlign: options.textAlign,
    verticalAlign: options.verticalAlign,
  };
}

const INITIAL_STATE: RenderState = {
  previousBlockCount: 0,
  lastBlockLineFontSizes: [],
};

// ---------------------------------------------------------------------------
// replace beats
// ---------------------------------------------------------------------------

describe('renderer — replace beats', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('renders the correct number of blocks', () => {
    const beat: Beat = {
      id: 0,
      text: [{ lines: ['Block one'] }, { lines: ['Block two'] }],
      background: '#fff',
      transition: 'replace',
    };
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(2);
  });

  it('renders the correct line HTML inside each block', () => {
    const beat: Beat = {
      id: 0,
      text: [{ lines: ['line <strong>one</strong>'] }],
      background: '#fff',
      transition: 'replace',
    };
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const line = container.querySelector('.beat-line')!;
    expect(line.innerHTML).toBe('line <strong>one</strong>');
  });

  it('sets background color from a raw hex value on the background layer', () => {
    const beat = makeReplaceBeat(0, { background: '#aabbcc' });
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const layer = container.querySelector<HTMLElement>('.beat-background')!;
    expect(layer.style.backgroundColor).toBe('rgb(170, 187, 204)');
  });

  it('resolves background color via the palette on the background layer', () => {
    const beat = makeReplaceBeat(0, { background: 'yellow' });
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const layer = container.querySelector<HTMLElement>('.beat-background')!;
    expect(layer.style.backgroundColor).toBe('rgb(245, 230, 66)');
  });

  it('sets view-transition-name on the background layer', () => {
    const beat = makeReplaceBeat(0, { background: 'yellow' });
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const layer = container.querySelector<HTMLElement>('.beat-background')!;
    expect(layer.style.viewTransitionName).toBe('beat-background');
  });

  it('sets data-text-align to "center" by default', () => {
    const beat = makeReplaceBeat(0);
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(container.dataset.textAlign).toBe('center');
  });

  it('sets data-text-align from the beat', () => {
    const beat = makeReplaceBeat(0, { textAlign: 'left' });
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(container.dataset.textAlign).toBe('left');
  });

  it('sets data-vertical-align to "center" by default', () => {
    const beat = makeReplaceBeat(0);
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(container.dataset.verticalAlign).toBe('center');
  });

  it('sets data-vertical-align from the beat', () => {
    const beat = makeReplaceBeat(0, { verticalAlign: 'top' });
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(container.dataset.verticalAlign).toBe('top');
  });

  it('sets data-content-layout from the beat and clears it when absent', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    beatA.contentLayout = 'block';
    const beatB = makeReplaceBeat(1, { lines: ['Second'] });
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    expect(container.dataset.contentLayout).toBe('block');

    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
    });
    expect(container.dataset.contentLayout).toBeUndefined();
  });

  it('applies beat className on replace and clears on next replace', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    beatA.className = 'text-eye';
    const beatB = makeReplaceBeat(1, { lines: ['Second'] });
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    expect(container.classList.contains('text-eye')).toBe(true);

    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
    });
    expect(container.classList.contains('text-eye')).toBe(false);
    expect(container.classList.contains('card-block')).toBe(false);
  });

  it('preserves beat className across append transitions', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    beatA.className = 'text-eye';
    const beatB: Beat = {
      id: 1,
      text: [{ lines: ['First'] }, { lines: ['Second'] }],
      background: '#fff',
      transition: 'append',
    };
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
    });

    expect(container.classList.contains('text-eye')).toBe(true);
  });

  it('clears prior blocks on a replace transition', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    const beatB = makeReplaceBeat(1, { lines: ['Second'] });
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    render({ beat: beatB, state: INITIAL_STATE, beatIndex: 1 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].querySelector('.beat-line')!.innerHTML).toBe('Second');
  });

  it('returns updated previousBlockCount equal to beat.text.length', () => {
    const beat: Beat = {
      id: 0,
      text: [{ lines: ['A'] }, { lines: ['B'] }, { lines: ['C'] }],
      background: '#fff',
      transition: 'replace',
    };
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    const nextState = render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(nextState.previousBlockCount).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// append/new-block beats
// ---------------------------------------------------------------------------

describe('renderer — append/new-block beats', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('appends only blocks beyond previousBlockCount', () => {
    const beatA: Beat = {
      id: 0,
      text: [{ lines: ['Block 1'] }],
      background: '#fff',
      transition: 'replace',
    };
    const beatB: Beat = {
      id: 1,
      text: [{ lines: ['Block 1'] }, { lines: ['Block 2'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    const stateAfterA = render({
      beat: beatA,
      state: INITIAL_STATE,
      beatIndex: 0,
    });
    render({ beat: beatB, state: stateAfterA, beatIndex: 1 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(2);
    expect(blocks[1].querySelector('.beat-line')!.innerHTML).toBe('Block 2');
  });

  it('does not alter background or alignment on append', () => {
    const beatA = makeReplaceBeat(0, {
      background: '#ff0000',
      textAlign: 'left',
    });
    const beatB: Beat = {
      id: 1,
      text: [{ lines: ['A'] }, { lines: ['B'] }],
      background: '#00ff00',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    const stateAfterA = render({
      beat: beatA,
      state: INITIAL_STATE,
      beatIndex: 0,
    });
    render({ beat: beatB, state: stateAfterA, beatIndex: 1 });
    render({ beat: beatB, state: stateAfterA, beatIndex: 1 });

    const layer = container.querySelector<HTMLElement>('.beat-background')!;
    expect(layer.style.backgroundColor).toBe('rgb(255, 0, 0)');
    expect(container.dataset.textAlign).toBe('left');
  });
});

// ---------------------------------------------------------------------------
// center-reveal (pre-rendered pending blocks)
// ---------------------------------------------------------------------------

describe('renderer — center-reveal sequences', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('pre-renders terminal blocks as pending on a centered seed beat', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['Line 1'] }],
      background: '#fff',
      transition: 'replace',
      verticalAlign: 'center',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['Line 1'] }, { lines: ['Line 2'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    render({ beat: seed, state: INITIAL_STATE, beatIndex: 0 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(2);
    expect(blocks[0].classList.contains(PENDING_BLOCK_CLASS)).toBe(false);
    expect(blocks[1].classList.contains(PENDING_BLOCK_CLASS)).toBe(true);
  });

  it('reveals pending blocks on append instead of appending new DOM', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['Line 1'] }],
      background: '#fff',
      transition: 'replace',
      verticalAlign: 'center',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['Line 1'] }, { lines: ['Line 2'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    const stateAfterSeed = render({
      beat: seed,
      state: INITIAL_STATE,
      beatIndex: 0,
    });
    const blockBeforeAppend = container.querySelectorAll('.beat-block')[1];
    render({ beat: grow, state: stateAfterSeed, beatIndex: 1 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(2);
    expect(blocks[1]).toBe(blockBeforeAppend);
    expect(blocks[1].classList.contains(PENDING_BLOCK_CLASS)).toBe(false);
    expect(blocks[1].querySelector('.beat-line')!.innerHTML).toBe('Line 2');
  });

  it('does not pre-render when verticalAlign is top-center', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['Line 1'] }],
      background: '#fff',
      transition: 'replace',
      verticalAlign: 'top-center',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['Line 1'] }, { lines: ['Line 2'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    render({ beat: seed, state: INITIAL_STATE, beatIndex: 0 });

    expect(container.querySelectorAll('.beat-block')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// append/last-block beats
// ---------------------------------------------------------------------------

describe('renderer — append/last-block beats', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('replaces the last block with the updated content', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['loving'] }],
      background: '#fff',
      transition: 'replace',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['loving something'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'last-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    const stateAfterSeed = render({
      beat: seed,
      state: INITIAL_STATE,
      beatIndex: 0,
    });
    render({ beat: grow, state: stateAfterSeed, beatIndex: 1 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].querySelector('.beat-line')!.innerHTML).toBe(
      'loving something',
    );
  });

  it('does not increase the block count after last-block replace', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['A'] }, { lines: ['B'] }],
      background: '#fff',
      transition: 'replace',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['A'] }, { lines: ['B grown'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'last-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    const stateAfterSeed = render({
      beat: seed,
      state: INITIAL_STATE,
      beatIndex: 0,
    });
    render({ beat: grow, state: stateAfterSeed, beatIndex: 1 });

    const blocks = container.querySelectorAll('.beat-block');
    expect(blocks).toHaveLength(2);
    expect(blocks[1].querySelector('.beat-line')!.innerHTML).toBe('B grown');
  });

  it('applies lastBlockLineFontSizes from state to the replacement block', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['loving'] }],
      background: '#fff',
      transition: 'replace',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['loving something'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'last-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    render({ beat: seed, state: INITIAL_STATE, beatIndex: 0 });

    // Inject a known font size into state (simulating what text-fit would set
    // in a real browser; jsdom layout always returns 0)
    const stateWithSize: RenderState = {
      previousBlockCount: 1,
      lastBlockLineFontSizes: ['42px'],
    };
    render({ beat: grow, state: stateWithSize, beatIndex: 1 });

    const line = container.querySelector<HTMLElement>('.beat-line')!;
    expect(line.style.fontSize).toBe('42px');
  });
});

// ---------------------------------------------------------------------------
// fill (slabtext) attribute
// ---------------------------------------------------------------------------

describe('renderer — fill blocks', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('sets data-fill="true" on a block with fill: true', () => {
    const beat: Beat = {
      id: 0,
      text: [{ lines: ['HELLO'], fill: true }],
      background: '#ffffff',
      transition: 'replace',
    };
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const block = container.querySelector<HTMLElement>('.beat-block')!;
    expect(block.dataset.fill).toBe('true');
  });

  it('does not set data-fill on a block without fill', () => {
    const beat: Beat = {
      id: 0,
      text: [{ lines: ['HELLO'] }],
      background: '#ffffff',
      transition: 'replace',
    };
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    const block = container.querySelector<HTMLElement>('.beat-block')!;
    expect(block.dataset.fill).toBeUndefined();
  });

  it('preserves data-fill on growth-append so the fitter can find it', () => {
    const seed: Beat = {
      id: 0,
      text: [{ lines: ['loving'], fill: true }],
      background: '#ffffff',
      transition: 'replace',
    };
    const grow: Beat = {
      id: 1,
      text: [{ lines: ['loving something'], fill: true }],
      background: '#ffffff',
      transition: 'append',
      appendTo: 'last-block',
    };
    const book = makeEssay([seed, grow]);
    const { render } = createRenderer({ container, book });

    const stateAfterSeed = render({
      beat: seed,
      state: INITIAL_STATE,
      beatIndex: 0,
    });
    render({ beat: grow, state: stateAfterSeed, beatIndex: 1 });

    const block = container.querySelector<HTMLElement>('.beat-block')!;
    expect(block.dataset.fill).toBe('true');
  });
});

// ---------------------------------------------------------------------------
// RenderState output
// ---------------------------------------------------------------------------

describe('renderer — returned RenderState', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('sets previousBlockCount to the number of blocks in the beat', () => {
    const beat: Beat = {
      id: 0,
      text: [{ lines: ['A'] }, { lines: ['B'] }],
      background: '#fff',
      transition: 'replace',
    };
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    const nextState = render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(nextState.previousBlockCount).toBe(2);
  });

  it('returns lastBlockLineFontSizes as an array (empty in jsdom since layout is zero)', () => {
    const beat = makeReplaceBeat(0, { lines: ['hello'] });
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    const nextState = render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(Array.isArray(nextState.lastBlockLineFontSizes)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// beat-main scroll
// ---------------------------------------------------------------------------

type ScrollIntoView = (options?: ScrollIntoViewOptions) => void;
describe('renderer — beat-main scroll', () => {
  let container: HTMLElement;
  let scrollIntoView: ReturnType<typeof vi.fn<ScrollIntoView>>;

  beforeEach(() => {
    container = makeContainer();
    scrollIntoView = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resets scroll on replace beats', () => {
    const beat = makeReplaceBeat(0);
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    const main = container.querySelector<HTMLElement>('.beat-main')!;
    main.scrollTop = 120;

    render({ beat, state: INITIAL_STATE, beatIndex: 0 });

    expect(main.scrollTop).toBe(0);
  });

  it('does not adjust scroll on silent replay', () => {
    const beat = makeReplaceBeat(0);
    const book = makeEssay([beat]);
    const { render } = createRenderer({ container, book });
    const main = container.querySelector<HTMLElement>('.beat-main')!;
    main.scrollTop = 120;

    render({
      beat,
      state: INITIAL_STATE,
      beatIndex: 0,
      options: { silent: true },
    });

    expect(main.scrollTop).toBe(120);
  });

  it('scrolls appended blocks into view when clipped', () => {
    const beatA = makeReplaceBeat(0, { lines: ['Block 1'] });
    const beatB: Beat = {
      id: 1,
      text: [{ lines: ['Block 1'] }, { lines: ['Block 2'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });
    const stateAfterA = render({
      beat: beatA,
      state: INITIAL_STATE,
      beatIndex: 0,
    });

    scrollIntoView.mockClear();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const base = {
          top: 0,
          left: 0,
          right: 0,
          width: 0,
          height: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        };
        if (this.classList.contains('beat-main')) {
          return { ...base, bottom: 400, height: 400 } as DOMRect;
        }
        if (this.classList.contains('beat-block')) {
          return { ...base, bottom: 500, top: 450, height: 50 } as DOMRect;
        }
        return { ...base, bottom: 0 } as DOMRect;
      },
    );

    render({ beat: beatB, state: stateAfterA, beatIndex: 1 });

    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'end',
      behavior: 'smooth',
    });
  });

  it('does not scroll appended blocks when still fully visible', () => {
    const beatA = makeReplaceBeat(0, { lines: ['Block 1'] });
    const beatB: Beat = {
      id: 1,
      text: [{ lines: ['Block 1'] }, { lines: ['Block 2'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'new-block',
    };
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });
    const stateAfterA = render({
      beat: beatA,
      state: INITIAL_STATE,
      beatIndex: 0,
    });

    scrollIntoView.mockClear();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const base = {
          top: 0,
          left: 0,
          right: 0,
          width: 0,
          height: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        };
        if (this.classList.contains('beat-main')) {
          return { ...base, bottom: 400, height: 400 } as DOMRect;
        }
        if (this.classList.contains('beat-block')) {
          return { ...base, bottom: 380, top: 340, height: 40 } as DOMRect;
        }
        return { ...base, bottom: 0 } as DOMRect;
      },
    );

    render({ beat: beatB, state: stateAfterA, beatIndex: 1 });

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// page indicator
// ---------------------------------------------------------------------------

describe('renderer — page indicator', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('shows 1-based beat index and total beat count', () => {
    const beats = [
      makeReplaceBeat(0, { lines: ['One'] }),
      makeReplaceBeat(1, { lines: ['Two'] }),
      makeReplaceBeat(2, { lines: ['Three'] }),
    ];
    const book = makeEssay(beats);
    const { render } = createRenderer({ container, book });

    render({ beat: beats[0], state: INITIAL_STATE, beatIndex: 0 });
    expect(container.querySelector('.beat-page')!.textContent).toBe('1 / 3');
    expect(
      container
        .querySelector('.book-footer')
        ?.contains(container.querySelector('.beat-page')),
    ).toBe(true);

    render({ beat: beats[2], state: INITIAL_STATE, beatIndex: 2 });
    expect(container.querySelector('.beat-page')!.textContent).toBe('3 / 3');
  });
});

// ---------------------------------------------------------------------------
// renderOpening
// ---------------------------------------------------------------------------

describe('renderer — renderOpening', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  it('injects the opening html into a dedicated .opening element', () => {
    const book = makeEssay([makeReplaceBeat(0)]);
    const { renderOpening } = createRenderer({ container, book });

    renderOpening({
      content: '<button class="start-btn">Go</button>',
    });

    const opening = container.querySelector('.opening');
    expect(opening).not.toBeNull();
    expect(opening!.querySelector('.start-btn')).not.toBeNull();
  });

  it('paints the opening background color onto the background layer', () => {
    const book = makeEssay([makeReplaceBeat(0)]);
    const { renderOpening } = createRenderer({ container, book });

    renderOpening({ content: 'hi', background: 'yellow' });

    const layer = container.querySelector<HTMLElement>('.beat-background')!;
    expect(layer.style.backgroundColor).toBe('rgb(245, 230, 66)');
  });

  it('replaces any previously rendered opening', () => {
    const book = makeEssay([makeReplaceBeat(0)]);
    const { renderOpening } = createRenderer({ container, book });

    renderOpening({ content: '<span class="a">first</span>' });
    renderOpening({ content: '<span class="b">second</span>' });

    expect(container.querySelectorAll('.opening')).toHaveLength(1);
    expect(container.querySelector('.a')).toBeNull();
    expect(container.querySelector('.b')).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// view transition types
// ---------------------------------------------------------------------------

describe('renderer — view transition types', () => {
  let container: HTMLElement;
  let startViewTransition: Mock<typeof document.startViewTransition>;

  beforeEach(() => {
    container = makeContainer();
    startViewTransition = vi.fn(() => ({
      finished: Promise.resolve(),
    })) as Mock<typeof document.startViewTransition>;
    document.startViewTransition = startViewTransition;
  });

  it('passes page-forward when both beats have text', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    const beatB = makeReplaceBeat(1, { lines: ['Second'] });
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
      prevBeatIndex: 0,
    });

    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(startViewTransition).toHaveBeenCalledWith(
      expect.objectContaining({ types: ['page-forward'] }),
    );
  });

  it('passes page-backward when both beats have text', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    const beatB = makeReplaceBeat(1, { lines: ['Second'] });
    const beatC = makeReplaceBeat(2, { lines: ['Third'] });
    const book = makeEssay([beatA, beatB, beatC]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
      prevBeatIndex: 0,
    });
    render({
      beat: beatC,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 2,
      prevBeatIndex: 1,
    });
    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
      prevBeatIndex: 2,
    });

    expect(startViewTransition).toHaveBeenCalledTimes(3);
    expect(startViewTransition).toHaveBeenLastCalledWith(
      expect.objectContaining({ types: ['page-backward'] }),
    );
  });

  it('skips view transition when the previous beat has no text', () => {
    const beatA: Beat = {
      id: 0,
      text: [],
      background: '#fff',
      transition: 'replace',
    };
    const beatB = makeReplaceBeat(1, { lines: ['Second'] });
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    render({
      beat: beatB,
      state: INITIAL_STATE,
      beatIndex: 1,
      prevBeatIndex: 0,
    });

    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it('omits a directional type when the next beat has no text', () => {
    const beatA = makeReplaceBeat(0, { lines: ['First'] });
    const beatB: Beat = {
      id: 1,
      text: [],
      background: '#fff',
      transition: 'replace',
    };
    const book = makeEssay([beatA, beatB]);
    const { render } = createRenderer({ container, book });

    render({ beat: beatA, state: INITIAL_STATE, beatIndex: 0 });
    render({
      beat: beatB,
      state: { previousBlockCount: 1, lastBlockLineFontSizes: [] },
      beatIndex: 1,
      prevBeatIndex: 0,
    });

    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(startViewTransition).toHaveBeenCalledWith(
      expect.not.objectContaining({ types: expect.anything() }),
    );
  });
});
