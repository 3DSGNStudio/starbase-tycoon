// Every sound is made on the spot, so there are no audio files.
// Two kinds: one-off effects (play), and beds that follow the picture (feed). scene.js says what is on screen each frame,
// so an engine is heard exactly while its flame is drawn, and a catch clanks on the frame the arms close.
let ctx = null, on = true, master, bus, muffle, sfx, ui, beds, tapped = false; const last = {};
// volumes run 0 to 1. 0.7 is the level the sounds were mixed at, so there is room to go louder
const vol = { all: .7, sfx: .7, ui: .7 }, curve = v => (v / .7) ** 2, level = () => { if (!ctx) return; for (const [g, v] of [[master, on ? curve(vol.all) : 0], [sfx, curve(vol.sfx)], [ui, curve(vol.ui)]]) g.gain.setTargetAtTime(v, ctx.currentTime, .02) };
export const soundOn = v => { on = v; level() }, setVol = (k, v) => { vol[k] = Math.max(0, Math.min(1, v)); level() };
addEventListener('pointerdown', () => tapped = true, true); addEventListener('keydown', () => tapped = true, true);
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume() });

const noise = (c, secs, f) => { const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); f(d, n); return b };
// deep, rough noise for engines: slow random drift plus a stepped layer that keeps the pixel feel. The ends are blended so the loop has no click
const roar = c => noise(c, 3, (d, n) => { let a = 0, q = 0; for (let i = 0; i < n; i++) { a = (a + .06 * (Math.random() * 2 - 1)) / 1.02; if (i % 18 == 0) q = Math.random() * 2 - 1; d[i] = a * 2.2 + q * .35 } const m = Math.floor(n * .08); for (let i = 0; i < m; i++) d[i] = d[i] * i / m + d[n - m + i] * (1 - i / m) });
const pops = c => noise(c, 2, (d, n) => { for (let k = 0; k < 90; k++) { const s = Math.floor(Math.random() * (n - 900)), v = .3 + Math.random() * .7; for (let i = 0; i < 700; i++) d[s + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / 110) } });
const hush = c => noise(c, 2, (d, n) => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1 });

// building blocks. c: audio context, o: where to send it, t: start time
const tone = (c, o, t, f, d, v, type = 'square', to) => { const s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(o); s.start(t); s.stop(t + d + .02) };
let white = null; const burst = (c, o, t, d, v, type, f, to, up = .004) => { if (!white || white.c != c) white = { c, b: hush(c) }; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = white.b; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q).connect(g).connect(o); s.start(t, Math.random()); s.stop(t + d + .02) };
export const LIST = {
  // buttons and messages. x is 0 to 1 where a sound can rise
  tap: (c, o, t) => tone(c, o, t, 520, .05, .02), no: (c, o, t) => tone(c, o, t, 150, .09, .03), buy: (c, o, t) => { tone(c, o, t, 660, .06, .035); tone(c, o, t + .06, 990, .1, .035) },
  win: (c, o, t) => [523, 659, 784, 1047].forEach((f, i) => tone(c, o, t + i * .09, f, .16, .035)), done: (c, o, t) => [587, 880].forEach((f, i) => tone(c, o, t + i * .1, f, .16, .026, 'triangle')), bad: (c, o, t) => tone(c, o, t, 300, .3, .03, 'sawtooth', 90),
  load: (c, o, t, x = 0) => tone(c, o, t, 330 + 360 * x, .06, .025), fuel: (c, o, t, x = 0) => { tone(c, o, t, 170 + 190 * x, .1, .05, 'sine', 250 + 260 * x); burst(c, o, t, .09, .02, 'bandpass', 900) },
  // rockets
  ignite: (c, o, t) => { burst(c, o, t, .5, .2, 'lowpass', 1400, 260, .03); tone(c, o, t, 95, .45, .12, 'sine', 42) },
  sonic: (c, o, t) => [0, .13].forEach((q, i) => { tone(c, o, t + q, 120 - i * 15, .16, .2, 'sine', 45); burst(c, o, t + q, .1, .14, 'lowpass', 900, 200) }),
  flip: (c, o, t) => burst(c, o, t, .6, .07, 'bandpass', 420, 1500, .22),
  clamp: (c, o, t) => { [[196, .3], [311, .22], [523, .14]].forEach(([f, d], i) => tone(c, o, t, f, d, .045 - i * .01, 'triangle')); burst(c, o, t, .06, .1, 'bandpass', 1900); tone(c, o, t + .07, 150, .16, .05, 'triangle') },
  thud: (c, o, t) => { tone(c, o, t, 110, .2, .16, 'sine', 48); burst(c, o, t, .12, .06, 'lowpass', 600) },
  bang: (c, o, t) => { burst(c, o, t, 1.3, .34, 'lowpass', 2600, 110, .006); tone(c, o, t, 130, .8, .2, 'sine', 32); [.12, .27, .4].forEach(q => burst(c, o, t + q, .25, .11, 'lowpass', 900, 160)) },
  dock: (c, o, t) => { tone(c, o, t, 240, .09, .05, 'triangle'); tone(c, o, t + .1, 160, .18, .06, 'triangle'); burst(c, o, t + .16, .25, .025, 'highpass', 2400) },
  zap: (c, o, t) => burst(c, o, t, .05 + Math.random() * .07, .02, 'highpass', 3200), rail: (c, o, t) => tone(c, o, t, 140, .22, .04, 'sine', 900) };
const GAP = { zap: .07, bang: .25, sonic: .3, clamp: .15, thud: .15, ignite: .2, flip: .25, tap: .03 }, SCENE = new Set(['ignite', 'sonic', 'flip', 'clamp', 'thud', 'bang', 'dock', 'zap', 'rail']);

function wake() { if (!on || !(tapped || navigator.userActivation?.hasBeenActive)) return false;
  if (!ctx) { ctx = new AudioContext(); const squash = ctx.createDynamicsCompressor(); master = ctx.createGain(); sfx = ctx.createGain(); ui = ctx.createGain(); master.gain.value = curve(vol.all); sfx.gain.value = curve(vol.sfx); ui.gain.value = curve(vol.ui); bus = ctx.createGain(); muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 2e4; bus.connect(muffle).connect(sfx).connect(master); ui.connect(master); master.connect(squash).connect(ctx.destination);
    const bed = (buf, type, f) => { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q).connect(g).connect(bus); s.start(); return { q, g } };
    beds = { engine: bed(roar(ctx), 'lowpass', 400), crackle: bed(pops(ctx), 'bandpass', 850), wind: bed(hush(ctx), 'bandpass', 500), flow: bed(hush(ctx), 'bandpass', 2600), motor: bed(roar(ctx), 'bandpass', 240) } }
  if (ctx.state != 'running' && !document.hidden) ctx.resume(); return true }
// browsers only allow sound after the first tap, so before that this stays silent
export function play(k, v = 1, x) { try { if (!wake()) return; const t = ctx.currentTime; if (t - (last[k] ?? -9) < (GAP[k] || 0)) return; last[k] = t; let o = SCENE.has(k) ? bus : ui; if (v < 1) { const g = ctx.createGain(); g.gain.value = v; g.connect(o); o = g } LIST[k](ctx, o, t, x); window.__heard?.(k, v) } catch (e) {} }
// called after each frame is drawn. Every level is set to fade by itself, so if the picture stops, so does the sound
export function feed(a) { for (const [k, v] of a.cues) play(k, v); window.__heard?.('bed', a); const loud = a.thrust + a.wind + a.flow + a.motor > .01; if (!ctx && !loud) return; try { if (!wake()) return; const t = ctx.currentTime, set = (b, v) => { const p = b.g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .045); p.setTargetAtTime(0, t + .25, .08) };
  // air: 1 on Earth, less where the air is thin, 0 in space, where you only hear what comes through the ground
  muffle.frequency.setTargetAtTime(a.air >= 1 ? 2e4 : a.air > 0 ? 1500 : 330, t, .03); const far = a.air > 0 ? a.air >= 1 ? 1 : .6 : .5; bus.gain.setTargetAtTime(far, t, .03);
  beds.engine.q.frequency.setTargetAtTime(a.pitch, t, .06); set(beds.engine, a.thrust * .2); set(beds.crackle, a.thrust * a.thrust * .13); set(beds.wind, a.wind * .14); set(beds.flow, a.flow * .05); set(beds.motor, a.motor * .13) } catch (e) {} }
// for checking: renders one effect to samples
export async function render(k, x) { const c = new OfflineAudioContext(1, 44100 * 2, 44100); LIST[k](c, c.destination, 0, x); return (await c.startRendering()).getChannelData(0) }
