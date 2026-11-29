/* Portfolio editor: open index.html?edit with tools/edit_server.py running.
   - Edit text: click any text on the page and type. Ctrl+S saves into index.html.
   - Pixel words (WORK, LET'S BUILD): edit them in the small boxes on top of them.
   - Projects: the panel on the right edits the project sheets (projects.js).
   - Comments: switch to Comment, click anything, write a note. Notes save to comments.json.
   script.js skips all motion in this mode, so the page here is exactly what index.html contains. */
(() => {
  const root = document.documentElement, body = document.body;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const flat = s => s.replace(/\s+/g, ' ').trim();

  /* ---------- 1. map the page BEFORE adding any editor UI (paths are element-child indices from <html>) ---------- */
  const pathOf = el => {
    const p = [];
    for (let n = el; n && n !== root; n = n.parentElement) p.unshift([...n.parentElement.children].indexOf(n));
    return p;
  };
  const byPath = p => {
    let n = root;
    for (const i of p) { n = n && n.children[i]; }
    return n || null;
  };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'IFRAME', 'svg']);
  const SKIP_SEL = '#loader, #cursor, #toast, #sheet, .dock, [data-clock], #board';
  const editables = [];
  (function walk(el) {
    for (const c of el.children) {
      if (SKIP.has(c.tagName) || c.matches(SKIP_SEL)) continue;
      const hasText = [...c.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (hasText) editables.push(c); else walk(c);
    }
  })(body);
  const items = editables.map(el => ({ el, path: pathOf(el), tag: el.tagName.toLowerCase(), html: el.innerHTML, text: flat(el.textContent) }));
  const words = $$('canvas[data-text]').map(el => ({ el, path: pathOf(el), tag: 'canvas', value: el.dataset.text, orig: el.dataset.text }));

  /* ---------- 2. editor UI (lives after <body>, so it never shifts the paths above) ---------- */
  const ui = document.createElement('div');
  ui.id = 'ed-ui';
  root.append(ui);
  body.classList.add('ready');
  ui.innerHTML = `
    <div class="ed-bar" role="toolbar" aria-label="Editor">
      <span class="ed-logo">Editing</span>
      <div class="ed-seg">
        <button type="button" data-mode="edit" aria-pressed="true">Edit text</button>
        <button type="button" data-mode="comment" aria-pressed="false">Comment</button>
      </div>
      <button type="button" class="ed-ghost" data-panel="projects">Projects</button>
      <button type="button" class="ed-ghost" data-panel="comments">Comments <b data-count>0</b></button>
      <span class="ed-status" data-status>Loading&hellip;</span>
      <button type="button" class="ed-save" data-save disabled>Save</button>
      <a class="ed-ghost" href="./" data-exit>Exit</a>
    </div>
    <aside class="ed-panel" data-panel-box hidden>
      <header><h2 data-panel-title></h2><button type="button" class="ed-x" data-close aria-label="Close panel">&times;</button></header>
      <div class="ed-panel-body" data-panel-body></div>
    </aside>
    <div class="ed-pins" data-pins></div>
    <div class="ed-words" data-words></div>
    <div class="ed-pop" data-pop hidden></div>
    <div class="ed-toast" data-toast></div>`;
  const bar = $('.ed-bar', ui), statusEl = $('[data-status]', ui), saveBtn = $('[data-save]', ui);
  const toastEl = $('[data-toast]', ui), popEl = $('[data-pop]', ui), pinsEl = $('[data-pins]', ui), wordsEl = $('[data-words]', ui);
  const panelBox = $('[data-panel-box]', ui), panelBody = $('[data-panel-body]', ui), panelTitle = $('[data-panel-title]', ui);
  let toastT;
  const toast = (msg, bad) => { toastEl.textContent = msg; toastEl.className = 'ed-toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => { toastEl.className = 'ed-toast'; }, 3200); };

  /* ---------- 3. talk to tools/edit_server.py ---------- */
  let online = false;
  const api = (path, data) => fetch('/__edit/' + path, data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    .then(r => r.json().then(j => { if (!r.ok) throw new Error(j.error || r.status); return j; }));

  /* ---------- 4. text editing ---------- */
  let mode = 'edit';
  const dirty = () => items.filter(it => it.el.innerHTML !== it.html).length + words.filter(w => w.value !== w.orig).length + (projectsDirty ? 1 : 0);
  function refresh() {
    const n = dirty();
    saveBtn.disabled = !online || !n;
    statusEl.textContent = !online ? 'Read-only: run python tools/edit_server.py' : n ? `${n} unsaved change${n > 1 ? 's' : ''}` : 'All saved';
    statusEl.classList.toggle('warn', !online || n > 0);
    items.forEach(it => it.el.toggleAttribute('data-ed-dirty', it.el.innerHTML !== it.html));
  }
  function setMode(m) {
    mode = m;
    root.dataset.edMode = m;
    $$('[data-mode]', bar).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    items.forEach(it => { it.el.contentEditable = m === 'edit' ? 'true' : 'false'; });
    if (m !== 'comment') closePop();
  }
  items.forEach(it => { it.el.setAttribute('data-ed', ''); it.el.spellcheck = true; });
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-ed]')) refresh(); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); return; }
    const ed = e.target.closest && e.target.closest('[data-ed]');
    if (!ed) return;
    if (e.key === 'Enter') { // one line per text by default; Shift+Enter adds a line break
      e.preventDefault();
      if (e.shiftKey) document.execCommand('insertLineBreak');
      else ed.blur();
    }
    if (e.key === 'Escape') ed.blur();
  });
  document.addEventListener('paste', e => { // paste as plain text, never as formatted HTML
    if (!e.target.closest || !e.target.closest('[data-ed]')) return;
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
  });
  // links and buttons don't go anywhere while editing
  document.addEventListener('click', e => {
    if (ui.contains(e.target)) return;
    if (e.target.closest('a, button, summary')) e.preventDefault();
  }, true);

  /* ---------- 5. pixel words (canvases drawn from data-text) ---------- */
  wordsEl.innerHTML = words.map((w, i) => `<label class="ed-word" data-i="${i}"><span>Pixel word</span><input value="${esc(w.value)}" spellcheck="false" aria-label="Pixel word text"></label>`).join('');
  $$('.ed-word input', wordsEl).forEach((inp, i) => inp.addEventListener('input', () => { words[i].value = inp.value; refresh(); }));

  /* ---------- 6. projects panel (projects.js) ---------- */
  let projects = JSON.parse(JSON.stringify(window.PROJECTS || {})), projectsDirty = false;
  const lines = a => (a || []).join('\n');
  function projectsForm() {
    return Object.entries(projects).map(([id, p]) => `
      <details class="ed-proj" data-proj="${id}">
        <summary>${esc(p.title)} <small>${esc(p.kind)}</small></summary>
        ${field('Title', 'title', p.title)}${field('Kind', 'kind', p.kind)}${field('Year', 'year', p.year)}
        ${area('Intro', 'lede', p.lede)}${area('Role', 'role', p.role)}
        ${p.status !== undefined ? field('Status', 'status', p.status) : ''}
        ${field('Built with (comma separated)', 'stack', (p.stack || []).join(', '))}
        ${area('Points (one per line)', 'points', lines(p.points), 6)}
        ${(p.links || []).map((l, i) => field(`Button ${i + 1} text`, `links.${i}.label`, l.label) + field(`Button ${i + 1} link`, `links.${i}.href`, l.href)).join('')}
        ${p.note !== undefined ? field('Note', 'note', p.note) : ''}
        ${(p.gallery || []).map((g, i) => (g.cap !== undefined ? field(`Image ${i + 1} caption`, `gallery.${i}.cap`, g.cap) : '') + (g.alt !== undefined ? area(`Image ${i + 1} description (alt)`, `gallery.${i}.alt`, g.alt, 2) : '')).join('')}
      </details>`).join('');
  }
  const field = (label, key, v) => `<label class="ed-f"><span>${label}</span><input data-key="${key}" value="${esc(v ?? '')}"></label>`;
  const area = (label, key, v, rows = 3) => `<label class="ed-f"><span>${label}</span><textarea data-key="${key}" rows="${rows}">${esc(v ?? '')}</textarea></label>`;
  function setProjectField(id, key, value) {
    const p = projects[id], parts = key.split('.');
    if (key === 'stack') p.stack = value.split(',').map(s => s.trim()).filter(Boolean);
    else if (key === 'points') p.points = value.split('\n').map(s => s.trim()).filter(Boolean);
    else if (parts.length === 3) p[parts[0]][+parts[1]][parts[2]] = value;
    else p[key] = value;
    projectsDirty = true;
    refresh();
  }

  /* ---------- 7. comments ---------- */
  let comments = [], popFor = null;
  const label = el => flat(el.textContent || el.getAttribute('aria-label') || el.tagName.toLowerCase()).slice(0, 60) || el.tagName.toLowerCase();
  const saveComments = () => online ? api('comments', comments).catch(err => toast('Comments not saved: ' + err.message, true)) : Promise.resolve();
  function renderPins() {
    const open = comments.filter(c => !c.resolved);
    $('[data-count]', bar).textContent = open.length;
    pinsEl.innerHTML = open.map(c => {
      const el = byPath(c.path);
      if (!el) return '';
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return '';
      const x = r.left + r.width * c.x, y = r.top + r.height * c.y;
      return `<button type="button" class="ed-pin" data-id="${c.id}" style="left:${x}px;top:${y}px" aria-label="Comment ${comments.indexOf(c) + 1}">${comments.indexOf(c) + 1}</button>`;
    }).join('');
  }
  function openPop(x, y, html) {
    popEl.innerHTML = html;
    popEl.hidden = false;
    const w = 300;
    popEl.style.left = Math.min(innerWidth - w - 12, Math.max(12, x + 14)) + 'px';
    popEl.style.top = Math.min(innerHeight - 220, Math.max(70, y + 14)) + 'px';
    const ta = $('textarea', popEl);
    if (ta) ta.focus();
  }
  function closePop() { popEl.hidden = true; popFor = null; }
  function newComment(target, e) {
    const r = target.getBoundingClientRect();
    popFor = { path: pathOf(target), tag: target.tagName.toLowerCase(), label: label(target), x: r.width ? (e.clientX - r.left) / r.width : 0, y: r.height ? (e.clientY - r.top) / r.height : 0 };
    openPop(e.clientX, e.clientY, `
      <p class="ed-pop-on">On: <b>${esc(popFor.label)}</b></p>
      <textarea rows="4" placeholder="What should change here?"></textarea>
      <div class="ed-pop-row"><button type="button" class="ed-ghost" data-pop-cancel>Cancel</button><button type="button" class="ed-save" data-pop-add>Add comment</button></div>`);
  }
  function showComment(c, x, y) {
    popFor = c;
    openPop(x, y, `
      <p class="ed-pop-on">#${comments.indexOf(c) + 1} on <b>${esc(c.label)}</b></p>
      <textarea rows="4">${esc(c.text)}</textarea>
      <div class="ed-pop-row"><button type="button" class="ed-ghost" data-pop-del>Delete</button><button type="button" class="ed-ghost" data-pop-resolve>Resolve</button><button type="button" class="ed-save" data-pop-update>Save</button></div>`);
  }
  popEl.addEventListener('click', e => {
    const ta = $('textarea', popEl);
    if (e.target.closest('[data-pop-cancel]')) closePop();
    else if (e.target.closest('[data-pop-add]')) {
      if (!ta.value.trim()) return ta.focus();
      comments.push({ id: Date.now().toString(36), ...popFor, text: ta.value.trim(), created: new Date().toISOString(), resolved: false });
      closePop(); saveComments(); renderPins(); if (panel === 'comments') showPanel('comments');
      toast('Comment added');
    } else if (popFor && popFor.id) {
      if (e.target.closest('[data-pop-update]')) popFor.text = ta.value.trim();
      else if (e.target.closest('[data-pop-resolve]')) popFor.resolved = true;
      else if (e.target.closest('[data-pop-del]')) comments = comments.filter(c => c !== popFor);
      else return;
      closePop(); saveComments(); renderPins(); if (panel === 'comments') showPanel('comments');
    }
  });
  // clicks on the page: in Comment mode every click starts a comment
  document.addEventListener('click', e => {
    if (!e.target.isConnected) return; // e.g. a panel button that was just redrawn away
    if (ui.contains(e.target)) {
      const pin = e.target.closest('.ed-pin');
      if (pin) { const c = comments.find(x => x.id === pin.dataset.id); const r = pin.getBoundingClientRect(); showComment(c, r.left, r.top); }
      return;
    }
    if (mode !== 'comment') return;
    e.preventDefault();
    if (!popEl.hidden) { closePop(); return; }
    newComment(e.target, e);
  });
  function commentsList() {
    if (!comments.length) return '<p class="ed-empty">No comments yet. Switch to <b>Comment</b> and click anything on the page.</p>';
    return comments.map((c, i) => `
      <div class="ed-c${c.resolved ? ' done' : ''}" data-id="${c.id}">
        <button type="button" class="ed-c-go" data-go="${c.id}"><b>#${i + 1}</b> ${esc(c.label)}${byPath(c.path) ? '' : ' <em>(element not found)</em>'}</button>
        <p>${esc(c.text)}</p>
        <div class="ed-c-row"><small>${new Date(c.created).toLocaleString()}</small>
          <button type="button" data-toggle-done="${c.id}">${c.resolved ? 'Reopen' : 'Resolve'}</button>
          <button type="button" data-del="${c.id}">Delete</button></div>
      </div>`).join('');
  }

  /* ---------- 8. side panel ---------- */
  let panel = null;
  function showPanel(which) {
    panel = which;
    panelBox.hidden = false;
    root.classList.add('ed-panel-open');
    panelTitle.textContent = which === 'projects' ? 'Project sheets' : 'Comments';
    panelBody.innerHTML = which === 'projects' ? projectsForm() : commentsList();
  }
  function hidePanel() { panel = null; panelBox.hidden = true; root.classList.remove('ed-panel-open'); }
  $$('[data-panel]', bar).forEach(b => b.addEventListener('click', () => panel === b.dataset.panel ? hidePanel() : showPanel(b.dataset.panel)));
  $('[data-close]', panelBox).addEventListener('click', hidePanel);
  panelBody.addEventListener('input', e => {
    const k = e.target.dataset.key, box = e.target.closest('[data-proj]');
    if (k && box) setProjectField(box.dataset.proj, k, e.target.value);
  });
  panelBody.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'), done = e.target.closest('[data-toggle-done]'), del = e.target.closest('[data-del]');
    if (go) {
      const c = comments.find(x => x.id === go.dataset.go), el = c && byPath(c.path);
      if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('ed-flash'); setTimeout(() => el.classList.remove('ed-flash'), 1400); }
    } else if (done) {
      const c = comments.find(x => x.id === done.dataset.toggleDone); c.resolved = !c.resolved;
    } else if (del) {
      comments = comments.filter(x => x.id !== del.dataset.del);
    } else return;
    if (done || del) { saveComments(); renderPins(); showPanel('comments'); }
  });

  /* ---------- 9. save ---------- */
  async function save() {
    if (!online) { toast('Start tools/edit_server.py to save', true); return; }
    const edits = items.filter(it => it.el.innerHTML !== it.html)
      .map(it => ({ path: it.path, tag: it.tag, before: it.text, html: it.el.innerHTML, label: it.text.slice(0, 40) }))
      .concat(words.filter(w => w.value !== w.orig).map(w => ({ path: w.path, tag: 'canvas', attr: 'data-text', value: w.value, label: 'Pixel word ' + w.orig })));
    if (!edits.length && !projectsDirty) return;
    saveBtn.disabled = true; statusEl.textContent = 'Saving…';
    try {
      const notes = [];
      if (edits.length) {
        const res = await api('text', { edits });
        items.forEach(it => { if (it.el.innerHTML !== it.html && !res.problems.some(p => p.startsWith(it.text.slice(0, 40)))) { it.html = it.el.innerHTML; it.text = flat(it.el.textContent); } });
        words.forEach(w => { w.orig = w.value; });
        notes.push(`${res.saved} text${res.saved === 1 ? '' : 's'} saved`);
        if (res.problems.length) { toast(res.problems.join(' · '), true); console.warn(res.problems); }
      }
      if (projectsDirty) { await api('projects', { projects }); projectsDirty = false; window.PROJECTS = JSON.parse(JSON.stringify(projects)); notes.push('projects saved'); }
      toast(notes.join(', ') + '. Reload to see animations update.');
    } catch (err) { toast('Save failed: ' + err.message, true); }
    refresh();
  }
  saveBtn.addEventListener('click', save);
  $$('[data-mode]', bar).forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- 10. keep pins and word boxes on their elements ---------- */
  function place() {
    renderPins();
    $$('.ed-word', wordsEl).forEach((box, i) => {
      const r = words[i].el.getBoundingClientRect();
      box.style.left = Math.max(8, r.left) + 'px';
      box.style.top = Math.max(64, r.top) + 'px';
      box.style.display = r.bottom < 0 || r.top > innerHeight ? 'none' : '';
    });
  }
  let raf = 0;
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(); }); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);

  /* ---------- start ---------- */
  setMode('edit');
  api('ping').then(() => { online = true; return api('comments'); })
    .then(list => { comments = Array.isArray(list) ? list : []; })
    .catch(() => { online = false; })
    .finally(() => { refresh(); place(); });
})();
