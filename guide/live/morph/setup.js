// The one script every page here loads. A page that Morph swaps in arrives without running its own scripts, so this one
// sets up whatever <main> holds now: once on load, and again after every swap.
// in a project: import { morph } from '@flndr/morph'; import { gallery, lift, dive } from '@flndr/morph/gallery';
const { morph, gallery, lift, dive } = MORPH;

let galleries = [];
function setUp() {
  galleries.forEach((g) => g.destroy()); // the last page's
  galleries = [...document.querySelectorAll('[data-gallery]')].map((el) => gallery(el));
  // a page without a Cover is one that others open from: remember it as the way up (window.name outlives a page load)
  if (!document.querySelector('main [data-cover]')) window.name = location.href;
}

morph({
  transitions: { lift, dive }, // Reveal is built in
  // where Escape goes on a page that was loaded directly; without it, to the page's <link rel="up">
  up: () => (window.name.includes('://') ? window.name : null),
});
setUp();
document.addEventListener('morph:swap', setUp);
