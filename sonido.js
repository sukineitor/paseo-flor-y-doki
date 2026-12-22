// Todo el sonido se sintetiza aquí: lucecitas musicales, cohetes, pasos en la nieve, viento y ladridos.
const Sound = (() => {
let C, out, rev, nb, on = true, next = 0, idx = 0, song = 0, playing = false, onNote = () => {}, queue = [];
// [nota MIDI, tiempos]; 0 = silencio. Villancicos tradicionales de dominio público
const S = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); if (n === '-') return [0, +d]; const m = n.match(/([A-G])(#|b)?(\d)/); return [{C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11}[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1), +d]; });
const SONGS = [
  [.27, S('E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4 -:1')],
  [.34, S('G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 -:1')],
  [.40, S('G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:4 -:1')],
  [.36, S('C5:2 B4:1.5 A4:.5 G4:3 F4:1 E4:2 D4:2 C4:3 G4:1 A4:3 A4:1 B4:3 B4:1 C5:3 C5:1 C5:1 B4:1 A4:1 G4:1 G4:1.5 F4:.5 E4:1 C5:1 C5:1 B4:1 A4:1 G4:1 G4:1.5 F4:.5 E4:1 -:1')]];
const hz = m => 440 * 2 ** ((m - 69) / 12);
const env = (g, t, a, pk, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function init() {
  if (C) { C.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  C = new A(); out = C.createGain(); out.gain.value = on ? .9 : 0; const cp = C.createDynamicsCompressor(); out.connect(cp); cp.connect(C.destination); C.resume();
  const n = C.sampleRate * 2; nb = C.createBuffer(1, n, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const ir = C.createBuffer(2, C.sampleRate * 2.2, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; }
  const cv = C.createConvolver(); cv.buffer = ir; rev = C.createGain(); rev.gain.value = .3; rev.connect(cv); cv.connect(out);
  const w = C.createBufferSource(); w.buffer = nb; w.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .7; const g = C.createGain(); g.gain.value = .022; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = .11; lg.gain.value = 190; l.connect(lg); lg.connect(f.frequency); l.start(); w.connect(f); f.connect(g); g.connect(out); w.start();
}
const nz = (t, dur, type, f0, f1, q, vol, a = .002, wet = 0) => { const s = C.createBufferSource(); s.buffer = nb; const f = C.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = C.createGain(); env(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(out); if (wet) g.connect(rev); s.start(t, Math.random()); s.stop(t + dur + a + .05); };
const tone = (type, f, t, d, v, wet = 1, a = .004) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; env(g, t, a, v, d); o.connect(g); g.connect(out); if (wet) g.connect(rev); o.start(t); o.stop(t + d + a + .05); };
function chip(m, t, d) { // pitido de chip musical, suavizado con una campanita
  const o = C.createOscillator(), f = C.createBiquadFilter(), g = C.createGain(); o.type = 'square'; o.frequency.value = hz(m + 12); f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = .6;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075, t + .004); g.gain.setTargetAtTime(.03, t + .02, .09); g.gain.setTargetAtTime(0, t + d * .82, .025); o.connect(f); f.connect(g); g.connect(out); g.connect(rev); o.start(t); o.stop(t + d + .2);
  tone('sine', hz(m + 12), t, .9, .055); tone('sine', hz(m + 24) * 1.003, t, .45, .02); tone('triangle', hz(m - 12), t, .5, .035);
}
return {init, get ctx() { return C; }, set onNote(f) { onNote = f; },
  mute(m) { on = !m; if (C) out.gain.setTargetAtTime(on ? .9 : 0, C.currentTime, .04); }, sleep(s) { if (C) s ? C.suspend() : C.resume(); },
  music(p) { playing = p; idx = 0; song = 0; queue = []; next = C ? C.currentTime + .1 : 0; }, skip() { song = (song + 1) % SONGS.length; idx = 0; },
  tick() { if (!C || !playing || C.state !== 'running') return false; const now = C.currentTime; if (next < now - .5) next = now + .05;
    while (next < now + .18) { const [b, N] = SONGS[song], [m, d] = N[idx]; if (m) { chip(m, next, d * b); queue.push([next, m, d * b]); } next += d * b; if (++idx >= N.length) { idx = 0; song = (song + 1) % SONGS.length; } }
    while (queue.length && queue[0][0] <= now) onNote(queue.shift()); return true; },
  step(v = 1) { if (C) { const t = C.currentTime; nz(t, .09, 'bandpass', 1500 + Math.random() * 500, 700, .8, .09 * v, .012); nz(t + .035, .07, 'highpass', 3200, 2400, .5, .028 * v, .01); } },
  jingle(v = 1) { if (C) { const t = C.currentTime; tone('sine', 5200 + Math.random() * 500, t, .12, .006 * v); tone('sine', 6900 + Math.random() * 500, t + .02, .1, .004 * v); } },
  bark(n = 2) { if (!C) return; for (let i = 0; i < n; i++) { const t = C.currentTime + .02 + i * .24, o = C.createOscillator(), g = C.createGain(), f = C.createBiquadFilter(), p = 1 + Math.random() * .12; o.type = 'sawtooth'; o.frequency.setValueAtTime(520 * p, t); o.frequency.linearRampToValueAtTime(980 * p, t + .035); o.frequency.exponentialRampToValueAtTime(430 * p, t + .15); f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(1100, t); f.frequency.linearRampToValueAtTime(1900, t + .04); f.frequency.linearRampToValueAtTime(900, t + .15); env(g, t, .008, .34, .14); o.connect(f); f.connect(g); g.connect(out); g.connect(rev); o.start(t); o.stop(t + .22); nz(t, .1, 'bandpass', 1800, 900, 1, .07); } },
  shimmer() { if (C) { const t = C.currentTime; for (let i = 0; i < 26; i++) tone('sine', hz([72, 74, 76, 79, 81][i % 5] + 12 * (i / 9 | 0)), t + i * .15, .8, .022); } },
  whistle() { if (C) { const t = C.currentTime, o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(2100 + Math.random() * 500, t + 1.1); env(g, t, .3, .014, .85); o.connect(g); g.connect(out); g.connect(rev); o.start(t); o.stop(t + 1.3); nz(t, 1, 'bandpass', 900, 2600, 2, .025, .2); } },
  boom(type) { if (!C) return; const t = C.currentTime + .09, o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(34, t + .5); env(g, t, .004, .42, .55); o.connect(g); g.connect(out); o.start(t); o.stop(t + .7); nz(t, .8, 'lowpass', 1500, 110, .4, .3, .003, 1); if (type < .5 || type > 2.5) for (let i = 0; i < 16; i++) nz(t + .7 + Math.random() * 1.1, .03, 'highpass', 3500, 3000, .7, .03 + Math.random() * .035, .001); }};
})();
