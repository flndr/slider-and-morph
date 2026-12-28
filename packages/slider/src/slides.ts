/** Horizontal slides of one section: a native overflow-x container whose scrollLeft we animate (S1–S5). */
import { clamp, devicePx, linear, tween, written, type Ease, type Tween } from './animate';
import { hasScrollEnd } from './input';
import type { SlideDetail, Trigger } from './types';

export interface StripContext {
  section: number;
  sectionElement: HTMLElement;
  on(): boolean;
  settle(): boolean;
  timing(): { ms: number; ease: Ease };
  emit(type: 'slider:slide-leave' | 'slider:slide-arrive', detail: SlideDetail, cancelable?: boolean): boolean;
  /** A slide arrived: write the hash. */
  arrived(): void;
  focus(el: HTMLElement): void;
  /** The running slide move's eased progress, 0 → 1 (L1). */
  progress(p: number): void;
}

export interface Strip {
  readonly box: HTMLElement;
  readonly slides: HTMLElement[];
  readonly index: number;
  readonly moving: boolean;
  /** Where the strip is (the last place we put it, while iOS still reports an older one). */
  x(): number;
  /** Where slide i starts, as the strip's scrollLeft. */
  leftOf(i: number): number;
  /** `ms` overrides the duration (L4, L5); reduced motion still wins. */
  go(to: number, trigger: Trigger, instant?: boolean, ms?: number): Promise<boolean>;
  /** Shortens the running move (L4). */
  retime(ms: number): void;
  /** Stops the running move where it is (a drag grabbed it). */
  stop(): void;
  /** Scrolls the strip to x at once, as our own scroll (a drag follows the finger). */
  setX(x: number): void;
  realign(): void;
  destroy(): void;
}

export function strip(box: HTMLElement, ctx: StripContext): Strip {
  const slides = Array.from(box.children) as HTMLElement[];
  const sec = ctx.sectionElement;
  const q = (s: string) => Array.from(sec.querySelectorAll<HTMLElement>(s));
  const prev = q('[data-slider-slide="prev"]'), next = q('[data-slider-slide="next"]'), dots = q('[data-slider-slide-to]');
  let index = 0, moving = false, run: Tween | null = null, runDetail: SlideDetail | null = null, timer = 0, raf = 0;
  const own = written(() => box.scrollLeft); // where we put the strip, which iOS reports late

  // measured from the strip's padding edge: clientLeft is its left border
  const leftOf = (i: number) => clamp(
    devicePx(box.scrollLeft + slides[i].getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientLeft),
    0, box.scrollWidth - box.clientWidth,
  );
  const nearest = () => {
    const x = own.at();
    let best = index, bd = Math.abs(leftOf(index) - x);
    slides.forEach((_, i) => { const d = Math.abs(leftOf(i) - x); if (d < bd - 1) { bd = d; best = i; } });
    return best;
  };
  const setX = (x: number) => { box.scrollTo({ left: x, behavior: 'instant' }); own.add(x); };
  const detail = (from: number, to: number, trigger: Trigger, duration = 0): SlideDetail => ({
    section: ctx.section, sectionElement: sec, from, to, fromSlide: slides[from], toSlide: slides[to],
    direction: to > from ? 'right' : to < from ? 'left' : 'none', trigger, duration,
  });
  // aria-disabled, not disabled: a disabled button would drop the focus of whoever just pressed it
  const mark = (i: number) => {
    index = i;
    slides.forEach((el, j) => { el.toggleAttribute('data-slider-current', j === i); if (j === i) el.setAttribute('data-slider-seen', ''); });
    dots.forEach(d => d.setAttribute('aria-current', String(Number(d.dataset.sliderSlideTo) === i)));
    prev.forEach(b => b.setAttribute('aria-disabled', String(i === 0)));
    next.forEach(b => b.setAttribute('aria-disabled', String(i === slides.length - 1)));
  };
  /** While the library is off the strip keeps its CSS snap, which would catch every frame of a move: lift it for the move. */
  const liftSnap = () => {
    const s = box.style, v = s.getPropertyValue('scroll-snap-type'), p = s.getPropertyPriority('scroll-snap-type');
    s.setProperty('scroll-snap-type', 'none');
    return () => (v ? s.setProperty('scroll-snap-type', v, p) : s.removeProperty('scroll-snap-type'));
  };

  const go = (target: number, trigger: Trigger, instant = false, duration?: number) => new Promise<boolean>(resolve => {
    const to = clamp(target, 0, slides.length - 1), from = index, x = leftOf(to);
    if (to === from && Math.abs(own.at() - x) < 1) return resolve(true);
    const t = instant ? { ms: 0, ease: linear } : ctx.timing();
    const ms = t.ms === 0 ? 0 : duration ?? t.ms;
    const d = detail(from, to, trigger, Math.round(ms));
    if (to !== from && !ctx.emit('slider:slide-leave', d, true)) return resolve(false);
    run?.stop();
    const hadFocus = to !== from && slides[from].contains(document.activeElement);
    mark(to);
    if (hadFocus) ctx.focus(slides[to]);
    const unlift = ctx.on() ? null : liftSnap();
    const x0 = own.at();
    moving = true;
    own.add(box.scrollLeft);
    own.add(x0);
    box.setAttribute('data-slider-moving', '');
    ctx.progress(0);
    runDetail = d;
    const tw = tween(x0, x, ms, t.ease, v => { setX(v); ctx.progress(x === x0 ? 1 : (v - x0) / (x - x0)); }, arrived => {
      moving = false;
      box.removeAttribute('data-slider-moving');
      run = runDetail = null;
      unlift?.();
      if (arrived && to !== from) { ctx.emit('slider:slide-arrive', d); ctx.arrived(); }
      resolve(arrived);
    });
    if (moving) run = tw;
  });

  /** The strip was scrolled by something else (a swipe while off, focus, the browser): follow it, and when on, settle. */
  const track = (align: boolean) => {
    const n = nearest();
    if (n !== index) {
      const d = detail(index, n, ctx.on() ? 'settle' : 'scroll');
      ctx.emit('slider:slide-leave', d);
      mark(n);
      ctx.emit('slider:slide-arrive', d);
      ctx.arrived();
    }
    if (align && ctx.settle() && Math.abs(leftOf(n) - own.at()) > 1) void go(n, 'settle');
  };
  const onScroll = () => {
    if (own.ours()) return; // our own frame, perhaps reported late
    own.clear();
    if (moving) run?.stop();
    if (!ctx.on()) {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; track(false); });
      return;
    }
    clearTimeout(timer);
    if (!hasScrollEnd()) timer = window.setTimeout(() => track(true), 150);
  };
  const onScrollEnd = () => { if (!moving) track(ctx.on()); };
  const onClick = (e: MouseEvent) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-slider-slide],[data-slider-slide-to]') : null;
    if (!b || !sec.contains(b)) return;
    e.preventDefault();
    if (b.getAttribute('aria-disabled') === 'true') return;
    const to = b.dataset.sliderSlideTo != null ? Number(b.dataset.sliderSlideTo) : index + (b.dataset.sliderSlide === 'next' ? 1 : -1);
    void go(to, 'control');
  };

  box.addEventListener('scroll', onScroll, { passive: true });
  box.addEventListener('scrollend', onScrollEnd);
  sec.addEventListener('click', onClick);
  mark(nearest());

  return {
    box, slides,
    get index() { return index; },
    get moving() { return moving; },
    leftOf,
    x: () => own.at(),
    go,
    retime(ms) { if (!run || !runDetail) return; run.retime(ms); runDetail.duration = Math.min(runDetail.duration, Math.round(ms)); },
    stop() { run?.stop(); },
    setX,
    realign() {
      if (moving || !ctx.on()) return;
      const x = leftOf(index);
      if (Math.abs(x - own.at()) > 0.5) setX(x);
    },
    destroy() {
      run?.stop();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      box.removeEventListener('scroll', onScroll);
      box.removeEventListener('scrollend', onScrollEnd);
      sec.removeEventListener('click', onClick);
      slides.forEach(el => { el.removeAttribute('data-slider-current'); el.removeAttribute('data-slider-seen'); });
      dots.forEach(d => d.removeAttribute('aria-current'));
      [...prev, ...next].forEach(b => b.removeAttribute('aria-disabled'));
      box.removeAttribute('data-slider-moving');
    },
  };
}
