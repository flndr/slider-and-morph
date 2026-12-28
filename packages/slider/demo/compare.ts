import { startDemo } from './chrome';

startDemo({}, { library: false });

const frame = (key: string) => document.querySelector<HTMLIFrameElement>(`[data-panel="${key}"]`)!;
const loaded = (f: HTMLIFrameElement) => new Promise<Window>(resolve => {
  const ok = () => f.contentWindow && f.contentDocument?.readyState === 'complete' && 'deck' in f.contentWindow;
  if (ok()) resolve(f.contentWindow!);
  else f.addEventListener('load', () => resolve(f.contentWindow!), { once: true });
});

const [L, R] = await Promise.all([loaded(frame('snap')), loaded(frame('slider'))]);

// which screen a panel shows: its screens are as tall as the panel
const at = (w: Window) => Math.round(w.scrollY / w.innerHeight);
let gesture: { snap: number; slider: number } | null = null, timer = 0, n = 0;
const record = (key: 'snap' | 'slider', moved: number) => {
  const ol = document.querySelector(`[data-counts="${key}"]`)!, li = document.createElement('li');
  li.textContent = `gesture ${n}: ${moved} ${moved === 1 ? 'screen' : 'screens'}`;
  if (moved === 1) li.className = 'one';
  ol.prepend(li);
  while (ol.children.length > 6) ol.lastElementChild!.remove();
};
// a gesture ends a second after its last event, when both panels have settled
const touchGesture = () => {
  if (!gesture) gesture = { snap: at(L), slider: at(R) };
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (!gesture) return;
    n++;
    record('snap', Math.abs(at(L) - gesture.snap));
    record('slider', Math.abs(at(R) - gesture.slider));
    gesture = null;
  }, 1000);
};

// the left panel's real wheel events go to the right panel, at the same point, as they happen
L.addEventListener('wheel', e => {
  const { deltaX, deltaY } = e; // read the deltas first: Firefox then reports pixels
  const target = R.document.elementFromPoint(e.clientX, e.clientY) ?? R.document.body;
  target.dispatchEvent(new (R as typeof window).WheelEvent('wheel', {
    deltaX, deltaY, deltaMode: e.deltaMode, clientX: e.clientX, clientY: e.clientY,
    shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, bubbles: true, cancelable: true,
  }));
  touchGesture();
}, { passive: true });

// and its keys
L.addEventListener('keydown', e => {
  R.document.body.dispatchEvent(new (R as typeof window).KeyboardEvent('keydown', {
    key: e.key, code: e.code, shiftKey: e.shiftKey, repeat: e.repeat, bubbles: true, cancelable: true,
  }));
  touchGesture();
});
