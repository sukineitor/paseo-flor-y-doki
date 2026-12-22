// El parque: cielo, nieve, camino, casita, faroles, pinos, árbol de Navidad, luces y fuegos artificiales.
const Park = (() => {
const T = THREE, {sin, cos, PI, sqrt, min, max, abs} = Math, {canvas, tex, noise, mix, ss, clamp, mesh, box, cap, ell, smin} = Fig;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const TREE = new T.Vector3(0, 0, -16.8), H = 6.5; // árbol de Navidad
const pathX = z => 1.5 * sin(z * .17 + .3) * ss(-8, 1, z) * (1 - ss(13, 19, z) * .6);
const pathGL = 'float pathX(float z){return 1.5*sin(z*.17+.3)*smoothstep(-8.,1.,z)*(1.-smoothstep(13.,19.,z)*.6);}';
const NOISE = `float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const ground = (x, z) => { // altura de la nieve
  const d = min(abs(x - pathX(z)) - 1.35, Math.hypot(x - TREE.x, z - TREE.z) - 6.2), b = ss(0, 1.6, d);
  return b * (.13 + .5 * noise(x * .22 + 9, z * .22 + 5) * ss(1, 9, d) + .1 * noise(x * .9, z * .9)) + 2.2 * ss(24, 60, Math.hypot(x, z));
};

function sky(tr) {
  const u = {uP: tr.uP, uT: tr.uT, uF: {value: new T.Color(0)}};
  const m = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: u, defines: {OCT: tr.lo ? 3 : 4},
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform float uP,uT;uniform vec3 uF;${NOISE}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),p=uP;
      float sun=max(0.,dot(v,normalize(vec3(-.45,.09,1.))));
      vec3 hA=vec3(.96,.70,.55),mA=vec3(.68,.62,.76),zA=vec3(.32,.42,.68), hB=vec3(.62,.36,.48),mB=vec3(.24,.24,.50),zB=vec3(.08,.12,.32), hC=vec3(.085,.11,.24),mC=vec3(.035,.05,.145),zC=vec3(.012,.018,.07);
      float a=smoothstep(0.,.52,p),b=smoothstep(.45,1.,p);
      vec3 h=mix(mix(hA,hB,a),hC,b),mm=mix(mix(mA,mB,a),mC,b),z=mix(mix(zA,zB,a),zC,b);
      vec3 c=mix(h,mm,smoothstep(0.,.26,y));c=mix(c,z,smoothstep(.2,.85,y));
      c+=vec3(1.,.48,.2)*(pow(sun,7.)*.45+pow(sun,60.)*.7)*(1.-smoothstep(.15,.7,p));
      vec2 q=v.xz/(v.y+.16);float cl=fbm(q*1.15+vec2(uT*.012,3.));cl=smoothstep(.42,.8,cl)*smoothstep(.02,.2,v.y);
      float lt=fbm(q*1.15+vec2(uT*.012,3.)+.16*vec2(-.4,.9));
      vec3 cc=mix(mix(vec3(1.,.80,.70),vec3(.50,.30,.46),a),vec3(.075,.085,.17),b)*mix(1.1,.62,lt);c=mix(c,cc,cl*mix(.85,.55,b));
      float st=0.;vec2 g=v.xz/(1.+v.y)*75.,gi=floor(g);float r=h2(gi);vec2 o=vec2(h2(gi+7.),h2(gi+13.));
      st=step(.86,r)*smoothstep(.16,.0,length(fract(g)-.2-.6*o))*(.55+.45*sin(uT*(1.+3.*r)+r*90.));c+=st*b*(1.-cl)*smoothstep(.05,.3,v.y)*vec3(.9,.94,1.);
      vec3 M=normalize(vec3(.62,.62,-.55));float md=dot(v,M);c+=b*(vec3(.95,.93,.85)*smoothstep(.99925,.99945,md)*(.8+.3*fbm(v.xy*60.))+vec3(.25,.3,.5)*pow(max(md,0.),90.)*.5);
      c+=uF*(.25+.75*cl)*smoothstep(-.1,.5,v.y);
      gl_FragColor=vec4(c+(h2(gl_FragCoord.xy)-.5)/200.,1.);}`});
  const s = new T.Mesh(new T.SphereGeometry(50, 32, 24), m); s.frustumCulled = false; s.renderOrder = -10; s.userData.u = u; return s;
}

function hills(tr) { // montañas con casitas encendidas, a lo lejos
  const G = new T.Group(), pts = [], W = [];
  [[70, 9, 3, 0], [98, 17, 2.2, 1], [140, 31, 1.5, 2]].forEach(([R, A, F, L]) => {
    const P = [], I = [], n = 150, hh = a => A * (.35 + .65 * noise(cos(a) * F + 9 * L + 4, sin(a) * F + 20)) + A * .1 * noise(cos(a) * F * 7, sin(a) * F * 7);
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, h = hh(a); P.push(cos(a) * R, -4, sin(a) * R, cos(a) * R, h, sin(a) * R); if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
    if (L < 2) for (let i = 0; i < (tr.lo ? 130 : 230); i++) { const a = rnd(PI * 2), k = noise(cos(a) * 4 + 3, sin(a) * 4 + 8 + L * 9); if (k < .42) continue; const h = hh(a) * rnd(.12, .72); W.push(cos(a) * (R - 1), h, sin(a) * (R - 1), Math.random()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = new T.ShaderMaterial({side: T.DoubleSide, uniforms: {uP: tr.uP, uL: {value: L}, uA: {value: A}}, defines: {OCT: 3}, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform float uP,uL,uA;${NOISE}void main(){float a=smoothstep(0.,.52,uP),b=smoothstep(.45,1.,uP),t=uL/2.;
        vec3 n=mix(mix(vec3(.33,.31,.40),vec3(.17,.14,.25),a),vec3(.022,.030,.07),b),f=mix(mix(vec3(.86,.66,.60),vec3(.50,.32,.46),a),vec3(.07,.09,.2),b);
        float ang=atan(p.z,p.x)*40.,s=smoothstep(.45,.7,fbm(vec2(ang,p.y*1.1)));vec3 c=mix(n,mix(mix(vec3(.80,.72,.78),vec3(.42,.36,.52),a),vec3(.08,.10,.19),b),s*(.35+.5*smoothstep(.2,.9,p.y/uA)));
        gl_FragColor=vec4(mix(c,f,.22+.5*t+.35*(1.-smoothstep(-1.,uA*.7,p.y))*(1.-.5*t)),1.);}`});
    const s = new T.Mesh(g, m); s.renderOrder = -9 + (2 - L) * .1; G.add(s);
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(W.filter((_, i) => i % 4 < 3), 3)); g.setAttribute('r', new T.Float32BufferAttribute(W.filter((_, i) => i % 4 === 3), 1));
  G.add(new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uP: tr.uP, uT: tr.uT, uS: tr.uS}, vertexShader: 'attribute float r;uniform float uP,uT,uS;varying float a;void main(){a=smoothstep(r*.45+.25,r*.45+.4,uP)*(.75+.25*sin(uT*(1.+r*3.)+r*50.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(3.+5.*r)*uS;}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.72,.38)*a*exp(-d*d*4.),1.);}'})));
  return G;
}

function cobbles() {
  const N = 512, [c, g] = canvas(N, N), [hc, hg] = canvas(N, N); g.fillStyle = '#4b4649'; g.fillRect(0, 0, N, N); hg.fillStyle = '#000'; hg.fillRect(0, 0, N, N);
  const rows = 9, rh = N / rows, stones = [];
  for (let j = 0; j < rows; j++) { let x = (j % 2) * 26; const w0 = N / 7; for (let i = 0; i < 7; i++) stones.push([x + i * w0 + rnd(-3, 3), j * rh + rnd(-2, 2), w0 - 7 + rnd(-4, 4), rh - 7 + rnd(-3, 2), rnd()]); }
  for (const [x, y, w, h, r] of stones) for (const ox of [0, -N]) for (const oy of [0, -N]) {
    const v = 92 + r * 52, P = q => { q.beginPath(); q.roundRect(x + ox + 3, y + oy + 3, w, h, 13); };
    g.fillStyle = `rgb(${v + 10 * r},${v * .95},${v * (.95 + .08 * (1 - r))})`; P(g); g.fill();
    for (let k = 9; k > 0; k--) { hg.fillStyle = `rgb(${[1, 1, 1].map(() => 235 - k * k * 2.6).join()})`; hg.beginPath(); const e = 9 - k; hg.roundRect(x + ox + 3 + e, y + oy + 3 + e, max(2, w - 2 * e), max(2, h - 2 * e), 13); hg.fill(); }
  }
  for (let i = 0; i < 16000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,240,235,.07)' : 'rgba(20,12,20,.1)'; g.fillRect(rnd(N), rnd(N), rnd(1, 4), rnd(1, 3)); }
  const D = hg.getImageData(0, 0, N, N).data, [nc, ng] = canvas(N, N), O = ng.createImageData(N, N), at = (x, y) => D[((y + N) % N * N + (x + N) % N) * 4] + 9 * noise(x * .12, y * .12);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (at(x - 1, y) - at(x + 1, y)) / 42, dy = (at(x, y + 1) - at(x, y - 1)) / 42, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; O.data[i] = 128 + 127 * dx * l; O.data[i + 1] = 128 + 127 * dy * l; O.data[i + 2] = 128 + 127 * l; O.data[i + 3] = 255; }
  ng.putImageData(O, 0, 0); const a = tex(c), b = tex(nc, false); for (const t of [a, b]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; } return [a, b];
}
function floor(tr, lampPos) {
  const n = tr.lo ? 130 : 190, g = new T.PlaneGeometry(124, 124, n, n).rotateX(-PI / 2), p = g.attributes.position, S = 62;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / S, z = p.getZ(i) / S; x = Math.sign(x) * (abs(x) * .3 + abs(x) ** 3 * .7) * S; z = Math.sign(z) * (abs(z) * .38 + abs(z) ** 3 * .62) * S; p.setXYZ(i, x, ground(x, z), z); }
  g.computeVertexNormals(); const [a, nm] = cobbles();
  const m = tr.mat({color: 0xffffff, roughness: .9, normalMap: nm, map: a}, .5), U = tr.uGround = {uA: {value: a}, uGlow: {value: 0}, uLamp: {value: 0}, uLp: {value: lampPos}, uCol: {value: new T.Color(1, .7, .4)}, uP: tr.uP};
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vNormalMapUv=vec2(position.x,-position.z)*.8;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define OCT 3\n#define NL ${lampPos.length}\nvarying vec3 vW;uniform float uGlow,uLamp;uniform vec3 uCol;uniform vec2 uLp[NL];${NOISE}${pathGL}float gMask;`)
      .replace('#include <map_fragment>', `float e=min(abs(vW.x-pathX(vW.z))-1.32,length(vW.xz-vec2(${TREE.x.toFixed(1)},${TREE.z.toFixed(1)}))-6.1);if(vW.z<-14.||vW.z>23.)e=max(e,length(vW.xz-vec2(0.,${TREE.z.toFixed(1)}))-6.1);
        float f=fbm(vW.xz*2.3);gMask=smoothstep(-.16,.12,e+(f-.5)*.75);float dust=smoothstep(.50,.78,fbm(vW.xz*1.1+4.))*.6;vec3 st=texture2D(map,vMapUv).rgb*.62;
        vec3 sn=mix(vec3(.80,.84,.93),vec3(.93,.94,.97),f);diffuseColor.rgb=mix(mix(st,sn,dust),sn,gMask);gMask=max(gMask,dust);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.38,.92,gMask);')
      .replace('#include <normal_fragment_maps>', `vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;float sx=fbm(vW.xz*7.)-fbm(vW.xz*7.+vec2(.12,0.)),sz=fbm(vW.xz*7.)-fbm(vW.xz*7.+vec2(0.,.12));
        vec3 wn=mix(vec3(mapN.x,0.,-mapN.y)*.9,vec3(sx,0.,sz)*1.5,gMask);normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `float gd=length(vW.xz-vec2(0.,${TREE.z.toFixed(1)}));vec3 al=diffuseColor.rgb;totalEmissiveRadiance+=al*uCol*uGlow*(.75*exp(-gd*gd*.035)+.16*exp(-gd*.14));
        float an=atan(vW.z-(${TREE.z.toFixed(1)}),vW.x);totalEmissiveRadiance+=al*uGlow*.35*exp(-gd*gd*.05)*(.5+.5*cos(an*3.+vec3(0.,2.1,4.2)));
        for(int i=0;i<NL;i++){vec2 q=vW.xz-uLp[i];totalEmissiveRadiance+=al*vec3(1.,.62,.3)*uLamp*.85*exp(-dot(q,q)*.32);}
        vec2 gi=floor(vW.xz*95.);float sp=h2(gi);totalEmissiveRadiance+=gMask*step(.9965,sp)*pow(abs(sin(sp*900.+dot(cameraPosition,vec3(3.,2.,4.))*1.3)),9.)*mix(.8,.5,uLamp)*vec3(.9,.95,1.);`);
  };
  const o = new T.Mesh(g, m); o.receiveShadow = true; return o;
}

function twig() { // ramita de pino con agujas
  const [c, g] = canvas(256, 256); g.lineCap = 'round';
  const br = (x0, y0, x1, y1, w, n, L) => { g.strokeStyle = '#4a3420'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t), s = i & 1 ? 1 : -1, b = a + s * rnd(.45, 1.05), l = L * rnd(.7, 1.1) * (1 - t * .35), v = rnd(.55, 1.15); g.strokeStyle = `rgb(${30 * v | 0},${66 * v | 0},${44 * v | 0})`; g.lineWidth = rnd(1.6, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(b) * l, y + sin(b) * l); g.stroke(); } };
  for (let i = 0; i < 7; i++) { const y = 225 - i * 27, l = 98 - i * 9; for (const s of [-1, 1]) br(128, y, 128 + s * l, y - 52, 3, 46, 25); } br(128, 256, 128, 14, 6, 90, 30);
  const t = tex(c); t.anisotropy = 2; return t;
}
function pines(tr, list, n, snow, mapT) { // ramas instanciadas; cada árbol {x,z,h,r}
  const g = new T.PlaneGeometry(1, 1, 2, 3), p = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) + .5, u = p.getX(i); p.setXYZ(i, u * (1.05 - .25 * v), -v * v * .3 - abs(u) * .22, v); N.setXYZ(i, u * .5, .62, .72); }
  const m = new T.MeshLambertMaterial({map: mapT, alphaTest: .42, side: T.DoubleSide}), U = {uSn: {value: snow}, uT: tr.uT, uGl: tr.uGl};
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vV;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvV=position.z;transformed.y+=sin(uT*1.2+instanceMatrix[3].x*3.+instanceMatrix[3].y*2.)*.018*position.z;vW=(instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define OCT 2\nvarying vec3 vW;varying float vV;uniform float uSn;uniform float uGl;${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat sn=smoothstep(1.-uSn,1.25-uSn,vn(vW.xz*3.3+vW.y*1.7)*.65+vn(vW.xz*19.)*.35+.12*vV);diffuseColor.rgb*=.55+.75*vV;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.97),sn);')
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uGl*(.3+.7*vV)*(vec3(1.,.72,.42)+.45*cos(vW.y*5.+atan(vW.z,vW.x)*3.+vec3(0.,2.1,4.2)));'); };
  const M = new T.InstancedMesh(g, m, list.length * n), o = new T.Object3D(); let k = 0; o.rotation.order = 'YXZ';
  for (const t of list) for (let i = 0; i < n; i++) { const f = ((i + .5) / n) ** .72, y = t.h * (1 - f * .93), r = t.r * f ** .9 * rnd(.82, 1.08), a = i * 2.39996 + rnd(-.25, .25), L = max(.22, r * (list.length > 1 ? .98 : .8));
    o.position.set(t.x + sin(a) * (r - L * .92) * .8, (t.y || 0) + y, t.z + cos(a) * (r - L * .92) * .8); o.rotation.set(rnd(-.12, .2) - (1 - f) * .75, a, rnd(-.2, .2)); o.scale.set(L * 1.15, L, L * rnd(.95, 1.15)); o.updateMatrix(); M.setMatrixAt(k++, o.matrix); }
  M.frustumCulled = false; return M;
}

function bulbs(tr, list, size) { // luces: [x,y,z,color,canal,orden]
  const g = new T.BufferGeometry(), f = (i, n) => new T.Float32BufferAttribute(list.flatMap(l => l.slice(i, i + n)), n);
  g.setAttribute('position', f(0, 3)); g.setAttribute('col', new T.Float32BufferAttribute(list.flatMap(l => { const c = new T.Color(l[3]); return [c.r, c.g, c.b]; }), 3)); g.setAttribute('ch', f(4, 2));
  const m = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uOn: tr.uOn, uCh: tr.uCh, uT: tr.uT, uS: tr.uS, uB: {value: size}},
    vertexShader: 'attribute vec3 col;attribute vec2 ch;uniform float uOn,uT,uS,uB;uniform vec4 uCh;varying vec3 c;void main(){float on=smoothstep(ch.y-.01,ch.y+.02,uOn),fl=exp(-max(0.,uOn-ch.y)*16.)*on;float l=ch.x<.5?uCh.x:ch.x<1.5?uCh.y:ch.x<2.5?uCh.z:uCh.w;l*=.93+.07*sin(uT*5.+ch.y*200.);c=col*on*(l+fl*1.5);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=on<.01?0.:clamp(uB*uS*(.7+.5*l)/-p.z,3.,90.*uS);}',
    fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float k=exp(-d*d*26.)*1.7,h=pow(1.-d,2.6)*.62;gl_FragColor=vec4(c*(k*1.5+h)+k*k*.75*dot(c,vec3(.4)),1.);}'});
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; return p;
}
const glowTex = () => { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.12, 'rgba(255,255,255,.62)'); q.addColorStop(.4, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tex(c); };

function build(tr) {
  const G = new T.Group(), lamps = [], glow = glowTex(), tw = twig(), add = (g, m, x, y, z, p = G) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const lampZ = [12.5, 7, 1.5, -4, -9.3], lampXZ = []; lampZ.forEach((z, i) => { for (const s of i === 4 ? [-1, 1] : [i & 1 ? 1 : -1]) lampXZ.push([pathX(z) + s * (i === 4 ? 4.6 : 2.05), z, s]); });
  G.add(floor(tr, lampXZ.map(l => new T.Vector2(l[0], l[1]))));
  // bosque
  const F = []; for (let i = 0; i < 400 && F.length < (tr.lo ? 24 : 34); i++) { const a = rnd(PI * 2), R = rnd(7, 27), x = sin(a) * R * 1.05, z = cos(a) * R - 2; if (abs(x - pathX(z)) < 4.4 + max(0, z - 12) * .5 || Math.hypot(x, z - TREE.z) < 9.5 || abs(z) > 27 || F.some(f => Math.hypot(f.x - x, f.z - z) < 2.5)) continue; const h = rnd(3.2, 7); F.push({x, z, h, r: h * rnd(.25, .31), y: ground(x, z)}); }
  tr.uGl = {value: 0}; G.add(pines(tr, F, tr.lo ? 84 : 110, .56, tw));
  const bark = tr.mat({color: 0x3a281c, roughness: 1}, .3); { const M = new T.InstancedMesh(new T.CylinderGeometry(.4, 1, 1, 7), bark, F.length + 1), o = new T.Matrix4(); [...F, {x: TREE.x, z: TREE.z, h: H, y: 0}].forEach((t, i) => M.setMatrixAt(i, o.makeScale(t.h * .022, t.h * .8, t.h * .022).setPosition(t.x, (t.y || 0) + t.h * .4, t.z))); M.frustumCulled = false; G.add(M); }
  // árbol de Navidad
  tr.uGl = tr.uTreeGl; G.add(pines(tr, [{x: TREE.x, z: TREE.z, h: H, r: 2.35, y: .25}], tr.lo ? 640 : 1000, .3, tw));
  const cone = (f, a, k = 1) => { const r = 2.3 * f ** .92 * k; return [TREE.x + sin(a) * r, .25 + H * (1 - f * .93) - .14 * r, TREE.z + cos(a) * r]; };
  const L = [], CO = [0xff2a1c, 0xffb22e, 0x26d94e, 0x2f6bff], n = tr.lo ? 330 : 500;

  { let a = 0, f = .985, i = 0; while (f > .045 && i < n) { const r = max(.12, 2.5 * f ** .92), da = 2 * PI * 2.5 * 13 * .52 / n / r; a += da; f -= da / (2 * PI * 13); L.push([...cone(f, a + rnd(-.02, .02), rnd(.97, 1.05)), CO[i % 4], i % 4, (1 - f) * .9 + .02]); i++; } }
  // esferas
  const B = tr.lo ? 90 : 150, bg = new T.SphereGeometry(1, tr.lo ? 12 : 18, tr.lo ? 8 : 12), bm = tr.mat({color: 0xffffff, metalness: .85, roughness: .16}, 1.7), BM = new T.InstancedMesh(bg, bm, B), o = new T.Matrix4(), pal = [0xb80f1e, 0xd99a2b, 0xe8e4dc, 0xb80f1e, 0x1d4fa3];
  for (let i = 0; i < B; i++) { const f = .1 + .88 * sqrt((i + .5) / B), s = mix(.05, .105, f) * rnd(.85, 1.2), p = cone(f, i * 2.39996 * 1.13, .93); BM.setMatrixAt(i, o.makeScale(s, s, s).setPosition(p[0], p[1] - s * .8, p[2])); BM.setColorAt(i, new T.Color(pal[i % 5])); } BM.frustumCulled = false; G.add(BM);
  // estrella
  const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i & 1 ? .15 : .36, a = i * PI / 5; sh[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); } sh.closePath();
  const starM = tr.mat({color: 0xf6c04a, metalness: .75, roughness: .25, emissive: 0xffb640, emissiveIntensity: 0}, 1.4), star = add(new T.ExtrudeGeometry(sh, {depth: .05, bevelSize: .04, bevelThickness: .06, bevelSegments: 2}), starM, TREE.x, H + .5, TREE.z - .03);
  const sprite = (c, s, x, y, z, op = 0) => { const q = new T.Sprite(new T.SpriteMaterial({map: glow, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false})); q.scale.setScalar(s); q.position.set(x, y, z); q.renderOrder = 6; G.add(q); return q; };
  const starG = sprite(0xffd48a, 5, TREE.x, H + .5, TREE.z + .25);
  // regalos
  const gm = [0xa81222, 0x17623e, 0xe6ded0, 0x233f86, 0xc98b22].map(c => tr.mat({color: c, roughness: .42}, .8)), rb = [0xf0c45c, 0xc21a2a, 0xc21a2a, 0xe8e4dc, 0x8f1220].map(c => tr.mat({color: c, roughness: .3}, 1.1));
  for (let i = 0; i < 11; i++) { const a = -1.35 + i * .27, R = 2.35 + (i % 3) * .34, w = rnd(.32, .6), h = rnd(.24, .5), d = rnd(.32, .55), P = new T.Group(); P.position.set(TREE.x + sin(a) * R, 0, TREE.z + cos(a) * R); P.rotation.y = rnd(-.5, .5); G.add(P);
    add(new T.BoxGeometry(w, h, d), gm[i % 5], 0, h / 2, 0, P); add(new T.BoxGeometry(w * 1.06, h * .2, d * 1.06), gm[i % 5], 0, h * .92, 0, P); add(new T.BoxGeometry(w * 1.075, h * 1.03, .06), rb[i % 5], 0, h / 2 + .012, 0, P); add(new T.BoxGeometry(.06, h * 1.03, d * 1.075), rb[i % 5], 0, h / 2 + .012, 0, P);
    for (const s of [-1, 1]) { const l = add(new T.TorusGeometry(.065, .02, 6, 16), rb[i % 5], s * .06, h * 1.1 + .02, 0, P); l.scale.set(1.2, .7, 1); l.rotation.z = s * .5; } }
  // faroles con guirnaldas
  const iron = tr.mat({color: 0x15171c, roughness: .5, metalness: .7}, .8), lm = new T.MeshBasicMaterial({color: 0xffe2b0}), prof = [[.17, 0], [.17, .08], [.11, .13], [.085, .35], [.05, .42], [.042, 2.3], [.06, 2.36], [.04, 2.42], [.1, 2.5], [.12, 2.56], [0, 2.56]].map(p => new T.Vector2(...p)), pg = new T.LatheGeometry(prof, 14), cg = new T.CylinderGeometry(.16, .1, .3, 6, 1, true), top = new T.ConeGeometry(.21, .16, 6), snowM = tr.mat({color: 0xe9eef8, roughness: .95}, .5), cap1 = new T.SphereGeometry(.17, 14, 8, 0, 7, 0, PI / 2);
  for (const [x, z] of lampXZ) { const P = new T.Group(); P.position.set(x, ground(x, z) - .03, z); G.add(P); add(pg, iron, 0, 0, 0, P).castShadow = true; add(cg, lm, 0, 2.71, 0, P); add(top, iron, 0, 2.94, 0, P); add(cap1, snowM, 0, 2.94, 0, P).scale.y = .55; lamps.push(sprite(0xffb866, 2.6, x, 2.7 + P.position.y, z)); }
  const wire = new T.LineBasicMaterial({color: 0x101216, fog: false}), sides = [lampXZ.filter(l => l[2] < 0), lampXZ.filter(l => l[2] > 0)]; let q = 0;
  const hang = (a, b, sag, n0) => { const pts = []; for (let i = 0; i <= n0; i++) { const t = i / n0, y = mix(a[1], b[1], t) - sag * 4 * t * (1 - t), x = mix(a[0], b[0], t), z = mix(a[2], b[2], t); pts.push(new T.Vector3(x, y, z)); if (i && i < n0) L.push([x, y - .05, z, CO[q % 4], q % 4, .05 + .5 * clamp((z + 12) / 26)]); q++; } G.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), wire)); };
  for (let i = 0; i < lampXZ.length - 2; i++) { const a = lampXZ[i], b = lampXZ[i + 1]; hang([a[0], 2.75, a[1]], [b[0], 2.75, b[1]], .45, tr.lo ? 16 : 24); } hang([lampXZ[3][0], 2.75, lampXZ[3][1]], [lampXZ[5][0], 2.75, lampXZ[5][1]], .4, 18); hang([lampXZ[4][0], 2.75, lampXZ[4][1]], [lampXZ[5][0], 2.75, lampXZ[5][1]], .35, tr.lo ? 20 : 30);
  tr.bulbs = bulbs(tr, L, 430); G.add(tr.bulbs);
  // bancas
  const wood = tr.mat({color: 0x6b3f25, roughness: .7}, .5), bench = (x, z, r) => { const P = new T.Group(); P.position.set(x, ground(x, z), z); P.rotation.y = r; G.add(P); for (let i = 0; i < 4; i++) add(new T.BoxGeometry(1.5, .035, .09), wood, 0, .43, -.17 + i * .11, P); for (let i = 0; i < 3; i++) { const b = add(new T.BoxGeometry(1.5, .09, .03), wood, 0, .58 + i * .12, -.25 - i * .025, P); b.rotation.x = -.2; }
    for (const s of [-.62, .62]) { add(new T.BoxGeometry(.05, .43, .05), iron, s, .2, .13, P); add(new T.BoxGeometry(.05, .85, .05), iron, s, .42, -.24, P); }
    add(mesh((a, b, c) => box(a, b, c, .74, .045, .2, .045) + .018 * noise(a * 7, 2, c * 7), [-.82, -.08, -.28], [.82, .09, .28], .035), snowM, 0, .48, -.02, P); };
  bench(pathX(9.6) - 2.2, 9.6, PI / 2); bench(pathX(-1.2) - 2.15, -1.2, PI / 2);
  // muñeco de nieve
  { const x = pathX(3.6) - 2.9, z = 3.4, P = new T.Group(); P.position.set(x, ground(x, z) - .08, z); P.rotation.y = 1.0; G.add(P);
    add(mesh((a, b, c) => smin(smin(ell(a, b - .36, c, .44, .4, .43), ell(a, b - .92, c, .32, .3, .31), .1), ell(a, b - 1.36, c, .225, .215, .22), .06) + .014 * noise(a * 11, b * 11, c * 11), [-.5, -.05, -.5], [.5, 1.62, .5], .042), snowM, 0, 0, 0, P).castShadow = true;
    const coal = tr.mat({color: 0x0b0b0d, roughness: .6}, .6), sg = new T.SphereGeometry(.026, 10, 8), red = tr.mat({color: 0xb3121f, roughness: .95}, .4); for (const s of [-1, 1]) add(sg, coal, s * .075, 1.42, .2, P); for (let i = 0; i < 5; i++) add(sg, coal, (i - 2) * .042, 1.285 + (i - 2) ** 2 * .008, .207, P).scale.setScalar(.6); for (let i = 0; i < 3; i++) add(sg, coal, 0, .82 + i * .12, .305 - i * .012, P);
    const nz = add(new T.ConeGeometry(.032, .23, 10), tr.mat({color: 0xe0701c, roughness: .7}, .5), 0, 1.36, .31, P); nz.rotation.x = PI / 2; const sc = add(new T.TorusGeometry(.2, .05, 8, 24), red, 0, 1.17, 0, P); sc.rotation.x = PI / 2; const tl = add(new T.BoxGeometry(.1, .36, .04), red, .1, 1.0, .27, P); tl.rotation.set(-.12, 0, .1);
    add(new T.CylinderGeometry(.17, .17, .24, 20), coal, 0, 1.67, 0, P); add(new T.CylinderGeometry(.27, .27, .025, 24), coal, 0, 1.56, 0, P); add(new T.CylinderGeometry(.174, .174, .05, 20), red, 0, 1.6, 0, P);
    for (const s of [-1, 1]) { const a = add(new T.CylinderGeometry(.01, .017, .55, 6), bark, s * .5, 1.03, 0, P); a.rotation.z = -s * 1.15; } }
  // casita de Flor
  { const P = new T.Group(); P.position.set(pathX(19) - .1, 0, 23.6); P.rotation.y = PI; G.add(P); const wall = tr.mat({color: 0xe9dcc8, roughness: .95}, .5), tile = tr.mat({color: 0x9a4a2c, roughness: .85}, .5), door = tr.mat({color: 0x6d1a1d, roughness: .5}, .6), lit = tr.win = new T.MeshBasicMaterial({color: 0xffc676});
    add(new T.BoxGeometry(6.4, 2.9, 3.4), wall, 0, 1.45, 0, P); const rs = new T.Shape(); rs.moveTo(-3.7, 0); rs.lineTo(0, 1.75); rs.lineTo(3.7, 0); rs.lineTo(3.7, -.16); rs.lineTo(-3.7, -.16); const rg = d => new T.ExtrudeGeometry(rs, {depth: d, bevelEnabled: false}); add(rg(4.2), tile, 0, 2.95, -2.1, P); const sn = add(new T.ExtrudeGeometry(rs, {depth: 4.1, bevelSize: .07, bevelThickness: .07, bevelSegments: 3}), snowM, 0, 3.16, -2.05, P); sn.scale.set(.985, .97, 1);
    add(new T.BoxGeometry(1.15, 2.2, .12), wood, 0, 1.1, 1.72, P); add(new T.BoxGeometry(.95, 2.05, .1), door, 0, 1.03, 1.76, P); const wr = add(new T.TorusGeometry(.2, .065, 8, 22), tr.mat({color: 0x1c4d2b, roughness: 1}, .4), 0, 1.5, 1.85, P); add(new T.SphereGeometry(.045, 10, 8), rb[1], 0, 1.32, 1.92, P); add(new T.BoxGeometry(1.5, .12, .7), snowM, 0, .04, 2.0, P);
    for (const s of [-1, 1]) { add(new T.BoxGeometry(1.25, 1.15, .1), wood, s * 1.95, 1.55, 1.7, P); add(new T.PlaneGeometry(1.05, .95), lit, s * 1.95, 1.55, 1.76, P); add(new T.BoxGeometry(.05, .95, .03), wood, s * 1.95, 1.55, 1.77, P); add(new T.BoxGeometry(1.05, .05, .03), wood, s * 1.95, 1.55, 1.77, P); add(new T.BoxGeometry(1.35, .09, .22), snowM, s * 1.95, 1.0, 1.8, P); }
    add(new T.BoxGeometry(.5, 1.2, .5), wall, 1.7, 4.1, -.4, P); add(new T.BoxGeometry(.6, .12, .6), snowM, 1.7, 4.74, -.4, P); }
  return {G, lamps, lm, star, starM, starG, glow};
}

function snow(tr) {
  const n = tr.lo ? 1100 : 2200, a = new Float32Array(n * 4), g = new T.BufferGeometry(); for (let i = 0; i < a.length; i++) a[i] = Math.random();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new T.BufferAttribute(a, 4));
  const u = {uT: tr.uT, uA: {value: 0}, uS: tr.uS, uC: {value: new T.Vector3()}, uP: tr.uP}, m = new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'attribute vec4 s;uniform float uT,uA,uS;uniform vec3 uC;varying float a;void main(){vec3 B=vec3(17.,10.,17.),p=s.xyz*B;p.y-=uT*(.45+.5*s.w);p.x+=sin(uT*(.5+s.w)+s.y*40.)*.35+uT*.12;p.z+=cos(uT*(.4+s.w*.7)+s.x*40.)*.35;p=mod(p-uC+B*.5,B)-B*.5+uC;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=min((16.+22.*s.w)*uS/d,22.*uS);a=step(s.z*.0+fract(s.w*7.3),uA)*smoothstep(.35,1.6,d)*(1.-smoothstep(6.5,8.6,d))*.92;if(a<.01)gl_PointSize=0.;}',
    fragmentShader: 'varying float a;uniform float uP;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.),vec3(.86,.9,1.),uP),a*smoothstep(1.,.25,d));}'});
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 8; p.userData.u = u; return p;
}

// Cohetes: todo el movimiento ocurre en la GPU; aquí solo se reparten los turnos
function fireworks(tr) {
  const K = 10, N = tr.lo ? 120 : 170, E = tr.lo ? 4 : 6, P = [], A = [], Q = [], v = new T.Vector3();
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = sqrt(1 - y * y), a = i * 2.39996, t = i / N * PI * 2, hx = 16 * sin(t) ** 3 / 17, hy = (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 17, w = Math.random(); for (let e = 0; e < E; e++) { P.push(r * cos(a), y, r * sin(a)); A.push(k, e / E, w); Q.push(hx, hy); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(A, 3)); g.setAttribute('ht', new T.Float32BufferAttribute(Q, 2));
  const arr = f => Array.from({length: K}, f), u = {uO: {value: arr(() => new T.Vector4(0, 0, 0, 99))}, uC1: {value: arr(() => new T.Color())}, uC2: {value: arr(() => new T.Color())}, uK: {value: arr(() => new T.Vector4(0, 5, 0, 0))}, uS: tr.uS};
  const m = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, defines: {K},
    vertexShader: `attribute vec3 k;attribute vec2 ht;uniform vec4 uO[K],uK[K];uniform vec3 uC1[K],uC2[K];uniform float uS;varying vec3 c;
    void main(){int i=int(k.x+.5);vec4 o=uO[i],q=uK[i];float t=o.w,ty=q.x,R=q.y,w=k.z;vec3 p;float a,s;c=vec3(0.);gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);if(t>4.6||t<-1.3)return;
      if(t<0.){float l=k.y*.16+w*.2,tt=t-l;float f=clamp((tt+1.2)/1.2,0.,1.);p=o.xyz-vec3(q.z*(1.-f),19.*(1.-f)*(1.-f)+4.*(1.-f),0.);p.xz+=(vec2(w,fract(w*7.))-.5)*l*1.6;a=(1.-l*2.7)*.55*step(-1.2,tt);c=vec3(1.,.72,.38)*a;s=3.2;}
      else{float life=ty>2.5&&ty<3.5?3.7:2.5+.7*w,lag=k.y*(ty>2.5&&ty<3.5?.42:.2)*min(1.,t*3.),tt=max(0.,t-lag);vec3 d=position;if(ty<.5)d*=.82+.25*w;else if(ty<1.5)d=vec3(ht,0.)*1.05;else if(ty<2.5){float an=atan(position.z,position.x);d=k.z<.6?vec3(cos(an),.34*sin(an),.94*sin(an)):position*.45;}else d*=.55+.5*w;
        float dr=ty>2.5&&ty<3.5?1.5:2.6;p=o.xyz+d*R*(1.-exp(-dr*tt));p.y-=(ty>2.5&&ty<3.5?.85:ty>.5&&ty<1.5?.18:.5)*tt*tt;float f=clamp(1.-tt/life,0.,1.);a=pow(f,1.3)*(1.-k.y)*(k.y<.01?1.:.55);
        float tw=ty<.5||ty>3.5?mix(1.,step(.45,fract(w*31.+t*7.)),smoothstep(1.1,1.7,t)):1.;c=mix(uC1[i],uC2[i],smoothstep(.15,1.25,tt+w*.3-.15));c=mix(vec3(1.),c,smoothstep(0.,.22,t))*a*tw*(1.35+2.2*exp(-t*6.));s=k.y<.01?8.5:5.2;}
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=s*uS*(.7+18./-v.z);}`,
    fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c*(exp(-d*d*9.)*1.5+pow(1.-d,2.)*.4)+exp(-d*d*20.)*dot(c,vec3(.3)),1.);}'});
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 7; const sl = u.uO.value, live = arr(() => null); let next = 0;
  const COL = [[0xff3b30, 0xffb13b], [0x36e06a, 0xf5f0c0], [0x3f8cff, 0xb9e2ff], [0xffc248, 0xff7a1c], [0xff5fa8, 0xffd0e4], [0xfff1cf, 0xff2f2f], [0x25d6d0, 0x3f6bff], [0xb06bff, 0xff7ac0]];
  return {pts, sl, launch(x, y, z, type = Math.floor(rnd(5)), R = rnd(4.5, 7), cb) { const i = next++ % K, c = COL[type === 1 ? (Math.random() < .5 ? 0 : 4) : type === 3 ? 3 : Math.floor(rnd(8))]; sl[i].set(x, y, z, -1.2); u.uK.value[i].set(type, R, rnd(-2, 2), 0); u.uC1.value[i].set(c[0]); u.uC2.value[i].set(c[1]); live[i] = cb || (() => {}); return i; },
    step(dt, onBurst) { let fl = 0, col = null; sl.forEach((s, i) => { const b = s.w; s.w = min(99, b + dt); if (b < 0 && s.w >= 0) { onBurst(s, u.uK.value[i].x); live[i] && live[i](); } if (s.w >= 0 && s.w < 1.4) { const f = Math.exp(-s.w * 3.4); if (f > fl) { fl = f; col = u.uC1.value[i]; } } }); return [fl, col]; }, clear() { sl.forEach(s => s.w = 99); }};
}

// Letras del cielo: chispas que vuelan hasta formar el saludo, sobre un resplandor
function greeting(tr, cam) {
  const G = new T.Group(); cam.add(G); G.visible = false; const Z = 58, u = {uF: {value: 0}, uT: tr.uT, uS: tr.uS, uPx: {value: 1}}; let two = null, W = 1, HH = 1, pts, pl;
  const sample = t => { two = t; const lines = t ? ['Feliz', 'Navidad'] : ['Feliz Navidad'], fs = 190, [c, g] = canvas(8, 8), font = `${fs}px "Berkshire Swash", Georgia, serif`; g.font = font; const w = max(...lines.map(l => g.measureText(l).width)) + 120, h = lines.length * fs * 1.0 + 120; c.width = w; c.height = h;
    const put = () => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, w / 2, 60 + fs * (.52 + i))); }; g.fillStyle = '#fff'; put(); const D = g.getImageData(0, 0, c.width, c.height).data, S = [], P = [], R = []; for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (D[(y * c.width + x) * 4 + 3] > 128) S.push([x, y]);
    const n = tr.lo ? 1900 : 3000; for (let i = 0; i < n; i++) { const [x, y] = S[Math.floor(Math.random() * S.length)]; P.push((x + rnd(3)) / w - .5, .5 - (y + rnd(3)) / h, 0); R.push(rnd(), rnd(), rnd()); }
    g.clearRect(0, 0, w, h); g.shadowColor = 'rgba(255,60,40,.95)'; g.shadowBlur = 46; const q = g.createLinearGradient(0, 40, 0, h - 40); q.addColorStop(0, '#fffbe8'); q.addColorStop(.5, '#ffe3a0'); q.addColorStop(1, '#ffc765'); g.fillStyle = q; put(); g.shadowBlur = 18; g.shadowColor = 'rgba(255,190,90,.9)'; put();
    W = w; HH = h; G.clear(); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('r', new T.Float32BufferAttribute(R, 3));
    pts = new T.Points(geo, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec3 r;uniform float uF,uT,uS,uPx;varying vec3 c;void main(){float t=clamp(uF*1.5-r.x*.5,0.,1.),e=1.-pow(1.-t,3.);vec2 o=vec2((r.y-.5)*1.7,-.9-r.z*.8);vec2 a=(r.yz-.5);vec2 q=mix(o,position.xy,e)+a*.5*sin(e*3.14159);q+=.0022*vec2(sin(uT*2.+r.x*40.),cos(uT*1.7+r.y*40.));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,0.,1.);float tw=pow(.5+.5*sin(uT*(2.+5.*r.x)+r.y*60.),3.);c=mix(vec3(1.,.70,.28),r.z<.16?vec3(1.,.25,.2):r.z<.3?vec3(.4,1.,.55):vec3(1.,.93,.75),.7)*(.22+.9*tw)*smoothstep(0.,.12,t);gl_PointSize=uPx*uS*(2.2+4.5*tw);}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c*(exp(-d*d*7.)*1.3),1.);}'}));
    pl = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: tex(c), transparent: true, depthWrite: false, opacity: 0, fog: false, toneMapped: false})); pts.frustumCulled = false; pl.renderOrder = 2; pts.renderOrder = 3; G.add(pl, pts); };
  return {G, u, layout(top, frac) { const t = cam.aspect < .95; if (two !== t) sample(t); const vh = 2 * Z * Math.tan(cam.fov * PI / 360), vw = vh * cam.aspect, w = min(vw * (t ? 1.06 : .8), frac * vh * W / HH), h = w * HH / W; G.scale.set(w, h, 1); G.position.set(0, vh * (.5 - top) - h / 2, -Z); u.uPx.value = clamp(w / vw * innerWidth / 420, .8, 1.7); },
    set(f, fade = 1) { G.visible = f > 0; u.uF.value = f; if (pl) pl.material.opacity = ss(.62, 1, f) * fade; }};
}
return {TREE, H, pathX, ground, sky, hills, build, snow, fireworks, greeting, rnd};
})();
