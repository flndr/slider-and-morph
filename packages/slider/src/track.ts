/**
 * Track (CATALOGUE.md; page to card): the two ways a track takes the page's position. With the CSS in track.css.
 *
 * Step (as written): the stage and its steps are sections, one gesture moves one stop, the stage's --slider-p is the position.
 * Scrub: the track becomes one tall section the wheel scrolls through, and its --slider-in (the slider's L6) is the position.
 * Call before the slider starts (or refresh() it after): it moves the section attributes, the id and the label.
 */
export type TrackMode = 'step' | 'scrub';

export function tracks(root: ParentNode, mode: TrackMode): void {
  if (mode !== 'scrub') return;
  for (const t of root.querySelectorAll<HTMLElement>('[data-track]')) {
    const stage = t.querySelector<HTMLElement>('[data-track-stage]');
    if (!stage) continue;
    t.setAttribute('data-slider-section', '');
    if (stage.id) t.id = stage.id;
    const label = stage.getAttribute('aria-label');
    if (label) t.setAttribute('aria-label', label);
    for (const s of t.querySelectorAll<HTMLElement>('[data-track-stage], [data-track-step]')) {
      s.removeAttribute('data-slider-section');
      s.removeAttribute('id');
      s.removeAttribute('aria-label');
    }
    for (const s of t.querySelectorAll<HTMLElement>('[data-track-step]')) s.setAttribute('aria-hidden', 'true');
  }
}
