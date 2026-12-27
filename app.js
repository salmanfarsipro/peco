/* PECO Website House: public panel */
'use strict';
(() => {
  const P = window.PECO, h = P.h;
  const $ = s => document.querySelector(s);
  const KEY = 'peco:data', RECENT = 'peco:recent', PAGE = 48;
  const TABS = [
    { icon: 'tHome', label: 'হোম' },
    { icon: 'tContact', label: 'যোগাযোগ' },
    { icon: 'tAbout', label: 'কেন এই বাড়ি' },
    { icon: 'tPrivacy', label: 'গোপনীয়তা' },
  ];
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };

  let data = null, signature = '', season = P.SEASONS[P.bnDate().season], weather = null, city = '';
  let tab = 0, shown = 0, index = [], grid = null, tail = null, search = null, installPrompt = null;
  let today = P.dayLabel(), splashing = true, restored = false, queued = false;

  P.stabilize();
  history.scrollRestoration = 'manual';
  const saved = history.state || {};

  const pager = $('#pager');
  const pages = [...pager.children];
  const views = pages.map(p => p.firstElementChild);
  const nav = $('#tabs'), tabrow = $('.tabrow'), ind = $('.ind'), seasonBtn = $('#seasonBtn'), splash = $('#splash');
  const fx = window.PECOSeason($('#fx'), { ground: () => nav.getBoundingClientRect().top, surface: pager });

  $('#menuBtn').append(P.icon('menu'));
  $('#searchBtn').append(P.icon('search'));
  $('#menuBtn').addEventListener('click', openMenu);
  $('#searchBtn').addEventListener('click', () => openSearch(''));
  seasonBtn.addEventListener('click', openSeason);

  /* ---------- tabs: tap or swipe ---------- */
  const tabs = TABS.map((t, i) => h('button', {
    class: 'tab', type: 'button', role: 'tab', 'aria-label': t.label, title: t.label, 'aria-controls': pages[i].id,
    onclick: () => (i === tab ? pages[i].scrollTo({ top: 0, behavior: 'smooth' }) : goTab(i)),
  }, P.icon(t.icon)));
  tabrow.append(...tabs);

  function goTab(i, smooth = true) {
    pager.scrollTo({ left: i * pager.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    if (!smooth) paint();
  }
  function setTab(i, pop) {
    tab = i;
    tabs.forEach((b, n) => {
      b.classList.toggle('on', n === i);
      b.setAttribute('aria-selected', String(n === i));
      b.tabIndex = n === i ? 0 : -1;
    });
    if (pop) {
      tabs[i].firstElementChild.animate([
        { transform: 'none' },
        { transform: 'translateY(-5px) scale(1.16) rotate(-7deg)', offset: 0.4 },
        { transform: 'translateY(1px) scale(.95) rotate(3deg)', offset: 0.72 },
        { transform: 'none' },
      ], { duration: 480, easing: 'ease-out' });
    }
  }
  function paint() {
    queued = false;
    const p = pager.scrollLeft / (pager.clientWidth || 1);
    ind.style.transform = `translateX(${p * 100}%)`;
    views.forEach((v, i) => {
      const d = Math.min(1, Math.abs(i - p));
      v.style.opacity = d > 0.01 ? String(1 - d * 0.55) : '';
      v.style.transform = d > 0.01 ? `scale(${1 - d * 0.06})` : '';
    });
    const n = Math.round(p);
    if (n !== tab && n >= 0 && n < TABS.length) setTab(n, true);
  }
  pager.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  tabrow.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const n = (tab + d + TABS.length) % TABS.length;
    goTab(n);
    tabs[n].focus();
  });
  addEventListener('resize', () => goTab(tab, false));

  /* ---------- home ---------- */
  // a manually chosen season has no matching calendar date, so the date is shown only in step with the calendar
  const seasonLabel = () => (P.SEASONS[P.bnDate().season].key === season.key ? `${season.full}, ${P.dayLabel()}` : season.full);
  function card(s) {
    const door = h('span', { class: 'door', 'aria-hidden': 'true' }, (Array.from(s.name)[0] || '•').toUpperCase());
    if (s.icon) {
      const img = h('img', { alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
      img.addEventListener('load', () => door.classList.add('pic'));
      img.addEventListener('error', () => img.remove());
      img.src = s.icon;
      door.append(img);
    }
    const fresh = s.at && Date.now() - Date.parse(s.at) < 7 * 864e5;
    return h('a', { class: 'card', href: s.url, 'data-id': s.id, rel: 'noopener' },
      door,
      h('span', { class: 'name', text: s.name }),
      h('span', { class: 'addr', text: P.cardUrl(s.url), title: s.url }),
      fresh ? h('span', { class: 'badge', text: 'নতুন' }) : P.icon('chevron'));
  }
  const feed = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) grow(PAGE); }, { root: pages[0], rootMargin: '0px 0px 800px 0px' });
  function grow(n) {
    if (!grid || shown >= data.sites.length) return;
    grid.append(...data.sites.slice(shown, shown + n).map(card));
    shown = Math.min(data.sites.length, shown + n);
    feed.unobserve(tail);
    feed.observe(tail);
  }
  function renderHome() {
    const keep = Math.max(shown, PAGE);
    grid = h('div', { class: 'grid' });
    tail = h('div', { class: 'more' });
    P.clear(views[0]).append(
      h('div', { class: 'hero' },
        P.logo(),
        h('h1', { class: 'greet', text: data.site.greeting }),
        h('p', { class: 'sub', text: data.site.bn }),
        h('button', { class: 'pill', type: 'button', onclick: openSeason }, P.icon('s-' + season.key), h('span', { text: seasonLabel() }))),
      data.sites.length ? grid : h('p', { class: 'empty', text: 'এখনো কোনো ওয়েবসাইট যোগ হয়নি।' }),
      tail);
    feed.disconnect();
    shown = 0;
    grow(keep);
  }

  /* ---------- contact, about, privacy ---------- */
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard')))
      .then(() => P.toast('কপি হয়েছে'), () => P.toast('কপি করা গেল না', 'bad'));
  }
  function renderContact() {
    const o = data.owner;
    const rows = data.contacts.map(c => {
      const href = P.contactHref(c);
      if (!href) return null;
      const type = P.CONTACTS[c.type];
      return h('div', { class: 'crow' },
        h('a', { class: 'clink', href, rel: 'noopener' },
          h('span', { class: 'cico' }, P.icon(type.icon)),
          h('span', { class: 'ctext' }, h('b', { text: c.label || type.label }), h('small', { text: P.contactText(c) }))),
        h('button', { class: 'copy', type: 'button', 'aria-label': 'কপি করুন', onclick: () => copy(type.url ? href : P.contactText(c)) }, P.icon('copy')));
    }).filter(Boolean);
    let face = P.logo();
    if (o.photo) {
      face = h('img', { src: o.photo.startsWith('http') ? o.photo : `${o.photo}?v=${o.photoV}`, alt: o.name, width: 96, height: 104 });
      face.addEventListener('error', () => face.replaceWith(P.logo()));
    }
    P.clear(views[1]).append(
      h('div', { class: 'owner' }, face, h('h2', { text: o.name }), h('p', { text: o.title })),
      rows.length ? h('div', { class: 'contacts' }, rows) : h('p', { class: 'empty', text: 'যোগাযোগের তথ্য এখনো যোগ হয়নি।' }));
  }
  function renderAbout() {
    P.clear(views[2]).append(h('article', { class: 'poem' },
      P.logo(),
      h('h2', { text: data.about.title }),
      data.about.body.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => h('p', { text: x }))));
  }
  function renderPrivacy() {
    const doc = h('article', { class: 'doc' }, h('h2', { text: data.privacy.title }));
    let buffer = [];
    const flush = () => { if (buffer.length) doc.append(h('p', { text: buffer.join(' ') })); buffer = []; };
    for (const line of data.privacy.body.split('\n')) {
      const text = line.trim();
      if (text.startsWith('## ')) { flush(); doc.append(h('h3', { text: text.slice(3) })); }
      else if (!text) flush();
      else buffer.push(text);
    }
    flush();
    P.clear(views[3]).append(doc);
  }

  /* ---------- look: theme + season ---------- */
  function look() {
    const pal = P.applyTheme(data.theme, season);
    const level = () => P.intensity(season.key, data.season, weather);
    fx.set(season.key, level(), pal.dark);
    P.clear(seasonBtn).append(P.icon('s-' + season.key));
    seasonBtn.className = 's-' + season.key;
    seasonBtn.setAttribute('aria-label', 'এখনকার ঋতু: ' + season.full);
    if (city !== data.season.city) {
      city = data.season.city;
      weather = null;
      P.weather(city).then(w => { weather = w; if (w) fx.set(season.key, level(), pal.dark); });
    }
  }
  function render() {
    season = P.seasonOf(data.season);
    look();
    document.title = data.site.name;
    const tops = pages.map(p => p.scrollTop);
    renderHome();
    renderContact();
    renderAbout();
    renderPrivacy();
    index = P.index(data.sites);
    pages.forEach((p, i) => { p.scrollTop = tops[i]; });
    if (search) search.update();
  }

  function openSeason() {
    if (!data) return;
    const place = (P.CITIES[data.season.city] || P.CITIES.dhaka)[0];
    const n = v => P.bn(Math.round(v));
    P.sheet({
      title: 'এখনকার ঋতু',
      body: h('div', { class: 'sc' },
        P.icon('s-' + season.key),
        h('h3', { text: season.full }),
        h('p', { class: 'months', text: season.months }),
        h('p', { text: 'আজ ' + P.dateLabel() }),
        h('p', { class: 'line', text: season.line }),
        weather && h('p', { class: 'wx', text: `${place}: ${n(weather.min)}° থেকে ${n(weather.max)}°` + (weather.rain >= 0.5 ? `, বৃষ্টি ${n(weather.rain)} মিমি` : '') }),
        weather && h('small', null, 'আবহাওয়ার তথ্য: ', h('a', { href: 'https://open-meteo.com/', rel: 'noopener', text: 'Open-Meteo.com' }))),
    });
  }

  /* ---------- menu, install, share ---------- */
  const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  function install() {
    if (standalone()) return P.toast('অ্যাপটি ইনস্টল করা আছে');
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      return prompt.prompt();
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return P.sheet({
      title: 'অ্যাপ ইনস্টল',
      body: h('p', { class: 'note', text: ios ? 'Safari-র শেয়ার বোতামে চাপ দিয়ে “Add to Home Screen” বেছে নিন।' : 'Chrome-এর তিন-ডট মেনু থেকে “অ্যাপ ইনস্টল করুন” বা “হোম স্ক্রিনে যোগ করুন” চাপুন।' }),
    });
  }
  async function share() {
    const url = new URL('./', location.href).href;
    try {
      if (navigator.share) await navigator.share({ title: data.site.name, url });
      else { await navigator.clipboard.writeText(url); P.toast('লিঙ্ক কপি হয়েছে'); }
    } catch (e) {
      if (e.name !== 'AbortError') P.toast('শেয়ার করা গেল না', 'bad');
    }
  }
  function openMenu() {
    if (!data) return;
    const go = i => () => P.closeLayer().then(() => goTab(i));
    const act = fn => () => P.closeLayer().then(fn);
    const wrap = h('div', { class: 'drawer' },
      h('div', { class: 'scrim', onclick: () => P.closeLayer() }),
      h('nav', { class: 'side', 'aria-label': 'মেনু' },
        h('div', { class: 'side-head' }, P.logo(), h('div', null, h('b', { text: data.site.name }), h('small', { text: data.site.bn }))),
        TABS.map((t, i) => h('button', { class: 'side-item' + (i === tab ? ' on' : ''), type: 'button', onclick: go(i) }, P.icon(t.icon), t.label)),
        h('hr'),
        h('button', { class: 'side-item', type: 'button', onclick: act(install) }, P.icon('install'), 'অ্যাপ ইনস্টল করুন'),
        h('button', { class: 'side-item', type: 'button', onclick: act(share) }, P.icon('share'), 'শেয়ার করুন'),
        h('p', { class: 'side-foot', text: seasonLabel() })));
    document.body.append(wrap);
    wrap.getBoundingClientRect();
    wrap.classList.add('open');
    P.openLayer(() => { wrap.classList.remove('open'); setTimeout(() => wrap.remove(), 310); });
  }

  /* ---------- search ---------- */
  function highlight(el, name, query) {
    const low = name.toLowerCase();
    let at = -1, len = 0;
    for (const t of query.toLowerCase().split(/\s+/)) {
      if (t && (at = low.indexOf(t)) >= 0) { len = t.length; break; }
    }
    if (at < 0 || low.length !== name.length) { el.textContent = name; return; }
    P.add(P.clear(el), name.slice(0, at), h('mark', { text: name.slice(at, at + len) }), name.slice(at + len));
  }
  /* keyed re-order: new results rise from below, existing ones glide into place */
  function flow(list, sites, query) {
    const old = new Map([...list.children].map(el => [el.dataset.id, el]));
    const from = new Map([...old].map(([id, el]) => [id, el.getBoundingClientRect().top]));
    const nodes = sites.map(s => {
      const el = old.get(s.id) || card(s);
      el.getAnimations().forEach(a => a.cancel());
      highlight(el.querySelector('.name'), s.name, query);
      return el;
    });
    list.replaceChildren(...nodes);
    nodes.slice(0, 14).forEach((el, i) => {
      const was = from.get(el.dataset.id);
      if (was === undefined) {
        el.animate([{ transform: 'translateY(56px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 440, delay: i * 36, easing: 'cubic-bezier(.17,.86,.3,1.08)', fill: 'backwards' });
      } else {
        const dy = was - el.getBoundingClientRect().top;
        if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    });
  }
  function openSearch(query, adopt) {
    if (search || !data) return;
    const input = h('input', { type: 'search', placeholder: 'ওয়েবসাইটের নাম লিখুন', 'aria-label': 'ওয়েবসাইট খুঁজুন', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', value: query });
    const clearBtn = h('button', { class: 'wipe', type: 'button', 'aria-label': 'লেখা মুছুন', onclick: () => { input.value = ''; update(); input.focus(); } }, P.icon('close'));
    const title = h('p', { class: 'rtitle', 'aria-live': 'polite' });
    const list = h('div', { class: 'grid' });
    const sheet = h('div', { class: 'ssheet' }, h('div', null, title, list));
    const box = h('div', { class: 'search', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'খুঁজুন' },
      h('div', { class: 'sbar' },
        h('button', { class: 'circle', type: 'button', 'aria-label': 'ফিরে যান', onclick: () => P.closeLayer() }, P.icon('back')),
        h('label', { class: 'spill' }, P.icon('search'), input, clearBtn)),
      sheet);
    function update() {
      const q = input.value.trim();
      clearBtn.hidden = !input.value;
      let found, heading;
      if (q) {
        found = P.search(index, q);
        heading = !found.length ? `“${q}” নামে কিছু পাওয়া যায়নি` : found.length >= 40 ? 'সেরা ৪০টি ফলাফল' : `${P.bn(found.length)}টি পাওয়া গেছে`;
      } else {
        const byId = new Map(data.sites.map(s => [s.id, s]));
        found = (store.get(RECENT) || []).map(id => byId.get(id)).filter(Boolean);
        heading = found.length ? 'সাম্প্রতিক' : 'নতুন যোগ হয়েছে';
        if (!found.length) found = data.sites.slice(0, 8);
      }
      title.textContent = heading;
      flow(list, found, q);
    }
    input.addEventListener('input', update);
    input.addEventListener('keydown', e => {
      const first = list.querySelector('a');
      if (e.key === 'Enter' && first) first.click();
    });
    const vv = window.visualViewport;
    const fit = () => { sheet.style.paddingBottom = Math.max(40, innerHeight - vv.height - vv.offsetTop + 16) + 'px'; };
    if (vv) vv.addEventListener('resize', fit);
    const close = () => {
      search = null;
      if (vv) vv.removeEventListener('resize', fit);
      input.blur();
      box.classList.remove('open');
      setTimeout(() => box.remove(), 240);
    };
    document.body.append(box);
    if (adopt) P.adoptLayer(close);
    else P.openLayer(close);
    search = { input, update };
    box.getBoundingClientRect();
    box.classList.add('open');
    update();
    if (!adopt) input.focus({ preventScroll: true });
  }
  addEventListener('keydown', e => {
    if (e.key === '/' && !search && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); openSearch(''); }
    else if (e.key === 'Escape') P.closeLayer();
  });

  /* ---------- remember position so Back returns to the same spot ---------- */
  function remember() {
    history.replaceState({ ...history.state, tab, tops: pages.map(p => p.scrollTop), shown, q: search ? search.input.value : null }, '');
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a.card');
    if (!a) return;
    const id = a.dataset.id;
    store.set(RECENT, [id, ...(store.get(RECENT) || []).filter(x => x !== id)].slice(0, 8));
    remember();
  });
  addEventListener('pagehide', remember);
  function restore() {
    if (restored || !data) return;
    restored = true;
    if (saved.shown > shown) grow(saved.shown - shown);
    if (saved.tops) pages.forEach((p, i) => { p.scrollTop = saved.tops[i] || 0; });
    if (saved.tab) goTab(saved.tab, false);
    if (saved.peco) {
      if (typeof saved.q === 'string') openSearch(saved.q, true);
      else history.go(-saved.peco);
    }
  }

  /* ---------- data ---------- */
  function hideSplash() {
    if (!splashing) return;
    splashing = false;
    splash.classList.add('gone');
    setTimeout(() => splash.remove(), 400);
  }
  function apply(raw) {
    const next = P.clean(raw), sig = JSON.stringify(next);
    if (sig === signature) return;
    signature = sig;
    data = next;
    render();
  }
  function showOffline() {
    hideSplash();
    P.clear(views[0]).append(h('div', { class: 'hero' },
      P.logo(),
      h('h1', { class: 'greet', text: 'ইন্টারনেট পাওয়া যাচ্ছে না' }),
      h('p', { class: 'sub', text: 'সংযোগ চালু করে আবার চেষ্টা করুন।' }),
      h('button', { class: 'btn primary retry', type: 'button', onclick: refresh }, P.icon('refresh'), 'আবার চেষ্টা')));
  }
  async function refresh() {
    try {
      const res = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const raw = await res.json();
      apply(raw);
      store.set(KEY, raw);
    } catch {
      if (!data) showOffline();
    }
  }
  function tick() {
    if (document.hidden) return;
    if (data && (P.dayLabel() !== today || P.seasonOf(data.season).key !== season.key)) {
      today = P.dayLabel();
      render();
    }
    refresh();
  }

  setTab(0, false);
  const cached = store.get(KEY);
  if (cached) { apply(cached); restore(); hideSplash(); }
  refresh().then(() => { restore(); hideSplash(); });
  setTimeout(hideSplash, 5000);

  setInterval(tick, 90000);
  document.addEventListener('visibilitychange', tick);
  addEventListener('online', refresh);
  addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
  addEventListener('appinstalled', () => P.toast('অ্যাপ ইনস্টল হয়েছে'));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* offline mode unavailable */ });
})();
