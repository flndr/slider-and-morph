/* @flndr/slider as a plain script: SLIDER.slider, SLIDER.tracks. Built by guide/build-lib.mjs from packages/slider/src. */
var SLIDER = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    slider: () => slider,
    tracks: () => tracks
  });

  // packages/slider/src/animate.ts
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
  var devicePx = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio;
  var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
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
  function written(read, keep = 300) {
    let log = [];
    const fresh = () => {
      const t = performance.now();
      log = log.filter((w) => t - w[1] < keep);
      return log.map((w) => w[0]);
    };
    return {
      add(v) {
        log.push([v, performance.now()]);
      },
      ours() {
        const v = read();
        return fresh().some((w) => Math.abs(w - v) < 1.5);
      },
      at() {
        const l = fresh();
        return l.length ? l[l.length - 1] : read();
      },
      clear() {
        log = [];
      }
    };
  }

  // packages/slider/src/input.ts
  var LINE = 40;
  function normalise(e) {
    let dx = e.deltaX, dy = e.deltaY;
    const k = e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? window.innerHeight : 1;
    dx *= k;
    dy *= k;
    if (e.shiftKey && !dx) [dx, dy] = [dy, 0];
    return { dx, dy };
  }
  var mean = (a, n) => {
    const s = a.slice(-n);
    return s.reduce((x, y) => x + y, 0) / s.length;
  };
  var WheelTracker = class {
    constructor(gap = 200, minDelta = 4) {
      __publicField(this, "gap", gap);
      __publicField(this, "minDelta", minDelta);
      __publicField(this, "hist", []);
      __publicField(this, "last", -Infinity);
      __publicField(this, "dir", 0);
      __publicField(this, "held", false);
      __publicField(this, "rising", true);
      __publicField(this, "peak", 0);
      __publicField(this, "trough", 0);
    }
    /** This gesture moved (or met a move): its own continuation does not move again. */
    hold() {
      this.held = true;
      this.rising = true;
      this.peak = this.trough = this.hist.length ? mean(this.hist, 3) : 0;
    }
    /** `quiet`: ms since the last move arrived. */
    push(delta, t, quiet) {
      const dir = Math.sign(delta), a = Math.abs(delta);
      const fresh = t - this.last > this.gap || dir !== this.dir;
      this.last = t;
      this.dir = dir;
      if (fresh) {
        this.hist = [];
        this.held = false;
      }
      this.hist.push(a);
      if (this.hist.length > 30) this.hist.shift();
      if (!this.held) return { fresh, dir, intent: a >= this.minDelta };
      const s = mean(this.hist, 3);
      if (this.rising && s >= this.peak) this.peak = this.trough = s;
      else {
        this.rising = false;
        this.trough = Math.min(this.trough, s);
      }
      const flick = !this.rising && this.trough < this.peak * 0.6 && s > this.trough * 1.8 && s >= this.minDelta;
      const last3 = this.hist.slice(-3), lo = Math.min(...last3), hi = Math.max(...last3);
      const even = last3.length === 3 && lo >= 3 * this.minDelta && hi <= lo * 1.1 && quiet >= 200;
      const intent = flick || even;
      if (intent) this.held = false;
      return { fresh, dir, intent };
    }
  };
  function scroller(from, axis, dir, managed) {
    const stop = document.body;
    for (let el = from instanceof Element ? from : null; el && el !== stop && el !== document.documentElement; el = el.parentElement) {
      if (managed.has(el)) continue;
      const y = axis === "y";
      const size = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      if (size < 1) continue;
      const ov = getComputedStyle(el)[y ? "overflowY" : "overflowX"];
      if (ov !== "auto" && ov !== "scroll") continue;
      const pos = Math.abs(y ? el.scrollTop : el.scrollLeft);
      if (dir > 0 ? pos < size - 1 : pos > 0.5) return el;
    }
    return null;
  }
  var OWNS_ALL = 'textarea,select,[contenteditable]:not([contenteditable="false"]),audio,video,input[type=range],input[type=number],[role=strip],[role=spinbutton],[role=listbox],[role=combobox],[role=tablist],[role=menu],[role=menubar],[role=radiogroup],[role=grid],[role=tree],[role=treegrid]';
  var OWNS_SPACE = "button,summary,[role=button],[role=checkbox],[role=switch],[role=option],[role=tab],[role=menuitem]";
  var PRESS_ONLY = ["checkbox", "button", "submit", "reset", "file", "color", "image"];
  function ownsKey(t, key) {
    if (t.closest(OWNS_ALL)) return true;
    const input = t.closest("input");
    if (input) {
      if (input.type === "radio") return key.startsWith("Arrow") || key === " ";
      if (PRESS_ONLY.includes(input.type)) return key === " ";
      return key !== "PageUp" && key !== "PageDown";
    }
    return key === " " && !!t.closest(OWNS_SPACE);
  }
  var hasScrollEnd = () => "onscrollend" in window;
  function samePage(a) {
    return !!a.hash && a.origin === location.origin && a.pathname === location.pathname && a.search === location.search && (!a.target || a.target === "_self") && !a.hasAttribute("download");
  }
  function speed(samples, end) {
    const k = samples.findIndex(([at]) => end - at <= 100);
    if (k < 0) return 0;
    const a = samples[Math.max(0, k - 1)], b = samples[samples.length - 1];
    return a === b ? 0 : -(b[1] - a[1]) / Math.max(1, b[0] - a[0]);
  }

  // packages/slider/src/drag.ts
  var SPRING = bezier(0.2, 0.7, 0.2, 1);
  function drag(ctx) {
    let s = null;
    const springs = /* @__PURE__ */ new Map();
    const saved = /* @__PURE__ */ new Map();
    const shift = (el, axis, v) => {
      if (!saved.has(el)) saved.set(el, [el.style.getPropertyValue("translate"), el.style.getPropertyPriority("translate")]);
      el.style.setProperty("translate", axis === "y" ? `0 ${v}px` : `${v}px 0`);
    };
    const unshift = (el) => {
      const v = saved.get(el);
      if (!v) return;
      v[0] ? el.style.setProperty("translate", v[0], v[1]) : el.style.removeProperty("translate");
      if (el.getAttribute("style") === "") el.removeAttribute("style");
      saved.delete(el);
    };
    const rubber = (d, span) => Math.sign(d) * Math.min(Math.abs(d) / 3, span * 0.15);
    const springBack = (el, axis, from) => {
      springs.get(el)?.stop();
      springs.set(el, tween(from, 0, ctx.base() ? 320 : 0, SPRING, (v) => shift(el, axis, v), () => {
        springs.delete(el);
        unshift(el);
      }));
    };
    const upTo = (i) => {
      const r = ctx.range(i);
      return r.tall ? r.end : r.start;
    };
    const duration = (left, v) => {
      const base = ctx.base();
      return base * clamp(left, 0.3, 1) * (1 - ctx.fast() * clamp((Math.abs(v) - 0.3) / 1.2, 0, 1));
    };
    const velocity = (t) => s ? speed(s.samples, t) : 0;
    const api = {
      get active() {
        return !!s && s.mode !== "none" && s.mode !== null;
      },
      start(x, y) {
        s = { x0: x, y0: y, mode: null, axis: "y", i: 0, from: 0, samples: [], over: 0, sl: null, lo: 0, hi: 0 };
      },
      follow(x, y, t, target) {
        if (!s) return false;
        const dx = x - s.x0, dy = y - s.y0;
        if (!s.mode) {
          if (!dx && !dy) return true;
          s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          const dir = -Math.sign(s.axis === "y" ? dy : dx);
          s.sl = ctx.strip();
          s.mode = ctx.scroller(target, s.axis, dir) ? "none" : s.axis === "x" ? s.sl ? "slide" : "none" : "page";
          if (s.mode === "none") {
            ctx.debug(s.axis, dir, "native");
            return false;
          }
          s.i = ctx.current();
          if (s.mode === "page") {
            ctx.stop();
            springs.get(ctx.root)?.stop();
            unshift(ctx.root);
            const n = ctx.count();
            s.from = ctx.y();
            s.lo = s.i > 0 ? upTo(s.i - 1) : ctx.range(0).start;
            s.hi = s.i < n - 1 ? ctx.range(s.i + 1).start : ctx.range(n - 1).end;
          } else {
            const sl = s.sl, k = sl.index;
            sl.stop();
            springs.get(sl.box)?.stop();
            unshift(sl.box);
            s.from = sl.x();
            s.lo = sl.leftOf(Math.max(0, k - 1));
            s.hi = sl.leftOf(Math.min(sl.slides.length - 1, k + 1));
          }
        }
        if (s.mode === "none") return false;
        s.samples.push([t, s.axis === "y" ? y : x]);
        while (s.samples.length > 2 && t - s.samples[0][0] > 100) s.samples.shift();
        const { lo, hi } = s;
        if (s.mode === "page") {
          const n = ctx.count(), raw = s.from - dy, vh = ctx.vh();
          ctx.setY(clamp(raw, lo, hi));
          s.over = raw < lo && s.i === 0 ? rubber(lo - raw, vh) : raw > hi && s.i === n - 1 ? -rubber(raw - hi, vh) : 0;
          if (s.over || saved.has(ctx.root)) shift(ctx.root, "y", s.over);
        } else {
          const sl = s.sl, w = sl.box.clientWidth, raw = s.from - dx, k = sl.index, last = sl.slides.length - 1;
          sl.setX(clamp(raw, lo, hi));
          s.over = raw < lo && k === 0 ? rubber(lo - raw, w) : raw > hi && k === last ? -rubber(raw - hi, w) : 0;
          if (s.over || saved.has(sl.box)) shift(sl.box, "x", s.over);
        }
        return true;
      },
      end(t) {
        const st = s;
        if (!st || !st.mode || st.mode === "none") {
          s = null;
          return;
        }
        const v = velocity(t);
        s = null;
        if (!st.over) unshift(st.mode === "page" ? ctx.root : st.sl.box);
        if (st.mode === "page") {
          if (st.over) {
            springBack(ctx.root, "y", st.over);
            ctx.edge(st.over > 0 ? "top" : "bottom");
            return;
          }
          const y = ctx.y(), r = ctx.range(st.i), n = ctx.count(), vh = ctx.vh();
          if (r.tall && y >= r.start - 1 && y <= r.end + 1) {
            if (Math.abs(v) > 0.05) ctx.glide(v * 300);
            return;
          }
          const disp = y < r.start ? y - r.start : y - r.end;
          const on = Math.abs(disp) > vh * 0.25 || Math.abs(v) > 0.4 && Math.sign(v) === Math.sign(disp);
          const to = on ? clamp(st.i + Math.sign(disp), 0, n - 1) : st.i;
          const dest = to === st.i ? disp < 0 ? r.start : r.end : to > st.i ? ctx.range(to).start : upTo(to);
          ctx.debug("y", disp, "move");
          ctx.move(to, duration(Math.abs(dest - y) / vh, v), to === st.i ? dest : void 0);
        } else {
          const sl = st.sl;
          if (st.over) {
            springBack(sl.box, "x", st.over);
            ctx.edge(st.over > 0 ? "left" : "right", sl.box);
            return;
          }
          const x = sl.x(), w = sl.box.clientWidth || 1, k = sl.index, disp = x - sl.leftOf(k);
          const on = Math.abs(disp) > w * 0.25 || Math.abs(v) > 0.4 && Math.sign(v) === Math.sign(disp);
          const to = on ? clamp(k + Math.sign(disp), 0, sl.slides.length - 1) : k;
          ctx.debug("x", disp, "move");
          void sl.go(to, "drag", false, duration(Math.abs(sl.leftOf(to) - x) / w, v));
        }
      },
      cancel() {
        if (s?.over) springBack(s.mode === "slide" ? s.sl.box : ctx.root, s.axis, s.over);
        s = null;
      },
      destroy() {
        api.cancel();
        press = null;
        springs.forEach((t) => t.stop());
        [...saved.keys()].forEach(unshift);
        ctx.root.removeEventListener("pointerdown", onDown);
        ctx.root.removeEventListener("dragstart", onDragStart);
        removeEventListener("pointermove", onMove);
        removeEventListener("pointerup", onUp);
        removeEventListener("pointercancel", onUp);
        endPress();
      }
    };
    let press = null;
    let select = null;
    const endPress = () => {
      ctx.html.removeAttribute("data-slider-dragging");
      if (select) {
        select[0] ? ctx.html.style.setProperty("user-select", select[0], select[1]) : ctx.html.style.removeProperty("user-select");
        if (ctx.html.getAttribute("style") === "") ctx.html.removeAttribute("style");
        select = null;
      }
    };
    const onDown = (e) => {
      if (!ctx.pointer() || e.pointerType !== "mouse" || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !ctx.handle(e.target)) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, started: false };
    };
    const onMove = (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (!(e.buttons & 1)) {
        onUp(e);
        return;
      }
      if (!press.started) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return;
        press.started = true;
        try {
          ctx.root.setPointerCapture(e.pointerId);
        } catch {
        }
        getSelection()?.removeAllRanges();
        select = [ctx.html.style.getPropertyValue("user-select"), ctx.html.style.getPropertyPriority("user-select")];
        ctx.html.style.setProperty("user-select", "none");
        ctx.html.setAttribute("data-slider-dragging", "");
        api.start(press.x, press.y, e.timeStamp);
      }
      if (!api.follow(e.clientX, e.clientY, e.timeStamp, e.target)) {
        api.cancel();
        press = null;
        endPress();
        return;
      }
      e.preventDefault();
    };
    const onUp = (e) => {
      if (!press || e.pointerId !== press.id) return;
      const started = press.started;
      press = null;
      if (!started) return;
      api.end(e.timeStamp);
      endPress();
      const swallow = (c) => {
        c.preventDefault();
        c.stopPropagation();
      };
      addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", swallow, { capture: true }), 0);
    };
    const onDragStart = (e) => {
      if (press) e.preventDefault();
    };
    ctx.root.addEventListener("pointerdown", onDown);
    ctx.root.addEventListener("dragstart", onDragStart);
    addEventListener("pointermove", onMove, { passive: false });
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
    return api;
  }

  // packages/slider/src/progress.ts
  var LIMIT = 3;
  function progress(html, ctx) {
    const last = /* @__PURE__ */ new Map(), lastIn = /* @__PURE__ */ new Map();
    let raf = 0;
    const put = (el, p) => {
      const v = Math.max(-LIMIT, Math.min(LIMIT, p)).toFixed(4);
      if (last.get(el) === v) return;
      last.set(el, v);
      el.style.setProperty("--slider-p", v);
      el.style.setProperty("--slider-d", v.replace("-", ""));
    };
    const putIn = (el, screens) => {
      if (screens === null) {
        if (lastIn.delete(el)) el.style.removeProperty("--slider-in");
        return;
      }
      const v = screens.toFixed(4);
      if (lastIn.get(el) === v) return;
      lastIn.set(el, v);
      el.style.setProperty("--slider-in", v);
    };
    const write = () => {
      raf = 0;
      const y = scrollY, h = ctx.vh() || 1, max = ctx.maxY();
      ctx.sections().forEach((s, i) => {
        const r = ctx.range(i);
        put(s, y < r.start ? (y - r.start) / h : y > r.end ? (y - r.end) / h : 0);
        putIn(s, r.end > r.start ? (Math.min(r.end, Math.max(r.start, y)) - r.start) / h : null);
      });
      for (const sl of ctx.strips()) {
        if (!sl) continue;
        const w = sl.box.clientWidth || 1, x = sl.box.scrollLeft;
        sl.slides.forEach((el, i) => put(el, (x - sl.leftOf(i)) / w));
      }
      html.style.setProperty("--slider-page", (max ? Math.min(1, y / max) : 0).toFixed(4));
    };
    write();
    return {
      schedule() {
        if (!raf) raf = requestAnimationFrame(write);
      },
      move(p) {
        html.style.setProperty("--slider-progress", p.toFixed(4));
      },
      clear() {
        cancelAnimationFrame(raf);
        raf = 0;
        for (const el of [...last.keys(), ...lastIn.keys(), html]) {
          for (const v of ["--slider-p", "--slider-d", "--slider-in", "--slider-page", "--slider-progress"]) el.style.removeProperty(v);
          if (el.getAttribute("style") === "") el.removeAttribute("style");
        }
        last.clear();
        lastIn.clear();
      }
    };
  }

  // packages/slider/src/slides.ts
  function strip(box, ctx) {
    const slides = Array.from(box.children);
    const sec = ctx.sectionElement;
    const q = (s) => Array.from(sec.querySelectorAll(s));
    const prev = q('[data-slider-slide="prev"]'), next = q('[data-slider-slide="next"]'), dots = q("[data-slider-slide-to]");
    let index = 0, moving = false, run = null, runDetail = null, timer = 0, raf = 0;
    const own = written(() => box.scrollLeft);
    const leftOf = (i) => clamp(
      devicePx(box.scrollLeft + slides[i].getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientLeft),
      0,
      box.scrollWidth - box.clientWidth
    );
    const nearest = () => {
      const x = own.at();
      let best = index, bd = Math.abs(leftOf(index) - x);
      slides.forEach((_, i) => {
        const d = Math.abs(leftOf(i) - x);
        if (d < bd - 1) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    const setX = (x) => {
      box.scrollTo({ left: x, behavior: "instant" });
      own.add(x);
    };
    const detail = (from, to, trigger, duration = 0) => ({
      section: ctx.section,
      sectionElement: sec,
      from,
      to,
      fromSlide: slides[from],
      toSlide: slides[to],
      direction: to > from ? "right" : to < from ? "left" : "none",
      trigger,
      duration
    });
    const mark = (i) => {
      index = i;
      slides.forEach((el, j) => {
        el.toggleAttribute("data-slider-current", j === i);
        if (j === i) el.setAttribute("data-slider-seen", "");
      });
      dots.forEach((d) => d.setAttribute("aria-current", String(Number(d.dataset.sliderSlideTo) === i)));
      prev.forEach((b) => b.setAttribute("aria-disabled", String(i === 0)));
      next.forEach((b) => b.setAttribute("aria-disabled", String(i === slides.length - 1)));
    };
    const liftSnap = () => {
      const s = box.style, v = s.getPropertyValue("scroll-snap-type"), p = s.getPropertyPriority("scroll-snap-type");
      s.setProperty("scroll-snap-type", "none");
      return () => v ? s.setProperty("scroll-snap-type", v, p) : s.removeProperty("scroll-snap-type");
    };
    const go = (target, trigger, instant = false, duration) => new Promise((resolve) => {
      const to = clamp(target, 0, slides.length - 1), from = index, x = leftOf(to);
      if (to === from && Math.abs(own.at() - x) < 1) return resolve(true);
      const t = instant ? { ms: 0, ease: linear } : ctx.timing();
      const ms = t.ms === 0 ? 0 : duration ?? t.ms;
      const d = detail(from, to, trigger, Math.round(ms));
      if (to !== from && !ctx.emit("slider:slide-leave", d, true)) return resolve(false);
      run?.stop();
      const hadFocus = to !== from && slides[from].contains(document.activeElement);
      mark(to);
      if (hadFocus) ctx.focus(slides[to]);
      const unlift = ctx.on() ? null : liftSnap();
      const x0 = own.at();
      moving = true;
      own.add(box.scrollLeft);
      own.add(x0);
      box.setAttribute("data-slider-moving", "");
      ctx.progress(0);
      runDetail = d;
      const tw = tween(x0, x, ms, t.ease, (v) => {
        setX(v);
        ctx.progress(x === x0 ? 1 : (v - x0) / (x - x0));
      }, (arrived) => {
        moving = false;
        box.removeAttribute("data-slider-moving");
        run = runDetail = null;
        unlift?.();
        if (arrived && to !== from) {
          ctx.emit("slider:slide-arrive", d);
          ctx.arrived();
        }
        resolve(arrived);
      });
      if (moving) run = tw;
    });
    const track = (align) => {
      const n = nearest();
      if (n !== index) {
        const d = detail(index, n, ctx.on() ? "settle" : "scroll");
        ctx.emit("slider:slide-leave", d);
        mark(n);
        ctx.emit("slider:slide-arrive", d);
        ctx.arrived();
      }
      if (align && ctx.settle() && Math.abs(leftOf(n) - own.at()) > 1) void go(n, "settle");
    };
    const onScroll = () => {
      if (own.ours()) return;
      own.clear();
      if (moving) run?.stop();
      if (!ctx.on()) {
        if (!raf) raf = requestAnimationFrame(() => {
          raf = 0;
          track(false);
        });
        return;
      }
      clearTimeout(timer);
      if (!hasScrollEnd()) timer = window.setTimeout(() => track(true), 150);
    };
    const onScrollEnd = () => {
      if (!moving) track(ctx.on());
    };
    const onClick = (e) => {
      const b = e.target instanceof Element ? e.target.closest("[data-slider-slide],[data-slider-slide-to]") : null;
      if (!b || !sec.contains(b)) return;
      e.preventDefault();
      if (b.getAttribute("aria-disabled") === "true") return;
      const to = b.dataset.sliderSlideTo != null ? Number(b.dataset.sliderSlideTo) : index + (b.dataset.sliderSlide === "next" ? 1 : -1);
      void go(to, "control");
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    box.addEventListener("scrollend", onScrollEnd);
    sec.addEventListener("click", onClick);
    mark(nearest());
    return {
      box,
      slides,
      get index() {
        return index;
      },
      get moving() {
        return moving;
      },
      leftOf,
      x: () => own.at(),
      go,
      retime(ms) {
        if (!run || !runDetail) return;
        run.retime(ms);
        runDetail.duration = Math.min(runDetail.duration, Math.round(ms));
      },
      stop() {
        run?.stop();
      },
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
        box.removeEventListener("scroll", onScroll);
        box.removeEventListener("scrollend", onScrollEnd);
        sec.removeEventListener("click", onClick);
        slides.forEach((el) => {
          el.removeAttribute("data-slider-current");
          el.removeAttribute("data-slider-seen");
        });
        dots.forEach((d) => d.removeAttribute("aria-current"));
        [...prev, ...next].forEach((b) => b.removeAttribute("aria-disabled"));
        box.removeAttribute("data-slider-moving");
      }
    };
  }

  // packages/slider/src/index.ts
  var DEFAULTS = {
    sections: "[data-slider-section]",
    slides: "[data-slider-slides]",
    when: "all",
    hash: "replace",
    settle: true,
    ignore: "",
    gestureGap: 200,
    minDelta: 4,
    touchThreshold: 0.05,
    progress: false,
    fast: 0,
    drag: false
  };
  var withDefaults = (x) => {
    const r = { ...DEFAULTS, ...x };
    for (const [k, v] of Object.entries(DEFAULTS)) if (r[k] === void 0) r[k] = v;
    return r;
  };
  var decode = (s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  function slider(root, options = {}) {
    const html = document.documentElement;
    let o = withDefaults(options);
    let sections = [], strips = [], links = [], managed = /* @__PURE__ */ new Set();
    let current = 0, on = false, off = false, dead = false;
    let moving = false, stopMove = null;
    const own = written(() => scrollY);
    let inner = null;
    let stream = "idle", xStream = "idle";
    let touch = null;
    let selfFocus = false, settleTimer = 0, resizeTimer = 0, trackRaf = 0, size = [innerWidth, innerHeight];
    let quietSince = -Infinity;
    let userMoved = false;
    let loose = false;
    let offset = 0;
    let resizing = false;
    let flow = [];
    let prog = null;
    let run = null, runDetail = null;
    let gesture = null;
    let yEdged = false, xEdged = false;
    const edgeTimers = /* @__PURE__ */ new Map();
    const wheelY = new WheelTracker(o.gestureGap, o.minDelta), wheelX = new WheelTracker(o.gestureGap, o.minDelta);
    const touched = [];
    const tabbed = /* @__PURE__ */ new Set();
    const easings = /* @__PURE__ */ new Map();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)"), coarse = matchMedia("(pointer: coarse)");
    let when = matchMedia(o.when);
    const modal = (() => {
      try {
        document.querySelector(":modal");
        return '[aria-modal="true"],:modal';
      } catch {
        return '[aria-modal="true"]';
      }
    })();
    const vh = () => html.clientHeight;
    const maxY = () => Math.max(0, html.scrollHeight - vh());
    const measure = () => {
      const sticky = sections.map((s) => getComputedStyle(s).position === "sticky");
      flow = [];
      if (!sticky.includes(true)) return;
      const was = sections.map((s) => [s.style.getPropertyValue("position"), s.style.getPropertyPriority("position")]);
      sections.forEach((s, i) => sticky[i] && s.style.setProperty("position", "relative", "important"));
      flow = sections.map((s, i) => sticky[i] ? s.getBoundingClientRect().top + scrollY : null);
      sections.forEach((s, i) => {
        if (!sticky[i]) return;
        was[i][0] ? s.style.setProperty("position", was[i][0], was[i][1]) : s.style.removeProperty("position");
        if (s.getAttribute("style") === "") s.removeAttribute("style");
      });
    };
    const topOf = (i) => flow[i] ?? sections[i].getBoundingClientRect().top + scrollY;
    const range = (i) => {
      const r = sections[i].getBoundingClientRect(), m = maxY(), top = topOf(i), tall = r.height > vh() + 1;
      const start = Math.min(m, devicePx(top));
      return { start, end: tall ? Math.min(m, devicePx(top + r.height - vh())) : start, tall };
    };
    const nearest = (y = own.at()) => {
      const dist = (i) => {
        const r = range(i);
        return y < r.start ? r.start - y : y > r.end ? y - r.end : 0;
      };
      let best = current, bd = dist(current);
      sections.forEach((_, i) => {
        const d = dist(i);
        if (d < bd - 1) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    const atCenter = () => {
      if (scrollY >= maxY() - 1) return sections.length - 1;
      let n = 0;
      sections.forEach((_, i) => {
        if (topOf(i) - scrollY <= vh() / 2) n = i;
      });
      return n;
    };
    const canInner = (dir) => {
      const r = range(current), y = inner ? inner.target : own.at();
      return r.tall && (dir > 0 ? y < r.end - 1 : y > r.start + 1);
    };
    const scrollPad = () => parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
    const emit = (type, detail2, cancelable = false) => root.dispatchEvent(new CustomEvent(type, { detail: detail2, cancelable, bubbles: true }));
    const detail = (from, to, trigger, duration = 0) => ({
      from,
      to,
      fromSection: sections[from],
      toSection: sections[to],
      direction: to > from ? "down" : to < from ? "up" : "none",
      trigger,
      duration
    });
    const edge = (which, trigger, el = html) => {
      const sl = strips[current];
      emit("slider:edge", { edge: which, trigger, section: current, slide: sl ? sl.index : null });
      el.removeAttribute("data-slider-edge");
      void el.offsetWidth;
      el.setAttribute("data-slider-edge", which);
      clearTimeout(edgeTimers.get(el));
      edgeTimers.set(el, window.setTimeout(() => el.removeAttribute("data-slider-edge"), 400));
    };
    const mark = (i) => {
      current = i;
      sections.forEach((s, j) => {
        s.toggleAttribute("data-slider-current", j === i);
        if (j === i) s.setAttribute("data-slider-seen", "");
      });
      links.forEach(([el, id]) => el.setAttribute("aria-current", String(id === sections[i].id)));
    };
    const shift = (n, trigger) => {
      if (n === current) return;
      const d = detail(current, n, trigger);
      emit("slider:leave", d);
      mark(n);
      emit("slider:arrive", d);
      writeHash();
    };
    const style = (el, prop, v) => {
      touched.push([el.style, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
      el.style.setProperty(prop, v);
    };
    const restyle = () => {
      for (const [s, p, v, pr] of touched.reverse()) v ? s.setProperty(p, v, pr) : s.removeProperty(p);
      touched.length = 0;
      [html, ...managed].forEach((el) => {
        if (el.getAttribute("style") === "") el.removeAttribute("style");
      });
      if (!on) return;
      style(html, "scroll-snap-type", "none");
      style(html, "scroll-behavior", "auto");
      style(html, "overscroll-behavior-y", "none");
      style(html, "overflow-anchor", "none");
      managed.forEach((b) => {
        style(b, "scroll-snap-type", "none");
        style(b, "scroll-behavior", "auto");
      });
    };
    const timing = () => {
      if (o.reducedMotion ?? reduce.matches) return { ms: 0, ease: linear };
      const cs = getComputedStyle(root);
      const ms = o.duration ?? parseDuration(cs.getPropertyValue("--slider-duration")) ?? 700;
      if (typeof o.easing === "function") return { ms, ease: o.easing };
      const s = o.easing ?? (cs.getPropertyValue("--slider-easing").trim() || "cubic-bezier(.7, 0, .2, 1)");
      let ease = easings.get(s);
      if (!ease) {
        ease = parseEasing(s) ?? parseEasing("ease");
        easings.set(s, ease);
      }
      return { ms, ease };
    };
    const setY = (y) => {
      window.scrollTo({ top: y, behavior: "instant" });
      own.add(y);
    };
    const focus = (el) => {
      if (!el.hasAttribute("tabindex")) {
        el.setAttribute("tabindex", "-1");
        tabbed.add(el);
      }
      selfFocus = true;
      el.focus({ preventScroll: true });
      selfFocus = false;
    };
    const writeHash = () => {
      if (!on || !o.hash || !sections.length) return;
      const here = location.hash ? resolve(location.hash) : null;
      if (here?.el && here.section === current) return;
      const sl = strips[current], slid = !!sl && sl.index > 0;
      const id = slid && sl.slides[sl.index].id || (current > 0 || slid ? sections[current].id : "");
      const want = id ? `#${id}` : "";
      if (decode(location.hash) === want) return;
      const url = want || location.pathname + location.search;
      if (o.hash === "push") history.pushState(null, "", url);
      else history.replaceState(history.state, "", url);
    };
    const move = (target, m) => new Promise((resolve2) => {
      if (dead || !sections.length) return resolve2(false);
      const to = clamp(target, 0, sections.length - 1), from = current, r = range(to);
      const named = m.trigger === "link" || m.trigger === "hash" || m.trigger === "api";
      const y = m.y ?? (m.el && r.tall ? clamp(devicePx(m.el.getBoundingClientRect().top + scrollY - scrollPad()), r.start, r.end) : r.tall && to < from && !named ? r.end : r.start);
      const sl = m.slide != null ? strips[to] : null;
      const slide = () => sl && void sl.go(m.slide, m.trigger, m.instant || to !== from);
      if (!on) {
        slide();
        window.scrollTo({ top: y, behavior: m.instant || !timing().ms ? "instant" : "smooth" });
        return resolve2(true);
      }
      const t = m.instant ? { ms: 0, ease: linear } : timing();
      const ms = t.ms === 0 ? 0 : m.ms ?? t.ms;
      const d = detail(from, to, m.trigger, Math.round(ms));
      if (to !== from && !emit("slider:leave", d, true)) return resolve2(false);
      slide();
      const here = own.at();
      if (to === from && Math.abs(here - y) < 1) return resolve2(true);
      stopMove?.();
      stopInner();
      const hadFocus = to !== from && sections[from].contains(document.activeElement);
      moving = true;
      html.setAttribute("data-slider-moving", "");
      html.setAttribute("data-slider-direction", y > here ? "down" : "up");
      if (to !== from) mark(to);
      if (hadFocus) focus(sections[to]);
      own.add(scrollY);
      own.add(here);
      if (m.trigger !== "hash" && m.trigger !== "settle") userMoved = true;
      loose = false;
      const y0 = here;
      prog?.move(0);
      runDetail = d;
      const tw = tween(y0, y, ms, t.ease, (v) => {
        setY(v);
        prog?.move(y === y0 ? 1 : (v - y0) / (y - y0));
      }, (arrived) => {
        moving = false;
        stopMove = null;
        run = runDetail = null;
        quietSince = performance.now();
        offset = (arrived ? y : own.at()) - range(to).start;
        html.removeAttribute("data-slider-moving");
        if (arrived) {
          if (to !== from) emit("slider:arrive", d);
          writeHash();
        }
        resolve2(arrived);
      });
      if (moving) {
        stopMove = tw.stop;
        run = tw;
      }
    });
    const stopInner = () => {
      if (inner) cancelAnimationFrame(inner.raf);
      inner = null;
    };
    const innerTo = (delta) => {
      const r = range(current);
      if (inner) {
        inner.target = clamp(inner.target + delta, r.start, r.end);
        return;
      }
      const y = own.at(), s = { raf: 0, y, target: clamp(y + delta, r.start, r.end), t: -1 };
      inner = s;
      own.add(y);
      const step = (now) => {
        const dt = s.t < 0 ? 16 : Math.max(0, now - s.t);
        s.t = now;
        s.y += (s.target - s.y) * (1 - Math.exp(-dt / 50));
        if (Math.abs(s.target - s.y) < 0.5) {
          setY(s.target);
          inner = null;
          offset = s.target - range(current).start;
          return;
        }
        setY(s.y);
        s.raf = requestAnimationFrame(step);
      };
      s.raf = requestAnimationFrame(step);
    };
    const byId = (hash) => {
      const id = decode(hash.replace(/^#/, ""));
      return id && document.getElementById(id) || (!id || id === "top" ? sections[0] ?? null : null);
    };
    const resolve = (target) => {
      if (typeof target === "number") return sections[target] ? { section: target, slide: null, el: null } : null;
      const el = typeof target === "string" ? byId(target) : target;
      const section = el ? sections.findIndex((s) => s.contains(el)) : -1;
      if (!el || section < 0) return null;
      const sl = strips[section], slide = sl ? sl.slides.findIndex((s) => s.contains(el)) : -1;
      const whole = el === sections[section] || !!sl && (el === sl.box || sl.slides.includes(el));
      return { section, slide: slide < 0 ? null : slide, el: whole ? null : el };
    };
    const go = (h, trigger, instant = false) => move(h.section, { trigger, instant, el: h.el, slide: h.slide });
    const ignored = (t) => t instanceof Element && !!t.closest(o.ignore ? `[data-slider-native],${o.ignore}` : "[data-slider-native]") || !!document.querySelector(modal);
    const onWheel = (e) => {
      if (!on || !sections.length || e.ctrlKey || e.defaultPrevented || ignored(e.target)) return;
      const { dx, dy } = normalise(e);
      if (Math.abs(dx) > Math.abs(dy)) return wheelSlides(e, dx);
      if (!dy) return;
      const g = wheelY.push(dy, e.timeStamp, e.timeStamp - quietSince);
      const say = (decision) => o.debug?.({ t: e.timeStamp, source: "wheel", axis: "y", delta: dy, fresh: g.fresh, intent: g.intent, decision });
      if (g.fresh) {
        stream = "idle";
        yEdged = false;
      }
      if (gesture && e.timeStamp - gesture.t <= 60) gesture.sum += Math.abs(dy);
      if (moving) {
        stream = "moved";
        wheelY.hold();
        e.preventDefault();
        return say("busy");
      }
      if (stream === "moved" && !g.intent) {
        e.preventDefault();
        return say("tail");
      }
      if (scroller(e.target, "y", g.dir, managed)) {
        stream = "inner";
        return say("native");
      }
      e.preventDefault();
      if (canInner(g.dir)) {
        stream = "inner";
        innerTo(dy);
        return say("inner");
      }
      if (stream === "inner") return say("edge");
      if (!g.intent) return say("small");
      stream = "moved";
      wheelY.hold();
      if (current + g.dir < 0 || current + g.dir >= sections.length) {
        if (!yEdged) {
          yEdged = true;
          edge(g.dir > 0 ? "bottom" : "top", "wheel");
        }
        return say("edge");
      }
      say("move");
      const base = timing().ms;
      void move(current + g.dir, { trigger: "wheel" });
      strength(e.timeStamp, dy, base, (ms) => {
        run?.retime(ms);
        if (runDetail) runDetail.duration = Math.min(runDetail.duration, Math.round(ms));
      });
    };
    const strength = (t, delta, base, retime) => {
      if (!(o.fast > 0) || !base) return;
      gesture = { t, sum: Math.abs(delta), base, retime };
      setTimeout(() => {
        if (!gesture) return;
        gesture.retime(gesture.base * (1 - o.fast * clamp((gesture.sum - 40) / 200, 0, 1)));
        gesture = null;
      }, 60);
    };
    const wheelSlides = (e, dx) => {
      const sl = strips[current];
      if (!sl || scroller(e.target, "x", Math.sign(dx), managed)) return;
      const g = wheelX.push(dx, e.timeStamp, e.timeStamp - quietSince);
      const say = (decision) => o.debug?.({ t: e.timeStamp, source: "wheel", axis: "x", delta: dx, fresh: g.fresh, intent: g.intent, decision });
      if (g.fresh) {
        xStream = "idle";
        xEdged = false;
      }
      if (gesture && e.timeStamp - gesture.t <= 60) gesture.sum += Math.abs(dx);
      if (moving || sl.moving) {
        xStream = "moved";
        wheelX.hold();
        e.preventDefault();
        return say("busy");
      }
      if (xStream === "moved" && !g.intent) {
        e.preventDefault();
        return say("tail");
      }
      const to = sl.index + g.dir;
      if (to < 0 || to >= sl.slides.length) {
        if (!xEdged && g.intent) {
          xEdged = true;
          edge(g.dir > 0 ? "right" : "left", "wheel", sl.box);
        }
        return say("edge");
      }
      e.preventDefault();
      if (!g.intent) return say("small");
      xStream = "moved";
      wheelX.hold();
      say("move");
      const base = timing().ms;
      void sl.go(to, "wheel");
      strength(e.timeStamp, dx, base, (ms) => sl.retime(ms));
    };
    const onKey = (e) => {
      if (!on || !sections.length || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      const k = e.key, t = e.target instanceof Element ? e.target : html;
      if (ignored(t) || ownsKey(t, k) || e.shiftKey && k !== " ") return;
      if (k === "ArrowLeft" || k === "ArrowRight") {
        const sl = strips[current], d2 = k === "ArrowRight" ? 1 : -1;
        if (!sl || scroller(t, "x", d2, managed)) return;
        e.preventDefault();
        if (moving || sl.moving) return;
        if (sl.index + d2 < 0 || sl.index + d2 >= sl.slides.length) {
          if (!e.repeat) edge(d2 > 0 ? "right" : "left", "key", sl.box);
          return;
        }
        void sl.go(sl.index + d2, "key");
        return;
      }
      if (k === "Home" || k === "End") {
        e.preventDefault();
        if (!moving) void (k === "Home" ? move(0, { trigger: "key", y: range(0).start }) : move(sections.length - 1, { trigger: "key", y: range(sections.length - 1).end }));
        return;
      }
      const d = k === "ArrowDown" || k === "PageDown" || k === " " && !e.shiftKey ? 1 : k === "ArrowUp" || k === "PageUp" || k === " " ? -1 : 0;
      if (!d || scroller(t, "y", d, managed)) return;
      e.preventDefault();
      if (moving) return;
      if (canInner(d)) return innerTo(d * (k.startsWith("Arrow") ? LINE : vh() * 0.875));
      if (e.repeat && range(current).tall) return;
      if (current + d < 0 || current + d >= sections.length) {
        if (!e.repeat) edge(d > 0 ? "bottom" : "top", "key");
        return;
      }
      void move(current + d, { trigger: "key" });
    };
    const onTouchStart = (e) => {
      const p = e.touches[0], zoomed = (visualViewport?.scale ?? 1) > 1.01;
      touch = on && sections.length && e.touches.length === 1 && !zoomed && !ignored(e.target) ? { x: p.clientX, y: p.clientY, t: e.timeStamp, axis: "y", mode: null, done: false, from: 0, samples: [] } : null;
      if (touch) stopInner();
      if (touch && o.drag) dragger.start(p.clientX, p.clientY, e.timeStamp);
    };
    const onTouchMove = (e) => {
      if (!on || !touch) return;
      if (e.touches.length !== 1) {
        touch = null;
        dragger.cancel();
        return;
      }
      if (o.drag) {
        const p2 = e.touches[0];
        if (dragger.follow(p2.clientX, p2.clientY, e.timeStamp, e.target)) {
          if (e.cancelable) e.preventDefault();
        } else touch = null;
        return;
      }
      const p = e.touches[0], dx = p.clientX - touch.x, dy = p.clientY - touch.y;
      if (!touch.mode) {
        if (!dx && !dy) return;
        const axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y", dir = -Math.sign(axis === "y" ? dy : dx);
        touch.axis = axis;
        touch.mode = scroller(e.target, axis, dir, managed) ? "native" : axis === "y" ? canInner(dir) ? "inner" : "page" : strips[current] ? "slide" : "native";
        if (touch.mode === "inner") {
          stopMove?.();
          touch.from = own.at();
        }
        if (touch.mode === "native" || touch.mode === "inner") o.debug?.({ t: e.timeStamp, source: "touch", axis, delta: dir, fresh: true, intent: true, decision: touch.mode });
      }
      if (touch.mode === "native") return;
      if (e.cancelable) e.preventDefault();
      if (touch.mode === "inner") {
        const r = range(current);
        touch.samples.push([e.timeStamp, p.clientY]);
        while (touch.samples.length > 2 && e.timeStamp - touch.samples[0][0] > 100) touch.samples.shift();
        setY(clamp(touch.from - dy, r.start, r.end));
        return;
      }
      if (touch.done || moving) return;
      const dist = -(touch.axis === "y" ? dy : dx), span = touch.axis === "y" ? vh() : html.clientWidth;
      if (Math.abs(dist) < span * o.touchThreshold) return;
      touch.done = true;
      const d = Math.sign(dist), sl = strips[current];
      const base = timing().ms, v = Math.abs(dist) / Math.max(1, e.timeStamp - touch.t);
      const ms = base * (1 - (o.fast || 0) * clamp((v - 0.3) / 1.2, 0, 1));
      o.debug?.({ t: e.timeStamp, source: "touch", axis: touch.axis, delta: dist, fresh: true, intent: true, decision: "move" });
      if (touch.mode === "page") {
        if (current + d < 0 || current + d >= sections.length) edge(d > 0 ? "bottom" : "top", "touch");
        else void move(current + d, { trigger: "touch", ms });
      } else if (sl && !sl.moving) {
        if (sl.index + d < 0 || sl.index + d >= sl.slides.length) edge(d > 0 ? "right" : "left", "touch", sl.box);
        else void sl.go(sl.index + d, "touch", false, ms);
      }
    };
    const onTouchEnd = (e) => {
      if (e.touches.length) return;
      if (touch && o.drag) dragger.end(e.timeStamp);
      const t = touch;
      touch = null;
      if (t?.mode === "inner") {
        const v = speed(t.samples, e.timeStamp);
        if (Math.abs(v) > 0.05 && canInner(Math.sign(v))) innerTo(v * 300);
        else offset = own.at() - range(current).start;
      }
    };
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !(e.target instanceof Element)) return;
      const to = e.target.closest("[data-slider-to]");
      const a = to ? null : e.target.closest("a[href]");
      if (!to && !(on && a instanceof HTMLAnchorElement && samePage(a))) return;
      const h = resolve(to ? to.dataset.sliderTo : a.hash);
      if (!h) return;
      e.preventDefault();
      void go(h, "link");
    };
    const onFocus = (e) => {
      if (!on || selfFocus || !(e.target instanceof Element)) return;
      const h = resolve(e.target);
      if (!h) return;
      requestAnimationFrame(() => {
        if (!on || moving) return;
        const sl = strips[h.section];
        if (h.section !== current) void go(h, "focus");
        else if (sl && h.slide != null && h.slide !== sl.index) void sl.go(h.slide, "focus");
      });
    };
    const onHash = () => {
      if (!on) return;
      const h = resolve(location.hash || 0);
      if (h) void go(h, "hash");
    };
    const onAnyScroll = () => prog?.schedule();
    const onScroll = () => {
      if (!on) {
        if (!trackRaf) trackRaf = requestAnimationFrame(() => {
          trackRaf = 0;
          if (!on && sections.length) shift(atCenter(), "scroll");
        });
        return;
      }
      if (own.ours()) return;
      own.clear();
      if (moving) stopMove?.();
      if (inner) stopInner();
      if (!o.settle) loose = true;
      clearTimeout(settleTimer);
      if (!hasScrollEnd()) settleTimer = window.setTimeout(settle, 150);
    };
    const settle = () => {
      if (!on || moving || inner || touch || dragger.active || resizing || !sections.length || hashPending()) return;
      const y = own.at(), n = nearest(y);
      shift(n, "settle");
      const r = range(n), dest = clamp(y, r.start, r.end);
      loose = !o.settle && Math.abs(dest - y) > 1;
      offset = dest - r.start;
      if (o.settle && Math.abs(dest - y) > 1) void move(n, { trigger: "settle", y: dest });
    };
    const onScrollEnd = () => requestAnimationFrame(settle);
    const onResize = () => {
      resizing = true;
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(realign, 100);
    };
    const realign = () => {
      resizing = false;
      measure();
      prog?.schedule();
      const [w, h] = [innerWidth, innerHeight];
      const bar = coarse.matches && w === size[0] && h !== size[1] && Math.abs(h - size[1]) < h * 0.15;
      size = [w, h];
      if (!on || moving || inner || bar || loose || !sections.length) return;
      const r = range(current), y = own.at(), dest = clamp(r.start + offset, r.start, r.end);
      if (Math.abs(dest - y) > 0.5) setY(dest);
      strips.forEach((s) => s?.realign());
    };
    const sizes = /* @__PURE__ */ new WeakMap();
    const ro = new ResizeObserver((entries) => {
      let changed = false;
      for (const e of entries) {
        const k = `${e.contentRect.width}x${e.contentRect.height}`;
        if (sizes.has(e.target) && sizes.get(e.target) !== k) changed = true;
        sizes.set(e.target, k);
      }
      if (changed) onResize();
    });
    const dragger = drag({
      root,
      html,
      pointer: () => on && o.drag === "pointer",
      current: () => current,
      count: () => sections.length,
      range,
      vh,
      strip: () => strips[current],
      setY,
      y: () => own.at(),
      stop: () => {
        stopMove?.();
        stopInner();
      },
      move: (to, ms, y) => void move(to, { trigger: "drag", ms, y }),
      glide: (delta) => {
        if (canInner(Math.sign(delta))) innerTo(delta);
      },
      edge: (which, el) => edge(which, "drag", el),
      base: () => timing().ms,
      fast: () => o.fast || 0,
      scroller: (t, axis, dir) => ignored(t) || !!scroller(t, axis, dir, managed),
      handle: (t) => !(t instanceof Element) || !ignored(t) && !t.closest('input,textarea,select,button,label,summary,[contenteditable]:not([contenteditable="false"]),audio,video') && !scroller(t, "y", 1, managed) && !scroller(t, "y", -1, managed) && !scroller(t, "x", 1, managed) && !scroller(t, "x", -1, managed),
      debug: (axis, delta, decision) => o.debug?.({ t: performance.now(), source: "drag", axis, delta, fresh: true, intent: true, decision })
    });
    const context = (i) => ({
      section: i,
      sectionElement: sections[i],
      on: () => on,
      settle: () => o.settle,
      timing,
      emit: (type, d, cancelable) => emit(type, d, cancelable),
      arrived: () => {
        quietSince = performance.now();
        if (i === current) writeHash();
      },
      focus,
      progress: (p) => prog?.move(p)
    });
    const refresh = () => {
      strips.forEach((s) => s?.destroy());
      links.forEach(([el]) => el.removeAttribute("aria-current"));
      sections = Array.from(root.querySelectorAll(o.sections));
      strips = sections.map((s, i) => {
        const box = s.querySelector(o.slides);
        return box ? strip(box, context(i)) : null;
      });
      managed = new Set(strips.flatMap((s) => s ? [s.box] : []));
      links = Array.from(document.querySelectorAll('[data-slider-to],a[href^="#"]')).map((el) => [el, el.dataset.sliderTo ?? (el instanceof HTMLAnchorElement ? decode(el.hash.slice(1)) : "")]).filter(([, id]) => !!id && sections.some((s) => s.id === id));
      ro.disconnect();
      ro.observe(root);
      sections.forEach((s) => ro.observe(s));
      current = clamp(current, 0, Math.max(0, sections.length - 1));
      measure();
      restyle();
      if (sections.length) mark(on ? nearest() : atCenter());
      prog?.schedule();
    };
    const progressOption = () => {
      if (o.progress && !prog) prog = progress(html, { sections: () => sections, strips: () => strips, range, vh, maxY });
      else if (!o.progress && prog) {
        prog.clear();
        prog = null;
      }
    };
    const update = () => {
      const want = !dead && !off && when.matches;
      if (want === on && html.hasAttribute("data-slider")) return;
      on = want;
      stopMove?.();
      stopInner();
      touch = null;
      restyle();
      html.setAttribute("data-slider", on ? "on" : "off");
      if (sections.length) {
        const n = on ? nearest() : atCenter();
        mark(n);
        if (on) {
          const r = range(n), y = own.at(), dest = clamp(y, r.start, r.end);
          if (Math.abs(dest - y) > 0.5) setY(dest);
          strips.forEach((s) => s?.realign());
        }
      }
      emit("slider:toggle", { enabled: on });
    };
    const listeners = [
      [window, "wheel", onWheel, { passive: false }],
      [window, "keydown", onKey],
      [window, "touchstart", onTouchStart, { passive: true }],
      [window, "touchmove", onTouchMove, { passive: false }],
      [window, "touchend", onTouchEnd, { passive: true }],
      [window, "touchcancel", onTouchEnd, { passive: true }],
      [document, "click", onClick],
      [document, "focusin", onFocus],
      [window, "scroll", onScroll, { passive: true }],
      [window, "scroll", onAnyScroll, { capture: true, passive: true }],
      [window, "scrollend", onScrollEnd],
      [window, "resize", onResize],
      [window, "hashchange", onHash]
    ];
    const initial = location.hash;
    const hashPending = () => !!initial && !userMoved && document.readyState !== "complete";
    const toHash = () => {
      const h = on && !userMoved && initial ? resolve(initial) : null;
      if (h) void go(h, "hash", true);
    };
    const onLoad = () => requestAnimationFrame(toHash);
    progressOption();
    refresh();
    update();
    toHash();
    if (document.readyState !== "complete") addEventListener("load", onLoad, { once: true });
    listeners.forEach(([t, type, fn, opt]) => t.addEventListener(type, fn, opt));
    when.addEventListener("change", update);
    const destroy = () => {
      if (dead) return;
      dead = true;
      stopMove?.();
      stopInner();
      cancelAnimationFrame(trackRaf);
      clearTimeout(settleTimer);
      clearTimeout(resizeTimer);
      listeners.forEach(([t, type, fn, opt]) => t.removeEventListener(type, fn, opt));
      removeEventListener("load", onLoad);
      when.removeEventListener("change", update);
      ro.disconnect();
      dragger.destroy();
      prog?.clear();
      edgeTimers.forEach((t, el) => {
        clearTimeout(t);
        el.removeAttribute("data-slider-edge");
      });
      strips.forEach((s) => s?.destroy());
      on = false;
      restyle();
      ["data-slider", "data-slider-moving", "data-slider-direction", "data-slider-dragging"].forEach((a) => html.removeAttribute(a));
      sections.forEach((s) => {
        s.removeAttribute("data-slider-current");
        s.removeAttribute("data-slider-seen");
      });
      links.forEach(([el]) => el.removeAttribute("aria-current"));
      tabbed.forEach((el) => el.removeAttribute("tabindex"));
    };
    const none = () => Promise.resolve(false);
    return {
      get enabled() {
        return on;
      },
      get moving() {
        return moving || strips.some((s) => s?.moving);
      },
      get current() {
        return current;
      },
      get sections() {
        return sections;
      },
      slide: (i = current) => strips[i]?.index ?? 0,
      next: () => {
        if (current + 1 >= sections.length) {
          edge("bottom", "api");
          return none();
        }
        return move(current + 1, { trigger: "api" });
      },
      prev: () => {
        if (current - 1 < 0) {
          edge("top", "api");
          return none();
        }
        return move(current - 1, { trigger: "api" });
      },
      goTo(target, opt = {}) {
        const h = resolve(target);
        return h ? move(h.section, { trigger: "api", instant: opt.instant, el: h.el, slide: opt.slide ?? h.slide }) : none();
      },
      nextSlide: () => {
        const sl = strips[current];
        return sl ? sl.go(sl.index + 1, "api") : none();
      },
      prevSlide: () => {
        const sl = strips[current];
        return sl ? sl.go(sl.index - 1, "api") : none();
      },
      goToSlide(i, opt = {}) {
        const s = opt.section ?? current;
        if (!strips[s]) return none();
        return s === current ? strips[s].go(i, "api", opt.instant) : move(s, { trigger: "api", slide: i, instant: opt.instant });
      },
      set(next) {
        o = withDefaults({ ...o, ...next });
        wheelY.gap = wheelX.gap = o.gestureGap;
        wheelY.minDelta = wheelX.minDelta = o.minDelta;
        if ("when" in next) {
          when.removeEventListener("change", update);
          when = matchMedia(o.when);
          when.addEventListener("change", update);
        }
        if ("sections" in next || "slides" in next) refresh();
        progressOption();
        update();
      },
      enable() {
        off = false;
        update();
      },
      disable() {
        off = true;
        update();
      },
      refresh,
      destroy
    };
  }

  // packages/slider/src/track.ts
  function tracks(root, mode) {
    if (mode !== "scrub") return;
    for (const t of root.querySelectorAll("[data-track]")) {
      const stage = t.querySelector("[data-track-stage]");
      if (!stage) continue;
      t.setAttribute("data-slider-section", "");
      if (stage.id) t.id = stage.id;
      const label = stage.getAttribute("aria-label");
      if (label) t.setAttribute("aria-label", label);
      for (const s of t.querySelectorAll("[data-track-stage], [data-track-step]")) {
        s.removeAttribute("data-slider-section");
        s.removeAttribute("id");
        s.removeAttribute("aria-label");
      }
      for (const s of t.querySelectorAll("[data-track-step]")) s.setAttribute("aria-hidden", "true");
    }
  }
  return __toCommonJS(stdin_exports);
})();
