/* PECO seasonal canvas: six Bangladeshi seasons, each with its own behaviour */
'use strict';
(() => {
  const TAU = Math.PI * 2, COL = 4;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KIND = { shit: 'snow', borsha: 'rain', grisho: 'petal', shorot: 'fluff', hemonto: 'petal', boshonto: 'petal' };
  const BASE = { snow: 46, rain: 85, petal: 13, fluff: 14 };
  const COLORS = {
    grisho: ['#E4572E', '#F2792B', '#D7263D'],
    hemonto: ['#D9A23F', '#C27B2C', '#B58A2A', '#E2B552'],
    boshonto: ['#F26A1B', '#E8432E', '#F29AAE', '#F7941D'],
  };
  const PUFFS = [[0, 0, 15], [17, -7, 20], [38, 0, 15], [19, 5, 17]];

  window.PECOSeason = (canvas, opts = {}) => {
    const ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, ground = 0, key = '', kind = '', amount = 0.6, dark = false;
    let parts = [], litter = [], drops = [], bits = [], clouds = [], plants = [], drift = new Float32Array(2);
    let quality = 1, raf = 0, last = 0, t = 0, sum = 0, frames = 0, ticks = 0, swept = -1e9, dead = false;

    const scale = () => clamp(W / 400, 0.8, 2.6);
    const capDrift = () => 10 + 18 * amount;
    const height = x => drift[clamp((x / COL) | 0, 0, drift.length - 1)];
    const target = () => Math.round(BASE[kind] * (0.45 + amount * 0.9) * clamp((W * H) / 260000, 0.4, 2.6) * quality * (reduced ? 0.35 : 1));

    function make(p, initial) {
      p.x = rnd(-20, W + 20);
      p.y = initial ? rnd(-20, Math.max(0, ground - 30)) : rnd(-80, -10);
      p.ph = rnd(0, TAU);
      if (kind === 'snow') { p.r = rnd(1.4, 3.7); p.vy = rnd(0.4, 1.1); p.sway = rnd(0.2, 0.8); p.crystal = p.r > 2.5 && Math.random() < 0.4; }
      else if (kind === 'rain') { p.len = rnd(9, 17); p.vy = rnd(9, 13); p.vx = -1.5; }
      else if (kind === 'fluff') { p.r = rnd(2.8, 4.8); p.vy = rnd(0.12, 0.36); p.vx = rnd(0.2, 0.6); }
      else {
        p.s = rnd(5, 8.5); p.vy = rnd(0.55, 1.15); p.vx = rnd(-0.25, 0.55); p.rot = rnd(0, TAU); p.vr = rnd(-0.035, 0.035);
        p.c = pick(COLORS[key]); p.flower = key === 'boshonto' && Math.random() < 0.3;
      }
      return p;
    }
    function sync() {
      if (!kind || !W) return;
      const n = target();
      while (parts.length < n) parts.push(make({}, true));
      if (parts.length > n) parts.length = n;
    }
    function scenery() {
      clouds = [];
      plants = [];
      if (key === 'borsha' || key === 'shorot') {
        const n = Math.max(3, Math.round(W / 260));
        for (let i = 0; i < n; i++) clouds.push({ x: (i + rnd(0, 0.6)) * (W / n), y: rnd(-6, 4), s: rnd(0.6, 0.95), v: rnd(0.06, 0.16) });
      }
      if (key === 'shorot' || key === 'hemonto') {
        for (const side of [0, 1]) {
          for (let i = 0; i < 5; i++) {
            const x = 4 + i * rnd(7, 11);
            plants.push({ x: side ? W - x : x, h: rnd(30, 62) * (1 - i * 0.08), lean: (side ? -1 : 1) * rnd(4, 17), ph: rnd(0, TAU) });
          }
        }
      }
      if (key === 'boshonto') {
        for (const side of [0, 1]) {
          for (let i = 0; i < 7; i++) {
            const x = rnd(4, 64);
            plants.push({ x: side ? W - x : x, y: -rnd(2, 8), s: rnd(3.5, 6), rot: rnd(0, TAU), c: pick(COLORS.boshonto), flower: true });
          }
        }
      }
    }
    function prefill() {
      drift = new Float32Array(Math.ceil(W / COL) + 2);
      if (kind !== 'snow') return;
      const a = rnd(0, 9), b = rnd(0, 9), cap = capDrift();
      for (let i = 0; i < drift.length; i++) drift[i] = cap * clamp(0.4 + 0.17 * Math.sin(i / 11 + a) + 0.1 * Math.sin(i / 4.3 + b), 0, 0.7);
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const was = W, dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ground = opts.ground ? opts.ground() : H;
      if (Math.abs(was - W) > 1) { prefill(); scenery(); parts = []; litter = []; drops = []; }
      sync();
    }

    function haze(color, alpha, h) {
      const g = ctx.createLinearGradient(0, ground - h, 0, ground);
      g.addColorStop(0, `rgba(${color},0)`);
      g.addColorStop(1, `rgba(${color},${alpha})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, ground - h, W, h);
    }
    function drawBits(k, color) {
      ctx.fillStyle = color;
      for (let i = bits.length - 1; i >= 0; i--) {
        const s = bits[i];
        s.vy += 0.22 * k; s.x += s.vx * k; s.y += s.vy * k; s.life -= 0.05 * k;
        if (s.life <= 0) { bits.splice(i, 1); continue; }
        ctx.globalAlpha = s.life;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function deposit(x, r) {
      const c = (x / COL) | 0, cap = capDrift();
      for (let d = -4; d <= 4; d++) {
        const i = c + d;
        if (i >= 0 && i < drift.length) drift[i] = Math.min(cap, drift[i] + r * 0.42 * (1 - Math.abs(d) / 5));
      }
    }
    function snow(k) {
      haze('186,204,224', 0.08 + 0.14 * amount, 120);
      ctx.fillStyle = dark ? 'rgba(232,242,255,.82)' : 'rgba(132,170,208,.7)';
      ctx.beginPath();
      for (const p of parts) {
        p.ph += 0.018 * k; p.x += (Math.sin(p.ph) * p.sway + 0.12) * k; p.y += p.vy * k;
        if (p.y + p.r >= ground - height(p.x)) { if (p.x >= 0 && p.x <= W) deposit(p.x, p.r); make(p); }
        else if (p.x > W + 24) p.x = -20;
        if (!p.crystal) { ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, TAU); }
      }
      ctx.fill();
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.9; ctx.beginPath();
      for (const p of parts) {
        if (!p.crystal) continue;
        for (let i = 0; i < 3; i++) {
          const a = p.ph * 0.5 + (i * Math.PI) / 3, dx = Math.cos(a) * p.r * 1.8, dy = Math.sin(a) * p.r * 1.8;
          ctx.moveTo(p.x - dx, p.y - dy); ctx.lineTo(p.x + dx, p.y + dy);
        }
      }
      ctx.stroke();
      if (++ticks % 8 === 0) for (let i = 1; i < drift.length - 1; i++) drift[i] = drift[i] * 0.8 + (drift[i - 1] + drift[i + 1]) * 0.1;
      ctx.beginPath(); ctx.moveTo(0, ground + 1);
      for (let i = 0; i < drift.length; i++) ctx.lineTo(i * COL, ground - drift[i]);
      ctx.lineTo(W + COL, ground + 1); ctx.closePath();
      const g = ctx.createLinearGradient(0, ground - capDrift(), 0, ground);
      g.addColorStop(0, '#EDF4FB'); g.addColorStop(1, '#D9E6F3');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(140,172,206,.5)'; ctx.lineWidth = 1; ctx.stroke();
      drawBits(k, '#BFD4EA');
    }

    function rain(k) {
      ctx.strokeStyle = dark ? 'rgba(190,220,245,.45)' : 'rgba(78,124,160,.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (const p of parts) {
        p.x += p.vx * k; p.y += p.vy * k;
        if (p.y >= ground) {
          if (Math.random() < 0.35) bits.push({ x: p.x, y: ground - 1, vx: rnd(-1.3, 1.3), vy: -rnd(1.1, 2.6), life: 1, r: 1.2 });
          make(p);
        }
        if (p.x < -20) p.x = W + 10;
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.2, p.y - p.len);
      }
      ctx.stroke();
      drawBits(k, dark ? '#BEDCF5' : '#6D98B8');
      const bar = H - ground;
      if (bar < 10) return;
      const wet = ctx.createLinearGradient(0, ground, 0, H);
      wet.addColorStop(0, 'rgba(86,142,184,.12)'); wet.addColorStop(1, 'rgba(86,142,184,.03)');
      ctx.fillStyle = wet; ctx.fillRect(0, ground, W, bar);
      ctx.fillStyle = 'rgba(86,142,184,.3)'; ctx.fillRect(0, ground - 0.5, W, 1.5);
      if (drops.length < (16 + 38 * amount) * scale() && Math.random() < 0.25 * amount * k) {
        drops.push({ x: rnd(4, W - 4), y: ground + rnd(4, bar * 0.8), r: rnd(0.9, 2.4), slide: 0 });
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        if (Math.random() < 0.02 * amount) d.r = Math.min(4.2, d.r + 0.12);
        if (d.r > 3.1 && Math.random() < 0.004) d.slide = 0.45;
        d.y += d.slide * k;
        if (d.y > H + 5) { drops.splice(i, 1); continue; }
        ctx.fillStyle = 'rgba(96,150,192,.22)';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(60,108,148,.42)'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0.12 * Math.PI, 0.92 * Math.PI); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.beginPath(); ctx.arc(d.x - d.r * 0.32, d.y - d.r * 0.36, Math.max(0.5, d.r * 0.28), 0, TAU); ctx.fill();
      }
    }

    function shape(p, x, y, s, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = p.c; ctx.beginPath();
      if (p.flower) {
        for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; ctx.moveTo(0, 0); ctx.ellipse(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.55, s * 0.34, a, 0, TAU); }
      } else if (key === 'hemonto') {
        ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.78, s, 0); ctx.quadraticCurveTo(0, s * 0.78, -s, 0);
      } else {
        ctx.moveTo(-s, 0); ctx.bezierCurveTo(-s * 0.4, -s * 0.85, s * 0.7, -s * 0.7, s, -s * 0.1); ctx.bezierCurveTo(s * 0.5, s * 0.1, 0, s * 0.65, -s, 0);
      }
      ctx.fill();
      if (p.flower) { ctx.fillStyle = '#F4B942'; ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, TAU); ctx.fill(); }
      else if (key === 'hemonto') { ctx.strokeStyle = 'rgba(90,60,10,.35)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s * 0.8, 0); ctx.stroke(); }
      ctx.restore();
    }
    function falling(k) {
      ctx.globalAlpha = 0.84;
      const room = (14 + 32 * amount) * scale();
      for (const p of parts) {
        p.ph += 0.022 * k; p.x += (p.vx + Math.sin(p.ph) * 0.5) * k; p.y += p.vy * k; p.rot += p.vr * k;
        if (p.y >= ground - 4) {
          if (p.x > 0 && p.x < W && litter.length < room) litter.push({ x: p.x, y: ground - rnd(1.5, 5), s: p.s, rot: rnd(-0.5, 0.5), c: p.c, flower: p.flower, air: false, vx: 0, vy: 0 });
          make(p);
        }
        shape(p, p.x, p.y, p.s, p.rot);
      }
      for (let i = litter.length - 1; i >= 0; i--) {
        const l = litter[i];
        if (l.air) {
          l.vy += 0.16 * k; l.x += l.vx * k; l.y += l.vy * k; l.rot += l.vx * 0.05 * k; l.vx *= 0.99;
          if (l.y >= ground - 3 && l.vy > 0) { l.y = ground - rnd(1.5, 5); l.air = false; }
          if (l.x < -12 || l.x > W + 12) { litter.splice(i, 1); continue; }
        }
        shape(l, l.x, l.y, l.s, l.rot);
      }
      ctx.globalAlpha = 1;
    }

    function fluff(k) {
      ctx.strokeStyle = dark ? 'rgba(240,240,250,.7)' : 'rgba(132,140,168,.62)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const p of parts) {
        p.ph += 0.016 * k; p.x += (p.vx + Math.sin(p.ph * 1.7) * 0.25) * k; p.y += (p.vy + Math.sin(p.ph) * 0.25) * k;
        if (p.y > ground - 8 || p.x > W + 20) { make(p); if (Math.random() < 0.5) { p.x = -10; p.y = rnd(0, ground * 0.7); } }
        for (let i = 0; i < 7; i++) { const a = (i * TAU) / 7 + p.ph; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r); }
      }
      ctx.stroke();
    }
    function sky(k) {
      const rainy = key === 'borsha';
      for (const c of clouds) {
        c.x += c.v * k;
        if (c.x - 30 * c.s > W) c.x = -70 * c.s;
        ctx.fillStyle = rainy ? (dark ? 'rgba(130,150,170,.16)' : 'rgba(112,138,162,.13)') : (dark ? 'rgba(255,255,255,.08)' : 'rgba(96,156,222,.13)');
        ctx.beginPath();
        for (const [x, y, r] of PUFFS) { ctx.moveTo(c.x + (x + r) * c.s, c.y + (y + 4) * c.s); ctx.arc(c.x + x * c.s, c.y + (y + 4) * c.s, r * c.s, 0, TAU); }
        ctx.fill();
        if (!rainy && !dark) {
          ctx.fillStyle = 'rgba(255,255,255,.45)';
          ctx.beginPath();
          for (const [x, y, r] of PUFFS) { ctx.moveTo(c.x + (x + r - 1) * c.s, c.y + y * c.s); ctx.arc(c.x + x * c.s, c.y + y * c.s, (r - 1) * c.s, 0, TAU); }
          ctx.fill();
        }
      }
    }
    function sun() {
      const x = W * 0.4, y = 28, reach = 70 + 40 * amount;
      const g = ctx.createRadialGradient(x, y, 2, x, y, reach);
      g.addColorStop(0, `rgba(255,172,62,${0.12 + 0.24 * amount})`); g.addColorStop(1, 'rgba(255,172,62,0)');
      ctx.fillStyle = g; ctx.fillRect(x - reach, 0, reach * 2, y + reach);
      ctx.strokeStyle = 'rgba(238,142,52,.5)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = t * 0.005 + (i * TAU) / 10, far = 18 + (i % 2) * 4;
        ctx.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(247,164,56,.6)'; ctx.beginPath(); ctx.arc(x, y, 8.5, 0, TAU); ctx.fill();
      if (reduced) return;
      for (let j = 0; j < 3; j++) { // heat shimmer above the bar
        const rise = (t * 0.35 + j * 16) % 48, yy = ground - 6 - rise;
        ctx.strokeStyle = `rgba(236,128,50,${0.03 + 0.2 * (1 - rise / 48) * amount})`;
        ctx.lineWidth = 1.2; ctx.beginPath();
        for (let xx = 0; xx <= W + 8; xx += 8) { const dy = Math.sin(xx / 17 + t * 0.09 + j * 2) * 1.9; if (xx) ctx.lineTo(xx, yy + dy); else ctx.moveTo(xx, yy + dy); }
        ctx.stroke();
      }
    }
    function stalks() { // kash in Sharat, paddy in Hemanta
      const kash = key === 'shorot';
      for (const s of plants) {
        const sway = Math.sin(t * 0.022 + s.ph) * 3, tx = s.x + s.lean + sway, ty = ground - s.h, dir = s.lean > 0 ? 1 : -1;
        ctx.strokeStyle = kash ? 'rgba(122,138,96,.62)' : 'rgba(176,132,36,.72)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(s.x, ground); ctx.quadraticCurveTo(s.x + s.lean * 0.2, ground - s.h * 0.6, tx, ty); ctx.stroke();
        if (kash) {
          ctx.strokeStyle = dark ? 'rgba(240,240,245,.75)' : 'rgba(156,158,182,.72)';
          ctx.lineWidth = 0.9; ctx.beginPath();
          for (let i = 0; i < 9; i++) {
            const f = i / 9, bx = tx + dir * f * 4, by = ty - 12 + f * 16;
            ctx.moveTo(tx, ty + 6 - f * 10); ctx.quadraticCurveTo(bx + dir * 6, by - 8, bx + dir * (8 + sway), by + 2);
          }
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(216,160,48,.88)';
          for (let i = 0; i < 7; i++) {
            ctx.beginPath(); ctx.ellipse(tx + dir * i * 2.5, ty + i * i * 0.45 + (i % 2) * 2.5, 1.6, 3.4, -dir * (0.4 + i * 0.1), 0, TAU); ctx.fill();
          }
        }
      }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(3, (now - last) / 16.67) : 1;
      last = now;
      sum += dt;
      if (++frames >= 90) {
        const avg = sum / frames;
        if (avg > 1.45) quality = Math.max(0.45, quality - 0.18);
        else if (avg < 1.1) quality = Math.min(1, quality + 0.08);
        sum = frames = 0;
        sync();
      }
      const k = dt * (reduced ? 0.5 : 1);
      t += k;
      ctx.clearRect(0, 0, W, H);
      if (clouds.length) sky(k);
      if (key === 'shit') snow(k);
      else if (key === 'borsha') rain(k);
      else if (key === 'shorot') { stalks(); fluff(k); }
      else {
        if (key === 'grisho') sun();
        if (key === 'hemonto') { haze('226,206,160', 0.2, 90); stalks(); }
        if (key === 'boshonto') for (const b of plants) shape(b, b.x, ground + b.y, b.s, b.rot);
        falling(k);
      }
    }
    const start = () => { if (!raf && !dead && key && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const visibility = () => (document.hidden ? stop() : start());

    /* rubbing near the bar clears snow, water, petals and leaves */
    function wipe(x, y, dx) {
      if (y < ground - 70) return;
      let removed = 0;
      if (kind === 'snow') {
        for (let i = Math.max(0, ((x - 32) / COL) | 0); i <= Math.min(drift.length - 1, ((x + 32) / COL) | 0); i++) {
          if (y < ground - drift[i] - 30) continue;
          const cut = drift[i] * 0.55 * clamp(1 - Math.abs(i * COL - x) / 36, 0, 1);
          drift[i] -= cut; removed += cut;
        }
        if (removed > 5) for (let i = 0; i < 3; i++) bits.push({ x, y: ground - height(x) - 2, vx: rnd(-1.6, 1.6) + clamp(dx * 0.15, -2, 2), vy: -rnd(0.8, 2.4), life: 1, r: rnd(1.2, 2.6) });
      } else if (kind === 'rain') drops = drops.filter(d => (d.x - x) ** 2 + (d.y - y) ** 2 > 676);
      for (const l of litter) {
        if (Math.abs(l.x - x) < 28 && Math.abs(l.y - y) < 44) { removed++; l.air = true; l.vx = clamp(dx * 0.3, -6, 6) + rnd(-1.4, 1.4); l.vy = -rnd(1.4, 3.6); }
      }
      if (removed > 1) swept = performance.now();
    }
    /* is this finger on something that can be swept away? */
    // (just after a sweep the whole bottom strip counts, so a second stroke on cleared ground stays put)
    const onPile = (x, y) => y < ground + 4 && (
      (performance.now() - swept < 2500 && y > ground - 50) ||
      (kind === 'snow' && height(x) > 4 && y > ground - height(x) - 16) ||
      litter.some(l => !l.air && Math.abs(l.x - x) < 24 && y > l.y - 20));
    if (opts.interactive !== false) {
      let px = null, hold = null;
      // a sideways rub that starts on the pile must sweep it, not slide to the next tab
      if (opts.surface) {
        opts.surface.addEventListener('touchstart', e => {
          const f = e.touches[0];
          hold = e.touches.length === 1 && onPile(f.clientX, f.clientY) ? { x: f.clientX, y: f.clientY, side: null } : null;
        }, { passive: true });
        opts.surface.addEventListener('touchmove', e => {
          if (!hold) return;
          if (hold.side === null) hold.side = Math.abs(e.touches[0].clientX - hold.x) >= Math.abs(e.touches[0].clientY - hold.y);
          if (hold.side && e.cancelable) e.preventDefault();
        }, { passive: false });
      }
      const at = (cx, cy) => { const dx = px === null ? 0 : cx - px; px = cx; wipe(cx, cy, dx); };
      addEventListener('touchstart', e => { px = e.touches[0].clientX; }, { passive: true });
      addEventListener('touchmove', e => { if (e.touches.length === 1) at(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
      addEventListener('mousemove', e => { if (e.buttons & 1) at(e.clientX, e.clientY); else px = null; }, { passive: true });
    }
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);

    return {
      resize,
      set(next, amt, isDark) {
        amount = amt;
        dark = !!isDark;
        if (next !== key) {
          key = next; kind = KIND[key] || 'snow';
          parts = []; litter = []; drops = []; bits = [];
          prefill(); scenery();
        }
        if (!W) resize();
        else ground = opts.ground ? opts.ground() : H;
        sync(); start();
      },
      destroy() { dead = true; stop(); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', visibility); },
    };
  };
})();
