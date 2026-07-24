import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  prefetchMediaSrc,
  prefetchNextBeatMedia,
  resetMediaPrefetchCache,
} from '../prefetch-media';
import type { Beat, Book } from '../types';

function makeEssay(beats: Beat[]): Book {
  return {
    id: 'test',
    title: 'Test',
    author: 'Test',
    beats,
  };
}

describe('prefetch-media', () => {
  beforeEach(() => {
    resetMediaPrefetchCache();
  });

  it('prefetches svg src via Image', () => {
    const img = { src: '' };
    class ImageMock {
      src = '';
      constructor() {
        return img;
      }
    }
    vi.stubGlobal('Image', ImageMock);

    prefetchMediaSrc('peter08.svg');

    expect(img.src).toBe('peter08.svg');

    vi.unstubAllGlobals();
  });

  it('dedupes repeated prefetches for the same src', () => {
    let callCount = 0;
    class ImageMock {
      src = '';
      constructor() {
        callCount++;
      }
    }
    vi.stubGlobal('Image', ImageMock);

    prefetchMediaSrc('peter08.svg');
    prefetchMediaSrc('peter08.svg');

    expect(callCount).toBe(1);

    vi.unstubAllGlobals();
  });

  it('prefetches the next beat svg when current beat is text', () => {
    const img = { src: '' };
    class ImageMock {
      src = '';
      constructor() {
        return img;
      }
    }
    vi.stubGlobal('Image', ImageMock);

    const book = makeEssay([
      {
        id: 0,
        text: [{ lines: ['Once upon a time…'] }],
        background: '#fff',
        transition: 'replace',
      },
      {
        id: 1,
        text: [],
        background: '#fff',
        transition: 'replace',
        media: { src: 'peter08.svg', type: 'svg', role: 'background' },
      },
    ]);

    prefetchNextBeatMedia(book, 0);

    expect(img.src).toBe('peter08.svg');

    vi.unstubAllGlobals();
  });

  it('does nothing when the next beat has no media', () => {
    let callCount = 0;
    class ImageMock {
      src = '';
      constructor() {
        callCount++;
      }
    }
    vi.stubGlobal('Image', ImageMock);

    const book = makeEssay([
      {
        id: 0,
        text: [{ lines: ['Line one'] }],
        background: '#fff',
        transition: 'replace',
      },
      {
        id: 1,
        text: [{ lines: ['Line two'] }],
        background: '#fff',
        transition: 'replace',
      },
    ]);

    prefetchNextBeatMedia(book, 0);

    expect(callCount).toBe(0);

    vi.unstubAllGlobals();
  });

  it('does nothing when there is no next beat', () => {
    let callCount = 0;
    class ImageMock {
      src = '';
      constructor() {
        callCount++;
      }
    }
    vi.stubGlobal('Image', ImageMock);

    const book = makeEssay([
      {
        id: 0,
        text: [{ lines: ['The end.'] }],
        background: '#fff',
        transition: 'replace',
      },
    ]);

    prefetchNextBeatMedia(book, 0);

    expect(callCount).toBe(0);

    vi.unstubAllGlobals();
  });
});
