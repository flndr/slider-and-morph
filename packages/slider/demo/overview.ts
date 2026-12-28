import { startDemo } from './chrome';

startDemo({ progress: true });

// Enter opens the demo on screen (when the focus is on the page itself, not on a link or button)
document.addEventListener('keydown', e => {
  const t = e.target as Element;
  if (e.key !== 'Enter' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (t !== document.body && !t.matches('[data-slider-section]')) return;
  const deck = window.deck;
  const link = deck?.sections[deck.current]?.querySelector<HTMLAnchorElement>('[data-open]');
  if (link) location.href = link.href;
});
