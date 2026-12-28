/** What started a move. `scroll` is passive tracking while the library is off; `settle` follows a scroll the library did not make. */
export type Trigger = 'wheel' | 'touch' | 'drag' | 'key' | 'link' | 'control' | 'hash' | 'focus' | 'api' | 'settle' | 'scroll';

export interface Options {
  /** Selector for the sections, matched inside the root. Default `[data-slider-section]`. */
  sections?: string;
  /** Selector for a slides container inside a section; its element children are the slides. Default `[data-slider-slides]`. */
  slides?: string;
  /** Media query under which the library takes over wheel, touch and keys. Outside it the page scrolls natively and the library only tracks. Default `all`. */
  when?: string;
  /** Move duration in ms. Default: `--slider-duration` on the root, else 700. */
  duration?: number;
  /** Move easing: a CSS timing function or a function of progress. Default: `--slider-easing` on the root, else `cubic-bezier(.7, 0, .2, 1)`. */
  easing?: string | ((t: number) => number);
  /** Force instant moves (true) or animated ones (false). Default: follows `prefers-reduced-motion`. */
  reducedMotion?: boolean;
  /** What the URL hash does when a move arrives. Default `replace`. */
  hash?: 'replace' | 'push' | false;
  /** After a scroll the library did not make (scrollbar, find in page, focus), move onto the nearest section. Default true. */
  settle?: boolean;
  /** Extra selector: wheel, touch and keys inside it are left to the browser (as `[data-slider-native]`). */
  ignore?: string;
  /** A pause longer than this (ms) between wheel events starts a new gesture. Default 200, as fullPage. */
  gestureGap?: number;
  /** The smallest wheel delta (px) that counts as intent. Default 4. */
  minDelta?: number;
  /** Swipe distance that moves, as a fraction of the viewport. Default 0.05, as fullPage. */
  touchThreshold?: number;
  /** Write the progress values `--slider-p`, `--slider-d` (each section and slide), `--slider-progress` and `--slider-page` (`<html>`) every frame (L1). Default false. */
  progress?: boolean;
  /** 0…1: the strongest gestures move in (1 − fast) × duration; keys and links always take the full duration (L4). Default 0, off. */
  fast?: number;
  /** The page follows a finger (`'touch'`), or a finger and the mouse (`'pointer'`), and goes on or back on release (L5). Default false: a swipe past `touchThreshold` moves. */
  drag?: false | 'touch' | 'pointer';
  /** Called with every wheel and touch decision; for the demo's debug overlay. */
  debug?: (info: DebugInfo) => void;
}

/** Why an input event did or did not move. */
export type Decision =
  | 'move'    // started a move
  | 'inner'   // scrolled inside a section taller than the viewport
  | 'native'  // left to the browser: a nested scroller can still scroll that way
  | 'busy'    // a move is running
  | 'tail'    // the coasting rest of a gesture that already moved
  | 'edge'    // reached the edge of a tall section or scroller; the next gesture moves on
  | 'small';  // too small to mean anything

export interface DebugInfo {
  t: number;
  source: 'wheel' | 'touch' | 'drag';
  axis: 'x' | 'y';
  delta: number;
  fresh: boolean;
  intent: boolean;
  decision: Decision;
}

export interface MoveDetail {
  from: number;
  to: number;
  fromSection: HTMLElement;
  toSection: HTMLElement;
  direction: 'up' | 'down' | 'none';
  trigger: Trigger;
  /** ms the move takes (L4 can shorten it in its first 60 ms; `slider:arrive` has the final value). */
  duration: number;
}

/** Input tried to go past the first or last section or slide (L3). */
export interface EdgeDetail {
  edge: 'top' | 'bottom' | 'left' | 'right';
  trigger: Trigger;
  section: number;
  slide: number | null;
}

export interface SlideDetail {
  section: number;
  sectionElement: HTMLElement;
  from: number;
  to: number;
  fromSlide: HTMLElement;
  toSlide: HTMLElement;
  direction: 'left' | 'right' | 'none';
  trigger: Trigger;
  duration: number;
}

export interface GoToOptions {
  /** Slide to show in the target section. */
  slide?: number;
  /** Jump without animation. */
  instant?: boolean;
}

export interface Slider {
  /** True while the library takes over the input (`when` matches and not disabled). */
  readonly enabled: boolean;
  readonly moving: boolean;
  /** Index of the current section. */
  readonly current: number;
  readonly sections: readonly HTMLElement[];
  /** Current slide of a section (default: the current one); 0 if it has no slides. */
  slide(section?: number): number;
  /** The promise resolves true on arrival, false when the move was cancelled or interrupted. */
  next(): Promise<boolean>;
  prev(): Promise<boolean>;
  /** A section index, an id (with or without #) or an element inside a section. */
  goTo(target: number | string | Element, options?: GoToOptions): Promise<boolean>;
  nextSlide(): Promise<boolean>;
  prevSlide(): Promise<boolean>;
  goToSlide(index: number, options?: { section?: number; instant?: boolean }): Promise<boolean>;
  /** Change options live. */
  set(options: Options): void;
  /** Follow `when` again after disable(). */
  enable(): void;
  /** Hand the input back to the browser until enable(); tracking goes on. */
  disable(): void;
  /** Re-read sections, slides and indicator links after the DOM changed. */
  refresh(): void;
  /** Remove every listener, attribute and inline style the library added. */
  destroy(): void;
}

declare global {
  interface HTMLElementEventMap {
    'slider:leave': CustomEvent<MoveDetail>;
    'slider:arrive': CustomEvent<MoveDetail>;
    'slider:slide-leave': CustomEvent<SlideDetail>;
    'slider:slide-arrive': CustomEvent<SlideDetail>;
    'slider:toggle': CustomEvent<{ enabled: boolean }>;
    'slider:edge': CustomEvent<EdgeDetail>;
  }
}
