// Dirección de la escena: marcha, cámara, anochecer, encendido, saludo y toques.
{
const $ = i => document.getElementById(i), {clamp, mix, ss, ik} = Fig, {sin, cos, PI, min, max, abs, exp} = Math, T = THREE;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = min(screen.width, screen.height) < 820 || (navigator.hardwareConcurrency || 8) <= 4, lo = small;
const wait = () => new Promise(r => setTimeout(r, 16));
const fail = m => { $('go').hidden = true; $('lead').textContent = m; };
// momentos clave (segundos)
const K = {stop: 24.5, light: 21.5, turn: 29.5, sky: 37, bar: 40.5}, V0 = 1.05, Z0 = 14.6, ZE = -9.4;

async function main() {
  let R; try { R = new T.WebGLRenderer({canvas: $('c'), antialias: true, powerPreference: 'high-performance'}); } catch (e) { return fail('Este navegador no puede mostrar gráficos 3D. Ábrelo en Chrome o Safari actualizado.'); }
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  let step = 0; const go = async f => { const r = f(); $('go').firstChild.style.transform = `scaleX(${++step / 8})`; await wait(); return r; }; await wait();
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .1, 300); scene.add(cam); scene.fog = new T.FogExp2(0xd9a894, .017);
  const mats = [], tr = {lo, uT: {value: 0}, uP: {value: 0}, uS: {value: 1}, uOn: {value: 0}, uCh: {value: new T.Vector4(1, 1, 1, 1)}, uTreeGl: {value: 0}, mat(o, e = 1) { const m = new T.MeshStandardMaterial(o); m.userData.e = e; m.envMapIntensity = e; mats.push(m); return m; }};
  if (document.fonts) await Promise.race([document.fonts.load('60px "Berkshire Swash"', 'Feliz Navidad'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const F = await go(() => Fig.flor(tr)), D = await go(() => Fig.doki(tr)); scene.add(F.G, D.G);
  const sky = await go(() => Park.sky(tr)); scene.add(sky, Park.hills(tr));
  const P = await go(() => Park.build(tr)); scene.add(P.G);
  const snow = Park.snow(tr), fw = Park.fireworks(tr), text = await go(() => Park.greeting(tr, cam)); scene.add(snow, fw.pts);
  // reflejos: un entorno para la tarde y otro para la noche con luces
  const envs = await go(() => { const pm = new T.PMREMGenerator(R), mk = (lo, hi, sp) => { const s = new T.Scene(), u = {a: {value: new T.Color(...lo)}, b: {value: new T.Color(...hi)}}; s.add(new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.ShaderMaterial({side: 1, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){float y=normalize(p).y;gl_FragColor=vec4(mix(a,b,smoothstep(-.1,.7,y))*(y<0.?.7:1.),1.);}'})));
    for (const [c, x, y, z, r] of sp) { const m = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshBasicMaterial({color: new T.Color(...c)})); m.position.set(x, y, z); s.add(m); } const t = pm.fromScene(s, .02).texture; return t; };
    const li = []; for (let i = 0; i < 26; i++) { const a = i * 2.4; li.push([[[9, 1.5, 1], [9, 5, 1.2], [1.2, 7, 2], [1.5, 3, 10]][i % 4], sin(a) * 7, -1 + (i % 9) * .8, cos(a) * 7, .28]); }
    return [mk([.95, .66, .55], [.42, .5, .82], [[[14, 7, 3.5], -3, 1.6, 7, 1.1]]), mk([.10, .10, .2], [.03, .05, .14], [...li, [[7, 4.4, 2.2], 0, 2, -7, 1.5]])]; });
  scene.environment = envs[0];
  // luces
  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1), sun = new T.DirectionalLight(0xffffff, 1), fill = new T.DirectionalLight(0xffffff, 1), treeL = new T.PointLight(0xffb066, 0, 26, 1.5), fwL = new T.PointLight(0xffffff, 0, 90, .8), lampL = new T.PointLight(0xffb46a, 0, 9, 1.6);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(lo ? 1024 : 2048); sun.shadow.normalBias = .02; sun.shadow.bias = -.0006; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, {left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 30}); scene.add(hemi, sun, sun.target, fill, fill.target, treeL, fwL, lampL); treeL.position.set(0, 3.1, Park.TREE.z + 3.3);
  // correa
  const LN = 26, leashG = new T.TubeGeometry(new T.LineCurve3(new T.Vector3(), new T.Vector3(0, 1, 0)), LN, .0055, 5), leash = new T.Mesh(leashG, tr.mat({color: 0xb3121f, roughness: .7}, .5)); leash.frustumCulled = false; leash.castShadow = true; scene.add(leash);

  // ───── estado ─────
  let t = 0, run = false, S, dpr = 1, W = 1, Hh = 1; const st = () => ({fz: Z0, ph: 0, dph: 0, spd: 0, yaw: PI, foot: [0, 0], sit: 0, blink: 2, dblink: 1, wave: 0, dance: 0, bark: 0, mode: 0, nextFw: 0, yawU: 0, pit: 0, zoom: 1, flash: 0, music: false, cap: -1, look: 0, ch: [1, 1, 1, 1], lastBeat: 0, chan: 0, dx: 0}); S = st();
  const flat = new T.Color(), c1 = (o, a, b, c, p) => p < .5 ? o.set(a).lerp(flat.set(b), p * 2) : o.set(b).lerp(flat.set(c), p * 2 - 1);
  const v = new T.Vector3(), w = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), look = new T.Vector3(), eyeT = new T.Vector3(), tmpQ = new T.Quaternion();

  // toma: [t, posición, mirada, zoom horizontal mínimo en m] relativa a Flor
  const wide = () => cam.aspect > 1;
  const SH = [[0, [1.5, 1.2, -4.0], [.18, .92, 0]], [6, [1.0, 1.12, -3.7], [.2, .86, 0]], [9.5, [2.5, .5, -2.2], [.34, .5, -.25]], [13, [3.0, .6, -.2], [.25, .68, -.2]], [17, [1.9, 1.55, 3.9], [.15, 1.1, -.6]], [21.5, [.7, 1.65, 4.9], [.1, 2.5, -6]], [28, [.35, 1.35, 5.3], [.1, 2.9, -6]], [30.8, [.75, 1.32, 2.9], [.16, .98, 0]], [34.5, [.35, 1.2, 2.7], [.16, 1, 0]], [39.5, [.15, 1.0, 6.2], [.15, 2.5, 0]], [1e9, [.15, 1.0, 6.2], [.15, 2.5, 0]]];
  function shot(tt, p, l) { let i = 0; while (i < SH.length - 2 && SH[i + 1][0] <= tt) i++; const a = SH[i], b = SH[i + 1], k = b[0] > 1e8 ? 0 : ss(a[0], b[0], tt); for (const [o, j] of [[p, 1], [l, 2]]) o.set(mix(a[j][0], b[j][0], k), mix(a[j][1], b[j][1], k), mix(a[j][2], b[j][2], k)); }

  const CAP = [[.8, 5.5, 'Flor salió a pasear con Doki'], [8.5, 13, 'Doki va adelante, olfateando la nieve'], [15, 20, 'Y mientras caminaban, se hizo de noche…'], [30.8, 35, '¿Ya viste, Doki?'], [42, 51, 'Para Flor y Doki, con todo el cariño']];
  function captions() { const i = CAP.findIndex(c => t >= c[0] && t < c[1]); if (i === S.cap) return; S.cap = i; const e = $('cap'); e.classList.toggle('on', i >= 0); if (i >= 0) e.textContent = CAP[i][2]; }

  // ───── animación de los cuerpos ─────
  const J = F.J, L1 = .39, L2 = .38, HIP = .86, ANK = .09;
  function foot(u, st0, S0, lift) { // u 0..1 → [z, altura, cabeceo]
    if (u < st0) { const k = u / st0; return [S0 * (.5 - k), 0 + .045 * ss(.72, 1, k), -.28 * ss(.18, 0, k) + .6 * ss(.7, 1, k)]; }
    const k = (u - st0) / (1 - st0), e = k * k * (3 - 2 * k); return [S0 * (-.5 + e), lift * sin(PI * k) + .045 * (1 - k) ** 2, mix(.6, -.28, ss(0, .8, k))]; }
  function animFlor(dt) {
    const b = F.b, g = S.spd / V0, T0 = 1.04, tt = tr.uT.value, br = sin(tt * 1.7); S.ph += dt / T0 * (g > .02 ? mix(.75, 1, g) : 0); const st0 = .6, SL = S.spd * st0 * T0 / mix(.75, 1, g), ph = S.ph;
    const bob = -.003 * g + .014 * g * cos(ph * 4 * PI + .6), sw = sin(ph * 2 * PI);
    b.root.position.set(.012 * g * sin(ph * 2 * PI + .4) + .012 * S.look * sin(tt * .8), .9 + bob - .004, 0); b.root.rotation.set(.02 * g, .09 * g * sw, .02 * g * cos(ph * 2 * PI));
    [['L', 0], ['R', .5]].forEach(([k, o], i) => { const u = (ph + o) % 1, [z, h, pt] = foot(u, st0, SL, .085 * g), y = ANK + h * g, hy = b.root.position.y - .04; const r = ik(b['leg' + k], b['shin' + k], L1, L2, y - hy, z + .012, 1); b['foot' + k].rotation.x = -r + pt * g; b['leg' + k].rotation.y = -b.root.rotation.y;
      const s = u < st0; if (s && !S.foot[i] && g > .3 && run) Sound.step(g); S.foot[i] = s; });
    b.spine.rotation.set(.015 * g, -.05 * g * sw, -.012 * g * cos(ph * 2 * PI)); b.chest.rotation.set(-.01 + .007 * br, -.1 * g * sw, 0); b.chest.scale.setScalar(1 + .003 * br);
    // brazos: el derecho lleva la correa, el izquierdo se mece o saluda
    const wv = S.wave > 0 ? ss(0, .5, S.wave) * ss(0, .5, S.wt - S.wave) : 0; if (S.wave > 0) S.wave -= dt; const sL = -.42 * g * sw;
    b.armL.rotation.set(mix(sL + .03 * br, -.35, wv), 0, mix(.0, .62, wv)); b.foreL.rotation.set(mix(-.28 - .22 * g * max(0, sw * -1) - .1, -.25, wv), 0, mix(0, 2.05 + .3 * sin(tt * 9), wv)); b.handL.rotation.set(0, mix(0, -1.5, wv), mix(0, .16 * sin(tt * 9 - .6), wv));
    b.armR.rotation.set(-.16 + .1 * g * sw, 0, .04); b.foreR.rotation.set(-.62 + .06 * g * sw, 0, .1); b.handR.rotation.set(-.12, 0, 0);
    // cabeza: mira a Doki, al árbol, a la cámara
    const toDog = ss(2, 3.2, t) * ss(6.2, 5, t) + ss(9.5, 10.5, t) * ss(13, 12, t) + ss(30.8, 31.4, t) * ss(33.8, 33, t), up = ss(20.5, 22.5, t) * ss(K.turn + .2, K.turn - .6, t), final = ss(33.4, 34.6, t), glance = final * (.5 + .5 * sin(tt * .31)) ** 6;
    const hy = -.42 * toDog + .06 * sin(tt * .5) * (1 - toDog) - .5 * glance, hx = .3 * toDog - .3 * up - .05 * final + .05 * g * cos(ph * 4 * PI) * .4 + .015 * br + .26 * glance;
    b.neck.rotation.set(hx * .4, hy * .4, -.02 * sw * g); b.head.rotation.set(hx * .6, hy * .6, .05 * sin(tt * .43) - .06 * toDog + .05 * final);
    F.eyes.forEach(e => e.rotation.set(.12 * toDog - .1 * up, -.18 * toDog + .06 * sin(tt * .7), 0));
    S.blink -= dt; if (S.blink < -.16) S.blink = Park.rnd(1.8, 4.6); const bl = S.blink < 0 ? sin(-S.blink / .16 * PI) : 0; F.lids.forEach(l => l.rotation.x = mix(-.47 - .1 * up, .62, bl)); F.uHair.uSway.value = mix(.35, 1.15, g) * (calm ? .4 : 1);
  }
  const dl1 = .08, dl2 = .081;
  function animDoki(dt) {
    const b = D.b, g = S.spd / V0, tt = tr.uT.value, sit = S.sit, T0 = .42; S.dph += dt / T0 * (g > .02 ? mix(.7, 1, g) : 0); const SL = S.spd * .5 * T0 / 1.12, ph = S.dph;
    if (S.dance > 0) S.dance -= dt; const dn = S.dance > 0 ? ss(0, .25, S.dance) * ss(0, .25, S.dt - S.dance) : 0, hop = dn * abs(sin(tt * 9.5)) * .1;
    const s2 = sit * (1 - dn), pit = -.62 * s2; // se sienta: baja la cadera y levanta el pecho
    b.root.position.set(0, .215 - .083 * s2 + .007 * g * cos(ph * 4 * PI) + hop, -.09 + .012 * s2); b.root.rotation.set(pit + .16 * dn * sin(tt * 9.5), .05 * g * sin(ph * 2 * PI) + .1 * dn * sin(tt * 19), 0); b.chest.rotation.set(.1 * s2, -.05 * g * sin(ph * 2 * PI), 0);
    // patas: el objetivo se fija en el suelo y se pasa al espacio del hueso padre
    const leg = (n1, n2, n3, par, tz, ty, dir, pt) => { let py, pz, pr; const rp = b.root.position, a = b.root.rotation.x, o = b[n1].position; if (par === 'root') { py = rp.y + o.y * cos(a) - o.z * sin(a); pz = rp.z + o.y * sin(a) + o.z * cos(a); pr = a; } else { const c = b.chest.position, a2 = a + b.chest.rotation.x, y = rp.y + c.y * cos(a) - c.z * sin(a), z = rp.z + c.y * sin(a) + c.z * cos(a); py = y + o.y * cos(a2) - o.z * sin(a2); pz = z + o.y * sin(a2) + o.z * cos(a2); pr = a2; }
      const dy = ty - py, dz = tz - pz, ly = dy * cos(pr) + dz * sin(pr), lz = -dy * sin(pr) + dz * cos(pr); const r = ik(b[n1], b[n2], dl1, dl2 * (par === 'root' ? 1.09 : 1), ly, lz, dir); b[n3].rotation.x = -r - pr + pt; };
    [['L', 0], ['R', .5]].forEach(([k, o]) => { const f = foot((ph + o) % 1, .5, SL, .036), h = foot((ph + o + .5) % 1, .5, SL, .032);
      leg('fa' + k, 'fb' + k, 'fp' + k, 'chest', mix(.074 + f[0] * g, .078, s2), .024 + f[1] * .5 * g + hop, -1, f[2] * .7 * g); leg('ha' + k, 'hb' + k, 'hp' + k, 'root', mix(-.125 + h[0] * g, -.035, s2), .024 + h[1] * .5 * g + hop, 1, h[2] * .7 * g); });
    const wag = sin(tt * (14 + 6 * dn)) * (.35 + .3 * s2 + .3 * dn); b.tail.rotation.set(-.1 + .5 * s2, 0, wag * .8); b.tail2.rotation.set(0, 0, wag);
    if (S.bark > 0) S.bark -= dt; const bk = S.bark > 0 ? max(0, sin((S.bark * 4.17 % 1) * PI * 1)) : 0, sniff = ss(8.8, 9.6, t) * ss(12.6, 11.8, t), up = ss(21, 22.5, t) * ss(K.turn, K.turn - .5, t), toF = ss(31, 31.7, t) * ss(34, 33.4, t) + ss(2.4, 3.2, t) * ss(5, 4.2, t), cu = sin(tt * .37) ** 9;
    b.neck.rotation.set(-pit * .55 + .5 * sniff - .12 * up - .15 * bk, .12 * sin(tt * .6), 0); b.head.rotation.set(-pit * .4 - .02 + .42 * sniff - .28 * up - .28 * toF - .22 * bk + .04 * g * cos(ph * 4 * PI) + .03 * sniff * sin(tt * 22), (.14 * sin(tt * .53) + .3 * sniff * sin(tt * 1.6)) * (1 - toF) + .75 * toF * (t > K.turn ? 1 : 1), .3 * cu * s2 + .12 * sin(tt * .9));
    const ef = .13 * g * sin(ph * 4 * PI) + .5 * dn * abs(sin(tt * 9.5)); b.earL.rotation.set(0, 0, ef - .05 + .2 * bk); b.earR.rotation.set(0, 0, -ef + .05 - .2 * bk);
    S.dblink -= dt; if (S.dblink < -.14) S.dblink = Park.rnd(1.5, 4); const bl = S.dblink < 0 ? sin(-S.dblink / .14 * PI) : 0; D.lids.forEach(l => l.rotation.x = mix(-.95, .7, bl)); const pa = abs(sin(tt * 7)); D.tongue.scale.z = 1.25 + .2 * pa; D.tongue.position.y = .3225 - D.J.head[1][1] - .0015 * pa;
    const o = (S.dph * 2 | 0); if (o !== S.dj && g > .3 && run) { S.dj = o; if (o % 2) Sound.jingle(g); }
  }
  function updLeash() {
    F.grip.getWorldPosition(A); D.ring.getWorldPosition(B); const p = leashG.attributes.position, sag = max(.03, .34 - A.distanceTo(B) * .22), n = 6; const side = w.set(B.z - A.z, 0, A.x - B.x).normalize();
    for (let i = 0; i <= LN; i++) { const k = i / LN; v.lerpVectors(A, B, k); v.y -= sag * 4 * k * (1 - k) * (1 + .3 * (k - .5)); const r = i < 1 ? .001 : .0055; for (let j = 0; j < n; j++) { const a = j / 5 * PI * 2; p.setXYZ(i * n + j, v.x + side.x * cos(a) * r, v.y + sin(a) * r, v.z + side.z * cos(a) * r); leashG.attributes.normal.setXYZ(i * n + j, side.x * cos(a), sin(a), side.z * cos(a)); } }
    p.needsUpdate = leashG.attributes.normal.needsUpdate = true;
  }

  // ───── cohetes ─────
  function rocket(sx, sy, type, R0) { // sx,sy en pantalla -1..1
    const d = 34; v.set(sx, sy, .5).unproject(cam).sub(cam.position).normalize(); const k = d / Math.hypot(v.x, v.z), y = clamp(cam.position.y + v.y * k, 6, 34); Sound.whistle(); fw.launch(cam.position.x + v.x * k, y, cam.position.z + v.z * k, type, R0 ?? Park.rnd(6.5, 9.5) * (wide() ? 1.35 : 1)); }
  const burst = (s, ty) => { Sound.boom(ty); S.flash = 1; fwL.position.set(s.x * .6, s.y, s.z * .75); };

  // ───── un cuadro ─────
  function frame(dt) {
    tr.uT.value += dt; if (run) t += dt; const p = clamp((t - 1.5) / 20.5); tr.uP.value = p * p * (3 - 2 * p) * .55 + p * .45; const q = tr.uP.value, night = ss(.35, 1, q);
    // marcha
    const tg = run && S.fz > ZE + .02 ? V0 * min(1, ss(0, 1.1, t) + .02, max(.12, (S.fz - ZE) / .75)) : 0; S.spd += (tg - S.spd) * min(1, dt * 7); if (S.fz <= ZE + .02 && S.spd < .06) S.spd = 0; S.fz = max(ZE, S.fz - S.spd * dt);
    const x = Park.pathX(S.fz) - .32 * ss(0, -8, S.fz), x2 = Park.pathX(S.fz - .1) - .32 * ss(0, -8, S.fz - .1), hd = PI - Math.atan2(x2 - x, .1), tn = ss(K.turn, K.turn + 1.5, t); F.G.position.set(x, 0, S.fz); F.G.rotation.y = hd + tn * (PI - .12) ; S.look = 1 - S.spd / V0;
    if (tn > 0 && tn < 1) { const s = abs(sin(tn * PI * 2)); F.b.root.position.y = .9; S.tstep = s; }
    animFlor(dt); if (tn > 0 && tn < 1) for (const [k, o] of [['L', 0], ['R', 1]]) { const h = max(0, sin(tn * PI * 2 + o * PI)) * .05, r = ik(F.b['leg' + k], F.b['shin' + k], L1, L2, ANK + h - .856, .012, 1); F.b['foot' + k].rotation.x = -r + h * 3; }
    // Doki camina a la derecha y un poco adelante; al final se sienta mirando a la cámara
    const dz = .42 + .1 * sin(t * .5) * S.spd, sd = .47, DX = x + sd * mix(1, 1.25, tn), DZ = S.fz - mix(dz, -.12, tn); D.G.position.set(DX + .05 * sin(tr.uT.value * .7) * S.spd, 0, DZ); D.G.rotation.y = hd + .12 * sin(tr.uT.value * .9) * S.spd + tn * (PI - .02) * -1 - .22 * tn; S.sit += ((t > K.turn + 1.5 || (t > 26 && t < K.turn - .4) ? 1 : 0) - S.sit) * min(1, dt * 4.5); animDoki(dt);
    scene.updateMatrixWorld(); updLeash();
    if (t > 34.6 && !S.w1) { S.w1 = 1; S.wave = S.wt = 4.6; }

    // encendido
    const on = t < K.light ? 0 : clamp((t - K.light) / 4.6) * 1.05; if (on && !S.lit) { S.lit = 1; scene.environment = envs[1]; Sound.shimmer(); } if (t > K.light + 2.6 && !S.music) { S.music = true; Sound.music(true); }
    const beat = Sound.tick(); if (S.music && !beat && tr.uT.value - S.lastBeat > .42) note([0, 60 + (S.chan * 5) % 12, .4]);
    const ch = S.ch, U = tr.uCh.value; for (let i = 0; i < 4; i++) { ch[i] = mix(ch[i], S.mode === 1 ? .9 : .3, 1 - exp(-dt * 3.4)); if (calm) ch[i] = .85; } if (on < 1.02 && t < K.light + 2.6) ch.fill(1); U.set(...ch); tr.uOn.value = on; const lv = on * (.72 + .28 * (ch[0] + ch[1] + ch[2] + ch[3]) / 4);
    S.gl = lv; tr.uTreeGl.value = lv * .3; tr.uGround.uGlow.value = lv * .5; treeL.intensity = lv * 15; const g = 1 / (.01 + max(...ch)); treeL.color.setRGB(1, .60 + .12 * ch[3] * g, .32 + .2 * ch[3] * g); P.starM.emissiveIntensity = 1.5 * ss(.9, 1.03, on); P.starG.material.opacity = .85 * ss(.9, 1.03, on) * (.9 + .1 * sin(tr.uT.value * 3)); P.starG.scale.setScalar(4.2 + ss(.9, 1.05, on) * ss(1.6, 0, abs(t - K.light - 4.6)) * 5);
    // atmósfera
    const lamp = ss(.3, .55, q); P.lamps.forEach((l, i) => l.material.opacity = lamp * .62); P.lm.color.setRGB(mix(.75, 3, lamp), mix(.72, 2.1, lamp), mix(.68, 1.1, lamp)); tr.win.color.setRGB(mix(1, 1.9, night), mix(.72, 1.2, night), mix(.4, .5, night)); tr.uGround.uLamp.value = lamp * mix(.35, .7, night);
    let lz = 1e9; for (const l of P.lamps) { const d = abs(l.position.z - S.fz) + .2; if (d < lz) { lz = d; v.copy(l.position); } } lampL.position.lerp(v, S.lp ? min(1, dt * 1.6) : 1); S.lp = 1; lampL.intensity = lamp * 5 * (1 - .6 * on);
    c1(scene.fog.color, 0xd8a08c, 0x7d5472, 0x141a38, q); scene.fog.density = mix(.016, .012, night);
    c1(hemi.color, 0xffd9cf, 0xb79ad0, 0x5e74b8, q); c1(hemi.groundColor, 0xb59a98, 0x6d5a78, 0x39406a, q); hemi.intensity = mix(1.25, .72, night);
    c1(sun.color, 0xffb27a, 0xff8f7a, 0xa9c0ff, q); sun.intensity = mix(2.9, .75, ss(0, .6, q)); const mo = ss(.4, .7, q); sun.position.set(mix(-5.5, 5.5, mo) + x, mix(4.5, 9, mo), S.fz + mix(8, 5, mo)); sun.target.position.set(x + .2, .5, S.fz - .2);
    fill.color.copy(c1(flat.clone(), 0xffe0d0, 0xe6bfd6, 0xffd2a4, q)); fill.intensity = mix(1.35, 1.7, night); const cd = v.subVectors(cam.position, F.G.position).setY(0).normalize(); fill.position.set(x + cd.x * 4 - 1.5 * cd.z, 3, S.fz + cd.z * 4 + 1.5 * cd.x); fill.target.position.set(x, 1, S.fz);
    const ei = mix(.8, .55, night); for (const m of mats) m.envMapIntensity = m.userData.e * (S.lit ? .55 + .35 * on : ei);
    F.uHair.uK.value.subVectors(sun.position, sun.target.position).normalize(); F.uHair.uKc.value.copy(sun.color).multiplyScalar(sun.intensity * .25); F.uHair.uK2.value.set(-F.G.position.x, 3, Park.TREE.z + 3 - S.fz).normalize(); F.uHair.uKc2.value.setRGB(1, .68, .4).multiplyScalar(on * 1.3);
    snow.userData.u.uA.value = .12 + .3 * ss(6, 18, t) + .5 * ss(K.light, K.sky, t);

    // cámara
    const vp = wide() ? 38 : 50; cam.fov = mix(vp, wide() ? 46 : 58, ss(34.5, 39.5, t)); shot(t, A, B); if (!wide()) { const k = mix(1.08, 1, ss(20, 22, t)); A.x *= k; A.z *= k; }
    const fin = ss(K.sky, K.bar, t), br = calm ? 0 : 1; A.x += br * .05 * sin(tr.uT.value * .37); A.y += br * .025 * sin(tr.uT.value * .53); if (!run) A.x += br * .22 * sin(tr.uT.value * .25); if (!wide()) B.y -= .42 * ss(4, .5, t); else { const c = ss(4, .5, t), e = ss(35, 39.5, t); B.x += .85 * c; A.x *= 1.1; A.z *= 1.17; B.y -= .55 * ss(19, 22, t) * ss(30.5, 28.5, t) + .2 * e; }
    if (!S.drag) { const back = t < K.sky ? 1.2 : .12; S.yawU *= exp(-dt * back); S.pit *= exp(-dt * back); S.zoom += (1 - S.zoom) * (1 - exp(-dt * back)); } S.yS = mix(S.yS ?? 0, S.yawU, 1 - exp(-dt * 9)); S.pS = mix(S.pS ?? 0, S.pit, 1 - exp(-dt * 9)); S.zS = mix(S.zS ?? 1, S.zoom, 1 - exp(-dt * 9));
    const bx = mix(S.camx ?? x, x, 1 - exp(-dt * 3)); S.camx = bx; const pv = v.set(bx, 0, S.fz); A.multiplyScalar(1); const cx = A.x * cos(S.yS) + A.z * sin(S.yS), cz = -A.x * sin(S.yS) + A.z * cos(S.yS); cam.position.set(pv.x + cx * S.zS, max(.28, A.y + S.pS * 2.6), pv.z + cz * S.zS); look.set(pv.x + B.x * cos(S.yS) + B.z * sin(S.yS), B.y - S.pS * .4, pv.z - B.x * sin(S.yS) + B.z * cos(S.yS));
    const gy = Park.ground(cam.position.x, cam.position.z) + .25; if (cam.position.y < gy) cam.position.y = gy; cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); snow.userData.u.uC.value.copy(cam.position);

    // saludo y fuegos
    if (t > K.sky - .3) { text.layout(wide() ? .045 : .06, wide() ? .21 : .245); text.set(clamp((t - K.sky) / 3.8), (.94 + .06 * sin(tr.uT.value * 2.2)) * (1 - .12 * S.flash)); if (!S.gr) { S.gr = 1; $('greet').hidden = false; } }
    if (run && t > K.sky - 1.1 && t > S.nextFw) { const i = S.nf = (S.nf || 0) + 1, sx = i === 1 ? 0 : Park.rnd(-.85, .85), sy = i === 1 ? .55 : Park.rnd(.15, .8); rocket(sx, sy, i % 5 === 3 ? 1 : [0, 3, 2, 4, 0][i % 5]); if (i > 4 && i < 30 && Math.random() < .35) S.dbl = t + .3; S.nextFw = t + (i < 3 ? .9 : i < 34 ? Park.rnd(.6, 1.3) : Park.rnd(1.6, 3.4)); } if (S.dbl && t > S.dbl) { S.dbl = 0; rocket(Park.rnd(-.8, .8), Park.rnd(.2, .8), 0); }
    const [fl, col] = fw.step(dt, burst); S.flash = fl * (calm ? .3 : 1); if (col) fwL.color.copy(col).lerp(flat.set(0xffffff), .35); fwL.intensity = S.flash * 34; sky.userData.u.uF.value.copy(fwL.color).multiplyScalar(S.flash * .13);
    captions(); if (t > K.bar && !S.bar) { S.bar = 1; $('bar').classList.add('end'); }
    R.render(scene, cam);
  }
  function note([, m, d]) { S.lastBeat = tr.uT.value; S.chan++; if (S.mode === 0) { S.ch[m % 4] = 1; if (d > .7) S.ch[(m + 2) % 4] = .85; } else if (S.mode === 1) S.ch.fill(1.05); else { const c = S.chan % 4; S.ch.fill(.12); S.ch[c] = 1.15; } } Sound.onNote = note;

  // ───── tamaño y calidad adaptable ─────
  let q = lo ? 1.5 : 1.75; const size = () => { W = innerWidth; Hh = innerHeight; dpr = min(devicePixelRatio || 1, q); R.setPixelRatio(dpr); R.setSize(W, Hh, false); cam.aspect = W / Hh; tr.uS.value = dpr * clamp(Hh / 850, .75, 1.35); }; size(); addEventListener('resize', size);
  let last = 0, acc = 0, cnt = 0, slow = 0; const loop = now => { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || manual) return; const dt = clamp(raw, 0, .05); frame(dt); if (raw < .5) { acc += raw; cnt++; } if (acc > 1.4) { const fps = cnt / acc; acc = cnt = 0; if (fps < 42 && q > .7) { q = max(.7, q * (fps < 24 ? .68 : .84)); size(); if (++slow === 4) R.shadowMap.autoUpdate = false, sun.castShadow = false; } } };
  let manual = false; await go(() => R.compile(scene, cam)); await go(() => { text.layout(.075, .26); text.set(.001); frame(.016); text.set(0); }); requestAnimationFrame(n => { last = n; loop(n); });
  document.addEventListener('visibilitychange', () => Sound.sleep(document.hidden));

  // ───── botones y gestos ─────
  const g = $('go'); g.disabled = false; g.firstChild.style.transform = 'none'; g.lastElementChild.textContent = 'Salir a pasear';
  const start = () => { Sound.init(); run = true; $('cover').classList.add('off'); $('cover').inert = true; $('bar').hidden = false; setTimeout(() => Sound.ctx && Sound.bark(2), 700); bark(1.2); };
  const bark = (s = .5) => { S.bark = s; }, doki = () => { Sound.init(); Sound.bark(2 + (Math.random() * 2 | 0)); bark(.7); S.dance = S.dt = 1.9; }, hi = () => { S.wave = S.wt = 2.8; };
  g.onclick = start; $('bD').onclick = doki; $('bF').onclick = () => { for (let i = 0; i < 3; i++) setTimeout(() => rocket(Park.rnd(-.8, .8), Park.rnd(.25, .8), i === 1 ? 1 : undefined), i * 260); };
  $('bL').onclick = () => { S.mode = (S.mode + 1) % 3; Sound.skip(); }; $('bR').onclick = () => { const sn = S.music; S = st(); t = 0; fw.clear(); text.set(0); Sound.music(false); scene.environment = envs[0]; $('bar').classList.remove('end'); $('greet').hidden = true; };
  $('snd').onclick = e => { const b = e.currentTarget, o = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', o); Sound.init(); Sound.mute(!o); };
  const c = $('c'), ptr = new Map(); let mv = 0, pin = 0, down = 0;
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); S.drag = true; if (ptr.size === 1) { mv = 0; down = performance.now(); } else mv = 99; pin = 0; };
  c.onpointermove = e => { const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; o[0] = e.clientX; o[1] = e.clientY; if (ptr.size === 1) { mv += abs(dx) + abs(dy); S.yawU = clamp(S.yawU - dx / W * 2.6, -1.15, 1.15); S.pit = clamp(S.pit + dy / Hh * 1.4, -.25, .7); } else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) S.zoom = clamp(S.zoom * pin / d, .55, 1.25); pin = d; } };
  const upf = e => { if (!ptr.delete(e.pointerId)) return; pin = 0; if (!ptr.size) S.drag = false; if (e.type === 'pointerup' && mv < 9 && performance.now() - down < 500) tap(e.clientX, e.clientY); }; c.onpointerup = c.onpointercancel = upf;
  c.addEventListener('wheel', e => { e.preventDefault(); S.zoom = clamp(S.zoom * (1 + e.deltaY * .0008), .55, 1.25); }, {passive: false});
  const near = (px, py, x, y, z, r) => { v.set(x, y, z).project(cam); const X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * Hh, d = cam.position.distanceTo(w.set(x, y, z)), k = Hh / (2 * d * Math.tan(cam.fov * PI / 360)); return v.z < 1 && Math.hypot(px - X, py - Y) < max(26, r * k); };
  function tap(px, py) { if (!run) return; Sound.init(); const d = D.G.position, f = F.G.position; if (near(px, py, d.x, .28, d.z, .32)) return doki(); if (near(px, py, f.x, 1.35, f.z, .34) || near(px, py, f.x, .75, f.z, .34)) return hi(); if (S.lit && t > K.sky && near(px, py, 0, 2.6, Park.TREE.z, 2.1)) return $('bL').click(); const sy = 1 - py / Hh * 2; if (t > 19 && sy > -.15) rocket(px / W * 2 - 1, sy); }
  c.onkeydown = e => { const k = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08]}[e.key]; if (k) { S.yawU = clamp(S.yawU + k[0], -1.15, 1.15); S.pit = clamp(S.pit + k[1], -.25, .7); e.preventDefault(); } };
  window.paseo = {seek(to, dt = 1 / 20) { manual = true; run = true; $('cover').classList.add('off'); $('bar').hidden = false; const rr = R.render; R.render = () => {}; while (t < to - dt) frame(dt); R.render = rr; frame(dt); return t; }, idle() { manual = true; frame(.016); }, info: () => R.info.render, size, cam, tr};
}
main().catch(e => { console.error(e); fail('No se pudo cargar la escena. Revisa tu conexión y vuelve a abrir la página.'); });
}
