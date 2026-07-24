# Text rendering and sizing

The engine renders each beat as DOM blocks inside `#app`. Text sizing is handled
separately from beat rendering so the logic stays in one place.

## Modules

| File | Responsibility |
|---|---|
| `renderer.ts` | Build DOM (blocks, lines, media, colors). Calls text fitter after render. |
| `text-fit.ts` | Shrink lines that overflow the viewport. Three fit modes (below). |
| `append-chain.ts` | Detect growth sequences (`loving` → `loving something`) and find the final phrase. |

## Three fit modes

### 1. Normal (`afterBeatRender`)

Used after most beats. For each `.beat-line` inside a `nowrap` block, if content
is wider than the available width inside `.beat-main` padding, shrink `font-size`
until it fits. Wrapping lines inherit theme sizing and are left alone.

### 2. Growth seed (`afterBeatRender` on a seed beat)

When the next beat grows the last block in place (`append` + `last-block`),
the seed beat is sized for the **final phrase**, not the short seed word.

Example: beat 5 shows `"loving"` but is measured against `"loving something"`
so beat 6 doesn't shrink or clip on append.

Detection is automatic — no book data needed. See `append-chain.ts`.

### 3. Growth append (`afterGrowthAppend`)

When text grows in place, the renderer:

1. Saves font sizes from the old block
2. Replaces the block with the longer text
3. Copies saved sizes to the new lines
4. Runs a safety fit (without resetting sizes) in case the copy wasn't enough

## CSS interactions

- **`nowrap` on TextBlock** — line never wraps; fit pass may shrink or fill it.
  Blocks without `nowrap` skip the fit pass and use theme sizing only.
- **Size tokens** — `theme.ts` uses `clamp(min, ideal-vw, max)` so type scales
  with viewport width; floors protect phones, ceilings protect 4K.
- **`.beat-main` padding** — horizontal inset per `data-text-align` (15% default
  on narrow viewports, 5–30% by alignment). Fit uses `.beat-main` content width.
- **`.beat-main` scroll** — long beats scroll inside the main area above the
  footer; `#app` itself stays `overflow: hidden`. On append beats, if new content
  extends below the viewport, the last block scrolls into view. Replace beats
  reset scroll to the top. Page turns on click use the left/right edge zones only
  (keyboard: space / arrows).

## Debugging

In devtools, on a misfit beat:

1. **`.beat-main` client width** (minus padding) — available horizontal space for text.
2. **`.beat-line` inline `font-size`** — fit pass ran on a `nowrap` line.
3. **`#app.dataset.textAlign`** — `center` gives `.beat-text` full width;
   `left` lets the text box shrink to content (fit still uses `.beat-main` width).
4. **Growth sequence?** — check if `append-chain.isGrowthSeed(book, beatIndex)`
   is true for the beat before the append.

## Resize and fonts

`createTextFitter` refits on:

- `ResizeObserver` when `.beat-main` resizes (e.g. padding breakpoint, window drag)
- `document.fonts.ready` when Vollkorn loads (first paint may use fallback metrics)

Both re-run the same mode logic for the currently displayed beat.

## Center-reveal (vertically centered append sequences)

When a `replace` beat uses default vertical centering (`verticalAlign: 'center'`
or omitted) and the next beat(s) use `append/new-block`, the renderer
pre-renders all terminal blocks on the seed beat. Not-yet-revealed blocks get
class `beat-block--pending` (`visibility: hidden`) so they reserve layout space
without showing. Each append removes `pending` from the next block — earlier
lines stay at their final vertical position instead of being pushed up by flex
re-centering.

Top-anchored sequences (`top`, `top-center`) skip this and append blocks normally.

## Background crossfade (View Transitions)

Beat backgrounds render on a dedicated `.beat-background` layer (first child of
`#app`, `z-index: 0`) rather than on `#app` itself. The renderer paints the
beat's color onto that layer; book background-images (e.g. Fish's `card-fish-*`
zoom) target the layer too so they sit with the color instead of behind it.

On `replace` beats (except the first beat and silent `jumpTo` replay), the
scene update — text, media, and background color — runs inside
`document.startViewTransition()` via `withViewTransition`. The old snapshot is
captured before any DOM changes, so directional slide animations on
`beat-text` show the previous page sliding out. Font-size capture at the end of
`render()` still reads the final layout because the transition callback runs
synchronously before control returns.

Two elements carry a `view-transition-name`, putting each in its own snapshot
group (everything else stays in the default `root` group):

- **`.beat-background`** (`beat-background`) — crossfades old → new. The group,
  image-pair, and old/new pseudo-elements are retimed to `0.25s`. The layer is
  full-screen so there's no slide/resize, just an opacity crossfade.
- **`.beat-text`** (`beat-text`) — uses `:active-view-transition-type()` rules
  for directional slide animations (`page-forward` / `page-backward`) on replace
  beats where **both** the previous and next beat have text (`beat.text.length >
  0`). Image-only beats still crossfade their background but skip the text slide.

Media (background video) is **not** named, so it stays in `root` and uses the
default crossfade. To control it explicitly, give the `<video>` its own
`view-transition-name`.

All of this is gated on `@media (prefers-reduced-motion: no-preference)`. Under
reduced motion (or when the API is unavailable) `withViewTransition` skips the
transition entirely and paints synchronously. See `view-transition.ts`.

## Opening screen

An book may define an optional `opening: OpeningScreen` (`{ html, background?,
color? }`). When present, `controller.start()` shows it instead of rendering the
first beat. `renderer.renderOpening()` paints the opening colors (background on
the `.beat-background` layer, text color on `#app`) and injects the raw `html`
into a dedicated, scrollable `.opening` element (`position: absolute; inset: 0;
z-index: 4`).

Navigation is gated by a `started` flag in the controller: taps, clicks, and
`ArrowRight`/space do nothing while the opening is visible. The book begins only
when the `<button class="start-btn">` (see the `startButton` helper) is clicked,
which removes `.opening`, clears `#app[data-opening]`, and renders beat 0.

Deep links (`#<index>`) bypass the opening entirely — `started` is set true and
the controller jumps straight to the target beat. `restart()` always returns to
beat 0, not the opening, and `ArrowLeft` from beat 0 does not reopen it.
