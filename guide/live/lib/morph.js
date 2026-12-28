/* @flndr/morph as a plain script: MORPH.morph, MORPH.gallery, MORPH.lift, MORPH.dive, MORPH.reveal. Built by guide/build-lib.mjs from packages/morph/src. */
var MORPH = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    dive: () => dive,
    gallery: () => gallery,
    lift: () => lift,
    morph: () => morph,
    reveal: () => reveal
  });

  // packages/morph/src/ease.ts
  var linear = (t) => t;
  var KEYWORDS = {
    linear: [0, 0, 1, 1],
    ease: [0.25, 0.1, 0.25, 1],
    "ease-in": [0.42, 0, 1, 1],
    "ease-out": [0, 0, 0.58, 1],
    "ease-in-out": [0.42, 0, 0.58, 1]
  };
  function bezier(x1, y1, x2, y2) {
    if (x1 === y1 && x2 === y2) return linear;
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const slope = (t) => (3 * ax * t + 2 * bx) * t + cx;
    const solve = (x) => {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x, d = slope(t);
        if (Math.abs(e) < 1e-6) return t;
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      let lo = 0, hi = 1;
      t = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-6) break;
        if (x > v) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      return t;
    };
    return (x) => x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x));
  }
  function parseEasing(value) {
    const v = value.trim().toLowerCase();
    if (KEYWORDS[v]) return bezier(...KEYWORDS[v]);
    const m = /^cubic-bezier\(([^)]+)\)$/.exec(v);
    if (!m) return null;
    const n = m[1].split(",").map(Number);
    const ok = n.length === 4 && n.every(Number.isFinite) && n[0] >= 0 && n[0] <= 1 && n[2] >= 0 && n[2] <= 1;
    return ok ? bezier(n[0], n[1], n[2], n[3]) : null;
  }
  function parseDuration(value) {
    const m = /^([\d.]+)(ms|s)$/.exec(value.trim());
    return m ? parseFloat(m[1]) * (m[2] === "s" ? 1e3 : 1) : null;
  }
  function tween(from, to, ms, ease, set, done) {
    let raf = 0, over = false, t0 = performance.now(), dur = ms;
    const end = (arrived) => {
      if (over) return;
      over = true;
      cancelAnimationFrame(raf);
      done(arrived);
    };
    const frame = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      set(p >= 1 ? to : from + (to - from) * ease(p));
      if (p < 1) raf = requestAnimationFrame(frame);
      else end(true);
    };
    if (ms <= 0 || Math.abs(to - from) < 0.5) {
      set(to);
      end(true);
    } else raf = requestAnimationFrame(frame);
    return {
      stop: () => end(false),
      retime(next) {
        if (over || next >= dur) return;
        const now = performance.now(), p = Math.min(1, (now - t0) / dur);
        dur = Math.max(1, next);
        t0 = now - p * dur;
      }
    };
  }

  // packages/morph/src/morph.ts
  var strip = (u) => u.split("#")[0];
  var same = (a, b) => strip(new URL(a, location.href).href) === strip(new URL(b, location.href).href);
  var viewport = () => [document.documentElement.clientWidth, document.documentElement.clientHeight];
  function coverLayer(cover, z = 9) {
    const layer = document.createElement("div");
    layer.setAttribute("data-morph-layer", "");
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { position: "fixed", inset: "0", zIndex: String(z), overflow: "hidden", pointerEvents: "none" });
    layer.append(cover);
    document.body.append(layer);
    return layer;
  }
  var insetFrom = (r, k) => {
    const [w, h] = viewport(), m = 1 - k;
    return `inset(${r.top * m}px ${(w - r.right) * m}px ${(h - r.bottom) * m}px ${r.left * m}px)`;
  };
  var reveal = {
    async open(from, cover, ctx) {
      const box = (from.querySelector("[data-porthole]") ?? from).getBoundingClientRect();
      const layer = ctx.layer(cover);
      layer.style.clipPath = insetFrom(box, 0);
      await ctx.play((p) => {
        layer.style.clipPath = insetFrom(box, p);
      });
      return () => layer.remove();
    },
    async close(to, layer, ctx) {
      const box = (to.querySelector("[data-porthole]") ?? to).getBoundingClientRect();
      await ctx.play((p) => {
        layer.style.clipPath = insetFrom(box, 1 - p);
      });
      layer.remove();
    }
  };
  function morph(options = {}) {
    const o = { root: "main", links: "a[data-morph]", cover: "[data-cover]", fallback: "reveal", escape: true, layer: 9, ...options };
    const transitions = { reveal, ...o.transitions };
    const rootEl = () => document.querySelector(o.root);
    const css = (n) => getComputedStyle(rootEl() ?? document.documentElement).getPropertyValue(n);
    const duration = () => o.duration ?? parseDuration(css("--slider-duration")) ?? 700;
    const ease = () => typeof o.easing === "function" ? o.easing : parseEasing(o.easing ?? css("--slider-easing")) ?? bezier(0.7, 0, 0.2, 1);
    const still = () => o.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = () => {
      const ms = duration(), e = ease(), s = still();
      return {
        duration: ms,
        ease: e,
        still: s,
        layer: (cover) => coverLayer(cover, o.layer),
        play: (fn, d = ms) => new Promise((done) => {
          if (s || d <= 0) {
            fn(1);
            done();
            return;
          }
          tween(0, 1e3, d, e, (v) => fn(v / 1e3), () => done());
        })
      };
    };
    let busy = false;
    let here = { url: location.href, state: history.state ?? {} };
    let up = document.querySelector('link[rel="up"]')?.href ?? null;
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const cache = /* @__PURE__ */ new Map();
    const load = (url) => {
      const key = strip(new URL(url, location.href).href);
      if (!cache.has(key)) {
        const p = fetch(key, { credentials: "same-origin" }).then((r) => r.ok ? r.text() : Promise.reject(new Error(`${r.status} ${key}`)));
        p.catch(() => cache.delete(key));
        cache.set(key, p);
      }
      return cache.get(key);
    };
    const parse = (html, url) => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const base = new URL(url, location.href).href, abs = (v) => new URL(v, base).href;
      const root = doc.querySelector(o.root);
      if (!root) throw new Error(`no ${o.root} in ${url}`);
      for (const el of root.querySelectorAll("[src], [href], [srcset], [poster]")) {
        for (const a of ["src", "href", "poster"]) {
          const v = el.getAttribute(a);
          if (v && !v.startsWith("#") && !/^[a-z]+:/i.test(v)) el.setAttribute(a, abs(v));
        }
        const set = el.getAttribute("srcset");
        if (set) el.setAttribute("srcset", set.split(",").map((s) => {
          const [u, d] = s.trim().split(/\s+/);
          return [abs(u), d].filter(Boolean).join(" ");
        }).join(", "));
      }
      const styles = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).map((l) => abs(l.getAttribute("href")));
      const upHref = doc.querySelector('link[rel="up"]')?.getAttribute("href");
      const attrs = (o.htmlAttributes ?? []).map((a) => [a, doc.documentElement.getAttribute(a)]);
      return { root, title: doc.title, styles, up: upHref ? abs(upHref) : null, attrs };
    };
    const decode = (el) => Promise.race([
      Promise.all(Array.from(el.querySelectorAll("img")).map((i) => i.decode().catch(() => void 0))),
      new Promise((r) => setTimeout(r, 600))
    ]);
    const swap = async (page, url, direction, kind) => {
      const have = new Set(Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((l) => l.href));
      await Promise.all(page.styles.filter((h) => !have.has(h)).map((h) => new Promise((done) => {
        const l = document.createElement("link");
        l.rel = "stylesheet";
        l.href = h;
        l.onload = l.onerror = done;
        document.head.append(l);
      })));
      const root = rootEl(), next = document.importNode(page.root, true);
      for (const a of Array.from(root.attributes)) root.removeAttribute(a.name);
      for (const a of Array.from(next.attributes)) root.setAttribute(a.name, a.value);
      root.replaceChildren(...Array.from(next.childNodes));
      document.title = page.title;
      up = page.up;
      for (const [a, v] of page.attrs) {
        if (v === null) document.documentElement.removeAttribute(a);
        else document.documentElement.setAttribute(a, v);
      }
      root.dispatchEvent(new CustomEvent("morph:swap", { bubbles: true, detail: { url, direction, kind } }));
    };
    const event = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
    const linkTo = (url) => Array.from(document.querySelectorAll(o.links)).find((a) => same(a.href, url)) ?? null;
    const kindOf = (a) => a?.dataset.morph || o.fallback;
    const coverOf = () => rootEl()?.querySelector(o.cover) ?? null;
    const open = async (url, from, kind, push) => {
      const t = transitions[kind];
      const page = parse(await load(url), url);
      const cover = page.root.querySelector(o.cover);
      if (!t || !from || !cover) {
        if (push) history.pushState({}, "", url);
        here = { url: location.href, state: history.state ?? {} };
        await swap(page, url, "none", null);
        scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      const layerCover = document.importNode(cover, true);
      await decode(layerCover);
      history.replaceState({ ...history.state ?? {}, y: scrollY }, "");
      const cleanup = await t.open(from, layerCover, ctx());
      const entry = { morph: { kind, from: location.href } };
      if (push) history.pushState(entry, "", url);
      here = { url: location.href, state: history.state ?? entry };
      await swap(page, url, "forward", kind);
      scrollTo({ top: 0, behavior: "instant" });
      cleanup?.();
    };
    const back = async (url, left, kind, y, push = false) => {
      const page = parse(await load(url), url);
      const cover = coverOf();
      let layer = null;
      if (cover) {
        layer = coverLayer(cover.cloneNode(true), o.layer);
        if (scrollY > 2) {
          layer.style.opacity = "0";
          await ctx().play((p) => {
            layer.style.opacity = String(p);
          }, Math.min(220, duration() / 3));
        }
      }
      if (push) history.pushState({}, "", url);
      here = { url: location.href, state: history.state ?? {} };
      await swap(page, url, "back", kind);
      const named = y ? null : document.getElementById(decodeURIComponent(new URL(url, location.href).hash.slice(1)));
      scrollTo({ top: named ? named.getBoundingClientRect().top + scrollY : y, behavior: "instant" });
      const to = linkTo(left), t = transitions[kind ?? kindOf(to)];
      if (layer && t && to) await t.close(to, layer, ctx());
      else if (layer) {
        const l = layer;
        await ctx().play((p) => {
          l.style.opacity = String(1 - p);
        }, 200);
        l.remove();
      }
    };
    const upUrl = () => {
      const u = o.up?.() ?? up;
      return u && !same(u, location.href) ? u : null;
    };
    const run = async (job, fail) => {
      if (busy) return;
      busy = true;
      document.documentElement.setAttribute("data-morph-busy", "");
      event("morph:start", {});
      try {
        await job();
      } catch (err) {
        console.warn("morph:", err);
        fail?.();
      } finally {
        busy = false;
        document.documentElement.removeAttribute("data-morph-busy");
        document.querySelectorAll("[data-morph-layer]").forEach((l) => l.remove());
        event("morph:done", { url: location.href });
      }
    };
    const go = (url, opts = {}) => {
      const from = opts.from ?? linkTo(url);
      return run(() => open(url, from, opts.kind ?? kindOf(from), true), () => {
        location.href = url;
      });
    };
    const close = () => {
      const p = here.state.morph;
      if (p && history.length > 1) {
        history.back();
        return Promise.resolve();
      }
      const target = upUrl(), left = location.href;
      if (!target) return Promise.resolve();
      return run(() => back(target, left, null, 0, true), () => {
        location.href = target;
      });
    };
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.(o.links);
      if (!a || a.target === "_blank" || a.hasAttribute("download") || new URL(a.href).origin !== location.origin) return;
      e.preventDefault();
      void go(a.href, { from: a });
    };
    const onHint = (e) => {
      const a = e.target.closest?.(o.links);
      if (a && new URL(a.href).origin === location.origin) load(a.href).catch(() => void 0);
    };
    const onKey = (e) => {
      if (!o.escape || e.key !== "Escape" || e.defaultPrevented || busy || document.querySelector("dialog[open]")) return;
      const t = e.target;
      if (t.closest?.("input, textarea, select, [contenteditable]")) return;
      if (!here.state.morph && !upUrl()) return;
      e.preventDefault();
      void close();
    };
    const onPop = (e) => {
      const left = here, arrived = { url: location.href, state: e.state ?? {} };
      if (same(left.url, arrived.url)) {
        here = arrived;
        return;
      }
      const lp = left.state.morph, ap = arrived.state.morph;
      here = arrived;
      if (busy) {
        location.reload();
        return;
      }
      if (lp && same(lp.from, arrived.url)) void run(() => back(arrived.url, left.url, lp.kind, arrived.state.y ?? 0), () => location.reload());
      else if (ap && same(ap.from, left.url)) void run(() => open(arrived.url, linkTo(arrived.url), ap.kind, false), () => location.reload());
      else void run(async () => {
        await swap(parse(await load(arrived.url), arrived.url), arrived.url, "none", null);
        scrollTo({ top: arrived.state.y ?? 0, behavior: "instant" });
      }, () => location.reload());
    };
    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onHint, { passive: true });
    document.addEventListener("focusin", onHint);
    document.addEventListener("touchstart", onHint, { passive: true });
    document.addEventListener("keydown", onKey);
    addEventListener("popstate", onPop);
    load(location.href).catch(() => void 0);
    return {
      go,
      close,
      get busy() {
        return busy;
      },
      use(name, t) {
        transitions[name] = t;
      },
      destroy() {
        document.removeEventListener("click", onClick);
        document.removeEventListener("pointerover", onHint);
        document.removeEventListener("focusin", onHint);
        document.removeEventListener("touchstart", onHint);
        document.removeEventListener("keydown", onKey);
        removeEventListener("popstate", onPop);
        history.scrollRestoration = restoration;
      }
    };
  }

  // packages/morph/src/gallery.ts
  var viewport2 = () => [document.documentElement.clientWidth, document.documentElement.clientHeight];
  var viewOf = (tile) => tile.querySelector("[data-tile-view]") ?? tile;
  var tileOf = (el) => el.closest("[data-tile]") ?? el;
  var galleryOf = (el) => el.closest("[data-gallery]");
  function gallery(el, options = {}) {
    const wide = options.layout ?? el.dataset.gallery ?? "grid";
    const narrow = options.narrow ?? el.dataset.galleryNarrow ?? wide;
    const mq = matchMedia(options.narrowQuery ?? "(max-width: 760px)");
    let layout = wide;
    const tiles = Array.from(el.querySelectorAll("[data-tile]"));
    const views = tiles.map(viewOf);
    const scale = () => {
      const [w, h] = viewport2();
      el.style.setProperty("--gallery-w", `${w}px`);
      el.style.setProperty("--gallery-h", `${h}px`);
      el.style.setProperty("--gallery-ratio", `${w} / ${h}`);
      for (const v of views) v.style.setProperty("--tile-scale", String(v.clientWidth / (w || 1)));
    };
    const apply = () => {
      layout = mq.matches ? narrow : wide;
      el.dataset.galleryLayout = layout;
      scale();
    };
    const ro = new ResizeObserver(scale);
    views.forEach((v) => ro.observe(v));
    addEventListener("resize", scale);
    mq.addEventListener("change", apply);
    apply();
    return {
      get layout() {
        return layout;
      },
      tiles,
      refresh: apply,
      destroy() {
        ro.disconnect();
        removeEventListener("resize", scale);
        mq.removeEventListener("change", apply);
      }
    };
  }
  var reach = (tile) => {
    const box = galleryOf(tile), view = viewOf(tile);
    if (box && box.scrollWidth > box.clientWidth && /auto|scroll/.test(getComputedStyle(box).overflowX)) {
      const b = box.getBoundingClientRect(), r2 = view.getBoundingClientRect();
      if (r2.left < b.left) box.scrollLeft -= b.left - r2.left;
      else if (r2.right > b.right) box.scrollLeft += r2.right - b.right;
    }
    const r = view.getBoundingClientRect(), h = document.documentElement.clientHeight;
    if (r.top < 0) scrollBy({ top: r.top, behavior: "instant" });
    else if (r.bottom > h) scrollBy({ top: Math.min(r.top, r.bottom - h), behavior: "instant" });
  };
  var pose = (layer, r, p) => {
    const [w] = viewport2(), s = r.width / (w || 1), k = s + (1 - s) * p;
    layer.style.transformOrigin = "0 0";
    layer.style.transform = `translate(${r.left * (1 - p)}px, ${r.top * (1 - p)}px) scale(${k})`;
  };
  var others = (tile) => Array.from(galleryOf(tile)?.querySelectorAll("[data-tile]") ?? []).filter((t) => t !== tile);
  var lift = {
    async open(from, cover, ctx) {
      const tile = tileOf(from), view = viewOf(tile), r = view.getBoundingClientRect(), rest = others(tile);
      const layer = ctx.layer(cover);
      pose(layer, r, 0);
      view.style.visibility = "hidden";
      await ctx.play((p) => {
        pose(layer, r, p);
        rest.forEach((t) => {
          t.style.opacity = String(1 - p);
        });
      });
      return () => layer.remove();
    },
    async close(to, layer, ctx) {
      const tile = tileOf(to), view = viewOf(tile), rest = others(tile);
      reach(tile);
      const r = view.getBoundingClientRect();
      view.style.visibility = "hidden";
      await ctx.play((p) => {
        pose(layer, r, 1 - p);
        rest.forEach((t) => {
          t.style.opacity = String(p);
        });
      });
      view.style.visibility = "";
      rest.forEach((t) => {
        t.style.opacity = "";
      });
      layer.remove();
    }
  };
  var zoom = (g, r, e, p) => {
    const [w] = viewport2(), s = w / (r.width || 1), k = 1 + (s - 1) * p;
    const tx = (-e.left - s * (r.left - e.left)) * p, ty = (-e.top - s * (r.top - e.top)) * p;
    g.style.transformOrigin = "0 0";
    g.style.transform = p ? `translate(${tx}px, ${ty}px) scale(${k})` : "";
  };
  var dive = {
    async open(from, _cover, ctx) {
      const tile = tileOf(from), g = galleryOf(tile);
      if (!g) return;
      const r = viewOf(tile).getBoundingClientRect(), e = g.getBoundingClientRect();
      Object.assign(g.style, { position: "relative", zIndex: "8" });
      await ctx.play((p) => zoom(g, r, e, p));
    },
    async close(to, layer, ctx) {
      const tile = tileOf(to), g = galleryOf(tile);
      if (!g) {
        layer.remove();
        return;
      }
      reach(tile);
      const r = viewOf(tile).getBoundingClientRect(), e = g.getBoundingClientRect();
      Object.assign(g.style, { position: "relative", zIndex: "8" });
      zoom(g, r, e, 1);
      layer.remove();
      await ctx.play((p) => zoom(g, r, e, 1 - p));
      Object.assign(g.style, { position: "", zIndex: "", transform: "", transformOrigin: "" });
    }
  };
  return __toCommonJS(stdin_exports);
})();
