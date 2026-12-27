/* PECO admin. Opens only with a repository token; the token lives in memory and is never stored. */
'use strict';
(() => {
  const P = window.PECO, h = P.h;
  const root = document.getElementById('root');
  const IDLE_MS = 15 * 60e3, HIDDEN_MS = 10 * 60e3;

  /* never run inside a frame or a script-opened window (clickjacking, window snooping) */
  let framed = true;
  try { framed = window.top !== window.self; } catch { /* cross-origin parent */ }
  if (framed || window.opener) {
    root.append(h('div', { class: 'gate' }, h('div', { class: 'gate-card' },
      P.logo(), h('h1', { text: 'অ্যাডমিন সরাসরি খুলুন' }),
      h('p', { class: 'repo', text: 'নিরাপত্তার জন্য এই পেজ অন্য পেজের ভেতরে বা পপ-আপে চলে না।' }),
      h('p', { class: 'gate-msg' }),
      h('a', { class: 'btn primary wide', href: location.href, target: '_blank', rel: 'noopener', text: 'নতুন ট্যাবে খুলুন' }))));
    return;
  }

  const detectRepo = () => {
    const m = location.hostname.toLowerCase().match(/^([a-z0-9-]+)\.github\.io$/);
    if (!m) return null;
    const seg = location.pathname.split('/').filter(Boolean);
    return { owner: m[1], name: seg.length > 1 ? seg[0] : `${m[1]}.github.io` };
  };

  let token = '', repo = detectRepo(), branch = 'main', data = null, expiry = '';
  let panel = null, statusChip = null, current = 'sites', preview = null;
  let pending = null, filter = '';
  let queue = Promise.resolve(), idleTimer = 0, liveTimer = 0, hiddenAt = 0;

  /* ---------- GitHub API ---------- */
  class GitHubError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }
  async function gh(path, { method = 'GET', body } = {}) {
    let res;
    try {
      res = await fetch('https://api.github.com' + path, {
        method, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch { throw new GitHubError(0, 'network'); }
    expiry = res.headers.get('github-authentication-token-expiration') || expiry;
    if (!res.ok) {
      let message = '';
      try { message = (await res.json()).message; } catch { /* empty body */ }
      throw new GitHubError(res.status, String(message));
    }
    return res.json();
  }
  const api = path => `/repos/${repo.owner}/${repo.name}${path}`;
  function explain(e) {
    if (!(e instanceof GitHubError)) return e.message || 'অজানা সমস্যা হয়েছে।';
    if (e.status === 0) return 'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।';
    if (e.status === 401) return 'টোকেনটি ভুল অথবা মেয়াদ শেষ।';
    if (/rate limit/i.test(e.message)) return 'অনেক বেশি অনুরোধ হয়েছে, কিছুক্ষণ পরে চেষ্টা করুন।';
    if (e.status === 403 || e.status === 404) return `এই টোকেনে “${repo.name}” রিপোজিটরিতে লেখার অনুমতি নেই। Contents: Read and write দিন।`;
    if (e.status === 409 && /empty/i.test(e.message)) return 'রিপোজিটরিতে এখনো কোনো ফাইল আপলোড হয়নি।';
    if (e.status === 409 || e.status === 422) return 'সেভ করার সময় সংঘর্ষ হয়েছে, আবার চেষ্টা করুন।';
    return `GitHub ত্রুটি (${e.status})`;
  }
  const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  async function readHead() {
    const ref = await gh(api(`/git/ref/heads/${branch}`));
    const commit = await gh(api(`/git/commits/${ref.object.sha}`));
    const tree = await gh(api(`/git/trees/${commit.tree.sha}`));
    const file = tree.tree.find(f => f.path === 'data.json' && f.type === 'blob');
    if (!file) throw new Error('রিপোজিটরিতে data.json নেই। ZIP-এর সব ফাইল মূল জায়গায় আপলোড করুন।');
    const blob = await gh(api(`/git/blobs/${file.sha}`));
    let raw;
    try { raw = JSON.parse(decode(blob.content)); } catch { throw new Error('data.json ফাইলটি নষ্ট হয়েছে। ZIP থেকে আবার আপলোড করুন।'); }
    return { commit: ref.object.sha, tree: commit.tree.sha, raw };
  }
  /* every save re-reads the latest data, applies the change and commits, so nothing gets overwritten */
  async function commit(mutate, message, files) {
    const blobs = [];
    for (const f of files) {
      const blob = await gh(api('/git/blobs'), { method: 'POST', body: { content: f.base64, encoding: 'base64' } });
      blobs.push({ path: f.path, sha: blob.sha });
    }
    for (let attempt = 0; ; attempt++) {
      const head = await readHead();
      const next = P.clean(head.raw);
      const before = JSON.stringify(P.manifest(next));
      mutate(next);
      next.rev += 1;
      next.updated = new Date().toISOString();
      const entries = [{ path: 'data.json', content: JSON.stringify(next, null, 1) + '\n' }, ...blobs];
      const manifest = P.manifest(next);
      if (JSON.stringify(manifest) !== before) entries.push({ path: 'manifest.webmanifest', content: JSON.stringify(manifest, null, 1) + '\n' });
      const tree = await gh(api('/git/trees'), { method: 'POST', body: { base_tree: head.tree, tree: entries.map(e => ({ mode: '100644', type: 'blob', ...e })) } });
      const made = await gh(api('/git/commits'), { method: 'POST', body: { message: 'PECO: ' + message, tree: tree.sha, parents: [head.commit] } });
      try {
        await gh(api(`/git/refs/heads/${branch}`), { method: 'PATCH', body: { sha: made.sha, force: false } });
      } catch (e) {
        if ((e.status === 409 || e.status === 422) && attempt < 3) { await new Promise(r => setTimeout(r, 800 * (attempt + 1))); continue; }
        throw e;
      }
      data = next;
      return;
    }
  }
  async function run(button, mutate, message, { files = [], done } = {}) {
    const from = current;
    if (button) button.disabled = true;
    setStatus('সেভ হচ্ছে…', 'busy');
    const job = queue.then(() => commit(mutate, message, files));
    queue = job.catch(() => {});
    try {
      await job;
      if (done) done();
      if (current === from) redraw();
      watchLive(data.rev);
      return true;
    } catch (e) {
      setStatus('সেভ হয়নি', 'bad');
      P.toast(explain(e), 'bad');
      return false;
    } finally {
      if (button) button.disabled = false;
    }
  }

  /* ---------- status ---------- */
  function setStatus(text, kind) {
    if (!statusChip) return;
    statusChip.textContent = text;
    statusChip.className = 'status ' + kind;
  }
  function tokenNote() {
    const at = Date.parse(expiry.replace(' UTC', 'Z').replace(/ ([+-]\d\d)(\d\d)$/, '$1:$2').replace(' ', 'T'));
    return Number.isFinite(at) ? `টোকেনের মেয়াদ আর ${P.bn(Math.max(0, Math.ceil((at - Date.now()) / 864e5)))} দিন` : 'সংযুক্ত';
  }
  function watchLive(rev) {
    clearTimeout(liveTimer);
    setStatus('সেভ হয়েছে, সাইটে উঠছে…', 'busy');
    let tries = 0;
    const check = async () => {
      if (!data || rev !== data.rev) return;
      try {
        const res = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
        if (res.ok && (await res.json()).rev >= rev) return setStatus('সাইটে লাইভ হয়েছে', 'ok');
      } catch { /* try again */ }
      if (++tries > 40) return setStatus('সেভ হয়েছে, সাইটে উঠতে দেরি হচ্ছে', 'warn');
      liveTimer = setTimeout(check, 6000);
    };
    liveTimer = setTimeout(check, 8000);
  }

  /* ---------- helpers ---------- */
  function refuse(el, message) {
    el.classList.remove('refused');
    void el.offsetWidth;
    el.classList.add('refused');
    setTimeout(() => el.classList.remove('refused'), 420);
    if (message) P.toast(message, 'bad');
  }
  const button = (cls, label, onclick, ...icon) => h('button', { class: cls, type: 'button', onclick }, ...icon, label);
  const iconButton = (cls, name, label, onclick, disabled) => h('button', { class: cls, type: 'button', 'aria-label': label, title: label, onclick, disabled }, P.icon(name));
  const textInput = (value, attrs = {}) => {
    const el = h('input', { type: 'text', class: 'field', autocomplete: 'off', ...attrs });
    el.value = value;
    return el;
  };
  const labelled = (label, ...controls) => h('label', { class: 'label' }, label, ...controls);
  async function pasteInto(el, after) {
    try {
      el.value = (await navigator.clipboard.readText()).trim();
      if (after) after();
    } catch {
      el.focus();
      P.toast('ঘরটি চেপে ধরে পেস্ট করুন');
    }
  }

  /* ---------- login gate ---------- */
  // the token must be for this repository only, so a write anywhere else has to be refused by GitHub
  // (an accepted test object is invisible: nothing in that repository changes)
  async function reachesBeyond() {
    const fatal = e => e.status === 0 || e.status === 401;
    const list = await gh(`/users/${repo.owner}/repos?per_page=10&sort=pushed`).catch(e => { if (fatal(e)) throw e; return []; });
    for (const r of list.filter(x => !x.archived && x.name.toLowerCase() !== repo.name.toLowerCase()).slice(0, 2)) {
      try {
        await gh(`/repos/${repo.owner}/${r.name}/git/blobs`, { method: 'POST', body: { content: 'peco scope check', encoding: 'utf-8' } });
        return r.name;
      } catch (e) {
        if (fatal(e)) throw e;
      }
    }
    return '';
  }
  function gate(note) {
    const masked = CSS.supports('-webkit-text-security', 'disc');
    const input = h('input', {
      type: masked ? 'text' : 'password', class: 'field' + (masked ? ' token' : ''), placeholder: 'github_pat_…', 'aria-label': 'GitHub টোকেন',
      autocomplete: masked ? 'off' : 'new-password', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      name: 'k' + P.uid(), 'data-lpignore': 'true', 'data-1p-ignore': 'true', 'data-bwignore': 'true', enterkeyhint: 'go',
    });
    const repoInput = repo ? null : textInput('', { placeholder: 'username/repository', 'aria-label': 'রিপোজিটরি', autocapitalize: 'off', spellcheck: 'false' });
    const msg = h('p', { class: 'gate-msg bad', role: 'alert', text: note });
    const login = button('btn primary wide', 'লগ ইন', submit, P.icon('lock'));
    const page = 'https://github.com/settings/personal-access-tokens/new?name=PECO+admin&description=PECO+Website+House+admin&expires_in=360&contents=write' + (repo ? '&target_name=' + encodeURIComponent(repo.owner) : '');
    const card = h('div', { class: 'gate-card' },
      P.logo(),
      h('h1', { text: 'PECO অ্যাডমিন' }),
      repo ? h('p', { class: 'repo', text: `${repo.owner}/${repo.name}` }) : repoInput,
      h('div', { class: 'with-btn' }, input, iconButton('x', 'paste', 'পেস্ট করুন', () => pasteInto(input))),
      msg,
      login,
      h('details', { class: 'help' },
        h('summary', { text: 'টোকেন কীভাবে বানাবেন?' }),
        h('ol', null,
          h('li', null, h('a', { href: page, target: '_blank', rel: 'noopener', text: 'টোকেন বানানোর পেজ খুলুন' })),
          h('li', { text: `Repository access → Only select repositories → ${repo ? repo.name : 'এই রিপোজিটরি'}` }),
          h('li', { text: 'Permissions → Contents → Read and write (না থাকলে Add permissions থেকে যোগ করুন)' }),
          h('li', { text: 'Generate token চাপুন, টোকেনটি কপি করে এখানে দিন' }))));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
    P.clear(root).append(h('div', { class: 'gate' }, card));

    function fail(text) {
      msg.textContent = text;
      msg.className = 'gate-msg bad';
      login.disabled = false;
      refuse(card);
    }
    async function submit() {
      if (login.disabled) return;
      if (repoInput) {
        const m = repoInput.value.trim().match(/^([\w.-]+)\/([\w.-]+)$/);
        if (!m) return fail('রিপোজিটরি লিখুন: username/repository');
        repo = { owner: m[1], name: m[2] };
      }
      const value = input.value.trim();
      input.value = '';
      if (!value) return fail('টোকেন দিন।');
      if (!/^github_pat_\w{20,}$/.test(value)) return fail('শুধু এই রিপোজিটরির জন্য বানানো fine-grained টোকেন দিন (github_pat_ দিয়ে শুরু)।');
      login.disabled = true;
      msg.textContent = 'যাচাই হচ্ছে…';
      msg.className = 'gate-msg wait';
      token = value;
      try {
        branch = (await gh(api(''))).default_branch;
        // a throwaway blob: GitHub accepts it only if this token may write to this repository
        await gh(api('/git/blobs'), { method: 'POST', body: { content: 'peco write check', encoding: 'utf-8' } });
        const wider = await reachesBeyond();
        if (wider) {
          token = '';
          return fail(`এই টোকেনে “${wider}” রিপোজিটরিতেও লেখার অনুমতি আছে। শুধু “${repo.name}” বেছে নতুন টোকেন বানান।`);
        }
        data = P.clean((await readHead()).raw);
        openAdmin();
      } catch (e) {
        token = '';
        fail(explain(e));
      }
    }
  }

  /* ---------- shell ---------- */
  const PANELS = [
    { key: 'sites', label: 'ওয়েবসাইট', icon: 'tHome', draw: drawSites },
    { key: 'contacts', label: 'যোগাযোগ', icon: 'tContact', draw: drawContacts },
    { key: 'text', label: 'লেখা', icon: 'edit', draw: drawText },
    { key: 'theme', label: 'থিম', icon: 'palette', draw: drawTheme },
    { key: 'season', label: 'ঋতু', icon: 's-shit', draw: drawSeason },
  ];
  const applyLook = () => P.applyTheme(data.theme, P.seasonOf(data.season));
  function openAdmin() {
    statusChip = h('span', { class: 'status', role: 'status' });
    panel = h('main', { class: 'panel-area' });
    P.clear(root).append(h('div', { class: 'admin' },
      h('header', { class: 'bar' },
        P.logo(),
        h('div', { class: 'bar-title' }, h('b', { text: 'PECO অ্যাডমিন' }), statusChip),
        h('a', { class: 'x', href: './', target: '_blank', rel: 'noopener', 'aria-label': 'সাইট দেখুন', title: 'সাইট দেখুন' }, P.icon('external')),
        iconButton('x', 'lock', 'লক করুন', () => lock(false))),
      panel,
      h('nav', { class: 'dock', 'aria-label': 'অ্যাডমিন বিভাগ' }, PANELS.map(p => h('button', { class: 'dock-btn', type: 'button', 'data-key': p.key, onclick: () => show(p.key) }, P.icon(p.icon), h('span', { text: p.label }))))));
    applyLook();
    for (const type of ['pointerdown', 'keydown', 'input']) addEventListener(type, bump, { capture: true, passive: true });
    bump();
    show('sites');
    setStatus(tokenNote(), 'ok');
  }
  function show(key) {
    current = key;
    if (preview) { preview.destroy(); preview = null; }
    for (const b of root.querySelectorAll('.dock-btn')) b.classList.toggle('on', b.dataset.key === key);
    P.clear(panel).className = 'panel-area ' + key;
    PANELS.find(p => p.key === key).draw();
  }
  function redraw() {
    const top = panel.scrollTop;
    applyLook();
    show(current);
    panel.scrollTop = top;
  }

  /* ---------- auto lock ---------- */
  function lock(auto) {
    token = '';
    history.replaceState(auto ? { locked: true } : null, '');
    location.reload();
  }
  function bump() {
    clearTimeout(idleTimer);
    if (token) idleTimer = setTimeout(() => lock(true), IDLE_MS);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (token && hiddenAt && Date.now() - hiddenAt > HIDDEN_MS) lock(true);
  });
  addEventListener('pagehide', () => { token = ''; });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

  /* ---------- websites ---------- */
  // the list in its not-yet-saved order; links added from another device meanwhile stay on top
  function arranged(sites) {
    if (!pending) return sites;
    const byId = new Map(sites.map(s => [s.id, s]));
    const seen = new Set(pending.map(o => o.id));
    const listed = pending.filter(o => byId.has(o.id)).map(o => ({ ...byId.get(o.id), pin: o.pin }));
    return [...sites.filter(s => !seen.has(s.id)), ...listed].sort((a, b) => b.pin - a.pin);
  }
  const applyOrder = d => { d.sites = arranged(d.sites); };
  const saved = () => { pending = null; };

  function arrange(id, to, togglePin) {
    const list = arranged(data.sites).map(s => ({ id: s.id, pin: s.pin }));
    const from = list.findIndex(x => x.id === id);
    if (from < 0) return;
    const [item] = list.splice(from, 1);
    const pinned = list.filter(x => x.pin).length;
    if (togglePin) {
      item.pin = !item.pin;
      to = pinned;
    } else {
      to = Math.max(0, Math.min(list.length, to));
      if (to < pinned) item.pin = true;
      else if (to > pinned) item.pin = false;
    }
    list.splice(to, 0, item);
    const unchanged = list.every((x, i) => data.sites[i].id === x.id && data.sites[i].pin === x.pin);
    pending = unchanged ? null : list;
    redraw();
  }

  function drawSites() {
    const rows = h('div', { class: 'rows' });
    let limit = 60;
    const more = button('btn load-more', 'আরও দেখুন', () => { limit += 200; fill(); });
    const search = textInput(filter, { type: 'search', placeholder: `${P.bn(data.sites.length)}টি ওয়েবসাইটের মধ্যে খুঁজুন`, 'aria-label': 'ওয়েবসাইট খুঁজুন', autocapitalize: 'off' });
    search.addEventListener('input', () => { filter = search.value; fill(); });
    function fill() {
      const all = arranged(data.sites), q = filter.trim();
      const found = q ? P.search(P.index(all), q, 100) : all;
      P.clear(rows).append(...found.slice(0, limit).map(s => siteRow(s, all.indexOf(s), all.length, !q)));
      more.hidden = found.length <= limit;
      if (!found.length) rows.append(h('p', { class: 'empty', text: q ? 'কিছু পাওয়া যায়নি।' : 'এখনো কোনো ওয়েবসাইট নেই। ওপরের বোতামে প্রথমটি যোগ করুন।' }));
    }
    P.add(panel,
      h('div', { class: 'tools' },
        button('btn primary', 'নতুন ওয়েবসাইট', () => siteForm(), P.icon('plus')),
        button('btn', 'GitHub থেকে আনুন', importRepos, P.icon('cloud'))),
      data.sites.length > 6 || filter ? search : null,
      rows,
      more,
      pending && h('div', { class: 'savebar' },
        h('span', { text: 'অবস্থান বদলেছে' }),
        button('btn', 'বাতিল', () => { pending = null; redraw(); }),
        button('btn primary', 'অর্ডার সেভ করুন', e => run(e.currentTarget, applyOrder, 'reorder links', { done: () => { saved(); P.toast('নতুন অবস্থান সেভ হয়েছে'); } }))));
    fill();
  }
  function siteRow(s, i, total, movable) {
    return h('div', { class: 'row' + (s.pin ? ' pinned' : ''), 'data-id': s.id },
      movable && h('button', { class: 'grip', type: 'button', 'aria-label': 'টেনে সাজান', tabindex: '-1', onpointerdown: startDrag }, P.icon('drag')),
      h('span', { class: 'pos', text: P.bn(i + 1) }),
      h('div', { class: 'info' }, h('b', null, s.pin && P.icon('pin', 'pinmark'), s.name), h('small', { text: P.cardUrl(s.url) })),
      movable && iconButton('mini-btn', 'up', 'ওপরে তুলুন', () => arrange(s.id, i - 1), i === 0),
      movable && iconButton('mini-btn', 'down', 'নিচে নামান', () => arrange(s.id, i + 1), i === total - 1),
      iconButton('mini-btn', 'more', 'আরও', () => siteMenu(s, i, total)));
  }
  function startDrag(e) {
    e.preventDefault();
    const grip = e.currentTarget, row = grip.closest('.row'), list = row.parentElement;
    let start = e.clientY;
    grip.setPointerCapture(e.pointerId);
    row.classList.add('dragging');
    const move = ev => {
      // neighbours are moved around the dragged row, so the pointer capture survives
      const prev = row.previousElementSibling, next = row.nextElementSibling;
      if (prev && ev.clientY < prev.getBoundingClientRect().top + prev.offsetHeight / 2) {
        list.insertBefore(prev, row.nextElementSibling);
        start -= prev.offsetHeight + 8;
      } else if (next && ev.clientY > next.getBoundingClientRect().top + next.offsetHeight / 2) {
        list.insertBefore(next, row);
        start += next.offsetHeight + 8;
      }
      const view = panel.getBoundingClientRect(), was = panel.scrollTop;
      if (ev.clientY < view.top + 50) panel.scrollTop -= 10;
      else if (ev.clientY > view.bottom - 70) panel.scrollTop += 10;
      start -= panel.scrollTop - was;
      row.style.transform = `translateY(${ev.clientY - start}px)`;
    };
    const end = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', end);
      grip.removeEventListener('pointercancel', end);
      row.classList.remove('dragging');
      row.style.transform = '';
      arrange(row.dataset.id, [...list.children].indexOf(row));
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }
  function siteMenu(s, i, total) {
    let sheet = null;
    const act = fn => () => sheet.close().then(fn);
    const item = (icon, label, fn, cls) => button('menu-item' + (cls ? ' ' + cls : ''), label, act(fn), P.icon(icon));
    const num = textInput(String(i + 1), { type: 'number', min: '1', max: String(total), inputmode: 'numeric', 'aria-label': 'অবস্থান নম্বর' });
    sheet = P.sheet({
      title: s.name,
      body: h('div', { class: 'menu' },
        item('pin', s.pin ? 'পিন সরান' : 'ওপরে পিন করে রাখুন', () => arrange(s.id, 0, true)),
        item('up', 'সবার ওপরে নিন', () => arrange(s.id, 0)),
        item('down', 'সবার নিচে নিন', () => arrange(s.id, total)),
        h('div', { class: 'menu-move' },
          h('span', { text: 'যত নম্বরে রাখবেন' }), num,
          button('btn', 'সরান', act(() => arrange(s.id, (parseInt(num.value, 10) || i + 1) - 1)))),
        item('edit', 'এডিট করুন', () => siteForm(s)),
        h('a', { class: 'menu-item', href: s.url, target: '_blank', rel: 'noopener noreferrer', onclick: () => { setTimeout(() => sheet.close(), 60); } }, P.icon('external'), 'লিঙ্ক খুলে দেখুন'),
        item('trash', 'ডিলিট করুন', () => removeSite(s), 'danger')),
    });
  }
  async function removeSite(s) {
    if (!(await P.confirm(`“${s.name}” ডিলিট করবেন?`, 'ডিলিট', true, 'সাইট থেকে লিঙ্কটি সরে যাবে।'))) return;
    run(null, d => { applyOrder(d); d.sites = d.sites.filter(x => x.id !== s.id); }, 'remove ' + s.name, { done: () => { saved(); P.toast('ডিলিট হয়েছে'); } });
  }
  function siteForm(existing) {
    const url = textInput(existing ? existing.url : '', { type: 'url', placeholder: 'https://…', inputmode: 'url', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'লিঙ্ক' });
    const name = textInput(existing ? existing.name : '', { placeholder: 'যেমন: Quran Words', maxlength: '120' });
    const note = textInput(existing ? existing.note : '', { placeholder: 'না দিলেও চলে', maxlength: '300' });
    const pin = h('input', { type: 'checkbox', checked: existing ? existing.pin : false });
    const hint = h('p', { class: 'hint', role: 'status' });
    const tell = (text, kind = '') => { hint.textContent = text; hint.className = 'hint ' + kind; };
    const twin = link => data.sites.findIndex(s => P.urlKey(s.url) === P.urlKey(link) && (!existing || s.id !== existing.id));
    let icon = existing ? existing.icon : '', named = !!existing, timer = 0, seq = 0, seen = existing ? existing.url : '';
    name.addEventListener('input', () => { named = !!name.value.trim(); });

    async function inspect() {
      const link = P.webUrl(url.value);
      tell('');
      if (!link) return;
      if (!named) name.value = P.nameFromUrl(link);
      if (twin(link) >= 0) return tell(`এই লিঙ্ক আগেই আছে (${P.bn(twin(link) + 1)} নম্বরে)।`, 'bad');
      if (link === seen || new URL(link).origin !== location.origin) return;
      seen = link;
      icon = '';
      const mine = ++seq;
      tell('পেজ যাচাই হচ্ছে…');
      try {
        const res = await fetch(link, { cache: 'no-store', credentials: 'omit' });
        if (mine !== seq) return;
        if (!res.ok) return tell('এই লিঙ্কে কোনো পেজ পাওয়া যাচ্ছে না। বানানটি দেখে নিন।', 'bad');
        const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        if (doc.title.trim() && !note.value) note.value = doc.title.trim().slice(0, 300);
        const href = doc.querySelector('link[rel~="icon"], link[rel="apple-touch-icon"]')?.getAttribute('href');
        if (href) {
          const src = new URL(href, res.url);
          if (src.protocol === 'https:') icon = src.href;
        }
        tell('পেজ পাওয়া গেছে ✓', 'ok');
      } catch { if (mine === seq) tell(''); }
    }
    url.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(inspect, 500); });

    const submit = button('btn primary', existing ? 'আপডেট করুন' : 'পাবলিশ করুন', async () => {
      const link = P.webUrl(url.value);
      if (!link) return refuse(url, 'সঠিক লিঙ্ক দিন।');
      if (twin(link) >= 0) return refuse(url, 'এই লিঙ্ক আগেই যোগ করা আছে।');
      const fields = { url: link, name: name.value.trim() || P.nameFromUrl(link), note: note.value.trim(), icon: link === seen ? icon : '', pin: pin.checked };
      const ok = await run(submit, d => {
        applyOrder(d);
        if (existing) {
          const s = d.sites.find(x => x.id === existing.id);
          if (!s) throw new Error('লিঙ্কটি আর নেই।');
          Object.assign(s, fields);
          d.sites.sort((a, b) => b.pin - a.pin);
        } else {
          // newest first, just below the pinned ones
          d.sites.splice(fields.pin ? 0 : d.sites.filter(x => x.pin).length, 0, { id: P.uid(), ...fields, at: new Date().toISOString() });
        }
      }, (existing ? 'edit ' : 'add ') + fields.name, { done: saved });
      if (ok) { sheet.close(); P.toast(existing ? 'আপডেট হয়েছে' : 'পাবলিশ হয়েছে'); }
    });
    const sheet = P.sheet({
      title: existing ? 'ওয়েবসাইট এডিট' : 'নতুন ওয়েবসাইট',
      body: h('div', { class: 'form' },
        h('div', { class: 'label' }, 'লিঙ্ক', h('div', { class: 'with-btn' }, url, iconButton('x', 'paste', 'পেস্ট করুন', () => pasteInto(url, inspect)))),
        labelled('নাম (ইংরেজিতে, এই নামেই খোঁজা যাবে)', name),
        labelled('খোঁজার বাড়তি শব্দ', note),
        h('label', { class: 'switch' }, pin, 'সবার ওপরে পিন করে রাখুন'),
        hint),
      actions: [submit],
    });
    if (!existing) url.focus({ preventScroll: true });
  }
  async function importRepos() {
    const list = h('div', { class: 'picks' }, h('p', { class: 'note', text: 'রিপোজিটরি খোঁজা হচ্ছে…' }));
    let chosen = [];
    const add = button('btn primary', 'যোগ করুন', async () => {
      const ok = await run(add, d => {
        applyOrder(d);
        const have = new Set(d.sites.map(s => P.urlKey(s.url)));
        const fresh = chosen.filter(p => !have.has(P.urlKey(p.url))).map(p => ({ id: P.uid(), ...p, icon: '', pin: false, at: new Date().toISOString() }));
        d.sites.splice(d.sites.filter(s => s.pin).length, 0, ...fresh);
      }, `import ${chosen.length} links`, { done: saved });
      if (ok) { sheet.close(); P.toast('যোগ হয়েছে'); }
    });
    add.disabled = true;
    const sheet = P.sheet({ title: 'GitHub থেকে আনুন', body: list, actions: [add] });
    try {
      const found = [];
      for (let page = 1; page <= 10; page++) {
        const batch = await gh(`/users/${repo.owner}/repos?per_page=100&sort=pushed&page=${page}`);
        found.push(...batch);
        if (batch.length < 100) break;
      }
      const have = new Set(data.sites.map(s => P.urlKey(s.url)));
      const picks = found.filter(r => r.has_pages && r.name.toLowerCase() !== repo.name.toLowerCase()).map(r => {
        const main = r.name.toLowerCase() === `${repo.owner}.github.io`.toLowerCase();
        return { url: `https://${repo.owner.toLowerCase()}.github.io/${main ? '' : r.name + '/'}`, name: P.titleCase(main ? repo.owner : r.name), note: (r.description || '').slice(0, 300) };
      }).filter(p => !have.has(P.urlKey(p.url)));
      if (!picks.length) return void P.clear(list).append(h('p', { class: 'note', text: 'যোগ করার মতো নতুন কোনো ওয়েবসাইট পাওয়া যায়নি।' }));
      const boxes = picks.map(() => h('input', { type: 'checkbox' }));
      const all = h('input', { type: 'checkbox' });
      P.clear(list).append(
        h('label', { class: 'switch' }, all, 'সব বাছুন'),
        ...picks.map((p, i) => h('label', { class: 'pick' }, boxes[i], h('span', null, h('b', { text: p.name }), h('small', { text: P.cardUrl(p.url) })))));
      list.addEventListener('change', e => {
        if (e.target === all) for (const b of boxes) b.checked = all.checked;
        chosen = picks.filter((p, i) => boxes[i].checked);
        add.disabled = !chosen.length;
        add.textContent = chosen.length ? `${P.bn(chosen.length)}টি যোগ করুন` : 'যোগ করুন';
      });
    } catch (e) {
      P.clear(list).append(h('p', { class: 'note', text: explain(e) }));
    }
  }

  /* ---------- contacts and owner ---------- */
  async function squarePhoto(file) {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height), size = Math.min(side, 480);
    const canvas = h('canvas', { width: size, height: size });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.86);
  }
  function drawContacts() {
    const o = data.owner;
    let photo = '';
    const face = h('img', { class: 'face', alt: '', src: !o.photo ? 'icon-192.png' : o.photo.startsWith('http') ? o.photo : `${o.photo}?v=${o.photoV}` });
    const file = h('input', { type: 'file', accept: 'image/*', class: 'file' });
    const name = textInput(o.name, { placeholder: 'নাম', 'aria-label': 'নাম', maxlength: '80' });
    const title = textInput(o.title, { placeholder: 'পরিচয় (যেমন: গ্রাফিক ডিজাইনার)', 'aria-label': 'পরিচয়', maxlength: '120' });
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      try {
        const url = await squarePhoto(file.files[0]);
        photo = url.split(',')[1];
        face.src = url;
      } catch { P.toast('ছবিটি পড়া যায়নি', 'bad'); }
    });
    const update = button('btn primary wide', 'আপডেট করুন', () => run(update, d => {
      d.owner.name = name.value.trim();
      d.owner.title = title.value.trim();
      if (photo) { d.owner.photo = 'profile.jpg'; d.owner.photoV += 1; }
    }, 'update profile', { files: photo ? [{ path: 'profile.jpg', base64: photo }] : [], done: () => P.toast('আপডেট হয়েছে') }));
    const rows = data.contacts.map((c, i) => h('div', { class: 'row' },
      h('span', { class: 'cico' }, P.icon(P.CONTACTS[c.type].icon)),
      h('div', { class: 'info' }, h('b', { text: c.label || P.CONTACTS[c.type].label }), h('small', { text: P.contactText(c) })),
      iconButton('mini-btn', 'up', 'ওপরে তুলুন', () => moveContact(c.id, -1), i === 0),
      iconButton('mini-btn', 'down', 'নিচে নামান', () => moveContact(c.id, 1), i === data.contacts.length - 1),
      iconButton('mini-btn', 'edit', 'এডিট', () => contactForm(c)),
      iconButton('mini-btn', 'trash', 'ডিলিট', () => removeContact(c))));
    P.add(panel,
      h('h2', { class: 'sect', text: 'আপনার পরিচয়' }),
      h('div', { class: 'owner-edit' }, face, file, button('btn', 'ছবি বদলান', () => file.click(), P.icon('camera')), name, title, update),
      h('h2', { class: 'sect', text: 'যোগাযোগের মাধ্যম' }),
      button('btn primary wide', 'নতুন যোগ করুন', () => contactForm(), P.icon('plus')),
      h('div', { class: 'rows' }, rows));
  }
  const moveContact = (id, step) => run(null, d => {
    const i = d.contacts.findIndex(c => c.id === id), j = i + step;
    if (i >= 0 && j >= 0 && j < d.contacts.length) [d.contacts[i], d.contacts[j]] = [d.contacts[j], d.contacts[i]];
  }, 'reorder contacts');
  async function removeContact(c) {
    if (!(await P.confirm(`“${c.label || P.CONTACTS[c.type].label}” ডিলিট করবেন?`, 'ডিলিট', true))) return;
    run(null, d => { d.contacts = d.contacts.filter(x => x.id !== c.id); }, 'remove contact', { done: () => P.toast('ডিলিট হয়েছে') });
  }
  function contactForm(existing) {
    let type = existing ? existing.type : 'whatsapp';
    const label = textInput(existing ? existing.label : '', { maxlength: '80' });
    const value = textInput(existing ? existing.value : '', { autocapitalize: 'off', spellcheck: 'false' });
    const msg = h('textarea', { class: 'field', rows: '2', maxlength: '500' });
    msg.value = existing ? existing.msg : 'আসসালামু আলাইকুম';
    const msgTitle = h('span');
    const msgBox = h('label', { class: 'label' }, msgTitle, msg);
    const chips = h('div', { class: 'chips' }, Object.entries(P.CONTACTS).map(([key, t]) =>
      h('button', { class: 'chip', type: 'button', 'data-type': key, onclick: () => { type = key; paint(); } }, P.icon(t.icon), t.label)));
    function paint() {
      const t = P.CONTACTS[type];
      for (const chip of chips.children) chip.classList.toggle('on', chip.dataset.type === type);
      label.placeholder = t.label;
      value.placeholder = t.hint;
      value.inputMode = t.url ? 'url' : type === 'email' ? 'email' : 'tel';
      msgBox.hidden = !t.msg;
      msgTitle.textContent = t.msg || '';
    }
    paint();
    const submit = button('btn primary', existing ? 'আপডেট করুন' : 'যোগ করুন', async () => {
      const item = { id: existing ? existing.id : P.uid(), type, label: label.value.trim(), value: value.value.trim(), msg: P.CONTACTS[type].msg ? msg.value.trim() : '' };
      if (!P.contactHref(item)) return refuse(value, 'নম্বর, ইমেইল বা লিঙ্কটি ঠিক নেই।');
      if (P.CONTACTS[type].url) item.value = P.webUrl(item.value);
      const ok = await run(submit, d => {
        const i = d.contacts.findIndex(c => c.id === item.id);
        if (i < 0) d.contacts.push(item);
        else d.contacts[i] = item;
      }, (existing ? 'edit' : 'add') + ' contact');
      if (ok) { sheet.close(); P.toast('সেভ হয়েছে'); }
    });
    const sheet = P.sheet({
      title: existing ? 'যোগাযোগ এডিট' : 'নতুন যোগাযোগ',
      body: h('div', { class: 'form' }, chips, labelled('শিরোনাম (না দিলেও চলে)', label), labelled('নম্বর, ইমেইল বা লিঙ্ক', value), msgBox),
      actions: [submit],
    });
  }

  /* ---------- texts ---------- */
  function drawText() {
    const fields = [];
    const field = (title, group, key, { rows, max = 120 } = {}) => {
      const el = rows ? h('textarea', { class: 'field', rows: String(rows), maxlength: '20000' }) : textInput('', { maxlength: String(max) });
      el.value = data[group][key];
      fields.push({ el, group, key });
      return labelled(title, el);
    };
    const update = button('btn primary', 'আপডেট করুন', () => run(update, d => {
      for (const f of fields) d[f.group][f.key] = f.el.value.trim();
    }, 'update texts', { done: () => P.toast('আপডেট হয়েছে') }));
    P.add(panel,
      h('div', { class: 'form' },
        h('h2', { class: 'sect', text: 'সাইটের নাম' }),
        field('নাম (ইংরেজি)', 'site', 'name', { max: 60 }),
        field('হোম স্ক্রিনে ছোট নাম', 'site', 'short', { max: 12 }),
        field('বাংলা নাম', 'site', 'bn', { max: 60 }),
        field('স্বাগত বার্তা', 'site', 'greeting', { max: 60 }),
        h('h2', { class: 'sect', text: '“কেন” ট্যাব' }),
        field('শিরোনাম', 'about', 'title'),
        field('লেখা (ফাঁকা লাইন দিলে নতুন স্তবক)', 'about', 'body', { rows: 12 }),
        h('h2', { class: 'sect', text: 'গোপনীয়তা ট্যাব' }),
        field('শিরোনাম', 'privacy', 'title'),
        field('লেখা (উপশিরোনামের আগে ## দিন)', 'privacy', 'body', { rows: 12 })),
      h('div', { class: 'savebar' }, update));
  }

  /* ---------- theme ---------- */
  function drawTheme() {
    const draft = { ...data.theme };
    const setters = {};
    const card = extra => h('div', { class: 'mock-card' }, h('i'), h('span'), extra && h('em'));
    const mock = h('div', { class: 'mock', 'aria-hidden': 'true' },
      h('div', { class: 'mock-top' }, h('i'), h('i')),
      h('div', { class: 'mock-sheet' }, P.logo(), h('b', { text: data.site.greeting }), card(true), card(false), card(false)),
      h('div', { class: 'mock-tabs' }, P.icon('tHome', 'on'), P.icon('tContact'), P.icon('tAbout'), P.icon('tPrivacy')));
    const warn = h('p', { class: 'hint bad' });
    const update = button('btn primary', 'আপডেট করুন', () => run(update, d => { d.theme = { ...draft }; }, 'update colors', { done: () => P.toast('রং আপডেট হয়েছে') }));
    function paint() {
      P.applyTheme(draft, P.seasonOf(data.season), mock);
      warn.textContent = P.contrast(draft.bg, draft.accent) < 1.6 ? 'দুই রং প্রায় একই, অনেক কিছু দেখা যাবে না।' : '';
    }
    function colorRow(key, title, presets) {
      const swatch = h('input', { type: 'color', class: 'swatch', 'aria-label': title + ' বাছুন' });
      const code = textInput('', { class: 'field code', maxlength: '7', 'aria-label': title + ' কোড', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'done' });
      const row = h('div', { class: 'color' }, h('b', { text: title }), swatch, code,
        h('div', { class: 'presets' }, presets.map(c => {
          const dot = h('button', { type: 'button', class: 'preset', 'aria-label': c, onclick: () => set(c) });
          dot.style.background = c;
          return dot;
        })));
      function set(colour) {
        draft[key] = colour;
        swatch.value = colour.toLowerCase();
        code.value = colour;
        paint();
      }
      const typed = () => {
        const colour = P.hex(code.value);
        if (colour) set(colour);
        else refuse(row, 'রঙের কোড এভাবে দিন: #D97757');
        return !!colour;
      };
      swatch.addEventListener('input', () => set(P.hex(swatch.value)));
      code.addEventListener('keydown', e => { if (e.key === 'Enter' && typed()) code.blur(); });
      code.addEventListener('change', typed);
      setters[key] = set;
      set(draft[key]);
      return row;
    }
    P.add(panel,
      mock,
      colorRow('bg', 'মূল রং', ['#FFFFFF', '#FFFDF9', '#F7F9FB', '#FBF7F4', '#F6FAF7', '#161413']),
      colorRow('accent', 'দ্বিতীয় রং', ['#D97757', '#B4533C', '#0E8F5E', '#2F6FD6', '#7A55C7', '#C9467A']),
      warn,
      h('div', { class: 'theme-actions' },
        button('btn', 'আসল রং', () => { setters.bg('#FFFFFF'); setters.accent('#D97757'); }, P.icon('refresh')),
        update));
  }

  /* ---------- season ---------- */
  const longDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('bn-BD', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
  function monthsAhead(n) {
    const d = P.dhaka();
    d.setUTCMonth(d.getUTCMonth() + n);
    return d.toISOString().slice(0, 10);
  }
  function drawSeason() {
    const draft = { ...data.season };
    if (draft.mode !== 'auto' && draft.until && draft.until < P.todayISO()) Object.assign(draft, { mode: 'auto', until: '' });
    let months = draft.mode !== 'auto' && !draft.until ? 0 : null; // 0 = until changed
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const stageName = h('b');
    const hint = h('p', { class: 'hint' });
    const tiles = h('div', { class: 'tiles' }, [{ key: 'auto', name: 'অটো' }, ...P.SEASONS].map(s =>
      h('button', { class: 'tile', type: 'button', 'data-k': s.key, onclick: () => pickMode(s.key) }, P.icon(s.key === 'auto' ? 'refresh' : 's-' + s.key), h('span', { text: s.name }))));
    const chipRow = (items, selected, pick) => {
      const row = h('div', { class: 'chips' }, items.map(([value, text]) => button('chip', text, () => { pick(value); paint(); })));
      row.sync = () => [...row.children].forEach((chip, i) => chip.classList.toggle('on', items[i][0] === selected()));
      return row;
    };
    const duration = chipRow([[1, '১ মাস'], [2, '২ মাস'], [3, '৩ মাস'], [6, '৬ মাস'], [0, 'সবসময়']], () => months, n => { months = n; draft.until = n ? monthsAhead(n) : ''; });
    const durationBox = h('div', null, h('h2', { class: 'sect', text: 'কতদিন চলবে' }), duration);
    const level = chipRow([['auto', 'অটো'], ['low', 'হালকা'], ['mid', 'মাঝারি'], ['high', 'ভারী']], () => draft.intensity, v => { draft.intensity = v; });
    const city = h('select', { class: 'field', 'aria-label': 'আবহাওয়ার শহর' }, Object.entries(P.CITIES).map(([key, c]) => h('option', { value: key }, c[0])));
    city.value = draft.city;
    city.addEventListener('change', () => { draft.city = city.value; });

    function pickMode(mode) {
      if (mode === 'auto') { draft.until = ''; months = null; }
      else if (draft.mode === 'auto') { months = 1; draft.until = monthsAhead(1); }
      draft.mode = mode;
      paint();
    }
    function paint() {
      const manual = draft.mode !== 'auto';
      const season = P.seasonOf(draft);
      for (const tile of tiles.children) tile.classList.toggle('on', tile.dataset.k === draft.mode);
      durationBox.hidden = !manual;
      duration.sync();
      level.sync();
      stageName.textContent = season.full;
      hint.textContent = !manual ? `অটো: ক্যালেন্ডার অনুযায়ী এখন ${season.full}।`
        : draft.until ? `${longDate(draft.until)} পর্যন্ত চলবে, তারপর নিজে থেকেই অটো হবে।` : 'আপনি না বদলানো পর্যন্ত চলবে।';
      preview.set(season.key, P.intensity(season.key, draft, null), P.palette(data.theme).dark);
    }
    const update = button('btn primary', 'আপডেট করুন', () => run(update, d => {
      d.season = { mode: draft.mode, until: draft.mode === 'auto' ? '' : draft.until, intensity: draft.intensity, city: draft.city };
    }, 'update season', { done: () => P.toast('ঋতু আপডেট হয়েছে') }));
    P.add(panel,
      h('div', { class: 'stage' }, canvas, stageName),
      tiles, hint, durationBox,
      h('h2', { class: 'sect', text: 'কতটা বেশি' }), level,
      h('h2', { class: 'sect', text: 'অটো তীব্রতার জন্য শহর' }), city,
      h('div', { class: 'savebar' }, update));
    preview = window.PECOSeason(canvas, { interactive: false, ground: () => canvas.clientHeight - 26 });
    paint();
  }

  P.stabilize();
  const locked = history.state && history.state.locked;
  if (history.state && history.state.peco) history.go(-history.state.peco);
  gate(locked ? 'নিরাপত্তার জন্য লক হয়েছে। আবার টোকেন দিন।' : '');
})();
