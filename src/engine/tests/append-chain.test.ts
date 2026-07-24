import { describe, it, expect, beforeEach } from 'vitest';
import {
  isGrowthSeed,
  getGrowthTerminalBlock,
  buildGrowthMeasureMap,
  isBlockAppendSeed,
  getBlockAppendTerminalIndex,
  getBlockAppendTerminalText,
  getBlockAppendAnchorIndex,
  usesCenterBlockReveal,
} from '../append-chain';
import type { Book, Beat } from '../types';

// ---------------------------------------------------------------------------
// Minimal book fixture helpers
// ---------------------------------------------------------------------------

function makeReplaceBeat(id: number, lines: string[]): Beat {
  return {
    id,
    text: [{ lines }],
    background: '#fff',
    transition: 'replace',
  };
}

function makeLastBlockBeat(id: number, lines: string[]): Beat {
  return {
    id,
    text: [{ lines }],
    background: '#fff',
    transition: 'append',
    appendTo: 'last-block',
  };
}

function makeNewBlockBeat(id: number, lines: string[]): Beat {
  return {
    id,
    text: [{ lines }],
    background: '#fff',
    transition: 'append',
    appendTo: 'new-block',
  };
}

function makeEssay(beats: Beat[]): Book {
  return { id: 'test', title: 'Test', author: 'Test', beats };
}

// ---------------------------------------------------------------------------
// isGrowthSeed
// ---------------------------------------------------------------------------

describe('isGrowthSeed', () => {
  it('returns true when the next beat is append/last-block', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['loving']),
      makeLastBlockBeat(1, ['loving something']),
    ]);
    expect(isGrowthSeed(book, 0)).toBe(true);
  });

  it('returns false when the next beat is a replace', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['hello']),
      makeReplaceBeat(1, ['world']),
    ]);
    expect(isGrowthSeed(book, 0)).toBe(false);
  });

  it('returns false when the next beat is append/new-block', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['hello']),
      makeNewBlockBeat(1, ['world']),
    ]);
    expect(isGrowthSeed(book, 0)).toBe(false);
  });

  it('returns false for the last beat (no next beat)', () => {
    const book = makeEssay([makeReplaceBeat(0, ['only'])]);
    expect(isGrowthSeed(book, 0)).toBe(false);
  });

  it('returns false for an out-of-bounds index', () => {
    const book = makeEssay([makeReplaceBeat(0, ['only'])]);
    expect(isGrowthSeed(book, 99)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// getGrowthTerminalBlock
// ---------------------------------------------------------------------------

describe('getGrowthTerminalBlock', () => {
  it('returns null when there is no next beat', () => {
    const book = makeEssay([makeReplaceBeat(0, ['only'])]);
    expect(getGrowthTerminalBlock(book, 0)).toBeNull();
  });

  it('returns null when the next beat is not append/last-block', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['hello']),
      makeReplaceBeat(1, ['world']),
    ]);
    expect(getGrowthTerminalBlock(book, 0)).toBeNull();
  });

  it('returns the last block of a single-step growth', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['loving']),
      makeLastBlockBeat(1, ['loving something']),
    ]);
    const terminal = getGrowthTerminalBlock(book, 0);
    expect(terminal).not.toBeNull();
    expect(terminal!.lines).toEqual(['loving something']);
  });

  it('returns the final block of a multi-step growth chain', () => {
    // loving → loving something → loving something forever
    const book = makeEssay([
      makeReplaceBeat(0, ['loving']),
      makeLastBlockBeat(1, ['loving something']),
      makeLastBlockBeat(2, ['loving something forever']),
    ]);
    const terminal = getGrowthTerminalBlock(book, 0);
    expect(terminal!.lines).toEqual(['loving something forever']);
  });

  it('stops at the first non-last-block beat in the chain', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['loving']),
      makeLastBlockBeat(1, ['loving something']),
      makeReplaceBeat(2, ['new scene']), // breaks the chain
      makeLastBlockBeat(3, ['new scene extended']),
    ]);
    // Terminal should be beat 1, not beat 3
    const terminal = getGrowthTerminalBlock(book, 0);
    expect(terminal!.lines).toEqual(['loving something']);
  });
});

// ---------------------------------------------------------------------------
// buildGrowthMeasureMap
// ---------------------------------------------------------------------------

describe('buildGrowthMeasureMap', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
  });

  function appendBlock(lines: string[]): void {
    const block = document.createElement('div');
    block.className = 'beat-block';
    lines.forEach((text) => {
      const line = document.createElement('div');
      line.className = 'beat-line';
      line.textContent = text;
      block.appendChild(line);
    });
    container.appendChild(block);
  }

  it('returns undefined when beatIndex is not a growth seed', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['hello']),
      makeReplaceBeat(1, ['world']),
    ]);
    appendBlock(['hello']);
    const result = buildGrowthMeasureMap(book, 0, container);
    expect(result).toBeUndefined();
  });

  it('returns undefined when there are no .beat-block elements', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['loving']),
      makeLastBlockBeat(1, ['loving something']),
    ]);
    // container is empty — no blocks
    const result = buildGrowthMeasureMap(book, 0, container);
    expect(result).toBeUndefined();
  });

  it('maps each seed line element to the corresponding terminal line text', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['loving']),
      makeLastBlockBeat(1, ['loving something']),
    ]);
    appendBlock(['loving']);

    const result = buildGrowthMeasureMap(book, 0, container);
    expect(result).toBeDefined();

    const lineEl = container.querySelector<HTMLElement>('.beat-line')!;
    expect(result!.get(lineEl)).toBe('loving something');
  });

  it('maps a single seed line to the corresponding terminal line', () => {
    // Seed has 1 line; terminal has 2 lines.
    // Line 0 of the seed maps to line 0 of the terminal (direct 1:1 correspondence).
    const terminalBeat: Beat = {
      id: 1,
      text: [{ lines: ['short', 'a much longer line'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'last-block',
    };
    const book = makeEssay([makeReplaceBeat(0, ['seed']), terminalBeat]);
    appendBlock(['seed']);

    const result = buildGrowthMeasureMap(book, 0, container);
    expect(result).toBeDefined();

    const lineEl = container.querySelector<HTMLElement>('.beat-line')!;
    expect(result!.get(lineEl)).toBe('short');
  });

  it('maps multiple seed lines to their corresponding terminal lines', () => {
    const terminalBeat: Beat = {
      id: 1,
      text: [{ lines: ['line one grown', 'line two grown'] }],
      background: '#fff',
      transition: 'append',
      appendTo: 'last-block',
    };
    const book = makeEssay([
      {
        ...makeReplaceBeat(0, ['line one', 'line two']),
        text: [{ lines: ['line one', 'line two'] }],
      },
      terminalBeat,
    ]);
    appendBlock(['line one', 'line two']);

    const result = buildGrowthMeasureMap(book, 0, container);
    expect(result).toBeDefined();

    const lineEls = container.querySelectorAll<HTMLElement>('.beat-line');
    expect(result!.get(lineEls[0])).toBe('line one grown');
    expect(result!.get(lineEls[1])).toBe('line two grown');
  });
});

// ---------------------------------------------------------------------------
// block-append chain (center-reveal)
// ---------------------------------------------------------------------------

describe('block-append chain', () => {
  it('isBlockAppendSeed is true when next beat is append/new-block', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['A']),
      makeNewBlockBeat(1, ['B']),
    ]);
    expect(isBlockAppendSeed(book, 0)).toBe(true);
  });

  it('getBlockAppendTerminalIndex walks a multi-step chain', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['A']),
      {
        ...makeNewBlockBeat(1, ['B']),
        text: [{ lines: ['A'] }, { lines: ['B'] }],
      },
      {
        ...makeNewBlockBeat(2, ['C']),
        text: [{ lines: ['A'] }, { lines: ['B'] }, { lines: ['C'] }],
      },
      makeReplaceBeat(3, ['D']),
    ]);
    expect(getBlockAppendTerminalIndex(book, 0)).toBe(2);
  });

  it('getBlockAppendAnchorIndex finds the replace beat', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['A']),
      {
        ...makeNewBlockBeat(1, ['B']),
        text: [{ lines: ['A'] }, { lines: ['B'] }],
      },
    ]);
    expect(getBlockAppendAnchorIndex(book, 1)).toBe(0);
  });

  it('usesCenterBlockReveal is true for centered seed with append/new-block next', () => {
    const book = makeEssay([
      { ...makeReplaceBeat(0, ['A']), verticalAlign: 'center' },
      {
        ...makeNewBlockBeat(1, ['B']),
        text: [{ lines: ['A'] }, { lines: ['B'] }],
      },
    ]);
    expect(usesCenterBlockReveal(book, 0)).toBe(true);
    expect(usesCenterBlockReveal(book, 1)).toBe(true);
  });

  it('usesCenterBlockReveal is false for top-center seed', () => {
    const book = makeEssay([
      { ...makeReplaceBeat(0, ['A']), verticalAlign: 'top-center' },
      {
        ...makeNewBlockBeat(1, ['B']),
        text: [{ lines: ['A'] }, { lines: ['B'] }],
      },
    ]);
    expect(usesCenterBlockReveal(book, 0)).toBe(false);
    expect(usesCenterBlockReveal(book, 1)).toBe(false);
  });

  it('getBlockAppendTerminalText returns the terminal beat text array', () => {
    const book = makeEssay([
      makeReplaceBeat(0, ['A']),
      {
        id: 1,
        text: [{ lines: ['A'] }, { lines: ['B'] }],
        background: '#fff',
        transition: 'append',
        appendTo: 'new-block',
      },
    ]);
    expect(getBlockAppendTerminalText(book, 0)).toEqual([
      { lines: ['A'] },
      { lines: ['B'] },
    ]);
  });
});
