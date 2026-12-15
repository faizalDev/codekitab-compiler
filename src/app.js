// Front end for run.codekitab.com. Bundled by esbuild into public/app.js.
import { EditorView, basicSetup } from 'codemirror';
import { EditorState, Compartment } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { indentWithTab, indentMore } from '@codemirror/commands';
import { oneDark } from '@codemirror/theme-one-dark';

const cfg = JSON.parse(document.getElementById('ck-config').textContent);
const $ = (id) => document.getElementById(id);
const langs = Object.fromEntries(cfg.langs.map((l) => [l.id, l]));
const lang = langs[cfg.lang];
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};

// ---------- toast ----------
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ---------- language picker ----------
const sel = $('lang');
for (const l of cfg.langs) {
  const o = document.createElement('option');
  o.value = l.id; o.textContent = l.name; o.selected = l.id === lang.id;
  sel.append(o);
}
sel.addEventListener('change', () => { location.href = '/' + sel.value; });

// ---------- editor ----------
// Each language's highlighter loads on its own, so phones download only one.
const modes = {
  python: () => import('@codemirror/lang-python').then((m) => m.python()),
  c: () => import('@codemirror/lang-cpp').then((m) => m.cpp()),
  cpp: () => import('@codemirror/lang-cpp').then((m) => m.cpp()),
  java: () => import('@codemirror/lang-java').then((m) => m.java()),
  javascript: () => import('@codemirror/lang-javascript').then((m) => m.javascript()),
  sql: () => import('@codemirror/lang-sql').then((m) => m.sql({ dialect: m.SQLite })),
  typescript: () => import('@codemirror/lang-javascript').then((m) => m.javascript({ typescript: true })),
  bash: () => Promise.all([import('@codemirror/language'), import('@codemirror/legacy-modes/mode/shell')])
    .then(([l, m]) => l.StreamLanguage.define(m.shell)),
};
const modeC = new Compartment();
const themeC = new Compartment();
const fontC = new Compartment();
const isDark = () => document.documentElement.dataset.theme !== 'light';
const FONT_SIZES = [13, 14, 15, 17, 19];
let fontIdx = +(store.get('ck-font') ?? (matchMedia('(max-width: 600px)').matches ? 1 : 2));
if (!(fontIdx >= 0 && fontIdx < FONT_SIZES.length)) fontIdx = 2;
const fontTheme = () => EditorView.theme({ '&': { fontSize: FONT_SIZES[fontIdx] + 'px' } });
const baseTheme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'var(--editor-bg)' },
  '.cm-gutters': { backgroundColor: 'var(--editor-bg)', borderRight: '1px solid var(--line)' },
  '.cm-content': { paddingBottom: '40vh' },
});

const codeKey = `ck-code-${lang.id}`;
const stdinKey = `ck-stdin-${lang.id}`;
let initialCode = store.get(codeKey) ?? lang.starter;
const stdin = $('stdin');
stdin.value = store.get(stdinKey) ?? lang.stdin;

let saveTimer;
const view = new EditorView({
  parent: $('editor'),
  state: EditorState.create({
    doc: initialCode,
    extensions: [
      basicSetup,
      modeC.of([]),
      keymap.of([
        { key: 'Mod-Enter', run: () => { run(); return true; } },
        { key: 'Mod-s', run: () => { toast('Saved on this device'); return true; } },
        indentWithTab,
      ]),
      EditorState.tabSize.of(4),
      matchMedia('(max-width: 899px)').matches ? EditorView.lineWrapping : [],
      baseTheme,
      themeC.of(isDark() ? oneDark : []),
      fontC.of(fontTheme()),
      EditorView.contentAttributes.of({ autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
      EditorView.updateListener.of((u) => {
        if (!u.docChanged) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => store.set(codeKey, view.state.doc.toString()), 400);
      }),
    ],
  }),
});
modes[lang.id]().then((ext) => view.dispatch({ effects: modeC.reconfigure(ext) })).catch(() => {});
stdin.addEventListener('input', () => store.set(stdinKey, stdin.value));
stdin.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); run(); } });

const setCode = (text) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });

// ---------- quick keys (phones) ----------
const KEYS = ['Tab', '{', '}', '(', ')', '[', ']', ';', ':', '"', "'", '=', '<', '>', '+', '-', '*', '/', '%', '&', '|', '!', '#', '_'];
for (const k of KEYS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = k === 'Tab' ? '⇥' : k;
  b.setAttribute('aria-label', k);
  b.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the keyboard open
  b.addEventListener('click', () => {
    if (k === 'Tab') indentMore(view);
    else view.dispatch(view.state.replaceSelection(k));
    view.focus();
  });
  $('keys').append(b);
}

// ---------- tabs (phones) ----------
const tabs = [...document.querySelectorAll('.tabs [role=tab]')];
function showTab(name) {
  for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === name));
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('is-active', p.dataset.pane === name);
  if (name === 'output') document.querySelector('.tabs .dot').hidden = true;
  if (name === 'code') view.requestMeasure();
}
tabs.forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
const isPhone = () => matchMedia('(max-width: 899px)').matches;

// ---------- toolbar ----------
$('btn-reset').addEventListener('click', () => {
  if (view.state.doc.toString() !== lang.starter && !confirm('Replace your code with the starter program?')) return;
  setCode(lang.starter);
  stdin.value = lang.stdin; store.set(stdinKey, stdin.value);
  toast('Starter program restored');
});
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { prompt('Copy this:', text); }
}
$('btn-copy').addEventListener('click', () => copyText(view.state.doc.toString(), 'Code copied'));
$('btn-font').addEventListener('click', () => {
  fontIdx = (fontIdx + 1) % FONT_SIZES.length;
  store.set('ck-font', String(fontIdx));
  view.dispatch({ effects: fontC.reconfigure(fontTheme()) });
  toast(`Text size ${FONT_SIZES[fontIdx]}`);
});
$('btn-theme').addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  store.set('ck-theme', next);
  view.dispatch({ effects: themeC.reconfigure(next === 'dark' ? oneDark : []) });
});
$('btn-clear').addEventListener('click', () => {
  $('output').innerHTML = '<span class="muted">Press Run to see the output here.</span>';
  $('meta').textContent = '';
  $('promo').hidden = true;
});

// ---------- share links: code compressed into the URL hash ----------
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pack(obj) {
  const data = new TextEncoder().encode(JSON.stringify(obj));
  if (!window.CompressionStream) return 'j' + b64u(data);
  const buf = await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  return 'z' + b64u(buf);
}
async function unpack(s) {
  const kind = s[0]; const bytes = unb64u(s.slice(1));
  const data = kind === 'z'
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()
    : bytes;
  return JSON.parse(new TextDecoder().decode(data));
}
$('btn-share').addEventListener('click', async () => {
  const packed = await pack({ c: view.state.doc.toString(), i: stdin.value });
  const url = `${location.origin}/${lang.id}#s=${packed}`;
  if (url.length > 8000) return toast('This program is too long to share as a link');
  if (navigator.share && isPhone()) {
    try { await navigator.share({ title: `My ${lang.name} program`, url }); return; } catch {}
  }
  copyText(url, 'Share link copied');
});
(async () => {
  const m = /[#&]s=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return;
  try {
    const { c, i } = await unpack(m[1]);
    if (typeof c === 'string') setCode(c);
    if (typeof i === 'string') { stdin.value = i; store.set(stdinKey, i); }
    history.replaceState(null, '', location.pathname + location.search);
    toast('Shared program loaded');
  } catch { toast('This share link is broken'); }
})();

// ---------- books ----------
const books = cfg.books[lang.id] || [];
const rupee = (n) => '₹' + Number(n).toLocaleString('en-IN');
function bookCard(b) {
  const a = document.createElement('a');
  a.className = 'book' + (b.match ? ' match' : '');
  a.href = b.url; a.target = '_blank'; a.rel = 'noopener';
  const off = b.mrp ? Math.round((1 - b.price / b.mrp) * 100) : 0;
  a.innerHTML = `
    <div class="cover">${b.image ? `<img loading="lazy" alt="" width="300" height="400">` : ''}</div>
    <div class="info">
      <div class="t"></div>
      <div class="price"><b>${rupee(b.price)}</b>${b.mrp ? `<s>${rupee(b.mrp)}</s><span class="off">${off}% off</span>` : ''}</div>
      <span class="buy">Buy now</span>
    </div>`;
  a.querySelector('.t').textContent = b.title;
  if (b.image) a.querySelector('img').src = b.image;
  return a;
}
function renderBooks() {
  const rail = $('books-rail'); const strip = $('books-strip');
  // Best matches first, then other books, so the column never looks empty
  books.slice(0, 4).forEach((b) => rail.append(bookCard(b)));
  books.slice(0, 6).forEach((b) => strip.append(bookCard(b)));
  if (!books.length) document.querySelector('.books-strip').hidden = true;
}
renderBooks();
function showPromo(kind) {
  const b = books.find((x) => x.match) || books[0];
  const box = $('promo');
  if (!b) { box.hidden = true; return; }
  const a = document.createElement('a');
  a.className = 'promo'; a.id = 'promo'; a.href = b.url; a.target = '_blank'; a.rel = 'noopener';
  a.innerHTML = `${b.image ? '<img alt="">' : ''}<span class="txt"><b></b><span></span></span><span class="go">${rupee(b.price)} →</span>`;
  if (b.image) a.querySelector('img').src = b.image;
  a.querySelector('b').textContent = kind === 'error' ? 'Stuck on an error?' : `Learn ${lang.name} properly`;
  a.querySelector('.txt span').textContent = kind === 'error' ? `${b.title} explains it step by step.` : b.title;
  box.replaceWith(a);
}

// ---------- Turnstile (only when the site key is set) ----------
let tsToken = '';
let tsWidget = null;
function needCheck() {
  return new Promise((resolve) => {
    const box = $('check');
    box.hidden = false;
    const go = () => {
      if (tsWidget !== null) { window.turnstile.reset(tsWidget); return; }
      tsWidget = window.turnstile.render(box, {
        sitekey: cfg.turnstile,
        callback: (t) => { tsToken = t; box.hidden = true; resolve(); },
      });
    };
    if (window.turnstile) go(); else window.addEventListener('load', go, { once: true });
  });
}

// ---------- run ----------
const out = $('output');
const btn = $('btn-run');
let running = false;
function line(text, cls) {
  const s = document.createElement('span');
  if (cls) s.className = cls;
  s.textContent = text;
  out.append(s);
}
function explain(run) {
  if (run.status === 'TO') return `Time limit reached (${lang.seconds || 3} seconds). Check for an infinite loop.`;
  if (run.status === 'OL' || run.status === 'EL') return 'Too much output. Print less and run again.';
  if (run.signal === 'SIGKILL' || run.code === 137) return 'Stopped: it used too much memory or time.';
  if (run.status === 'XX' || run.status === 'SG') return run.message || `Stopped by ${run.signal || 'the system'}.`;
  return '';
}
// Charts: the Python sandbox prints each matplotlib figure as base64 PNG between \x1e markers.
const IMG_RE = /\n?\x1eCKIMG:([A-Za-z0-9+/=]+)\x1e\n?/g;
function printStdout(text) {
  let last = 0;
  for (const m of text.matchAll(IMG_RE)) {
    if (m.index > last) line(text.slice(last, m.index));
    const img = document.createElement('img');
    img.className = 'plot';
    img.alt = 'Chart from your program';
    img.src = 'data:image/png;base64,' + m[1];
    out.append(img);
    last = m.index + m[0].length;
  }
  if (last < text.length) line(text.slice(last));
}
async function run() {
  if (running) return;
  running = true;
  btn.disabled = true; btn.classList.add('busy');
  btn.querySelector('svg').innerHTML = '<path d="M21 12a9 9 0 1 1-6.2-8.6" stroke="currentColor" fill="none" stroke-width="2.5"/>';
  btn.querySelector('svg').style.fill = 'none';
  $('meta').textContent = 'Running…';
  out.innerHTML = '';
  line('Running…', 'muted');
  if (isPhone()) showTab('output');
  let kind = 'ok';
  try {
    const body = { language: lang.id, code: view.state.doc.toString(), stdin: stdin.value, turnstile: tsToken };
    let r = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    let j = await r.json().catch(() => ({ error: 'Something went wrong. Try again.' }));
    if (r.status === 403 && j.needCheck && cfg.turnstile) {
      out.innerHTML = ''; line('Please complete the quick check above.', 'note');
      await needCheck();
      body.turnstile = tsToken;
      r = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      j = await r.json().catch(() => ({ error: 'Something went wrong. Try again.' }));
    }
    out.innerHTML = '';
    if (!r.ok || j.error) { line(j.error || 'Something went wrong. Try again.', 'note'); $('meta').textContent = ''; kind = 'none'; return; }
    const { compile, run: rr } = j;
    if (compile && compile.code !== 0) {
      line('Compilation failed\n\n', 'err');
      line(compile.output || explain(compile) || 'The compiler stopped.', 'err');
      $('meta').textContent = 'Compile error';
      kind = 'error';
      return;
    }
    if (compile && compile.output) line(compile.output + '\n', 'note');
    if (rr.stdout) printStdout(rr.stdout);
    // Hide sandbox noise when a run is stopped for output, memory or time
    if (rr.stderr && (rr.status === 'OL' || rr.status === 'EL' || rr.code === 137)) {
      rr.stderr = rr.stderr.split('\n').filter((x) => !/Sandbox keeper|\/piston\/packages\/.*Killed/.test(x)).join('\n').trim();
    }
    if (rr.stderr) { line((rr.stdout && !rr.stdout.endsWith('\n') ? '\n' : '') + rr.stderr, 'err'); }
    const why = explain(rr);
    if (why) line((out.textContent ? '\n\n' : '') + why, 'note');
    if (!out.textContent && !out.querySelector('img')) line('(no output)', 'muted');
    const ok = rr.code === 0 && !why;
    if (!ok) kind = 'error';
    const secs = rr.wall ? (rr.wall / 1000).toFixed(2) + ' s' : (j.ms / 1000).toFixed(2) + ' s';
    $('meta').textContent = `${ok ? '✓' : '✗'} exit ${rr.code ?? '–'} · ${secs}`;
  } catch {
    out.innerHTML = '';
    line('Could not reach the compiler. Check your internet and try again.', 'note');
    $('meta').textContent = '';
    kind = 'none';
  } finally {
    running = false;
    btn.disabled = false; btn.classList.remove('busy');
    btn.querySelector('svg').innerHTML = '<path d="M7 4v16l13-8z"/>';
    btn.querySelector('svg').style.fill = '';
    if (isPhone() && !document.querySelector('[data-tab=output][aria-selected=true]')) document.querySelector('.tabs .dot').hidden = false;
    if (kind !== 'none') showPromo(kind);
  }
}
btn.addEventListener('click', run);

// ---------- "Try it" on the example programs below the editor ----------
document.querySelectorAll('.try[data-ex]').forEach((b) => b.addEventListener('click', () => {
  const ex = cfg.examples[+b.dataset.ex];
  if (!ex) return;
  setCode(ex.code);
  stdin.value = ex.stdin || ''; store.set(stdinKey, stdin.value);
  showTab('code');
  document.querySelector('.titlebar').scrollIntoView({ behavior: 'smooth' });
  toast('Example loaded. Press Run');
}));
