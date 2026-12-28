import { startDemo } from './chrome';

startDemo({ progress: true });

// the line under the header shows --slider-page
document.querySelector('.bar')!.insertAdjacentHTML('beforeend', '<i class="page-line" aria-hidden="true"></i>');

// the numbers in the corners: each screen's or slide's own --slider-p, and the running move's --slider-progress
const outs = Array.from(document.querySelectorAll<HTMLElement>('[data-p]'));
const num = (v: string) => { const n = parseFloat(v) || 0; return (n < 0 ? '−' : n > 0 ? '+' : ' ') + Math.abs(n).toFixed(2); };
let raf = 0;
const print = () => {
  raf = 0;
  const move = getComputedStyle(document.documentElement).getPropertyValue('--slider-progress');
  for (const o of outs) {
    const host = o.closest<HTMLElement>('[data-slider-slides] > *, [data-slider-section]')!;
    o.textContent = `--slider-p ${num(getComputedStyle(host).getPropertyValue('--slider-p'))} · move ${move.trim() ? parseFloat(move).toFixed(2) : '—'}`;
  }
};
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(print); }, { capture: true, passive: true });
print();
