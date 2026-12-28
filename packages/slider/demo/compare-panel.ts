import { slider } from '../src/index';
import './params';

// ?mode=snap: the browser's own CSS snap only. ?mode=slider: slider on the same page.
const on = new URLSearchParams(location.search).get('mode') === 'slider';
document.querySelectorAll('[data-mode]').forEach(el => { el.textContent = on ? 'slider' : 'CSS scroll-snap'; });
window.deck = on ? slider(document.querySelector('main')!, { hash: false }) : null;
