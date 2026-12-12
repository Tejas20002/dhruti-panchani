(() => {
  'use strict';

  /* ===== Site settings: fill these in before sharing the link =====
     Leave a value empty ('') to hide it. */
  const SITE = {
    whatsapp: '',     // Dhruti's WhatsApp: country code + number, digits only (e.g. 91 then the 10-digit number)
    phone: '',        // shown in the footer, e.g. '+91 98XXX XXXXX'
    email: '',        // shown in the footer
    instagram: '',    // full profile link, e.g. 'https://www.instagram.com/your.handle/'
    formEndpoint: ''  // optional: a URL that also receives each booking as JSON (Formspree, Google Apps Script…)
  };
  const HELLO = 'Hi! I just checked my calorie score on your website and would like to know more about a personalized diet plan.';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = (!reduce && window.gsap) ? window.gsap : null;
  const fmt = n => Math.round(n).toLocaleString('en-IN');
  const waLink = text => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

  /* ---------- contact links from settings ---------- */
  $$('[data-wa]').forEach(a => { a.href = waLink(HELLO); });
  const fill = (key, href, text) => $$(`[data-${key}]`).forEach(el => {
    const holder = el.closest('[data-optional]') || el;
    if (!SITE[key]) { holder.hidden = true; return; }
    el.href = href;
    if (text && el.hasAttribute('data-text')) el.textContent = text;
  });
  fill('phone', 'tel:' + SITE.phone.replace(/[^\d+]/g, ''), SITE.phone);
  fill('email', 'mailto:' + SITE.email, SITE.email);
  fill('instagram', SITE.instagram);
  $('#year').textContent = String(new Date().getFullYear());

  /* ---------- header ---------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const menuBtn = $('.menu-btn'), navLinks = $('#navLinks');
  const setMenu = open => {
    navLinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  navLinks.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /*calc*/
  const ACT = {
    sedentary: { f: 1.2, label: 'Sedentary' },
    light: { f: 1.375, label: 'Lightly active' },
    moderate: { f: 1.55, label: 'Moderately active' },
    very: { f: 1.725, label: 'Very active' }
  };
  const GOALS = {
    loss: { adj: -300, label: 'Weight Loss', booking: 'Weight loss', note: 'A gentle 300 kcal daily deficit, about 1 kg a month.' },
    maintain: { adj: 0, label: 'Maintain Weight', booking: 'Maintain weight', note: 'Matches what your body burns, so your weight stays steady.' },
    gain: { adj: 300, label: 'Muscle Gain', booking: 'Muscle gain', note: 'A lean 300 kcal surplus. Pair it with regular strength training.' }
  };
  function bmiCategory(b) {
    if (b < 18.5) return { k: 'under', label: 'Underweight' };
    if (b < 25) return { k: 'normal', label: 'Normal' };
    if (b < 30) return { k: 'over', label: 'Overweight' };
    return { k: 'obese', label: 'Obese' };
  }
  // Asian cut-offs (Indian consensus guidelines): overweight from 23, obese from 25
  function asianCategory(b) {
    if (b < 18.5) return { k: 'under', label: 'Underweight' };
    if (b < 23) return { k: 'normal', label: 'Normal' };
    if (b < 25) return { k: 'over', label: 'Overweight' };
    return { k: 'obese', label: 'Obese' };
  }
  function compute(d) {
    const m = d.height / 100;
    const bmi = d.weight / (m * m);
    // Mifflin-St Jeor: 10 × kg + 6.25 × cm − 5 × age, then +5 (men) or −161 (women)
    const bmr = 10 * d.weight + 6.25 * d.height - 5 * d.age + (d.gender === 'male' ? 5 : -161);
    const tdee = bmr * ACT[d.activity].f;
    const floor = d.gender === 'male' ? 1500 : 1200;
    let target = tdee + GOALS[d.goal].adj;
    const floored = target < floor;
    if (floored) target = floor;
    // Dhruti's standard split: 55% carbs, 20% protein, 25% fat (4, 4 and 9 kcal per gram)
    const macros = { p: target * 0.20 / 4, c: target * 0.55 / 4, f: target * 0.25 / 9 };
    return { bmi, cat: bmiCategory(bmi), asian: asianCategory(bmi), bmr, tdee, target, floored, floor, macros,
      low: 18.5 * m * m, high: 24.9 * m * m, highAsian: 22.9 * m * m };
  }
  /*end*/

  /* ---------- BMI gauge ---------- */
  const BMIN = 12, BMAX = 40, CX = 100, CY = 100, R = 80;
  const clampB = b => Math.min(BMAX, Math.max(BMIN, b));
  const ang = b => Math.PI * (1 - (clampB(b) - BMIN) / (BMAX - BMIN));
  const pt = (b, r = R) => [CX + r * Math.cos(ang(b)), CY - r * Math.sin(ang(b))];
  const arc = (a, b) => {
    const [x1, y1] = pt(a), [x2, y2] = pt(b);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const SEGS = [[12, 18.5, '#38bdf8'], [18.5, 25, '#10b981'], [25, 30, '#f59e0b'], [30, 40, '#f43f5e']];
  $('#gaugeArcs').innerHTML = SEGS.map(([a, b, c], i) =>
    `<path d="${arc(a + (i ? .3 : 0), b - (i < 3 ? .3 : 0))}" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"/>`).join('');
  $('#gaugeTicks').innerHTML = [18.5, 25, 30].map(v => {
    const [x, y] = pt(v, R + 17);
    return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}">${v}</text>`;
  }).join('');
  const needle = $('#needle');
  const needleRot = b => (clampB(b) - BMIN) / (BMAX - BMIN) * 180 - 90;
  if (G) G.set(needle, { rotation: 0, svgOrigin: '100 100' });

  /* ---------- calculator ---------- */
  const form = $('#calcForm');
  const KEY = 'dp-calc-v1';
  const LIMITS = {
    age: [18, 80, 'Enter an age between 18 and 80.'],
    height: [120, 230, 'Enter your height in cm, between 120 and 230.'],
    weight: [30, 250, 'Enter your weight in kg, between 30 and 250.']
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      ['gender', 'activity', 'goal'].forEach(k => { if (saved[k]) form.elements[k].value = saved[k]; });
      Object.keys(LIMITS).forEach(k => { if (saved[k]) form.elements[k].value = saved[k]; });
    }
  } catch (e) { /* private mode: nothing saved */ }

  // clear an error as soon as the field is fixed
  Object.keys(LIMITS).forEach(k => form.elements[k].addEventListener('input', () => {
    const el = form.elements[k], [lo, hi] = LIMITS[k], v = parseFloat(el.value);
    if (v >= lo && v <= hi) { el.setAttribute('aria-invalid', 'false'); $('#' + k + 'Err').textContent = ''; }
  }));

  let last = null;
  const results = $('#results'), ctaBox = $('#ctaBox');

  const countTo = (el, to, dec = 0, suffix = '') => {
    const show = v => { el.textContent = (dec ? v.toFixed(dec) : fmt(v)) + suffix; };
    if (!G) { show(to); return; }
    const o = { v: 0 };
    G.to(o, { v: to, duration: 1.1, ease: 'power2.out', onUpdate: () => show(o.v) });
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = { gender: form.elements.gender.value, activity: form.elements.activity.value, goal: form.elements.goal.value };
    let firstBad = null;
    for (const [k, [lo, hi, msg]] of Object.entries(LIMITS)) {
      const el = form.elements[k], v = parseFloat(el.value), bad = !(v >= lo && v <= hi);
      el.setAttribute('aria-invalid', String(bad));
      $('#' + k + 'Err').textContent = bad ? msg : '';
      if (bad && !firstBad) firstBad = el;
      d[k] = v;
    }
    if (firstBad) { firstBad.focus(); return; }
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (err) { /* ignore */ }
    last = { d, r: compute(d) };
    showResults(last);
  });

  function showResults({ d, r }) {
    const wasEmpty = results.classList.contains('is-empty');
    results.classList.remove('is-empty');

    countTo($('#bmiVal'), r.bmi, 1);
    const chip = $('#bmiCat'), chipAs = $('#bmiCatAs');
    chip.className = 'cat-chip c-' + r.cat.k;
    chip.textContent = r.cat.label;
    chipAs.className = 'cat-chip c-' + r.asian.k;
    chipAs.textContent = r.asian.label;
    $('#bmiRange').textContent = `A healthy weight for your height is about ${Math.round(r.low)}–${Math.round(r.high)} kg on the WHO scale, or ${Math.round(r.low)}–${Math.round(r.highAsian)} kg on the Asian scale.`;
    const rot = needleRot(r.bmi);
    if (G) G.to(needle, { rotation: rot, svgOrigin: '100 100', duration: 1.4, ease: 'elastic.out(1, 0.55)' });
    else needle.setAttribute('transform', `rotate(${rot} 100 100)`);

    countTo($('#kcalVal'), Math.round(r.target / 10) * 10);
    $('#goalNote').textContent = r.floored
      ? `Set at ${fmt(r.floor)} kcal, the lowest we suggest without a dietitian's guidance.`
      : GOALS[d.goal].note;
    countTo($('#mP'), r.macros.p, 0, ' g'); countTo($('#mC'), r.macros.c, 0, ' g'); countTo($('#mF'), r.macros.f, 0, ' g');
    $('#bdBmr').textContent = fmt(r.bmr) + ' kcal';
    $('#bdActLabel').textContent = `${ACT[d.activity].label} (× ${ACT[d.activity].f})`;
    $('#bdTdee').textContent = fmt(r.tdee) + ' kcal';
    const adj = Math.round(r.target - r.tdee);
    $('#bdAdj').textContent = (adj > 0 ? '+' : adj < 0 ? '−' : '') + fmt(Math.abs(adj)) + ' kcal';

    ctaBox.hidden = false;
    if (G) {
      if (wasEmpty) G.from('.res-body > *', { y: 16, opacity: 0, duration: .6, stagger: .08, ease: 'power3.out', clearProps: 'all' });
      G.fromTo(ctaBox, { y: 24, opacity: 0, scale: .98 }, { y: 0, opacity: 1, scale: 1, duration: .7, delay: .35, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
    }
    updateAttach();

    // on phones the results sit below the form: bring them into view
    const top = results.getBoundingClientRect().top;
    if (top > window.innerHeight * 0.6 || top < 0) {
      results.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /* ---------- booking ---------- */
  const bform = $('#bookForm'), done = $('#bookDone');
  const pad = n => String(n).padStart(2, '0');
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  $('#bDate').min = today;

  function updateAttach() {
    const el = $('#attach');
    if (!last) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = `Your calculator results will be included: BMI ${last.r.bmi.toFixed(1)} (Asian scale: ${last.r.asian.label}) · ${fmt(Math.round(last.r.target / 10) * 10)} kcal and ${Math.round(last.r.macros.p)} g protein a day`;
  }

  $('#ctaBook').addEventListener('click', () => {
    if (last) bform.elements.goal.value = GOALS[last.d.goal].booking;
    updateAttach();
    setTimeout(() => $('#bName').focus({ preventScroll: true }), reduce ? 0 : 700);
  });

  const B = {
    name: ['bName', v => v.trim().length >= 2, 'Enter your name so Dhruti knows who to call.'],
    phone: ['bPhone', v => { const n = v.replace(/\D/g, ''); return n.length >= 10 && n.length <= 13; }, 'Enter a 10-digit mobile number.'],
    date: ['bDate', v => !!v && v >= today, 'Pick a date from today onwards.'],
    time: ['bTime', v => !!v, 'Choose a time that suits you.'],
    goal: ['bGoal', v => !!v, 'Choose your main goal.']
  };
  Object.values(B).forEach(([id, ok]) => {
    const el = $('#' + id);
    const clear = () => { if (ok(el.value)) { el.setAttribute('aria-invalid', 'false'); $('#' + id + 'Err').textContent = ''; } };
    el.addEventListener('input', clear);
    el.addEventListener('change', clear);
  });

  const niceDate = iso => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };

  bform.addEventListener('submit', async e => {
    e.preventDefault();
    const v = {};
    let firstBad = null;
    for (const [k, [id, ok, msg]] of Object.entries(B)) {
      const el = $('#' + id), bad = !ok(el.value);
      el.setAttribute('aria-invalid', String(bad));
      $('#' + id + 'Err').textContent = bad ? msg : '';
      if (bad && !firstBad) firstBad = el;
      v[k] = el.value.trim();
    }
    if (firstBad) { firstBad.focus(); return; }

    const when = `${niceDate(v.date)}, ${v.time}`;
    let msg = `Hi Dhruti! I'd like to book a consultation call.\n\nName: ${v.name}\nPhone/WhatsApp: ${v.phone}\nPreferred time: ${when}\nMain goal: ${v.goal}`;
    if (last) {
      const { d, r } = last;
      msg += `\n\nMy calculator results: BMI ${r.bmi.toFixed(1)} (WHO: ${r.cat.label}, Asian: ${r.asian.label}), ${fmt(Math.round(r.target / 10) * 10)} kcal/day target, ${Math.round(r.macros.p)} g protein`
           + ` (${d.gender}, ${d.age} yrs, ${d.height} cm, ${d.weight} kg, ${ACT[d.activity].label.toLowerCase()}, goal: ${GOALS[d.goal].label.toLowerCase()})`;
    }
    const url = waLink(msg);
    const first = v.name.split(/\s+/)[0];
    $('#doneWa').href = url;

    if (SITE.formEndpoint) {
      let sent = false;
      try {
        const res = await fetch(SITE.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...v, when, summary: msg }) });
        sent = res.ok;
      } catch (err) { sent = false; }
      if (sent) {
        showDone(`Thanks, ${first}! Your request is in.`, `Dhruti will contact you on ${v.phone} to confirm your call on ${when}. Want a quicker reply? Send it on WhatsApp too.`);
        return;
      }
      showDone(`Almost done, ${first}!`, `We couldn't send your request just now. Tap Open WhatsApp to send it to Dhruti directly.`);
      return;
    }

    const win = window.open(url, '_blank');
    if (win) { try { win.opener = null; } catch (err) { /* ignore */ } }
    showDone(`Thanks, ${first}! Your call request is ready.`,
      win ? `WhatsApp has opened with your details. Tap send so Dhruti can confirm your call on ${when}.`
          : `Tap Open WhatsApp and press send so Dhruti can confirm your call on ${when}.`);
  });

  function showDone(title, text) {
    $('#doneTitle').textContent = title;
    $('#doneText').textContent = text;
    bform.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    if (G) {
      G.from(done.children, { y: 14, opacity: 0, duration: .5, stagger: .07, ease: 'power3.out', clearProps: 'all' });
      G.fromTo('#doneTick', { strokeDashoffset: 48 }, { strokeDashoffset: 0, duration: .6, delay: .25, ease: 'power2.out' });
    }
  }
  $('#doneEdit').addEventListener('click', () => { done.hidden = true; bform.hidden = false; $('#bName').focus(); });

  /* ---------- page motion (GSAP) ---------- */
  if (G) {
    G.from('.hero-copy > *', { y: 26, opacity: 0, duration: .85, stagger: .09, ease: 'power3.out', clearProps: 'all' });
    G.from('.chip', { scale: .8, opacity: 0, duration: .7, delay: .7, stagger: .15, ease: 'back.out(1.8)' });
    G.to('.chip-a', { y: -12, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1.4 });
    G.to('.chip-b', { y: 10, duration: 3.1, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1.8 });
    G.from('.wa-float', { scale: 0, duration: .6, delay: 1.2, ease: 'back.out(2)', clearProps: 'transform' });

    if (window.ScrollTrigger) {
      G.registerPlugin(window.ScrollTrigger);
      $$('.reveal').forEach(el => G.from(el, {
        y: 34, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'all',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      }));
      G.from('.step', {
        y: 40, opacity: 0, duration: .8, stagger: .15, ease: 'power3.out', clearProps: 'all',
        scrollTrigger: { trigger: '.steps', start: 'top 85%', once: true }
      });
      const vertical = () => window.matchMedia('(max-width: 860px)').matches;
      G.fromTo('.steps-fill', { scaleX: vertical() ? 1 : 0, scaleY: vertical() ? 0 : 1 }, {
        scaleX: 1, scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 55%', scrub: .6 }
      });
    }
  }
})();
