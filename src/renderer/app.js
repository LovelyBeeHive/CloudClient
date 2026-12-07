// CloudClient UI. Plain JS, no framework: each page is a function that
// writes HTML into #content, and events update just the parts that change.
// `cloud` is the global API from src/main/preload.js; `Pixels` is from pixels.js.
document.body.classList.add(`platform-${cloud.platform}`);

// ---------------------------------------------------------------- icons
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  library: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
  disk: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 1-5-5L14 2z"/>',
  sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  map: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  wand: '<path d="m15 4 5 5L9 20l-5-5z"/><path d="M13 6l5 5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="16" cy="10" r="1.2" fill="currentColor"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  more: '<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>',
  pause: '<rect x="7" y="5" width="3" height="14" rx="1"/><rect x="14" y="5" width="3" height="14" rx="1"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
  'file-text': '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 12 12"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/>',
};
const icon = (name, cls = '') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[name]}</svg>`;
const LOGO = `<svg class="logo" viewBox="0 0 48 48"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5cb6ff"/><stop offset="1" stop-color="#8a7dff"/></linearGradient></defs><rect width="48" height="48" rx="14" fill="url(#lg)"/><path d="M15.5 33a7 7 0 0 1-.9-13.94A9 9 0 0 1 32 18.6 6.6 6.6 0 0 1 32.7 33z" fill="#fff"/></svg>`;
const MS_LOGO = '<span class="ms-logo"><i style="background:#f25022"></i><i style="background:#7fba00"></i><i style="background:#00a4ef"></i><i style="background:#ffb900"></i></span>';

const CATEGORIES = [
  ['optimization', 'Optimization', 'zap'],
  ['utility', 'Utility', 'wrench'],
  ['technology', 'Technology', 'cpu'],
  ['adventure', 'Adventure', 'map'],
  ['decoration', 'Decoration', 'palette'],
  ['magic', 'Magic', 'wand'],
  ['worldgen', 'World generation', 'layers'],
  ['equipment', 'Equipment', 'shield'],
  ['library', 'Library', 'box'],
];
const SORTS = [['relevance', 'Relevance'], ['downloads', 'Downloads'], ['follows', 'Follows'], ['newest', 'Newest'], ['updated', 'Recently updated']];

// ---------------------------------------------------------------- helpers
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cleanError = (err) => String(err?.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

const blockIcon = (inst, size) => `<div class="block-icon" ${size ? `style="width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.22)}px"` : ''}><img src="${Pixels.block(inst.id)}" alt=""></div>`;
const sceneImg = (seed, cls = '') => `<img class="${cls}" src="${Pixels.scene(seed)}" alt="">`;

/** Player head from the account's skin, or a generated face when it has none. */
function avatar(acct, size = 36) {
  const r = Math.round(size * 0.28);
  if (!acct) return `<div class="avatar" style="width:${size}px;height:${size}px;border-radius:${r}px">${icon('user').replace('<svg', `<svg style="width:${size * 0.5}px;height:${size * 0.5}px"`)}</div>`;
  if (acct.skinUrl) {
    const u = esc(acct.skinUrl);
    const bg = `url('${u}') ${-5 * size}px ${-size}px / ${8 * size}px auto, url('${u}') ${-size}px ${-size}px / ${8 * size}px auto`;
    return `<div class="avatar skin-face" style="width:${size}px;height:${size}px;border-radius:${r}px;background:${bg}"></div>`;
  }
  return `<div class="avatar" style="width:${size}px;height:${size}px;border-radius:${r}px"><img class="pixel" src="${Pixels.face(acct.name)}" alt=""></div>`;
}

const loaderTag = (inst) =>
  inst.loader === 'fabric'
    ? `<span class="tag fabric">Fabric ${esc(inst.gameVersion)}</span>`
    : `<span class="tag vanilla">Vanilla ${esc(inst.gameVersion)}</span>`;
const loaderText = (inst) => `${inst.loader === 'fabric' ? 'Fabric' : 'Vanilla'} ${esc(inst.gameVersion)}`;

function timeAgo(iso) {
  if (!iso) return 'Never played';
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'Just now';
  for (const [secs, unit] of [[31536000, 'year'], [2592000, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute']]) {
    if (s >= secs) {
      const n = Math.floor(s / secs);
      return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
    }
  }
}
const playedText = (inst) => (inst.lastPlayed ? `Played ${timeAgo(inst.lastPlayed).toLowerCase()}` : 'Never played');

function playTime(sec = 0) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

const compact = (n) => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

function toast(msg, kind = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon(kind === 'error' ? 'alert' : kind === 'success' ? 'check' : 'info')}<span>${esc(msg)}</span>`;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 7000 : 3500);
}

async function safe(fn) {
  try {
    return await fn();
  } catch (err) {
    toast(cleanError(err), 'error');
    return undefined;
  }
}

// ---------------------------------------------------------------- state
const S = {
  page: 'home',
  instanceId: null,
  instanceTab: 'content',
  libraryFilter: 'all',
  libraryQuery: '',
  instances: [],
  accounts: { accounts: [], selected: null },
  activity: {}, // instanceId -> { state, stage, done, total }
  logs: {}, // instanceId -> string[]
  content: null,
  filesPath: '',
  servers: null, // { partners, mine }
  pings: {}, // address -> { at, result | error }
  discover: { type: 'mod', query: '', target: null, categories: new Set(), sort: 'relevance', hits: [], total: 0, offset: 0, loading: false, installing: new Set(), installed: new Set() },
};

const currentAccount = () => S.accounts.accounts.find((a) => a.id === S.accounts.selected);
const getInst = (id) => S.instances.find((i) => i.id === id);
const isRunning = (id) => S.activity[id]?.state === 'running' || (getInst(id)?.running && !S.activity[id]);
const isBusy = (id) => S.activity[id]?.state === 'installing';

async function refreshInstances() {
  S.instances = (await safe(() => cloud.listInstances())) || [];
}

// ---------------------------------------------------------------- shell
function renderShell() {
  const acct = currentAccount();
  $('#app').innerHTML = `
    <div class="ambient"></div>
    <nav class="sidebar">
      ${LOGO}
      <button class="nav-btn" data-nav="home" data-tip="Home">${icon('home')}</button>
      <button class="nav-btn" data-nav="library" data-tip="Library">${icon('library')}</button>
      <button class="nav-btn" data-nav="discover" data-tip="Discover mods">${icon('compass')}</button>
      <div class="sep"></div>
      <div class="quick" id="quick">${quickHtml()}</div>
      <button class="nav-btn" data-action="new-instance" data-tip="New instance">${icon('plus')}</button>
      <div class="spacer"></div>
      <button class="nav-btn" data-nav="settings" data-tip="Settings">${icon('settings')}</button>
      <button class="avatar-btn" data-action="accounts" data-tip="${acct ? esc(acct.name) : 'Add account'}">
        ${avatar(acct, 42)}
        
      </button>
    </nav>
    <section class="main">
      <header class="topbar" id="topbar"><div class="crumbs" id="crumbs"></div><div class="grow"></div><div id="activity"></div></header>
      <div class="content" id="scroller"><div class="page" id="content"></div></div>
    </section>`;
  const scroller = $('#scroller');
  scroller.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', scroller.scrollTop > 8));
}

const quickHtml = () =>
  S.instances
    .slice(0, 4)
    .map((i) => `<button class="quick-inst" data-open="${esc(i.id)}" data-tip="${esc(i.name)}"><img class="pixel" src="${Pixels.block(i.id)}" alt="">${isRunning(i.id) ? '<span class="run-dot"></span>' : ''}</button>`)
    .join('');
function renderQuick() {
  const q = $('#quick');
  if (q) q.innerHTML = quickHtml();
  setNavActive();
}

function setNavActive() {
  document.querySelectorAll('.quick-inst').forEach((b) => b.classList.toggle('active', S.page === 'instance' && b.dataset.open === S.instanceId));
  document.querySelectorAll('[data-nav]').forEach((b) => {
    const page = S.page === 'instance' ? 'library' : S.page;
    b.classList.toggle('active', b.dataset.nav === page);
  });
}

function setCrumbs(parts) {
  $('#crumbs').innerHTML = parts
    .map((p, i) => (i < parts.length - 1 ? `<span class="dim" data-nav="${p.nav}">${esc(p.label)}</span><span class="dim">›</span>` : `<span>${esc(p.label)}</span>`))
    .join('');
}

function navigate(page, extra = {}) {
  Object.assign(S, { page }, extra);
  $('#scroller').scrollTop = 0;
  render(true);
}

function render(animate = false) {
  setNavActive();
  const content = $('#content');
  if (animate) {
    content.style.animation = 'none';
    void content.offsetWidth;
    content.style.animation = '';
  }
  ({ home: renderHome, library: renderLibrary, discover: renderDiscover, instance: renderInstance, settings: renderSettings })[S.page]();
  renderActivity();
}

// Top-right pill showing anything that is downloading.
function renderActivity() {
  const entry = Object.entries(S.activity).find(([, a]) => a.state === 'installing');
  const el = $('#activity');
  if (!entry) return (el.innerHTML = '');
  const [id, a] = entry;
  const pct = a.total ? Math.round((a.done / a.total) * 100) : null;
  el.innerHTML = `<div class="activity-pill" data-open="${esc(id)}">
    <div class="spinner"></div><span>${esc(a.stage || 'Preparing')}${pct != null ? ` · ${pct}%` : ''}</span>
    <div class="bar ${pct == null ? 'indeterminate' : ''}"><div style="width:${pct ?? 0}%"></div></div></div>`;
}

// ---------------------------------------------------------------- play
function playFab(inst) {
  const a = S.activity[inst.id];
  if (isBusy(inst.id)) {
    const pct = a?.total ? `${Math.round((a.done / a.total) * 100)}%` : '<div class="spinner"></div>';
    return `<button class="play-fab busy show" data-progress-for="${esc(inst.id)}" title="${esc(a?.stage || '')}">${pct}</button>`;
  }
  if (isRunning(inst.id)) return `<button class="play-fab stop show" data-stop="${esc(inst.id)}" title="Stop">${icon('stop')}</button>`;
  return `<button class="play-fab" data-play="${esc(inst.id)}" title="Play">${icon('play')}</button>`;
}

function playButton(inst, big = true) {
  const cls = big ? 'btn big' : 'btn';
  if (isRunning(inst.id)) return `<button class="${cls} danger" data-stop="${esc(inst.id)}">${icon('stop')} Stop</button>`;
  if (isBusy(inst.id)) return `<button class="${cls} primary" disabled><div class="spinner"></div> Installing…</button>`;
  return `<button class="${cls} primary" data-play="${esc(inst.id)}">${icon('play')} Play</button>`;
}

async function play(id, options) {
  if (!currentAccount()) {
    toast('Add an account first, then press Play again.');
    return openAddAccount();
  }
  S.activity[id] = { state: 'installing', stage: 'Preparing', done: 0, total: 0 };
  render();
  await safe(() => cloud.launch(id, options));
}

function instCard(inst) {
  return `<div class="card inst-card" data-open="${esc(inst.id)}">
    <div class="banner">${sceneImg(inst.id)}</div>
    ${isRunning(inst.id) ? '<div class="corner"><span class="tag running dark"><span class="dot"></span>Running</span></div>' : ''}
    ${playFab(inst)}
    <div class="body">${blockIcon(inst)}
      <div class="meta"><div class="name">${esc(inst.name)}</div><div class="small">${loaderText(inst)} · ${esc(playedText(inst))}</div></div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- home
async function renderHome() {
  setCrumbs([{ label: 'Home' }]);
  const acct = currentAccount();
  const recent = S.instances[0];
  const hero = recent
    ? `<div class="hero">${sceneImg(recent.id, 'bg')}
        <div class="inner">
          <div class="eyebrow">${recent.lastPlayed ? 'Continue playing' : 'Ready to play'}</div>
          <h1>${esc(recent.name)}</h1>
          <div class="tags">${loaderTag(recent)}<span class="tag dark">${icon('clock')} ${playTime(recent.playTimeSeconds)} played</span>
            ${isRunning(recent.id) ? '<span class="tag running dark"><span class="dot"></span>Running</span>' : ''}</div>
          <div class="actions">${playButton(recent)}<button class="btn big glass" data-open="${esc(recent.id)}">View instance</button></div>
        </div></div>`
    : `<div class="hero">${sceneImg('cloudclient-welcome', 'bg')}
        <div class="inner">
          <div class="eyebrow">Welcome${acct ? `, ${esc(acct.name)}` : ''}</div>
          <h1>Your Minecraft, your way.</h1>
          <p class="sub">${acct ? 'Create an instance to pick a version, add mods, and play.' : 'Sign in with Microsoft or pick a player name to start playing.'}</p>
          <div class="actions">
            ${acct ? `<button class="btn big primary" data-action="new-instance">${icon('plus')} Create instance</button>` : `<button class="btn big primary" data-action="add-account">${icon('user')} Add account</button>`}
            <button class="btn big glass" data-nav="discover">${icon('compass')} Discover mods</button>
          </div>
        </div></div>`;

  $('#content').innerHTML = `
    <div class="home-top">${hero}${characterCard(acct)}</div>
    <div class="section-head"><div><h2>Servers</h2><p class="sub">Partner servers and your favourites. Press Play to jump straight in.</p></div>
      <button class="link" data-action="add-server">${icon('plus')} Add server</button></div>
    <div class="server-list" id="home-servers">${S.servers ? serverListHtml() : '<div class="skeleton" style="height:84px"></div>'.repeat(2)}</div>
    ${
      S.instances.length
        ? `<div class="section-head"><div><h2>Your instances</h2><p class="sub">${S.instances.length} installed</p></div><button class="link" data-nav="library">View library ›</button></div>
           <div class="row-scroll">${S.instances.slice(0, 8).map(instCard).join('')}
             <div class="card inst-card new-card" data-action="new-instance"><div>${icon('plus')}<div style="font-weight:650">New instance</div></div></div></div>`
        : ''
    }
    <div class="section-head"><div><h2>Popular on Modrinth</h2><p class="sub">The most downloaded Fabric mods</p></div><button class="link" data-nav="discover">Browse all ›</button></div>
    <div class="mod-tiles" id="home-mods">${'<div class="skeleton" style="height:82px"></div>'.repeat(6)}</div>`;

  mountCharacter($('#char-model'), acct);
  loadServers();
  const res = await cloud.searchProjects({ query: '', projectType: 'mod', sort: 'downloads' }).catch(() => null);
  const box = $('#home-mods');
  if (!box || S.page !== 'home') return;
  box.innerHTML = res
    ? res.hits
        .slice(0, 9)
        .map(
          (p) => `<div class="card mod-tile" data-project="${esc(p.slug || p.project_id)}">
            <img class="icon" src="${esc(p.icon_url || '')}" alt="">
            <div style="min-width:0"><div class="title">${esc(p.title)}</div><div class="desc">${esc(p.description)}</div>
            <div class="dl">${icon('download')} ${compact(p.downloads)}</div></div></div>`,
        )
        .join('')
    : '<div class="sub">Couldn’t reach Modrinth. Check your internet connection.</div>';
}


// ---------------------------------------------------------------- character & skins
const skinOf = (acct) => acct?.skinUrl || Pixels.skin(acct?.name || 'Steve');
const SKIN_EDIT_URL = 'https://www.minecraft.net/msaprofile/mygames/editskin';

function characterCard(acct) {
  const kind = !acct ? '' : acct.type === 'microsoft' ? 'Microsoft account' : acct.skin ? `Offline · skin from ${esc(acct.skin.source)}` : 'Offline · default look';
  const button = !acct
    ? `<button class="btn primary" data-action="add-account">${icon('user')} Add account</button>`
    : acct.type === 'microsoft'
      ? `<button class="btn" data-href="${SKIN_EDIT_URL}">${icon('external')} Change skin on minecraft.net</button>`
      : `<button class="btn primary" data-action="edit-skin">${icon('palette')} Customize skin</button>`;
  return `<div class="card char-card">
    <div class="char-head"><div class="eyebrow">Your character</div><div class="char-name">${acct ? esc(acct.name) : 'No player yet'}</div><div class="sub">${kind}</div></div>
    <div class="char-stage" id="char-model" title="Drag to turn"></div>
    ${button}
  </div>`;
}

/** Draw a spinning 3D player into `el`. */
async function mountCharacter(el, acct, scale = 6) {
  if (!el) return;
  const url = skinOf(acct);
  const legacy = await SkinModel.isLegacy(url);
  if (!el.isConnected) return;
  el.innerHTML = SkinModel.html(url, { slim: acct?.skinModel === 'slim', legacy, scale });
  SkinModel.mount(el.firstElementChild);
}

function refreshAvatar() {
  const acct = currentAccount();
  const btn = $('.avatar-btn');
  if (btn) btn.innerHTML = avatar(acct, 42);
}

async function openSkinEditor() {
  const acct = currentAccount();
  if (!acct) return openAddAccount();
  if (acct.type === 'microsoft') return cloud.openExternal(SKIN_EDIT_URL);
  const settings = (await safe(() => cloud.getSettings())) || {};
  let model = acct.skinModel || 'classic';

  openModal(
    `<div class="head"><h2>${icon('palette')} Customize skin</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="skin-editor">
       <div class="skin-preview"><div id="se-model"></div><div class="sub" id="se-source"></div></div>
       <div class="form" style="gap:18px;padding:0">
         <div class="field"><label>Upload a skin</label>
           <button class="btn" id="se-upload" style="width:100%">${icon('upload')} Choose a PNG file…</button>
           <div class="hint">A 64×64 Minecraft skin, like the ones from NameMC or The Skindex.</div></div>
         <div class="field"><label>Copy a player's skin</label>
           <div class="row" style="gap:8px"><input class="input" id="se-player" maxlength="16" placeholder="Player name, e.g. Dream" style="flex:1">
             <button class="btn" id="se-copy">${icon('download')} Use</button></div></div>
         <div class="field"><label>Arm style</label>
           <div class="seg" id="se-model-seg"><button data-m="classic">Classic (4px)</button><button data-m="slim">Slim (3px)</button></div></div>
         <div class="field"><div class="row" style="justify-content:space-between;gap:16px">
           <div><label style="margin:0">Show it in-game</label>
             <div class="hint">On Fabric instances, CloudClient adds the CustomSkinLoader mod so you see your skin in the game. Other players only see it if they use the same mod.</div></div>
           <button class="switch ${settings.inGameSkins !== false ? 'on' : ''}" id="se-ingame" title="Show skin in-game"></button></div></div>
         <div class="error-text" id="se-err"></div>
       </div>
     </div>
     <div class="foot"><button class="btn danger" id="se-reset">${icon('refresh')} Reset to default</button><div class="grow"></div><button class="btn primary" data-action="close-modal">Done</button></div>`,
    (m) => {
      const err = (e) => ($('#se-err', m).textContent = e ? cleanError(e) : '');
      const update = () => {
        const a = currentAccount();
        model = a.skinModel || model;
        $('#se-source', m).textContent = a.skin ? `Skin from ${a.skin.source}` : 'Default look (made from your name)';
        $('#se-reset', m).disabled = !a.skin;
        m.querySelectorAll('#se-model-seg button').forEach((b) => b.classList.toggle('active', b.dataset.m === model));
        mountCharacter($('#se-model', m), a, 8);
        refreshAvatar();
        if (S.page === 'home') {
          const card = $('.char-card');
          if (card) card.outerHTML = characterCard(a);
          mountCharacter($('#char-model'), a);
        }
      };
      const run = async (btn, fn) => {
        err();
        const old = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div>';
        try {
          const res = await fn();
          if (res) S.accounts = res;
          update();
          return !!res;
        } catch (e) {
          err(e);
        } finally {
          btn.disabled = false;
          btn.innerHTML = old;
        }
      };
      $('#se-upload', m).onclick = (e) => run(e.currentTarget, () => cloud.pickSkinFile(acct.id, model));
      const copy = async () => {
        const name = $('#se-player', m).value.trim();
        if (!name) return $('#se-player', m).focus();
        if (await run($('#se-copy', m), () => cloud.setSkinFromUsername(acct.id, name))) toast(`Now wearing ${name}'s skin`, 'success');
      };
      $('#se-copy', m).onclick = copy;
      $('#se-player', m).addEventListener('keydown', (e) => e.key === 'Enter' && copy());
      $('#se-model-seg', m).onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        model = b.dataset.m;
        if (currentAccount().skin) run(b, () => cloud.setSkinModel(acct.id, model));
        else update();
      };
      $('#se-ingame', m).onclick = async (e) => {
        const on = e.currentTarget.classList.toggle('on');
        await safe(() => cloud.setSettings({ inGameSkins: on }));
      };
      $('#se-reset', m).onclick = (e) => run(e.currentTarget, () => cloud.resetSkin(acct.id));
      update();
    },
  );
}

// ---------------------------------------------------------------- servers
const allServers = () => (S.servers ? [...S.servers.partners, ...S.servers.mine.filter((s) => !S.servers.partners.some((p) => p.address.toLowerCase() === s.address.toLowerCase()))] : []);
const findServer = (address) => allServers().find((s) => s.address === address);

async function loadServers() {
  const res = await safe(() => cloud.listServers());
  if (res) S.servers = res;
  renderServers();
  pingAll();
}

function pingAll(force = false) {
  for (const s of allServers()) {
    const p = S.pings[s.address];
    if (!force && p && (p.pending || Date.now() - p.at < 60_000)) continue;
    S.pings[s.address] = { ...p, pending: true };
    cloud
      .pingServer(s.address)
      .then((result) => (S.pings[s.address] = { at: Date.now(), result }))
      .catch((e) => (S.pings[s.address] = { at: Date.now(), error: cleanError(e) }))
      .finally(() => renderServers());
  }
}

function renderServers() {
  const box = $('#home-servers');
  if (box && S.servers) box.innerHTML = serverListHtml();
}

function serverCard(s) {
  const p = S.pings[s.address];
  const r = p?.result;
  const online = r?.online !== false && r;
  const status = !p || (p.pending && !r && !p.error)
    ? '<span class="srv-status"><div class="spinner"></div> Checking…</span>'
    : online
      ? `<span class="srv-status on"><span class="dot"></span>${compact(r.players?.online ?? 0)} / ${compact(r.players?.max ?? 0)} online</span><span class="srv-ping">${r.ping} ms</span>`
      : '<span class="srv-status off"><span class="dot"></span>Offline</span>';
  const fav = r?.favicon ? `<img class="pixel" src="${esc(r.favicon)}" alt="">` : `<img class="pixel" src="${Pixels.block(s.address)}" alt="">`;
  const motd = r?.motd ? esc(r.motd.split('\n').map((l) => l.trim()).filter(Boolean).join(' · ')) : esc(s.description || s.address);
  return `<div class="card server-card ${s.partner ? 'partner' : ''}">
    <div class="srv-icon">${fav}</div>
    <div class="srv-meta">
      <div class="srv-name">${esc(s.name)}${s.partner ? `<span class="tag partner-tag">${icon('sparkle')} Partner</span>` : ''}</div>
      <div class="srv-motd">${motd}</div>
      <div class="srv-line">${status}${r?.version ? `<span class="srv-version">${esc(r.version)}</span>` : ''}</div>
    </div>
    <button class="btn primary" data-join="${esc(s.address)}">${icon('play')} Play</button>
    <button class="btn icon ghost" data-menu="server" data-address="${esc(s.address)}" title="More">${icon('more')}</button>
  </div>`;
}

function serverListHtml() {
  const list = allServers();
  if (!list.length) {
    return `<div class="card server-empty">${icon('globe')}<div><div style="font-weight:650">No servers yet</div>
      <div class="sub">Add the servers you play on and join them with one click.</div></div>
      <button class="btn" data-action="add-server">${icon('plus')} Add server</button></div>`;
  }
  return list.map(serverCard).join('');
}

function openAddServer() {
  openModal(
    `<div class="head"><h2>${icon('globe')} Add a server</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="form">
       <div class="field"><label>Address</label><input class="input" id="srv-addr" placeholder="play.example.net"></div>
       <div class="field"><label>Name <span class="sub" style="font-weight:400">(optional)</span></label><input class="input" id="srv-name" maxlength="40" placeholder="My server"></div>
       <div class="error-text" id="srv-err"></div>
     </div>
     <div class="foot"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" id="srv-save">${icon('plus')} Add server</button></div>`,
    (m) => {
      $('#srv-addr', m).focus();
      const save = async () => {
        try {
          S.servers = await cloud.addServer({ name: $('#srv-name', m).value, address: $('#srv-addr', m).value });
          closeModal();
          renderServers();
          pingAll();
          toast('Server added', 'success');
        } catch (e) {
          $('#srv-err', m).textContent = cleanError(e);
        }
      };
      $('#srv-save', m).onclick = save;
      m.querySelectorAll('input').forEach((i) => i.addEventListener('keydown', (e) => e.key === 'Enter' && save()));
    },
  );
}

/** Pick an instance and launch it straight into a server. */
function joinServer(address) {
  const server = findServer(address) || { name: address, address };
  if (!currentAccount()) {
    toast('Add an account first, then press Play again.');
    return openAddAccount();
  }
  if (!S.instances.length) {
    toast('Create an instance first, then press Play on the server.');
    return openNewInstance();
  }
  const version = S.pings[address]?.result?.version || '';
  const go = (id) => {
    closeModal();
    toast(`Starting ${getInst(id)?.name} and joining ${server.name}…`);
    play(id, { server: address });
  };
  if (S.instances.length === 1) return go(S.instances[0].id);
  // Put instances whose version appears in the server's version text first.
  const matches = (i) => {
    const mm = i.gameVersion.split('.').slice(0, 2).join('.').replace(/\./g, '\\.');
    return !!version && new RegExp(`(^|[^\\d.])${mm}(\\.\\d+)?(?![\\d])`).test(version);
  };
  const list = [...S.instances].sort((a, b) => matches(b) - matches(a));
  openModal(
    `<div class="head"><h2>Join ${esc(server.name)}</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="form" style="gap:8px">
       <div class="sub" style="margin-bottom:6px">${version ? `Server version: <b>${esc(version)}</b>.<br>` : ''}Which instance do you want to play with?</div>
       ${list
         .map(
           (i) => `<button class="choice" data-join-with="${esc(i.id)}">${blockIcon(i, 44)}
             <div><div class="title">${esc(i.name)}</div><div class="sub">${loaderText(i)}${matches(i) ? ' · <span style="color:var(--green)">Matches the server</span>' : ''}</div></div>
             <span class="arrow">${icon('play')}</span></button>`,
         )
         .join('')}
     </div>`,
    (m) => m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-join-with]');
      if (b) go(b.dataset.joinWith);
    }),
  );
}

// ---------------------------------------------------------------- library
function renderLibrary() {
  setCrumbs([{ label: 'Library' }]);
  $('#content').innerHTML = `
    <h1>Library</h1>
    <p class="sub">${S.instances.length} instance${S.instances.length === 1 ? '' : 's'}</p>
    <div class="toolbar">
      <div class="search">${icon('search')}<input class="input" id="lib-search" placeholder="Search instances" value="${esc(S.libraryQuery)}"></div>
      <div class="chips">
        ${['all', 'vanilla', 'fabric'].map((f) => `<button class="chip ${S.libraryFilter === f ? 'active' : ''}" data-filter="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}
      </div>
      <button class="btn primary" data-action="new-instance">${icon('plus')} New instance</button>
    </div>
    <div id="lib-grid"></div>`;
  renderLibraryGrid();
  $('#lib-search').addEventListener('input', (e) => {
    S.libraryQuery = e.target.value;
    renderLibraryGrid();
  });
}

function renderLibraryGrid() {
  const q = S.libraryQuery.toLowerCase();
  const list = S.instances.filter((i) => (S.libraryFilter === 'all' || i.loader === S.libraryFilter) && i.name.toLowerCase().includes(q));
  if (!S.instances.length) {
    $('#lib-grid').innerHTML = `<div class="card empty-state"><img class="pixel" src="${Pixels.block('empty-library', 'meadow')}" alt="">
      <h2>No instances yet</h2><p class="sub">An instance is a separate Minecraft install with its own version, mods and worlds.</p>
      <button class="btn primary" data-action="new-instance">${icon('plus')} Create your first instance</button></div>`;
    return;
  }
  $('#lib-grid').innerHTML = list.length
    ? `<div class="grid">${list.map(instCard).join('')}</div>`
    : `<div class="card empty-state">${icon('search')}<h2>Nothing matches</h2><p class="sub">Try a different search or filter.</p></div>`;
}

// ---------------------------------------------------------------- instance page
const TYPE_META = {
  mod: { label: 'Mods', one: 'Mod', icon: 'box' },
  resourcepack: { label: 'Resource Packs', one: 'Resource pack', icon: 'image' },
  shader: { label: 'Shaders', one: 'Shader', icon: 'sun' },
};
const CONTENT_SORTS = [['name', 'Name (A–Z)'], ['name-desc', 'Name (Z–A)'], ['updates', 'Updates first'], ['type', 'Type']];

function freshContentState(instanceId) {
  return { instanceId, items: [], loaded: false, checking: false, offline: false, query: '', filter: 'all', sort: 'name', selected: new Set(), busy: new Set() };
}

async function renderInstance() {
  const inst = getInst(S.instanceId);
  if (!inst) return navigate('library');
  setCrumbs([{ label: 'Library', nav: 'library' }, { label: inst.name }]);
  if (S.content?.instanceId !== inst.id) S.content = freshContentState(inst.id);
  const running = isRunning(inst.id);
  const tabs = [
    ['content', 'Content', 'box'],
    ['files', 'Files', 'folder'],
    ['worlds', 'Worlds', 'globe'],
    ['logs', 'Logs', 'terminal'],
  ];

  $('#content').innerHTML = `
    <div class="inst-banner">${sceneImg(inst.id)}</div>
    <div class="inst-head">
      ${blockIcon(inst)}
      <div class="info">
        <h1>${esc(inst.name)}</h1>
        <div class="meta-line">
          <span>${icon('tag')} ${loaderText(inst)}</span><i></i>
          <span>${icon('timer')} ${playTime(inst.playTimeSeconds)}</span><i></i>
          <span>${icon('clock')} ${esc(inst.lastPlayed ? `Last played ${timeAgo(inst.lastPlayed).toLowerCase()}` : 'Never played')}</span>
          ${running ? '<i></i><span class="tag running"><span class="dot"></span>Running</span>' : ''}
        </div>
      </div>
      <div class="actions">
        ${playButton(inst)}
        <button class="btn icon round ${S.instanceTab === 'options' ? 'active' : ''}" data-tab="options" title="Instance settings">${icon('gear')}</button>
        <button class="btn icon round ghost" data-menu="instance" title="More">${icon('more')}</button>
      </div>
    </div>
    <div class="card progress" id="inst-progress" hidden></div>
    <div class="tabs">
      ${tabs.map(([id, label, ic]) => `<button class="tab ${S.instanceTab === id ? 'active' : ''}" data-tab="${id}">${icon(ic)} ${label}</button>`).join('')}
    </div>
    <div id="tab-body"></div>`;
  updateInstanceProgress();

  const tab = { content: renderContentTab, files: renderFilesTab, worlds: renderWorldsTab, logs: renderLogsTab, options: renderOptionsTab }[S.instanceTab] || renderContentTab;
  return tab(inst);
}

function updateInstanceProgress() {
  const box = $('#inst-progress');
  if (!box) return;
  const a = S.activity[S.instanceId];
  if (!isBusy(S.instanceId)) return (box.hidden = true);
  box.hidden = false;
  const pct = a.total ? Math.round((a.done / a.total) * 100) : null;
  box.innerHTML = `<div class="label"><b>${esc(a.stage || 'Preparing')}</b><span>${a.total ? `${a.done.toLocaleString()} / ${a.total.toLocaleString()} files · ${pct}%` : ''}</span></div>
    <div class="bar ${pct == null ? 'indeterminate' : ''}"><div style="width:${pct ?? 0}%"></div></div>`;
}

// ----- Content tab
async function loadContent({ checkUpdates = false } = {}) {
  const c = S.content;
  const id = c.instanceId;
  const res = await safe(() => cloud.listContent(id, { checkUpdates: false }));
  if (S.content !== c || !res) return;
  Object.assign(c, { items: res.items, offline: res.offline, loaded: true });
  c.selected = new Set([...c.selected].filter((sid) => res.items.some((i) => i.id === sid)));
  renderContentBody();
  if (!checkUpdates || res.offline) return;
  c.checking = true;
  renderContentToolbar();
  const withUpdates = await cloud.listContent(id, { checkUpdates: true }).catch(() => null);
  if (S.content !== c) return;
  c.checking = false;
  if (withUpdates) c.items = withUpdates.items;
  c.updatesChecked = true;
  renderContentBody();
}

function renderContentTab(inst) {
  const c = S.content;
  $('#tab-body').innerHTML = `
    <div class="content-tab" id="drop-zone">
      <div class="content-top">
        <div class="search">${icon('search')}<input class="input" id="content-q" placeholder="Search ${c.items.length || ''} projects…" value="${esc(c.query)}"></div>
        <button class="btn" data-action="upload">${icon('upload')} Upload files</button>
        <button class="btn primary" data-browse="${esc(inst.id)}">${icon('compass')} Browse content</button>
      </div>
      <div class="content-toolbar" id="content-toolbar"></div>
      <div id="content-body"></div>
      <div class="drop-overlay">${icon('upload')}<div>Drop mods, resource packs or shaders</div></div>
    </div>`;
  $('#content-q').addEventListener('input', (e) => {
    c.query = e.target.value;
    renderContentBody();
  });
  setupDropZone(inst.id);
  if (c.loaded) renderContentBody();
  else $('#content-body').innerHTML = '<div class="skeleton" style="height:360px"></div>';
  renderContentToolbar();
  loadContent({ checkUpdates: !c.updatesChecked });
}

function visibleContent() {
  const c = S.content;
  const q = c.query.toLowerCase();
  const list = c.items.filter(
    (i) => (c.filter === 'all' || i.type === c.filter) && (!q || i.title.toLowerCase().includes(q) || (i.author || '').toLowerCase().includes(q) || i.file.toLowerCase().includes(q)),
  );
  const byName = (a, b) => a.title.localeCompare(b.title);
  const sorters = {
    name: byName,
    'name-desc': (a, b) => -byName(a, b),
    updates: (a, b) => !!b.update - !!a.update || byName(a, b),
    type: (a, b) => a.type.localeCompare(b.type) || byName(a, b),
  };
  return list.sort(sorters[c.sort] || byName);
}

function renderContentToolbar() {
  const box = $('#content-toolbar');
  if (!box) return;
  const c = S.content;
  const types = Object.keys(TYPE_META).filter((t) => c.items.some((i) => i.type === t));
  const updateCount = c.items.filter((i) => i.update).length;

  if (c.selected.size) {
    box.innerHTML = `<div class="bulk-bar">
      <span><b>${c.selected.size}</b> selected</span>
      <button class="btn sm" data-bulk="enable">${icon('check')} Enable</button>
      <button class="btn sm" data-bulk="disable">${icon('pause')} Disable</button>
      ${c.items.some((i) => c.selected.has(i.id) && i.update) ? `<button class="btn sm" data-bulk="update">${icon('download')} Update</button>` : ''}
      <button class="btn sm danger" data-bulk="remove">${icon('trash')} Remove</button>
      <span class="grow"></span>
      <button class="link" data-bulk="clear">Clear selection</button>
    </div>`;
    return;
  }

  box.innerHTML = `
    <select class="input sort-select" id="content-sort">${CONTENT_SORTS.map(([v, l]) => `<option value="${v}" ${c.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <span class="vsep"></span>
    <div class="chips">
      <button class="chip ${c.filter === 'all' ? 'active' : ''}" data-cfilter="all">All</button>
      ${types.map((t) => `<button class="chip ${c.filter === t ? 'active' : ''}" data-cfilter="${t}">${TYPE_META[t].label}</button>`).join('')}
    </div>
    <span class="grow"></span>
    ${c.checking ? `<span class="muted-inline"><div class="spinner"></div> Checking for updates…</span>` : ''}
    ${updateCount && !c.checking ? `<button class="btn sm accent-text" data-action="update-all">${icon('download')} Update all <span class="pill">${updateCount}</span></button>` : ''}
    <button class="btn sm ghost" data-action="refresh-content" ${c.checking ? 'disabled' : ''}>${icon('refresh')} Refresh</button>`;
  $('#content-sort').addEventListener('change', (e) => {
    c.sort = e.target.value;
    renderContentBody();
  });
}

function renderContentBody() {
  const body = $('#content-body');
  if (!body) return;
  const c = S.content;
  const q = $('#content-q');
  if (q) q.placeholder = `Search ${c.items.length} project${c.items.length === 1 ? '' : 's'}…`;
  renderContentToolbar();
  const inst = getInst(c.instanceId);

  if (!c.items.length) {
    body.innerHTML = `<div class="card empty-state"><img class="pixel" src="${Pixels.block(c.instanceId)}" alt="">
      <h2>Nothing installed yet</h2>
      <p class="sub">${inst?.loader === 'vanilla' ? 'Vanilla instances can use resource packs. Create a Fabric instance for mods and shaders.' : 'Browse Modrinth for mods, resource packs and shaders, or drop files here.'}</p>
      <div class="row" style="justify-content:center;gap:10px;margin-top:20px">
        <button class="btn primary" data-browse="${esc(c.instanceId)}">${icon('compass')} Browse content</button>
        ${inst?.loader === 'fabric' ? `<button class="btn" data-action="boost">${icon('zap')} Boost FPS</button>` : ''}
        <button class="btn" data-action="upload">${icon('upload')} Upload files</button></div></div>`;
    return;
  }

  const list = visibleContent();
  const allSelected = list.length && list.every((i) => c.selected.has(i.id));
  body.innerHTML = `
    <div class="card ctable">
      <div class="ctable-head">
        <label class="cbox"><input type="checkbox" data-select-all ${allSelected ? 'checked' : ''}><span></span></label>
        <div>Project</div><div>Version</div><div class="right">Actions</div>
      </div>
      ${
        list.length
          ? list
              .map((i) => {
                const busy = c.busy.has(i.id);
                return `<div class="ctable-row ${i.enabled ? '' : 'disabled'} ${c.selected.has(i.id) ? 'selected' : ''}">
          <label class="cbox"><input type="checkbox" data-select="${esc(i.id)}" ${c.selected.has(i.id) ? 'checked' : ''}><span></span></label>
          <div class="proj">
            ${i.iconUrl ? `<img class="icon" src="${esc(i.iconUrl)}" alt="">` : `<div class="icon placeholder">${icon(TYPE_META[i.type].icon)}</div>`}
            <div class="meta">
              <div class="name" ${i.slug ? `data-modrinth="${esc(i.slug)}" data-mtype="${i.type}"` : ''}>${icon(TYPE_META[i.type].icon, 'type-ic')}<span>${esc(i.title)}</span></div>
              <div class="author">${
                i.author
                  ? `${i.authorAvatar ? `<img src="${esc(i.authorAvatar)}" alt="">` : ''}${esc(i.author)}`
                  : `<span class="faint">${i.projectId ? '' : 'Not on Modrinth'}</span>`
              }</div>
            </div>
          </div>
          <div class="ver">
            <div class="v">${esc(i.versionNumber || '—')}</div>
            <div class="f" title="${esc(i.file)}">${esc(i.file)}</div>
          </div>
          <div class="acts">
            ${
              busy
                ? '<div class="spinner"></div>'
                : i.update
                  ? `<button class="icon-btn update" data-update="${esc(i.id)}" title="Update to ${esc(i.update.versionNumber)}">${icon('download')}</button>`
                  : '<span class="icon-btn-spacer"></span>'
            }
            <button class="switch ${i.enabled ? 'on' : ''}" data-toggle="${esc(i.id)}" title="${i.enabled ? 'Disable' : 'Enable'}"></button>
            <button class="icon-btn" data-remove="${esc(i.id)}" title="Remove">${icon('trash')}</button>
            <button class="icon-btn" data-menu="content" data-item="${esc(i.id)}" title="More">${icon('more')}</button>
          </div>
        </div>`;
              })
              .join('')
          : `<div class="empty-state" style="padding:40px">${icon('search')}<h2>Nothing matches</h2></div>`
      }
    </div>
    ${c.offline ? `<p class="sub" style="margin-top:12px;font-size:12.5px">${icon('alert', 'inline-ic')} Couldn’t reach Modrinth, so some names and updates may be missing.</p>` : ''}`;
}

function setupDropZone(instanceId) {
  const zone = $('#drop-zone');
  if (!zone) return;
  let depth = 0;
  zone.addEventListener('dragenter', (e) => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    depth++;
    zone.classList.add('dragging');
  });
  zone.addEventListener('dragover', (e) => e.preventDefault());
  zone.addEventListener('dragleave', () => {
    if (--depth <= 0) zone.classList.remove('dragging'), (depth = 0);
  });
  zone.addEventListener('drop', async (e) => {
    e.preventDefault();
    depth = 0;
    zone.classList.remove('dragging');
    const paths = [...e.dataTransfer.files].map((f) => cloud.pathForFile(f)).filter(Boolean);
    if (paths.length) reportAdded(await safe(() => cloud.addContentFiles(instanceId, paths)));
  });
}

function reportAdded(res) {
  if (!res) return;
  if (res.added.length) toast(`Added ${res.added.length} file${res.added.length === 1 ? '' : 's'}`, 'success');
  if (res.skipped.length) toast(`Skipped ${res.skipped.join(', ')}: not a .jar or .zip`, 'error');
  S.content.updatesChecked = false;
  loadContent({ checkUpdates: true });
}

const boosting = new Set();
async function boostFps(id) {
  if (boosting.has(id)) return;
  boosting.add(id);
  toast('Installing FPS mods…');
  const res = await safe(() => cloud.boostInstance(id));
  boosting.delete(id);
  if (!res) return;
  const names = res.added.map((m) => m.title);
  if (names.length) toast(`FPS boost: added ${names.join(', ')}`, 'success');
  else toast(res.alreadyHad ? 'FPS boost is already installed.' : 'No FPS mods are out for this version yet.');
  if (res.unavailable.length) toast(`Not out for this version yet: ${res.unavailable.join(', ')}`);
  if (S.content?.instanceId === id) {
    S.content.updatesChecked = false;
    loadContent({ checkUpdates: true });
  }
}

async function contentAction(kind, ids) {
  const c = S.content;
  const id = c.instanceId;
  ids.forEach((x) => c.busy.add(x));
  renderContentBody();
  try {
    if (kind === 'enable' || kind === 'disable') await cloud.setContentEnabled(id, ids, kind === 'enable');
    if (kind === 'remove') {
      await cloud.removeContent(id, ids);
      toast(`Moved ${ids.length} file${ids.length === 1 ? '' : 's'} to the Trash`);
    }
    if (kind === 'update') {
      const n = await cloud.updateContent(id, ids);
      toast(`Updated ${n} project${n === 1 ? '' : 's'}`, 'success');
    }
  } catch (err) {
    toast(cleanError(err), 'error');
  }
  ids.forEach((x) => c.busy.delete(x));
  if (kind === 'remove' || kind === 'update') c.selected.clear();
  await loadContent();
}

// ----- Files tab
async function renderFilesTab(inst) {
  const rel = S.filesPath || '';
  const files = (await safe(() => cloud.listFiles(inst.id, rel))) || [];
  if (S.page !== 'instance' || S.instanceTab !== 'files') return;
  const parts = rel ? rel.split('/') : [];
  $('#tab-body').innerHTML = `
    <div class="row" style="justify-content:space-between;margin-bottom:14px">
      <div class="path-crumbs">
        <button class="link" data-fpath="">${esc(inst.name)}</button>
        ${parts.map((p, i) => `<span>›</span><button class="link" data-fpath="${esc(parts.slice(0, i + 1).join('/'))}">${esc(p)}</button>`).join('')}
      </div>
      <button class="btn sm" data-action="open-subfolder">${icon('folder')} Open in ${cloud.platform === 'darwin' ? 'Finder' : 'Explorer'}</button>
    </div>
    <div class="card file-list">
      ${
        files.length
          ? files
              .map(
                (f) => `<div class="file-row ${f.dir ? 'is-dir' : ''}" ${f.dir ? `data-fpath="${esc([...parts, f.name].join('/'))}"` : ''}>
            <span class="fi">${icon(f.dir ? 'folder' : fileIcon(f.name))}</span>
            <span class="fname">${esc(f.name)}</span>
            <span class="fmeta">${f.dir ? `${f.count} item${f.count === 1 ? '' : 's'}` : formatSize(f.size)}</span>
            <span class="fmeta">${esc(timeAgo(new Date(f.modified).toISOString()))}</span>
            <button class="icon-btn" data-showfile="${esc([...parts, f.name].join('/'))}" title="Show in folder">${icon('external')}</button>
          </div>`,
              )
              .join('')
          : `<div class="empty-state" style="padding:40px">${icon('folder')}<h2>Empty folder</h2></div>`
      }
    </div>`;
}

const fileIcon = (name) => (/\.(png|jpe?g|gif)$/i.test(name) ? 'image' : /\.(txt|log|json|toml|properties|cfg|ya?ml)$/i.test(name) ? 'file-text' : 'file');
function formatSize(bytes) {
  if (bytes == null) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) (bytes /= 1024), i++;
  return `${bytes < 10 && i ? bytes.toFixed(1) : Math.round(bytes)} ${units[i]}`;
}

// ----- Worlds tab
async function renderWorldsTab(inst) {
  $('#tab-body').innerHTML = '<div class="skeleton" style="height:240px"></div>';
  const worlds = (await safe(() => cloud.listWorlds(inst.id))) || [];
  if (S.page !== 'instance' || S.instanceTab !== 'worlds') return;
  $('#tab-body').innerHTML = worlds.length
    ? `<div class="world-list">${worlds
        .map(
          (w) => `<div class="card world">
            <img class="${w.icon ? '' : 'pixel'}" src="${w.icon || Pixels.scene(w.folder)}" alt="">
            <div class="meta">
              <div class="name">${esc(w.name)}</div>
              <div class="tags">
                <span class="tag ${w.mode === 'Hardcore' ? 'hardcore' : ''}">${esc(w.mode)}</span>
                ${w.version ? `<span class="tag">${esc(w.version)}</span>` : ''}
                <span class="tag">${formatSize(w.size)}</span>
              </div>
              <div class="small">${icon('clock')} Played ${esc(timeAgo(new Date(w.lastPlayed).toISOString()).toLowerCase())} · <span class="faint">${esc(w.folder)}</span></div>
            </div>
            <div class="acts">
              <button class="btn sm" data-world-open="${esc(w.folder)}">${icon('folder')} Open</button>
              <button class="icon-btn" data-world-delete="${esc(w.folder)}" data-world-name="${esc(w.name)}" title="Delete world">${icon('trash')}</button>
            </div>
          </div>`,
        )
        .join('')}</div>`
    : `<div class="card empty-state"><img class="pixel" src="${Pixels.block(`${inst.id}-worlds`, 'meadow')}" alt="">
        <h2>No worlds yet</h2><p class="sub">Worlds you create in singleplayer will show up here.</p>
        <div class="row" style="justify-content:center;margin-top:20px">${playButton(inst, false)}</div></div>`;
}

// ----- Logs tab
function logLineHtml(line) {
  const cls = line.startsWith('[CloudClient]') ? 'cc' : /\/(ERROR|FATAL)\]|Exception/.test(line) ? 'err' : /\/WARN\]|^WARNING/.test(line) ? 'warn' : '';
  return `<div class="${cls}">${esc(line)}</div>`;
}

async function renderLogsTab(inst) {
  S.logs[inst.id] = (await safe(() => cloud.getLogs(inst.id))) || [];
  if (S.page !== 'instance' || S.instanceTab !== 'logs') return;
  $('#tab-body').innerHTML = `
    <div class="row" style="margin-bottom:12px;justify-content:space-between"><span class="sub">Live output from the game</span>
      <button class="btn sm" data-action="copy-logs">${icon('copy')} Copy</button></div>
    <div class="card console" id="console">${S.logs[inst.id].length ? S.logs[inst.id].map(logLineHtml).join('') : '<span class="sub">Press Play to see the game log here.</span>'}</div>`;
  const c = $('#console');
  c.scrollTop = c.scrollHeight;
}

// ----- Options (gear)
function renderOptionsTab(inst) {
  $('#tab-body').innerHTML = `
    <div class="card form">
      <div class="field"><label>Name</label>
        <div class="row"><input class="input" id="inst-name" value="${esc(inst.name)}" maxlength="40"><button class="btn" data-action="rename">Save</button></div></div>
      <div class="field"><label>Version</label><div class="sub">${loaderText(inst)}${inst.loaderVersion ? ` · Fabric Loader ${esc(inst.loaderVersion)}` : ''}</div></div>
    </div>
    <div class="settings-section"><div class="ico" style="background:rgba(255,95,109,.12);color:var(--red)">${icon('trash')}</div><h2>Danger zone</h2></div>
    <div class="card form"><div class="row" style="justify-content:space-between">
      <div><div style="font-weight:650">Delete instance</div><div class="sub">Removes this instance’s worlds, mods and settings for good.</div></div>
      <button class="btn danger" data-action="delete-instance">${icon('trash')} Delete</button></div></div>`;
}

// ----- Little dropdown menus (⋮)
function openMenu(anchor, items) {
  closeMenu();
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.innerHTML = items
    .map((it, n) => (it === '-' ? '<div class="menu-sep"></div>' : `<button class="menu-item ${it.danger ? 'danger' : ''}" data-menu-item="${n}">${icon(it.icon)} ${esc(it.label)}</button>`))
    .join('');
  document.body.append(menu);
  const r = anchor.getBoundingClientRect();
  const left = Math.min(r.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 10);
  const below = r.bottom + 6 + menu.offsetHeight < window.innerHeight;
  menu.style.left = `${Math.max(10, left)}px`;
  menu.style.top = `${below ? r.bottom + 6 : r.top - menu.offsetHeight - 6}px`;
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-menu-item]');
    if (!b) return;
    e.stopPropagation();
    closeMenu();
    items[Number(b.dataset.menuItem)].run();
  });
}
const closeMenu = () => document.querySelector('.menu')?.remove();

// ---------------------------------------------------------------- discover
const PROJECT_TYPES = {
  mod: { label: 'Mods', icon: 'box', needs: 'fabric', blurb: 'Fabric mods' },
  resourcepack: { label: 'Resource Packs', icon: 'image', needs: null, blurb: 'resource packs' },
  shader: { label: 'Shaders', icon: 'sun', needs: 'fabric', blurb: 'shader packs (Iris is installed for you)' },
};
const CATEGORY_SETS = {
  mod: CATEGORIES,
  resourcepack: [
    ['vanilla-like', 'Vanilla-like', 'leaf'],
    ['realistic', 'Realistic', 'sun'],
    ['simplistic', 'Simplistic', 'layers'],
    ['themed', 'Themed', 'palette'],
    ['tweaks', 'Tweaks', 'wrench'],
    ['gui', 'GUI', 'grid'],
    ['16x', '16x', 'grid'],
    ['32x', '32x', 'grid'],
    ['64x', '64x', 'grid'],
  ],
  shader: [
    ['vanilla-like', 'Vanilla-like', 'leaf'],
    ['semi-realistic', 'Semi-realistic', 'sun'],
    ['realistic', 'Realistic', 'sun'],
    ['fantasy', 'Fantasy', 'sparkle'],
    ['cartoon', 'Cartoon', 'palette'],
    ['potato', 'Potato PCs', 'cpu'],
    ['low', 'Low-end', 'cpu'],
    ['high', 'High-end', 'zap'],
  ],
};

const discoverTargets = (type) => S.instances.filter((i) => !PROJECT_TYPES[type].needs || i.loader === PROJECT_TYPES[type].needs);

function renderDiscover() {
  setCrumbs([{ label: 'Discover' }]);
  const d = S.discover;
  const pt = PROJECT_TYPES[d.type];
  const targets = discoverTargets(d.type);
  if (d.target && !targets.some((i) => i.id === d.target)) d.target = null;
  if (!d.target && targets[0]) d.target = targets[0].id;

  $('#content').innerHTML = `
    <h1>Discover</h1>
    <p class="sub">Thousands of ${pt.blurb} from Modrinth, installed in one click.</p>
    <div class="tabs" style="margin-bottom:0">
      ${Object.entries(PROJECT_TYPES).map(([t, m]) => `<button class="tab ${d.type === t ? 'active' : ''}" data-ptype="${t}">${icon(m.icon)} ${m.label}</button>`).join('')}
    </div>
    <div class="discover">
      <aside class="filters">
        <div><h3>Install to</h3>
          <select class="input" id="discover-target">
            ${targets.length ? targets.map((i) => `<option value="${esc(i.id)}" ${i.id === d.target ? 'selected' : ''}>${esc(i.name)} · ${esc(i.gameVersion)}</option>`).join('') : `<option value="">No ${pt.needs ? 'Fabric ' : ''}instances</option>`}
          </select>
          ${targets.length ? '' : `<button class="link" style="margin-top:8px" data-action="new-instance">+ Create ${pt.needs ? 'a Fabric' : 'an'} instance</button>`}
        </div>
        <div><h3>Sort by</h3>
          <select class="input" id="discover-sort">${SORTS.map(([v, l]) => `<option value="${v}" ${d.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </div>
        <div><h3>Categories</h3>
          ${CATEGORY_SETS[d.type].map(([v, l, ic]) => `<button class="cat ${d.categories.has(v) ? 'active' : ''}" data-cat="${v}">${icon(ic)} ${l}</button>`).join('')}
        </div>
      </aside>
      <section>
        <div class="discover-bar">
          <div class="search">${icon('search')}<input class="input" id="discover-q" placeholder="Search ${pt.label.toLowerCase()}…" value="${esc(d.query)}"></div>
        </div>
        <div class="result-count" id="result-count"></div>
        <div id="results" class="results"></div>
        <div class="row" style="justify-content:center;margin-top:18px" id="more"></div>
      </section>
    </div>`;

  let t;
  $('#discover-q').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      d.query = e.target.value;
      searchDiscover(true);
    }, 300);
  });
  $('#discover-target').addEventListener('change', (e) => {
    d.target = e.target.value || null;
    searchDiscover(true);
  });
  $('#discover-sort').addEventListener('change', (e) => {
    d.sort = e.target.value;
    searchDiscover(true);
  });
  searchDiscover(true);
}

let searchToken = 0;
async function searchDiscover(reset) {
  const d = S.discover;
  if (reset) {
    d.offset = 0;
    d.hits = [];
  }
  const token = ++searchToken;
  d.loading = true;
  renderResults();
  const res = await safe(() =>
    cloud.searchProjects({ query: d.query, projectType: d.type, instanceId: d.target, offset: d.offset, categories: [...d.categories], sort: d.sort }),
  );
  if (token !== searchToken) return;
  d.loading = false;
  if (res) {
    d.hits = reset ? res.hits : d.hits.concat(res.hits);
    d.total = res.total_hits;
    d.offset = d.hits.length;
  }
  d.installed = new Set(d.target ? (await cloud.installedProjects(d.target).catch(() => [])) : []);
  renderResults();
}

function renderResults() {
  const box = $('#results');
  if (!box) return;
  const d = S.discover;
  const label = PROJECT_TYPES[d.type].label.toLowerCase();
  $('#result-count').textContent = d.hits.length ? `${d.total.toLocaleString()} ${label}${d.target ? ` for ${getInst(d.target)?.gameVersion}` : ''}` : '';
  if (!d.hits.length) {
    box.innerHTML = d.loading
      ? '<div class="skeleton" style="height:122px"></div>'.repeat(4)
      : `<div class="card empty-state">${icon('search')}<h2>Nothing found</h2><p class="sub">Try another search or fewer categories.</p></div>`;
    $('#more').innerHTML = '';
    return;
  }
  box.innerHTML = d.hits
    .map((p) => {
      const installed = d.installed.has(p.project_id);
      const installing = d.installing.has(p.project_id);
      return `<div class="card project">
        <img class="icon" src="${esc(p.icon_url || '')}" alt="">
        <div class="meta">
          <div><span class="title" data-modrinth="${esc(p.slug || p.project_id)}" data-mtype="${d.type}">${esc(p.title)}</span> <span class="author">by ${esc(p.author)}</span></div>
          <div class="desc">${esc(p.description)}</div>
          <div class="tags">${(p.display_categories || p.categories || []).filter((c) => !['fabric', 'forge', 'neoforge', 'quilt', 'iris', 'optifine', 'minecraft'].includes(c)).slice(0, 4).map((c) => `<span class="tag">${esc(c)}</span>`).join('')}</div>
        </div>
        <div class="side">
          <span class="stat">${icon('download')} <b>${compact(p.downloads)}</b></span>
          <span class="stat">${icon('heart')} <b>${compact(p.follows)}</b></span>
          ${
            installed
              ? `<button class="btn" disabled>${icon('check')} Installed</button>`
              : `<button class="btn primary" data-install="${esc(p.project_id)}" ${installing || !d.target ? 'disabled' : ''}>${installing ? '<div class="spinner"></div> Installing' : `${icon('download')} Install`}</button>`
          }
        </div>
      </div>`;
    })
    .join('');
  $('#more').innerHTML = d.hits.length < d.total ? `<button class="btn" data-action="more" ${d.loading ? 'disabled' : ''}>${d.loading ? 'Loading…' : 'Load more'}</button>` : '';
}

async function installFromDiscover(projectId) {
  const d = S.discover;
  if (!d.target) return toast('Create an instance first.');
  d.installing.add(projectId);
  renderResults();
  const added = await safe(() => cloud.installProject(d.target, projectId, d.type));
  d.installing.delete(projectId);
  if (added) {
    added.forEach((m) => d.installed.add(m.projectId));
    const extra = added.length > 1 ? ` (+${added.length - 1} required)` : '';
    toast(`Installed ${added[0]?.title || 'project'}${extra} to ${getInst(d.target)?.name}`, 'success');
    if (S.content?.instanceId === d.target) S.content.updatesChecked = false;
  }
  renderResults();
}

// ---------------------------------------------------------------- settings
async function renderSettings() {
  setCrumbs([{ label: 'Settings' }]);
  const s = await safe(() => cloud.getSettings());
  if (!s) return;
  $('#content').innerHTML = `
    <h1>Settings</h1>
    <p class="sub">These apply to every instance.</p>

    <div class="settings-section"><div class="ico">${icon('cpu')}</div><div><h2>Java & memory</h2></div></div>
    <div class="card form">
      <div class="field"><label>Maximum memory <span class="mem-value" id="mem-val">${(s.maxMemory / 1024).toFixed(1)} GB</span></label>
        <input type="range" class="range" id="max-mem" min="1024" max="16384" step="512" value="${s.maxMemory}">
        <div class="hint">4 GB is plenty for vanilla. Large modpacks may want 6–8 GB.</div></div>
      <div class="field"><label>Custom Java path</label>
        <input class="input" id="java-path" placeholder="Automatic (recommended)" value="${esc(s.javaPath)}">
        <div class="hint">Leave empty and CloudClient downloads the right Java for each Minecraft version.</div></div>
      <div class="field"><div class="row" style="justify-content:space-between;gap:16px">
        <div><label style="margin:0">Optimized Java settings</label>
          <div class="hint">Tunes Java's memory cleanup for games, which cuts down on lag spikes and stutter.</div></div>
        <button class="switch ${s.optimizeJava ? 'on' : ''}" id="opt-java" title="Optimized Java settings"></button></div></div>
    </div>

    <div class="row" style="margin-top:16px"><button class="btn primary" data-action="save-settings">${icon('check')} Save settings</button></div>

    <div class="settings-section"><div class="ico">${icon('disk')}</div><div><h2>Storage</h2></div></div>
    <div class="card form"><div class="row" style="justify-content:space-between">
      <div><div style="font-weight:650">Data folder</div><div class="sub">Game files, Java runtimes and instances live here.</div></div>
      <button class="btn" data-action="open-data">${icon('folder')} Open</button></div></div>

    <div class="settings-section"><div class="ico">${icon('info')}</div><div><h2>About</h2></div></div>
    <div class="card form"><div class="row" style="gap:16px">${LOGO.replace('class="logo"', 'style="width:52px;height:52px"')}
      <div><div style="font-weight:750;font-size:16px">CloudClient 0.1.0</div><div class="sub">Mods from Modrinth · Fabric by FabricMC. Not affiliated with Mojang or Microsoft.</div></div></div></div>`;
  $('#opt-java').onclick = (e) => (e.stopPropagation(), e.currentTarget.classList.toggle('on'));
  $('#max-mem').addEventListener('input', (e) => ($('#mem-val').textContent = `${(e.target.value / 1024).toFixed(1)} GB`));
}

// ---------------------------------------------------------------- modals
let modalCleanup = null;
function openModal(html, onMount, onClose) {
  closeModal();
  const root = $('#modal-root');
  root.innerHTML = `<div class="overlay"><div class="modal">${html}</div></div>`;
  const overlay = root.firstElementChild;
  overlay.addEventListener('mousedown', (e) => e.target === overlay && closeModal());
  modalCleanup = onClose || null;
  onMount?.(overlay.firstElementChild);
}
function closeModal() {
  modalCleanup?.();
  modalCleanup = null;
  $('#modal-root').innerHTML = '';
}

function openAddAccount() {
  closePopover();
  openModal(
    `<div class="banner">${sceneImg('add-account-banner')}</div>
     <div class="head" style="padding-top:0;margin-top:-14px;position:relative"><h2>Add a player</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="form" style="gap:10px">
       <button class="choice" data-action="ms-login">
         <div class="ico">${MS_LOGO}</div>
         <div><div class="title">Microsoft account</div><div class="sub">For players who own Minecraft. Your real skin and online servers.</div></div>
         <span class="arrow">${icon('chevron')}</span></button>
       <button class="choice" data-action="offline-account">
         <div class="ico"><img class="pixel" src="${Pixels.face('Steve')}" alt="" style="width:100%;height:100%"></div>
         <div><div class="title">Offline account</div><div class="sub">Any name. Singleplayer and offline-mode servers.</div></div>
         <span class="arrow">${icon('chevron')}</span></button>
     </div>`,
  );
}

async function openMicrosoftLogin() {
  let closed = false;
  openModal(
    `<div class="head"><h2>${MS_LOGO} Sign in with Microsoft</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="device-code" id="ms-body"><div class="waiting"><div class="spinner"></div> Getting a sign-in code…</div></div>
     <div class="foot"><button class="btn" data-action="add-account">Back</button></div>`,
    null,
    () => {
      closed = true;
      cloud.cancelMicrosoftLogin();
    },
  );
  const showError = (err) => {
    if (closed) return;
    $('#ms-body').innerHTML = `<p class="error-text" style="margin:8px 0 14px">${esc(cleanError(err))}</p>
      <button class="btn primary" data-action="ms-login">${icon('refresh')} Try again</button>`;
  };
  let code;
  try {
    code = await cloud.startMicrosoftLogin();
  } catch (err) {
    return showError(err);
  }
  if (closed) return cloud.cancelMicrosoftLogin();
  $('#ms-body').innerHTML = `
    <p class="sub">Go to <b>${esc(code.verificationUri.replace(/^https:\/\/(www\.)?/, ''))}</b> and enter this code:</p>
    <div class="code" id="ms-code">${esc(code.userCode)}</div>
    <div class="row" style="justify-content:center;gap:10px">
      <button class="btn" id="ms-copy">${icon('copy')} Copy code</button>
      <button class="btn primary" data-href="${esc(code.verificationUri)}">${icon('external')} Open sign-in page</button>
    </div>
    <div class="waiting"><div class="spinner"></div> Waiting for you to sign in…</div>`;
  $('#ms-copy').onclick = async () => {
    await navigator.clipboard.writeText(code.userCode);
    toast('Code copied', 'success');
  };
  try {
    const accounts = await cloud.finishMicrosoftLogin();
    if (closed) return;
    S.accounts = accounts;
    closeModal();
    renderShell();
    render();
    toast(`Signed in as ${currentAccount()?.name}`, 'success');
  } catch (err) {
    showError(err);
  }
}

function openOfflineAccount() {
  openModal(
    `<div class="banner">${sceneImg('add-account-banner')}</div>
     <div class="head" style="padding-top:0;margin-top:-14px;position:relative"><h2>Add a player</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="form">
       <div class="row" style="gap:16px"><div id="face-preview">${avatar({ name: 'Steve' }, 64)}</div>
         <div class="field" style="flex:1"><label>Username</label><input class="input" id="acct-name" maxlength="16" placeholder="Steve"></div></div>
       <div class="hint sub" style="font-size:12.5px">3–16 letters, numbers or _. Works in singleplayer and on servers with online-mode off.</div>
       <div class="error-text" id="acct-err"></div>
     </div>
     <div class="foot"><button class="btn" data-action="add-account">Back</button><button class="btn primary" id="acct-save">Add account</button></div>`,
    (m) => {
      const input = $('#acct-name', m);
      input.focus();
      input.addEventListener('input', () => ($('#face-preview', m).innerHTML = avatar({ name: input.value || 'Steve' }, 64)));
      const save = async () => {
        try {
          S.accounts = await cloud.addOfflineAccount(input.value);
          closeModal();
          renderShell();
          render();
          toast(`Playing as ${currentAccount().name}`, 'success');
        } catch (err) {
          $('#acct-err', m).textContent = cleanError(err);
        }
      };
      $('#acct-save', m).onclick = save;
      input.addEventListener('keydown', (e) => e.key === 'Enter' && save());
    },
  );
}

async function openNewInstance() {
  closePopover();
  const form = { name: '', version: null, loader: 'vanilla', snapshots: false };
  let versions = null;
  let fabricSet = null;
  const previewSeed = `preview-${Date.now()}`;

  openModal(
    `<div class="banner"><img id="ni-banner" src="${Pixels.scene(previewSeed)}" alt=""></div>
     <div class="head" style="padding-top:0;margin-top:-14px;position:relative"><h2>New instance</h2><button class="btn icon" data-action="close-modal">${icon('x')}</button></div>
     <div class="form">
       <div class="field"><label>Name</label><input class="input" id="ni-name" maxlength="40" placeholder="My world"></div>
       <div class="field"><label>Loader</label><div class="seg" id="ni-loader"><button data-l="vanilla" class="active">Vanilla</button><button data-l="fabric">Fabric</button></div>
         <div class="hint" id="ni-hint">Minecraft exactly as Mojang made it. Pick Fabric to boost FPS.</div>
         <label class="checkbox" id="ni-boost-row" style="margin-top:10px" hidden><input type="checkbox" id="ni-boost" checked> ${icon('zap', 'inline-ic')} Boost FPS: install Sodium, Lithium and other performance mods</label></div>
       <div class="field"><label>Game version</label><select class="input" id="ni-version"><option>Loading…</option></select>
         <label class="checkbox" style="margin-top:10px"><input type="checkbox" id="ni-snap"> Show snapshots</label></div>
       <div class="error-text" id="ni-err"></div>
     </div>
     <div class="foot"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" id="ni-create" disabled>${icon('plus')} Create</button></div>`,
    async (m) => {
      const select = $('#ni-version', m);
      const fill = () => {
        if (!versions) return;
        const list = versions.versions.filter(
          (v) => (form.snapshots ? ['release', 'snapshot'].includes(v.type) : v.type === 'release') && (form.loader !== 'fabric' || fabricSet?.has(v.id)),
        );
        if (!list.some((v) => v.id === form.version)) form.version = list[0]?.id || null;
        select.innerHTML = list.map((v) => `<option value="${esc(v.id)}" ${v.id === form.version ? 'selected' : ''}>${esc(v.id)}${v.id === versions.latest.release ? ' (latest)' : ''}</option>`).join('');
        $('#ni-create', m).disabled = !form.version;
      };
      $('#ni-name', m).focus();
      $('#ni-loader', m).onclick = async (e) => {
        const l = e.target.closest('button')?.dataset.l;
        if (!l) return;
        form.loader = l;
        m.querySelectorAll('#ni-loader button').forEach((b) => b.classList.toggle('active', b.dataset.l === l));
        $('#ni-hint', m).textContent = l === 'fabric' ? 'Lightweight mod loader. Add mods from the Discover page.' : 'Minecraft exactly as Mojang made it. Pick Fabric to boost FPS.';
        $('#ni-boost-row', m).hidden = l !== 'fabric';
        if (l === 'fabric' && !fabricSet) {
          select.innerHTML = '<option>Loading…</option>';
          fabricSet = new Set((await safe(() => cloud.fabricGameVersions())) || []);
        }
        fill();
      };
      select.onchange = () => (form.version = select.value);
      $('#ni-snap', m).onchange = (e) => {
        form.snapshots = e.target.checked;
        fill();
      };
      $('#ni-create', m).onclick = async () => {
        const btn = $('#ni-create', m);
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Creating…';
        try {
          const inst = await cloud.createInstance({ name: $('#ni-name', m).value, version: form.version, loader: form.loader });
          const boost = form.loader === 'fabric' && $('#ni-boost', m).checked;
          closeModal();
          await refreshInstances();
          renderShell();
          navigate('instance', { instanceId: inst.id, instanceTab: 'content' });
          toast(`Created ${inst.name}`, 'success');
          if (boost) boostFps(inst.id);
        } catch (err) {
          $('#ni-err', m).textContent = cleanError(err);
          btn.disabled = false;
          btn.innerHTML = `${icon('plus')} Create`;
        }
      };
      versions = await safe(() => cloud.listVersions());
      fill();
    },
  );
}

// ---------------------------------------------------------------- account popover
function closePopover() {
  document.querySelector('.popover')?.remove();
}

function toggleAccounts() {
  if (document.querySelector('.popover')) return closePopover();
  const el = document.createElement('div');
  el.className = 'popover';
  el.innerHTML = `<div class="title">Accounts</div>
    ${S.accounts.accounts
      .map(
        (a) => `<div class="acct" data-select-account="${esc(a.id)}">
          ${avatar(a, 36)}
          <div class="name">${esc(a.name)}<div class="kind">${a.type === 'microsoft' ? `${MS_LOGO.replace('class="ms-logo"', 'class="ms-logo" style="width:11px;height:11px;gap:1px"')} Microsoft` : 'Offline'}</div></div>
          ${a.id === S.accounts.selected ? icon('check', 'check') : ''}
          <button class="x" data-remove-account="${esc(a.id)}" title="Remove">${icon('logout')}</button>
        </div>`,
      )
      .join('')}
    <div class="divider"></div>
    <div class="acct" data-action="add-account"><div class="avatar" style="width:36px;height:36px;border-radius:10px">${icon('plus').replace('<svg', '<svg style="width:18px;height:18px"')}</div><div class="name">Add account</div></div>`;
  document.body.append(el);
}

// ---------------------------------------------------------------- clicks
document.addEventListener('change', (e) => {
  const c = S.content;
  if (!c) return;
  if (e.target.matches('[data-select]')) {
    e.target.checked ? c.selected.add(e.target.dataset.select) : c.selected.delete(e.target.dataset.select);
    renderContentBody();
  } else if (e.target.matches('[data-select-all]')) {
    const list = visibleContent();
    if (e.target.checked) list.forEach((i) => c.selected.add(i.id));
    else list.forEach((i) => c.selected.delete(i.id));
    renderContentBody();
  }
});

document.addEventListener('click', async (e) => {
  if (!e.target.closest('.menu')) closeMenu();
  if (!e.target.closest('.popover, .avatar-btn')) closePopover();
  if (e.target.closest('label.cbox')) return; // checkboxes are handled by 'change'
  const t = e.target.closest('button, [data-open], [data-nav], [data-project], [data-modrinth], [data-select-account], [data-action], [data-join], [data-href], [data-fpath]');
  if (!t) return;
  const ds = t.dataset;

  if (ds.play) return e.stopPropagation(), play(ds.play);
  if (ds.stop) return e.stopPropagation(), safe(() => cloud.kill(ds.stop));
  if (ds.progressFor) return e.stopPropagation(), navigate('instance', { instanceId: ds.progressFor, instanceTab: 'logs' });
  if (ds.href) return cloud.openExternal(ds.href);
  if (ds.nav) return navigate(ds.nav);
  if (ds.open) return navigate('instance', { instanceId: ds.open, instanceTab: S.instanceId === ds.open ? S.instanceTab : 'content', filesPath: '' });
  if (ds.tab) return (S.instanceTab = ds.tab), render();
  if (ds.filter) return (S.libraryFilter = ds.filter), renderLibrary();
  if (ds.ptype) {
    Object.assign(S.discover, { type: ds.ptype, categories: new Set(), query: '' });
    return render();
  }
  if (ds.cat) {
    S.discover.categories.has(ds.cat) ? S.discover.categories.delete(ds.cat) : S.discover.categories.add(ds.cat);
    t.classList.toggle('active');
    return searchDiscover(true);
  }
  if (ds.install) return installFromDiscover(ds.install);
  if (ds.browse) {
    const inst = getInst(ds.browse);
    const type = inst?.loader === 'vanilla' ? 'resourcepack' : S.discover.type;
    Object.assign(S.discover, { target: ds.browse, query: '', type, categories: new Set() });
    return navigate('discover');
  }
  if (ds.project) return cloud.openExternal(`https://modrinth.com/mod/${encodeURIComponent(ds.project)}`);
  if (ds.modrinth) return cloud.openExternal(`https://modrinth.com/${ds.mtype === 'resourcepack' ? 'resourcepack' : ds.mtype === 'shader' ? 'shader' : 'mod'}/${encodeURIComponent(ds.modrinth)}`);

  // Content table
  if (ds.cfilter) return (S.content.filter = ds.cfilter), renderContentBody();
  if (ds.toggle) {
    const item = S.content.items.find((i) => i.id === ds.toggle);
    return contentAction(item?.enabled ? 'disable' : 'enable', [ds.toggle]);
  }
  if (ds.update) return contentAction('update', [ds.update]);
  if (ds.remove) {
    const item = S.content.items.find((i) => i.id === ds.remove);
    if (!confirm(`Remove ${item?.title || 'this file'}? It will be moved to the Trash.`)) return;
    return contentAction('remove', [ds.remove]);
  }
  if (ds.bulk) {
    const ids = [...S.content.selected];
    if (ds.bulk === 'clear') return S.content.selected.clear(), renderContentBody();
    if (ds.bulk === 'remove' && !confirm(`Remove ${ids.length} selected file${ids.length === 1 ? '' : 's'}? They will be moved to the Trash.`)) return;
    return contentAction(ds.bulk, ds.bulk === 'update' ? ids.filter((x) => S.content.items.find((i) => i.id === x)?.update) : ids);
  }
  if (ds.menu === 'content') {
    e.stopPropagation();
    const item = S.content.items.find((i) => i.id === ds.item);
    if (!item) return;
    return openMenu(t, [
      ...(item.slug ? [{ label: 'View on Modrinth', icon: 'external', run: () => cloud.openExternal(`https://modrinth.com/${item.type}/${item.slug}`) }] : []),
      { label: `Show in ${cloud.platform === 'darwin' ? 'Finder' : 'folder'}`, icon: 'folder', run: () => cloud.showContentFile(S.content.instanceId, item.id) },
      { label: item.enabled ? 'Disable' : 'Enable', icon: item.enabled ? 'pause' : 'check', run: () => contentAction(item.enabled ? 'disable' : 'enable', [item.id]) },
      '-',
      { label: 'Remove', icon: 'trash', danger: true, run: () => confirm(`Remove ${item.title}? It will be moved to the Trash.`) && contentAction('remove', [item.id]) },
    ]);
  }
  if (ds.join) return joinServer(ds.join);
  if (ds.menu === 'server') {
    e.stopPropagation();
    const s = findServer(ds.address);
    if (!s) return;
    return openMenu(t, [
      { label: 'Copy address', icon: 'copy', run: async () => (await navigator.clipboard.writeText(s.address), toast('Address copied', 'success')) },
      { label: 'Refresh status', icon: 'refresh', run: () => (delete S.pings[s.address], renderServers(), pingAll()) },
      ...(s.partner
        ? []
        : ['-', { label: 'Remove server', icon: 'trash', danger: true, run: async () => {
            const res = await safe(() => cloud.removeServer(s.address));
            if (res) (S.servers = res), renderServers();
          } }]),
    ]);
  }
  if (ds.menu === 'instance') {
    e.stopPropagation();
    const inst = getInst(S.instanceId);
    return openMenu(t, [
      { label: `Open folder`, icon: 'folder', run: () => cloud.openInstanceFolder(inst.id) },
      ...(inst.loader === 'fabric' ? [{ label: 'Boost FPS', icon: 'zap', run: () => boostFps(inst.id) }] : []),
      { label: 'Instance settings', icon: 'gear', run: () => ((S.instanceTab = 'options'), render()) },
      '-',
      { label: 'Delete instance', icon: 'trash', danger: true, run: () => deleteInstanceFlow(inst) },
    ]);
  }

  // Files & worlds
  if (ds.fpath !== undefined) return (S.filesPath = ds.fpath), render();
  if (ds.showfile) return e.stopPropagation(), cloud.showFile(S.instanceId, ds.showfile);
  if (ds.worldOpen) return cloud.openWorldFolder(S.instanceId, ds.worldOpen);
  if (ds.worldDelete) {
    if (!confirm(`Delete the world "${ds.worldName}"? It will be moved to the Trash.`)) return;
    const ok = await safe(async () => (await cloud.deleteWorld(S.instanceId, ds.worldDelete), true));
    if (ok) toast(`Moved ${ds.worldName} to the Trash`);
    return render();
  }

  // Accounts
  if (ds.removeAccount) {
    e.stopPropagation();
    S.accounts = (await safe(() => cloud.removeAccount(ds.removeAccount))) || S.accounts;
    closePopover();
    renderShell();
    return render();
  }
  if (ds.selectAccount) {
    S.accounts = (await safe(() => cloud.selectAccount(ds.selectAccount))) || S.accounts;
    closePopover();
    renderShell();
    return render();
  }

  switch (ds.action) {
    case 'new-instance': return openNewInstance();
    case 'accounts': return S.accounts.accounts.length ? toggleAccounts() : openAddAccount();
    case 'add-account': return openAddAccount();
    case 'ms-login': return openMicrosoftLogin();
    case 'offline-account': return openOfflineAccount();
    case 'close-modal': return closeModal();
    case 'edit-skin': return openSkinEditor();
    case 'add-server': return openAddServer();
    case 'more': return searchDiscover(false);
    case 'open-folder': return cloud.openInstanceFolder(S.instanceId);
    case 'open-subfolder': return cloud.openSubfolder(S.instanceId, S.filesPath || '');
    case 'open-data': return cloud.openDataFolder();
    case 'boost': return boostFps(S.instanceId);
    case 'upload': return reportAdded(await safe(() => cloud.pickContentFiles(S.instanceId)));
    case 'refresh-content': return (S.content.updatesChecked = false), loadContent({ checkUpdates: true });
    case 'update-all': return contentAction('update', S.content.items.filter((i) => i.update).map((i) => i.id));
    case 'copy-logs':
      await navigator.clipboard.writeText((S.logs[S.instanceId] || []).join('\n'));
      return toast('Log copied', 'success');
    case 'rename': {
      const ok = await safe(() => cloud.renameInstance(S.instanceId, $('#inst-name').value));
      if (ok) await refreshInstances(), renderShell(), render(), toast('Saved', 'success');
      return;
    }
    case 'delete-instance': return deleteInstanceFlow(getInst(S.instanceId));
    case 'save-settings': {
      const saved = await safe(() => cloud.setSettings({ maxMemory: Number($('#max-mem').value), javaPath: $('#java-path').value.trim(), optimizeJava: $('#opt-java').classList.contains('on') }));
      if (saved) toast('Settings saved', 'success');
      return;
    }
  }
});

async function deleteInstanceFlow(inst) {
  if (!inst || !confirm(`Delete "${inst.name}"? Its worlds and mods will be removed for good.`)) return;
  const ok = await safe(async () => (await cloud.deleteInstance(inst.id), true));
  if (ok) {
    await refreshInstances();
    renderShell();
    navigate('library');
    toast(`Deleted ${inst.name}`);
  }
}

// Hide broken images (inline onerror is blocked by our CSP).
document.addEventListener('error', (e) => e.target.tagName === 'IMG' && (e.target.style.visibility = 'hidden'), true);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal(), closePopover(), closeMenu();
});

// ---------------------------------------------------------------- core events
let frame = 0;
cloud.onEvent(async (ev) => {
  const id = ev.instanceId;
  if (ev.type === 'progress') {
    S.activity[id] = { ...S.activity[id], state: 'installing', stage: ev.stage, done: ev.done, total: ev.total };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      renderActivity();
      updateInstanceProgress();
      document.querySelectorAll(`[data-progress-for="${CSS.escape(id)}"]`).forEach((b) => {
        b.innerHTML = ev.total ? `${Math.round((ev.done / ev.total) * 100)}%` : '<div class="spinner"></div>';
      });
    });
  } else if (ev.type === 'log') {
    (S.logs[id] ||= []).push(ev.line);
    const c = S.page === 'instance' && S.instanceId === id && S.instanceTab === 'logs' && $('#console');
    if (c) {
      const atBottom = c.scrollHeight - c.scrollTop - c.clientHeight < 40;
      if (c.querySelector('.sub')) c.innerHTML = '';
      c.insertAdjacentHTML('beforeend', logLineHtml(ev.line));
      if (atBottom) c.scrollTop = c.scrollHeight;
    }
  } else if (ev.type === 'state') {
    S.activity[id] = { state: ev.state };
    if (ev.state === 'error') toast(ev.message, 'error');
    if (ev.state === 'stopped' && ev.code && ev.code !== 143 && ev.code !== 130) {
      toast(`The game closed with an error (code ${ev.code}). Check the Logs tab.`, 'error');
    }
    if (ev.state !== 'installing') await refreshInstances();
    renderQuick();
    // Only pages that show running/installing state need redrawing.
    if (['home', 'library', 'instance'].includes(S.page)) {
      const scroll = $('#scroller').scrollTop;
      render();
      $('#scroller').scrollTop = scroll;
    } else renderActivity();
  }
});

// ---------------------------------------------------------------- boot
(async () => {
  S.accounts = (await safe(() => cloud.getAccounts())) || S.accounts;
  await refreshInstances();
  renderShell();
  render();
})();
