{
  const D = HD, $ = s => document.querySelector(s), fmt = n => Math.round(n).toLocaleString('en-IN');
  const TOTAL = D.ROOMS.length, touch = matchMedia('(pointer: coarse)').matches;
  const st = {spin: false, mode: null, sel: 'living', visited: new Set(), measure: false, wide: false, night: false, roof: false, ready: false, spawn: null, vb: null, base: null, capMin: false};
  try { JSON.parse(localStorage.getItem('hw3-visited-v1') || '[]').forEach(v => D.byId[v] && st.visited.add(v)); } catch (e) {}

  // ---------- side panel
  const fitOf = rm => !rm.typ ? null : D.area(rm) < rm.typ[0] ? 'Compact' : D.area(rm) > rm.typ[1] ? 'Roomy' : 'Just right';
  const fsize = f => f.sz || D.ft(f.r[2] - f.r[0]) + ' × ' + D.ft(f.r[3] - f.r[1]);
  const furnIn = rm => {
    const seen = new Set();
    return D.FURN.filter(f => !/^(rug|plant|hood|screen)$/.test(f.t) && (f.lv === 'r') === (rm.lv === 'r') && rm.r.some(q => D.inR(q, (f.r[0] + f.r[2]) / 2, (f.r[1] + f.r[3]) / 2)))
      .filter(f => { const k = f.n + fsize(f); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  function card(id) {
    const rm = D.byId[id], a = D.area(rm), T = D.totals, fit = fitOf(rm), fu = furnIn(rm);
    const share = rm.lv ? `${(a / T.plot * 100).toFixed(1)}% of the plot` : `${(a / T.carpet * 100).toFixed(1)}% of the usable floor`;
    $('#card').innerHTML = `<h2>${rm.n}</h2><p class="big">${D.dims(rm)}</p>
      <p class="meta"><b>${fmt(a)} sq ft</b> · ${share}</p>
      ${rm.vz ? `<p class="vz">${rm.vz}</p>` : ''}
      <p class="desc">${rm.d}</p>
      <ul class="chips">${rm.f.map(x => `<li>${x}</li>`).join('')}</ul>
      ${fit ? `<p class="fitv">Size check: <b>${fit}</b>, the usual range is ${rm.typ[0]}–${rm.typ[1]} sq ft.</p>` : ''}
      ${fu.length ? `<dl class="fits">${fu.map(f => `<dt>${f.n}</dt><dd>${fsize(f)}</dd>`).join('')}</dl>` : ''}
      <div class="acts"><button class="pri" data-a="walk">Walk in here</button>${st.mode === 'plan' ? '<button data-a="house">Show in 3D</button>' : '<button data-a="plan">See on the plan</button>'}</div>`;
  }
  function list() {
    const max = 380, order = D.ROOMS.slice().sort((p, q) => (p.lv === 'r' || p.id === 'garden') - (q.lv === 'r' || q.id === 'garden') || D.area(q) - D.area(p));
    $('#list').innerHTML = order.map(rm => {
      const a = D.area(rm), fit = fitOf(rm), bar = rm.lv !== 'r' && rm.id !== 'garden';
      return `<li><button data-r="${rm.id}" class="${rm.id === st.sel ? 'sel' : ''}"><span class="nm${st.visited.has(rm.id) ? ' v' : ''}">${rm.n}</span><span class="ar">${fmt(a)} sq ft</span>
        <span class="sz">${D.dims(rm)}</span><span class="ok${fit === 'Just right' ? ' j' : ''}">${fit || ''}</span>
        ${bar ? `<span class="tr">${rm.typ ? `<i style="left:${rm.typ[0] / max * 100}%;width:${(rm.typ[1] - rm.typ[0]) / max * 100}%"></i>` : ''}<b style="width:${Math.min(100, a / max * 100)}%"></b></span>` : ''}</button></li>`;
    }).join('');
  }
  function split() {
    const T = D.totals, seg = [['Rooms', T.carpet, '#d9b98a', '#26211c'], ['Walls', T.walls, '#2d2a27', '#fff'], ['Open + garden', T.open, '#9fb487', '#1f2a17']];
    $('#bar3').innerHTML = seg.map(([n, v, bg, fg]) => `<div style="width:${v / T.plot * 100}%;background:${bg};color:${fg}" title="${n}: ${fmt(v)} sq ft">${v / T.plot > .12 ? `${n}<span>${fmt(v)} sq ft · ${Math.round(v / T.plot * 100)}%</span>` : `${Math.round(v / T.plot * 100)}%`}</div>`).join('');
  }

  // ---------- explored
  const ring = () => { $('#pv').textContent = st.visited.size; $('#pring').style.strokeDashoffset = 94.25 * (1 - st.visited.size / TOTAL); };
  let toastT;
  function toast(big, small) { const t = $('#toast'); t.innerHTML = `<b>${big}</b><span>${small}</span>`; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  function visit(id, quiet) {
    if (!id || st.visited.has(id)) return;
    st.visited.add(id); try { localStorage.setItem('hw3-visited-v1', JSON.stringify([...st.visited])); } catch (e) {}
    ring(); list();
    if (quiet) return;
    if (st.visited.size === TOTAL) { toast('You have seen every space!', `All ${TOTAL} places explored`); confetti(); }
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('div'); c.className = 'confetti';
    c.innerHTML = Array.from({length: 60}, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#c08a2d', '#6f7f4f', '#c8743f', '#2d2a27', '#e8dfcf'][i % 5]};animation-delay:${Math.random() * .8}s"></i>`).join('');
    $('#stage').appendChild(c); setTimeout(() => c.remove(), 3600);
  }

  // ---------- selection
  function select(id, how = {}) {
    if (!D.byId[id]) return;
    st.sel = id; card(id);
    document.querySelectorAll('#list button').forEach(b => b.classList.toggle('sel', b.dataset.r === id));
    document.querySelectorAll('.lb3').forEach(b => b.classList.toggle('sel', b.dataset.r === id));
    if (st.ready) HW.select(id);
    drawSel();
    if (how.fly && st.ready && st.mode === 'house') { if (D.byId[id].lv === 'r') setRoof(true); HW.focusRoom(id); }
    if (!how.quiet) visit(id);
    if (how.scroll && innerWidth <= 980) $('#card').scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  // ---------- tools per mode
  const btn = (id, label, pressed) => `<button id="${id}"${pressed !== undefined ? ` aria-pressed="${pressed}"` : ''}>${label}</button>`;
  function tools() {
    const m = st.mode, ev = btn('t-night', 'Evening', st.night);
    $('#tools').classList.toggle('pl', m === 'plan');
    $('#tools').innerHTML = m === 'plan' ? btn('t-meas', 'Measure', st.measure) + btn('t-zin', 'Zoom in') + btn('t-zout', 'Zoom out') + btn('t-fit', 'Fit')
      : m === 'house' ? btn('t-front', 'Front view') + btn('t-spin', 'Spin 360°', st.spin) + btn('t-roof', 'Roof', st.roof) + ev + btn('t-home', 'Reset view')
      : btn('t-turn', 'Turn 360°', m === 'walk' ? HN.spinning : undefined) + ev + btn('t-exit', m === 'tour' ? 'End tour' : 'Back to 3D');
  }
  function setRoof(v) { st.roof = v; HW.setRoof(v); tools(); }

  // ---------- modes
  function setMode(m) {
    if (!['house', 'walk', 'tour', 'plan'].includes(m)) m = 'house';
    const prev = st.mode; st.mode = m;
    document.querySelectorAll('.modes a').forEach(a => a.classList.toggle('on', a.dataset.m === m));
    $('#planv').hidden = m !== 'plan'; $('#gl').style.visibility = m === 'plan' ? 'hidden' : '';
    $('#cta').hidden = m !== 'house'; $('#mini').hidden = !(m === 'walk' || m === 'tour'); $('#joy').hidden = m !== 'walk';
    capShow(m === 'tour'); $('#hint').hidden = m !== 'walk'; $('#tip').hidden = true;
    $('#hint').textContent = touch ? 'Drag to turn and look around, or tap Turn 360° to spin on the spot. Use the round pad to move, or tap the floor to walk there.' : 'Drag to turn and look around, or press R (or Turn 360°) to spin on the spot. Move with W A S D or the arrow keys (Shift to run), or click the floor to walk there.';
    tools(); card(st.sel);
    if ($('#load')) $('#load').hidden = m === 'plan';
    if (m === 'plan') { if (st.ready) HW.setPaused(true); planRender(); return; }
    if (!st.ready) return;
    HW.setPaused(false);
    if (m === 'house') {
      HN.stop(); HW.setMode('house'); HW.setRoof(st.roof);
      if (prev === 'walk' || prev === 'tour') HW.home(); else if (prev !== 'plan') HW.home(true);
    } else if (m === 'walk') {
      HN.stop(); HW.setMode('walk');
      const sp = st.spawn || [16.75, 2.5, 17.5, 20]; st.spawn = null;
      const e = HN.eyeOf(...sp);
      HW.flyTo(e.pos, e.look, prev === 'house' ? 1.3 : .01, () => { if (st.mode === 'walk') HN.start(sp); });
      setTimeout(() => { if (st.mode === 'walk') $('#hint').hidden = true; }, touch ? 7000 : 9000);
    } else if (m === 'tour') {
      HN.stop(); HW.setMode('tour'); HN.tourStart(); playing(true);
    }
  }
  const route = () => setMode((location.hash || '#house').slice(1));
  addEventListener('hashchange', route);
  const go = m => { if (location.hash === '#' + m) setMode(m); else location.hash = m; };

  // ---------- plan view
  let svg, ptrs = new Map(), pan = null, meas = null, lastMeas = null;
  function planRender() {
    const pv = $('#planv'); if (pv.hidden || !pv.clientWidth) return;
    const wide = pv.clientWidth > pv.clientHeight * 1.08;
    if (!svg || wide !== st.wide) {
      st.wide = wide; pv.innerHTML = HP.build({wide}); svg = pv.firstElementChild;
      const b = svg.viewBox.baseVal; st.base = {x: b.x, y: b.y, w: b.width, h: b.height}; st.vb = {...st.base};
      drawSel(); if (lastMeas) svg.querySelector('.meas').innerHTML = HP.measMarkup(lastMeas[0], lastMeas[1], st.wide);
    }
    applyVb();
  }
  const applyVb = () => svg && svg.setAttribute('viewBox', [st.vb.x, st.vb.y, st.vb.w, st.vb.h].map(v => v.toFixed(2)).join(' '));
  const svgPt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const planPt = e => { const p = svgPt(e); return HP.inv(p.x, p.y, st.wide); };
  function zoom(k, cx, cy) {
    const v = st.vb, nw = Math.max(6, Math.min(st.base.w * 1.4, v.w * k)), r = nw / v.w;
    if (cx === undefined) { cx = v.x + v.w / 2; cy = v.y + v.h / 2; }
    st.vb = {x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r, w: nw, h: v.h * r}; applyVb();
  }
  function drawSel() { if (svg) svg.querySelector('.sel').innerHTML = HP.selMarkup(st.sel, st.wide); }
  function tipAt(x, y, html) { const t = $('#tip'), r = $('#stage').getBoundingClientRect(); t.innerHTML = html; t.style.left = (x - r.left) + 'px'; t.style.top = (y - r.top) + 'px'; t.hidden = false; }
  const furnTip = f => `<b>${f.n}</b> · ${fsize(f)}`;
  function planEvents() {
    const pv = $('#planv');
    pv.addEventListener('wheel', e => { if (!svg) return; e.preventDefault(); const p = svgPt(e); zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, {passive: false});
    pv.addEventListener('pointerdown', e => {
      if (!svg) return; pv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (st.measure && ptrs.size === 1) { const a = planPt(e); meas = [a, a]; return; }
      pan = {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, vb: {...st.vb}, d: null};
      if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; pan.d = Math.hypot(p.x - q.x, p.y - q.y); pan.c = svgPt({clientX: (p.x + q.x) / 2, clientY: (p.y + q.y) / 2}); }
    });
    pv.addEventListener('pointermove', e => {
      if (!svg) return;
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (meas && ptrs.size === 1) { meas[1] = planPt(e); svg.querySelector('.meas').innerHTML = HP.measMarkup(meas[0], meas[1], st.wide); return; }
      if (pan && ptrs.size === 2 && pan.d) {
        const [p, q] = [...ptrs.values()], d = Math.hypot(p.x - q.x, p.y - q.y); if (d > 0) { st.vb = {...pan.vb}; zoom(pan.d / d, pan.c.x, pan.c.y); } return;
      }
      if (pan && ptrs.size === 1) {
        const s = st.vb.w / svg.clientWidth, s2 = st.vb.h / svg.clientHeight, k = Math.max(s, s2);
        st.vb.x = pan.vb.x - (e.clientX - pan.x0) * k; st.vb.y = pan.vb.y - (e.clientY - pan.y0) * k; applyVb(); return;
      }
      if (e.pointerType === 'mouse') { const g = e.target.closest && e.target.closest('[data-f]'); if (g) tipAt(e.clientX, e.clientY, furnTip(D.FURN[+g.dataset.f])); else $('#tip').hidden = true; }
    });
    const up = e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
      if (meas) { if (Math.hypot(meas[1][0] - meas[0][0], meas[1][1] - meas[0][1]) > .3) lastMeas = meas; else svg.querySelector('.meas').innerHTML = ''; meas = null; return; }
      if (pan && ptrs.size === 0) {
        if (Math.hypot(e.clientX - pan.x0, e.clientY - pan.y0) < 6) {
          const [x, y] = planPt(e), id = D.roomAt(x, y), g = e.target.closest && e.target.closest('[data-f]');
          if (g) tipAt(e.clientX, e.clientY, furnTip(D.FURN[+g.dataset.f])); else $('#tip').hidden = true;
          if (id) select(id, {scroll: !g});
        }
        pan = null;
      }
    };
    pv.addEventListener('pointerup', up); pv.addEventListener('pointercancel', up);
    pv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !ptrs.size) $('#tip').hidden = true; });
    new ResizeObserver(() => { if (st.mode === 'plan') planRender(); }).observe(pv);
  }

  // ---------- minimap
  let me = null;
  function miniBuild() {
    $('#mini').innerHTML = HP.build({mini: true}); me = $('#mini svg .me');
    $('#mini').addEventListener('click', e => {
      if (st.mode !== 'walk') return;
      const s = $('#mini svg'), p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(s.getScreenCTM().inverse());
      const [x, y] = HP.inv(q.x, q.y, false); if (HN.teleport(x, y)) toast('Jumped', D.byId[D.roomAt(x, y)]?.n || 'Outside');
    });
  }

  // ---------- tour caption
  let playingNow = true;
  const PAUSE_I = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const PLAY_I = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
  function playing(v) {
    playingNow = v; HN.tourPause(!v); $('#cap-play').textContent = v ? 'Pause' : 'Play';
    const b = $('#cb-play'); b.innerHTML = v ? PAUSE_I : PLAY_I; b.setAttribute('aria-label', v ? 'Pause' : 'Play'); b.title = v ? 'Pause' : 'Play';
  }
  // The card can be folded into a small bar so the whole view shows; the choice holds until shown again.
  function capShow(on) {
    $('#cap').hidden = !on || st.capMin; $('#capbar').hidden = !on || !st.capMin;
    $('#cap-hide').setAttribute('aria-expanded', String(!st.capMin));
    liftMini();
  }
  function liftMini() {
    const mi = $('#mini'), bar = $('#capbar'); mi.style.bottom = '';
    if (bar.hidden || mi.hidden) return;
    const a = bar.getBoundingClientRect(), b = mi.getBoundingClientRect();
    if (a.right > b.left - 8) mi.style.bottom = (a.height + 22) + 'px';
  }
  function capMin(v) {
    st.capMin = v; capShow(st.mode === 'tour');
    (v ? $('#capbar [data-show]') : $('#cap-hide')).focus({preventScroll: true});
  }
  function onTour(i) {
    $('#cap-t').textContent = i.title; $('#cap-s').textContent = i.size + (i.area ? ` · ${fmt(i.area)} sq ft` : '');
    $('#cap-n').textContent = `Stop ${i.n} of ${i.of}`; $('#cap-p').textContent = i.text; $('#cap-pb').style.width = (i.n / i.of * 100) + '%';
    $('#cap-next').textContent = i.end ? 'Walk on my own' : 'Next room'; $('#cap-end').textContent = i.end ? 'Back to 3D' : 'End tour';
    $('#cap-next').dataset.end = i.end ? 1 : '';
    $('#cb-t').textContent = i.title; $('#cb-n').textContent = `Stop ${i.n} of ${i.of}`;
    const nx = i.end ? 'Walk on my own' : 'Next room'; $('#cb-next').setAttribute('aria-label', nx); $('#cb-next').title = nx;
    liftMini();
    if (i.room) { select(i.room, {quiet: true}); visit(i.room); }
  }

  // ---------- events
  $('.modes').addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); go(a.dataset.m); } });
  $('#list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; select(b.dataset.r, {fly: true}); if (st.mode === 'walk' || st.mode === 'tour') { st.spawn = D.byId[b.dataset.r].sp; if (st.mode === 'walk') HN.start(st.spawn); else go('walk'); } });
  $('#card').addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'walk') { st.spawn = D.byId[st.sel].sp; if (st.mode === 'walk') { HN.start(st.spawn); st.spawn = null; } else go('walk'); }
    else go(a);
    if (innerWidth <= 980) $('#stage').scrollIntoView({behavior: 'smooth'});
  });
  $('#tools').addEventListener('click', e => {
    const id = e.target.closest('button')?.id; if (!id) return;
    if (id === 't-night') { st.night = !st.night; HW.setNight(st.night); HM.setNight(st.night); tools(); }
    if (id === 't-roof') setRoof(!st.roof);
    if (id === 't-home') { st.spin = false; HW.setSpin(false); HW.home(); tools(); }
    if (id === 't-front') { st.spin = false; HW.setSpin(false); setRoof(true); HW.front(); }
    if (id === 't-spin') { st.spin = !st.spin; HW.setSpin(st.spin); tools(); if (st.spin) toast('Spinning 360°', 'Tap Spin 360° again to stop'); }
    if (id === 't-turn') { HN.spin(); tools(); }
    if (id === 't-exit') go('house');
    if (id === 't-meas') { st.measure = !st.measure; $('#planv').classList.toggle('meas', st.measure); tools(); if (!st.measure && svg) { svg.querySelector('.meas').innerHTML = ''; lastMeas = null; } else toast('Measuring tape', 'Drag across the plan to measure'); }
    if (id === 't-zin') zoom(1 / 1.3); if (id === 't-zout') zoom(1.3); if (id === 't-fit') { st.vb = {...st.base}; applyVb(); }
    const nb = document.getElementById(id); if (nb && !nb.contains(document.activeElement)) nb.focus({preventScroll: true});
  });
  $('#go-tour').addEventListener('click', () => go('tour'));
  $('#go-walk').addEventListener('click', () => go('walk'));
  $('#cap-prev').addEventListener('click', () => { HN.tourPrev(); });
  $('#cap-next').addEventListener('click', e => { if (e.currentTarget.dataset.end) { st.spawn = [16.75, -3, 17.5, 20]; go('walk'); } else HN.tourNext(); });
  $('#cap-play').addEventListener('click', () => playing(!playingNow));
  $('#cap-end').addEventListener('click', () => go('house'));
  $('#cap-hide').addEventListener('click', () => capMin(true));
  $('#capbar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-show')) capMin(false); else $('#' + b.id.replace('cb-', 'cap-')).click();
  });
  addEventListener('resize', liftMini);
  $('#lbls').addEventListener('click', e => { const b = e.target.closest('.lb3'); if (b) select(b.dataset.r, {fly: true, scroll: true}); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && (st.mode === 'walk' || st.mode === 'tour')) go('house');
    if (e.code === 'KeyH' && st.mode === 'tour' && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) capMin(!st.capMin);
    if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && (st.mode === 'walk' || st.mode === 'tour') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { HN.spin(); tools(); }
  });
  // 3D clicks in the house view
  const gl = $('#gl'); let down = null;
  gl.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY}; $('#tip').hidden = true; });
  gl.addEventListener('pointerup', e => {
    if (!down || st.mode !== 'house' || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return; down = null;
    const h = HW.pick(e.clientX, e.clientY); if (!h) return;
    if (h.f !== undefined) tipAt(e.clientX, e.clientY, furnTip(D.FURN[h.f]));
    if (h.room) select(h.room, {fly: h.f === undefined, scroll: false});
  });

  // ---------- boot
  split(); list(); ring(); card(st.sel); planEvents(); HM.bind($('#music'), {blocked: () => toast('Music', 'Tap anywhere to start the calm music')});
  route();
  HW.init($('#gl'), $('#lbls')).then(() => {
    st.ready = true; $('#load').remove();
    HN.init($('#stage'), $('#joy'), {
      onRoom: id => { if (st.mode !== 'walk' || !id) return; const rm = D.byId[id]; select(id, {quiet: true}); toast(rm.n, `${D.dims(rm)} · ${fmt(D.area(rm))} sq ft`); visit(id); },
      onPose: (x, y, a) => { if (me) me.innerHTML = HP.meMarkup(x, y, a, false); },
      onTour,
      onFade: fn => { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => f.classList.remove('on'), 80); }, 400); },
      onSpin: v => { const b = document.getElementById('t-turn'); if (b && st.mode === 'walk') b.setAttribute('aria-pressed', v); },
    });
    miniBuild(); select(st.sel, {quiet: true});
    const m = st.mode; st.mode = null; setMode(m);
  }).catch(err => { $('#load-s').textContent = 'The 3D view could not load (' + err.message + '). The plan still works.'; go('plan'); });
}
