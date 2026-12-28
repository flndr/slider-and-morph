/*
 * The guide's player: a link with data-live opens its minimal demo (guide/live/*.html, the real library running) in a dialog,
 * in an iframe whose window is the demo's scroller, with the page's source beside it on request.
 *
 *   <a class="go go--live" href="live/card.html" data-live="Card">Try it live</a>
 *   data-also="live/morph/setup.js"   further files to show under Source (comma separated)
 *
 * The link is a real link: without script, or with Ctrl, Meta or the middle button, it opens the demo page itself.
 * Escape closes the dialog only while the focus is on its bar: inside the demo, keys belong to the demo (Morph's Escape goes back).
 */
(function () {
  'use strict';
  var dlg, frame, title, body, source, sourceBtn, alone, current = null, opener = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function button(id, text) { var b = el('button', 'player__btn', text); b.type = 'button'; b.id = id; return b; }

  function build() {
    dlg = el('dialog', 'player');
    dlg.setAttribute('aria-labelledby', 'player-title');
    title = el('h2', 'player__title'); title.id = 'player-title';
    sourceBtn = button('player-source', 'Source'); sourceBtn.setAttribute('aria-pressed', 'false');
    var restart = button('player-restart', 'Restart');
    var close = button('player-close', 'Close');
    alone = el('a', 'player__btn player__alone', 'Open alone'); alone.target = '_blank'; alone.rel = 'noopener';
    var tools = el('div', 'player__tools'); tools.append(sourceBtn, restart, alone, close);
    var bar = el('header', 'player__bar'); bar.append(title, tools);
    frame = el('iframe', 'player__frame');
    source = el('div', 'player__source'); source.hidden = true; source.tabIndex = 0;
    body = el('div', 'player__body'); body.append(frame, source);
    dlg.append(bar, body);
    document.body.append(dlg);

    close.addEventListener('click', function () { dlg.close(); });
    restart.addEventListener('click', function () { if (current) { frame.src = current.href; frame.focus(); } });
    sourceBtn.addEventListener('click', function () { showSource(source.hidden); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // the backdrop
    dlg.addEventListener('close', function () {
      frame.src = 'about:blank';
      document.documentElement.style.overflow = '';
      if (opener) opener.focus();
      current = opener = null;
    });
    frame.addEventListener('load', function () { if (current && dlg.open) frame.focus(); });
  }

  function showSource(on) {
    source.hidden = !on;
    sourceBtn.setAttribute('aria-pressed', String(on));
    body.toggleAttribute('data-source', on);
    if (!on || !current || current.loaded) return;
    current.loaded = true;
    source.textContent = '';
    current.files.forEach(function (file) {
      var name = el('p', 'player__file', file);
      var code = el('pre', 'player__code', 'Loading…');
      source.append(name, code);
      fetch(file).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
        .then(function (text) { code.textContent = text.replace(/\s+$/, ''); })
        .catch(function () { code.textContent = 'The source could not be loaded here. Open the demo page itself and view its source.'; });
    });
  }

  function open(link) {
    if (!dlg) build();
    opener = link;
    var also = (link.getAttribute('data-also') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    current = { href: link.getAttribute('href'), files: [link.getAttribute('href')].concat(also), loaded: false };
    title.textContent = link.getAttribute('data-live') + ' · minimal demo';
    frame.title = link.getAttribute('data-live') + ', a minimal live demo';
    showSource(false);
    frame.src = current.href;
    alone.href = current.href;
    document.documentElement.style.overflow = 'hidden';
    dlg.showModal();
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[data-live]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!('showModal' in HTMLDialogElement.prototype)) return;
    e.preventDefault();
    open(link);
  });
})();
