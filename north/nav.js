// Walking: collisions, floor heights (steps, stairs, terrace), doors, tap-to-walk and the guided tour.
window.HN = (() => {
  const D = HD, FZ = D.FZ, CZ = D.CZ, CEIL = D.CEIL, S = D.STAIR, H = D.HOUSE;
  const EYE = 5.25, RAD = .75;
  const P = {x: 16.75, y: -6, h: 0, hs: 0, a: Math.PI / 2, p: 0};
  let active = null, cb = {}, keys = {}, joy = {x: 0, y: 0}, goal = null, stuck = 0, room = null, bob = 0, spin = null;
  const [B0, B1] = S.band, PT = D.PORT, TAU = Math.PI * 2, SPIN = 7.5;
  // guided tour pace: walking speed (ft/s), speeding up and slowing down (ft/s²), and the slower turn at stops (s)
  const TV = 3.1, ACC = 2, DEC = 1.5, TSPIN = 10;
  const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  const boxes = [];

  // ---------- colliders
  function build() {
    const add = (x0, y0, x1, y1, z0, z1) => boxes.push({x0, y0, x1, y1, z0, z1});
    for (const w of D.WALLS) {
      const [x0, y0, x1, y1] = w.r, hz = x1 - x0 >= y1 - y0, a0 = hz ? x0 : y0, a1 = hz ? x1 : y1, zb = w.ext ? -1 : FZ;
      const pass = (w.o || []).filter(o => 'DMPOS'.includes(o[2])).sort((p, q) => p[0] - q[0]);
      let cur = a0;
      const seg = (s, e) => { if (e > s) hz ? add(s, y0, e, y1, zb, CEIL) : add(x0, s, x1, e, zb, CEIL); };
      for (const o of pass) { seg(cur, o[0]); cur = o[1]; }
      seg(cur, a1);
    }
    for (const f of D.FURN) {
      if (/^(rug|hob|sinkk|hood|upper|medal)$/.test(f.t)) continue;
      const b = f.lv === 'r' ? CZ : f.lv === 'o' ? .15 : FZ;
      let [x0, y0, x1, y1] = f.t === 'shower' ? f.g : f.r;
      if (f.t === 'dtable') { if (x1 - x0 > y1 - y0) { y0 -= 1.2; y1 += 1.2; } else { x0 -= 1.2; x1 += 1.2; } }
      add(x0, y0, x1, y1, b, b + (f.t === 'tank' ? 9 : 3));
    }
    // stair railing along the flight's outer edge, and round the landing (up there only: you can walk under the landing)
    const lb = S.land[1];
    add(S.xl, B0 - .05, S.x0 - .4, B0 + .2, 0, CZ + 4);
    add(S.x1, B0 - .05, S.xl, B0 + .2, CZ - .6, CZ + 4); add(S.x1 - .1, B0, S.x1 + .2, lb[3], CZ - .6, CZ + 4); add(S.x1, lb[3] - .2, lb[2], lb[3] + .05, CZ - .6, CZ + 4);
    add(0, 11.3, .6, 11.9, -1, CZ - .6); add(0, 16.9, .6, 17.5, -1, CZ - .6);
    // roof parapets (open on the east where the landing meets the roof)
    for (const q of [[5, 14, 33.5, 14.75], [5, 17.5, 5.75, 46.25], [32.75, 14.75, 33.5, 47], [5.75, 46.25, 32.75, 47]]) add(...q, CZ, CZ + 8);
    // portico and pergola posts, compound walls with their two gates, low planters
    for (const q of [[15.65, 10.85, 16.35, 11.55], [21.05, 10.85, 21.75, 11.55], [22.25, .75, 22.75, 1.25], [36.25, .75, 36.75, 1.25], [36.25, 13.4, 36.75, 13.9]]) add(...q, -1, 10);
    const [n0, n1] = D.GATE.n, [e0, e1] = D.GATE.e;
    for (const q of [[-.6, -.6, n0, 0], [n1, -.6, 37.6, 0], [-.6, -.6, 0, e0], [-.6, e1, 0, 50.6], [37, 0, 37.6, 50.6], [0, 50, 37.6, 50.6], ...D.BEDS]) add(...q, -1, 6);
  }
  const hits = (x, y, h) => {
    const z0 = h + .6, z1 = h + 5.6;
    for (const b of boxes) if (b.z1 > z0 && b.z0 < z1 && x + RAD > b.x0 && x - RAD < b.x1 && y + RAD > b.y0 && y - RAD < b.y1) return true;
    return x < -24 || x > 46 || y < -22 || y > 60;
  };

  // ---------- floor heights
  const inH = (x, y) => x > H[0] && x < H[2] && y > H[1] && y < H[3];
  // outside stair at the front: steps climb east (towards x = 0) inside the band B0..B1 from the portico, then the landing in the north-east corner
  const inS = (x, y) => y > B0 && y < B1 && x > S.xl && x < S.x0;
  const onLand = (x, y) => S.land.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
  const stairH = x => x <= S.xl ? CZ : S.z0 + Math.max(1, Math.min(S.n - 1, Math.floor((S.x0 - x) / S.tr) + 1)) * S.r;
  // roads (0), footpaths (3″), paving (2″), the portico steps and landing, and the two steps down from the kitchen's back door
  function ground(x, y) {
    if (x < 0 || y < 0) return (y > -15 && y < -1.2) || (x > -15 && x < -1.2 && y > -15) ? 0 : .25;
    if (x > PT.r[0] && x < PT.r[2] && y > PT.s[2] && y < PT.r[3]) return FZ;
    if (x > PT.st[0] && x < PT.st[1] && y > PT.s[0] && y <= PT.s[2]) return y > PT.s[1] ? 1 : .5;
    if (x > 3.2 && x < 5 && y > 43.5 && y < 46) return x > 4.1 ? 1 : .5;
    return .15;
  }
  function cands(x, y) {
    if (inS(x, y)) return [stairH(x)];
    if (onLand(x, y)) return [CZ, ground(x, y)];
    if (inH(x, y)) return [FZ, CZ];
    return [ground(x, y)];
  }
  const nearest = (c, h) => c.reduce((a, v) => Math.abs(v - h) < Math.abs(a - h) ? v : a);
  function tryMove(nx, ny) {
    const c = cands(nx, ny).filter(v => Math.abs(v - P.h) < 1.25);
    if (!c.length) return false;
    const h = nearest(c, P.h);
    if (hits(nx, ny, h)) return false;
    P.x = nx; P.y = ny; P.h = h; return true;
  }
  function move(dx, dy) {
    if (!dx && !dy) return false;
    if (tryMove(P.x + dx, P.y + dy)) return true;
    return tryMove(P.x + dx, P.y) || tryMove(P.x, P.y + dy);
  }

  // ---------- camera
  function place(dt) {
    P.hs += (P.h - P.hs) * Math.min(1, dt * 9);
    const cam = HW.cam, T = HW.T, e = HW.V(P.x, P.y, P.hs + EYE + Math.sin(bob) * .045);
    const cp = Math.cos(P.p);
    cam.position.copy(e);
    cam.lookAt(e.x + Math.cos(P.a) * cp, e.y + Math.sin(P.p), e.z - Math.sin(P.a) * cp);
    for (const d of HW.doors) d.want = Math.hypot(d.x - P.x, d.y - P.y) < 5 && Math.abs((d.z || 0) - P.h) < 4 ? 1 : 0;
    const r = D.roomAt(P.x, P.y, P.h);
    if (r !== room) { room = r; cb.onRoom && cb.onRoom(r); }
    cb.onPose && cb.onPose(P.x, P.y, P.a, P.h);
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const turnTo = (a, dt, rate) => { const d = wrap(a - P.a); P.a += Math.sign(d) * Math.min(Math.abs(d), rate * dt); return Math.abs(d); };
  const pitchTo = (p, dt) => { P.p += (p - P.p) * Math.min(1, dt * 3); };
  // a gentle turn: eases into the new direction, never faster than max (rad/s)
  const glide = (a, dt, max) => { const d = wrap(a - P.a), s = Math.min(Math.abs(d), Math.min(max, Math.abs(d) * 2.4 + .05) * dt); P.a += Math.sign(d) * s; return Math.abs(d); };
  // a slow full turn on the spot
  function spinStart() { spin = {t: 0, a0: P.a}; goal = null; cb.onSpin && cb.onSpin(true); }
  function spinEnd() { if (!spin) return; spin = null; cb.onSpin && cb.onSpin(false); }
  function spinStep(dt) { spin.t += dt; const k = Math.min(1, spin.t / SPIN); P.a = spin.a0 + ease(k) * TAU; pitchTo(-.04, dt); if (k >= 1) spinEnd(); }

  function walkUpdate(dt) {
    const run = keys.ShiftLeft || keys.ShiftRight ? 1.9 : 1, sp = 6.5 * run * dt;
    let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
    let s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    const turn = (keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight || keys.KeyE ? 1 : 0);
    P.a += turn * 2 * dt;
    const m = Math.hypot(f, s);
    if (m > 1) { f /= m; s /= m; }
    let moved = false;
    if (spin && (m > .05 || turn || goal)) spinEnd();
    if (spin) spinStep(dt);
    if (m > .05) {
      goal = null;
      moved = move((Math.cos(P.a) * f + Math.sin(P.a) * s) * sp, (Math.sin(P.a) * f - Math.cos(P.a) * s) * sp);
    } else if (goal) {
      const dx = goal[0] - P.x, dy = goal[1] - P.y, dd = Math.hypot(dx, dy);
      if (dd < .5) goal = null;
      else {
        const off = turnTo(Math.atan2(dy, dx), dt, 4); pitchTo(-.08, dt);
        if (off < .9) { const st = Math.min(dd, sp); moved = move(dx / dd * st, dy / dd * st); stuck = moved ? 0 : stuck + dt; if (stuck > .5) goal = null; }
      }
    }
    if (moved) bob += dt * 9;
  }

  // ---------- guided tour
  const TOUR = [
    {p: [16.75, -10], look: [18.5, 22, 8], say: ['Welcome home', 'Your north-facing corner home on a 37′ × 50′ plot, with roads on the north and the east. A portico marks the main door with the stair to the roof rising beside it along the front wall, the car parks under a pergola and a stone path runs right round the house. We go in through the walking gate on the north road.']},
    {p: [16.75, -1]}, {p: [16.75, 3.4], look: [5, 11.5, 4], room: 'court'},
    {p: [12.5, 6], look: [30, 5, 3], room: 'parking'},
    {p: [20.4, 8.4]}, {p: [23, 10.4]}, {p: [34.6, 11.1]}, {p: [35.25, 19], look: [35.25, 46, 3.6], room: 'garden', say: ['West side path', 'Behind the car, the 6′ walkway turns down the west side: a 3′6″ stone path between the house and the creeper wall. The septic tank lies under this path, in the north-west half of the plot.']},
    {p: [35.25, 48.5], look: [3, 48.5, 3.4], room: 'garden', say: ['Back path', 'Along the back, a 3′ stone path runs behind the bedrooms and the kitchen, with creepers and small lights on the back wall.']},
    {p: [1.7, 48.5]}, {p: [1.6, 40]}, {p: [2.2, 37.5], look: [3.7, 12, 3.6], room: 'garden', say: ['East side path', 'Up the east side, along the road: the widest path, 5′, with the covered utility at its south end and room for two scooters by the wall. At the front it passes under the stair’s landing. Vastu prefers more open space on the north and east, and this house has 14′ in front and 5′ on the east against 3′6″ on the west and 3′ at the back.']},
    {p: [3.7, 28.5]}, {p: [3.6, 17.2]}, {p: [1.9, 15.6]}, {p: [1.9, 10.2]}, {p: [6, 8.6]}, {p: [11, 6]}, {p: [17.5, 4.2], look: [16.5, 13, 5.4], room: 'portico'},
    {p: [17.35, 8.4]}, {p: [17.25, 11]}, {p: [17.25, 12.55]}, {p: [16.6, 12.55], look: [3, 12.55, 9.6], room: 'stair'},
    {p: [4, 12.55]}, {p: [1.8, 12.55]}, {p: [1.8, 15.9]}, {p: [6.5, 16.1]}, {p: [20, 26], look: [29.9, 43.6, 13], room: 'terrace', spin: 1},
    {p: [6.5, 16.1]}, {p: [1.8, 15.9]}, {p: [1.8, 12.55]}, {p: [4, 12.55]}, {p: [15, 12.55]}, {p: [17.25, 12.6]}, {p: [17.5, 13.3]}, {p: [17.5, 15.6]}, {p: [16.8, 17.6], look: [7, 22.5, 4.2], room: 'living', spin: 1},
    {p: [16.9, 20.5]}, {p: [17.2, 25]}, {p: [17.4, 28.4], look: [9, 31.75, 3], room: 'dining', spin: 1},
    {p: [24, 30.6], look: [24, 36, 4.2], room: 'lobby', spin: 1},
    {p: [23.5, 29]}, {p: [23.5, 26.4]}, {p: [24.2, 23.8], look: [29.5, 22.5, 3], room: 'bed2', spin: 1},
    {p: [23.5, 26.4]}, {p: [23.5, 29.5]}, {p: [25.4, 32]}, {p: [28.4, 32], look: [31.2, 30.2, 2.6], room: 'cbath'},
    {p: [25.4, 32]}, {p: [23.5, 32.6]}, {p: [23.5, 35.4]}, {p: [23.6, 36.8], look: [27.75, 43.5, 3], room: 'bed1', spin: 1},
    {p: [22.4, 39.25]}, {p: [20.2, 39.25]}, {p: [19.3, 40.2], look: [16.6, 44.8, 3.6], room: 'bath1'},
    {p: [20.2, 39.25]}, {p: [22.4, 39.2]}, {p: [23.5, 37]}, {p: [23.5, 32.6]}, {p: [20.2, 32.8]}, {p: [17.2, 33.6]}, {p: [15, 34.6]}, {p: [14.9, 35.4]}, {p: [13.4, 35.4]}, {p: [13.4, 37.6]}, {p: [12.2, 39.5], look: [6.4, 39, 3.4], room: 'kitchen', spin: 1},
    {p: [9.6, 42.8]}, {p: [8.75, 44.6]}, {p: [6.6, 44.75]}, {p: [4.3, 44.75]}, {p: [1.4, 47.9], look: [4.2, 40.6, 2.6], room: 'utility'},
    {p: [-8.6, -8.6], cut: 1}, {p: [-9.4, -9.4], look: [20, 26, 8.5], end: 1, say: ['That’s the whole home', '2 bedrooms, 2 bathrooms, a utility, a portico with the stair to the roof, parking for a car and two scooters, a path right round and the roof terrace. Pick any room to see its size and its Vastu note, or walk around on your own.']},
  ];
  const STOPS = TOUR.map((s, i) => s.look ? i : -1).filter(i => i >= 0);
  const tour = {i: 0, hold: false, t: 0, paused: false, a0: null, free: false, v: 0, w: 0, fading: false};
  // where the walk halts (a stop, or the end before a fade), how far each point is from the next halt, and how fast it can take each corner
  const halts = i => !!(TOUR[i].look || (TOUR[i + 1] && TOUR[i + 1].cut));
  const seg = (i, j) => Math.hypot(TOUR[j].p[0] - TOUR[i].p[0], TOUR[j].p[1] - TOUR[i].p[1]);
  const AHEAD = TOUR.map(() => 0), CORNER = TOUR.map(() => 0);
  for (let i = TOUR.length - 2; i >= 0; i--) AHEAD[i] = halts(i) ? 0 : seg(i, i + 1) + AHEAD[i + 1];
  for (let i = 1; i < TOUR.length - 1; i++) {
    if (halts(i) || TOUR[i].cut) continue;
    const [a, b, c] = [TOUR[i - 1].p, TOUR[i].p, TOUR[i + 1].p];
    CORNER[i] = TV * Math.max(.25, 1 - Math.abs(wrap(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]))) / 2);
  }
  function stopInfo(i) {
    const st = TOUR[i], k = STOPS.indexOf(i), rm = st.room && D.byId[st.room];
    return {i, n: k + 1, of: STOPS.length, room: st.room, spin: !!st.spin, title: st.say ? st.say[0] : rm.n, size: rm ? D.dims(rm) : '', area: rm ? D.area(rm) : 0, text: st.say ? st.say[1] : rm.d, end: !!st.end};
  }
  function simulate(from, to, h) {
    let x = TOUR[from].p[0], y = TOUR[from].p[1];
    for (let k = from + 1; k <= to; k++) {
      if (TOUR[k].cut) { [x, y] = TOUR[k].p; h = nearest(cands(x, y), h); continue; }
      const [tx, ty] = TOUR[k].p, n = Math.ceil(Math.hypot(tx - x, ty - y) / .3);
      for (let j = 1; j <= n; j++) h = nearest(cands(x + (tx - x) * j / n, y + (ty - y) * j / n), h);
      x = tx; y = ty;
    }
    return h;
  }
  function jump(i) {
    tour.i = i; tour.hold = !!TOUR[i].look; tour.t = 0; tour.a0 = null; tour.free = false; tour.v = 0; tour.w = 0;
    P.x = TOUR[i].p[0]; P.y = TOUR[i].p[1]; P.h = P.hs = simulate(0, i, 0);
    if (TOUR[i].look) { const [lx, ly, lz] = TOUR[i].look; P.a = Math.atan2(ly - P.y, lx - P.x); P.p = Math.atan2(lz - P.h - EYE, Math.hypot(lx - P.x, ly - P.y)); cb.onTour && cb.onTour(stopInfo(i)); }
  }
  // fade out, carry on from point i (a new part of the tour), fade back in
  function cutTo(i) {
    tour.fading = true; tour.v = 0; tour.w = 0;
    const go = () => {
      tour.fading = false; if (active !== 'tour') return;
      const [x, y] = TOUR[i].p, n = TOUR[i + 1].p;
      P.x = x; P.y = y; P.h = P.hs = nearest(cands(x, y), .15); P.a = Math.atan2(n[1] - y, n[0] - x); P.p = -.05; tour.i = i + 1;
    };
    cb.onFade ? cb.onFade(go) : go();
  }
  // Next room / Back: a short fade instead of a hard cut
  function fadeJump(k) {
    if (tour.fading) return;
    tour.fading = true;
    const go = () => { tour.fading = false; if (active === 'tour') jump(k); };
    cb.onFade ? cb.onFade(go) : go();
  }
  function tourUpdate(dt) {
    if (tour.paused || tour.fading) return;
    const st = TOUR[tour.i];
    if (!tour.hold) {
      if (st.cut) { tour.w += dt; if (tour.w > .7) cutTo(tour.i); return; }
      const [tx, ty] = st.p, dx = tx - P.x, dy = ty - P.y, dd = Math.hypot(dx, dy), f = st.face;
      // turn gently; a point with face: walk there while looking at that spot (round the dining table)
      const off = dd > .05 ? glide(f ? Math.atan2(f[1] - P.y, f[0] - P.x) : Math.atan2(dy, dx), dt, 1.25) : 0;
      if (dd > .05) pitchTo(f ? -.3 : inS(P.x, P.y) ? .16 : -.05, dt);
      // ease in and out: slower on the stair and while the view is still turning, easing off for each corner and to a halt at each stop
      const corner = halts(tour.i) ? 0 : CORNER[tour.i], ahead = halts(tour.i) ? 0 : AHEAD[tour.i];
      const vmax = Math.max(.3, Math.min((inS(P.x, P.y) ? .7 : 1) * TV * (f ? 1 : Math.max(.2, 1 - off / 1.2)), Math.sqrt(corner * corner + 2 * DEC * dd), Math.sqrt(2 * DEC * (dd + ahead)) + .2));
      tour.v += Math.max(-2.5 * dt, Math.min(ACC * dt, vmax - tour.v));
      const step = tour.v * dt, there = dd <= Math.max(step, .02);
      if (there) { P.x = tx; P.y = ty; } else { P.x += dx / dd * step; P.y += dy / dd * step; bob += dt * tour.v * 1.7; }
      P.h = nearest(cands(P.x, P.y), P.h);
      if (there) {
        if (st.look) { tour.hold = true; tour.t = 0; tour.a0 = null; tour.free = false; tour.v = 0; cb.onTour && cb.onTour(stopInfo(tour.i)); }
        else { tour.i++; tour.w = 0; }
      }
    } else {
      const [lx, ly, lz] = st.look, T0 = 1.6, user = performance.now() - (tour.user || 0) < 2500;
      if (user && tour.a0 !== null) tour.free = true;
      tour.t += dt;
      if (st.spin && !tour.free && tour.t >= T0 && tour.t < T0 + TSPIN) {
        if (tour.a0 === null) tour.a0 = P.a;
        P.a = tour.a0 + ease((tour.t - T0) / TSPIN) * TAU; pitchTo(-.04, dt);
      } else if (!user) { glide(Math.atan2(ly - P.y, lx - P.x), dt, 1); pitchTo(Math.atan2(lz - P.h - EYE, Math.hypot(lx - P.x, ly - P.y)), dt); }
      if (tour.t > (st.end ? 1e9 : st.spin ? T0 + TSPIN + 1.8 : 7)) { if (tour.i < TOUR.length - 1) { tour.i++; tour.hold = false; tour.w = 0; } }
    }
  }

  // ---------- input
  function bindInput(el, joyEl) {
    addEventListener('keydown', e => { if (!active || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => { keys[e.code] = false; });
    addEventListener('blur', () => { keys = {}; });
    let drag = null;
    el.addEventListener('pointerdown', e => { if (!active || e.target.closest('.ui')) return; drag = {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), id: e.pointerId}; });
    el.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const k = e.pointerType === 'touch' ? .006 : .0045;
      P.a += (e.clientX - drag.x) * k; P.p = Math.max(-1, Math.min(.8, P.p + (e.clientY - drag.y) * k));
      drag.x = e.clientX; drag.y = e.clientY;
      if (active === 'tour') tour.user = performance.now(); else if (spin) spinEnd();
    });
    el.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const tap = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6 && performance.now() - drag.t < 450;
      drag = null;
      if (tap && active === 'walk') {
        const hit = HW.pick(e.clientX, e.clientY);
        if (hit && Math.abs(hit.z - P.h) < 1.6 && Math.hypot(hit.x - P.x, hit.y - P.y) < 60) goal = [hit.x, hit.y];
      }
    });
    el.addEventListener('pointercancel', () => { drag = null; });
    if (joyEl) {
      const knob = joyEl.firstElementChild; let jid = null;
      const upd = e => { const r = joyEl.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } joy.x = x; joy.y = y; knob.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
      joyEl.addEventListener('pointerdown', e => { jid = e.pointerId; joyEl.setPointerCapture(jid); upd(e); e.stopPropagation(); });
      joyEl.addEventListener('pointermove', e => { if (e.pointerId === jid) upd(e); });
      const end = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; knob.style.transform = ''; };
      joyEl.addEventListener('pointerup', end); joyEl.addEventListener('pointercancel', end);
    }
  }

  function frame(dt) {
    if (!active) return;
    if (active === 'walk') walkUpdate(dt); else tourUpdate(dt);
    place(dt);
  }

  function setPose(x, y, lx, ly, lv) {
    P.x = x; P.y = y; P.h = P.hs = lv === 'r' ? CZ : nearest(cands(x, y), FZ);
    P.a = Math.atan2(ly - y, lx - x); P.p = -.06; goal = null; room = undefined;
  }
  const eyeOf = (x, y, lx, ly, lv) => { setPose(x, y, lx, ly, lv); const T = HW.T, e = HW.V(P.x, P.y, P.h + EYE), cp = Math.cos(P.p); return {pos: e, look: new T.Vector3(e.x + Math.cos(P.a) * cp * 10, e.y + Math.sin(P.p) * 10, e.z - Math.sin(P.a) * cp * 10)}; };

  return {
    init(el, joyEl, callbacks) { cb = callbacks; build(); bindInput(el, joyEl); HW.onFrame(frame); },
    eyeOf,
    start(sp) { setPose(...sp); active = 'walk'; HW.cam.fov = 68; HW.cam.updateProjectionMatrix(); },
    stop() { active = null; keys = {}; goal = null; spinEnd(); HW.cam.fov = 45; HW.cam.updateProjectionMatrix(); },
    teleport(x, y) { const c = cands(x, y), h = nearest(c, P.h); if (!hits(x, y, h)) { P.x = x; P.y = y; P.h = h; goal = null; return true; } return false; },
    walkTo(x, y) { goal = [x, y]; },
    spin() { if (active === 'walk') { spin ? spinEnd() : spinStart(); } else if (active === 'tour' && tour.hold) { tour.t = 1.6; tour.a0 = null; tour.free = false; tour.user = 0; if (!TOUR[tour.i].spin) { TOUR[tour.i].spin = 2; } } },
    get spinning() { return !!spin; },
    tourStart() { active = 'tour'; tour.paused = false; HW.cam.fov = 66; HW.cam.updateProjectionMatrix(); jump(0); },
    // while walking, tour.i is the stop being walked to, so Next goes there rather than past it
    tourNext() { const k = STOPS.find(i => tour.hold ? i > tour.i : i >= tour.i); if (k !== undefined) fadeJump(k); },
    tourPrev() { const cur = tour.hold ? tour.i : STOPS.filter(i => i < tour.i).pop(); const k = STOPS.filter(i => i < cur).pop(); fadeJump(k !== undefined ? k : STOPS[0]); },
    tourPause(v) { tour.paused = v; },
    get active() { return active; }, get pose() { return {...P}; }, STOPS, TOUR,
  };
})();
