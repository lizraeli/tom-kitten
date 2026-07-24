import type { Book } from './types';

const prefetchedSrcs = new Set<string>();

/** Prefetch a media URL into the browser image cache (deduped per session). */
export function prefetchMediaSrc(src: string): void {
  if (prefetchedSrcs.has(src)) {
    return;
  }

  prefetchedSrcs.add(src);
  const img = new Image();
  img.src = src;
}

/** Prefetch the next beat's raster/SVG media while the reader is on the current beat. */
export function prefetchNextBeatMedia(book: Book, beatIndex: number): void {
  const nextBeat = book.beats[beatIndex + 1];
  const media = nextBeat?.media;

  if (!media || (media.type !== 'svg' && media.type !== 'image')) {
    return;
  }

  prefetchMediaSrc(media.src);
}

/** @internal Resets the prefetch cache (for tests). */
export function resetMediaPrefetchCache(): void {
  prefetchedSrcs.clear();
}
