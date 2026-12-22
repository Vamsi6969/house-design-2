// 3D house built from HD with three.js r128. 1 unit = 1 foot. Plan (x, y, height) maps to V(x - 18.5, height, 25 - y).
window.HW = (() => {
  const D = HD, FZ = D.FZ, CZ = D.CZ, CEIL = D.CEIL;
  let T, scene, cam, ren, ctl, sun, hemi, root, roofG, selG, host, lblEl, night = false, roofOn = false, mode = 'house', fly = null, paused = false;
  const doors = [], glows = [], lamps = [], flames = [], hooks = [], labels = [];
  let V, M = {};
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- textures and materials
  let aniso = 4;
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const shade = (h, a) => 'rgb(' + hexRgb(h).map(v => Math.max(0, Math.min(255, Math.round(v + a)))).join(',') + ')';
  function tex(w, h, draw, rx = 1, ry = rx) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = aniso; t.repeat.set(rx, ry);
    return t;
  }
  const grid = (base, grout, nx, ny, rx, ry = rx, jit = 10) => tex(256, 256, (g, w, h) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { g.fillStyle = shade(base, (rnd() - .5) * jit); g.fillRect(i * w / nx, j * h / ny, w / nx, h / ny); }
    g.strokeStyle = grout; g.lineWidth = 3;
    for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(i * w / nx, 0); g.lineTo(i * w / nx, h); g.stroke(); }
    for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(0, j * h / ny); g.lineTo(w, j * h / ny); g.stroke(); }
  }, rx, ry);
  const noise = (base, amt, rx) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * amt})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, rx);

  function makeMaterials() {
    const std = (c, r = .8, o = {}) => new T.MeshStandardMaterial(Object.assign({color: c, roughness: r}, o));
    const marble = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#f1e8da'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 120, gr = g.createRadialGradient(x, y, 0, x, y, r), c = rnd() < .5 ? '222,206,184' : '250,246,238'; gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      g.lineCap = 'round';
      for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(170,140,105,${.04 + rnd() * .08})`; g.lineWidth = .6 + rnd() * 2; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { const nx = x + (rnd() - .3) * 200, ny = y + (rnd() - .5) * 160; g.quadraticCurveTo(x + (rnd() - .5) * 120, y + (rnd() - .5) * 120, nx, ny); x = nx; y = ny; } g.stroke(); }
      g.strokeStyle = 'rgba(190,168,138,.45)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    }, .5);
    const wood = (hue, l) => tex(512, 512, (g, w, h) => {
      for (let p = 0; p < 8; p++) {
        const y0 = p * 64; g.fillStyle = `hsl(${hue + rnd() * 4},${34 + rnd() * 8}%,${l + rnd() * 5}%)`; g.fillRect(0, y0, w, 64);
        for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(40,20,8,${.04 + rnd() * .07})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const yy = y0 + rnd() * 64; g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + (rnd() - .5) * 10, w * .6, yy + (rnd() - .5) * 10, w, yy + (rnd() - .5) * 6); g.stroke(); }
        g.fillStyle = 'rgba(30,15,5,.3)'; g.fillRect(0, y0, w, 2);
      }
    }, .25);
    const stone = tex(512, 512, (g, w, h) => {
      let y = 0; while (y < h) { const hh = 18 + rnd() * 30; let x = -rnd() * 60; while (x < w) { const ww = 60 + rnd() * 120; g.fillStyle = shade('#8f877c', (rnd() - .5) * 40); g.fillRect(x, y, ww - 3, hh - 3); x += ww; } y += hh; }
    }, .25);
    const om = tex(256, 384, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6d77e'); gr.addColorStop(1, '#b8862c'); g.fillStyle = '#7a4a1e'; g.fillRect(0, 0, w, h);
      g.fillStyle = gr; g.beginPath(); g.moveTo(24, h); g.lineTo(24, 130); g.quadraticCurveTo(w / 2, -20, w - 24, 130); g.lineTo(w - 24, h); g.fill();
      g.strokeStyle = '#8a5a1e'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#8b2c16'; g.font = 'bold 120px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ॐ', w / 2, 200);
      for (let i = 0; i < 9; i++) { g.fillStyle = '#e8a23a'; g.beginPath(); g.arc(40 + i * 22, 330, 8, 0, 7); g.fill(); }
    });
    const fluted = tex(64, 8, (g, w, h) => { for (let i = 0; i < w; i += 8) { const gr = g.createLinearGradient(i, 0, i + 8, 0); gr.addColorStop(0, '#d9e4e8'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(1, '#b9c9cf'); g.fillStyle = gr; g.fillRect(i, 0, 8, h); } }, 1.4, 1);
    const sky = (a, b, c) => { const t = tex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(.55, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; };
    const trav = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#e4d3b6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '168,138,98' : '250,241,222'},${.05 + rnd() * .12})`; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); }
      for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(140,110,78,.2)'; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 7, 1.2); }
      g.strokeStyle = 'rgba(150,125,92,.6)'; g.lineWidth = 2; for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let y = 0; y < h; y += 128) { const x = (y / 128) % 2 ? w / 2 : 0; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); }
    }, .25);
    const frond = tex(256, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      for (let i = 6; i < w - 6; i += 5) {
        const t = i / w, L = (h / 2 - 3) * Math.sin(Math.min(1, t * 1.1) * Math.PI) * .95 + 3;
        g.strokeStyle = `hsl(${92 + rnd() * 22},${38 + rnd() * 16}%,${24 + rnd() * 13}%)`; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(i, h / 2); g.lineTo(i + 10, h / 2 - L); g.moveTo(i, h / 2); g.lineTo(i + 10, h / 2 + L); g.stroke();
      }
      g.strokeStyle = '#4b6b2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 4, h / 2); g.stroke();
    });
    // rangoli (muggu) of white dots and loops on red oxide, in front of the portico
    const kolam = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#a9452e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f7f1e3'; g.fillStyle = '#f7f1e3'; g.lineWidth = 4;
      const c = w / 2;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.abs(i) + Math.abs(j) <= 4) { g.beginPath(); g.arc(c + i * 30, c + j * 30, 4, 0, 7); g.fill(); }
      for (let r = 1; r <= 4; r++) { g.beginPath(); g.moveTo(c, c - r * 30 + 15); g.lineTo(c + r * 30 - 15, c); g.lineTo(c, c + r * 30 - 15); g.lineTo(c - r * 30 + 15, c); g.closePath(); g.stroke(); }
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.arc(c + Math.cos(a) * 100, c + Math.sin(a) * 100, 16, 0, 7); g.stroke(); }
      g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    }, 1 / 3);
    M = {
      paint: std('#f3ede4', .92), ext: std('#ece6dd', .95), cap: std('#2d2a27', .75), sill: std('#d9d1c4', .6),
      plinth: std('#57504a', .9), marble: std('#ffffff', .32, {map: marble}), btile: std('#ffffff', .5, {map: grid('#a7aea6', '#8c938b', 2, 2, .5)}),
      btw: std('#ffffff', .45, {map: grid('#d7dcd5', '#bfc7be', 1, 2, .5)}), splash: std('#ffffff', .4, {map: grid('#f4f0e8', '#d8d0c3', 4, 8, .5, .5, 6)}),
      pooja: std('#f4e4c4', .9), pav: std('#ffffff', .9, {map: grid('#d6cfc3', '#b9b0a2', 2, 4, .5)}), slab: std('#ffffff', .8, {map: grid('#ebe3d4', '#c4b9a7', 1, 1, 1 / 4.5, .5, 4)}),
      terr: std('#ffffff', .85, {map: grid('#cdb79c', '#ae9a80', 2, 2, .5)}), stone: std('#ffffff', .9, {map: stone}),
      road: std('#ffffff', .95, {map: noise('#45474b', .18, .1)}), foot: std('#cfc7ba', .9), soil: std('#ffffff', 1, {map: noise('#4f3e2f', .3, .2)}),
      ground: std('#d8cdbb', 1), cw: std('#e2dbd0', .95), ceil: std('#f6f2ec', .95),
      wood: std('#ffffff', .6, {map: wood(27, 40)}), oak: std('#ffffff', .6, {map: wood(32, 58)}), teak: std('#ffffff', .55, {map: wood(24, 30)}),
      walnut: std('#ffffff', .55, {map: wood(25, 34)}), soffit: std('#ffffff', .62, {map: wood(27, 40)}), trav: std('#ffffff', .7, {map: trav}),
      bronze: std('#4a3a2c', .45, {metalness: .55}), gold: std('#d9a636', .28, {metalness: .85, emissive: '#5a3a08', emissiveIntensity: .35}),
      trunk: std('#8a7560', .9), leaf: new T.MeshStandardMaterial({map: frond, alphaTest: .45, side: T.DoubleSide, roughness: .85}),
      fab: std('#d6cdbf', .95), fab2: std('#c4b9a9', .95), sofa: std('#9c9183', .97), white: std('#fbfaf7', .35), linen: std('#f4f1ea', .9),
      steel: std('#c3c7ca', .3, {metalness: .7}), black: std('#1e1d1c', .35), granite: std('#2f2c2a', .3), metal: std('#2b2b2d', .5, {metalness: .4}),
      brass: std('#c9a24a', .3, {metalness: .8}), om: std('#ffffff', .5, {map: om, emissive: '#5a3a08', emissiveIntensity: .25}),
      glass: std('#9fbccb', .05, {metalness: .1, transparent: true, opacity: .28, depthWrite: false}),
      fluted: std('#ffffff', .25, {map: fluted, transparent: true, opacity: .72, depthWrite: false}),
      tv: std('#0d1014', .2, {emissive: '#1a2533', emissiveIntensity: .6}), mirror: std('#cfdde2', .05, {metalness: .9}),
      sel: new T.MeshBasicMaterial({color: '#e0a640', transparent: true, opacity: .3, depthWrite: false}),
      lid: std('#b9b2a6', .9), kolam: std('#ffffff', .8, {map: kolam}),
      skyD: sky('#cfe0ea', '#f3ece2', '#f7efe4'), skyN: sky('#46598f', '#b18cb3', '#f3ae86'),
    };
    M.cache = {};
    M.col = (c, r = .6, o) => M.cache[c + r] || (M.cache[c + r] = std(c, r, o));
    M.glow = c => { const m = std('#fff8e8', .6, {emissive: c, emissiveIntensity: 0}); glows.push(m); return m; };
    M.curtain = std('#efe2c9', .95, {transparent: true, opacity: .6, depthWrite: false, emissive: '#6b4a22', emissiveIntensity: 0}); glows.push(M.curtain);
    M.tail = std('#b3261e', .4, {emissive: '#ff2a1a', emissiveIntensity: 0}); glows.push(M.tail);
  }

  // ---------- geometry helpers
  function geoBox(w, h, d) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, sz = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * sz[f][0], uv.getY(i) * sz[f][1]); }
    return g;
  }
  function box(x0, y0, x1, y1, z0, z1, mat, par = root, sh = true) {
    const m = new T.Mesh(geoBox(Math.abs(x1 - x0), Math.abs(z1 - z0), Math.abs(y1 - y0)), mat);
    m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    m.castShadow = sh && !(mat.transparent); m.receiveShadow = true; par.add(m); return m;
  }
  function cyl(x, y, z0, z1, r, mat, par = root, seg = 20, r2 = r) {
    const m = new T.Mesh(new T.CylinderGeometry(r2, r, z1 - z0, seg), mat);
    m.position.copy(V(x, y, (z0 + z1) / 2)); m.castShadow = m.receiveShadow = true; par.add(m); return m;
  }
  function ball(x, y, z, r, mat, par = root, sx = 1, sy = 1, sz = 1) {
    const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), mat); m.position.copy(V(x, y, z)); m.scale.set(sx, sz, sy); m.castShadow = true; par.add(m); return m;
  }
  const grp = (par = root) => { const g = new T.Group(); par.add(g); return g; };
  function bar(a, b, t, mat, par = root) {
    const pa = V(...a), pb = V(...b), m = new T.Mesh(new T.BoxGeometry(t, t, pa.distanceTo(pb)), mat);
    m.position.copy(pa).add(pb).multiplyScalar(.5); par.add(m); m.lookAt(pb); m.castShadow = true; return m;
  }

  // ---------- walls
  function faceMat(x, y) {
    const H = D.HOUSE;
    if (x < H[0] || x > H[2] || y < H[1] || y > H[3]) return M.ext;
    return ({cbath: M.btw, bath1: M.btw, bath2: M.btw, utility: M.btw, pooja: M.pooja})[D.roomAt(x, y)] || M.paint;
  }
  function wallBox(x0, y0, x1, y1, z0, z1, top = M.cap, par = root) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, o = .3;
    const mats = [faceMat(x1 + o, cy), faceMat(x0 - o, cy), top, M.paint, faceMat(cx, y0 - o), faceMat(cx, y1 + o)];
    const m = new T.Mesh(geoBox(x1 - x0, z1 - z0, y1 - y0), mats);
    m.position.copy(V(cx, cy, (z0 + z1) / 2)); m.castShadow = m.receiveShadow = true; par.add(m); return m;
  }

  function buildWalls() {
    for (const w of D.WALLS) {
      const [x0, y0, x1, y1] = w.r, hz = x1 - x0 >= y1 - y0, a0 = hz ? x0 : y0, a1 = hz ? x1 : y1, zb = w.ext ? 0 : FZ;
      const part = (s, e, z0, z1, top) => hz ? wallBox(s, y0, e, y1, z0, z1, top) : wallBox(x0, s, x1, e, z0, z1, top);
      const ops = (w.o || []).slice().sort((p, q) => p[0] - q[0]);
      const solid = (s, e) => {
        if (e - s < .01) return;
        if (!w.glass) return part(s, e, zb, CEIL);
        part(s, e, FZ, FZ + .25); part(s, e, FZ + 7.75, CEIL, M.cap);
        const g = hz ? box(s, y0 + .2, e, y1 - .2, FZ + .25, FZ + 7.75, M.fluted) : box(x0 + .2, s, x1 - .2, e, FZ + .25, FZ + 7.75, M.fluted);
        g.castShadow = false;
        for (let m = s; m <= e + .01; m += (e - s) / Math.max(1, Math.round((e - s) / 1.75))) hz ? box(m - .05, y0 + .15, m + .05, y1 - .15, FZ, FZ + 7.75, M.metal) : box(x0 + .15, m - .05, x1 - .15, m + .05, FZ, FZ + 7.75, M.metal);
      };
      let cur = a0;
      for (const op of ops) { solid(cur, op[0]); cur = op[1]; }
      solid(cur, a1);
      for (const op of ops) opening(w, hz, op, zb, part);
    }
  }

  function opening(w, hz, op, zb, part) {
    const [x0, y0, x1, y1] = w.r, [s, e, k, sill, head, hg = 0, sw = 1] = op;
    const t0 = hz ? y0 : x0, t1 = hz ? y1 : x1, tm = (t0 + t1) / 2;
    const B = (a, b, c, d, z0, z1, m) => hz ? box(a, c, b, d, z0, z1, m) : box(c, a, d, b, z0, z1, m);
    if (head < CEIL - FZ) part(s, e, FZ + head, CEIL, M.cap);
    if (k === 'W' || k === 'V') {
      part(s, e, zb, FZ + sill, M.sill);
      const zA = FZ + sill, zB = FZ + head, f = .18;
      B(s, e, tm - .16, tm + .16, zA, zA + f, M.metal); B(s, e, tm - .16, tm + .16, zB - f, zB, M.metal);
      B(s, s + f, tm - .16, tm + .16, zA, zB, M.metal); B(e - f, e, tm - .16, tm + .16, zA, zB, M.metal);
      if (k === 'W' && e - s > 2.6) B((s + e) / 2 - .06, (s + e) / 2 + .06, tm - .12, tm + .12, zA, zB, M.metal);
      if (k === 'V') for (let z = zA + .3; z < zB - .2; z += .35) B(s, e, tm - .14, tm + .14, z, z + .06, M.metal);
      B(s + f, e - f, tm - .02, tm + .02, zA + f, zB - f, M.glass);
      if (w.ext && !(w.ext === 'y0' && e - s > 6)) {
        const out = w.ext === 'y0' || w.ext === 'x0' ? -1 : 1, f0 = out < 0 ? t0 : t1, f1 = f0 + out * 1.6;
        B(s - .4, e + .4, Math.min(f0, f1), Math.max(f0, f1), zB + .15, zB + .4, M.cap);
      }
      return;
    }
    // doors and openings: threshold
    B(s, e, t0, t1, FZ - .01, FZ + .02, M.granite);
    if (k === 'O') return;
    const fm = k === 'M' ? M.teak : M.walnut;
    B(s - .12, s + .025, t0 - .03, t1 + .03, FZ, FZ + head, fm); B(e - .025, e + .12, t0 - .03, t1 + .03, FZ, FZ + head, fm); B(s - .12, e + .12, t0 - .03, t1 + .03, FZ + head - .02, FZ + head + .12, fm);
    if (k === 'S') {
      // pocket door: the panel slides inside the wall towards the pocket end (hinge value 1 = beyond 'to')
      const wd = e - s, hh = head - .05, th = .12, toE = hg ? 1 : -1, mid = (s + e) / 2, lead = toE > 0 ? s : e;
      const at = (a, t, z) => hz ? V(a, t, z) : V(t, a, z);
      const p0 = at(mid, tm, FZ + hh / 2), p1 = at(mid + toE * (wd - .3), tm, FZ + hh / 2);
      const piv = new T.Group(); piv.position.copy(p0); root.add(piv);
      const leaf = new T.Mesh(hz ? geoBox(wd, hh, th) : geoBox(th, hh, wd), M.oak); leaf.castShadow = true; piv.add(leaf);
      for (const sd of [-1, 1]) {
        const hnd = new T.Mesh(hz ? geoBox(.1, .7, .03) : geoBox(.03, .7, .1), M.brass);
        hnd.position.copy(at(lead + toE * .25, tm + sd * (th / 2 + .015), FZ + 3.4)).sub(p0); piv.add(hnd);
      }
      doors.push({piv, k, cur: 0, want: 0, x: hz ? mid : tm, y: hz ? tm : mid, z: FZ, p0, p1});
      return;
    }
    const face = sw > 0 ? t1 - .1 : t0 + .1;
    const leaves = k === 'P' ? [[s, 0, (e - s) / 2], [e, 1, (e - s) / 2]] : [[hg ? e : s, hg, e - s]];
    for (const [hp, h, wd] of leaves) {
      const piv = new T.Group(); piv.position.copy(hz ? V(hp, face, FZ) : V(face, hp, FZ)); root.add(piv);
      const mat = k === 'M' ? M.teak : k === 'P' ? M.wood : M.oak, hh = head - .05, th = k === 'M' ? .2 : .14;
      const leaf = new T.Mesh(hz ? geoBox(wd - .04, hh, th) : geoBox(th, hh, wd - .04), mat);
      const dir = h ? -1 : 1;
      if (hz) leaf.position.set(dir * wd / 2, hh / 2, 0); else leaf.position.set(0, hh / 2, -dir * wd / 2);
      leaf.castShadow = true; piv.add(leaf);
      const hnd = new T.Mesh(new T.BoxGeometry(hz ? .1 : .3, k === 'M' ? 2.4 : .25, hz ? .3 : .1), M.brass);
      if (hz) hnd.position.set(dir * (wd - .45), k === 'M' ? 3.8 : 3.4, 0); else hnd.position.set(0, k === 'M' ? 3.8 : 3.4, -dir * (wd - .45));
      piv.add(hnd);
      if (k === 'P') { const pan = new T.Mesh(hz ? geoBox(wd - .5, 2.2, .18) : geoBox(.18, 2.2, wd - .5), M.brass); pan.position.copy(leaf.position).setY(4.6); piv.add(pan); }
      const sign = (hz ? (h ? -1 : 1) : (h ? 1 : -1)) * sw;
      const cx = hz ? (s + e) / 2 : tm, cy = hz ? tm : (s + e) / 2;
      doors.push({piv, sign, cur: 0, want: 0, x: cx, y: cy, k, z: FZ});
    }
  }

  // ---------- floors, stair, roof
  const PARAPET = [[5, 14, 33.5, 14.75], [5, 17.5, 5.75, 46.25], [32.75, 14.75, 33.5, 47], [5.75, 46.25, 32.75, 47]];
  function buildShell() {
    const H = D.HOUSE;
    const pl = new T.Mesh(geoBox(H[2] - H[0] + .2, FZ, H[3] - H[1] + .2), [M.plinth, M.plinth, M.marble, M.plinth, M.plinth, M.plinth]);
    pl.position.copy(V((H[0] + H[2]) / 2, (H[1] + H[3]) / 2, FZ / 2 - .01)); pl.receiveShadow = true; root.add(pl);
    for (const rm of D.ROOMS) {
      if (rm.lv) continue;
      const mat = /bath/.test(rm.id) ? M.btile : M.marble;
      for (const q of rm.r) { const m = box(q[0], q[1], q[2], q[3], FZ - .02, FZ + .003, mat, root, false); m.userData.room = rm.id; }
    }
    buildStair();
    // roof slab with a parapet all round, open on the east where the stair's landing meets it
    { const q = H, m = new T.Mesh(geoBox(q[2] - q[0], CZ - CEIL, q[3] - q[1]), [M.ext, M.ext, M.terr, M.ceil, M.ext, M.ext]);
      m.position.copy(V((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (CEIL + CZ) / 2)); m.castShadow = m.receiveShadow = true; roofG.add(m); }
    for (const q of PARAPET) box(q[0], q[1], q[2], q[3], CZ, CZ + 3, M.ext, roofG);
    for (const q of PARAPET) box(q[0] - .08, q[1] - .08, q[2] + .08, q[3] + .08, CZ + 3, CZ + 3.2, M.cap, roofG);
    // slatted teak screen on the front parapet, above bedroom 2's window
    for (let x = 24.2; x < 29.4; x += .55) box(x, 13.72, x + .2, 14.02, CZ + .6, CZ + 5, M.teak, roofG);
    box(24, 13.7, 29.6, 14.05, CZ + 5, CZ + 5.2, M.cap, roofG);
    buildPortico();
    buildFacade();
    // accents inside: TV wall panel, kitchen splash, headboard panels
    box(5.75, 20.15, 5.95, 24.85, FZ, FZ + 9.2, M.walnut);
    box(5.75, 36.75, 5.8, 40, FZ + 2.9, FZ + 5, M.splash); box(5.75, 40, 5.8, 43, FZ + 2.9, FZ + 3.55, M.splash);
    box(9.75, 46.2, 12.75, 46.25, FZ + 2.9, FZ + 5, M.splash);
    box(24.15, 46.05, 31.35, 46.25, FZ, FZ + 8.5, M.wood); box(25.9, 27.05, 32.1, 27.25, FZ, FZ + 8.5, M.wood);
    // fill-lights for evening and for walking inside, and outside under the portico, the pergola and the sunshade
    for (const [x, y, z] of [[14, 20, 9.6], [13, 31.5, 9.6], [10.5, 41.5, 9.6], [8, 17.5, 8], [27, 21, 9.6], [27, 40, 9.6], [18.25, 41.5, 9.4], [30, 30.75, 9.4], [24, 30.75, 9.4], [18.75, 12, 8.6], [29, 6, 8.4], [3.2, 43, 7.8]]) {
      const l = new T.PointLight('#ffd9a8', 0, 20, 2); l.position.copy(V(x, y, z)); root.add(l); lamps.push(l);
    }
  }

  // bronze railing along a polyline of handrail points [x, y, z]
  function rail(pts, par = root) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      bar(a, b, .13, M.bronze, par);
      for (const dz of [-.75, -1.5, -2.25]) bar([a[0], a[1], a[2] + dz], [b[0], b[1], b[2] + dz], .05, M.bronze, par);
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; box(x - .05, y - .05, x + .05, y + .05, z - 3, z, M.bronze, par); }
    }
  }

  // outside stair at the front, where the tulasi kota stood: open stone treads on two steel stringers, climbing east from the portico along the north wall,
  // then a landing in the north-east corner that turns south over the east path onto the roof
  function buildStair() {
    const S = D.STAIR, r = S.r, tr = S.tr, [b0, b1] = S.band, lb = S.land[1];
    const top = M.col('#ece3d3', .55), led = M.glow('#ffc76e'), steel = M.col('#3a3936', .4);
    for (let k = 1; k < S.n; k++) {
      const xb = S.x0 - (k - 1) * tr, xa = xb - tr, z = S.z0 + k * r;
      if (z < 2.3) box(xa, b0, xb, b1, 0, z - .17, M.cw);
      box(xa, b0 - .04, xb + .05, b1, z - .17, z, top);
      box(xb + .05, b0 + .12, xb + .08, b1 - .06, z - .14, z - .06, led, root, false);
    }
    for (const y of [b0 + .4, b1 - .4]) bar([S.x0 - tr, y, S.z0 + r - .45], [S.xl, y, CZ - .9], .4, steel);
    // the landing: a slab on a beam and two slim columns by the east boundary, high enough to walk under
    for (const q of S.land) { box(q[0], q[1], q[2], q[3], CZ - .55, CZ - .08, M.cw); box(q[0], q[1] - .04, q[2] + .05, q[3] + .04, CZ - .08, CZ, top); }
    box(0, 11, .6, 17.5, CZ - 1.3, CZ - .55, M.cw);
    for (const y of [11.3, 16.9]) box(0, y, .6, y + .6, 0, CZ - 1.3, M.cw);
    rail([[S.x0 - tr * .5, b0 + .07, S.z0 + r + 3], [S.xl, b0 + .07, CZ + 3], [S.x1 + .07, b0 + .07, CZ + 3], [S.x1 + .07, lb[3] - .07, CZ + 3], [lb[2] - .07, lb[3] - .07, CZ + 3]]);
  }

  // portico: a cantilevered slab over the steps and the stone landing; a pergola over the car; a sunshade over the utility
  function buildPortico() {
    const P = D.PORT, [x0, y0, x1, y1] = P.r, z0 = P.z, [st0, st1] = P.st, [s0, s1, s2] = P.s;
    const stp = M.col('#e6dccb', .55);
    box(x0, s2, x1, y1, 0, FZ, stp); box(st0, s1, st1, s2, 0, 1, stp); box(st0, s0, st1, s1, 0, .5, stp);
    for (const x of [15.65, 21.05]) { box(x, 10.85, x + .7, 11.55, 0, z0, M.trav); box(x - .08, 10.77, x + .78, 11.63, FZ, FZ + .35, M.cap); }
    // two steps down from the kitchen's back door (east wall) to the utility
    box(4.1, 43.5, 5, 46, 0, 1, stp); box(3.2, 43.5, 4.1, 46, 0, .5, stp);
    const m = new T.Mesh(geoBox(x1 - x0 + .5, .75, y1 - y0 + .3), [M.ext, M.ext, M.terr, M.soffit, M.ext, M.ext]);
    m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2 - .15, z0 + .375)); m.castShadow = m.receiveShadow = true; roofG.add(m);
    box(x0 - .25, y0 - .34, x1 + .25, y0 - .1, z0 - .2, z0 + .8, M.cap, roofG);
    const dl = M.glow('#ffd49a');
    for (const x of [16.9, 18.75, 20.6]) for (const y of [10.4, 12.6]) { const d = cyl(x, y, z0 - .04, z0 + .01, .18, dl, roofG, 14); d.castShadow = false; }
    // pergola over the car: teak posts and beams, slats and a clear sheet
    const [g0, g1, g2, g3] = D.PERG, zp = 9.2;
    for (const [x, y] of [[22.25, .75], [36.25, .75], [36.25, g3 - .6]]) box(x, y, x + .5, y + .5, 0, zp + .7, M.teak);
    box(g0, .7, g2, 1.3, zp, zp + .7, M.teak, roofG); box(g0, g3 - .4, g2, g3, zp, zp + .7, M.teak, roofG);
    for (let x = g0 + .25; x <= g2; x += 2.45) box(x - .15, g1, x + .15, g3, zp + .7, zp + 1.2, M.teak, roofG);
    for (let y = g1 + .6; y < g3; y += .85) box(g0, y - .07, g2, y + .07, zp + 1.2, zp + 1.36, M.wood, roofG);
    { const s = box(g0, g1, g2, g3, zp + 1.37, zp + 1.41, M.glass, roofG); s.castShadow = false; }
    // sunshade over the utility, off the east wall
    box(...D.SHADE, 8.7, 9.05, M.ext, roofG);
  }

  // front of the house: travertine round the main door, curtains, a light by the door
  function buildFacade() {
    const zt = D.PORT.z;
    for (const [a, b, z0, z1] of [[15.05, 15.75, 0, zt], [19.25, 19.95, 0, zt], [15.75, 19.25, FZ + 8.1, zt]]) box(a, 13.8, b, 14, z0, z1, M.trav);
    box(11.6, 14.8, 14.65, 14.84, FZ + 3.1, FZ + 6.9, M.curtain, root, false);
    box(7.1, 14.8, 9.9, 14.84, FZ + 3.1, FZ + 6.9, M.curtain, root, false);
    box(21.7, 14.8, 24.5, 14.84, FZ + 3.1, FZ + 6.9, M.curtain, root, false);
    box(20.15, 13.72, 20.45, 13.98, FZ + 5.4, FZ + 6.3, M.glow('#ffc47a'), root, false);
  }

  function palm(x, y, h, lx, ly) {
    const pa = V(x, y, 0), pb = V(x + lx, y + ly, h), len = pa.distanceTo(pb);
    const tk = new T.Mesh(new T.CylinderGeometry(.36, .62, len, 10), M.trunk);
    tk.position.copy(pa).add(pb).multiplyScalar(.5); tk.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pb.clone().sub(pa).normalize()); tk.castShadow = true; root.add(tk);
    const crown = new T.Group(); crown.position.copy(pb); root.add(crown);
    const g1 = new T.PlaneGeometry(4.4, 1.7).rotateX(-Math.PI / 2), g2 = new T.PlaneGeometry(4, 1.4).rotateX(-Math.PI / 2);
    for (let k = 0; k < 11; k++) {
      const piv = new T.Group(); piv.rotation.y = k / 11 * Math.PI * 2 + rnd() * .3; crown.add(piv);
      const a1 = new T.Group(); a1.rotation.z = .25 + rnd() * .3; piv.add(a1);
      const s1 = new T.Mesh(g1, M.leaf); s1.position.x = 2.2; a1.add(s1);
      const a2 = new T.Group(); a2.position.x = 4.3; a2.rotation.z = -.7 - rnd() * .4; a1.add(a2);
      const s2 = new T.Mesh(g2, M.leaf); s2.position.x = 1.95; a2.add(s2);
    }
    for (let k = 0; k < 4; k++) ball(x + lx + Math.cos(k * 1.6) * .45, y + ly + Math.sin(k * 1.6) * .45, h - .45, .3, M.col('#6f5328', .8));
  }

  // ---------- site
  function plantBed(q, n, hmin, hmax) {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([q[0] + .35 + rnd() * (q[2] - q[0] - .7), q[1] + .35 + rnd() * (q[3] - q[1] - .7), hmin + rnd() * (hmax - hmin)]);
    return pts;
  }
  // a gate leaf hinged at (hx, hy), running along dir ('+x', '+y' or '-y') for len; it swings open into the plot as you come near
  function gate(hx, hy, dir, len, sign) {
    const piv = new T.Group(); piv.position.copy(V(hx, hy, 0)); root.add(piv);
    const al = dir === '+x' ? [1, 0] : dir === '+y' ? [0, 1] : [0, -1];
    const part = (a0, a1, z0, z1, t, mat) => {
      const w = a1 - a0, c = (a0 + a1) / 2, m = new T.Mesh(al[0] ? geoBox(w, z1 - z0, t) : geoBox(t, z1 - z0, w), mat);
      m.position.set(al[0] * c, (z0 + z1) / 2, -al[1] * c); m.castShadow = true; piv.add(m);
    };
    part(0, len, .35, .55, .16, M.metal); part(0, len, 4.7, 4.9, .16, M.metal); part(0, len, 2.5, 2.62, .1, M.metal);
    part(0, .18, .35, 4.9, .16, M.metal); part(len - .18, len, .35, 4.9, .16, M.metal);
    for (let a = .42; a < len - .2; a += .36) part(a - .03, a + .03, .55, 4.7, .07, M.metal);
    part(.25, len - .25, 3.1, 4.3, .05, M.teak);
    doors.push({piv, sign, cur: 0, want: 0, x: hx + al[0] * len / 2, y: hy + al[1] * len / 2, k: 'G', z: 0});
  }
  function buildSite() {
    const W = D.PW, L = D.PD;
    const g = new T.Mesh(new T.PlaneGeometry(500, 500), M.ground); g.rotation.x = -Math.PI / 2; g.position.y = -.05; g.receiveShadow = true; scene.add(g);
    // the north road along the front and the east road down the side, each with footpaths
    box(-90, -15, 120, -1.2, -.1, 0, M.road, root, false); box(-15, -1.2, -1.2, 120, -.1, 0, M.road, root, false);
    box(-90, -1.2, -15, 0, 0, .25, M.foot); box(-1.2, -1.2, 120, 0, 0, .25, M.foot); box(-1.2, 0, 0, 120, 0, .25, M.foot);
    box(-90, -19, 120, -15, 0, .25, M.foot); box(-19, -15, -15, 120, 0, .25, M.foot);
    const lane = M.col('#e9e4da');
    for (let x = -88; x < 118; x += 7) if (x + 3.5 < -15 || x > -1.2) box(x, -8.3, x + 3.5, -7.9, 0, .01, lane, root, false);
    for (let y = 1; y < 118; y += 7) box(-8.3, y, -7.9, y + 3.5, 0, .01, lane, root, false);
    // paving: front court and parking, the stone walk from the gate, the side paths and the utility floor
    box(0, 0, W, 14, 0, .15, M.pav, root, false);
    box(D.GATE.n[0], 0, D.GATE.n[1], D.PORT.s[0], .15, .19, M.slab, root, false);
    for (const q of D.byId.garden.r) box(q[0], q[1], q[2], q[3], 0, .15, M.slab, root, false);
    box(...D.byId.utility.r[0], 0, .15, M.btile, root, false);
    box(15.25, 5.9, 18.25, 8.9, .19, .2, M.kolam, root, false);
    // sump and septic tank lids
    box(...D.SUMP, .15, .21, M.lid, root, false); box(D.SUMP[0] + 1.4, D.SUMP[1] + .9, D.SUMP[0] + 2.6, D.SUMP[1] + 1.7, .21, .25, M.metal, root, false);
    box(...D.SEPTIC, .15, .2, M.lid, root, false);
    for (const y of [22.2, 24.4]) box(34.6, y, 35.9, y + 1.3, .2, .23, M.metal, root, false);
    // compound walls: low walls with railings on the two road sides, solid walls on the west and south; stone pillars at the gates and corners
    const bars = [];
    const roadWall = (x0, y0, x1, y1) => {
      box(x0, y0, x1, y1, 0, 3, M.cw); box(x0 - .05, y0 - .05, x1 + .05, y1 + .05, 3, 3.2, M.cap);
      const ax = x1 - x0 > y1 - y0, a0 = ax ? x0 : y0, a1 = ax ? x1 : y1, m = ax ? (y0 + y1) / 2 : (x0 + x1) / 2;
      for (let a = a0 + .25; a < a1 - .1; a += .4) bars.push(ax ? [a, m] : [m, a]);
      ax ? box(x0, m - .06, x1, m + .06, 5, 5.18, M.metal) : box(m - .06, y0, m + .06, y1, 5, 5.18, M.metal);
    };
    roadWall(.6, -.4, 13.8, 0); roadWall(19.7, -.4, 36.4, 0); roadWall(-.4, 11.2, 0, 29.4); roadWall(-.4, 30.6, 0, 49.4);
    for (const q of [[37, .6, 37.4, L + .4], [.6, L, 37, L + .4]]) { box(...q, 0, 5, M.cw); box(q[0] - .05, q[1], q[2] + .05, q[3], 5, 5.2, M.cap); }
    { const bm = new T.InstancedMesh(new T.CylinderGeometry(.045, .045, 1.8, 6), M.metal, bars.length), m4 = new T.Matrix4();
      bars.forEach((p, i) => { m4.makeTranslation(...V(p[0], p[1], 4.1).toArray()); bm.setMatrixAt(i, m4); }); bm.castShadow = true; root.add(bm); }
    const lamp = M.glow('#ffd08a');
    for (const q of [[-.6, -.6, .6, 1], [13.8, -.6, 15, .6], [18.5, -.6, 19.7, .6], [36.4, -.6, 37.6, .6], [-.6, 10, .6, 11.2], [-.6, 29.4, .6, 30.6], [-.6, L - .6, .6, L + .6]]) {
      box(q[0], q[1], q[2], q[3], 0, 5.4, M.trav); box(q[0] - .08, q[1] - .08, q[2] + .08, q[3] + .08, 5.4, 5.65, M.cap);
      const s = ball((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 6, .32, lamp); s.castShadow = false;
    }
    gate(D.GATE.n[0], -.2, '+x', D.GATE.n[1] - D.GATE.n[0], 1);
    { const [e0, e1] = D.GATE.e, h = (e1 - e0) / 2; gate(-.2, e0, '+y', h, -1); gate(-.2, e1, '-y', h, 1); }
    // low planters along the north wall (instanced plants)
    const leaf = [], spike = [], flower = [], vine = [], bloom = [];
    D.BEDS.forEach(q => {
      box(q[0] + .05, q[1] + .05, q[2] - .05, q[3] - .05, 0, 1.1, M.soil); box(q[0], q[1], q[2], q[3], 0, .9, M.cap);
      const len = Math.max(q[2] - q[0], q[3] - q[1]);
      leaf.push(...plantBed(q, Math.round(len * 1.6), 1.3, 2.4)); flower.push(...plantBed(q, Math.round(len * 1.1), 1.8, 2.6));
    });
    // creepers on the inner faces of the west and back compound walls, with a few pink flowers
    for (let y = 1.4; y < L - .2; y += .3) {
      for (let k = 0; k < 3; k++) vine.push([W - (.04 + rnd() * .06), y + rnd() * .3, .3 + Math.sqrt(rnd()) * 4.6]);
      if (rnd() < .22) bloom.push([W - (.15 + rnd() * .04), y + rnd() * .3, 1.6 + rnd() * 3.2]);
    }
    for (let x = .8; x < W - .2; x += .3) {
      for (let k = 0; k < 3; k++) vine.push([x + rnd() * .3, L - (.04 + rnd() * .06), .3 + Math.sqrt(rnd()) * 4.6, 1]);
      if (rnd() < .22) bloom.push([x + rnd() * .3, L - (.15 + rnd() * .04), 1.6 + rnd() * 3.2]);
    }
    // small wall lights on the house and the back wall, lit in the evening
    const wl = M.glow('#ffcf8a');
    for (const y of [19, 33, 41]) box(4.86, y - .3, 5, y + .3, 6.4, 6.65, wl, root, false);
    for (const y of [17, 26, 34]) box(33.5, y - .3, 33.64, y + .3, 6.4, 6.65, wl, root, false);
    for (const x of [18, 26, 34]) box(x - .3, L - .14, x + .3, L - .02, 3.1, 3.35, wl, root, false);
    const inst = (geo, mat, list, f) => {
      const im = new T.InstancedMesh(geo, mat, list.length), m4 = new T.Matrix4(), c = new T.Color();
      list.forEach((p, i) => { f(m4, p); im.setMatrixAt(i, m4); im.setColorAt(i, c.setHSL(.24 + rnd() * .1, .38 + rnd() * .2, .24 + rnd() * .14)); });
      im.castShadow = true; im.receiveShadow = true; root.add(im); return im;
    };
    const q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
    inst(new T.IcosahedronGeometry(.6, 1), M.col('#ffffff', .85), leaf, (m, p) => { const r = .8 + rnd() * .7; e.set(rnd(), rnd() * 6, 0); m.compose(V(p[0], p[1], p[2] * .55 + .6), q.setFromEuler(e), s.set(r, p[2] * .45, r)); });
    const fl = inst(new T.SphereGeometry(.13, 6, 5), M.col('#ffffff', .7), flower, (m, p) => m.compose(V(p[0], p[1], p[2]), q.identity(), s.set(1, 1, 1)));
    const c = new T.Color(); flower.forEach((p, i) => fl.setColorAt(i, c.set(rnd() < .6 ? '#f6f2e6' : '#f0b24a')));
    inst(new T.IcosahedronGeometry(.5, 1), M.col('#ffffff', .85), vine, (m, p) => {
      const r = .26 + rnd() * .26, r2 = r * (.7 + rnd() * .5);
      if (p[3]) { e.set(0, 0, rnd() * 6); s.set(r, r2, .16); } else { e.set(rnd() * 6, 0, 0); s.set(.16, r, r2); }
      m.compose(V(p[0], p[1], p[2]), q.setFromEuler(e), s);
    });
    const bl = inst(new T.SphereGeometry(.08, 6, 5), M.col('#ffffff', .7), bloom, (m, p) => m.compose(V(p[0], p[1], p[2]), q.identity(), s.set(1, 1, 1)));
    bloom.forEach((p, i) => bl.setColorAt(i, c.set(rnd() < .7 ? '#d9488a' : '#f4f1e6')));
    // trees across the roads and in the neighbours' gardens to the west and south (none in the north-east)
    for (const [x, y, h, lx, ly] of [[-17, 46, 27, 1.2, -.4], [-17, 66, 29, 1.3, -.5], [46, -17, 26, -.6, 1.2], [62, -17, 28, -.8, 1], [46, 16, 30, -1.2, .6], [45, 40, 26, -1, -.6], [16, 59, 29, 1, -1], [30, 60, 25, -.6, -1]]) palm(x, y, h, lx, ly);
  }

  // ---------- furniture
  function buildFurniture() {
    D.FURN.forEach((f, i) => {
      // a turned piece is built as it stands before its turn, inside a group turned about its centre
      if (f.rot) f = Object.assign({}, f, {r: D.unturned(f)});
      const par = f.lv === 'r' ? roofG : root, [x0, y0, x1, y1] = f.r, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, d = y1 - y0;
      const b = f.lv === 'r' ? CZ : f.lv === 'o' ? .15 : FZ;
      let g = grp(par);
      if (f.rot) { g.position.copy(V(cx, cy, 0)); g.rotation.y = f.rot; const inner = grp(g); inner.position.copy(V(cx, cy, 0)).negate(); g = inner; }
      g.userData.f = i;
      const B = (a, c, e, h, z0, z1, m, sh) => box(a, c, e, h, b + z0, b + z1, m, g, sh);
      switch (f.t) {
        case 'rug': B(x0, y0, x1, y1, 0, .04, M.col(f.c, .95), false); break;
        case 'bed': {
          B(x0, y0, x1, y1 - .3, 0, 1.05, M.walnut); B(x0 + .1, y0 + .1, x1 - .1, y1 - .35, 1.05, 1.85, M.linen);
          B(x0 + .02, y0 + .02, x1 - .02, y1 - 2.2, 1.6, 1.98, M.col(f.c, .95));
          B(x0 + .45, y1 - 1.9, cx - .15, y1 - .55, 1.85, 2.3, M.white); B(cx + .15, y1 - 1.9, x1 - .45, y1 - .55, 1.85, 2.3, M.white);
          B(x0 - .2, y1 - .3, x1 + .2, y1, 0, 3.7, M.fab2); break;
        }
        case 'side': {
          B(x0, y0, x1, y1, 0, 1.8, M.walnut); cyl(cx, cy, b + 1.8, b + 2.6, .1, M.brass, g);
          const sh = cyl(cx, cy, b + 2.5, b + 3.2, .45, M.glow('#ffcf8a'), g, 16, .32); sh.castShadow = false; break;
        }
        case 'ward': {
          B(x0, y0, x1, y1, 0, 7.4, M.oak);
          const alongY = f.o === 'x0' || f.o === 'x1', a0 = alongY ? y0 : x0, len = alongY ? d : w, nd = f.nd || Math.max(2, Math.round(len / 2));
          const fc = {x0, x1, y0, y1}[f.o], out = f.o === 'x1' || f.o === 'y1' ? 1 : -1;
          const strip = (m, hw, k, z0, z1, mat) => { const p0 = Math.min(fc, fc + out * .03 * k), p1 = Math.max(fc, fc + out * .03 * k); alongY ? B(p0, m - hw, p1, m + hw, z0, z1, mat) : B(m - hw, p0, m + hw, p1, z0, z1, mat); };
          for (let k = 1; k < nd; k++) { const m = a0 + k * len / nd; strip(m, .02, 1, .2, 7.2, M.metal); strip(m - .2, .04, 3, 3.2, 4.4, M.brass); strip(m + .2, .04, 3, 3.2, 4.4, M.brass); }
          break;
        }
        case 'desk': {
          B(x0, y0, x1, y1, 2.4, 2.55, M.oak); B(x0, y0, x1, y0 + .12, 0, 2.4, M.oak); B(x0, y1 - .12, x1, y1, 0, 2.4, M.oak);
          const bx = f.o === 'x0' ? x1 - .3 : x0 + .3, mi = !!f.mir; B(Math.min(bx, bx + (f.o === 'x0' ? -.05 : .05)), cy - .8, Math.max(bx, bx + (f.o === 'x0' ? -.05 : .05)), cy + .8, mi ? 2.7 : 2.6, mi ? 6 : 3.7, mi ? M.mirror : M.black);
          break;
        }
        case 'chair': {
          B(x0, y0, x1, y1, 1.45, 1.65, M.fab); for (const [a, c] of [[x0, y0], [x1 - .1, y0], [x0, y1 - .1], [x1 - .1, y1 - .1]]) B(a, c, a + .1, c + .1, 0, 1.45, M.metal);
          f.b === 'x0' ? B(x0, y0, x0 + .15, y1, 1.65, 3.2, M.fab) : B(x1 - .15, y0, x1, y1, 1.65, 3.2, M.fab); break;
        }
        case 'sofa': {
          B(x0, y0, x1, y1, .25, 1.35, M.sofa); B(x0 + .05, y0 + .05, x1 - .05, y1 - .05, 0, .25, M.black);
          const back = side => ({y0: [x0, y0, x1, y0 + .75], y1: [x0, y1 - .75, x1, y1], x0: [x0, y0, x0 + .75, y1], x1: [x1 - .75, y0, x1, y1]})[side];
          B(...back(f.b), 1.35, 2.85, M.sofa); if (f.b2) B(...back(f.b2), 1.35, 2.85, M.sofa);
          for (const a of [].concat(f.arm || [])) B(...({x0: [x0, y0, x0 + .5, y1], x1: [x1 - .5, y0, x1, y1], y0: [x0, y0, x1, y0 + .5], y1: [x0, y1 - .5, x1, y1]})[a], 1.35, 2.2, M.sofa);
          const cols = ['#6f7f4f', '#c8743f', '#e8dfcf'];
          const n = f.b === 'y0' ? 2 : 3;
          for (let k = 0; k < n; k++) {
            const t = (k + .7) / (n + .4);
            const [px, py] = f.b === 'y0' ? [x0 + .7 + t * (w - 1.4), y0 + .95] : [x1 - .95, y0 + 1.7 + t * (d - 2.6)];
            const c = box(px - .6, py - .2, px + .6, py + .2, b + 1.4, b + 2.5, M.col(cols[k % 3], .95), g);
            if (f.b !== 'y0') { c.rotation.y = Math.PI / 2; } c.rotation.x = f.b === 'y0' ? .25 : 0; c.rotation.z = f.b !== 'y0' ? -.25 : 0;
          }
          break;
        }
        case 'coffee': {
          const top = new T.Mesh(new T.CylinderGeometry(1, 1, .15, 40), M.oak); top.scale.set(w / 2, 1, d / 2); top.position.copy(V(cx, cy, b + 1.3)); top.castShadow = true; g.add(top);
          cyl(cx, cy, b, b + 1.25, .35, M.oak, g, 16, .5); ball(cx, cy + .6, b + 1.6, .28, M.col('#5f8a48', .9), g); cyl(cx, cy + .6, b + 1.38, b + 1.55, .22, M.white, g);
          break;
        }
        case 'tvunit': {
          B(x0, y0 + .1, x1, y1, .5, 1.6, M.walnut); const cove = B(x0 + .2, y0 + .3, x1 - .2, y1, .4, .5, M.glow('#ffc982'), false);
          B(cx - 2.05, y1 - .14, cx + 2.05, y1 - .02, 3.4, 5.75, M.tv); B(cx - 2.1, y1 - .1, cx + 2.1, y1 - .01, 3.35, 5.8, M.black);
          ball(x1 - .6, cy, b + 1.95, .32, M.col('#6a9550', .9), g); cyl(x0 + .8, cy, b + 1.6, b + 2.4, .2, M.brass, g);
          break;
        }
        case 'dtable': {
          B(x0, y0, x1, y1, 2.4, 2.55, M.walnut); for (const [a, c] of [[x0 + .3, y0 + .3], [x1 - .45, y0 + .3], [x0 + .3, y1 - .45], [x1 - .45, y1 - .45]]) B(a, c, a + .15, c + .15, 0, 2.4, M.metal);
          for (const yy of [cy - 2, cy, cy + 2]) for (const sd of [-1, 1]) {
            const xa = sd < 0 ? x0 - 1.2 : x1 + .2, xb = xa + 1;
            B(xa, yy - .55, xb, yy + .55, 1.45, 1.65, M.fab); sd < 0 ? B(xa, yy - .55, xa + .15, yy + .55, 1.65, 3.1, M.fab) : B(xb - .15, yy - .55, xb, yy + .55, 1.65, 3.1, M.fab);
            for (const [a, c] of [[xa, yy - .55], [xb - .1, yy - .55], [xa, yy + .45], [xb - .1, yy + .45]]) B(a, c, a + .1, c + .1, 0, 1.45, M.walnut);
          }
          for (const yy of [cy - 1.8, cy, cy + 1.8]) { cyl(cx, yy, b + 6.2, CEIL, .02, M.black, g, 4); const p = cyl(cx, yy, b + 5.6, b + 6.25, .45, M.glow('#ffcc85'), g, 20, .12); p.castShadow = false; }
          ball(cx, cy, b + 2.8, .3, M.col('#6a9550', .9), g);
          break;
        }
        case 'console': {
          const basin = f.basin;
          B(x0, y0, x1, y1, basin ? 0 : 2.3, basin ? 2.8 : 2.55, M.walnut);
          if (!basin) { B(x0 + .1, y0 + .1, x0 + .25, y1 - .1, 0, 2.3, M.metal); B(x1 - .25, y0 + .1, x1 - .1, y1 - .1, 0, 2.3, M.metal); ball(x1 - .5, cy, b + 2.95, .3, M.col('#6a9550', .9), g); B(x0 + .3, y1 - .06, x1 - .3, y1, 3.6, 6.2, M.mirror); }
          else { B(x0 + .3, cy - .4, x0 + 1.9, cy + .45, 2.8, 3.1, M.white); B(x0 + .2, y1 - .06, x0 + 2, y1, 3.8, 6.2, M.mirror); B(x0 + 2.4, y0 + .1, x1 - .2, y1, 4.2, 6.8, M.oak); const cv = B(x0 + 2.4, y0 + .2, x1 - .2, y1, 4.1, 4.2, M.glow('#ffc982'), false); }
          break;
        }
        case 'screen': for (let y = y0; y < y1 - .1; y += .4) B(x0, y, x1, y + .2, 0, 8, M.walnut); break;
        case 'cabinet': B(x0, y0, x1, y1, 0, 3, M.oak); B(x1 - .02, y0 + .2, x1, y1 - .2, 1.4, 1.6, M.brass); break;
        case 'counter': B(x0, y0, x1, y1, .3, 2.75, M.col('#d6cfc4', .7)); B(x0, y0, x1, y1, 2.75, 2.92, M.granite); B(x0 + .08, y0 + .08, x1 - .08, y1 - .08, 0, .3, M.black); break;
        case 'hob': B(x0, y0, x1, y1, 2.92, 2.96, M.black); for (const [a, c] of [[.27, .3], [.73, .3], [.27, .7], [.73, .7]]) cyl(x0 + a * w, y0 + c * d, b + 2.96, b + 3.02, .22, M.metal, g); break;
        case 'sinkk': B(x0, y0, x1, y1, 2.6, 2.93, M.steel); cyl(cx, y0 + .25, b + 2.93, b + 3.9, .06, M.steel, g, 8); B(cx - .05, y0 + .25, cx + .05, y0 + .9, 3.8, 3.9, M.steel); break;
        case 'hood': B(x0 + .2, y0, x1 - .2, y1 - .1, 5.9, 6.4, M.black); B(cx - .45, y0, cx + .45, y0 + .8, 6.4, CEIL - FZ, M.black); break;
        case 'upper': B(x0, y0, x1, y1, 5, 7.6, M.oak); break;
        case 'fridge': B(x0 + .05, y0 + .05, x1 - .05, y1 - .05, 0, 6.2, M.steel); B(x0 + .05, y0 - .01, x1 - .05, y0 + .05, 4.1, 4.15, M.black); for (const z of [3.2, 5.0]) B(x1 - .45, y0 - .08, x1 - .35, y0, z - .6, z, M.black); break;
        case 'washer': { B(x0, y0, x1, y1, 0, 2.8, M.white); const dr = new T.Mesh(new T.CylinderGeometry(.62, .62, .1, 28), M.col('#4a5560', .2)); dr.rotation.x = Math.PI / 2; dr.position.copy(V(cx, y0 - .02, b + 1.3)); g.add(dr); break; }
        case 'shelf': B(x0, y0, x1, y1, 0, 6, M.oak); for (const z of [1.5, 3, 4.5]) for (let k = 0; k < 3; k++) B(x0 + .2, y0 + .3 + k * .7, x0 + .8, y0 + .7 + k * .7, z + .1, z + .6, M.col(['#c8743f', '#6f7f4f', '#e6dcc8'][k], .7)); break;
        case 'mandir': {
          const bk = f.o === 'y1', yb = bk ? y1 : y0, yf = bk ? y0 : y1, sg = bk ? -1 : 1;
          B(x0, y0, x1, y1, 0, 2.5, M.wood); B(x0 + .4, Math.min(yb, yb + sg * .1), x1 - .4, Math.max(yb, yb + sg * .1), 2.5, 6.6, M.wood);
          const om = new T.Mesh(new T.PlaneGeometry(w - .9, 4), M.om); om.rotation.y = bk ? 0 : Math.PI; om.position.copy(V(cx, yb + sg * .12, b + 4.55)); g.add(om);
          B(x0, y0, x0 + .35, y1, 2.5, 6.9, M.wood); B(x1 - .35, y0, x1, y1, 2.5, 6.9, M.wood); B(x0 - .1, y0 - .1, x1 + .1, y1 + .1, 6.9, 7.3, M.wood);
          ball(cx, cy, b + 7.3, .5, M.brass, g, 1, 1, .8);
          const iy = yb + sg * .62;
          cyl(cx, iy, b + 2.5, b + 2.72, .55, M.brass, g, 20, .42); ball(cx, iy, b + 3.25, .5, M.gold, g, 1, .85, 1.05); ball(cx, iy, b + 3.95, .32, M.gold, g);
          for (const ex of [-.3, .3]) ball(cx + ex, iy, b + 3.98, .2, M.gold, g, .45, 1, 1.25);
          const cr = new T.Mesh(new T.ConeGeometry(.17, .42, 12), M.gold); cr.position.copy(V(cx, iy, b + 4.45)); g.add(cr);
          for (const fx of [x0 + .7, x1 - .7]) { cyl(fx, yf - sg * .3, b + 2.5, b + 2.62, .18, M.brass, g, 12, .1); flame(fx, yf - sg * .3, b + 2.78, g); }
          for (let k = 0; k < 9; k++) ball(x0 + .3 + k * (w - .6) / 8, yf + sg * .05, b + 6.8 - Math.sin(k / 8 * Math.PI) * .5, .1, M.col('#f0a030', .7), g);
          for (const fx of [x0 - .45, x1 + .45]) { const ly = yf + sg * .5; cyl(fx, ly, b, b + .12, .34, M.brass, g, 16); cyl(fx, ly, b + .12, b + 3.3, .05, M.brass, g, 8); cyl(fx, ly, b + 3.3, b + 3.42, .3, M.brass, g, 16, .12); flame(fx, ly, b + 3.58, g); }
          const pl = new T.PointLight('#ffb35c', .6, 8, 2); pl.position.copy(V(cx, yf + sg * .8, b + 3.3)); g.add(pl); flames.push(pl);
          break;
        }
        case 'shower': { const [a, c, e, h] = f.g; B(a, c, e, h, 0, 6.6, M.glass, false); B(a - .03, c, e + .03, h, 6.6, 6.7, M.metal); const [hx, hy] = f.hd; cyl(hx, hy, b + 6.4, b + 6.5, .35, M.steel, g, 20); B(cx - .25, cy - .25, cx + .25, cy + .25, .01, .02, M.metal); break; }
        case 'wc': {
          B(x0 + .1, y0, x1 - .1, y0 + .6, 0, 2.7, M.white); const bowl = new T.Mesh(new T.CylinderGeometry(.62, .45, 1.35, 24), M.white); bowl.scale.set(1, 1, 1.35); bowl.position.copy(V(cx, y0 + 1.35, b + .68)); bowl.castShadow = true; g.add(bowl);
          if (f.o === 'y1') { g.scale.z = -1; g.position.z = 2 * (25 - cy); }
          break;
        }
        case 'basin': if (f.o === 'x0') { B(x0, y0, x1, y1, .9, 2.65, M.wood); B(x0, y0, x1, y1, 2.65, 2.8, M.white); cyl(cx + .1, cy, b + 2.8, b + 3.05, .5, M.white, g, 24); cyl(x0 + .2, cy, b + 2.8, b + 3.5, .05, M.steel, g, 8); B(x0, y0 + .1, x0 + .06, y1 - .1, 3.6, 6.1, M.mirror); break; }
        // falls through to the usual basin against a y wall
        case 'basinY': { B(x0, y0, x1, y1, .9, 2.65, M.wood); B(x0, y0, x1, y1, 2.65, 2.8, M.white); cyl(cx, cy + .1, b + 2.8, b + 3.05, .5, M.white, g, 24); cyl(cx, y0 + .2, b + 2.8, b + 3.5, .05, M.steel, g, 8); B(x0 + .1, y0, x1 - .1, y0 + .06, 3.6, 6.1, M.mirror); break; }
        case 'plant': { cyl(cx, cy, b, b + 1.5, w * .38, M.col('#3a3632', .6), g, 16, w * .45); ball(cx, cy, b + 2.3, w * .5, M.col('#5f8a48', .9), g); ball(cx + .15, cy - .1, b + 3, w * .35, M.col('#6f9a52', .9), g); break; }
        case 'tank': B(x0, y0, x1, y1, 0, 4.5, M.cw); cyl(cx, cy, b + 4.5, b + 9, 1.8, M.black, g, 28); cyl(cx, cy, b + 9, b + 9.4, .5, M.black, g); break;
        case 'car': car(f, g, b); break;
        case 'scooter': scooter(f, g, b); if (f.o === 'in') { g.scale.z = -1; g.position.z = 2 * (25 - cy); } break;
        case 'medal': {
          const r = w / 2; cyl(cx, cy, b, b + .012, r, M.brass, g, 48); cyl(cx, cy, b, b + .016, r * .84, M.col('#efe6d6', .35), g, 48); cyl(cx, cy, b, b + .02, r * .28, M.brass, g, 32);
          for (let k = 0; k < 4; k++) { const m = box(cx - .04, cy - r * .8, cx + .04, cy + r * .8, b, b + .018, M.brass, g, false); m.rotation.y = k * Math.PI / 4; }
          break;
        }
        case 'tulasi': {
          B(x0, y0, x1, y1, 0, .35, M.trav); B(x0 + .2, y0 + .2, x1 - .2, y1 - .2, .35, 2.4, M.col('#d9a14a', .7)); B(x0 + .05, y0 + .05, x1 - .05, y1 - .05, 2.4, 2.65, M.trav);
          B(cx - .3, y0 + .15, cx + .3, y0 + .2, .9, 1.7, M.col('#7a2a1a', .8)); cyl(cx, cy, b + 2.65, b + 2.95, .55, M.col('#8a4a2a', .8), g, 16, .45);
          for (let k = 0; k < 8; k++) ball(cx + (rnd() - .5) * .8, cy + (rnd() - .5) * .8, b + 3.1 + rnd() * .9, .28 + rnd() * .14, M.col('#4f7a3a', .9), g);
          break;
        }
      }
    });
  }

  function flame(x, y, z, par) { const fl = new T.Mesh(new T.ConeGeometry(.07, .28, 8), M.col('#ffb347', .5, {emissive: '#ff9a2a', emissiveIntensity: 2})); fl.position.copy(V(x, y, z)); par.add(fl); flames.push(fl); }
  function car(f, g, b) {
    const [x0, y0, x1, y1] = f.r, w = x1 - x0 - .3, body = new T.MeshStandardMaterial({color: f.c, roughness: .28, metalness: .35});
    const suv = !!f.suv, wr = suv ? 1.15 : 1, lz = suv ? .4 : 0;
    const prof = suv ? [[0, 1.2], [0, 2.5], [.35, 2.95], [3.3, 3.25], [13.4, 3.35], [14.7, 3.15], [15, 2.6], [15, 1.2]] : [[0, 1.05], [0, 2.05], [.5, 2.45], [3.9, 2.75], [11.3, 2.75], [14.6, 2.6], [15, 2.2], [15, 1.05]];
    const cab = suv ? [[3.5, 3.2], [5.1, 5.1], [13, 5.2], [13.7, 3.3]] : [[4.1, 2.7], [6, 4.35], [10.2, 4.35], [11.4, 2.7]];
    const ext = (pts, depth, mat, off) => {
      const s = new T.Shape(); pts.forEach(([u, v], i) => i ? s.lineTo(u, v) : s.moveTo(u, v));
      const geo = new T.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 2}); geo.rotateY(Math.PI / 2);
      const m = new T.Mesh(geo, mat); m.position.copy(V(x0 + .15 + off, y0, b)); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    ext(prof, w, body, 0); ext(cab, w - .7, M.col('#2b333d', .15, {metalness: .5}), .35); ext(suv ? [[5.25, 5.05], [12.85, 5.15], [12.85, 5.32], [5.25, 5.22]] : [[6.15, 4.3], [10.05, 4.3], [10.05, 4.45], [6.15, 4.45]], w - .8, body, .4);
    if (suv) for (const xx of [x0 + .75, x1 - .85]) box(xx, y0 + 5.6, xx + .1, y0 + 12.6, b + 5.35, b + 5.5, M.black, g);
    for (const xx of [x0 + .1, x1 - .8]) for (const yy of [y0 + 3, y1 - 3.3]) { const wh = new T.Mesh(new T.CylinderGeometry(wr, wr, .7, 22), M.black); wh.rotation.z = Math.PI / 2; wh.position.copy(V(xx + .35, yy, b + wr + .05)); wh.castShadow = true; g.add(wh); }
    for (const xx of [x0 + .7, x1 - 1.6]) { const hl = box(xx, y0 - .06, xx + .9, y0 + .1, b + 1.9 + lz, b + 2.2 + lz, M.glow('#fff1d0'), g, false); box(xx - .1, y1 - .1, xx + 1, y1 + .06, b + 2 + lz, b + 2.35 + lz, M.tail, g, false); }
  }
  function scooter(f, g, b) {
    const [x0, y0, x1, y1] = f.r, cx = (x0 + x1) / 2, col = new T.MeshStandardMaterial({color: f.c, roughness: .35, metalness: .2});
    for (const yy of [y0 + .9, y1 - 1.1]) { const wh = new T.Mesh(new T.CylinderGeometry(.62, .62, .32, 18), M.black); wh.rotation.z = Math.PI / 2; wh.position.copy(V(cx, yy, b + .62)); wh.castShadow = true; g.add(wh); }
    box(cx - .45, y0 + 1.6, cx + .45, y1 - 2.4, b + .6, b + .9, M.black, g); box(cx - .5, y0 + .55, cx + .5, y0 + 1.6, b + .7, b + 3.1, col, g);
    box(cx - .55, y1 - 2.6, cx + .55, y1 - .4, b + 1, b + 2.3, col, g); box(cx - .45, y1 - 2.5, cx + .45, y1 - .7, b + 2.3, b + 2.65, M.black, g);
    box(cx - 1, y0 + 1.05, cx + 1, y0 + 1.25, b + 3.3, b + 3.45, M.metal, g); box(cx - .15, y0 + .5, cx + .15, y0 + .62, b + 2.4, b + 2.7, M.glow('#fff1d0'), g, false); box(cx - .2, y1 - .45, cx + .2, y1 - .35, b + 2.1, b + 2.25, M.tail, g, false);
  }

  // ---------- setup
  function lightsSetup() {
    hemi = new T.HemisphereLight('#fff6ea', '#a38c70', .7); scene.add(hemi);
    sun = new T.DirectionalLight('#ffe7c6', 2); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 1; sc.far = 260;
    sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; scene.add(sun); scene.add(sun.target);
    sun.target.position.copy(V(18.5, 25, 0));
  }
  function setNight(v) {
    night = v;
    const p = v ? V(95, 30, 30) : V(-30, -48, 95);
    sun.position.copy(p); sun.color.set(v ? '#ff9a5c' : '#ffe7c6'); sun.intensity = v ? .55 : 2;
    hemi.intensity = v ? .32 : (mode === 'walk' || mode === 'tour' ? .8 : .7); hemi.color.set(v ? '#8f98c8' : '#fff6ea');
    scene.background = v ? M.skyN : M.skyD; scene.fog.color.set(v ? '#7a6f8e' : '#efe8dd');
    glows.forEach(m => m.emissiveIntensity = v ? 2.2 : 0);
    const inside = mode === 'walk' || mode === 'tour';
    lamps.forEach(l => l.intensity = v ? 1.25 : inside ? .45 : 0);
    ren.toneMappingExposure = v ? 1.15 : 1;
  }
  function setRoof(v) { roofOn = v; roofG.visible = v || mode === 'walk' || mode === 'tour'; }
  function setMode(m) {
    mode = m; ctl.enabled = m === 'house';
    roofG.visible = roofOn || m === 'walk' || m === 'tour';
    lblEl.hidden = m !== 'house';
    setNight(night);
    if (m === 'house') doors.forEach(d => d.want = d.k === 'G' || d.k === 'R' ? 0 : 1);
  }
  function home(instant) {
    const pos = V(-25, -40, 80), tgt = V(19, 24, 0);
    if (instant) { cam.position.copy(pos); ctl.target.copy(tgt); ctl.update(); } else flyTo(pos, tgt, 1.2);
  }
  function front() { const hf = Math.atan(Math.tan(22.5 * Math.PI / 180) * cam.aspect), d = Math.max(30, 22 / Math.tan(hf)); flyTo(V(18.5, 2 - d, 7.6), V(18.5, 2, 7), 1.3); }
  function flyTo(pos, tgt, dur = 1.1, done) {
    const p0 = cam.position.clone(), t0 = (ctl ? ctl.target.clone() : tgt.clone()), dir0 = new T.Vector3(); cam.getWorldDirection(dir0);
    const look0 = cam.position.clone().add(dir0.multiplyScalar(p0.distanceTo(t0)));
    fly = {p0, p1: pos.clone(), l0: look0, l1: tgt.clone(), t: 0, dur, done};
  }
  function focusRoom(id) {
    const rm = D.byId[id]; if (!rm) return;
    if (rm.lv === 'r') { setRoof(true); return flyTo(V(-12, -16, 60), V(19, 30, CZ), 1.2); }
    const bb = rm.r.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])], [99, 99, -99, -99]);
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, s = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
    const k = s * 1.15 + 16, z = rm.lv === 'o' ? 0 : FZ;
    flyTo(V(cx - .32 * k, cy - .62 * k, z + .95 * k), V(cx, cy, z + 1), 1.1);
  }
  function select(id) {
    while (selG.children.length) selG.remove(selG.children[0]);
    const rm = D.byId[id]; if (!rm) return;
    const z = rm.lv === 'r' ? CZ + .03 : rm.lv === 'o' ? .22 : FZ + .03;
    for (const q of rm.r) box(q[0], q[1], q[2], q[3], z, z + .02, M.sel, selG, false);
  }
  function pick(cx, cy) {
    const r = ren.domElement.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), cam);
    const hits = ray.intersectObjects(roofG.visible ? [root, roofG] : [root], true);
    for (const h of hits) {
      if (h.object.material === M.glass || h.object.material === M.sel) continue;
      let o = h.object, f;
      while (o && f === undefined) { f = o.userData.f; o = o.parent; }
      const p = h.point, x = p.x + 18.5, y = 25 - p.z, z = p.y;
      return {f, x, y, z, room: D.roomAt(x, y, z > CZ - .5 ? z : undefined), obj: h.object};
    }
    return null;
  }

  function frame(t) {
    requestAnimationFrame(frame);
    const now = t / 1000, dt = Math.min(.05, now - (frame.l || now)); frame.l = now;
    if (fly) {
      fly.t += dt / fly.dur; const k = Math.min(1, fly.t), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      cam.position.lerpVectors(fly.p0, fly.p1, e); const l = new T.Vector3().lerpVectors(fly.l0, fly.l1, e); cam.lookAt(l);
      if (k >= 1) { if (mode === 'house') { ctl.target.copy(fly.l1); ctl.update(); } const d = fly.done; fly = null; d && d(); }
    } else if (mode === 'house') ctl.update();
    hooks.forEach(h => h(dt, now));
    for (const d of doors) { d.cur += (d.want - d.cur) * Math.min(1, dt * 5); if (d.p0) d.piv.position.lerpVectors(d.p0, d.p1, d.cur); else d.piv.rotation.y = d.sign * d.cur * (d.k === 'G' ? 1.45 : 1.4); }
    flames.forEach((f, i) => { if (f.isLight) f.intensity = .5 + Math.sin(now * 13 + i) * .12 + Math.sin(now * 7.3) * .08; else f.scale.y = 1 + Math.sin(now * 15 + i * 2) * .15; });
    if (selG.children.length) M.sel.opacity = .22 + Math.sin(now * 3) * .1;
    if (paused) return;
    if (mode === 'house' && !lblEl.hidden) placeLabels();
    ren.render(scene, cam);
  }
  function placeLabels() {
    const w = host.clientWidth, h = host.clientHeight, v = new T.Vector3(), placed = [], low = !fly && ctl.getPolarAngle() > 1.22;
    const order = labels.slice().sort((a, b) => b.el.classList.contains('sel') - a.el.classList.contains('sel') || b.pri - a.pri);
    for (const L of order) {
      v.copy(L.p).project(cam);
      let show = !low && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && !(roofOn && L.in) && (!L.roof || roofOn);
      if (show) {
        if (!L.w) { L.el.style.display = ''; L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
        const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, r = [x - L.w / 2 - 3, y - L.h / 2 - 3, x + L.w / 2 + 3, y + L.h / 2 + 3];
        if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) show = false;
        else { placed.push(r); L.el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      }
      L.el.style.display = show ? '' : 'none';
    }
  }

  function loadLib() {
    const src = ['https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
    return src.reduce((p, s) => p.then(() => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => no(new Error('Could not load ' + s)); document.head.appendChild(e); })), Promise.resolve());
  }

  async function init(el, lbl) {
    host = el; lblEl = lbl;
    await loadLib();
    T = THREE; V = (x, y, z) => new T.Vector3(x - 18.5, z, 25 - y);
    ren = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: false});
    ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping;
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    aniso = ren.capabilities.getMaxAnisotropy();
    el.appendChild(ren.domElement);
    scene = new T.Scene(); scene.fog = new T.Fog('#efe8dd', 160, 420);
    cam = new T.PerspectiveCamera(45, 1, .1, 800);
    root = new T.Group(); roofG = new T.Group(); selG = new T.Group(); scene.add(root, roofG, selG);
    makeMaterials(); lightsSetup();
    buildShell(); buildWalls(); buildSite(); buildFurniture();
    ctl = new T.OrbitControls(cam, ren.domElement); ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.maxPolarAngle = 1.56; ctl.minDistance = 6; ctl.maxDistance = 240; ctl.screenSpacePanning = true;
    // labels
    lbl.innerHTML = D.ROOMS.map(r => `<button class="lb3" data-r="${r.id}"><b>${r.n}</b><span>${D.dims(r)}</span></button>`).join('');
    lbl.querySelectorAll('.lb3').forEach(b => {
      const rm = D.byId[b.dataset.r], q = rm.sz || rm.r[0], [lx, ly] = rm.lp || [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
      const z = rm.lv === 'o' ? (rm.id === 'garden' ? 5 : rm.id === 'stair' ? 8 : 3.2) : rm.lv === 'r' ? CZ + 1 : FZ + 4.2;
      const p = rm.id === 'garden' ? V(2.5, 34, 4.5) : rm.id === 'terrace' ? V(19, 30, CZ + 1) : V(lx, ly, rm.lv ? z : FZ + 1);
      labels.push({el: b, p, in: !rm.lv, roof: rm.lv === 'r', pri: rm.lv ? 0 : D.area(rm)});
      if (rm.lv === 'r') b.classList.add('roof');
    });
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; ren.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); });
    ro.observe(el);
    setMode('house'); setRoof(false); setNight(false); home(true);
    requestAnimationFrame(frame);
  }

  return {
    init, setMode, setNight, setRoof, home, front, setSpin: v => { ctl.autoRotate = v; ctl.autoRotateSpeed = 2.2; }, flyTo, focusRoom, select, pick, setPaused: v => { paused = v; },
    onFrame: f => hooks.push(f), doors, V: (...a) => V(...a), get cam() { return cam; }, get T() { return T; }, get el() { return ren && ren.domElement; },
    get night() { return night; }, get roof() { return roofOn; },
    labelsShow: v => { labels.forEach(L => L.el.classList.toggle('off', !v)); },
  };
})();
