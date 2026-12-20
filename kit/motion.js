/* motion-reel kit JS v1.0
   Unified code-as-motion engine combining:
   - Dresser-grade 3D perspective camera, extruded 3D phone slabs, holographic shimmer,
     button-to-portal starfield warp, kinetic typography, 3D hardware parade & seamless loop
   - Dodo one-take continuous motion grammar (GSAP paused timeline, curves, micro-life, T1-T14)
   - Showtime palettes, glass tap rings, and deterministic frame-accurate rendering.

   Rule: Every visual change MUST live on M.tl (paused GSAP timeline).
   Never use setTimeout, requestAnimationFrame, Math.random, or CSS transitions. */

(function () {
  if (typeof gsap === 'undefined') {
    throw new Error('motion-reel: gsap must be loaded before kit/motion.js');
  }
  if (typeof CustomEase !== 'undefined') {
    gsap.registerPlugin(CustomEase);
  }
  gsap.ticker.lagSmoothing(0);

  /* ── Curated Palettes (Showtime + Dresser + Dodo) ─────────────────────── */
  const PALETTES = {
    sage: 'radial-gradient(circle at 18% 20%, #dbddbb 0%, transparent 56%), radial-gradient(circle at 82% 24%, #6ba587 0%, transparent 58%), radial-gradient(circle at 24% 82%, #d5d88d 0%, transparent 58%), radial-gradient(circle at 82% 84%, #88b884 0%, transparent 58%), linear-gradient(135deg, #b8cba4 0%, #7cb088 100%)',
    vivid: 'radial-gradient(circle at 16% 20%, #598bf6 0%, transparent 56%), radial-gradient(circle at 84% 22%, #d67cff 0%, transparent 56%), radial-gradient(circle at 22% 84%, #7a5eef 0%, transparent 58%), radial-gradient(circle at 82% 82%, #f38b58 0%, transparent 56%), linear-gradient(135deg, #6873f3 0%, #cf79d0 100%)',
    graphite: 'radial-gradient(circle at 20% 20%, #243547 0%, transparent 58%), radial-gradient(circle at 82% 80%, #1b2836 0%, transparent 60%), linear-gradient(160deg, #16212c 0%, #0e141b 100%)',
    pastel: 'radial-gradient(circle at 18% 22%, #8dc0eb 0%, transparent 58%), radial-gradient(circle at 82% 20%, #c6b1ef 0%, transparent 58%), radial-gradient(circle at 20% 82%, #b9d1ea 0%, transparent 58%), radial-gradient(circle at 82% 82%, #ebd7ef 0%, transparent 58%), linear-gradient(135deg, #b6ceef 0%, #e1cff0 100%)',
    warm: 'radial-gradient(circle at 18% 22%, #eaa36e 0%, transparent 56%), radial-gradient(circle at 82% 20%, #f0e486 0%, transparent 56%), radial-gradient(circle at 22% 82%, #f29ebf 0%, transparent 58%), radial-gradient(circle at 82% 82%, #e8c06e 0%, transparent 56%), linear-gradient(135deg, #efba84 0%, #f1b5a5 100%)',
    'dresser-void': 'radial-gradient(circle at 50% 42%, #15161c 0%, #070709 68%, #040406 100%)',
    'dresser-pastel': 'linear-gradient(135deg, #f7bdd0 0%, #fde7b0 52%, #b3e5fc 100%)',
    'dresser-cyan': 'linear-gradient(135deg, #89f7fe 0%, #4facfe 55%, #38b2ac 100%)',
    'dresser-portal': 'radial-gradient(circle at 50% 50%, #5298ff 0%, #347ef7 55%, #2467e8 100%)',
    'dresser-studio': '#ffffff',
    'dodo-light': '#f5f5f7',
    'dodo-dark': '#111113',
    'dodo-orange': 'linear-gradient(180deg, #fc771b 0%, #ee630f 55%, #e14f01 100%)'
  };

  /* ── Measured Curves (Dodo + Dresser) ─────────────────────────────────── */
  if (typeof CustomEase !== 'undefined') {
    CustomEase.create('m.move', '0.55,0,0.35,1');
    CustomEase.create('m.arrive', '0.16,1,0.3,1');
    CustomEase.create('m.leave', '0.7,0,0.84,0');
    CustomEase.create('m.soft', '0.37,0,0.63,1');
    CustomEase.create('m.snap', '0.8,0,0.1,1');
    CustomEase.create('m.whip', '0.85,0,0.15,1');
    CustomEase.create('m.expoOut', '0.12,1,0.24,1');
  }
  const E = {
    move: typeof CustomEase !== 'undefined' ? 'm.move' : 'power2.inOut',
    arrive: typeof CustomEase !== 'undefined' ? 'm.arrive' : 'power3.out',
    leave: typeof CustomEase !== 'undefined' ? 'm.leave' : 'power2.in',
    soft: typeof CustomEase !== 'undefined' ? 'm.soft' : 'sine.inOut',
    snap: typeof CustomEase !== 'undefined' ? 'm.snap' : 'expo.inOut',
    whip: typeof CustomEase !== 'undefined' ? 'm.whip' : 'power4.inOut',
    expoOut: typeof CustomEase !== 'undefined' ? 'm.expoOut' : 'expo.out',
    pop: 'back.out(1.7)',
    popBig: 'back.out(2.6)',
    linear: 'none'
  };

  const FPS = Number(document.body?.dataset?.fps) || 60;
  const F = 1 / FPS;
  const D = {
    f: F,
    snap: 0.14,
    fast: 0.2,
    s: 0.33,
    m: 0.5,
    l: 0.72,
    xl: 1.0,
    counter: 1.15,
    whip: 0.38,
    hold: 0.65,
    read: 1.0
  };

  const tl = gsap.timeline({ paused: true, defaults: { ease: E.move, duration: D.m } });
  const cues = [];
  const $ = (s, r = document) => (typeof s === 'string' ? r.querySelector(s) : s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const T = (x) =>
    typeof x === 'string'
      ? $$(x)
      : x instanceof NodeList || Array.isArray(x)
        ? [...x].map((e) => (typeof e === 'string' ? $(e) : e))
        : x;
  const A = (x) => {
    const r = T(x);
    return Array.isArray(r) ? r : [r];
  };

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(html) {
    const d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }

  const stage = () => $('#stage');
  const gradient = (name) => PALETTES[name] || name;

  function sfx(name, at, gain = 1) {
    cues.push({ name, at: +(+at).toFixed(3), gain: +(+gain).toFixed(3) });
  }

  /* ── Helpers for loading config & preloading assets before timeline build ── */
  async function loadConfig(url = './config.json', defaults = {}) {
    try {
      const res = await fetch(url);
      if (!res.ok) return { ...defaults };
      const data = await res.json();
      return { ...defaults, ...data };
    } catch {
      return { ...defaults };
    }
  }

  async function preload(urls = []) {
    await document.fonts.ready.catch(() => {});
    const list = urls.filter(Boolean);
    await Promise.all(
      list.map(
        (src) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
          })
      )
    );
  }

  /* ── Timeline-aware rect measurement ──────────────────────────────────── */
  function rectAt(n, t) {
    const back = tl.time();
    tl.seek(t, false);
    const r = $(n).getBoundingClientRect();
    const s = stage().getBoundingClientRect();
    const k = s.width / stage().offsetWidth || 1;
    tl.seek(back, false);
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  }

  const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

  /* ── Scenes & Visibility ──────────────────────────────────────────────── */
  function scene(sel, from, to) {
    const s = $(sel);
    tl.set(s, { visibility: 'hidden' }, 0).set(s, { visibility: 'visible' }, from);
    if (to != null) tl.set(s, { visibility: 'hidden' }, to);
    return s;
  }
  function show(t, at) {
    tl.set(T(t), { autoAlpha: 1 }, at);
  }
  function hide(t, at) {
    tl.set(T(t), { autoAlpha: 0 }, at);
  }

  /* ── Background Stack (palette name or CSS color/gradient) ────────────── */
  function bg(layer, fill, at, { dur = 0.33, ease = 'none' } = {}) {
    layer = $(layer);
    const resolved = gradient(fill);
    let st = layer.querySelector(':scope > .bgstack');
    if (!st) {
      st = el('<div class="bgstack"></div>');
      layer.prepend(st);
    }
    const b = el(`<div class="bgfill" style="background:${resolved}"></div>`);
    st.appendChild(b);
    if (at <= 0 && dur === 0) {
      gsap.set(b, { autoAlpha: 1 });
    } else {
      tl.set(b, { autoAlpha: 0 }, 0);
      tl.to(b, { autoAlpha: 1, duration: dur, ease }, at);
    }
    return b;
  }

  /* ── Status Bar SVG ───────────────────────────────────────────────────── */
  function statusIcons(dark) {
    const c = dark ? '#fff' : '#111';
    return `<svg width="74" height="13" viewBox="0 0 78 14" style="vertical-align:middle"><g fill="${c}">
      <rect x="0" y="9" width="3.4" height="4.5" rx="1"/><rect x="5" y="6.5" width="3.4" height="7" rx="1"/>
      <rect x="10" y="4" width="3.4" height="9.5" rx="1"/><rect x="15" y="1" width="3.4" height="12.5" rx="1"/>
      <path d="M30 4.2a10 10 0 0 1 14 0l-1.5 1.6a7.8 7.8 0 0 0-11 0zM33 7.4a5.6 5.6 0 0 1 8 0L37 11.6z"/>
      <rect x="51" y="1" width="24" height="12" rx="3.5" fill="none" stroke="${c}" stroke-opacity=".45"/>
      <rect x="53" y="3" width="20" height="8" rx="2"/><rect x="76" y="5" width="1.6" height="4" rx=".8" opacity=".45"/>
    </g></svg>`;
  }

  /* ── 2D iPhone Mockup (Dodo / Showtime compatible) ────────────────────── */
  function phone({ content = '', src = null, dark = false, finish = 'black', scale = 1, x = '50%', y = '50%', bg: screenBg = null, id = null } = {}) {
    const cls = `phone${dark ? ' dark' : ''}${finish === 'silver' ? ' finish-silver' : ''}`;
    const p = el(`<div class="${cls}"${id ? ` id="${id}"` : ''}>
      <div class="screen"${screenBg ? ` style="background:${screenBg}"` : ''}>
        <div class="content">${src ? `<img src="${src}" style="width:100%;height:100%;object-fit:cover;display:block">` : content}</div>
        <div class="status"><span>9:41</span><span>${statusIcons(dark)}</span></div>
        <div class="island"></div><div class="homebar"></div>
      </div><div class="bezel"></div></div>`);
    gsap.set(p, { left: x, top: y, xPercent: -50, yPercent: -50, scale });
    return p;
  }

  function frameIn(p, at, { dur = 0.35 } = {}) {
    p = $(p);
    const parts = [p.querySelector('.bezel'), p.querySelector('.island'), p.querySelector('.status'), p.querySelector('.homebar')].filter(Boolean);
    tl.fromTo(parts, { autoAlpha: 0 }, { autoAlpha: 1, duration: dur, ease: 'none' }, at);
  }

  /* ── True 3D Extruded Phone Rig (Dresser-grade front + rim + camera back) ─ */
  function phone3d({
    content = '',
    src = null,
    dark = true,
    finish = 'silver',
    scale = 1,
    x = '50%',
    y = '50%',
    width = 424,
    height = 880,
    depth = 26,
    notch = true,
    statusBar = true,
    id = null
  } = {}) {
    const layers = 5;
    let slabs = '';
    for (let i = 1; i < layers; i++) {
      const z = -depth / 2 + (depth * i) / layers;
      slabs += `<div class="p3-slab" style="transform:translateZ(${z.toFixed(1)}px)"></div>`;
    }
    const p = el(`<div class="phone3d${dark ? ' dark' : ''}" data-finish="${finish}"${id ? ` id="${id}"` : ''} style="--p3-w:${width}px;--p3-h:${height}px;--p3-d:${depth}px">
      ${slabs}
      <div class="p3-side-l">
        <div class="p3-hw-btn" style="top:118px;height:36px"></div>
        <div class="p3-hw-btn" style="top:184px;height:68px"></div>
        <div class="p3-hw-btn" style="top:270px;height:68px"></div>
      </div>
      <div class="p3-side-r">
        <div class="p3-hw-btn" style="top:210px;height:96px"></div>
      </div>
      <div class="p3-face p3-back">
        <div class="p3-back-inner">
          <div class="p3-plateau">
            <div class="p3-lens l1"></div>
            <div class="p3-lens l2"></div>
            <div class="p3-lens l3"></div>
            <div class="p3-flash"></div>
            <div class="p3-lidar"></div>
          </div>
          <div class="p3-back-plate"></div>
        </div>
      </div>
      <div class="p3-face p3-front">
        <div class="p3-front-inner">
          <div class="p3-screen">
            <div class="p3-screen-content">${src ? `<img src="${src}" style="width:100%;height:100%;object-fit:cover;display:block">` : content}</div>
            ${statusBar ? `<div class="p3-status"><span>9:41</span><span>${statusIcons(dark)}</span></div>` : ''}
            ${notch ? '<div class="p3-island"></div>' : ''}
            <div class="p3-homebar"></div>
            <div class="p3-glass-sheen"></div>
          </div>
        </div>
      </div>
    </div>`);
    gsap.set(p, { left: x, top: y, xPercent: -50, yPercent: -50, scale, transformPerspective: 1800 });
    return p;
  }

  /* ── 2D Camera (Dodo) & 3D Camera (Dresser) ───────────────────────────── */
  function cam(c, target, { at = 0, scale = 1, dur = D.l, ease = E.move, ox = 0, oy = 0 } = {}) {
    c = $(c);
    const W = stage().offsetWidth;
    const H = stage().offsetHeight;
    let cx = W / 2;
    let cy = H / 2;
    if (target && target.x != null) {
      cx = target.x;
      cy = target.y;
    } else if (target) {
      const back = tl.time();
      tl.seek(at, false);
      const prev = c.style.transform;
      c.style.transform = 'none';
      const r = $(target).getBoundingClientRect();
      const s = stage().getBoundingClientRect();
      const k = s.width / W || 1;
      cx = (r.left + r.width / 2 - s.left) / k;
      cy = (r.top + r.height / 2 - s.top) / k;
      c.style.transform = prev;
      tl.seek(back, false);
    }
    const v = { x: W / 2 - (cx + ox) * scale, y: H / 2 - (cy + oy) * scale, scale };
    if (dur === 0) tl.set(c, v, at);
    else tl.to(c, { ...v, duration: dur, ease }, at);
  }

  function cam3d(c, { at = 0, dur = D.l, ease = E.move, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1, blur = null } = {}) {
    c = $(c);
    const props = { x, y, z, rotationX: rx, rotationY: ry, rotationZ: rz, scale };
    if (blur != null) props.filter = `blur(${blur}px)`;
    if (dur === 0) tl.set(c, props, at);
    else tl.to(c, { ...props, duration: dur, ease }, at);
  }

  /* ── Appear & Exit Primitives ─────────────────────────────────────────── */
  function pop(t, at, { dur = D.s, from = 0, ease = E.pop, rot = 0, sound = 'pop' } = {}) {
    tl.fromTo(T(t), { scale: from, autoAlpha: 0, rotation: rot }, { scale: 1, autoAlpha: 1, rotation: 0, duration: dur, ease, immediateRender: false }, at);
    if (sound) sfx(sound, at, 0.8);
  }

  function blurIn(t, at, { dur = 0.45, blur = 14, scale = 1.06, y = 0, stagger = 0 } = {}) {
    tl.fromTo(
      T(t),
      { autoAlpha: 0, filter: `blur(${blur}px)`, scale, y },
      { autoAlpha: 1, filter: 'blur(0px)', scale: 1, y: 0, duration: dur, ease: E.arrive, stagger, immediateRender: false },
      at
    );
  }

  function blurOut(t, at, { dur = 0.3, blur = 12, scale = 1 } = {}) {
    tl.to(T(t), { autoAlpha: 0, filter: `blur(${blur}px)`, scale, duration: dur, ease: 'power1.in' }, at);
  }

  function rise(t, at, { dur = 0.55, from = 120, blur = true } = {}) {
    tl.fromTo(T(t), { yPercent: -50 + from }, { yPercent: -50, duration: dur, ease: E.arrive, immediateRender: false }, at);
    if (blur && A(t).length === 1) blurX(t, at, { dur: dur * 0.6, peak: 34, mode: 'in', vertical: true });
  }

  function fadeUp(t, at, { dur = D.m, y = 24, stagger = 0.04 } = {}) {
    tl.fromTo(T(t), { y, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: dur, ease: E.arrive, stagger, immediateRender: false }, at);
  }

  function out(t, at, { dur = 0.25, scale = 0.92 } = {}) {
    tl.to(T(t), { autoAlpha: 0, scale, duration: dur, ease: E.leave }, at);
  }

  function chips(t, at, { each = 0.13, dx = 60, dy = 0, blur = 10, dur = 0.45 } = {}) {
    tl.fromTo(
      T(t),
      { x: dx, y: dy, autoAlpha: 0, filter: `blur(${blur}px)` },
      { x: 0, y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: dur, ease: E.arrive, stagger: each, immediateRender: false },
      at
    );
  }

  function draw(t, at, { dur = 0.6, ease = E.move, stagger = 0.08 } = {}) {
    A(t).forEach((p, i) => {
      const L = p.getTotalLength();
      gsap.set(p, { strokeDasharray: L + 1, strokeDashoffset: L + 1 });
      tl.to(p, { strokeDashoffset: 0, duration: dur, ease }, at + i * stagger);
    });
  }

  function words(t, text, at, { per = 0.07, dur = 0.25 } = {}) {
    const node = $(t);
    node.innerHTML = '';
    const ws = text.split(' ').map((w, i, a) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = w + (i < a.length - 1 ? ' ' : '');
      node.appendChild(s);
      return s;
    });
    ws.forEach((w, i) =>
      tl.fromTo(w, { autoAlpha: 0, filter: 'blur(6px)', y: 6 }, { autoAlpha: 1, filter: 'blur(0px)', y: 0, duration: dur, ease: E.arrive }, at + i * per)
    );
    return at + ws.length * per + dur;
  }

  function type(t, text, at, { cps = 24, cursor: showCur = true, from = '#b8b8c0', sound = 'type', follow = null, keep = 0.72 } = {}) {
    const node = $(t);
    node.innerHTML = '';
    const to = getComputedStyle(node).color;
    const chars = [...text].map((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      node.appendChild(s);
      return s;
    });
    let cur = null;
    if (showCur) {
      cur = document.createElement('span');
      cur.className = 'cursor';
      node.appendChild(cur);
      tl.set(cur, { autoAlpha: 0 }, 0).set(cur, { autoAlpha: 1 }, at);
    }
    const step = 1 / cps;
    chars.forEach((c, i) => {
      tl.set(c, { display: 'none' }, 0)
        .set(c, { display: 'inline-block' }, at + i * step)
        .fromTo(c, { autoAlpha: 0, color: from }, { autoAlpha: 1, color: to, duration: 0.12, ease: 'none' }, at + i * step);
    });
    const end = at + chars.length * step;
    if (cur) for (let k = 0; k < 4; k++) tl.set(cur, { autoAlpha: k % 2 ? 1 : 0 }, end + 0.3 + k * 0.27);
    if (sound) for (let i = 0; i < chars.length; i += 2) sfx(sound, at + i * step, 0.42);
    if (follow) {
      const vp = $(follow);
      const W = vp.clientWidth * keep;
      let x = 0;
      gsap.set(chars, { display: 'inline-block' });
      chars.forEach((c, i) => {
        const r = c.offsetLeft + c.offsetWidth;
        if (r > W && r - W > x) {
          x = r - W;
          tl.to(node, { x: -x, duration: 0.16, ease: E.move }, at + i * step);
        }
      });
      gsap.set(chars, { display: 'none' });
    }
    return end;
  }

  function seed(t, at, { color = 'var(--accent)', size = 26, dur = 0.4, sound = 'pop' } = {}) {
    const n = $(t);
    const d = el(`<div class="seed" style="width:${size}px;height:${size}px;background:${color}"></div>`);
    n.parentElement.appendChild(d);
    const r = rectAt(n, at + dur);
    const c = center(r);
    const pr = rectAt(n.parentElement, at);
    const k = pr.w / n.parentElement.offsetWidth || 1;
    gsap.set(d, { left: (c.x - pr.x) / k - size / 2, top: (c.y - pr.y) / k - size / 2, autoAlpha: 0 });
    tl.fromTo(d, { scale: 0, autoAlpha: 1 }, { scale: 1, duration: 0.15, ease: E.pop }, at)
      .fromTo(n, { scale: 0.15, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: dur, ease: E.popBig }, at + 0.12)
      .to(d, { scale: 3, autoAlpha: 0, duration: 0.2, ease: 'power1.in' }, at + 0.14);
    if (sound) sfx(sound, at, 0.7);
    return at + 0.12 + dur;
  }

  /* ── Micro-life (Law #2: Nothing stands still) ────────────────────────── */
  function float(t, from, to, { amp = 8, rot = 1.5, period = 2.6, phase = 0 } = {}) {
    const n = $(t);
    const o = { p: 0 };
    tl.to(
      o,
      {
        p: 1,
        duration: to - from,
        ease: 'none',
        onUpdate: () => {
          const ph = ((o.p * (to - from)) / period) * Math.PI * 2 + phase;
          gsap.set(n, { y: Math.sin(ph) * amp, rotation: Math.sin(ph * 0.7) * rot });
        }
      },
      from
    );
  }

  function wiggle(t, at, { rot = 10, n = 3, dur = 0.5, scale = 1.06, origin = '50% 90%' } = {}) {
    const node = $(t);
    gsap.set(node, { transformOrigin: origin });
    const step = dur / (n * 2);
    tl.to(node, { scale, duration: step, ease: 'power1.out' }, at);
    for (let i = 0; i < n * 2; i++) {
      tl.to(node, { rotation: (i % 2 ? -1 : 1) * rot * (1 - i / (n * 2)), duration: step, ease: 'sine.inOut' }, at + i * step);
    }
    tl.to(node, { rotation: 0, scale: 1, duration: step * 1.5, ease: E.arrive }, at + dur);
  }

  function poses(list, at, { fps = 8, loops = 2 } = {}) {
    const ps = A(list);
    const step = 1 / fps;
    gsap.set(ps.slice(1), { autoAlpha: 0 });
    for (let k = 0; k < loops * ps.length; k++) {
      const i = k % ps.length;
      tl.set(ps, { autoAlpha: 0 }, at + k * step).set(ps[i], { autoAlpha: 1 }, at + k * step);
    }
    tl.set(ps, { autoAlpha: 0 }, at + loops * ps.length * step).set(ps[0], { autoAlpha: 1 }, at + loops * ps.length * step);
  }

  function spinY(t, at, { turns = 1, dur = 0.6, ease = E.move } = {}) {
    tl.fromTo(T(t), { rotationY: 0 }, { rotationY: 360 * turns, duration: dur, ease }, at);
  }

  function press(t, at, { depth = 0.94, sound = 'tap' } = {}) {
    tl.to($(t), { scale: depth, duration: 0.09, ease: 'power2.out' }, at).to($(t), { scale: 1, duration: 0.28, ease: E.pop }, at + 0.09);
    if (sound) sfx(sound, at);
  }

  /* ── Cursors: Hand (Dodo), macOS Arrow Pointer (Dresser), Glass Tap Ring (Showtime) ── */
  const HAND_SVG = `<svg viewBox="0 0 64 64"><path d="M24 30V12a5 5 0 0 1 10 0v14l2-.4a5 5 0 0 1 5.6 3.2l.4-.1a5 5 0 0 1 6 3.6l.3-.1a5 5 0 0 1 6 4.7V45c0 9-6 15-15 15h-3c-6 0-10-3-13-8l-8-12a4.6 4.6 0 0 1 7-6z" fill="#fff" stroke="#111" stroke-width="3" stroke-linejoin="round"/></svg>`;
  const ARROW_SVG = `<svg viewBox="0 0 48 56"><path d="M7 5 L7 43 L17 34 L24 49 L30 46 L23 31 L37 31 Z" fill="#111113" stroke="#ffffff" stroke-width="3.6" stroke-linejoin="round"/></svg>`;

  function tapRing(x, y, at, { parent = '#stage', size = 128, dur = 0.56, sound = 'tap' } = {}) {
    const r = el(`<div class="tap-ring" style="width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px"></div>`);
    $(parent).appendChild(r);
    tl.set(r, { autoAlpha: 0, scale: 0.25 }, 0)
      .to(r, { autoAlpha: 0.95, scale: 0.85, duration: 0.14, ease: E.arrive }, at - 0.04)
      .to(r, { scale: 0.72, duration: 0.09, ease: 'power2.out' }, at + 0.1)
      .to(r, { scale: 1.25, autoAlpha: 0, duration: dur - 0.23, ease: E.arrive }, at + 0.19);
    if (sound) sfx(sound, at);
    return r;
  }

  function tap(x, y, at, { parent = '#stage', from = [140, 160], hold = 0.18, ripple = true, size = 64 } = {}) {
    const h = el(`<div class="hand" style="width:${size}px;height:${size}px">${HAND_SVG}</div>`);
    $(parent).appendChild(h);
    gsap.set(h, { left: x - size * 0.32, top: y - size * 0.08, autoAlpha: 0 });
    tl.fromTo(h, { x: from[0], y: from[1], autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: 0.35, ease: E.arrive, immediateRender: false }, at - 0.35)
      .to(h, { scale: 0.86, duration: 0.08, ease: 'power2.out' }, at)
      .to(h, { scale: 1, duration: 0.2, ease: E.pop }, at + 0.08)
      .to(h, { x: from[0] * 0.6, y: from[1] * 0.6, autoAlpha: 0, duration: 0.35, ease: E.leave }, at + hold + 0.2);
    if (ripple) {
      const r = el('<div class="ripple"></div>');
      $(parent).appendChild(r);
      gsap.set(r, { left: x - 40, top: y - 40, autoAlpha: 0 });
      tl.fromTo(r, { scale: 0.2, autoAlpha: 0.5 }, { scale: 1.5, autoAlpha: 0, duration: 0.45, ease: E.arrive, immediateRender: false }, at);
    }
    sfx('tap', at);
  }

  function cursor({ parent = '#stage', size = 80, travel = 0.42, ripple = true } = {}) {
    const h = el(`<div class="hand" style="width:${size}px;height:${size}px">${HAND_SVG}</div>`);
    $(parent).appendChild(h);
    gsap.set(h, { autoAlpha: 0, left: 0, top: 0 });
    let vis = false;
    const api = {
      tap(x, y, at, { move = travel } = {}) {
        const L = { left: x - size * 0.32, top: y - size * 0.08 };
        if (!vis) {
          tl.set(h, { ...L, x: 110, y: 130, autoAlpha: 0 }, at - 0.4).to(h, { x: 0, y: 0, autoAlpha: 1, duration: 0.4, ease: E.arrive }, at - 0.4);
          vis = true;
        } else {
          tl.to(h, { ...L, duration: move, ease: E.move }, at - move);
        }
        tl.to(h, { scale: 0.86, duration: 0.08, ease: 'power2.out' }, at).to(h, { scale: 1, duration: 0.22, ease: E.pop }, at + 0.08);
        if (ripple) {
          const r = el('<div class="ripple"></div>');
          $(parent).appendChild(r);
          gsap.set(r, { left: x - 40, top: y - 40, autoAlpha: 0 });
          tl.fromTo(r, { scale: 0.2, autoAlpha: 0.5 }, { scale: 1.5, autoAlpha: 0, duration: 0.45, ease: E.arrive, immediateRender: false }, at);
        }
        sfx('tap', at);
        return api;
      },
      leave(at) {
        if (!vis) return api;
        tl.to(h, { x: 90, y: 110, autoAlpha: 0, duration: 0.35, ease: E.leave }, at).set(h, { x: 0, y: 0 }, at + 0.36);
        vis = false;
        return api;
      },
      el: h
    };
    return api;
  }

  /* Persistent crisp macOS arrow cursor (Dresser Act 4) */
  function pointer({ parent = '#stage', size = 58 } = {}) {
    const c = el(`<div class="mac-cursor" style="width:${size}px;height:${Math.round(size * 1.16)}px">${ARROW_SVG}</div>`);
    $(parent).appendChild(c);
    gsap.set(c, { autoAlpha: 0, left: 0, top: 0 });
    let vis = false;
    const tipOffset = (x, y) => ({ left: x - size * 0.14, top: y - size * 0.1 });
    const api = {
      moveTo(x, y, at, { dur = 0.45, from = [-120, 140] } = {}) {
        const L = tipOffset(x, y);
        if (!vis) {
          tl.set(c, { left: L.left + from[0], top: L.top + from[1], autoAlpha: 0 }, Math.max(0, at - 0.02))
            .to(c, { left: L.left, top: L.top, autoAlpha: 1, duration: dur, ease: E.arrive }, at);
          vis = true;
        } else {
          tl.to(c, { left: L.left, top: L.top, duration: dur, ease: E.move }, at);
        }
        return api;
      },
      click(at, { target = null, sound = 'click' } = {}) {
        tl.to(c, { scale: 0.84, duration: 0.08, ease: 'power2.out' }, at).to(c, { scale: 1, duration: 0.22, ease: E.pop }, at + 0.08);
        if (target) press(target, at, { depth: 0.96, sound: null });
        if (sound) sfx(sound, at);
        return api;
      },
      leave(at, { dx = 80, dy = 110, dur = 0.28 } = {}) {
        if (!vis) return api;
        tl.to(c, { x: dx, y: dy, autoAlpha: 0, duration: dur, ease: E.leave }, at);
        vis = false;
        return api;
      },
      el: c
    };
    return api;
  }

  /* ── Interactive UI Micro-Animations ──────────────────────────────────── */
  function toggle(t, at, { on = 'var(--accent)', tint = null, tintFill = null, sound = 'tap' } = {}) {
    const tg = $(t);
    const k = tg.querySelector('.knob');
    const travel = tg.offsetWidth - k.offsetWidth - tg.offsetHeight * 0.16;
    tl.to(k, { x: travel, duration: 0.2, ease: E.move }, at)
      .to(tg, { backgroundColor: on, duration: 0.12, ease: 'none' }, at + 0.04)
      .to(k, { scaleX: 1.12, duration: 0.1, ease: 'power1.out' }, at)
      .to(k, { scaleX: 1, duration: 0.2, ease: E.arrive }, at + 0.1);
    if (tint) bg(tint, tintFill, at + 0.03, { dur: 0.12 });
    if (sound) sfx(sound, at);
  }

  function select(tile, at, { fill = 'var(--accent-soft)', content = null, ring: ringEl = null } = {}) {
    tile = $(tile);
    tl.to(tile, { backgroundColor: fill, duration: 0.15, ease: 'none' }, at)
      .to(tile, { scale: 0.95, duration: 0.08 }, at)
      .to(tile, { scale: 1, duration: 0.3, ease: E.pop }, at + 0.08);
    if (content) {
      tl.to($(content), { scale: 1.18, y: -6, duration: 0.15, ease: 'power2.out' }, at).to($(content), { scale: 1, y: 0, duration: 0.4, ease: E.pop }, at + 0.15);
    }
    if (ringEl) tl.fromTo($(ringEl), { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: E.arrive }, at);
    sfx('tap', at);
  }

  function roll(t, from, to, at, { dur = 0.7, stagger = 0.06, spins = 1, sep = ' ', sound = 'riser' } = {}) {
    const node = $(t);
    const fmt = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    let a = fmt(from);
    let b = fmt(to);
    const L = Math.max(a.length, b.length);
    a = a.padStart(L, ' ');
    b = b.padStart(L, ' ');
    node.innerHTML = '';
    node.classList.add('roll');
    const cols = [];
    for (let i = 0; i < L; i++) {
      const ca = a[i];
      const cb = b[i];
      if (/\d/.test(cb)) {
        const da = /\d/.test(ca) ? +ca : 0;
        const db = +cb;
        const seq = [];
        let d = da;
        seq.push(d);
        const steps = ((db - da + 10) % 10) + 10 * spins;
        for (let s = 0; s < steps; s++) {
          d = (d + 1) % 10;
          seq.push(d);
        }
        const col = el(`<span class="rcol"><span class="rstrip">${seq.map((x) => `<span>${x}</span>`).join('')}</span></span>`);
        node.appendChild(col);
        if (ca === ' ') tl.fromTo(col, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power1.in' }, at + 0.12);
        cols.push({ strip: col.firstChild, n: seq.length });
      } else {
        node.appendChild(el(`<span class="rch">${cb === ' ' ? '\u00a0' : cb}</span>`));
      }
    }
    cols.forEach((c, i) => {
      const d = dur + i * stagger;
      tl.fromTo(c.strip, { yPercent: 0 }, { yPercent: (-100 * (c.n - 1)) / c.n, duration: d, ease: 'power3.inOut' }, at);
      blurX(c.strip, at, { dur: d, peak: 7, mode: 'inout', vertical: true });
    });
    if (sound) sfx(sound, at, 0.5);
    sfx('pop', at + dur + stagger * cols.length, 0.5);
    return at + dur + stagger * cols.length;
  }

  function count(t, from, to, at, { dur = D.counter, prefix = '', suffix = '', sep = ' ', ease = E.move, sound = 'riser' } = {}) {
    const node = $(t);
    const o = { v: from };
    const fmt = (v) => prefix + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep) + suffix;
    tl.set(node, { textContent: fmt(from) }, 0).to(o, { v: to, duration: dur, ease, onUpdate: () => (node.textContent = fmt(o.v)) }, at);
    if (sound) sfx(sound, at, 0.4);
  }

  function ring(host, at, { size = 160, ticks = 28, color = 'var(--accent)', base = '#3A3A3F', dur = 0.9, check = true, stroke = 10 } = {}) {
    host = $(host);
    const R = size / 2 - stroke;
    const c = size / 2;
    let s = `<svg class="ringsvg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="${base}" stroke-width="${stroke * 0.5}" class="rbase"/>`;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
      const r1 = R - stroke * 0.5;
      const r2 = R + stroke * 0.5;
      s += `<line class="tick" x1="${c + Math.cos(a) * r1}" y1="${c + Math.sin(a) * r1}" x2="${c + Math.cos(a) * r2}" y2="${c + Math.sin(a) * r2}" stroke="${color}" stroke-width="${stroke * 0.42}" stroke-linecap="round"/>`;
    }
    if (check) {
      s += `<path class="check" d="M${c - R * 0.38} ${c + R * 0.02} L${c - R * 0.08} ${c + R * 0.3} L${c + R * 0.42} ${c - R * 0.3}" fill="none" stroke="${color}" stroke-width="${stroke * 1.1}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    host.innerHTML = s + '</svg>';
    const tk = $$('.tick', host);
    tl.set(tk, { autoAlpha: 0 }, 0);
    tk.forEach((x, i) =>
      tl.fromTo(x, { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.12, ease: E.pop }, at + (i * dur) / ticks)
    );
    if (check) {
      const ck = $('.check', host);
      draw(ck, at + dur * 0.35, { dur: 0.3, ease: E.arrive });
      sfx('success', at + dur * 0.4);
    }
    return at + dur;
  }

  /* ── Reward & Particle Effects ────────────────────────────────────────── */
  function burst(
    parent,
    at,
    { x = 960, y = 540, count: cnt = 40, make = null, seed: sd = 7, speed = [900, 2200], angle = [-180, 0], gravity = 2600, dur = 1.6, size = [40, 120], spin = 720, depth = true, toward = 0, sound = 'coins' } = {}
  ) {
    const R = rng(sd);
    const host = $(parent);
    for (let i = 0; i < cnt; i++) {
      const s = size[0] + R() * (size[1] - size[0]);
      const p = make ? make(i, s, R) : el(`<div class="coin" style="width:${s}px;height:${s}px"></div>`);
      p.classList.add('particle');
      gsap.set(p, { x: x - s / 2, y: y - s / 2, autoAlpha: 0 });
      host.appendChild(p);
      const a = ((angle[0] + R() * (angle[1] - angle[0])) * Math.PI) / 180;
      const v = speed[0] + R() * (speed[1] - speed[0]);
      const vx = Math.cos(a) * v;
      const vy = Math.sin(a) * v;
      const rot = (R() - 0.5) * spin;
      const fl = R() * 360;
      const delay = R() * 0.08;
      const z = depth ? 0.6 + R() * 0.8 : 1;
      const o = { t: 0 };
      tl.to(
        o,
        {
          t: dur,
          duration: dur,
          ease: 'none',
          onUpdate: () => {
            const q = o.t;
            const k = toward ? 1 + toward * q * q * (0.4 + z) : 1;
            const sc = Math.min(1, q * 8) * z * k;
            gsap.set(p, {
              x: x - s / 2 + vx * q * z * k,
              y: y - s / 2 + (vy * q + (gravity * q * q) / 2) * z * k,
              rotation: rot * q,
              rotationY: fl + rot * q * 0.7,
              scale: sc,
              filter: toward && sc > 1.6 ? `blur(${Math.min(14, (sc - 1.6) * 6).toFixed(1)}px)` : 'none',
              autoAlpha: q <= 0 ? 0 : Math.min(1, (dur - q) * 4)
            });
          }
        },
        at + delay
      );
    }
    if (sound) sfx(sound, at);
  }

  const confetti = (colors) => (i, s) => {
    const cs = colors || ['var(--accent)', '#60a5fa', '#a855f7', '#2ebd59', '#ff5c8a', '#ffd233'];
    return el(`<div class="confetti" style="width:${s * 0.28}px;height:${s * 0.5}px;background:${cs[i % cs.length]};border-radius:${i % 3 ? 3 : s}px"></div>`);
  };

  function rays(parent, at, { x = 960, y = 540, size = 900, hole = 0.18, dur = 0.9, spin = 25, color = '59,130,246' } = {}) {
    const m = `radial-gradient(circle,transparent 0,transparent ${hole * 100}%,#000 ${hole * 100 + 8}%,#000 32%,transparent 72%)`;
    const r = el(
      `<div class="rays" style="width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px;-webkit-mask:${m};mask:${m};background:repeating-conic-gradient(from 0deg,rgba(${color},0) 0deg 5deg,rgba(${color},.7) 7deg 9deg,rgba(${color},0) 11deg 15deg)"></div>`
    );
    const g = el(
      `<div class="glow" style="width:${size * 0.8}px;height:${size * 0.8}px;left:${x - size * 0.4}px;top:${y - size * 0.4}px;background:radial-gradient(circle,rgba(${color},.55) 0,rgba(${color},.2) 35%,rgba(${color},0) 70%)"></div>`
    );
    $(parent).append(g, r);
    tl.set([r, g], { autoAlpha: 0 }, 0)
      .fromTo(r, { scale: 0.2, autoAlpha: 0, rotation: 0 }, { scale: 1, autoAlpha: 1, rotation: spin, duration: 0.3, ease: E.arrive }, at)
      .to(r, { autoAlpha: 0, rotation: spin * 2, duration: dur - 0.3, ease: 'power1.in' }, at + 0.3)
      .fromTo(g, { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25, ease: E.arrive }, at)
      .to(g, { autoAlpha: 0, scale: 1.2, duration: dur, ease: 'power1.in' }, at + 0.25);
  }

  function flash(at, { parent = '#stage', x = '50%', y = '50%', inDur = 0.12, hold = 0.04, outDur = 0.4, color = '59,130,246', sound = 'hit' } = {}) {
    const f = el(`<div class="flash" style="background:radial-gradient(circle at ${x} ${y},#fff 0,#eff6ff 22%,rgba(${color},.55) 45%,rgba(${color},0) 70%)"></div>`);
    $(parent).appendChild(f);
    tl.set(f, { autoAlpha: 0, scale: 0.2 }, 0)
      .to(f, { autoAlpha: 1, scale: 3, duration: inDur, ease: 'power2.in' }, at)
      .to(f, { autoAlpha: 0, scale: 4, duration: outDur, ease: E.arrive }, at + inDur + hold);
    if (sound) sfx(sound, at, 0.7);
    return at + inDur;
  }

  /* ── Directional Motion Blur (SVG feGaussianBlur) ─────────────────────── */
  let _fid = 0;
  function blurX(t, at, { dur = D.whip, peak = 54, mode = 'out', vertical = false } = {}) {
    const n = $(t);
    const id = 'mbf' + ++_fid;
    const svg =
      document.getElementById('mb-defs') ||
      (() => {
        const d = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        d.id = 'mb-defs';
        d.setAttribute('width', 0);
        d.setAttribute('height', 0);
        d.style.position = 'absolute';
        document.body.appendChild(d);
        return d;
      })();
    svg.insertAdjacentHTML('beforeend', `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0 0"/></filter>`);
    const g = svg.querySelector('#' + id + ' feGaussianBlur');
    const v = (x) => (vertical ? `0 ${x}` : `${x} 0`);
    tl.set(n, { filter: `url(#${id})` }, at).set(g, { attr: { stdDeviation: v(0) } }, at);
    if (mode === 'out') tl.to(g, { attr: { stdDeviation: v(peak) }, duration: dur, ease: 'power2.in' }, at);
    else if (mode === 'in') tl.fromTo(g, { attr: { stdDeviation: v(peak) } }, { attr: { stdDeviation: v(0) }, duration: dur, ease: 'power2.out' }, at);
    else {
      tl.to(g, { attr: { stdDeviation: v(peak) }, duration: dur / 2, ease: 'power2.in' }, at).to(
        g,
        { attr: { stdDeviation: v(0) }, duration: dur / 2, ease: 'power2.out' },
        at + dur / 2
      );
    }
    tl.set(n, { filter: 'none' }, at + dur + 0.02);
  }

  /* ── Dodo Transitions (T1–T14) ────────────────────────────────────────── */
  function morph(a, b, at, { dur = 0.35, overlap = 0.1, blur = 8, rot = 0 } = {}) {
    const h = dur / 2;
    tl.to($(a), { scale: 0.2, autoAlpha: 0, rotation: rot, filter: `blur(${blur}px)`, duration: h, ease: 'power2.in' }, at).fromTo(
      $(b),
      { scale: 0.2, autoAlpha: 0, rotation: -rot, filter: `blur(${blur}px)` },
      { scale: 1, autoAlpha: 1, rotation: 0, filter: 'blur(0px)', duration: h * 1.4, ease: E.popBig, immediateRender: false },
      at + h - overlap
    );
    sfx('pop', at + h, 0.7);
    return at + h - overlap + h * 1.4;
  }

  function flip(a, b, at, { dur = 0.3, axis = 'Y', persp = 900 } = {}) {
    const AEl = $(a);
    const BEl = $(b);
    const k = 'rotation' + axis;
    [AEl, BEl].forEach((n) => {
      gsap.set(n.parentElement, { perspective: persp });
      n.style.backfaceVisibility = 'hidden';
    });
    tl.set(BEl, { autoAlpha: 0, [k]: -90 }, 0)
      .to(AEl, { [k]: 90, duration: dur * 0.45, ease: 'power2.in' }, at)
      .set(AEl, { autoAlpha: 0 }, at + dur * 0.45)
      .set(BEl, { autoAlpha: 1 }, at + dur * 0.45)
      .to(BEl, { [k]: 0, duration: dur * 0.55, ease: E.arrive }, at + dur * 0.45);
    sfx('whoosh', at, 0.35);
  }

  function grow(box, at, { from, dur = 0.45, ease = E.arrive, radius = null, endRadius = null, reveal = null, revealAt = 0.15 } = {}) {
    box = $(box);
    const B = rectAt(box, at);
    const ABox = rectAt(from, at);
    const k = B.w / box.offsetWidth || 1;
    const ins = (r) => `${(r.y - B.y) / k}px ${(B.x + B.w - r.x - r.w) / k}px ${(B.y + B.h - r.y - r.h) / k}px ${(r.x - B.x) / k}px`;
    const r0 = radius != null ? radius : Math.min(ABox.w, ABox.h) / 2 / k;
    const r1 = endRadius != null ? endRadius : parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0;
    tl.set(box, { autoAlpha: 0 }, 0)
      .set(box, { autoAlpha: 1 }, at)
      .fromTo(box, { clipPath: `inset(${ins(ABox)} round ${r0}px)` }, { clipPath: `inset(0px 0px 0px 0px round ${r1}px)`, duration: dur, ease }, at)
      .set(box, { clipPath: 'none' }, at + dur);
    if (reveal) fadeUp(reveal, at + revealAt, { y: 10, dur: 0.35 });
    sfx('swoosh', at, 0.4);
    return at + dur;
  }

  function collapse(box, at, { to, dur = 0.3, ease = E.snap, radius = null, startRadius = 0, hideAfter = true } = {}) {
    box = $(box);
    const B = rectAt(box, at);
    const ABox = to.x != null ? to : rectAt(to, at);
    const k = B.w / box.offsetWidth || 1;
    const ins = `${(ABox.y - B.y) / k}px ${(B.x + B.w - ABox.x - ABox.w) / k}px ${(B.y + B.h - ABox.y - ABox.h) / k}px ${(ABox.x - B.x) / k}px`;
    const r = radius != null ? radius : Math.min(ABox.w, ABox.h) / 2 / k;
    tl.fromTo(box, { clipPath: `inset(0px 0px 0px 0px round ${startRadius}px)` }, { clipPath: `inset(${ins} round ${r}px)`, duration: dur, ease }, at);
    if (hideAfter) tl.set(box, { autoAlpha: 0 }, at + dur + F);
    return at + dur;
  }

  function iris(t, at, { r = '18%', cx = '50%', cy = '40%', dur = 0.2 } = {}) {
    tl.fromTo($(t), { clipPath: `circle(150% at ${cx} ${cy})` }, { clipPath: `circle(${r} at ${cx} ${cy})`, duration: dur, ease: E.snap }, at);
    sfx('whoosh', at, 0.4);
  }

  function handoff(a, b, at, { dur = 0.6, ease = E.move, layer = '#fly', arc = 0, hideB = true } = {}) {
    a = $(a);
    b = $(b);
    const ARect = rectAt(a, at);
    const BRect = rectAt(b, at + dur);
    const lay =
      $(layer) ||
      (() => {
        const l = el('<div id="fly"></div>');
        stage().appendChild(l);
        return l;
      })();
    const back = tl.time();
    tl.seek(at, false);
    const c = a.cloneNode(true);
    tl.seek(back, false);
    c.removeAttribute('id');
    c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    c.classList.add('flying');
    lay.appendChild(c);
    const w = a.offsetWidth;
    const h = a.offsetHeight;
    gsap.set(c, { width: w, height: h, transformOrigin: '0 0', x: ARect.x, y: ARect.y, scaleX: ARect.w / w, scaleY: ARect.h / h, autoAlpha: 0 });
    if (hideB) tl.set(b, { autoAlpha: 0 }, 0);
    tl.set(c, { autoAlpha: 1 }, at)
      .set(a, { autoAlpha: 0 }, at)
      .to(c, { x: BRect.x, y: BRect.y, scaleX: BRect.w / w, scaleY: BRect.h / h, duration: dur, ease }, at);
    if (arc) tl.to(c, { y: `-=${arc}`, duration: dur / 2, ease: 'sine.out', yoyo: true, repeat: 1 }, at);
    tl.set(b, { autoAlpha: 1 }, at + dur).set(c, { autoAlpha: 0 }, at + dur);
    return at + dur;
  }

  function liftOut(t, at, { scale = 1.25, y = 0, behind = [], blur = 14, dim = 0.75, dur = 0.4, shadow = '0 40px 90px rgba(0,0,0,.25)' } = {}) {
    tl.to($(t), { scale, y, boxShadow: shadow, duration: dur, ease: E.arrive }, at);
    if (behind.length) {
      tl.fromTo(T(behind), { filter: 'blur(0px) brightness(1)' }, { filter: `blur(${blur}px) brightness(${dim})`, scale: 0.96, duration: dur, ease: E.move }, at);
    }
    sfx('whoosh', at, 0.3);
  }

  function swap(oldP, newP, at, { dur = 0.5 } = {}) {
    tl.to($(oldP), { yPercent: '+=120', duration: dur, ease: E.leave }, at);
    rise(newP, at + dur * 0.45, { dur: dur * 1.1 });
    sfx('whoosh', at, 0.6);
  }

  function scrollWhip(content, at, { dist = -1600, dur = 0.6, peak = 30 } = {}) {
    tl.to($(content), { y: dist, duration: dur, ease: 'power2.in' }, at);
    blurX(content, at, { dur, peak, mode: 'out', vertical: true });
    sfx('whoosh', at, 0.6);
  }

  function whip(outSel, inSel, at, { dir = -1, dur = D.whip, dist = 1.15, blur = 65, sound = 'whoosh' } = {}) {
    const W = stage().offsetWidth;
    if (outSel) {
      tl.to($(outSel), { x: dir * W * dist, duration: dur, ease: 'power2.in' }, at);
      if (blur) blurX(outSel, at, { dur, peak: blur, mode: 'out' });
    }
    if (inSel) {
      tl.fromTo($(inSel), { x: -dir * W * dist }, { x: 0, duration: dur * 1.25, ease: E.arrive, immediateRender: false }, at + dur * 0.55);
      if (blur) blurX(inSel, at + dur * 0.55, { dur: dur * 0.8, peak: blur, mode: 'in' });
    }
    if (sound) sfx(sound, at);
  }

  function smear(parent, at, { y = 540, h = 260, color = 'var(--accent)', dur = 0.8, dir = 1, swapAt = 0.45 } = {}) {
    const W = stage().offsetWidth;
    const s = el(`<div class="smear" style="top:${y - h / 2}px;height:${h}px;--c:${color}"></div>`);
    $(parent).appendChild(s);
    tl.set(s, { autoAlpha: 0 }, 0)
      .fromTo(s, { x: dir > 0 ? -W * 0.9 : W * 0.9, scaleX: 0.4, autoAlpha: 1 }, { x: dir > 0 ? W * 0.9 : -W * 0.9, scaleX: 1.4, duration: dur, ease: 'power2.inOut' }, at)
      .to(s, { autoAlpha: 0, duration: 0.15 }, at + dur - 0.15);
    sfx('whoosh', at, 0.5);
    return at + dur * swapAt;
  }

  /* ═══ DRESSER LAUNCH-REEL SUPERPOWERS (T15–T18 + FX) ═══════════════════ */

  /* T15: 3D Flip-Reveal — phone rotates 360° showing rear camera plateau, then lands zoomed into front result */
  function flipReveal3d(phoneEl, at, { dur = 0.85, endScale = 1.24, endY = 0, endRx = 0, endRy = 0, turns = 1, onMidpoint = null, sound = 'whoosh' } = {}) {
    phoneEl = $(phoneEl);
    tl.to(
      phoneEl,
      {
        rotationY: 360 * turns + endRy,
        rotationX: endRx,
        rotationZ: 0,
        scale: endScale,
        y: endY,
        duration: dur,
        ease: E.whip
      },
      at
    ).set(phoneEl, { rotationY: endRy }, at + dur + 0.001);
    if (onMidpoint) onMidpoint(at + dur * 0.48);
    if (sound) sfx(sound, at + dur * 0.18, 0.72);
    return at + dur;
  }

  /* Crisp 1-frame live preset snap-swap (Dresser Act 3: pastel → cyan) */
  function snapSwap(outEl, inEl, at, { sound = 'click' } = {}) {
    tl.set(T(outEl), { autoAlpha: 0 }, at).set(T(inEl), { autoAlpha: 1 }, at);
    if (sound) sfx(sound, at, 0.75);
  }

  /* Holographic luminous gradient sweep across a UI dropdown or pill (Dresser Act 4) */
  function shimmerSweep(hostEl, at, { dur = 0.82, sound = 'shimmer' } = {}) {
    hostEl = $(hostEl);
    hostEl.classList.add('shimmer-host');
    const bar = el('<div class="shimmer-sweep"></div>');
    hostEl.appendChild(bar);
    tl.set(bar, { xPercent: -115, autoAlpha: 0 }, 0)
      .to(bar, { autoAlpha: 1, duration: 0.12, ease: 'power1.out' }, at)
      .to(bar, { xPercent: 115, duration: dur, ease: E.move }, at)
      .to(bar, { autoAlpha: 0, duration: 0.18, ease: 'power1.in' }, at + dur - 0.18);
    if (sound) sfx(sound, at, 0.45);
    return at + dur;
  }

  /* T16: Button-to-Portal Explosion — white button turns vibrant blue and expands to full canvas */
  function portalExpand(btnEl, portalEl, at, { dur = 0.42, fill = '#3b82f6', sound = 'warp' } = {}) {
    btnEl = $(btnEl);
    portalEl = $(portalEl);
    const W = stage().offsetWidth;
    const H = stage().offsetHeight;
    const B = rectAt(btnEl, at);
    const ins = `${B.y}px ${W - B.x - B.w}px ${H - B.y - B.h}px ${B.x}px`;
    const r0 = parseFloat(getComputedStyle(btnEl).borderRadius) || 18;
    tl.to(btnEl, { backgroundColor: fill, color: '#ffffff', duration: 0.12, ease: 'power1.out' }, at)
      .set(portalEl, { autoAlpha: 0 }, 0)
      .set(portalEl, { autoAlpha: 1 }, at + 0.06)
      .fromTo(
        portalEl,
        { clipPath: `inset(${ins} round ${r0}px)` },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: dur, ease: E.snap },
        at + 0.06
      )
      .set(portalEl, { clipPath: 'none' }, at + 0.06 + dur);
    if (sound) sfx(sound, at + 0.05, 0.85);
    return at + 0.06 + dur;
  }

  /* Deterministic Seekable Canvas-2D Starfield + Sweeping Light-Arc + Non-linear % → Done Morph (Dresser Act 5) */
  function starWarp(container, at, { dur = 2.05, doneAt = 0.68, doneLabel = 'Rendered', seed: sd = 42, starCount = 150, accent = '#3b82f6' } = {}) {
    container = $(container);
    const W = stage().offsetWidth;
    const H = stage().offsetHeight;
    const canvas = el(`<canvas class="warp-canvas" width="${W}" height="${H}"></canvas>`);
    const label = el('<div class="warp-label">0%</div>');
    container.append(canvas, label);
    const ctx = canvas.getContext('2d');
    const R = rng(sd);

    const stars = Array.from({ length: starCount }, () => {
      const ang = R() * Math.PI * 2;
      const dist = 0.04 + R() * 0.96;
      const speed = 0.25 + R() * 0.95;
      const rad = 1.2 + R() * 2.4;
      const alpha = 0.45 + R() * 0.55;
      return { ang, dist, speed, rad, alpha };
    });

    function drawFrame(p) {
      // Base luminous gradient
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.72);
      bgGrad.addColorStop(0, '#4f98ff');
      bgGrad.addColorStop(0.62, accent);
      bgGrad.addColorStop(1, '#266ce8');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Sweeping luminous shockwave arc (left → right across 0..0.62)
      if (p < 0.72) {
        const ap = Math.min(1, p / 0.68);
        const arcX = -W * 0.2 + ap * W * 1.45;
        const arcR = H * 1.15;
        ctx.save();
        ctx.beginPath();
        ctx.arc(arcX - arcR * 0.68, H * 0.5, arcR, -Math.PI * 0.42, Math.PI * 0.42);
        const lg = ctx.createLinearGradient(arcX - 180, 0, arcX + 120, 0);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.55, 'rgba(180,235,255,0.45)');
        lg.addColorStop(0.82, 'rgba(255,255,255,0.92)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 110;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      // Deterministic starfield: gently drifting then stretching into radial warp streaks after doneAt
      const warpFactor = p > doneAt ? Math.min(1, (p - doneAt) / (1 - doneAt)) : 0;
      const travel = p * 0.45 + warpFactor * warpFactor * 1.1;
      for (const s of stars) {
        const d = (s.dist + travel * s.speed) % 1.15;
        const r = d * Math.max(W, H) * 0.68;
        const x = W * 0.5 + Math.cos(s.ang) * r;
        const y = H * 0.5 + Math.sin(s.ang) * r;
        const streakLen = warpFactor > 0 ? (6 + warpFactor * 34 * s.speed) * Math.max(0.3, d) : 0;

        ctx.save();
        ctx.globalAlpha = s.alpha * Math.min(1, d * 4);
        if (streakLen > 2) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = s.rad * 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - Math.cos(s.ang) * streakLen, y - Math.sin(s.ang) * streakLen);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x, y, s.rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Non-linear progress readout (2% → 100% → doneLabel)
      if (p < doneAt) {
        const q = p / doneAt;
        // Ease in-out cubic curve so early percentages linger, middle surges, 100% settles
        const eased = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        const pct = Math.min(100, Math.max(1, Math.round(1 + eased * 99)));
        label.textContent = `${pct}%`;
        gsap.set(label, { scale: 1 });
      } else {
        label.textContent = doneLabel;
        const dp = (p - doneAt) / (1 - doneAt);
        gsap.set(label, { scale: 1 + dp * 0.34 });
      }
    }

    drawFrame(0);
    const o = { p: 0 };
    tl.to(o, { p: 1, duration: dur, ease: 'none', onUpdate: () => drawFrame(o.p) }, at);
    sfx('riser', at + 0.05, 0.55);
    sfx('success', at + dur * doneAt, 0.8);
    return at + dur;
  }

  /* Sweeping curved wave/iris wipe revealing next world (Dresser blue → pure white) */
  function irisWipe(layerEl, at, { dur = 0.42, from = '115% 50%', ease = E.whip, sound = 'whoosh' } = {}) {
    layerEl = $(layerEl);
    tl.set(layerEl, { autoAlpha: 0 }, 0)
      .set(layerEl, { autoAlpha: 1 }, at)
      .fromTo(layerEl, { clipPath: `circle(0% at ${from})` }, { clipPath: `circle(160% at ${from})`, duration: dur, ease }, at)
      .set(layerEl, { clipPath: 'none' }, at + dur);
    if (sound) sfx(sound, at, 0.72);
    return at + dur;
  }

  /* T17: Kinetic Bold Typography Stack (Dresser Act 6: Phones → iPads → & → more) */
  function kineticStack(container, wordsList, at, { step = 0.56, top = 56, overlapLast = true, color = '#0d0d10' } = {}) {
    container = $(container);
    const nodes = [];
    wordsList.forEach((word, idx) => {
      const w = el(`<div class="kinetic-word" style="top:${top}px;color:${color}">${word}</div>`);
      container.appendChild(w);
      nodes.push(w);
      gsap.set(w, { autoAlpha: 0 });
      const t0 = at + idx * step;
      const isAmp = overlapLast && idx === wordsList.length - 2 && wordsList.length >= 3;
      const isLast = overlapLast && idx === wordsList.length - 1 && wordsList.length >= 3;

      if (isLast) {
        gsap.set(w, { top: top + 114, mixBlendMode: 'multiply', color: '#45454c' });
        tl.fromTo(w, { autoAlpha: 0, y: 64, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.22, ease: E.arrive, immediateRender: false }, t0)
          .to([nodes[idx - 1], w], { y: -280, autoAlpha: 0, duration: 0.3, ease: E.leave }, t0 + step * 0.88);
        sfx('pop', t0, 0.65);
      } else if (isAmp) {
        gsap.set(w, { top: top + 4 });
        tl.fromTo(w, { autoAlpha: 0, scale: 0.55 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: E.pop, immediateRender: false }, t0);
        sfx('pop', t0, 0.65);
      } else {
        tl.fromTo(w, { autoAlpha: 0, x: 160 }, { autoAlpha: 1, x: 0, duration: 0.2, ease: E.arrive, immediateRender: false }, t0)
          .to(w, { autoAlpha: 0, x: -160, duration: 0.14, ease: E.leave }, t0 + step - 0.15);
        sfx('swoosh', t0, 0.45);
      }
    });
    return at + wordsList.length * step + 0.2;
  }

  /* T18: Accelerating 3D Hardware Turntable Parade (Dresser Act 6) */
  function parade3d(container, items, at, { dur = 3.25, y = 760, scale = 0.96, spacing = 540, sound = 'whoosh' } = {}) {
    container = $(container);
    const W = stage().offsetWidth;
    const track = el('<div class="stage3d" style="pointer-events:none"></div>');
    container.appendChild(track);

    const phones = items.map((cfg, i) => {
      const p = phone3d({
        finish: cfg.finish || 'silver',
        src: cfg.src || null,
        content: cfg.content || '',
        dark: cfg.dark !== false,
        scale,
        x: '0px',
        y: `${y}px`
      });
      track.appendChild(p);
      return { el: p, index: i };
    });

    const totalSpan = W + 640 + items.length * spacing;
    const o = { p: 0 };
    function layout(q) {
      // Smoothly accelerating curve (starts steady readable, accelerates to whip velocity!)
      const eased = Math.pow(q, 1.58);
      const headX = W + 340 - eased * totalSpan;
      phones.forEach(({ el: p, index }) => {
        const px = headX + index * spacing;
        const norm = (px - W * 0.5) / (W * 0.65);
        // Smooth turntable spin from rear camera plateau (+165deg) → metallic edge → live front (0deg)
        const ry = Math.max(-25, Math.min(195, 78 - norm * 96));
        const rx = 5 - Math.abs(norm) * 4;
        const vis = px > -420 && px < W + 420;
        gsap.set(p, {
          autoAlpha: vis ? 1 : 0,
          x: px,
          y: 0,
          rotationY: ry,
          rotationX: rx,
          z: -Math.abs(norm) * 140
        });
      });
    }

    layout(0);
    tl.to(o, { p: 1, duration: dur, ease: 'none', onUpdate: () => layout(o.p) }, at);
    // Directional horizontal blur intensifies on the final accelerating sweep
    blurX(track, at + dur * 0.72, { dur: dur * 0.28, peak: 42, mode: 'out' });
    if (sound) sfx(sound, at + dur * 0.78, 0.75);
    return at + dur;
  }

  /* Passing-object whip reveal of centered brand logo + explosive hyper-zoom loop reset (Dresser Act 7) */
  function whipReveal(logoEl, at, { dur = 0.26, sound = 'hit' } = {}) {
    logoEl = $(logoEl);
    tl.set(logoEl, { autoAlpha: 0, clipPath: 'inset(0% 0% 0% 100%)' }, 0)
      .set(logoEl, { autoAlpha: 1 }, at)
      .to(logoEl, { clipPath: 'inset(0% 0% 0% 0%)', duration: dur, ease: E.arrive }, at)
      .set(logoEl, { clipPath: 'none' }, at + dur);
    if (sound) sfx(sound, at, 0.65);
    return at + dur;
  }

  function logoZoomLoop(logoEl, blackOverlayEl, at, { dur = 0.45, maxScale = 7.5, sound = 'whoosh' } = {}) {
    logoEl = $(logoEl);
    blackOverlayEl = $(blackOverlayEl);
    tl.set(blackOverlayEl, { autoAlpha: 0 }, 0)
      .to(logoEl, { scale: maxScale, autoAlpha: 0.15, filter: 'blur(18px)', duration: dur, ease: 'power3.in' }, at)
      .to(blackOverlayEl, { autoAlpha: 1, duration: dur * 0.42, ease: 'power2.in' }, at + dur * 0.58);
    if (sound) sfx(sound, at + 0.04, 0.7);
    return at + dur;
  }

  /* ═══ CINEMATOGRAPHY HELPERS (v1.2: 3D Macro, Optical Rack-Focus, World Shift) ═══ */

  /* Tilted 3D macro dive or sweep on a .cam3d wrapper (works on any UI or 3D object) */
  function macroTilt(camEl, at, { dur = 0.9, ease = E.arrive, x = 0, y = 0, z = 140, rx = 8, ry = -16, rz = -4, scale = 1.38, blur = null } = {}) {
    cam3d(camEl, { at, dur, ease, x, y, z, rx, ry, rz, scale, blur });
    return at + dur;
  }

  /* Optical depth-of-field rack-focus shift between foreground and background planes */
  function rackFocus(outEl, inEl, at, { dur = 0.72, blur = 18, scaleOut = 1.1, scaleIn = 0.94, outAlpha = 0.18, sound = 'swoosh' } = {}) {
    if (outEl) {
      tl.fromTo(
        T(outEl),
        { filter: 'blur(0px)', scale: 1, autoAlpha: 1 },
        { filter: `blur(${blur}px)`, scale: scaleOut, autoAlpha: outAlpha, duration: dur, ease: E.move, immediateRender: false },
        at
      );
    }
    if (inEl) {
      tl.fromTo(
        T(inEl),
        { filter: `blur(${blur}px)`, scale: scaleIn, autoAlpha: 0.2 },
        { filter: 'blur(0px)', scale: 1, autoAlpha: 1, duration: dur, ease: E.arrive, immediateRender: false },
        at
      );
    }
    if (sound) sfx(sound, at, 0.35);
    return at + dur;
  }

  /* Motivated world polarity switch (dark ↔ light / accent) always under motion — never fade-to-black */
  function worldShift(nextLayerEl, at, { mode = 'iris', dur = 0.46, from = '112% 50%', prevLayerEl = null, color = 'var(--accent)', sound = 'whoosh' } = {}) {
    nextLayerEl = $(nextLayerEl);
    if (mode === 'whip') {
      tl.set(nextLayerEl, { autoAlpha: 0 }, 0).set(nextLayerEl, { autoAlpha: 1 }, at);
      whip(prevLayerEl, nextLayerEl, at, { dur, sound });
    } else if (mode === 'smear') {
      const swapT = smear('#stage', at, { h: stage().offsetHeight * 0.65, color, dur });
      tl.set(nextLayerEl, { autoAlpha: 0 }, 0).set(nextLayerEl, { autoAlpha: 1 }, swapT);
      if (prevLayerEl) tl.set($(prevLayerEl), { autoAlpha: 0 }, swapT + F);
    } else {
      irisWipe(nextLayerEl, at, { dur, from, sound });
      if (prevLayerEl) tl.set($(prevLayerEl), { autoAlpha: 0 }, at + dur + F);
    }
    return at + dur;
  }

  /* ── Non-Destructive Piecewise-Linear Music Beat-Sync Warp ────────────── */
  function applyWarp(warpPoints) {
    if (!Array.isArray(warpPoints) || warpPoints.length < 2) return;
    const WI = warpPoints.map((p) => p[0]);
    const WO = warpPoints.map((p) => p[1]);
    const lerp = (xs, ys, v) => {
      if (v <= xs[0]) return ys[0] + (v - xs[0]);
      for (let i = 1; i < xs.length; i++) {
        if (v <= xs[i]) return ys[i - 1] + ((v - xs[i - 1]) * (ys[i] - ys[i - 1])) / (xs[i] - xs[i - 1]);
      }
      const n = xs.length - 1;
      return ys[n] + (v - xs[n]);
    };
    window.__seek = (t) => {
      tl.seek(Math.max(0, lerp(WO, WI, t)), false);
    };
    window.__duration = +lerp(WI, WO, window.__duration).toFixed(3);
    window.__cues = (window.__cues || []).map((c) => ({ ...c, at: +lerp(WI, WO, c.at).toFixed(3) }));
  }

  /* ── Live Browser Preview Scrubber (skipped in headless Chromium render) ── */
  function mountInteractivePreview() {
    if (window.__RENDER_MODE__) return;
    document.body.classList.add('mr-interactive');
    const st = stage();
    function fit() {
      const s = Math.min((window.innerWidth - 40) / st.offsetWidth, (window.innerHeight - 96) / st.offsetHeight, 1);
      st.style.transform = `scale(${s.toFixed(4)})`;
    }
    fit();
    window.addEventListener('resize', fit);

    const bar = el(`<div class="mr-scrubber">
      <button id="mr-play">Play</button>
      <button id="mr-prev">-1f</button>
      <button id="mr-next">+1f</button>
      <input id="mr-range" type="range" min="0" max="${window.__duration.toFixed(3)}" step="${F.toFixed(4)}" value="0">
      <span id="mr-time">0.00s / ${window.__duration.toFixed(2)}s</span>
    </div>`);
    document.body.appendChild(bar);

    const playBtn = $('#mr-play', bar);
    const range = $('#mr-range', bar);
    const timeEl = $('#mr-time', bar);
    let playing = false;
    let curT = 0;
    let lastTs = 0;

    function seekTo(t) {
      curT = Math.max(0, Math.min(window.__duration, t));
      window.__seek(curT);
      range.value = curT.toFixed(4);
      timeEl.textContent = `${curT.toFixed(2)}s / ${window.__duration.toFixed(2)}s`;
    }

    function tick(ts) {
      if (!playing) return;
      if (!lastTs) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      let next = curT + dt;
      if (next >= window.__duration) next = 0;
      seekTo(next);
      requestAnimationFrame(tick);
    }

    function togglePlay() {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
      lastTs = 0;
      if (playing) requestAnimationFrame(tick);
    }

    playBtn.onclick = togglePlay;
    $('#mr-prev', bar).onclick = () => {
      playing = false;
      playBtn.textContent = 'Play';
      seekTo(curT - F);
    };
    $('#mr-next', bar).onclick = () => {
      playing = false;
      playBtn.textContent = 'Play';
      seekTo(curT + F);
    };
    range.oninput = (e) => {
      playing = false;
      playBtn.textContent = 'Play';
      seekTo(parseFloat(e.target.value));
    };
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        playing = false;
        playBtn.textContent = 'Play';
        seekTo(curT - F);
      } else if (e.code === 'ArrowRight') {
        playing = false;
        playBtn.textContent = 'Play';
        seekTo(curT + F);
      }
    });
  }

  window.M = {
    tl,
    E,
    D,
    F,
    FPS,
    PALETTES,
    cues,
    $,
    $$,
    T,
    A,
    el,
    rng,
    gradient,
    loadConfig,
    preload,
    rectAt,
    center,
    scene,
    show,
    hide,
    bg,
    sfx,
    phone,
    phone3d,
    frameIn,
    cam,
    cam3d,
    pop,
    blurIn,
    blurOut,
    rise,
    fadeUp,
    out,
    chips,
    draw,
    words,
    type,
    seed,
    float,
    wiggle,
    poses,
    spinY,
    press,
    tap,
    tapRing,
    cursor,
    pointer,
    toggle,
    select,
    roll,
    count,
    ring,
    burst,
    confetti,
    rays,
    flash,
    blurX,
    morph,
    flip,
    grow,
    collapse,
    iris,
    handoff,
    liftOut,
    swap,
    scrollWhip,
    whip,
    smear,
    flipReveal3d,
    snapSwap,
    shimmerSweep,
    portalExpand,
    starWarp,
    irisWipe,
    kineticStack,
    parade3d,
    whipReveal,
    logoZoomLoop,
    macroTilt,
    rackFocus,
    worldShift,
    applyWarp
  };

  window.__seek = (t) => {
    tl.seek(t, false);
  };
  window.__ready = false;
  M.done = (extra = 0) => {
    window.__duration = +(tl.duration() + extra).toFixed(3);
    window.__cues = cues;
    tl.seek(0, false);
    window.__ready = true;
    mountInteractivePreview();
  };
})();
