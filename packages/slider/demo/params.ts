import type { Slider, Options } from '../src/index';

declare global { interface Window { deck: Slider | null } }

/** Options from the query string, so tests and links can start in a given state: ?duration=300&when=…&hash=push&settle=0&motion=reduce&gap=200 */
export function optionsFromQuery(): Options {
  const q = new URLSearchParams(location.search);
  const opts: Options = {};
  if (q.has('duration')) opts.duration = Number(q.get('duration'));
  if (q.has('when')) opts.when = q.get('when')!;
  if (q.has('hash')) opts.hash = q.get('hash') === 'false' ? false : (q.get('hash') as 'replace' | 'push');
  if (q.has('settle')) opts.settle = q.get('settle') !== '0';
  if (q.has('motion')) opts.reducedMotion = q.get('motion') === 'reduce';
  if (q.has('gap')) opts.gestureGap = Number(q.get('gap'));
  return opts;
}

export const pad = (n: number) => String(n).padStart(2, '0');
