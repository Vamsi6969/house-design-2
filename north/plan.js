// 2D floor plan drawn as SVG from HD. North up and east on the right on tall screens; north on the left and east at the top on wide ones.
window.HP = (() => {
  const D = HD, ft = D.ft, n = v => +v.toFixed(3);
  const WALL = '#2d2a27', LINE = '#6d5f50', FUR = '#fbf8f3';
  const PW = D.PW, PD = D.PD;
  let P = (x, y) => [PW - x, y], wide = false;

  const pts = a => a.map(([x, y]) => P(x, y).map(n).join(' ')).join(' ');
  const R = (x0, y0, x1, y1, at = '') => {
    const [a, b] = P(x0, y0), [c, d] = P(x1, y1);
    return `<rect x="${n(Math.min(a, c))}" y="${n(Math.min(b, d))}" width="${n(Math.abs(c - a))}" height="${n(Math.abs(d - b))}" ${at}/>`;
  };
  const L = (x0, y0, x1, y1, at = '') => { const [a, b] = P(x0, y0), [c, d] = P(x1, y1); return `<line x1="${n(a)}" y1="${n(b)}" x2="${n(c)}" y2="${n(d)}" ${at}/>`; };
  const C = (x, y, r, at = '') => { const [a, b] = P(x, y); return `<circle cx="${n(a)}" cy="${n(b)}" r="${r}" ${at}/>`; };
  const E = (x, y, rx, ry, at = '') => { const [a, b] = P(x, y); if (wide) [rx, ry] = [ry, rx]; return `<ellipse cx="${n(a)}" cy="${n(b)}" rx="${rx}" ry="${ry}" ${at}/>`; };
  const T = (x, y, s, txt, at = '', along) => {
    const [a, b] = P(x, y), rot = along !== undefined && (along ^ wide) ? ` transform="rotate(-90 ${n(a)} ${n(b)})"` : '';
    return `<text x="${n(a)}" y="${n(b)}" font-size="${s}"${rot} ${at}>${txt}</text>`;
  };
  const arc = (cx, cy, r, a0, a1) => { const p = []; for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };

  // furniture symbols
  function furn(f, i, mini) {
    const rot = f.rot || 0; if (rot) f = Object.assign({}, f, {r: D.unturned(f)});
    const [x0, y0, x1, y1] = f.r, w = x1 - x0, d = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const s = `stroke="${LINE}" stroke-width=".09"`, fill = `fill="${FUR}" ${s}`;
    let g = '';
    switch (f.t) {
      case 'rug': g = R(x0, y0, x1, y1, `fill="${f.c}" fill-opacity=".45" stroke="none"`); break;
      case 'bed': g = R(x0, y0, x1, y1, fill) + R(x0 + .15, y0 + .15, x1 - .15, y1 - 2, `fill="${f.c}" fill-opacity=".75" stroke="none"`) +
        R(x0 + .5, y1 - 1.6, cx - .2, y1 - .5, fill) + R(cx + .2, y1 - 1.6, x1 - .5, y1 - .5, fill); break;
      case 'side': g = R(x0, y0, x1, y1, fill) + C(cx, cy, .35, `fill="none" ${s}`); break;
      case 'ward': {
        const o = f.o || 'x0', alongY = o[0] === 'x', len = alongY ? d : w, nd = f.nd || Math.max(2, Math.round(len / 2));
        g = R(x0, y0, x1, y1, fill) + {x0: L(x0 + .25, y0, x0 + .25, y1, s), x1: L(x1 - .25, y0, x1 - .25, y1, s), y0: L(x0, y0 + .25, x1, y0 + .25, s), y1: L(x0, y1 - .25, x1, y1 - .25, s)}[o];
        for (let k = 1; k < nd; k++) { const m = (alongY ? y0 : x0) + k * len / nd; g += alongY ? L(x0, m, x1, m, s) : L(m, y0, m, y1, s); }
        break;
      }
      case 'desk': case 'cabinet': case 'counter': g = R(x0, y0, x1, y1, f.t === 'counter' ? `fill="#efeae2" ${s}` : f.t === 'cabinet' ? `fill="none" ${s} stroke-dasharray=".4 .3"` : fill); break;
      case 'chair': g = R(x0 + .1, y0 + .1, x1 - .1, y1 - .1, `${fill} rx=".25"`); break;
      case 'sofa': {
        g = R(x0, y0, x1, y1, `fill="#efe8dc" ${s}`);
        const bk = {y0: [x0, y0, x1, y0 + .7], y1: [x0, y1 - .7, x1, y1], x0: [x0, y0, x0 + .7, y1], x1: [x1 - .7, y0, x1, y1]}[f.b];
        g += R(...bk, `fill="#ddd2c2" ${s}`);
        break;
      }
      case 'coffee': g = E(cx, cy, w / 2, d / 2, fill); break;
      case 'tvunit': g = R(x0, y0, x1, y1, `fill="#d9c3a5" ${s}`) + L(cx - 2, y1 - .12, cx + 2, y1 - .12, `stroke="${WALL}" stroke-width=".25"`); break;
      case 'dtable': {
        g = R(x0, y0, x1, y1, `fill="#d9c3a5" ${s}`);
        for (const yy of [cy - 2, cy, cy + 2]) g += R(x0 - 1.15, yy - .65, x0 - .15, yy + .65, `${fill} rx=".2"`) + R(x1 + .15, yy - .65, x1 + 1.15, yy + .65, `${fill} rx=".2"`);
        break;
      }
      case 'console': g = R(x0, y0, x1, y1, `fill="#d9c3a5" ${s}`) + (f.basin ? E(x0 + 1.1, cy, .55, .38, `fill="#fff" ${s}`) : ''); break;
      case 'screen': g = R(x0, y0, x1, y1, `fill="#a27448" stroke="none"`); break;
      case 'hob': g = R(x0, y0, x1, y1, `fill="#3a3735" stroke="none"`) + [[.25, .27], [.75, .27], [.25, .73], [.75, .73]].map(([a, b]) => C(x0 + a * w, y0 + b * d, .24, `fill="none" stroke="#bbb" stroke-width=".07"`)).join(''); break;
      case 'sinkk': g = R(x0, y0, x1, y1, `fill="#dfe3e6" ${s} rx=".2"`) + C(cx, cy, .12, `fill="${LINE}"`); break;
      case 'hood': case 'upper': g = mini ? '' : R(x0, y0, x1, y1, `fill="none" ${s} stroke-dasharray=".35 .25"`); break;
      case 'fridge': g = R(x0, y0, x1, y1, `fill="#e4e7e9" ${s}`) + L(x0, y0, x1, y1, s); break;
      case 'washer': g = R(x0, y0, x1, y1, fill) + C(cx, cy, .62, `fill="none" ${s}`); break;
      case 'shelf': g = R(x0, y0, x1, y1, fill) + L(cx, y0, cx, y1, s); break;
      case 'mandir': g = R(x0, y0, x1, y1, `fill="#c99a45" ${s}`) + C(cx, y0 + .55, .25, `fill="#fff3c4" stroke="none"`); break;
      case 'shower': g = R(...f.g, `fill="#9fc3d3" stroke="#6f97a8" stroke-width=".05"`) + C(f.hd[0], f.hd[1], .25, `fill="none" ${s}`) + C(cx, cy, .15, `fill="${LINE}"`); break;
      case 'wc': g = f.o === 'y1' ? R(x0, y1 - .6, x1, y1, fill) + E(cx, y1 - 1.45, w / 2 - .05, .85, fill) : R(x0, y0, x1, y0 + .6, fill) + E(cx, y0 + 1.45, w / 2 - .05, .85, fill); break;
      case 'basin': g = R(x0, y0, x1, y1, `fill="#efeae2" ${s}`) + (f.o === 'x0' ? E(cx + .08, cy, .42, .62, `fill="#fff" ${s}`) : E(cx, cy, .6, .4, `fill="#fff" ${s}`)); break;
      case 'car': g = R(x0, y0, x1, y1, `fill="${f.c === '#f1efe9' ? '#f6f4ef' : '#8d9096'}" ${s} rx="1.1"`) +
        R(x0 + .55, y0 + 4.2, x1 - .55, y0 + 5.6, `fill="#4a5260" fill-opacity=".55" stroke="none"`) + R(x0 + .7, y0 + 10.6, x1 - .7, y0 + 11.6, `fill="#4a5260" fill-opacity=".55" stroke="none"`); break;
      case 'scooter': g = R(x0 + .45, y0, x1 - .45, y1, `fill="${f.c}" fill-opacity=".4" stroke="none" rx=".4"`) + L(x0, y0 + .9, x1, y0 + .9, `stroke="${WALL}" stroke-width=".15"`); break;
      case 'plant': g = C(cx, cy, w / 2, `fill="#6d9450" stroke="#4f7339" stroke-width=".08"`); break;
      case 'medal': g = C(cx, cy, w / 2, `fill="#f3e7c6" stroke="#b8892c" stroke-width=".14"`) + C(cx, cy, w * .14, `fill="#b8892c"`); break;
      case 'tulasi': g = R(x0, y0, x1, y1, `fill="#d9a14a" ${s}`) + C(cx, cy, w * .3, `fill="#5f8a48" stroke="none"`); break;
    }
    if (g && rot) { const [X, Y] = P(cx, cy); g = `<g transform="rotate(${n(-rot * 180 / Math.PI)} ${n(X)} ${n(Y)})">${g}</g>`; }
    return g ? `<g data-f="${i}">${g}</g>` : '';
  }

  function walls() {
    let o = '';
    for (const w of D.WALLS) {
      const [x0, y0, x1, y1] = w.r, hz = x1 - x0 >= y1 - y0, a0 = hz ? x0 : y0, a1 = hz ? x1 : y1;
      const seg = (s, e, at) => hz ? R(s, y0, e, y1, at) : R(x0, s, x1, e, at);
      const ops = (w.o || []).slice().sort((p, q) => p[0] - q[0]);
      let cur = a0;
      const solid = w.glass ? `fill="#cfe1e8" stroke="#6f97a8" stroke-width=".06"` : `fill="${WALL}"`;
      for (const op of ops) { if (op[0] > cur) o += seg(cur, op[0], solid); cur = op[1]; }
      if (a1 > cur) o += seg(cur, a1, solid);
      for (const [s, e, k, , , hg, sw] of ops) {
        if (k === 'W' || k === 'V') {
          o += seg(s, e, `fill="#fff" stroke="${WALL}" stroke-width=".06"`);
          const m = hz ? (y0 + y1) / 2 : (x0 + x1) / 2;
          o += hz ? L(s, m, e, m, `stroke="${WALL}" stroke-width=".06"`) : L(m, s, m, e, `stroke="${WALL}" stroke-width=".06"`);
        }
        if (k === 'D' || k === 'M') {
          const wd = e - s, hp = hg ? e : s, face = sw > 0 ? (hz ? y1 : x1) : (hz ? y0 : x0);
          const hx = hz ? hp : face, hy = hz ? face : hp;
          const lx = hz ? hx : hx + sw * wd, ly = hz ? hy + sw * wd : hy;
          const oth = hg ? s : e, ox = hz ? oth : face, oy = hz ? face : oth;
          const a0r = Math.atan2(ly - hy, lx - hx), a1r = Math.atan2(oy - hy, ox - hx);
          let da = a1r - a0r; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
          o += L(hx, hy, lx, ly, `stroke="${WALL}" stroke-width="${k === 'M' ? .22 : .12}"`);
          o += `<polyline points="${pts(arc(hx, hy, wd, a0r, a0r + da))}" fill="none" stroke="${LINE}" stroke-width=".06" stroke-dasharray=".25 .18"/>`;
        }
        if (k === 'S') {
          // sliding pocket door: panel parked inside the wall, dashed track across the opening, arrow towards the pocket
          const m = hz ? (y0 + y1) / 2 : (x0 + x1) / 2, wd = e - s, pk0 = hg ? e : s - wd, pk1 = hg ? e + wd : s;
          const at = (a, b2, c, d2, st) => hz ? L(a, b2, c, d2, st) : L(b2, a, d2, c, st);
          o += at(pk0 + .05, m, pk1 - .15, m, `stroke="#8a5a2b" stroke-width=".16"`);
          o += at(s, m, e, m, `stroke="${LINE}" stroke-width=".07" stroke-dasharray=".25 .18"`);
          const a0 = hg ? s + .45 : e - .45, a1 = hg ? e - .1 : s + .1;
          o += at(a0, m, a1, m, `stroke="#b0532c" stroke-width=".09" marker-end="url(#ar)"`);
        }
        if (k === 'P') {
          const half = (e - s) / 2, sg = sw > 0 ? 1 : -1, face = sg > 0 ? x1 : x0, a0 = sg > 0 ? 0 : Math.PI;
          for (const [hp, dir] of [[s, 1], [e, -1]]) {
            o += L(face, hp, face + sg * half, hp, `stroke="#8a5a2b" stroke-width=".14"`);
            o += `<polyline points="${pts(arc(face, hp, half, a0, a0 + sg * dir * Math.PI / 2))}" fill="none" stroke="${LINE}" stroke-width=".06" stroke-dasharray=".25 .18"/>`;
          }
        }
      }
    }
    return o;
  }

  function stair() {
    const S = D.STAIR, [b0, b1] = S.band, lb = S.land[1], tl = `stroke="#9b7650" stroke-width=".06"`, rl = `stroke="${WALL}" stroke-width=".14"`, m = (b0 + b1) / 2;
    let o = R(S.x1, b0, S.x0, b1, `fill="#e2c9a6" stroke="none"`) + R(...lb, `fill="#e2c9a6" stroke="none"`);
    for (let i = 0; i < S.n; i++) o += L(S.x0 - i * S.tr, b0, S.x0 - i * S.tr, b1, tl);
    o += `<polyline points="${pts([[S.x0 - .3, b0], [S.x1, b0], [S.x1, lb[3]], [lb[2], lb[3]]])}" fill="none" ${rl}/>`;
    o += `<polyline points="${pts([[S.x0 - 2, m], [S.xl - 1.4, m]])}" fill="none" stroke="${WALL}" stroke-width=".09" marker-end="url(#ar)"/>`;
    o += T(S.x0 - 1, m, .8, 'UP', `fill="${WALL}" font-weight="800" text-anchor="middle" dominant-baseline="middle"`);
    for (const y of [11.3, 16.9]) o += R(0, y, .6, y + .6, `fill="#b9b2a6" stroke="${LINE}" stroke-width=".05"`);
    // the sump lies underground below the landing
    o += R(...D.SUMP, `fill="none" stroke="${LINE}" stroke-width=".06" stroke-dasharray=".35 .25"`);
    return o;
  }

  function site() {
    let o = '';
    const dash = `fill="none" stroke="${LINE}" stroke-width=".07" stroke-dasharray=".5 .35"`, PT = D.PORT;
    o += R(-30, -30, 70, 80, `fill="#e6ddcf"`);
    // the north road along the top and the east road down the side, with their footpaths and centre lines
    o += R(-30, -15, 70, -1.2, `fill="#3d3f43"`) + R(-15, -1.2, -1.2, 80, `fill="#3d3f43"`);
    o += R(-1.2, -1.2, 70, 0, `fill="#cdc5b8"`) + R(-1.2, 0, 0, 80, `fill="#cdc5b8"`);
    for (let x = .5; x < 70; x += 6) o += L(x, -8.1, x + 3, -8.1, `stroke="#e8e3da" stroke-width=".3"`);
    for (let y = .5; y < 80; y += 6) o += L(-8.1, y, -8.1, y + 3, `stroke="#e8e3da" stroke-width=".3"`);
    o += R(0, 0, PW, PD, `fill="#efe9df" stroke="none"`);
    for (const rm of D.ROOMS) if (rm.lv !== 'r') for (const q of rm.r) o += R(...q, `fill="${rm.id === 'garden' ? 'url(#stone)' : rm.id === 'court' || rm.id === 'parking' ? 'url(#pav)' : rm.c}" stroke="none"`);
    for (const q of D.BEDS) o += R(...q, `fill="url(#leaf)" stroke="none"`);
    // creepers along the inner faces of the west and back compound walls
    o += R(PW - .22, .6, PW, PD, `fill="#6f9455"`) + R(.6, PD - .22, PW, PD, `fill="#6f9455"`);
    // stone walk from the gate, rangoli, portico steps, the steps down from the kitchen, sump, septic tank
    o += L(D.GATE.n[0], 0, D.GATE.n[0], PT.s[0], `stroke="#b9ae9e" stroke-width=".07"`) + L(D.GATE.n[1], 0, D.GATE.n[1], PT.s[0], `stroke="#b9ae9e" stroke-width=".07"`);
    o += R(15.25, 5.9, 18.25, 8.9, `fill="#b5573f" fill-opacity=".55" stroke="#f4efe4" stroke-width=".1"`);
    o += R(PT.st[0], PT.s[0], PT.st[1], PT.s[2], `fill="#e6dccb" stroke="none"`);
    for (const y of PT.s) o += L(PT.st[0], y, PT.st[1], y, `stroke="${LINE}" stroke-width=".07"`);
    o += R(3.2, 43.5, 5, 46, `fill="#e6dccb" stroke="none"`) + L(4.1, 43.5, 4.1, 46, `stroke="${LINE}" stroke-width=".07"`) + L(3.2, 43.5, 3.2, 46, `stroke="${LINE}" stroke-width=".07"`);
    o += R(...D.SUMP, `fill="#b9b2a6" stroke="${LINE}" stroke-width=".06"`) + R(...D.SEPTIC, `fill="#b9b2a6" stroke="${LINE}" stroke-width=".06"`);
    // compound walls with the walking gate (north) and the car gate (east)
    const cw = `fill="#8f857a"`, [n0, n1] = D.GATE.n, [e0, e1] = D.GATE.e;
    o += R(0, -.4, n0, 0, cw) + R(n1, -.4, PW + .4, 0, cw) + R(-.4, -.4, 0, e0, cw) + R(-.4, e1, 0, PD + .4, cw) + R(PW, 0, PW + .4, PD + .4, cw) + R(0, PD, PW, PD + .4, cw);
    o += L(n0, -.2, n1, -.2, `stroke="#2b2b2d" stroke-width=".12" stroke-dasharray=".3 .15"`) + L(-.2, e0, -.2, e1, `stroke="#2b2b2d" stroke-width=".12" stroke-dasharray=".3 .15"`);
    // roofs above (dashed): portico slab, pergola, utility sunshade; portico pillars, pergola posts
    o += R(15.25, 8.7, 22.25, 14, dash) + R(...D.PERG, dash) + R(...D.SHADE, dash);
    for (const x of [15.65, 21.05]) o += R(x, 10.85, x + .7, 11.55, `fill="#d8c3a0" stroke="${LINE}" stroke-width=".06"`);
    for (const [x, y] of [[22.25, .75], [36.25, .75], [36.25, 13.4]]) o += R(x, y, x + .5, y + .5, `fill="#a27448" stroke="none"`);
    return o;
  }

  function dimsSvg() {
    let o = '';
    const st = `stroke="#7c6f62" stroke-width=".07"`, tx = `fill="#5c5046" text-anchor="middle"`;
    const chainY = (x, marks, big) => {
      o += L(x, marks[0], x, marks[marks.length - 1], st);
      marks.forEach(m => o += L(x - .5, m - .5, x + .5, m + .5, st));
      for (let i = 1; i < marks.length; i++) { const m = (marks[i - 1] + marks[i]) / 2; o += T(x + .9, m, big ? 1.25 : 1.05, ft(marks[i] - marks[i - 1]), `${tx} font-weight="${big ? 700 : 500}" dominant-baseline="middle"`, 1); }
    };
    const chainX = (y, marks, big) => {
      o += L(marks[0], y, marks[marks.length - 1], y, st);
      marks.forEach(m => o += L(m - .5, y - .5, m + .5, y + .5, st));
      for (let i = 1; i < marks.length; i++) { const m = (marks[i - 1] + marks[i]) / 2; o += T(m, y + .9, big ? 1.25 : 1.05, ft(marks[i] - marks[i - 1]), `${tx} font-weight="${big ? 700 : 500}" dominant-baseline="middle"`, 0); }
    };
    const H = D.HOUSE;
    chainY(PW + 2.4, [0, H[1], H[3], PD]); chainY(PW + 5.2, [0, PD], 1);
    chainX(PD + 2.4, [0, H[0], H[2], PW]); chainX(PD + 5.2, [0, PW], 1);
    return o;
  }

  function labels(mini) {
    if (mini) return '';
    let o = '';
    for (const rm of D.ROOMS) {
      if (rm.lv === 'r' || rm.id === 'garden') continue;
      const b = D.box(rm), w = b[2] - b[0], d = b[3] - b[1];
      const [lx, ly, lw] = (wide && rm.lpw) || rm.lp || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
      const sw = (lw || (wide ? d : w)) - .3, words = rm.n.split(' ');
      const cut = words.length > 2 && words[1].length <= 2 ? 2 : 1;   // keep "Bedroom 2" together
      const lines = words.length > cut && !(words.length === 2 && words[1].length <= 2) && sw / (rm.n.length * .62 + .2) < 1.05 ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : [rm.n];
      const longest = Math.max(...lines.map(l => l.length));
      const fs = Math.max(.8, Math.min(1.55, sw / (longest * .62 + .2)));
      const ds = Math.max(.75, Math.min(1.2, sw / (D.dims(rm).length * .56)));
      const [X, Y] = P(lx, ly), top = Y - (lines.length * fs * 1.05 + ds * 1.1) / 2 + fs * .85;
      o += `<g class="lb" data-r="${rm.id}">` + lines.map((l, k) => `<text x="${n(X)}" y="${n(top + k * fs * 1.05)}" font-size="${n(fs)}" fill="#2a2520" font-weight="700" text-anchor="middle">${l}</text>`).join('') +
        `<text x="${n(X)}" y="${n(top + (lines.length - 1) * fs * 1.05 + ds * 1.25)}" font-size="${n(ds)}" fill="#6a5d50" font-weight="600" text-anchor="middle">${D.dims(rm)}</text></g>`;
    }
    { const at = `fill="#f2ede4" font-weight="700" text-anchor="middle" dominant-baseline="middle"`;
      o += T(24, -4.6, 1.3, 'North road', at, 0) + T(-4.6, 30, 1.3, 'East road', at, 1); }
    { const at = `fill="#5c5046" font-weight="700" text-anchor="middle" dominant-baseline="middle"`;
      o += `<g class="lb" data-r="garden">` + T(2.6, 34.6, .9, '5′ side path', at, 1) + T(35.25, 36, .9, '3′6″ side path', at, 1) + T(20.5, 48.6, .9, '3′ back path', at, 0) + '</g>';
      o += T(16.75, 1.6, .8, 'Gate', at, 0) + T(1.5, 5.5, .8, 'Car gate', at, 1) + T(1.6, 12.5, .7, 'Sump', at, 1) + T(35.25, 23.75, .75, 'Septic', at, 1); }
    for (const [txt, x, y] of [['NE', 2.2, 2.6], ['NW', 35.3, 12.2], ['SE', 2.5, 48.4], ['SW', 35.25, 48.4]]) o += T(x, y, .95, txt, `fill="#9a6b1f" font-weight="800" text-anchor="middle" dominant-baseline="middle"`);
    // north arrow
    const [ax, ay] = P(PW + 4, -1.8), [bx, by] = P(PW + 4, -5);
    o += `<line x1="${n(ax)}" y1="${n(ay)}" x2="${n(bx)}" y2="${n(by)}" stroke="#2d2a27" stroke-width=".2" marker-end="url(#ar)"/>` + T(PW + 4, -6.6, 1.1, 'N', `fill="#2d2a27" font-weight="800" text-anchor="middle" dominant-baseline="middle"`);
    return o;
  }

  const setO = w => { wide = !!w; P = wide ? (x, y) => [y, x] : (x, y) => [PW - x, y]; };
  function build(o = {}) {
    setO(o.wide);
    const mini = !!o.mini;
    const [vx0, vy0] = P(PW + 7, PD + 7), [vx1, vy1] = P(-9.6, -8.4);
    const vb = mini ? (wide ? [-1, -1, PD + 2, PW + 2] : [-1, -1, PW + 2, PD + 2]) : [Math.min(vx0, vx1), Math.min(vy0, vy1), Math.abs(vx1 - vx0), Math.abs(vy1 - vy0)];
    const furnS = D.FURN.map((f, i) => f.lv === 'r' ? '' : furn(f, i, mini)).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(n).join(' ')}" font-family="Manrope, system-ui, sans-serif">
      <defs>
        <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2d2a27"/></marker>
        <pattern id="leaf" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><rect width="1.6" height="1.6" fill="#93ad78"/><circle cx=".45" cy=".5" r=".42" fill="#6f9455"/><circle cx="1.2" cy="1.15" r=".38" fill="#5f8648"/><circle cx="1.25" cy=".35" r=".12" fill="#f4f1e6"/></pattern>
        <pattern id="stone" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#cfc4b2"/><rect x=".06" y=".06" width=".88" height=".88" rx=".12" fill="#ece4d6"/></pattern>
        <pattern id="pav" width="2" height="1" patternUnits="userSpaceOnUse"><rect width="2" height="1" fill="#dcd6cc"/><path d="M0 .98H2M1 0V1" stroke="#cbc3b6" stroke-width=".05"/></pattern>
      </defs>
      <g class="site">${site()}</g>
      <g class="furn">${furnS}</g>
      <g class="stair">${stair()}</g>
      <g class="walls">${walls()}</g>
      ${mini ? '' : `<g class="dims">${dimsSvg()}</g>`}
      <g class="labels">${labels(mini)}</g>
      <g class="sel"></g><g class="meas"></g><g class="me"></g>
    </svg>`;
  }

  // highlight + dimension lines for a room
  function selMarkup(id, w) {
    setO(w);
    const rm = D.byId[id];
    if (!rm || rm.lv === 'r') return '';
    let o = rm.r.map(q => R(...q, `fill="#c08a2d" fill-opacity=".16" stroke="#b07a1f" stroke-width=".22"`)).join('');
    if (rm.dim) return o;
    const [x0, y0, x1, y1] = D.box(rm), st = `stroke="#9a6414" stroke-width=".1"`, tx = `fill="#7a4f0f" font-weight="800" text-anchor="middle"`;
    const yy = y1 - .9, xx = x0 + .9;
    o += L(x0, yy, x1, yy, st + ` marker-start="url(#ar)" marker-end="url(#ar)"`) + T((x0 + x1) / 2, yy + .35, 1.15, ft(x1 - x0), tx, 0);
    o += L(xx, y0, xx, y1, st + ` marker-start="url(#ar)" marker-end="url(#ar)"`) + T(xx - .35, (y0 + y1) / 2, 1.15, ft(y1 - y0), tx, 1);
    return o;
  }

  const measMarkup = (a, b, w) => {
    setO(w);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), inch = Math.round(len * 12), txt = Math.floor(inch / 12) + '′ ' + (inch % 12) + '″';
    return L(a[0], a[1], b[0], b[1], `stroke="#c0392b" stroke-width=".16" marker-start="url(#ar)" marker-end="url(#ar)"`) + C(a[0], a[1], .25, 'fill="#c0392b"') +
      `<g transform="translate(${P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).map(n).join(' ')})"><rect x="-3" y="-2.6" width="6" height="1.9" rx=".5" fill="#c0392b"/><text y="-1.2" font-size="1.25" fill="#fff" font-weight="800" text-anchor="middle">${txt}</text></g>`;
  };
  const inv = (X, Y, w) => w ? [Y, X] : [PW - X, Y];
  const meMarkup = (x, y, a, w) => { setO(w); const [X, Y] = P(x, y), [X2, Y2] = P(x + Math.cos(a), y + Math.sin(a)), deg = Math.atan2(Y2 - Y, X2 - X) * 180 / Math.PI;
    return `<g transform="translate(${n(X)} ${n(Y)}) rotate(${n(deg)})"><path d="M0 0L7 -3.2A7.6 7.6 0 0 1 7 3.2Z" fill="#c0392b" fill-opacity=".25"/><circle r="1.15" fill="#c0392b" stroke="#fff" stroke-width=".35"/></g>`; };
  return {build, selMarkup, measMarkup, meMarkup, inv};
})();
