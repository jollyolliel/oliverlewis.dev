/* Oliver Lewis — portfolio interactions
   One rAF loop drives every scroll- and mouse-linked effect. Lenis (CDN) smooths scrolling
   when it loads; everything still works without it. Reduced motion = static page. */
(() => {
  // edit mode (index.html?edit): skip all motion so the page matches index.html exactly, and load the editor instead
  if (document.documentElement.classList.contains('editing')) {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'editor/editor.css';
    const js = document.createElement('script'); js.src = 'editor/editor.js';
    document.head.append(css, js);
    return;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDesktop = () => innerWidth > 900;

  let vw = innerWidth, vh = innerHeight;
  const mouse = { x: vw / 2, y: vh / 2, in: false };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.in = false; });

  /* ---------- pixel maps (12x12 unless noted) ---------- */
  const MAPS = {
    question: ['...######...', '..##....##..', '..##....##..', '........##..', '.......##...', '......##....', '.....##.....', '.....##.....', '............', '.....##.....', '.....##.....', '............'],
    eye: ['............', '............', '....####....', '..##....##..', '.#...##...#.', '#...####...#', '#...####...#', '.#...##...#.', '..##....##..', '....####....', '............', '............'],
    lens: ['..####......', '.#....#.....', '#......#....', '#......#....', '#......#....', '#......#....', '.#....#.....', '..####.#....', '.......##...', '........##..', '.........##.', '..........##'],
    check: ['............', '............', '..........##', '.........##.', '........##..', '.......##...', '##....##....', '.##..##.....', '..####......', '...##.......', '............', '............'],
    sun: ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...'],
    // toolkit icons (original pixel drawings; letters are colours, see PIX_COLORS)
    python: ['..######....', '.#gggggg#...', '.#g#gggg#...', 'o#gg####....', '.#gg#.......', '..#ggggg#...', '...#####g#..', '.......#gg#.', '...#####gg#.', '..#ggggggg#.', '...#######..', '............'],
    flask: ['...######...', '....#..#....', '....#..#....', '....#..#....', '...#....#...', '..#......#..', '.#oooooooo#.', '.#oowooooo#.', '#oooooooowo#', '#oooooooooo#', '############', '............'],
    braces: ['...##..##...', '..#......#..', '..#......#..', '..#......#..', '.#........#.', '#....oo....#', '.#........#.', '..#......#..', '..#......#..', '..#......#..', '...##..##...', '............'],
    nodes: ['oo..........', 'oo##........', '....#bb.....', '.....bb#....', '....#...##..', 'oo##......gg', 'oo..##..##gg', '....#.##....', '.....bb.....', '....#bb#....', 'oo##........', 'oo..........'],
    cloud: ['............', '....####....', '..##oooo#...', '.#oooooo##..', '.#ooooooooo#', '#oooooooooo#', '#oooooooooo#', '.##########.', '.....yy.....', '....yy......', '.....yy.....', '....yy......'],
    gcloud: ['............', '............', '....####....', '..##bwbb#...', '.#bbwwwb##..', '.#bbbwbbbbb#', '#bbbbwbbbbb#', '#bbbbwbbbbb#', '.##########.', '............', '............', '............'],
    bulb: ['...######...', '..#yyyyyy#..', '.#yywyyyyy#.', '.#ywyyyyyy#.', '.#yyyyyyyy#.', '.#yyyyyyyy#.', '..#yyyyyy#..', '...#yyyy#...', '....####....', '....####....', '.....##.....', '............'],
    chart: ['............', '.........oo.', '.........oo.', '......bb.oo.', '......bb.oo.', '...yy.bb.oo.', '...yy.bb.oo.', 'gg.yy.bb.oo.', 'gg.yy.bb.oo.', 'gg.yy.bb.oo.', '############', '............'],
    phone: ['..########..', '..#wwwwww#..', '..#wyy##w#..', '..#w##yyw#..', '..#wyy##w#..', '..#w##yyw#..', '..#wwwwww#..', '..#wwwwww#..', '..#wwwwww#..', '..#ww##ww#..', '..#wwwwww#..', '..########..'],
    arrowup: ['...w...', '..www..', '.w.w.w.', 'w..w..w', '...w...', '...w...', '...w...'],
    bolt: ['.......##...', '......##....', '.....##.....', '....##......', '...#######..', '......##....', '.....##.....', '....##......', '...##.......', '..##........', '............', '............'],
  };
  const PIX_COLORS = { o: '#ff5a1f', g: '#23c463', b: '#6f97e8', y: '#f5c84c', w: '#ffffff' };
  const pixSVG = (map, color) => {
    const h = map.length, w = map[0].length, groups = {};
    map.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') return;
      const fill = c === '#' ? color : PIX_COLORS[c];
      (groups[fill] = groups[fill] || []).push(`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`);
    }));
    const body = Object.entries(groups).map(([f, rs]) => `<g fill="${f}">${rs.join('')}</g>`).join('');
    return `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  };
  $$('[data-pix]').forEach(el => { el.innerHTML = pixSVG(MAPS[el.dataset.pix], el.dataset.color || '#131312'); });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
  }
  const scrollToTarget = target => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4, easing: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
    else if (target === 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-project')) return;
    const id = a.getAttribute('href');
    if (id === '#') { e.preventDefault(); return; } // placeholder links (TODO)
    const t = id === '#top' ? 0 : $(id);
    if (t === null) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(t);
  });

  /* ---------- word splitting for line reveals ---------- */
  function splitWords(el, cls = 'wm', inner = 'wi') {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.append(' '); return; }
            const m = document.createElement('span'); m.className = cls;
            if (inner) { const i = document.createElement('span'); i.className = inner; i.textContent = p; m.append(i); }
            else m.textContent = p;
            frag.append(m);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('chip')) walk(n);
      });
    };
    walk(el);
  }
  const stagger = el => {
    let top = null, line = -1;
    $$('.wm', el).forEach((w, k) => {
      if (w.offsetTop !== top) { top = w.offsetTop; line++; }
      w.style.setProperty('--d', (line * 0.09 + k * 0.012).toFixed(3) + 's');
    });
  };
  $$('[data-split]').forEach(el => splitWords(el));

  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target;
    if (el.hasAttribute('data-split')) stagger(el);
    el.classList.add('in');
    io.unobserve(el);
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal], [data-split]:not([data-split="hero"]), [data-draw], #badge').forEach(el => io.observe(el));

  /* ---------- geometric badge (scalloped star, spins faster when you scroll) ---------- */
  const badge = $('#badge');
  {
    const pts = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 92 : 104; pts.push((110 + Math.cos(a) * r).toFixed(1) + ',' + (110 + Math.sin(a) * r).toFixed(1)); }
    $$('[data-star]').forEach(el => el.setAttribute('points', pts.join(' ')));
  }
  const badgeSpin = $('.badge-spin');
  let badgeA = 0, badgeBoost = 0;
  badge.addEventListener('pointerenter', () => { badgeBoost = 1; });
  badge.addEventListener('pointerleave', () => { badgeBoost = 0; });
  function badgeTick(dt, vel) {
    if (reduce) return;
    badgeA += dt * (0.012 + badgeBoost * 0.05) + Math.abs(vel) * 0.25;
    badgeSpin.style.transform = `rotate(${(badgeA % 360).toFixed(2)}deg)`;
  }

  /* ---------- hero: the name is a pixel canvas (PixType, mode 'intro'); this moves the rest ---------- */
  function heroTick(sy) {
    // scroll: bottom block drifts, cards float off at different depths
    if (sy < vh * 1.2) {
      heroBottom.style.transform = `translate3d(0, ${(sy * 0.28).toFixed(1)}px, 0)`;
      heroMid.style.transform = `translate3d(0, ${(sy * 0.15).toFixed(1)}px, 0)`;
      const mx = (mouse.x / vw - 0.5), my = (mouse.y / vh - 0.5);
      cards.forEach(c => {
        c.x = lerp(c.x, mx * 40 * c.d, 0.06);
        c.y = lerp(c.y, my * 30 * c.d, 0.06);
        c.el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${(c.y - sy * 0.35 * c.d).toFixed(1)}px, 0)`;
      });
    }
  }
  const heroBottom = $('.hero-bottom');
  const heroMid = $('.hero-mid');
  const cards = $$('.fcard').map(el => ({ el, d: +el.dataset.depth || 1, x: 0, y: 0 }));

  // rotating "currently" line
  const rot = $('[data-rotator]');
  const rotWords = ['building a phone app', 'deploying to Cloud Run', 'tweaking a Cloudflare Worker', 'watching my agents work', 'reading about neural nets', 'fixing a Flask bug'];
  let ri = 0;
  if (!reduce) setInterval(() => {
    rot.classList.add('out');
    setTimeout(() => { ri = (ri + 1) % rotWords.length; rot.textContent = rotWords[ri]; rot.classList.remove('out'); }, 350);
  }, 2800);

  // Athens clock
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Athens' });
  const tickClock = () => $$('[data-clock]').forEach(el => { el.textContent = fmt.format(new Date()); });
  tickClock(); setInterval(tickClock, 15000);

  /* ---------- about: words assemble from the sides ---------- */
  const asm = $('#assemble');
  splitWords(asm, 'aw', null);
  $$('.chip', asm).forEach(c => c.classList.add('aw'));
  const asmWords = $$('.aw', asm).map((el, i) => ({ el, dx: 0, d: Math.random(), last: -1 }));
  $$('mark', asm).forEach(m => $$('.aw', m).forEach((w, k) => w.style.setProperty('--k', k)));
  const scatter = () => asmWords.forEach(w => { w.dx = (Math.random() - 0.5) * 2 * vw * (isDesktop() ? 0.32 : 0.18); });
  scatter();
  function asmTick() {
    const r = asm.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    const p = reduce ? 1 : clamp((vh * 0.98 - r.top) / (vh * 0.62));
    asmWords.forEach(w => {
      const e = ease(clamp((p - w.d * 0.35) / 0.65));
      if (Math.abs(e - w.last) < 0.001) return;
      w.last = e;
      w.el.style.transform = e >= 1 ? '' : `translate3d(${(w.dx * (1 - e)).toFixed(1)}px, 0, 0)`;
      w.el.style.opacity = (0.12 + 0.88 * e).toFixed(3);
    });
    asm.classList.toggle('done', p >= 0.97);
  }

  /* ---------- curiosity.log terminal ---------- */
  const term = $('#term');
  const stories = [
    ['$ gcloud run deploy integrated', '> building container', '> routing traffic to new revision', '✓ live. sleeps when nobody is using it.'],
    ['$ cargo build --release', '> agent-monitor.exe  ~630 KB', '> hooks → tray app → phone', '✓ my agents, on my phone'],
    ['$ python gorillas.py', '> angle: 45   velocity: 70', '> banana away...', '✓ direct hit.'],
    ['$ why is this page so slow?', '> open devtools, network tab', '> 4 MB of images. found it.', '✓ compressed. under a second now.'],
  ];
  const cls = l => (l[0] === '$' ? 'q' : l[0] === '✓' ? 'ok' : 's');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function runTerm() {
    if (reduce) { term.innerHTML = stories[0].map(l => `<span class="${cls(l)}">${l}</span>`).join('\n'); return; }
    for (let s = 0; ; s = (s + 1) % stories.length) {
      term.textContent = '';
      for (const line of stories[s]) {
        const span = document.createElement('span'); span.className = cls(line);
        const caret = document.createElement('span'); caret.className = 'caret';
        term.append(span, caret);
        const speed = line[0] === '$' ? 38 : 16;
        for (let i = 1; i <= line.length; i++) { span.textContent = line.slice(0, i); await sleep(speed + Math.random() * 20); }
        caret.remove(); term.append('\n');
        await sleep(line[0] === '$' ? 520 : 380);
      }
      const caret = document.createElement('span'); caret.className = 'caret'; term.append(caret);
      await sleep(2600);
    }
  }
  const termIO = new IntersectionObserver(en => { if (en[0].isIntersecting) { termIO.disconnect(); runTerm(); } }, { threshold: 0.3 });
  termIO.observe(term);

  /* ---------- process: sticky steps + pixel icon ---------- */
  const think = $('#think');
  const steps = $$('.step');
  const thinkBar = $('#thinkBar');
  const thinkNum = $('#thinkNum');
  const pixIcon = $('#pixIcon');
  const pixCells = [];
  for (let i = 0; i < 144; i++) { const c = document.createElement('i'); pixIcon.append(c); pixCells.push(c); }
  const iconOrder = ['eye', 'question', 'lens', 'check'];
  let curStep = -1;
  function drawIcon(name) {
    const map = MAPS[name].join('');
    pixCells.forEach((c, i) => {
      const on = map[i] === '#';
      if (c.classList.contains('on') === on) return;
      c.style.transitionDelay = (reduce ? 0 : Math.random() * 0.45).toFixed(2) + 's';
      c.classList.toggle('on', on);
      c.classList.toggle('hot', on && Math.random() < 0.08);
    });
  }
  drawIcon('eye');
  function thinkTick() {
    if (!isDesktop()) return;
    const r = think.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const p = clamp(-r.top / (r.height - vh));
    thinkBar.style.transform = `scaleX(${p.toFixed(4)})`;
    const idx = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
    if (idx !== curStep) {
      curStep = idx;
      steps.forEach((s, i) => s.classList.toggle('on', i === idx));
      drawIcon(iconOrder[idx]);
      thinkNum.textContent = `0${idx + 1} / 0${steps.length}`;
    }
  }

  /* ---------- project cards: 3D tilt of the mock ---------- */
  if (fine) $$('.proj-link').forEach(card => {
    const mock = $('.mock', card);
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      mock.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      mock.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', () => { mock.style.setProperty('--rx', '0deg'); mock.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- card strips + "in the works" tape: loop seamlessly at any card width ----------
     The markup holds one seamless run of text. It is repeated until half the track is wider than
     its box, then doubled, so sliding by -50% always lands on an identical frame. Speed stays fixed. */
  const loops = [...$$('.proj-strip > div'), ...$$('.wip-tape > span')].map(el => {
    let unit = el.textContent.replace(/\s+$/, '');
    unit += unit.endsWith('·') ? ' ' : ' · '; // keep the separator rhythm across the seam
    return { el, unit, speed: el.closest('.wip-tape') ? 45 : 40 }; // px per second
  });
  function fitLoops() {
    loops.forEach(({ el, unit, speed }) => {
      const box = el.parentElement.clientWidth;
      if (!box) return;
      el.textContent = unit;
      const uw = el.getBoundingClientRect().width || 1;
      const half = unit.repeat(Math.max(1, Math.ceil(box / uw)));
      el.textContent = half + half;
      el.style.animationDuration = (el.getBoundingClientRect().width / 2 / speed).toFixed(2) + 's';
    });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitLoops);
  let loopT;
  addEventListener('resize', () => { clearTimeout(loopT); loopT = setTimeout(fitLoops, 150); });

  /* ---------- pixel type canvases (hero name drops in on load, WORK pops in, LET'S BUILD assembles) ---------- */
  let introAt = null; // set when the preloader finishes; the hero name builds itself from then on
  class PixType {
    constructor(c) {
      this.c = c; this.ctx = c.getContext('2d');
      this.lines = c.dataset.text.split('|');
      this.font = c.dataset.font; this.weight = c.dataset.weight || '400';
      this.track = +c.dataset.track || 0; // letter spacing in em, so neighbouring letters don't merge into one block
      this.mode = c.dataset.mode; this.colsBase = +c.dataset.cols || 100;
      this.cells = []; this.visible = false; this.p = reduce ? 1 : 0;
      new IntersectionObserver(en => { this.visible = en[0].isIntersecting; }, { rootMargin: '100px' }).observe(c);
    }
    build() {
      const w = this.c.clientWidth; if (!w) return;
      const cols = innerWidth < 640 ? Math.round(this.colsBase * 0.6) : this.colsBase;
      const S = 6, off = document.createElement('canvas'), o = off.getContext('2d');
      const fontStr = size => `${this.weight} ${size}px "${this.font}"`;
      o.font = fontStr(100); o.letterSpacing = (100 * this.track) + 'px';
      const maxW = Math.max(...this.lines.map(l => o.measureText(l).width));
      const fs = 100 * (cols * S) / maxW;
      const lineH = fs * (this.mode === 'pop' ? 0.82 : 0.84);
      off.width = cols * S; off.height = Math.ceil(lineH * this.lines.length);
      o.font = fontStr(fs); o.letterSpacing = (fs * this.track) + 'px'; o.fillStyle = '#000'; o.textBaseline = 'middle'; o.textAlign = 'center';
      this.lines.forEach((l, i) => o.fillText(l, off.width / 2, lineH * (i + 0.5) + fs * 0.04));
      const data = o.getImageData(0, 0, off.width, off.height).data;
      const rows = Math.ceil(off.height / S);
      const cell = w / cols;
      this.cell = cell;
      this.cells = [];
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
        const px = gx * S + (S >> 1), py = gy * S + (S >> 1);
        if (py >= off.height) continue;
        if (data[(py * off.width + px) * 4 + 3] > 120) this.cells.push({
          tx: gx * cell, ty: gy * cell, d: Math.random(),
          sx: (Math.random() - 0.5) * w * 0.9, sy: (Math.random() - 0.5) * rows * cell * 3,
          ox: 0, oy: 0, acc: Math.random() < 0.025,
        });
      }
      // trim empty rows top/bottom
      const minY = Math.min(...this.cells.map(c => c.ty)), maxY = Math.max(...this.cells.map(c => c.ty));
      this.cells.forEach(c => { c.ty -= minY; });
      // intro: blocks land in a wave from left to right, with a little jitter
      if (this.mode === 'intro') this.cells.forEach(c => { c.d = c.tx / w * 0.7 + Math.random() * 0.45; });
      const h = maxY - minY + cell;
      // bleed: extra canvas above and below (cancelled by negative margins in style.css) so blocks
      // pushed by the mouse aren't clipped, while the layout spacing stays exactly the same
      const B = Math.ceil(this.radius(w) * 0.45 + cell);
      // LET'S BUILD flies in from scattered blocks: give it a tall bleed above (there's open space there)
      // and start every block somewhere inside the canvas, so none are cut off by its edges
      const Bt = this.mode === 'assemble' ? Math.max(B, Math.ceil(h * 0.9)) : B, Bb = B;
      if (this.mode === 'assemble') this.cells.forEach(c => {
        c.sx = Math.random() * (w - cell) - c.tx;
        c.sy = -Bt + Math.random() * (h + Bt + Bb - cell) - c.ty;
      });
      const dpr = Math.min(devicePixelRatio || 1, 2);
      this.c.style.height = (h + Bt + Bb) + 'px';
      this.c.style.setProperty('--bleed-t', Bt + 'px');
      this.c.style.setProperty('--bleed-b', Bb + 'px');
      this.c.width = Math.round(w * dpr); this.c.height = Math.round((h + Bt + Bb) * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, Bt * dpr);
      this.w = w; this.h = h; this.B = Bt; this.Bb = Bb;
    }
    radius(w) { return Math.max(70, w * 0.07); }
    tick() {
      if (!this.visible || !this.cells.length) return;
      const r = this.c.getBoundingClientRect(), B = this.B; // B = bleed above the text
      if (this.mode === 'intro') this.p = reduce ? 9 : introAt === null ? -1 : (performance.now() - introAt) / 1000;
      else if (!reduce) this.p = this.mode === 'pop'
        ? clamp((vh - r.top - B) / (vh * 0.75))
        : clamp((vh - r.top - B) / (vh * 0.8));
      const ctx = this.ctx, cell = this.cell, size = cell * 0.86, p = this.p;
      const mx = mouse.x - r.left, my = mouse.y - r.top - B, R = this.radius(this.w);
      const useMouse = fine && mouse.in && mx > -R && mx < this.w + R && my > -R && my < this.h + R;
      ctx.clearRect(0, -B, this.w, this.h + B + this.Bb);
      for (const c of this.cells) {
        let x = c.tx, y = c.ty, s = size, a = 1;
        if (this.mode === 'intro') {
          const k = ease(clamp((p - c.d) / 0.35));
          if (k <= 0) continue;
          s = size * k; y -= (1 - k) * cell * 3;
        } else if (this.mode === 'pop') {
          const k = ease(clamp((p * 1.3 - c.d * 0.9) / 0.3));
          if (k <= 0) continue;
          s = size * k;
        } else {
          const k = ease(clamp((p - c.d * 0.35) / 0.65));
          x += c.sx * (1 - k); y += c.sy * (1 - k); a = k;
          if (a <= 0.01) continue;
        }
        let tox = 0, toy = 0;
        if (useMouse) {
          const dx = x + cell / 2 - mx, dy = y + cell / 2 - my, dist = Math.hypot(dx, dy);
          if (dist < R && dist > 0.01) { const f = Math.pow(1 - dist / R, 2) * R * 0.45; tox = dx / dist * f; toy = dy / dist * f; }
        }
        c.ox = lerp(c.ox, tox, 0.14); c.oy = lerp(c.oy, toy, 0.14);
        ctx.globalAlpha = a;
        ctx.fillStyle = c.acc ? '#ff5a1f' : '#131312';
        ctx.fillRect(x + c.ox + (cell - s) / 2, y + c.oy + (cell - s) / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
  }
  const pixTypes = $$('.pixtype').map(c => new PixType(c));
  const buildPix = () => pixTypes.forEach(p => p.build());
  Promise.all([
    document.fonts.load('400 100px "Silkscreen"'),
    document.fonts.load('900 100px "Archivo"'),
  ]).catch(() => {}).then(buildPix);

  /* ---------- toolkit: pills fly into an orbit, draggable with spring-back ---------- */
  const kit = $('#toolkit');
  $$('.pill').forEach(el => { el.innerHTML = `<span>${el.innerHTML}</span>`; });
  const pills = $$('.pill').map((el, i, all) => ({
    el, i,
    a: (i / all.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.18,
    rj: 0.96 + Math.random() * 0.08,
    tilt: (Math.random() - 0.5) * 12,
    ox: 0, oy: 0, vx: 0, vy: 0, drag: null, w: 0, h: 0,
  }));
  const measurePills = () => pills.forEach(p => { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; });
  measurePills();
  pills.forEach(p => {
    p.el.addEventListener('pointerdown', e => {
      if (!isDesktop()) return;
      e.preventDefault(); // no text selection while dragging
      try { p.el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      p.drag = { sx: e.clientX - p.ox, sy: e.clientY - p.oy };
      p.el.classList.add('dragging');
    });
    p.el.addEventListener('pointermove', e => {
      if (!p.drag) return;
      p.ox = e.clientX - p.drag.sx; p.oy = e.clientY - p.drag.sy;
    });
    const end = () => { p.drag = null; p.el.classList.remove('dragging'); };
    p.el.addEventListener('pointerup', end);
    p.el.addEventListener('pointercancel', end);
  });
  let orbit = 0;
  function kitTick(dt) {
    if (!isDesktop()) return;
    const r = kit.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const e = reduce ? 1 : ease(clamp((vh - r.top) / (vh * 0.85)));
    if (!reduce) orbit += dt * 0.000035;
    const cx = r.width / 2, cy = r.height / 2;
    const rx = Math.min(r.width * 0.37, 480), ry = r.height * 0.37;
    pills.forEach(p => {
      if (!p.drag) { // spring back to the orbit
        p.vx = (p.vx - p.ox * 0.06) * 0.82; p.vy = (p.vy - p.oy * 0.06) * 0.82;
        p.ox += p.vx; p.oy += p.vy;
      }
      const a = p.a + orbit;
      const tx = cx + Math.cos(a) * rx * p.rj * e;
      const ty = cy + Math.sin(a) * ry * p.rj * e;
      const sc = 0.5 + 0.5 * e;
      p.el.style.transform = `translate3d(${(tx - p.w / 2 + p.ox).toFixed(1)}px, ${(ty - p.h / 2 + p.oy).toFixed(1)}px, 0) rotate(${(p.tilt * e + p.ox * 0.04).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      p.el.style.opacity = clamp(e * 1.4).toFixed(3);
    });
  }

  /* ---------- contact floor: a perspective grid that drifts toward you and follows the mouse a little ----------
     Drawn on a canvas so the lines stay smooth; rows closer together than a few pixels fade out instead of shimmering. */
  const floor = $('.grid-floor'), fctx = floor.getContext('2d');
  let gx = 0, fw = 0, fh = 0, floorOn = false, floorT = 0;
  new IntersectionObserver(en => { floorOn = en[0].isIntersecting; }).observe(floor);
  function sizeFloor() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    fw = floor.clientWidth; fh = floor.clientHeight;
    floor.width = Math.round(fw * dpr); floor.height = Math.round(fh * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeFloor();
  function floorTick(dt) {
    if (!floorOn || !fw) return;
    gx = lerp(gx, (mouse.x / vw - 0.5) * -60, 0.05);
    if (!reduce) floorT += dt;
    const hor = fh * 0.52, f = fh - hor, S = 64 / f;       // horizon line, focal length, grid spacing (64px at the bottom edge)
    const cx = fw / 2, off = (floorT / 2600) % 1;          // one grid row every 2.6s, like before
    fctx.globalCompositeOperation = 'source-over';
    fctx.clearRect(0, 0, fw, fh);
    fctx.lineWidth = 1.2;
    fctx.strokeStyle = 'rgba(255, 90, 31, .6)';
    // rows: world depth z (1 = bottom edge), screen y = horizon + f / z
    for (let k = 0; ; k++) {
      const z = 1 + (k - off) * S;
      if (z <= 0.2) continue;
      const y = hor + f / z, gap = f * S / (z * z);
      if (gap < 1.5) break;
      fctx.globalAlpha = Math.min(1, (gap - 1.5) / 7);
      fctx.beginPath(); fctx.moveTo(0, y); fctx.lineTo(fw, y); fctx.stroke();
    }
    // columns: all meet at the vanishing point on the horizon; the mouse slides the floor sideways (more up close)
    fctx.globalAlpha = 1;
    fctx.beginPath();
    const shift = gx / f, n = Math.ceil((fw * 4) / 64);
    for (let i = -n; i <= n; i++) {
      const X = i * S + (shift % S);
      fctx.moveTo(cx + f * X, fh); fctx.lineTo(cx, hor);
    }
    fctx.stroke();
    // fade toward the horizon (what the old CSS mask did)
    const g = fctx.createLinearGradient(0, hor, 0, fh);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, 'rgba(0,0,0,.08)'); g.addColorStop(0.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, '#000');
    fctx.globalCompositeOperation = 'destination-in';
    fctx.fillStyle = g; fctx.fillRect(0, 0, fw, fh);
  }

  /* ---------- copy email ---------- */
  const toast = $('#toast');
  let toastT;
  const showToast = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 1800); };
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(b.dataset.copy); ok = true; }
    catch { // clipboard API blocked (file://, some embedded browsers): fall back to the old way
      const ta = Object.assign(document.createElement('textarea'), { value: b.dataset.copy, readOnly: true });
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.append(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      b.focus({ preventScroll: true });
    }
    if (!ok) { showToast(b.dataset.copy); return; } // couldn't copy: at least show the address
    showToast('Email copied!');
    b.classList.add('copied'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('copied'), 1800);
  }));

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduce) $$('[data-magnetic]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${(x * 0.22).toFixed(1)}px, ${(y * 0.32).toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  /* ---------- custom cursor ---------- */
  const cursor = $('#cursor'), cursorLabel = $('#cursorLabel');
  let cx = vw / 2, cy = vh / 2;
  if (fine && !reduce) {
    root.classList.add('has-cursor');
    document.addEventListener('pointerover', e => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button');
      cursor.classList.remove('is-label', 'is-link');
      // over something orange (footer, email button, orange buttons) the label circle turns ink so it stays visible
      cursor.classList.toggle('on-accent', !!e.target.closest('.site-foot, .big-btn, .sh-btn--main'));
      if (lab) { cursorLabel.textContent = lab.dataset.cursor; cursor.classList.add('is-label'); }
      else if (link) cursor.classList.add('is-link');
    });
    document.addEventListener('pointerdown', e => { if (e.target.closest('.pill')) cursor.classList.add('is-hidden'); });
    document.addEventListener('pointerup', () => cursor.classList.remove('is-hidden'));
  }
  function cursorTick() {
    cx = lerp(cx, mouse.x, 0.22); cy = lerp(cy, mouse.y, 0.22);
    cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    cursor.style.opacity = mouse.in ? 1 : 0;
  }

  /* ---------- dock: "?" bottom-left (back to top), "04 / 06 · Work" tag + menu bottom-right ---------- */
  const dock = $('#dock'), dockBtn = $('#dockBtn'), whereEl = $('.dock-where');
  function closeMenu() { dock.classList.remove('open'); dockBtn.setAttribute('aria-expanded', 'false'); }
  dockBtn.addEventListener('click', () => {
    const open = !dock.classList.contains('open');
    dock.classList.toggle('open', open);
    dockBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheetOpen) closeSheet(); else closeMenu(); } });
  document.addEventListener('pointerdown', e => { if (!dock.contains(e.target)) closeMenu(); });
  const whereSecs = $$('.dock-menu a').map(a => ({ el: $(a.getAttribute('href')), n: $('span', a).textContent, name: a.lastChild.textContent.trim() }));
  const whereTotal = String(whereSecs.length).padStart(2, '0');
  let whereY = -1, whereKey = '';
  function updateWhere() { // the section in the middle of the screen
    let cur = null;
    whereSecs.forEach(s => { if (s.el && s.el.getBoundingClientRect().top < vh * 0.5) cur = s; });
    const key = cur ? cur.n : '00';
    if (key === whereKey) return;
    whereKey = key;
    whereEl.innerHTML = cur ? `<b>${cur.n}</b> / ${whereTotal} &middot; ${cur.name}` : `<b>00</b> / ${whereTotal} &middot; Hi`;
  }
  function dockTick(dt, vel, sy) {
    const max = document.documentElement.scrollHeight - vh;
    dock.style.setProperty('--prog', clamp(sy / max).toFixed(4));
    dock.classList.toggle('tucked', sy < vh * 0.25); // at the very top the hero's own bottom row sits in those corners
    if (sy !== whereY) { whereY = sy; updateWhere(); }
  }

  /* ---------- project sheet: click a card to see more, then jump to GitHub ---------- */
  const ghIcon = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
  const PROJECTS = window.PROJECTS; // content lives in projects.js
  const ORDER = ['integrated', 'gorillas', 'agent', 'phone'];
  const sheet = $('#sheet'), sheetBody = $('#sheetBody'), sheetIdx = $('#sheetIdx'), sheetPanel = $('.sheet-panel'), sheetScroll = $('#sheetScroll'), mainEl = $('#main');
  let sheetOpen = null, lastFocus = null;
  const pad2 = n => String(n).padStart(2, '0');
  const mockHTML = id => { const m = $(`[data-mock="${id}"]`); return m ? m.outerHTML.replace(/data-mock="[^"]*"/, '') : ''; };
  function renderSheet(id) {
    const p = PROJECTS[id], i = ORDER.indexOf(id);
    sheetIdx.textContent = `${pad2(i + 1)} / ${pad2(ORDER.length)}`;
    const links = p.links.map(l => {
      const internal = l.href.startsWith('#');
      return `<a class="sh-btn ${l.cls || ''}" href="${l.href}"${internal ? ' data-internal' : ' target="_blank" rel="noopener"'} data-cursor="${internal ? 'Go' : 'Open'}">${l.gh ? ghIcon : ''}${l.label} <span aria-hidden="true">${internal ? '&darr;' : '&#8599;'}</span></a>`;
    }).join('') + (p.note ? `<span class="sh-note">${p.note}</span>` : '');
    const gallery = p.gallery.map(g => `<figure><div class="sh-frame${g.px ? ' px' : ''}" style="--c:${g.bg}">${g.mock ? mockHTML(g.mock) : `<img src="${g.src}" alt="${g.alt}" loading="lazy">`}</div>${g.cap ? `<figcaption>${g.cap}</figcaption>` : ''}</figure>`).join('');
    const meta = `<div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Year</dt><dd>${p.year}</dd></div>`
      + (p.stack.length ? `<div><dt>Built with</dt><dd class="sh-stack">${p.stack.map(s => `<span>${s}</span>`).join('')}</dd></div>` : `<div><dt>Status</dt><dd>${p.status}</dd></div>`);
    sheetBody.innerHTML = [
      `<header><p class="eyebrow"><span>(${p.kind})</span> ${p.year}</p><h2 class="sh-title" id="sheetTitle">${p.title}</h2><p class="sh-lede">${p.lede}</p><div class="sh-actions">${links}</div></header>`,
      `<div class="sh-gallery">${gallery}</div>`,
      `<div class="sh-grid"><dl class="sh-meta">${meta}</dl><div class="sh-text">${p.points.length ? `<p>${p.points.join(' ')}</p>` : ''}</div></div>`,
    ].join('');
    [...sheetBody.children].forEach((el, k) => el.style.setProperty('--s', k));
    fitSheetTitle();
    sheetBody.classList.remove('in');
    void sheetBody.offsetWidth;
    requestAnimationFrame(() => sheetBody.classList.add('in'));
  }
  // long names shrink to fit instead of breaking mid-word
  function fitSheetTitle() {
    const t = $('.sh-title', sheetBody);
    if (!t) return;
    t.style.fontSize = ''; t.style.whiteSpace = 'nowrap';
    const avail = t.clientWidth, w = t.scrollWidth;
    if (w > avail) t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * avail / w * 0.98).toFixed(1) + 'px';
  }
  const siteFoot = $('#siteFoot');
  function openSheet(id, fromEl) {
    sheet.hidden = false; // unhide first so the title can be measured
    renderSheet(id);
    sheetScroll.scrollTop = 0;
    sizeRail();
    if (!sheetOpen) {
      lastFocus = fromEl || document.activeElement;
      mainEl.inert = true; dock.inert = true; siteFoot.inert = true;
      closeMenu();
      if (lenis) lenis.stop();
      root.style.overflow = 'hidden';
      requestAnimationFrame(() => { fitSheetTitle(); requestAnimationFrame(() => sheet.classList.add('open')); });
      setTimeout(() => $('.sheet-close').focus({ preventScroll: true }), 450);
    }
    sheetOpen = id;
  }
  function closeSheet(after) {
    if (!sheetOpen) return;
    sheetOpen = null;
    sheet.classList.remove('open');
    sheetPanel.style.transform = '';
    mainEl.inert = false; dock.inert = false; siteFoot.inert = false;
    root.style.overflow = '';
    if (lenis) lenis.start();
    if (after) after(); else if (lastFocus) lastFocus.focus({ preventScroll: true });
    setTimeout(() => { if (!sheetOpen) { sheet.hidden = true; sheetBody.classList.remove('in'); } }, 850);
  }
  $$('[data-project]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // new-tab clicks go straight to GitHub / the site
    e.preventDefault();
    openSheet(a.dataset.project, a);
  }));
  sheet.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    const internal = e.target.closest('[data-internal]');
    if (internal) {
      e.preventDefault();
      const target = $(internal.getAttribute('href'));
      closeSheet(() => setTimeout(() => scrollToTarget(target), 350));
    }
  });
  addEventListener('resize', () => { if (sheetOpen) { fitSheetTitle(); sizeRail(); } });

  // custom scrollbar for the sheet (mouse / trackpad). Touch screens keep the slim native one from style.css.
  const rail = $('.sheet-rail'), thumb = $('.sheet-thumb');
  let railHide;
  function sizeRail() {
    if (!fine) return;
    const { scrollTop: st, scrollHeight: sh, clientHeight: ch } = sheetScroll, rh = rail.clientHeight;
    const can = sh > ch + 1 && rh > 0;
    rail.classList.toggle('off', !can);
    if (!can) return;
    const th = Math.max(40, rh * ch / sh);
    thumb.style.height = th.toFixed(1) + 'px';
    thumb.style.transform = `translateY(${((rh - th) * st / (sh - ch)).toFixed(1)}px)`;
  }
  if (fine) {
    sheet.classList.add('has-rail');
    sheetScroll.addEventListener('scroll', () => {
      sizeRail();
      rail.classList.add('awake'); clearTimeout(railHide);
      railHide = setTimeout(() => rail.classList.remove('awake'), 900);
    }, { passive: true });
    new ResizeObserver(sizeRail).observe(sheetBody); // screenshots loading in change the height
    rail.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const { scrollHeight: sh, clientHeight: ch } = sheetScroll, r = rail.getBoundingClientRect(), th = thumb.offsetHeight;
      const k = (sh - ch) / Math.max(1, r.height - th);
      if (e.target !== thumb) { // click the track: jump so the thumb centres on the pointer, then keep dragging from there
        sheetScroll.scrollTop = clamp((e.clientY - r.top - th / 2) / Math.max(1, r.height - th)) * (sh - ch);
      }
      const y0 = e.clientY, s0 = sheetScroll.scrollTop;
      rail.setPointerCapture(e.pointerId); rail.classList.add('drag');
      const move = ev => { sheetScroll.scrollTop = s0 + (ev.clientY - y0) * k; };
      const up = () => {
        rail.classList.remove('drag');
        rail.removeEventListener('pointermove', move); rail.removeEventListener('pointerup', up); rail.removeEventListener('pointercancel', up);
      };
      rail.addEventListener('pointermove', move); rail.addEventListener('pointerup', up); rail.addEventListener('pointercancel', up);
    });
  }

  // phones: drag the sheet down from the top to close it
  {
    let startY = null, dy = 0;
    sheetPanel.addEventListener('touchstart', e => {
      if (sheetScroll.scrollTop > 0) { startY = null; return; }
      startY = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    sheetPanel.addEventListener('touchmove', e => {
      if (startY === null) return;
      dy = e.touches[0].clientY - startY;
      if (dy <= 0 || sheetScroll.scrollTop > 0) { dy = 0; sheetPanel.classList.remove('dragging'); sheetPanel.style.transform = ''; return; }
      sheetPanel.classList.add('dragging');
      sheetPanel.style.transform = `translateY(${(dy * 0.85).toFixed(1)}px)`;
    }, { passive: true });
    sheetPanel.addEventListener('touchend', () => {
      if (startY === null) return;
      sheetPanel.classList.remove('dragging');
      if (dy > 110) closeSheet(); else sheetPanel.style.transform = '';
      startY = null; dy = 0;
    });
  }

  /* ---------- AI section: a pretend agent board, in the style of agent-monitor ----------
     Same font, colours and card states as the real dashboard. One card changes at a time: its body
     cross-fades, and the cards slide into place (FLIP) when the order changes (agents that need you come first). */
  const boardEl = $('#board'), boardList = $('#boardList'), boardSum = $('#boardSum'), boardClock = $('#boardClock');
  const bpix = rows => {
    let r = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }));
    return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${r}</svg>`;
  };
  const BIC = {
    permission: bpix(['##', '##', '##', '##', '##', '..', '##']),
    question: bpix(['.####.', '##..##', '....##', '..###.', '..##..', '......', '..##..']),
    done: bpix(['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....']),
  };
  $('.bt-logo', boardEl).innerHTML = bpix(['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....']);
  const DOTS = '<span class="am-dots"><i></i><i></i><i></i></span>';
  const AGENTS = [
    { name: 'Streaks', t: 754, run: [
      { s: 'working', g: 2, n: 5, goal: 'Add streaks to the learn page', doing: 'Editing routes/learn.py' },
      { s: 'working', g: 3, n: 5, goal: 'Write the tests', doing: 'Running pytest' },
      { s: 'permission', cmd: 'gcloud run deploy integrated' },
      { s: 'working', g: 5, n: 5, goal: 'Check the new revision', doing: 'Opening the preview' },
      { s: 'done' },
    ] },
    { name: 'Cards', t: 6, run: [
      { s: 'question', h: 'Project sheets', q: 'Numbered points, or one paragraph?', opts: ['Paragraph', 'Points'] },
      { s: 'working', g: 1, n: 4, goal: 'Rewrite the project sheets', doing: 'Editing projects.js' },
      { s: 'working', g: 3, n: 4, goal: 'Check it on a phone', doing: 'Resizing to 375px' },
      { s: 'done' },
    ] },
    { name: 'Monitor', t: 8, run: [
      { s: 'permission', cmd: 'cargo build --release' },
      { s: 'working', g: 2, n: 3, goal: 'Shrink the binary', doing: 'Reading Cargo.toml' },
      { s: 'working', g: 3, n: 3, goal: 'Test the tray icon', doing: 'Restarting the app' },
      { s: 'done' },
    ] },
    { name: 'PDFs', t: 36, run: [
      { s: 'done' },
      { s: 'working', g: 1, n: 3, goal: 'Make printable PDFs', doing: 'Writing pdf.py' },
      { s: 'question', h: 'Layout', q: 'One worksheet per page, or two?', opts: ['One', 'Two'] },
      { s: 'working', g: 3, n: 3, goal: 'Right-to-left languages', doing: 'Testing Arabic' },
    ] },
  ];
  const ST = { working: 'Working', permission: 'Needs OK', question: 'Question', done: 'Done' };
  const rank = s => (s === 'permission' || s === 'question' ? 0 : s === 'working' ? 1 : 2);
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function agentBody(a, st) {
    if (st.s === 'permission') return `<p class="ag-h">Wants to run</p><div class="ag-cmd">$ ${st.cmd}</div>`;
    if (st.s === 'question') return `<p class="ag-h">${st.h}</p><p class="ag-q">${st.q}</p><div class="ag-opts">${st.opts.map(o => `<span>${o}</span>`).join('')}</div>`;
    if (st.s === 'done') return `<div class="ag-fin"><span class="fin-ic">${BIC.done}</span><span><b>All done</b><small>Finished in ${mmss(a.fin)}</small></span></div>`;
    const pips = Array.from({ length: st.n }, (_, k) => `<i${k < st.g - 1 ? ' class="c"' : k === st.g - 1 ? ' class="p"' : ''}></i>`).join('');
    return `<div class="ag-pips">${pips}<b>${st.g - 1}/${st.n}</b></div><div class="ag-goal"><span class="g-ic"><i></i></span><span class="g-t">${st.goal}</span></div><div class="ag-doing"><span>${st.doing}</span>${DOTS}</div>`;
  }
  boardList.innerHTML = AGENTS.map(a => `<div class="agent"><div class="ag-head"><b class="ag-name">${a.name}</b><span class="ag-pill"><span class="ag-ic"></span><span class="ag-lab"></span></span><time class="ag-time"></time></div><div class="ag-stage"></div></div>`).join('');
  $$('.agent', boardList).forEach((el, i) => { AGENTS[i].el = el; AGENTS[i].k = 0; });
  function applyAgent(a, animate) {
    const st = a.run[a.k], prev = a.st;
    if (st.s === 'done' && prev !== 'done') a.fin = a.t;      // the clock stops when it finishes
    if (prev === 'done' && st.s !== 'done') a.t = 0;          // and starts again with the next task
    a.st = st.s;
    a.el.className = 'agent s-' + st.s;
    $('.ag-ic', a.el).innerHTML = st.s === 'working' ? DOTS : BIC[st.s];
    $('.ag-lab', a.el).textContent = ST[st.s];
    const stage = $('.ag-stage', a.el), old = stage.lastElementChild;
    const nb = document.createElement('div'); nb.className = 'ag-body'; nb.innerHTML = agentBody(a, st);
    if (old && animate) { // cross-fade: the old body lifts away as the new one rises in
      const ez = 'cubic-bezier(.2, .8, .2, 1)';
      [...stage.children].slice(0, -1).forEach(el => el.remove()); // anything still fading from last time
      old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 300, easing: ez, fill: 'forwards' }).onfinish = () => old.remove();
      stage.append(nb);
      nb.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 120, easing: ez, fill: 'backwards' });
    } else stage.replaceChildren(nb);
    $('.ag-time', a.el).textContent = mmss(a.t);
  }
  function sortBoard(animate) { // FLIP: note where each card is, reorder, then slide each one from its old spot
    const first = AGENTS.map(a => a.el.getBoundingClientRect());
    AGENTS.map((a, i) => ({ a, i })).sort((x, y) => rank(x.a.st) - rank(y.a.st) || x.i - y.i).forEach(({ a }, k) => { a.el.style.order = k; });
    if (!animate) return;
    AGENTS.forEach((a, i) => {
      if (a.slide) a.slide.cancel(); // first[] was measured mid-slide, so the new slide starts where the card is now
      const last = a.el.getBoundingClientRect(), dx = first[i].left - last.left, dy = first[i].top - last.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      a.el.style.zIndex = rank(a.st) === 0 ? 2 : 1; // the card that needs you slides over the others
      a.slide = a.el.animate([{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      a.slide.onfinish = () => { a.el.style.zIndex = ''; a.slide = null; };
    });
  }
  function boardSummary() {
    let need = 0, work = 0, done = 0;
    AGENTS.forEach(a => { if (rank(a.st) === 0) need++; else if (a.st === 'working') work++; else done++; });
    boardSum.innerHTML = `<span class="bc${need ? ' hot' : ''}" style="--c:var(--am-amber)"><i></i>${need} need you</span><span class="bc" style="--c:var(--am-orange)"><i></i>${work} working</span><span class="bc" style="--c:var(--am-green)"><i></i>${done} done</span>`;
    boardEl.classList.toggle('needs', need > 0);
  }
  const fmt12 = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/Athens' });
  const boardTime = () => { boardClock.textContent = fmt12.format(new Date()).replace(/\s/g, '').toLowerCase(); };
  AGENTS.forEach(a => applyAgent(a, false));
  sortBoard(false); boardSummary(); boardTime();
  let boardVisible = false, boardTurn = 0;
  new IntersectionObserver(en => { boardVisible = en[0].isIntersecting; }).observe(boardEl);
  if (!reduce) {
    setInterval(() => {
      if (!boardVisible) return;
      AGENTS.forEach(a => { if (a.st !== 'done') { a.t++; $('.ag-time', a.el).textContent = mmss(a.t); } });
      boardTime();
    }, 1000);
    setInterval(() => { // one agent moves on at a time, so the board changes calmly
      if (!boardVisible) return;
      const a = AGENTS[boardTurn++ % AGENTS.length];
      a.k = (a.k + 1) % a.run.length;
      applyAgent(a, true); sortBoard(true); boardSummary();
    }, 2200);
  }

  /* ---------- footer: big wordmark fitted to the width, rises into view ---------- */
  const sfWord = $('.sf-word'), sfWordIn = $('.sf-word-in');
  const fitWord = () => {
    sfWordIn.style.fontSize = '100px';
    const avail = sfWord.clientWidth - parseFloat(getComputedStyle(sfWord).paddingLeft) * 2;
    sfWordIn.style.fontSize = (100 * avail / sfWordIn.scrollWidth).toFixed(2) + 'px';
  };
  fitWord();
  document.fonts && document.fonts.ready.then(fitWord);
  addEventListener('resize', fitWord);
  function footTick() {
    const r = sfWord.getBoundingClientRect();
    if (r.top > vh || r.bottom < 0) return;
    const p = reduce ? 1 : ease(clamp((vh - r.top) / (r.height * 1.6)));
    sfWordIn.style.setProperty('--wy', ((1 - p) * 70).toFixed(2) + '%');
  }

  /* ---------- main loop ---------- */
  let last = performance.now(), lastY = scrollY, vel = 0;
  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    if (lenis) lenis.raf(now);
    const sy = scrollY;
    vel = lerp(vel, sy - lastY, 0.2); lastY = sy;
    heroTick(sy);
    asmTick();
    thinkTick();
    kitTick(dt);
    pixTypes.forEach(p => p.tick());
    floorTick(dt);
    badgeTick(dt, vel);
    footTick();
    if (fine && !reduce) cursorTick();
    dockTick(dt, vel, sy);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      const wChanged = innerWidth !== vw;
      vw = innerWidth; vh = innerHeight;
      measurePills(); sizeFloor();
      if (wChanged) { scatter(); asmWords.forEach(w => { w.last = -1; }); buildPix(); }
    }, 150);
  });

  /* ---------- preloader -> ready ---------- */
  function ready() {
    body.classList.add('ready');
    const hl = $('.hero-lede'); stagger(hl);
    setTimeout(() => hl.classList.add('in'), 450);
    setTimeout(() => { introAt = performance.now(); }, 350);
  }
  (function loader() {
    const el = $('#loader');
    let seen = false;
    try { seen = sessionStorage.getItem('ol-seen') === '1'; sessionStorage.setItem('ol-seen', '1'); } catch { /* private mode */ }
    if (reduce || seen) { el.remove(); ready(); return; }
    if (lenis) lenis.stop();
    const num = $('#loaderNum'), bar = $('#loaderBar'), D = 1500, t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / D);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      num.textContent = String(Math.round(e * 100)).padStart(3, '0');
      bar.style.transform = `scaleX(${e.toFixed(4)})`;
      if (p < 1) { requestAnimationFrame(step); return; }
      setTimeout(() => {
        el.classList.add('done');
        if (lenis) lenis.start();
        ready();
        setTimeout(() => el.remove(), 1100);
      }, 180);
    })(t0);
  })();
})();
