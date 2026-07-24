export function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export type ViewTransitionType = 'page-forward' | 'page-backward';

export type ViewTransitionOptions = {
  /** Skip animation (e.g. silent replay in jumpTo). */
  skip?: boolean;
  type?: ViewTransitionType | null;
};

/**
 * Run a DOM update inside a View Transition when supported.
 * Falls back to a synchronous update otherwise.
 */
export function withViewTransition(
  update: () => void,
  options: ViewTransitionOptions = {},
): void {
  if (
    options.skip ||
    prefersReducedMotion() ||
    typeof document.startViewTransition !== 'function'
  ) {
    update();
    return;
  }

  document.startViewTransition({
    update,
    ...(options.type ? { types: [options.type] } : {}),
  });
}
