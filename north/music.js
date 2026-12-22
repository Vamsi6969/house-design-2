// Background music: a soft tanpura drone, a santoor-like melody in Raag Bhupali (Sa Re Ga Pa Dha, a calm
// five-note evening raga) and a quiet warm pad. It is all made in the browser with Web Audio, so there is no
// audio file to load and nothing to license. Browsers only allow sound after a tap or key press, so it fades in then.
window.HM = (() => {
  const SA = 146.83, f = s => SA * 2 ** (s / 12), rnd = Math.random;   // Sa = D3; s = semitones above Sa
  const MEL = [7, 9, 12, 14, 16, 19, 21, 24, 26, 28];                  // Pa Dha Sa Re Ga Pa Dha Sa' Re' Ga'
  const HOME = [2, 5, 7];                                              // phrases settle on Sa, Pa or upper Sa (places in MEL)
  const TAN = [[-5, .5, 1.25], [0, .42, 1.25], [0, .42, 1.25], [-12, .62, 2]];  // tanpura strings Pa, Sa, Sa, low Sa: semitones, level, gap (s)
  const PADV = [9, 16, 14, 7];                                         // the pad's moving voice: Dha, Ga, Re, Pa
  const LEVEL = .5, KEY = 'hw3-music';

  // Everything that makes sound, built on a live or an offline (test) audio context.
  function engine(c) {
    const sr = c.sampleRate, E = {night: false};
    // a plucked or hammered string (Karplus-Strong): t60 = seconds to die away, bright = how sharp the strike is
    const string = (freq, t60, bright) => {
      const N = Math.max(16, Math.round(sr / freq - .5)), rate = freq * (N + .5) / sr;
      const damp = Math.pow(.001, 1 / (freq * t60)), n = Math.floor(sr * (t60 + .2));
      const buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0), line = new Float32Array(N);
      let lp = 0, m = 0, k = 0, pk = 0;
      for (let i = 0; i < N; i++) { lp += (rnd() * 2 - 1 - lp) * bright; line[i] = lp; m += lp; }
      m /= N; for (let i = 0; i < N; i++) line[i] -= m;
      for (let i = 0; i < n; i++) {
        const j = k + 1 === N ? 0 : k + 1, a = line[k];
        line[k] = damp * .5 * (a + line[j]); d[i] = a; k = j;
        if (Math.abs(a) > pk) pk = Math.abs(a);
      }
      const g = .9 / (pk || 1), fade = Math.floor(sr * .2);
      for (let i = 0; i < n; i++) d[i] *= g * (i > n - fade ? (n - i) / fade : 1);
      return {buf, rate};
    };

    // output: master volume, a tone filter (darker in the evening), a gentle compressor
    const out = c.createGain(), tone = c.createBiquadFilter(), comp = c.createDynamicsCompressor();
    out.gain.value = 0; tone.type = 'lowpass'; tone.frequency.value = 7000; tone.Q.value = .4;
    comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
    out.connect(tone); tone.connect(comp); comp.connect(c.destination);
    // a soft room: reverb made from fading noise
    const verb = c.createConvolver(), ir = c.createBuffer(2, Math.floor(sr * 2.8), sr), wet = c.createGain();
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { lp += (rnd() * 2 - 1 - lp) * .35; d[i] = lp * Math.pow(1 - i / d.length, 3); } }
    verb.buffer = ir; wet.gain.value = .55; verb.connect(wet); wet.connect(out);

    const B = {};
    for (const s of MEL) B[s] = string(f(s), 3.2, .55);
    for (const [s] of TAN) if (!B['t' + s]) B['t' + s] = string(f(s), 6.5, .4);
    const play = (t, b, gain, pan, send, rate = 1) => {
      const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), w = c.createGain();
      s.buffer = b.buf; s.playbackRate.value = b.rate * rate; g.gain.value = gain; p.pan.value = pan; w.gain.value = send;
      s.connect(g); g.connect(p); p.connect(out); g.connect(w); w.connect(verb); s.start(Math.max(t, c.currentTime));
    };

    // the pad: Sa and Pa held, a third voice slowly moving, all softened and gently breathing
    const padF = c.createBiquadFilter(), padG = c.createGain(), padW = c.createGain(), lfo = c.createOscillator(), lfoG = c.createGain();
    padF.type = 'lowpass'; padF.frequency.value = 700; padF.Q.value = .3; padG.gain.value = .045; padW.gain.value = .8;
    padF.connect(padG); padG.connect(out); padG.connect(padW); padW.connect(verb);
    lfo.frequency.value = .05; lfoG.gain.value = 220; lfo.connect(lfoG); lfoG.connect(padF.frequency); lfo.start();
    const voice = s => [-6, 6].map(cents => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f(s); o.detune.value = cents; o.connect(padF); o.start(); return o; });
    voice(0); voice(7); const mv = voice(PADV[0]);

    // the melody: short phrases that wander up and down the raga and come to rest on Sa or Pa
    let tT = 0, tK = 0, mT = 0, pT = 0, pK = 0, left = 0, idx = 4;
    const melody = t => {
      if (left <= 0) { left = 4 + (rnd() * 4 | 0); return (E.night ? 5 : 3) + rnd() * 4; }
      if (left === 1) idx = HOME.reduce((a, b) => Math.abs(b - idx) < Math.abs(a - idx) ? b : a);
      else idx = Math.max(0, Math.min(MEL.length - 1, idx + [-2, -1, -1, 1, 1, 2][rnd() * 6 | 0]));
      const v = (.55 + rnd() * .35) * (E.night ? .8 : 1), b = B[MEL[idx]], pan = (idx - 4.5) / 12;
      // two strings a hair apart, like a santoor's paired strings
      const strike = (tt, vv) => { play(tt, b, .2 * vv, pan - .12, .55, 2 ** (3 / 1200)); play(tt + .006, b, .2 * vv, pan + .12, .55, 2 ** (-3 / 1200)); };
      strike(t, v);
      if (left > 1 && rnd() < .14) { strike(t + .12, v * .6); strike(t + .24, v * .45); }   // a quick santoor roll now and then
      if (left === 1 && idx === 7 && rnd() < .5) play(t + .02, B[MEL[2]], .1 * v, 0, .6);   // end on Sa with its octave
      left--;
      const d = [.6, .9, .9, 1.2, 1.2, 1.8][rnd() * 6 | 0] * (E.night ? 1.35 : 1);
      return left ? d : d + 1.2;
    };
    // a small temple bell (for the pooja room): a few bright partials that ring away slowly
    const bellSend = c.createGain(); bellSend.gain.value = .7; bellSend.connect(verb);
    E.bell = t => {
      const base = f(24);
      [[1, .5, 6.5], [2.01, .22, 4], [2.76, .15, 3], [4.07, .08, 2], [5.4, .05, 1.4]].forEach(([r, g, dk], i) => {
        for (const det of i ? [0] : [-1.1, 1.1]) {
          const o = c.createOscillator(), e = c.createGain();
          o.type = 'sine'; o.frequency.value = base * r + det;
          e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * (i ? .14 : .08), t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + dk);
          o.connect(e); e.connect(out); e.connect(bellSend); o.start(t); o.stop(t + dk + .1);
        }
      });
    };
    E.out = out;
    E.begin = t => { tT = t + .3; mT = t + 1; pT = t + 14; };
    E.schedule = until => {
      while (tT < until) {
        const [s, lv, gap] = TAN[tK];
        play(tT + (rnd() - .5) * .05, B['t' + s], .32 * lv * (.85 + rnd() * .3), [-.25, .1, .2, -.1][tK], .35);
        tT += gap * (E.night ? 1.15 : 1) + (rnd() - .5) * .06; tK = (tK + 1) % 4;
      }
      while (mT < until) mT += melody(mT);
      while (pT < until) { pK = (pK + 1) % PADV.length; for (const o of mv) o.frequency.setTargetAtTime(f(PADV[pK]), pT, 2.5); pT += 16; }
    };
    E.setNight = (v, t) => { E.night = v; tone.frequency.setTargetAtTime(v ? 2600 : 7000, t, 1.5); };
    return E;
  }

  // ---------- live playback, the Music button, and the first tap
  let ctx = null, E = null, want = false, night = false, btn = null;
  const pref = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  const save = v => { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) {} };
  const fade = (to, secs) => { const g = E.out.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + secs); };
  function show() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', want);
    btn.title = want ? 'Music on · tap to turn it off (M)' : 'Play calm background music (M)';
  }
  // An iPhone keeps web-page sound silent while the phone is on silent mode, unless the page asks to be
  // treated like a video. Safari 16.4+ has navigator.audioSession for that; older iPhones get the same effect
  // from a looping silent <audio> element started in the tap.
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let keep = null;
  function session(on) {
    try { if (navigator.audioSession) { navigator.audioSession.type = on ? 'playback' : 'auto'; return; } } catch (e) {}
    if (!IOS) return;
    if (!keep) { keep = new Audio('data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='); keep.loop = true; keep.setAttribute('playsinline', ''); }
    if (on) keep.play().catch(() => {}); else keep.pause();
  }
  const wake = () => ctx.resume().catch(() => {});
  let hintT = 0;
  function start() {
    want = true; show(); session(true);
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { want = false; show(); return; }
      ctx = new AC(); E = engine(ctx); E.setNight(night, 0); E.begin(ctx.currentTime);
      setInterval(() => { if (ctx.state === 'running') E.schedule(ctx.currentTime + .8); }, 150);
    }
    wake(); fade(LEVEL, 4);
    // if the browser still holds the sound back, say how to start it rather than show a silent "on" button
    clearTimeout(hintT);
    hintT = setTimeout(() => { if (want && ctx.state !== 'running' && !document.hidden && opts.blocked) opts.blocked(); }, 1200);
  }
  function stop() {
    want = false; show();
    if (!ctx) return;
    fade(0, 1.2); setTimeout(() => { if (!want) { ctx.suspend(); session(false); } }, 1400);
  }
  let opts = {};
  function bind(b, o) {
    btn = b; opts = o || {}; show();
    b.addEventListener('click', () => { if (want) { stop(); save(false); } else { start(); save(true); } });
    // the first tap or key press anywhere starts it, unless it was turned off on an earlier visit;
    // later taps wake it again if a phone paused it (for example after the screen locked)
    let tried = false;
    const gesture = e => {
      if (btn.contains(e.target)) return;
      if (e.type === 'keydown' && (/^(Escape|Tab|Shift|Control|Alt|Meta)$/.test(e.key) || e.code === 'KeyM')) return;
      if (!tried) { tried = true; if (pref() && !want) { start(); return; } }
      if (want && ctx && ctx.state !== 'running' && !document.hidden) { session(true); wake(); }
    };
    // touchend and click are the taps every browser, iPhone Safari included, accepts for starting sound
    ['touchend', 'click', 'keydown'].forEach(n => addEventListener(n, gesture, true));
    // M turns it on or off
    addEventListener('keydown', e => {
      if (e.code !== 'KeyM' || e.metaKey || e.ctrlKey || e.altKey || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      tried = true; if (want) { stop(); save(false); } else { start(); save(true); }
    });
    // quiet while the page is hidden; a phone may also pause it when the screen locks, and a tap brings it back
    document.addEventListener('visibilitychange', () => {
      if (!ctx || !want) return;
      if (document.hidden) ctx.suspend();
      else ctx.resume().then(() => { const g = E.out.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(LEVEL, t + 2); }).catch(() => {});
    });
  }
  function setNight(v) { night = v; if (E) E.setNight(v, ctx.currentTime); }
  let lastBell = -99;
  function bell() {
    if (!want || !ctx || ctx.state !== 'running' || ctx.currentTime - lastBell < 30) return;
    lastBell = ctx.currentTime; E.bell(ctx.currentTime + .05);
  }

  // test helper: render a stretch offline and measure it (dBFS)
  async function render(secs = 60, bellAt = -1, nightMode = false, keep = false) {
    const c = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100), e = engine(c);
    e.out.gain.value = LEVEL; e.setNight(nightMode, 0); e.begin(0); e.schedule(secs); if (bellAt >= 0) e.bell(bellAt);
    const r = await c.startRendering(), L = r.getChannelData(0), R = r.getChannelData(1), win = [];
    let pk = 0, sum = 0, bad = 0, ws = 0, wn = 0;
    for (let i = 0; i < L.length; i++) {
      const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      if (!(a < 10)) { bad++; continue; }
      pk = Math.max(pk, a); sum += L[i] * L[i] + R[i] * R[i]; ws += L[i] * L[i] + R[i] * R[i];
      if (++wn === 44100) { win.push(Math.sqrt(ws / (2 * wn))); ws = wn = 0; }
    }
    const db = x => +(20 * Math.log10(x)).toFixed(1);
    if (keep) HM.lastRender = r;
    return {peak: db(pk), rms: db(Math.sqrt(sum / (2 * L.length))), loudestSecond: db(Math.max(...win)), quietestSecond: db(Math.min(...win.slice(6))), badSamples: bad};
  }

  return {bind, start, stop, setNight, bell, render, get playing() { return want; }, get state() { return ctx ? ctx.state : 'none'; }};
})();
