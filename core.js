/* PECO Website House: shared core for index.html and admin.html */
'use strict';
(() => {
  const P = (window.PECO = {});

  /* ---------- DOM ---------- */
  const PROPS = new Set(['value', 'checked', 'disabled', 'hidden', 'selected']);
  P.add = (el, ...kids) => {
    for (const k of kids.flat(4)) if (k !== null && k !== undefined && k !== false && k !== '') el.append(k);
    return el;
  };
  P.h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (PROPS.has(k)) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    return P.add(el, kids);
  };
  P.clear = el => { el.textContent = ''; return el; };

  /* ---------- icons: "~" soft fill, "*" solid ---------- */
  const dot = (x, y, r) => `*M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const box = 'M5 5.5h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7A1.5 1.5 0 0 1 5 5.5z';
  const homeShape = 'M4 11.2l6.9-5.9a1.7 1.7 0 0 1 2.2 0l6.9 5.9V18a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z';
  const mailShape = 'M8.5 6.5H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8.5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z';
  const lampShape = 'M10 7.8c-1.2 1.5-1.9 3.2-1.9 5.1 0 1.7.6 3.2 1.6 4.4h4.6c1-1.2 1.6-2.7 1.6-4.4 0-1.9-.7-3.6-1.9-5.1z';
  const shieldShape = 'M12 3l7.5 2.8v5.4c0 4.7-3.1 8.3-7.5 9.8-4.4-1.5-7.5-5.1-7.5-9.8V5.8z';
  const petal = 'M12 10.6C9.4 9 9 5.6 10.4 3.8L12 5.2l1.6-1.4C15 5.6 14.6 9 12 10.6z';
  const ICONS = {
    tHome: ['~' + homeShape, homeShape, 'M9.4 20.5v-4.6a2.6 2.6 0 0 1 5.2 0v4.6', '*M19.4 1.6c.35 1.85 1.15 2.65 3 3-1.85.35-2.65 1.15-3 3-.35-1.85-1.15-2.65-3-3 1.85-.35 2.65-1.15 3-3z'],
    tContact: ['~' + mailShape, mailShape, 'M7.2 7.6l6.55 4.6 6.55-4.6', '*M13.75 15.9s-3.1-1.75-3.1-3.8c0-1.05.75-1.7 1.65-1.7.6 0 1.15.35 1.45.85.3-.5.85-.85 1.45-.85.9 0 1.65.65 1.65 1.7 0 2.05-3.1 3.8-3.1 3.8z', 'M1.8 10h2.6', 'M1.2 14h3.2'],
    tAbout: ['M10 4.3a2 2 0 0 1 4 0', 'M8.6 7.6c0-2 1.5-3.2 3.4-3.2s3.4 1.2 3.4 3.2', 'M7.8 7.8h8.4', '~' + lampShape, lampShape, 'M8 7.8c-2.9 2-3.5 6.4-.8 9.6', 'M16 7.8c2.9 2 3.5 6.4.8 9.6', 'M7.3 17.4h9.4l.9 3.2H6.4z', '*M12 9.9c1.4 1.7 1.8 2.8 1.3 3.8a1.5 1.5 0 0 1-2.6 0c-.5-1-.1-2.1 1.3-3.8z'],
    tPrivacy: ['~' + shieldShape, shieldShape, '*M9.4 16v-3.7a2.6 2.6 0 0 1 5.2 0V16z'],
    search: [ring(10.8, 10.8, 6.3), 'M15.5 15.5L20 20'],
    menu: ['M4.5 9h14', 'M4.5 15h8.5'],
    back: ['M19 12H5.5', 'M11 6.5L5.5 12l5.5 5.5'],
    close: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'],
    plus: ['M12 5v14', 'M5 12h14'],
    trash: ['M5 7h14', 'M10 7V5.5A1.5 1.5 0 0 1 11.5 4h1A1.5 1.5 0 0 1 14 5.5V7', 'M7 7l.8 11.2a2 2 0 0 0 2 1.8h4.4a2 2 0 0 0 2-1.8L17 7', 'M10 11v5', 'M14 11v5'],
    edit: ['M14.6 5.4l4 4L9 19H5v-4z', 'M12.8 7.2l4 4'],
    up: ['M12 19V5.5', 'M6.5 11L12 5.5l5.5 5.5'],
    down: ['M12 5v13.5', 'M6.5 13l5.5 5.5 5.5-5.5'],
    more: [dot(12, 5.5, 1.5), dot(12, 12, 1.5), dot(12, 18.5, 1.5)],
    drag: [dot(9, 6, 1.3), dot(15, 6, 1.3), dot(9, 12, 1.3), dot(15, 12, 1.3), dot(9, 18, 1.3), dot(15, 18, 1.3)],
    pin: ['M9 4h6l-.8 5.2 3.3 3.3V14h-11v-1.5l3.3-3.3z', 'M12 14v6'],
    paste: ['M9 5H7.5A1.5 1.5 0 0 0 6 6.5v12A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 16.5 5H15', 'M9 4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7H9z'],
    lock: ['M7 11h10a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 7 11z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3', 'M12 14.5v2'],
    external: ['M8 16l9-9', 'M9.5 7H17v7.5'],
    refresh: ['M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9', 'M19.5 4.5V9H15'],
    share: ['M12 15V4.5', 'M8 8.5l4-4 4 4', 'M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1'],
    install: ['M12 4v10.5', 'M8 11l4 4 4-4', 'M5 19.5h14'],
    cloud: ['M7 17.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.8.2 3.8 3.8 0 0 1-.4 7.6', 'M12 11.5V20', 'M9 17l3 3 3-3'],
    copy: ['M10 9h8.5a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z', 'M5.5 15.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1H14a1 1 0 0 1 1 1v1'],
    chevron: ['M9.5 6l6 6-6 6'],
    globe: [ring(12, 12, 8.5), 'M3.5 12h17', 'M12 3.5c2.5 2.5 3.6 5.3 3.6 8.5s-1.1 6-3.6 8.5c-2.5-2.5-3.6-5.3-3.6-8.5s1.1-6 3.6-8.5z'],
    link: ['M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.5 1.5', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5'],
    chat: ['M12 4.5c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-1 0-2-.1-2.9-.4L4.5 20l1.1-3.6c-1.3-1.3-2.1-3-2.1-4.9 0-3.9 3.8-7 8.5-7z', 'M8.5 10.2h7', 'M8.5 13.2h4.5'],
    phone: ['M6.5 4h3l1.6 4.2-2.1 1.5a11 11 0 0 0 5.3 5.3l1.5-2.1 4.2 1.6v3a2 2 0 0 1-2.2 2C11 19 5 13 4.5 6.2A2 2 0 0 1 6.5 4z'],
    sms: ['M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-8l-5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z', dot(8, 11, 1), dot(12, 11, 1), dot(16, 11, 1)],
    mail: [box, 'M4.5 7l7.5 6 7.5-6'],
    card: [box, 'M7 9.5h5', 'M7 13h10', 'M7 15.8h7'],
    flag: ['M5.5 21V4', 'M5.5 5c4-2 7 2 13 0v8.5c-6 2-9-2-13 0'],
    play: ['M6 6h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z', '*M10 9.2v5.6l5-2.8z'],
    camera: ['M5 8h2.5L9 5.5h6L16.5 8H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 8z', ring(12, 13.2, 3.2)],
    send: ['M20.5 4.5l-17 6.8 6 2.2 2.2 6z', 'M9.5 13.5l11-9'],
    briefcase: ['M5 8h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 8z', 'M9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2', 'M3.5 12.5h17'],
    code: ['M8.5 7l-5 5 5 5', 'M15.5 7l5 5-5 5', 'M13.5 5l-3 14'],
    at: [ring(12, 12, 3.5), 'M15.5 8.5v5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8'],
    palette: ['M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.5-1-2.5 0-.9.7-1.6 1.7-1.6h2.2a3.8 3.8 0 0 0 3.8-3.8c0-4.2-3.8-7.4-8.5-7.4z', dot(7.6, 11.5, 1.2), dot(10, 7.8, 1.2), dot(14.6, 7.8, 1.2)],
    's-shit': ['M12 3v18', 'M4.2 7.5l15.6 9', 'M4.2 16.5l15.6-9', 'M9.6 4.2L12 6.4l2.4-2.2', 'M9.6 19.8L12 17.6l2.4 2.2', 'M3.9 10.7l3.1-1-.7-3.2', 'M20.1 13.3l-3.1 1 .7 3.2', 'M20.1 10.7l-3.1-1 .7-3.2', 'M3.9 13.3l3.1 1-.7 3.2'],
    's-borsha': ['M7.5 14a3.6 3.6 0 0 1-.4-7.1 5 5 0 0 1 9.6.4A3.4 3.4 0 0 1 17 14z', 'M8.6 16.8l-1 2.8', 'M12.8 16.8l-1 2.8', 'M17 16.8l-1 2.8'],
    's-grisho': [ring(12, 12, 4.2), 'M12 2.5V5', 'M12 19v2.5', 'M2.5 12H5', 'M19 12h2.5', 'M5.3 5.3l1.8 1.8', 'M16.9 16.9l1.8 1.8', 'M5.3 18.7l1.8-1.8', 'M16.9 7.1l1.8-1.8'],
    's-shorot': ['M8 21c.6-5 2.3-9 5.5-12.5', 'M13.5 8.5c.3-2.6 2.3-4.8 5-5.5', 'M13.5 8.5C12.6 6.2 13 4 14.6 2.5', 'M13.5 8.5c2.3-1 4.8-.6 6.5.8', 'M12.2 10.2c1.8-.7 4 0 5.3 1.7', 'M12.2 10.2c-1.7-1-2.5-3-2-4.8', 'M10.6 12.6c1.5-.2 3 .5 3.8 1.8'],
    's-hemonto': ['M6 21c.8-7 4.8-13 12-16.5', 'M10.6 10.6c-2-.4-3.1-1.9-3.1-3.6 1.8.1 3 1.5 3.1 3.6z', 'M13.4 8.1c-1.3-1.4-1.4-3.3-.6-4.8 1.3 1.1 1.7 3 .6 4.8z', 'M11.4 10.8c1.8.8 3.7.3 4.9-1.1-1.7-.9-3.7-.6-4.9 1.1z', 'M8.7 13.8c-2-.1-3.5-1.3-4-2.9 1.8-.3 3.5.8 4 2.9z', 'M9.2 14c1.6 1.1 3.6 1 5.1 0-1.5-1.3-3.5-1.3-5.1 0z'],
    's-boshonto': [petal, [petal, 'rotate(72 12 12)'], [petal, 'rotate(144 12 12)'], [petal, 'rotate(216 12 12)'], [petal, 'rotate(288 12 12)'], dot(12, 12, 1.5)],
  };
  ICONS.check = ['M5 12.5l4.5 4.5L19 7.5'];

  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v) el.setAttribute(k, v);
    return el;
  };
  P.icon = (name, cls) => {
    const s = node('svg', { viewBox: '0 0 24 24', class: 'i' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true', focusable: 'false' });
    for (const part of ICONS[name] || ICONS.link) {
      const [d, transform] = Array.isArray(part) ? part : [part];
      const mark = d[0];
      s.append(node('path', { d: mark === '~' || mark === '*' ? d.slice(1) : d, class: mark === '~' ? 'tone' : mark === '*' ? 'solid' : '', transform }));
    }
    return s;
  };

  const HOUSE = 'M42.9 10.3a8 8 0 0 1 10.2 0l32 26.4a8 8 0 0 1 2.9 6.2V79a9 9 0 0 1-9 9H17a9 9 0 0 1-9-9V42.9a8 8 0 0 1 2.9-6.2z';
  const pane = (x, y) => `M${x + 4.5} ${y}h12a4.5 4.5 0 0 1 4.5 4.5v8a4.5 4.5 0 0 1-4.5 4.5h-12a4.5 4.5 0 0 1-4.5-4.5v-8a4.5 4.5 0 0 1 4.5-4.5z`;
  const CUTS = pane(24, 44) + pane(51, 44) + pane(24, 67) + 'M51 88V75.5a10.5 10.5 0 0 1 21 0V88z';
  P.logo = cls => {
    const s = node('svg', { viewBox: '0 0 96 96', class: 'logo' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true', focusable: 'false' });
    s.append(node('path', { d: HOUSE, class: 'lh' }), node('path', { d: CUTS, class: 'lc' }));
    return s;
  };

  /* ---------- Bengali calendar (Bangladesh revised) and seasons ---------- */
  P.bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  P.enDigits = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  P.dhaka = () => new Date(Date.now() + 6 * 3600e3); // read with getUTC*
  P.todayISO = () => P.dhaka().toISOString().slice(0, 10);

  const MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];
  const STARTS = [[3, 14], [4, 15], [5, 15], [6, 16], [7, 16], [8, 16], [9, 17], [10, 16], [11, 16], [0, 15], [1, 14], [2, 15]];
  P.bnDate = (d = P.dhaka()) => {
    const y = d.getUTCFullYear(), today = Date.UTC(y, d.getUTCMonth(), d.getUTCDate());
    let best = null;
    for (const yr of [y - 1, y]) {
      STARTS.forEach(([m, day], i) => {
        const start = Date.UTC(i >= 9 ? yr + 1 : yr, m, day);
        if (start <= today && (!best || start > best.start)) best = { start, i, year: yr - 593 };
      });
    }
    return { day: Math.round((today - best.start) / 864e5) + 1, name: MONTHS[best.i], year: best.year, season: Math.floor(best.i / 2) };
  };
  P.dayLabel = () => { const b = P.bnDate(); return `${P.bn(b.day)} ${b.name}`; };
  P.dateLabel = () => `${P.dayLabel()} ${P.bn(P.bnDate().year)}`;

  P.SEASONS = [
    { key: 'grisho', name: 'গ্রীষ্ম', full: 'গ্রীষ্মকাল', months: 'বৈশাখ ও জ্যৈষ্ঠ', tint: '#F29A4A', line: 'রোদ চড়া, ঝরছে কৃষ্ণচূড়ার লাল পাপড়ি। নিচে জমা পাপড়ি আঙুল বুলিয়ে সরাতে পারেন।' },
    { key: 'borsha', name: 'বর্ষা', full: 'বর্ষাকাল', months: 'আষাঢ় ও শ্রাবণ', tint: '#4F86A6', line: 'ঝিরিঝিরি বৃষ্টিতে নিচের বার ভিজে যাচ্ছে। আঙুল ঘষলে পানি মুছে যায়।' },
    { key: 'shorot', name: 'শরৎ', full: 'শরৎকাল', months: 'ভাদ্র ও আশ্বিন', tint: '#4C9BE0', line: 'আকাশে সাদা মেঘ, দুই পাশে কাশফুল, বাতাসে ভাসছে তুলা।' },
    { key: 'hemonto', name: 'হেমন্ত', full: 'হেমন্তকাল', months: 'কার্তিক ও অগ্রহায়ণ', tint: '#D9A23F', line: 'পাকা ধানের সোনালি শিষ আর ঝরা পাতার দিন। জমা পাতা আঙুলে সরানো যায়।' },
    { key: 'shit', name: 'শীত', full: 'শীতকাল', months: 'পৌষ ও মাঘ', tint: '#6F93B8', line: 'কুয়াশার দিন আর ঝরে পড়া তুষার। নিচে জমা তুষার আঙুল ঘষে সরাতে পারেন।' },
    { key: 'boshonto', name: 'বসন্ত', full: 'বসন্তকাল', months: 'ফাল্গুন ও চৈত্র', tint: '#E8707F', line: 'পলাশ-শিমুলের রং আর নতুন পাতার দিন। ঝরা ফুল আঙুলে সরানো যায়।' },
  ];
  P.seasonOf = cfg => {
    if (cfg && cfg.mode !== 'auto' && (!cfg.until || P.todayISO() <= cfg.until)) {
      const s = P.SEASONS.find(x => x.key === cfg.mode);
      if (s) return s;
    }
    return P.SEASONS[P.bnDate().season];
  };

  /* ---------- weather driven intensity (fallback: date seed) ---------- */
  P.CITIES = {
    dhaka: ['ঢাকা', 23.81, 90.41], chattogram: ['চট্টগ্রাম', 22.36, 91.78], rajshahi: ['রাজশাহী', 24.37, 88.6],
    khulna: ['খুলনা', 22.85, 89.54], sylhet: ['সিলেট', 24.89, 91.87], barishal: ['বরিশাল', 22.7, 90.37],
    rangpur: ['রংপুর', 25.75, 89.25], mymensingh: ['ময়মনসিংহ', 24.75, 90.41],
  };
  P.weather = async city => {
    const [, lat, lon] = P.CITIES[city] || P.CITIES.dhaka;
    const key = 'peco:wx:' + lat;
    try {
      const c = JSON.parse(localStorage.getItem(key));
      if (c && c.day === P.todayISO() && Date.now() - c.at < 3 * 3600e3) return c;
    } catch { /* no cache */ }
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&timezone=Asia%2FDhaka&forecast_days=1`;
      const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) return null;
      const d = (await res.json()).daily;
      const w = { day: P.todayISO(), at: Date.now(), rain: +d.precipitation_sum[0] || 0, max: +d.temperature_2m_max[0], min: +d.temperature_2m_min[0] };
      try { localStorage.setItem(key, JSON.stringify(w)); } catch { /* storage off */ }
      return w;
    } catch { return null; }
  };
  P.intensity = (key, cfg, wx) => {
    const fixed = { low: 0.3, mid: 0.62, high: 1 }[cfg && cfg.intensity];
    if (fixed) return fixed;
    let seed = 2166136261;
    for (const c of P.todayISO() + key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
    const r = ((seed >>> 0) % 1000) / 1000;
    if (!wx || !Number.isFinite(wx.max)) return 0.35 + r * 0.5;
    if (key === 'borsha') return wx.rain > 20 ? 1 : wx.rain > 5 ? 0.75 : wx.rain > 0.5 ? 0.5 : 0.3;
    if (key === 'shit') return wx.min <= 11 ? 1 : wx.min <= 14 ? 0.8 : wx.min <= 18 ? 0.55 : 0.4;
    if (key === 'grisho') return wx.max >= 36 ? 1 : wx.max >= 33 ? 0.7 : 0.45;
    return Math.min(1, 0.4 + r * 0.35 + (wx.rain > 5 ? 0.2 : 0));
  };

  /* ---------- colour ---------- */
  P.hex = v => {
    let s = P.enDigits(v || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, '$&$&');
    return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toUpperCase() : '';
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  P.mix = (a, b, t) => {
    const x = rgb(a), y = rgb(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  const lum = h => {
    const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  P.contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  P.palette = (theme, tint) => {
    const paper = P.hex(theme.bg) || '#FFFFFF', accent = P.hex(theme.accent) || '#D97757';
    const dark = P.contrast(paper, '#FFFFFF') > P.contrast(paper, '#000000');
    const ink = dark ? '#F5F3F1' : '#1C1A19';
    let accentInk = accent;
    for (let t = 0.08; t <= 1 && P.contrast(accentInk, paper) < 4.5; t += 0.08) accentInk = P.mix(accent, ink, t);
    return {
      dark,
      '--paper': paper, '--ink': ink, '--accent': accent,
      '--mute': P.mix(ink, paper, 0.36),
      '--line': P.mix(paper, ink, 0.1),
      '--soft': P.mix(paper, ink, 0.045),
      '--on-accent': P.contrast(accent, '#FFFFFF') >= 2.5 ? '#FFFFFF' : '#1C1A19',
      '--accent-ink': accentInk,
      '--accent-soft': P.mix(paper, accent, 0.13),
      '--shell': P.mix(P.mix(paper, ink, 0.05), tint || accent, 0.075),
    };
  };
  P.applyTheme = (theme, season, el = document.documentElement) => {
    const pal = P.palette(theme, season && season.tint);
    for (const [k, v] of Object.entries(pal)) if (k.startsWith('--')) el.style.setProperty(k, v);
    if (el === document.documentElement) {
      el.style.colorScheme = pal.dark ? 'dark' : 'light';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = pal['--shell'];
    }
    return pal;
  };

  /* ---------- links ---------- */
  P.webUrl = v => {
    let s = String(v || '').trim();
    if (!s || /\s/.test(s)) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) {
      if (!/^[^/?#]+\.[^/?#]{2,}/.test(s)) return '';
      s = 'https://' + s;
    }
    try {
      const u = new URL(s);
      return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : '';
    } catch { return ''; }
  };
  const decode = s => { try { return decodeURIComponent(s); } catch { return s; } };
  P.showUrl = u => decode(String(u).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/(index\.html?)?$/i, ''));
  P.cardUrl = u => P.showUrl(u).replace(/^[a-z0-9-]+\.github\.io(?=\/)/i, 'github.io');
  P.urlKey = u => P.showUrl(P.webUrl(u)).toLowerCase();
  P.titleCase = s => s.replace(/[-_.+]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, c => c.toUpperCase());
  P.nameFromUrl = url => {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(x => x && !/\.html?$/i.test(x));
    return P.titleCase(seg.length ? decode(seg[seg.length - 1]) : u.hostname.replace(/^www\./, '').split('.')[0]);
  };

  /* ---------- contacts ---------- */
  P.CONTACTS = {
    whatsapp: { label: 'হোয়াটসঅ্যাপ', icon: 'chat', hint: '8801XXXXXXXXX', msg: 'আগে থেকে লেখা মেসেজ' },
    phone: { label: 'ফোন', icon: 'phone', hint: '+8801XXXXXXXXX' },
    sms: { label: 'এসএমএস', icon: 'sms', hint: '+8801XXXXXXXXX', msg: 'আগে থেকে লেখা মেসেজ' },
    email: { label: 'ইমেইল', icon: 'mail', hint: 'name@example.com', msg: 'ইমেইলের বিষয়' },
    facebook: { label: 'ফেসবুক প্রোফাইল', icon: 'card', hint: 'facebook.com/username', url: true },
    page: { label: 'ফেসবুক পেজ', icon: 'flag', hint: 'facebook.com/pagename', url: true },
    youtube: { label: 'ইউটিউব', icon: 'play', hint: 'youtube.com/@channel', url: true },
    instagram: { label: 'ইনস্টাগ্রাম', icon: 'camera', hint: 'instagram.com/username', url: true },
    telegram: { label: 'টেলিগ্রাম', icon: 'send', hint: 't.me/username', url: true },
    x: { label: 'X (টুইটার)', icon: 'at', hint: 'x.com/username', url: true },
    linkedin: { label: 'লিংকডইন', icon: 'briefcase', hint: 'linkedin.com/in/username', url: true },
    github: { label: 'গিটহাব', icon: 'code', hint: 'github.com/username', url: true },
    website: { label: 'ওয়েবসাইট', icon: 'globe', hint: 'example.com', url: true },
    other: { label: 'অন্য লিঙ্ক', icon: 'link', hint: 'https://…', url: true },
  };
  const waNumber = v => {
    let d = P.enDigits(v).replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    return d.length === 11 && d.startsWith('01') ? '88' + d : d;
  };
  P.contactHref = c => {
    if (!P.CONTACTS[c.type]) return '';
    const v = String(c.value || '').trim(), msg = encodeURIComponent(String(c.msg || '').trim());
    if (c.type === 'whatsapp') { const n = waNumber(v); return n.length >= 8 ? `https://wa.me/${n}${msg ? '?text=' + msg : ''}` : ''; }
    if (c.type === 'phone' || c.type === 'sms') {
      const n = P.enDigits(v).replace(/[^\d+]/g, '');
      if (n.length < 3) return '';
      return c.type === 'phone' ? 'tel:' + n : 'sms:' + n + (msg ? '?body=' + msg : '');
    }
    if (c.type === 'email') return /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(v) ? 'mailto:' + v + (msg ? '?subject=' + msg : '') : '';
    return P.webUrl(v);
  };
  P.contactText = c => {
    if (c.type === 'whatsapp') return '+' + waNumber(c.value);
    if (P.CONTACTS[c.type].url) return P.showUrl(P.webUrl(c.value));
    return c.value;
  };

  /* ---------- data ---------- */
  P.DEFAULTS = {
    site: { name: 'PECO Website House', short: 'PECO WH', bn: 'পেকো ওয়েবসাইট হাউস', greeting: 'আসসালামু আলাইকুম' },
    theme: { bg: '#FFFFFF', accent: '#D97757' },
    season: { mode: 'auto', until: '', intensity: 'auto', city: 'dhaka' },
    owner: { name: '', title: '', photo: '', photoV: 0 },
    about: { title: 'কেন এই বাড়ি', body: '' },
    privacy: { title: 'গোপনীয়তা ও দায়', body: '' },
  };
  P.uid = () => Date.now().toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const keyed = used => (given, seed) => {
    let id = str(given, 40);
    if (!id) {
      let x = 2166136261;
      for (const c of seed) x = Math.imul(x ^ c.codePointAt(0), 16777619);
      id = 'h' + (x >>> 0).toString(36);
    }
    while (used.has(id)) id += '_';
    used.add(id);
    return id;
  };
  P.clean = raw => {
    const d = raw && typeof raw === 'object' ? raw : {};
    const out = { v: 1, rev: Number(d.rev) || 0, updated: str(d.updated, 40) };
    for (const [key, def] of Object.entries(P.DEFAULTS)) {
      const src = d[key] && typeof d[key] === 'object' ? d[key] : {};
      out[key] = {};
      for (const [f, v] of Object.entries(def)) out[key][f] = typeof v === 'number' ? Number(src[f]) || v : typeof src[f] === 'string' ? src[f].slice(0, 30000) : v;
    }
    for (const f of ['name', 'short', 'bn']) out.site[f] = out.site[f].trim() || P.DEFAULTS.site[f];
    out.theme.bg = P.hex(out.theme.bg) || '#FFFFFF';
    out.theme.accent = P.hex(out.theme.accent) || '#D97757';
    if (!/^[\w-]+\.(jpe?g|png|webp)$/i.test(out.owner.photo)) out.owner.photo = P.webUrl(out.owner.photo);
    out.sites = [];
    const siteId = keyed(new Set()), contactId = keyed(new Set());
    for (const s of Array.isArray(d.sites) ? d.sites : []) {
      const url = P.webUrl(s && s.url);
      if (url) out.sites.push({ id: siteId(s.id, url), name: str(s.name, 120).trim() || P.nameFromUrl(url), url, note: str(s.note, 300), icon: P.webUrl(s.icon), pin: !!s.pin, at: str(s.at, 40) });
    }
    out.sites.sort((a, b) => b.pin - a.pin); // pinned links always form the top block
    out.contacts = [];
    for (const c of Array.isArray(d.contacts) ? d.contacts : []) {
      if (c && Object.hasOwn(P.CONTACTS, c.type)) out.contacts.push({ id: contactId(c.id, c.type + str(c.value, 500)), type: c.type, label: str(c.label, 80), value: str(c.value, 500), msg: str(c.msg, 500) });
    }
    return out;
  };
  P.manifest = data => ({
    id: './', name: data.site.name, short_name: data.site.short, description: data.site.bn, lang: 'bn',
    start_url: './', scope: './', display: 'standalone', background_color: data.theme.bg, theme_color: data.theme.bg,
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  });

  /* ---------- search ---------- */
  P.norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  P.index = sites => sites.map((s, i) => {
    const name = P.norm(s.name);
    const words = P.norm(s.name.replace(/([a-z])([A-Z])/g, '$1 $2')).split(' ');
    return { s, i, name, words, join: words.join(''), initials: words.map(w => w[0] || '').join(''), url: P.norm(P.showUrl(s.url)), note: P.norm(s.note) };
  });
  const distance = (a, b) => { // Damerau-Levenshtein (adjacent swaps)
    let two = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
      }
      two = prev; prev = row;
    }
    return prev[b.length];
  };
  const inOrder = (t, s) => { let i = 0; for (const c of s) if (c === t[i]) i++; return i === t.length; };
  const score = (t, e) => {
    if (e.name === t) return 1000;
    if (e.name.startsWith(t)) return 900;
    const w = e.words.findIndex(x => x.startsWith(t));
    if (w >= 0) return 800 - w * 5;
    if (t.length > 1 && e.initials.startsWith(t)) return 700;
    const at = e.name.indexOf(t);
    if (at >= 0) return 600 - Math.min(at, 50);
    if (t.length > 1 && e.join.includes(t)) return 560;
    if (e.url.includes(t)) return 420;
    if (e.note.includes(t)) return 400;
    if (t.length < 3) return 0;
    const max = t.length >= 6 ? 2 : 1;
    let best = max + 1;
    for (const word of e.words) {
      if (word.length + max < t.length) continue;
      best = Math.min(best, distance(t, word.slice(0, t.length)), distance(t, word.slice(0, t.length + 1)));
    }
    if (best <= max) return 320 - best * 60;
    return inOrder(t, e.join) ? 150 : 0;
  };
  P.search = (index, query, limit = 40) => {
    const tokens = P.norm(query).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const whole = tokens.join(' '), out = [];
    for (const e of index) {
      let total = 0;
      for (const t of tokens) {
        const s = score(t, e);
        if (!s) { total = 0; break; }
        total += s;
      }
      if (total) out.push([total / tokens.length + (tokens.length > 1 && e.name.includes(whole) ? 200 : 0) - e.name.length * 0.2 - e.i * 1e-5, e.s]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
  };

  /* ---------- stability: no pinch zoom, no long-press menus ---------- */
  P.stabilize = () => {
    const stop = e => e.preventDefault();
    for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, stop, { passive: false });
    document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
    document.addEventListener('dragstart', stop);
    document.addEventListener('contextmenu', e => {
      if (matchMedia('(pointer: coarse)').matches && !e.target.closest('input, textarea')) e.preventDefault();
    });
  };

  /* ---------- toast ---------- */
  let toastTimer;
  P.toast = (msg, kind = '') => {
    let t = document.getElementById('toast');
    if (!t) { t = P.h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); t.getBoundingClientRect(); }
    t.textContent = msg;
    t.className = 'show ' + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = kind; }, kind === 'bad' ? 4200 : 2600);
  };

  /* ---------- overlays: the Back button closes the top one ---------- */
  const layers = [], waiting = [];
  P.openLayer = close => { layers.push(close); history.pushState({ ...history.state, peco: layers.length }, ''); };
  P.adoptLayer = close => { layers.push(close); };
  P.closeLayer = () => new Promise(done => {
    if (!layers.length) return done();
    waiting.push(done);
    if (waiting.length === 1) history.back();
  });
  addEventListener('popstate', e => {
    const depth = (e.state && e.state.peco) || 0;
    while (layers.length > depth) layers.pop()();
    waiting.splice(0).forEach(fn => fn());
  });

  P.sheet = ({ title, body, actions, onClose }) => {
    let closed = false;
    const close = () => (closed ? Promise.resolve() : P.closeLayer());
    const panel = P.h('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      P.h('div', { class: 'panel-head' }, P.h('h2', { text: title }), P.h('button', { class: 'x', type: 'button', 'aria-label': 'বন্ধ করুন', onclick: close }, P.icon('close'))),
      body, actions ? P.h('div', { class: 'panel-actions' }, actions) : null);
    const wrap = P.h('div', { class: 'sheet' }, P.h('div', { class: 'scrim', onclick: close }), panel);
    document.body.append(wrap);
    wrap.getBoundingClientRect();
    wrap.classList.add('open');
    P.openLayer(() => {
      closed = true;
      if (document.activeElement) document.activeElement.blur();
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 320);
      if (onClose) onClose();
    });
    return { el: panel, close };
  };
  P.confirm = (title, ok, danger, text) => new Promise(resolve => {
    let yes = false;
    const s = P.sheet({
      title,
      body: text ? P.h('p', { class: 'note', text }) : null,
      actions: [
        P.h('button', { class: 'btn', type: 'button', onclick: () => s.close() }, 'থাক'),
        P.h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), type: 'button', onclick: () => { yes = true; s.close(); } }, ok),
      ],
      onClose: () => resolve(yes),
    });
  });
})();
