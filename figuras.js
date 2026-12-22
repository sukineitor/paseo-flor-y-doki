// Flor y Doki: cuerpos esculpidos con funciones de distancia, convertidos en malla y unidos a un esqueleto.
const Fig = (() => {
const T = THREE, {abs, min, max, sqrt, sin, cos, PI, hypot, exp, atan2, acos} = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const sph = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r;
const ell = (x, y, z, a, b, c) => {
  const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1;
};
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  const t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz));
  return hypot(px - ux * t, py - uy * t, pz - uz * t) - (ra + (rb - ra) * t);
};
const box = (x, y, z, a, b, c, r) => {
  const qx = abs(x) - a + r, qy = abs(y) - b + r, qz = abs(z) - c + r;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
// ruido de valor suave
const hsh = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, z = 0) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  return mix(mix(mix(hsh(i, j, k), hsh(i + 1, j, k), u), mix(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), u), v),
    mix(mix(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), u), mix(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), u), v), w);
};

// Surface nets con bloques vacíos descartados. paint(x,y,z) -> [r,g,b,(pelo)]
function mesh(f, lo, hi, h, paint) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), B = 4;
  const at = (i, j, k) => i + nx * (j + ny * k), R = h * B * .87 * 1.6;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const c = f(lo[0] + (i0 + 1.5) * h, lo[1] + (j0 + 1.5) * h, lo[2] + (k0 + 1.5) * h), skip = abs(c) > R;
    for (let k = k0; k < min(k0 + B, nz); k++) for (let j = j0; j < min(j0 + B, ny); j++) for (let i = i0; i < min(i0 + B, nx); i++)
      V[at(i, j, k)] = skip ? c : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  }
  const id = new Int32Array(V.length).fill(-1), P = [], I = [];
  const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { v[c] = V[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); q++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / q) * h, lo[1] + (j + y / q) * h, lo[2] + (k + z / q) * h);
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const N = new Float32Array(P.length), C = new Float32Array(P.length), F = new Float32Array(P.length / 3), e = h * .5;
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2], gx, gy, gz, l;
    for (let r = 0; r < 2; r++) {
      const d0 = f(x, y, z);
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (!r) { const m = clamp(d0, -h * .6, h * .6); x -= gx * m; y -= gy * m; z -= gz * m; }
    }
    P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = gx; N[i + 1] = gy; N[i + 2] = gz;
    const c = paint ? paint(x, y, z, gx, gy, gz) : [1, 1, 1]; C[i] = c[0]; C[i + 1] = c[1]; C[i + 2] = c[2]; F[i / 3] = c[3] || 0;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aFur', new T.BufferAttribute(F, 1)); g.setIndex(I);
  return g;
}
const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const cm = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// Esqueleto: {nombre:[padre,[x,y,z]]}; seg: tramos usados para repartir el peso de cada vértice
function rig(def) {
  const b = {}, list = [], pos = {};
  for (const [k, [p, q]] of Object.entries(def)) {
    const o = new T.Bone(); o.name = k; pos[k] = q; b[k] = o; list.push(o);
    if (p) { o.position.set(q[0] - pos[p][0], q[1] - pos[p][1], q[2] - pos[p][2]); b[p].add(o); } else o.position.set(...q);
  }
  const root = list[0]; root.updateMatrixWorld(true);
  return {b, pos, root, idx: k => list.indexOf(b[k]), skel: new T.Skeleton(list)};
}
function skin(g, r, segs, soft, wfix, adj) {
  const P = g.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const S = segs.map(s => [r.idx(s[0]), ...s[1], ...s[2], s[3]]);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let w;
    if (wfix) w = wfix(x, y, z).map(([k, v]) => [r.idx(k), v]);
    else { const d = S.map((s, j) => [s[0], cap(x, y, z, s[1], s[2], s[3], s[4], s[5], s[6], s[7]) + (adj ? adj(segs[j][0], x, y) : 0)]), m = min(...d.map(q => q[1]));
      w = d.map(q => [q[0], exp(-(q[1] - m) / soft)]).sort((a, b) => b[1] - a[1]).slice(0, 4); }
    let t = 0; for (const q of w) t += q[1];
    w.forEach((q, j) => { si[i * 4 + j] = q[0]; sw[i * 4 + j] = q[1] / t; });
  }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  return g;
}
function bindMesh(g, m, r, parent) { const s = new T.SkinnedMesh(g, m); s.frustumCulled = false; parent.add(s); s.bind(r.skel, new T.Matrix4()); return s; }
const attach = (r, k, o, x, y, z) => { const p = r.pos[k]; o.position.set(x - p[0], y - p[1], z - p[2]); r.b[k].add(o); return o; };
// Cinemática inversa de dos huesos en el plano y/z del padre. dir=1 rodilla adelante, -1 codo atrás
function ik(up, lo, L1, L2, y, z, dir) {
  const D = clamp(hypot(y, z), abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3), th = -atan2(z, -y);
  const a = acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), b = acos(clamp((L2 * L2 + D * D - L1 * L1) / (2 * L2 * D), -1, 1));
  up.rotation.x = th - a * dir; lo.rotation.x = (a + b) * dir; return th + b * dir;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

// ───────────── Flor ─────────────
const U = .0119, HY = 1.512, HZ = .012; // la cabeza se esculpe en cm
function headSDF(X, Y, Z) {
  const s = X / U, x = abs(s), y = (Y - HY) / U, z = (Z - HZ) / U;
  let d = ell(x, y - 3.4, z + 1.2, 7.5, 8.5, 9);
  d = smin(d, ell(x, y + 2.3, z - 1.7, 5.95, 7.9, 6.5), 3);
  d = smin(d, ell(x, y + 8.6, z - 4.9, 2.1, 1.9, 2.4), 4);              // mentón
  d = smin(d, sph(x - 3.3, y + 2.3, z - 4.9, 2.8), 2.6);                 // mejillas
  d = smin(d, ell(x - 2.6, y - 2.6, z - 6.3, 2.8, 1, 1.5), 1.8);          // arco de las cejas
  d = smax(d, -ell(x - 3.05, y - .55, z - 9.6, 2.5, 1.5, 2.5), 1.5);    // cuencas
  d = smin(d, sph(x - 3.02, y - .45, z - 5.5, 2.32), .5);                // párpados
  { const u = (x - 3.05) / 1.92, t = u * .16, v = (y - .42 - t) / (1.08 * sqrt(max(.05, 1 - u * u * .55)));   // abertura almendrada
    d = smax(d, -max((sqrt(u * u + v * v) - 1) * .8, 6.3 - z), .16); }
  d = smin(d, cap(x, y, z, 0, .9, 7.35, 0, -2.1, 8.6, .5, .74), 1.5);   // nariz
  d = smin(d, ell(x, y + 2.45, z - 8.85, .92, .8, .92), .7);
  d = smin(d, sph(x - .98, y + 2.72, z - 8.1, .58), .55);
  const sm = x * x * .155, ly = y + 6.05 - sm;                             // labios con sonrisa suave
  d = smin(d, ell(x, ly - .36, z - 7.62 + x * x * .13, 2.25, .44, .78), .5);
  d = smin(d, ell(x, ly + .46, z - 7.6 + x * x * .15, 1.65, .56, .86), .5);
  d = smax(d, -ell(x, ly, z - 8.6 + x * x * .14, 2.1, .08, .5), .16);
  d = smin(d, ell(x - 7.4, y + .3, z + .8, .75, 2.5, 1.6), .7);           // orejas
  d = smin(d, cap(x, y, z, 0, -7, -1.8, 0, -19, -2.6, 3.2, 4), 2.4);    // cuello
  return d * U;
}
function faceTexture() {
  const [c, g] = canvas(1024, 1024), X = x => 512 + x * 46, Y = y => 470 - y * 46; // cm -> px
  g.fillStyle = '#c48660'; g.fillRect(0, 0, 1024, 1024);
  const rad = (x, y, r, col, sy = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r * 46); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-r * 46, -r * 46, r * 92, r * 92); g.restore(); };
  rad(0, 6, 7, 'rgba(226,170,130,.5)', .7);
  for (const s of [-1, 1]) {
    rad(4.1 * s, -2.7, 3.1, 'rgba(214,96,84,.27)', .8); rad(3 * s, .9, 2.5, 'rgba(120,66,52,.34)', .62); rad(3 * s, -1.2, 1.8, 'rgba(232,178,140,.4)', .5);
  }
  rad(0, -2.6, 1.7, 'rgba(210,102,84,.3)'); rad(0, 0, 1, 'rgba(236,186,148,.5)', 3); rad(0, -8.8, 2, 'rgba(230,172,136,.35)');
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '110,60,40' : '255,214,180'},.045)`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
  // labios
  g.filter = 'blur(2px)';
  const q = g.createLinearGradient(0, Y(-5.3), 0, Y(-7.1)); q.addColorStop(0, '#b0605a'); q.addColorStop(.42, '#b7605a'); q.addColorStop(1, '#cb7c70'); g.fillStyle = q;
  g.beginPath(); g.moveTo(X(-2.25), Y(-5.34)); g.bezierCurveTo(X(-1.2), Y(-5.3), X(-.7), Y(-5.22), X(-.36), Y(-5.24)); g.quadraticCurveTo(X(0), Y(-5.42), X(.36), Y(-5.24));
  g.bezierCurveTo(X(.7), Y(-5.22), X(1.2), Y(-5.3), X(2.25), Y(-5.34)); g.bezierCurveTo(X(1.3), Y(-6.85), X(.6), Y(-7.08), X(0), Y(-7.08)); g.bezierCurveTo(X(-.6), Y(-7.08), X(-1.3), Y(-6.85), X(-2.25), Y(-5.34)); g.fill();
  g.strokeStyle = '#6b2c2d'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-2.4), Y(-5.16)); g.quadraticCurveTo(X(0), Y(-6.85), X(2.4), Y(-5.16)); g.stroke();
  g.filter = 'none';
  for (const s of [-1, 1]) {
    // cejas pelo a pelo
    for (let i = 0; i < 420; i++) { const t = Math.random(), bx = 1.25 + t * 3.95, by = 3.05 + sin(t * 2.35) * .72 - t * .22, th = (.56 * (1 - t * .7)) * (Math.random() - .5) * 1.5, l = .34 + .2 * Math.random();
      g.strokeStyle = `rgba(28,17,16,${.4 + .4 * Math.random()})`; g.lineWidth = 1.9; g.beginPath(); g.moveTo(X(bx * s), Y(by + th)); g.lineTo(X((bx + l * (.35 + t)) * s), Y(by + th + l * (.75 - t))); g.stroke(); }
    // línea de pestañas
    g.strokeStyle = '#1d1011'; g.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const u = -1 + 2 * i / 29, px = 3.05 + u * 2.02, py = .42 + u * .18 + 1.13 * sqrt(max(0, 1 - u * u * .86)) * .98; g.lineWidth = 5 + 5 * (u + 1) / 2; g.beginPath(); g.moveTo(X(px * s), Y(py)); g.lineTo(X((px + .05 + .16 * u) * s), Y(py + .06 + .12 * (u + 1) / 2)); g.stroke(); }
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(60,28,26,.55)'; g.beginPath(); g.moveTo(X(1.5 * s), Y(0)); g.quadraticCurveTo(X(3 * s), Y(-1.25), X(4.95 * s), Y(.5)); g.stroke();
    g.strokeStyle = 'rgba(80,40,34,.5)'; g.beginPath(); g.moveTo(X(1.5 * s), Y(1.3)); g.quadraticCurveTo(X(3 * s), Y(2.5), X(5.1 * s), Y(1.45)); g.stroke();
  }
  return tex(c);
}
function eyeTexture() {
  const [c, g] = canvas(512, 256); g.fillStyle = '#efe6e0'; g.fillRect(0, 0, 512, 256);
  const cx = 128, cy = 128, R = 57; // centro de la esfera mirando a +z
  let q = g.createRadialGradient(cx, cy, R * .8, cx, cy, 100); q.addColorStop(0, 'rgba(170,110,100,0)'); q.addColorStop(1, 'rgba(170,96,90,.5)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  q = g.createRadialGradient(cx, cy, 4, cx, cy, R); q.addColorStop(0, '#0a0504'); q.addColorStop(.42, '#0d0605'); q.addColorStop(.5, '#4a2614'); q.addColorStop(.82, '#331a10'); q.addColorStop(1, '#120908');
  g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 + Math.random() * .05; g.strokeStyle = `rgba(150,88,46,${.1 + Math.random() * .3})`; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + cos(a) * R * .5, cy + sin(a) * R * .5); g.lineTo(cx + cos(a) * R * .85, cy + sin(a) * R * .85); g.stroke(); }
  return tex(c);
}
function strandTexture() {
  const [c, g] = canvas(256, 256); g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 230; i++) { const x = 10 + Math.random() * 236, e = abs(x - 128) / 128, l = 256 * (1 - .55 * e * Math.random()), v = 16 + Math.random() * 44 | 0;
    g.strokeStyle = `rgba(${v + 5},${v},${v + 4},${1 - e * .3})`; g.lineWidth = 1 + Math.random() * 2.2; g.beginPath(); g.moveTo(x, -4); g.quadraticCurveTo(x + (Math.random() - .5) * 8, 128, x + (128 - x) * .12, l); g.stroke(); }
  return tex(c);
}
function flor(track) {
  const J = {root: [null, [0, .90, 0]], spine: ['root', [0, 1, 0]], chest: ['spine', [0, 1.14, 0]], neck: ['chest', [0, 1.33, -.012]], head: ['neck', [0, 1.405, 0]]};
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) Object.assign(J, {['arm' + k]: ['chest', [.152 * s, 1.285, -.006]], ['fore' + k]: ['arm' + k, [.216 * s, 1.045, -.012]], ['hand' + k]: ['fore' + k, [.252 * s, .815, .02]],
    ['leg' + k]: ['root', [.078 * s, .86, 0]], ['shin' + k]: ['leg' + k, [.082 * s, .47, .006]], ['foot' + k]: ['shin' + k, [.082 * s, .09, -.004]]});
  const r = rig(J), G = new T.Group(); G.add(r.root);
  const armSeg = []; for (const k of 'LR') armSeg.push(['arm' + k, J['arm' + k][1], J['fore' + k][1], .048], ['fore' + k, J['fore' + k][1], J['hand' + k][1], .044]);
  // chaqueta acolchada negra, abierta en el cuello
  const jacket = (X, y, z) => {
    const x = abs(X); let d = ell(x, y - 1.17, z + .002, .146, .205, .108);
    d = smin(d, ell(x, y - .985, z + .002, .138, .15, .112), .09); d = smin(d, cap(x, y, z, 0, 1.285, -.012, .128, 1.288, -.008, .056, .052), .06);
    d = smax(d, .925 - y, .02);
    d += .0062 * (1 - abs(sin((y + .02 * x) * PI / .058)) ** .55) - .002;
    const a = clamp((1.285 - y) / .24), b = clamp((1.045 - y) / .23);
    let s = min(cap(x, y, z, .152, 1.285, -.006, .216, 1.045, -.012, .058, .051), cap(x, y, z, .216, 1.045, -.012, .25, .83, .018, .051, .043));
    s += .0062 * (1 - abs(sin((a + b) * .24 * PI / .053)) ** .55) - .002; s = smax(s, .832 - y, .012);
    d = smin(d, s, .035);
    const rr = hypot(x, z + .012), col = max(abs(rr - .068 - (y - 1.33) * .14) - .0105, abs(y - 1.352) - .042); d = smin(d, col, .02);
    const w = ss(1.12, 1.4, y) * .062; d = smax(d, -max(x - w, -(z - .03), 1.12 - y), .012);
    return smax(d, -max(ell(x, y - 1.31, z + .008, .058, .14, .052), 1.2 - y), .006);
  };
  const pj = (x, y, z) => { const n = .9 + .2 * noise(x * 60, y * 60, z * 60); return y < .845 || (y < .945 && abs(x) < .19) ? [.011 * n, .012 * n, .017 * n] : [.017 * n, .018 * n, .026 * n]; };
  const jg = mesh(jacket, [-.33, .78, -.17], [.33, 1.43, .17], track.lo ? .0125 : .0095, pj);
  skin(jg, r, [['root', [0, .9, 0], [0, .97, 0], .13], ['spine', [0, 1, 0], [0, 1.1, 0], .12], ['chest', [-.07, 1.24, 0], [.07, 1.24, 0], .1], ...armSeg], .014, null, (k, x, y) => { if (!/arm|fore/.test(k)) return max(0, abs(x) - mix(.13, .2, ss(1.24, 1.0, y))) * 1.5; const ax = k.endsWith('L') ? x : -x; return max(0, mix(.172, .118, ss(1.02, 1.27, y)) - ax) * 2.5; });
  const nylon = track.mat({color: 0xffffff, vertexColors: true, roughness: .42, metalness: 0}, .9);
  const jm = bindMesh(jg, nylon, r, G); jm.castShadow = jm.receiveShadow = true;
  // blusa blanca
  const tee = mesh((X, y, z) => { const x = abs(X); let d = ell(x, y - 1.17, z + .002, .128, .19, .094); d = smin(d, cap(x, y, z, 0, 1.275, -.012, .1, 1.27, -.008, .045), .05); return max(d, y - 1.322 - .3 * z * 0) + .0012 * sin(y * 90 + x * 30); }, [-.18, 1.0, -.13], [.18, 1.35, .13], .011, () => [.86, .84, .82]);
  attach(r, 'chest', new T.Mesh(tee, track.mat({vertexColors: true, roughness: .85}, .5)), 0, 0, 0);
  // jogger rosa palo
  const pants = (X, y, z) => {
    const x = abs(X); let d = ell(x, y - .9, z + .008, .124, .12, .104);
    const l = min(cap(x, y, z, .074, .85, -.002, .082, .47, .008, .075, .055), cap(x, y, z, .082, .47, .008, .082, .14, -.004, .055, .048));
    d = smin(d, l, .03); d += .0035 * sin(y * 58 + noise(X * 26, y * 14, z * 26) * 7) * (ss(.36, .14, y) + .6 * ss(.1, 0, abs(y - .47)) + .25);
    d = smin(max(d, .135 - y), max(hypot(x - .082, z + .003) - .046, abs(y - .12) - .024), .012);
    return max(d, y - .97);
  };
  const pg = mesh(pants, [-.19, .08, -.15], [.19, 1, .14], track.lo ? .0135 : .0105, (x, y, z) => { const n = .9 + .22 * noise(x * 90, y * 90, z * 90), k = y < .143 ? .86 : 1; return [.4 * n * k, .23 * n * k, .275 * n * k]; });
  const legs = []; for (const k of 'LR') legs.push(['leg' + k, J['leg' + k][1], J['shin' + k][1], .06], ['shin' + k, J['shin' + k][1], J['foot' + k][1], .055]);
  skin(pg, r, [['root', [-.05, .93, 0], [.05, .93, 0], .1], ...legs], .014);
  const pm = bindMesh(pg, track.mat({vertexColors: true, roughness: .93}, .45), r, G); pm.castShadow = pm.receiveShadow = true;
  // zapatillas blancas
  const shoe = mesh((x, y, z) => { let d = smin(ell(x, y - .042, z - .085, .043, .036, .085), ell(x, y - .058, z + .004, .037, .056, .052), .05); d = smin(d, cap(x, y, z, 0, .08, -.006, 0, .115, -.012, .037), .03);
    d = smax(d, .02 - y, .01); d = smin(d, max(ell(x, 0, z - .052, .047 - .008 * ss(.05, -.04, z), 1, .121), abs(y - .015) - .015), .006); return smax(d, y - .112, .008) + .0012 * sin(z * 260) * ss(.02, .06, z) * ss(.05, .07, y) * ss(.028, .018, abs(x)); },
    [-.06, -.006, -.08], [.06, .13, .185], .0062, (x, y, z) => y < .028 ? [.72, .7, .67] : abs(x) > .024 && z > -.02 && z < .06 && y > .035 && abs((z - y * .5) % .022) < .007 ? [.5, .32, .36] : [.83, .82, .8]);
  const sm = track.mat({vertexColors: true, roughness: .6}, .6);
  for (const k of 'LR') { const m = new T.Mesh(shoe, sm); m.castShadow = true; attach(r, 'foot' + k, m, J['foot' + k][1][0], 0, 0); }
  // manos
  const skinM = track.mat({color: 0xc48660, roughness: .52}, .55), hand = curl => mesh((x, y, z) => {
    let d = box(x, y + .038, z, .0135, .034, .031, .012);
    for (let i = 0; i < 4; i++) { const zz = .0235 - i * .0155, l = [.031, .035, .032, .025][i], a = curl * (1 + i * .06), y1 = -.068 - cos(a * .5) * l * .9, x1 = -sin(a * .5) * l * .9, a2 = a * 1.5, sp = (zz) * (1.25 - curl * .25);
      d = smin(d, cap(x, y, z, 0, -.066, zz, x1, y1, sp, .0082, .0074), .006); d = smin(d, cap(x, y, z, x1, y1, sp, x1 - sin(a2) * l * .95, y1 - cos(a2) * l * .95, sp * 1.08, .0074, .006), .003); }
    d = smin(d, cap(x, y, z, -.002, -.018, .024, -.012 - curl * .006, -.045, .046 - curl * .008, .0105, .0085), .012); d = smin(d, cap(x, y, z, -.012 - curl * .006, -.045, .046 - curl * .008, -.018 - curl * .012, -.07, .048 - curl * .016, .0085, .0066), .004);
    return smin(d, cap(x, y, z, 0, .03, 0, 0, -.012, 0, .021, .022), .015);
  }, [-.07, -.15, -.06], [.04, .05, .075], .0044);
  const hl = new T.Mesh(hand(.28), skinM), hr = new T.Mesh(hand(1.75), skinM); hr.scale.x = -1; hl.castShadow = hr.castShadow = true;
  attach(r, 'handL', hl, .254, .835, .02); attach(r, 'handR', hr, -.254, .835, .02);
  // cabeza
  const hg = mesh(headSDF, [-.1, 1.3, -.1], [.1, 1.645, .13], track.lo ? .0034 : .0026), hp = hg.attributes.position, uv = new Float32Array(hp.count * 2);
  for (let i = 0; i < hp.count; i++) { const f = ss(-.01, .02, hp.getZ(i)); uv[i * 2] = .5 + hp.getX(i) / U * 46 / 1024 * f; uv[i * 2 + 1] = f < .5 ? .02 : 1 - (470 - (hp.getY(i) - HY) / U * 46) / 1024; }
  hg.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const face = track.mat({map: faceTexture(), roughness: .5}, .6), hm = new T.Mesh(hg, face); hm.castShadow = false; hm.receiveShadow = false; attach(r, 'head', hm, 0, 0, 0);
  // ojos y párpados que parpadean
  const eyes = [], lids = [], em = track.mat({map: eyeTexture(), roughness: .06}, 1.1), lidM = track.mat({color: 0xb27757, roughness: .55, side: T.DoubleSide}, .5);
  for (const s of [-1, 1]) {
    const e = new T.Mesh(new T.SphereGeometry(2.13 * U, 28, 20), em); const p = new T.Group(); p.add(e); attach(r, 'head', p, 3.02 * U * s, HY + .45 * U, HZ + 5.5 * U); eyes.push(p);
    const g = new T.SphereGeometry(2.22 * U, 24, 12, 0, PI * 2, 0, PI * .5), l = new T.Mesh(g, lidM); attach(r, 'head', l, 3.02 * U * s, HY + .45 * U, HZ + 5.5 * U); lids.push(l);
    const glint = new T.Mesh(new T.SphereGeometry(.17 * U, 8, 6), new T.MeshBasicMaterial({color: 0xffffff})); attach(r, 'head', glint, (3.02 * s + .5) * U, HY + 1.12 * U, HZ + 7.5 * U);
    const ear = new T.Mesh(new T.SphereGeometry(.0045, 10, 8), track.mat({color: 0xf2c25a, metalness: 1, roughness: .2}, 1.5)); attach(r, 'head', ear, 7.6 * U * s, HY - 2.6 * U, HZ + .4 * U);
  }
  // cabello largo con raya al medio
  const hair = (X, Y, Z) => {
    const x = abs(X) / U, y = (Y - HY) / U, z = (Z - HZ) / U; let d = ell(x, y - 3.5, z + 1.5, 8.45, 9.3, 10);
    d = smin(d, ell(x - 6.1, y + 4, z + 1.2, 3.1, 10, 6.4), 2.5);
    d = smax(d, -ell(x, y + 1.6, z - 9, 5.45, 8.3, 9.4), .8);
    const w = (1 - .45 * ss(-6, 5, y)) * mix(10.4, 9.8, ss(-14, -50, y)), bz = mix(-7, -12.4, ss(-4, -19, y));
    let c = max(ell(x, 0, z - bz, w, 1, 2.5 - ss(-30, -52, y) * 1.3), y - 6, -52 - y); d = smin(d, c, 4);
    const fz = mix(1.5, 11.6, ss(-9, -22, y)), fx = mix(7.2, 7.9, ss(-6, -20, y));
    c = max(ell(x - fx, 0, z - fz, 2.9 - 1.9 * ss(-9, 3, y) - ss(-24, -44, y) * 1.3, 1, 1.9 - ss(-24, -44, y) * .8), y - 3, -44 - y); d = smin(d, c, 3);
    d = smax(d, -(ell(x, y - 13.4, z - .5, .34, 1.1, 8.5)), .5);
    d += .07 * sin(atan2(x, z + 12) * 46) * ss(4, -4, y);
    return d * U * .82;
  };
  const hw = (x, y) => { const t = ss(1.27, 1.42, y); return [['head', t + 1e-4], ['chest', 1 - t + 1e-4]]; };
  const cg = mesh(hair, [-.135, .9, -.19], [.135, 1.665, .19], track.lo ? .0085 : .0066, () => [.011, .009, .012]); skin(cg, r, [], 1, hw);
  const uHair = {uT: track.uT, uK: {value: new T.Vector3(0, 1, 0)}, uKc: {value: new T.Color()}, uK2: {value: new T.Vector3(0, 1, 0)}, uKc2: {value: new T.Color()}, uSway: {value: .5}};
  const hairMat = o => { const m = track.mat({roughness: .62, ...o}, .16); m.onBeforeCompile = s => { Object.assign(s.uniforms, uHair);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTan; varying vec3 vTan; varying float vS; uniform float uT,uSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float hw=clamp((1.36-position.y)*2.4,0.,1.); hw*=hw; transformed.x+=uSway*hw*(.022*sin(uT*1.7+position.y*5.)+.009*sin(uT*3.9+position.x*30.)); transformed.z+=uSway*hw*(.012*sin(uT*2.1+position.x*20.)-(position.z<0.?.03:0.)*hw);
        vTan=normalize(normalMatrix*mat3(modelMatrix)*vec3(0.,0.,0.)+(viewMatrix*modelMatrix*vec4(aTan,0.)).xyz); vS=fract(sin(floor(position.x*900.)*12.9+floor(position.z*700.)*78.2)*437.5);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTan; varying float vS; uniform vec3 uK,uKc,uK2,uKc2; float kk(vec3 t,vec3 l,vec3 v,float e){float d=dot(t,normalize(l+v));return pow(max(0.,1.-d*d),e);}')
      .replace('#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition),tt=normalize(vTan+normal*(.12+.2*vS)); float w1=.35+.65*vS;
        outgoingLight+=uKc*(kk(tt,normalize((viewMatrix*vec4(uK,0.)).xyz),vv,70.)*.1*w1+.004)+uKc2*kk(tt,normalize((viewMatrix*vec4(uK2,0.)).xyz),vv,36.)*.12*w1;
        #include <opaque_fragment>`); }; return m; };
  { const n = cg.attributes.position.count, t = new Float32Array(n * 3), N = cg.attributes.normal, P = cg.attributes.position; // dirección del mechón: hacia abajo sobre la superficie
    for (let i = 0; i < n; i++) { const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), top = ss(1.5, 1.6, P.getY(i)), ax = Math.sign(P.getX(i)) * top, k = ax * nx - ny; t[i * 3] = ax - nx * k; t[i * 3 + 1] = -1 - ny * k; t[i * 3 + 2] = -nz * k; }
    cg.setAttribute('aTan', new T.BufferAttribute(t, 3)); }
  const hv = bindMesh(cg, hairMat({vertexColors: true}), r, G); hv.castShadow = true;
  { // mechones finos encima
    const P = [], N = [], UV = [], TA = [], I = [], v = new T.Vector3(), a = new T.Vector3(), n = new T.Vector3(), s = new T.Vector3(), cnt = track.lo ? 190 : 320, SEG = track.lo ? 16 : 22;
    for (let i = 0; i < cnt; i++) {
      const sd = i & 1 ? 1 : -1, z0 = mix(6.6, -9.6, Math.random() ** .9), k = sqrt(1 - (z0 / 10.6) ** 2), front = z0 > 1.6 && Math.random() < .85, off = .12 + Math.random() * .5, j = (Math.random() - .5), len = Math.random();
      const pts = []; for (const ph of [.05, .3, .6, .95, 1.3]) { const zz = z0 - 1.5 - (front ? ph * ph * 3.2 : ph * 2.2); pts.push([(8.5 + off) * k * sin(ph) + (front ? ph * .75 : 0), 3.5 + (9.35 + off) * k * cos(ph), zz]); }
      if (front) pts.push([8.5 + off + j, -5, .5 + j * 3], [8.8 + off + j * 1.5, -12, 4.5 + j * 2.5], [8.4 + j * 3.6, -21, 13 + off - abs(j) * 1.4], [8.2 + j * 3.8, -32, 13 + off - abs(j)], [8 + j * 3, -40 - len * 6, 12.4 + off]);
      else { const x = clamp((9.6 - z0) * -.02 + Math.random(), 0, 1) * 10.6; pts.push([mix(8, x, .45), -5, -6.6 - off], [mix(8, x, .8), -13, -11 - off], [x, -22, -14.6 - off], [x * .97 + j, -36, -14.4 - off], [x * .9 + j, -48 - len * 7, -13.6 - off]); }
      const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0] * sd * U, HY + p[1] * U, HZ + p[2] * U))), b = P.length / 3, W = (.95 + Math.random() * .8) * U;
      for (let q = 0; q <= SEG; q++) { const t = q / SEG; cv.getPoint(t, v); cv.getTangent(t, a); n.set(v.x, 0, v.z - (v.y < 1.36 ? 0 : HZ - .015)); if (v.y > 1.5) n.y = v.y - 1.53; n.addScaledVector(a, -n.dot(a)).normalize(); s.crossVectors(a, n).normalize();
        const w = W * (.75 + .5 * sin(t * 2.6)); for (const e of [-1, 1]) { P.push(v.x + s.x * w * e, v.y + s.y * w * e, v.z + s.z * w * e); N.push(n.x + s.x * e * .45, n.y + s.y * e * .45, n.z + s.z * e * .45); TA.push(a.x, a.y, a.z); UV.push((e + 1) / 2, 1 - t); }
        if (q) { const o = b + q * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aTan', new T.Float32BufferAttribute(TA, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); skin(g, r, [], 1, hw);
    bindMesh(g, hairMat({map: strandTexture(), alphaTest: .38, side: T.DoubleSide}), r, G);
  }
  // collar con dije de corazón
  const gold = track.mat({color: 0xf0bd55, metalness: 1, roughness: .22}, 1.8);
  { const c = new T.CatmullRomCurve3([[-.05, 1.335, .02], [-.036, 1.29, .082], [-.012, 1.247, .098], [0, 1.238, .1], [.012, 1.247, .098], [.036, 1.29, .082], [.05, 1.335, .02]].map(p => new T.Vector3(...p)));
    attach(r, 'chest', new T.Mesh(new T.TubeGeometry(c, 30, .0011, 5), gold), 0, 0, 0);
    const h = new T.Shape(); h.moveTo(0, -.011); h.bezierCurveTo(-.016, .001, -.011, .013, 0, .006); h.bezierCurveTo(.011, .013, .016, .001, 0, -.011);
    const g = new T.ExtrudeGeometry(h, {depth: .003, bevelSize: .002, bevelThickness: .002, bevelSegments: 3, curveSegments: 10}); attach(r, 'chest', new T.Mesh(g, gold), 0, 1.225, .099); }
  const grip = new T.Object3D(); attach(r, 'handR', grip, -.262, .752, .02);
  G.traverse(o => { o.userData.who = 'flor'; });
  return {G, r, b: r.b, J, eyes, lids, uHair, grip};
}

// ───────────── Doki ─────────────
function doki(track) {
  const J = {root: [null, [0, .215, -.09]], chest: ['root', [0, .22, .03]], neck: ['chest', [0, .26, .095]], head: ['neck', [0, .335, .145]], earL: ['head', [.05, .395, .135]], earR: ['head', [-.05, .395, .135]], tail: ['root', [0, .25, -.165]], tail2: ['tail', [0, .315, -.205]]};
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) Object.assign(J, {['fa' + k]: ['chest', [.046 * s, .185, .075]], ['fb' + k]: ['fa' + k, [.047 * s, .105, .068]], ['fp' + k]: ['fb' + k, [.047 * s, .024, .076]], ['ha' + k]: ['root', [.05 * s, .195, -.115]], ['hb' + k]: ['ha' + k, [.052 * s, .11, -.1]], ['hp' + k]: ['hb' + k, [.052 * s, .024, -.125]]});
  const r = rig(J), G = new T.Group(); G.add(r.root);
  const f = (X, y, z) => {
    const x = abs(X); let d = cap(x, y, z, 0, .222, -.105, 0, .226, .07, .066, .07); d = smin(d, sph(x, y - .205, z - .085, .056), .04);
    d = smin(d, cap(x, y, z, 0, .235, .075, 0, .325, .135, .056, .05), .05);
    let h = ell(x, y - .376, z - .147, .075, .067, .069); h = smin(h, ell(x - .024, y - .342, z - .178, .03, .028, .036), .03);
    h = smin(h, cap(x, y, z, 0, .347, .19, 0, .341, .25, .033, .0235), .02); h = smin(h, ell(x, y - .322, z - .218, .021, .011, .034), .012);
    h = smax(h, -sph(x - .036, y - .379, z - .222, .013), .014); d = smin(d, h, .03);
    d = smin(d, min(ell((x - .066) * .8 + (y - .405) * .6, (y - .405) * .8 - (x - .066) * .6, z - .137, .013, .033, .032), ell((x - .1) * .75 - (y - .386) * .66, (y - .386) * .75 + (x - .094) * .66, z - .142, .011, .042, .029)), .02);
    d = smin(d, min(cap(x, y, z, .044, .185, .075, .047, .105, .068, .033, .0235), cap(x, y, z, .047, .105, .068, .047, .03, .074, .0225, .0195)), .03); d = smin(d, ell(x - .047, y - .019, z - .088, .0235, .019, .031), .012);
    d = smin(d, min(cap(x, y, z, .046, .195, -.112, .052, .11, -.1, .046, .028), cap(x, y, z, .052, .11, -.1, .052, .03, -.127, .0245, .019)), .03); d = smin(d, ell(x - .052, y - .019, z + .112, .0225, .019, .031), .012);
    d = smin(d, min(cap(x, y, z, 0, .245, -.16, 0, .315, -.205, .02, .024), cap(x, y, z, 0, .315, -.205, 0, .375, -.175, .024, .017)), .02);
    return d;
  };
  const tan = hex(0xcb8d4e), lt = hex(0xecc48c), wh = hex(0xf4e8d8), dk = hex(0x5d3218), rust = hex(0x9a5424);
  const paint = (X, y, z) => {
    const x = abs(X); let c = cm(tan, rust, .5 * ss(.26, .3, y) * ss(.08, -.02, z)), L = .85; c = cm(c, lt, ss(.2, .14, y) * .7); c = cm(c, lt, .5 * noise(X * 40, y * 40, z * 40));
    const headd = ss(.3, .335, y) * ss(.06, .11, z);
    c = cm(c, wh, .85 * ss(.06, .02, x) * ss(.075, .11, z) * ss(.31, .27, y) * ss(.12, .16, y));                 // pecho claro
    if (y < .06) c = cm(c, wh, ss(.06, .045, y));                                                                  // patitas blancas
    L = mix(L, .42, headd); L = mix(L, .16, headd * ss(.18, .23, z)); c = cm(c, lt, .75 * headd * ss(.2, .225, z)); L = mix(L, .95, ss(.066, .082, x) * headd); L = mix(L, .3, ss(.1, .05, y)); L = mix(L, 1.25, ss(-.165, -.195, z) * ss(.25, .3, y));
    c = cm(c, dk, .75 * ss(.095, .112, x) * headd); c = cm(c, dk, .5 * ss(.235, .26, z) * ss(.33, .35, y) * ss(.03, .008, x)); c = cm(c, dk, .5 * ss(.02, .01, hypot(x - .036, y - .368, z - .214)));
    c = cm(c, lt, .6 * headd * ss(.02, .01, hypot(x - .034, y - .4, z - .205))); c = cm(c, lt, .5 * headd * ss(.345, .32, y) * ss(.17, .2, z));
    return [...c, L];
  };
  const g = mesh(f, [-.15, -.004, -.25], [.16, .47, .29], track.lo ? .0084 : .0072, paint), segs = [['root', [0, .222, -.13], [0, .222, -.04], .066], ['chest', [0, .222, .02], [0, .215, .08], .068], ['neck', [0, .27, .1], [0, .31, .13], .05], ['head', [0, .37, .13], [0, .35, .23], .05], ['tail', [0, .25, -.165], [0, .315, -.205], .02], ['tail2', [0, .315, -.205], [0, .375, -.175], .022]];
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) segs.push(['ear' + k, [.068 * s, .405, .137], [.1 * s, .385, .142], .02], ['fa' + k, J['fa' + k][1], J['fb' + k][1], .026], ['fb' + k, J['fb' + k][1], J['fp' + k][1], .021], ['fp' + k, [.047 * s, .018, .075], [.047 * s, .018, .105], .02], ['ha' + k, J['ha' + k][1], J['hb' + k][1], .034], ['hb' + k, J['hb' + k][1], J['hp' + k][1], .021], ['hp' + k, [.052 * s, .018, -.125], [.052 * s, .018, -.095], .02]);
  skin(g, r, segs, .0085);
  // pelaje: capas concéntricas con mechones recortados en el shader
  const layers = track.lo ? 11 : 18;
  for (let i = 0; i <= layers; i++) {
    const h = i / layers, m = i ? new T.MeshLambertMaterial({vertexColors: true}) : track.mat({vertexColors: true, roughness: .9}, .3);
    m.onBeforeCompile = s => { s.uniforms.uH = {value: h}; s.uniforms.uT = track.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFur; uniform float uH,uT; varying vec3 vB; varying float vF;\nfloat n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n#define H(o) fract(sin(dot(i+o,vec3(12.9,78.2,37.7)))*4375.5)\nreturn mix(mix(mix(H(vec3(0,0,0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vB=position; vF=aFur; float cl=n3(position*46.); float len=.031*aFur*(.55+.9*cl); vec3 cb=vec3((cl-.5)*1.2,-.55,-.75)+.7*vec3(n3(position*30.+7.)-.5,n3(position*30.+19.)-.5,n3(position*30.+31.)-.5); cb.x+=.25*sin(uT*2.3+position.z*18.);
          transformed+=normal*len*uH*(1.-.25*uH)+cb*len*uH*uH*.75;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uH; varying vec3 vB; varying float vF; float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 q=mat3(.61,.52,-.6,-.33,.85,.41,.72,-.05,.69)*vB*(520.-90.*vF),ci=floor(q); float rn=h3(ci); ${i ? 'if(vF<.02)discard; vec3 o=fract(q)-.5-.3*(vec3(h3(ci+1.),h3(ci+2.),h3(ci+3.))-.5); float ln=.35+.65*rn; if(uH>ln||length(o)>.66*sqrt(1.-uH/ln)+.08)discard;' : ''}
          diffuseColor.rgb*=mix(.42,1.28,pow(uH,.7))*(.82+.36*rn);`); };
    m.customProgramCacheKey = () => 'fur' + (i ? 1 : 0);
    const s = bindMesh(g, m, r, G); if (!i || i === 6) s.castShadow = i === 0; s.receiveShadow = i > 0;
  }
  // hocico, ojos, lengua y lana roja
  const blk = track.mat({color: 0x0a0809, roughness: .22}, 1.2), nose = new T.Mesh(new T.SphereGeometry(.0125, 18, 14), blk); nose.scale.set(1.1, .82, .75); attach(r, 'head', nose, 0, .3535, .2705);
  const eyeM = track.mat({color: 0x050302, roughness: .08}, .7), lids = [];
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.0125, 20, 16), eyeM); attach(r, 'head', e, .0355 * s, .377, .2075);
    const l = new T.Mesh(new T.SphereGeometry(.0134, 16, 8, 0, 6.3, 0, PI / 2), track.mat({color: 0x8a5128, roughness: .9}, .3)); attach(r, 'head', l, .0355 * s, .377, .2072); lids.push(l);
    const q = new T.Mesh(new T.SphereGeometry(.0021, 8, 6), new T.MeshBasicMaterial({color: 0xffffff})); attach(r, 'head', q, .0355 * s + .004, .383, .2198); }
  const tongue = new T.Mesh(new T.SphereGeometry(.011, 14, 10), track.mat({color: 0xe0697a, roughness: .35}, .8)); tongue.scale.set(.85, .32, 1.35); tongue.rotation.x = .55; attach(r, 'head', tongue, 0, .3225, .258);
  const wool = track.mat({color: 0xb3121f, roughness: .95}, .4), band = new T.Mesh(new T.TorusGeometry(.069, .0062, 8, 40), wool); band.rotation.x = PI / 2 - .75; attach(r, 'neck', band, 0, .287, .112);
  for (const s of [-1, 1]) { const l = new T.Mesh(new T.TorusGeometry(.014, .0045, 7, 18), wool); l.scale.set(1.35, .8, 1); l.rotation.set(-.2, 0, .3 * s); attach(r, 'neck', l, .019 * s, .243, .172);
    const e = new T.Mesh(new T.CylinderGeometry(.0042, .0036, .048, 7), wool); e.rotation.set(-.12, 0, .32 * s); attach(r, 'neck', e, .013 * s, .216, .176); }
  const bell = new T.Mesh(new T.SphereGeometry(.0095, 14, 12), track.mat({color: 0xf2bd4c, metalness: 1, roughness: .2}, 1.8)); attach(r, 'neck', bell, 0, .24, .181);
  const ring = new T.Object3D(); attach(r, 'neck', ring, 0, .335, .055);
  G.scale.setScalar(1.12);
  return {G, r, b: r.b, J, lids, ring, tongue};
}
return {flor, doki, ik, mesh, noise, clamp, mix, ss, canvas, tex, box, cap, ell, smin};
})();
