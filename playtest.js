// Everything for playtesting: notes, reports, crash details, and putting the game on a home screen.
import { REPO, FORM, EMAIL, SERVER } from './settings.js';
export const BUILD = 'Playtest 5', BUILT = '29 December 2026';
export const hosted = document.documentElement.dataset.hosted == '1', ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1;
export const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const get = (k, no) => { try { return JSON.parse(localStorage.getItem(k)) ?? no } catch (e) { return no } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
const gh = location.hostname.match(/^([\w-]+)\.github\.io$/i), folder = location.pathname.split('/')[1];
export const repo = REPO || (gh ? `${gh[1]}/${folder && !folder.includes('.') ? folder : gh[1] + '.github.io'}` : '');

// ---------- things that went wrong ----------
// kept through a reload, so a crash can still be reported afterwards
export const errors = get('starbase-errors', []);
export function caught(e, where = '') { const m = String(e?.stack || e?.message || e || 'Unknown').replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 500); if (/^Script error|ResizeObserver/.test(m)) return; const old = errors.find(x => x.m == m); if (old) { old.n++; if (old.n % 50) return } else errors.unshift({ m, where, n: 1, b: BUILD, at: new Date().toISOString().slice(0, 16) }); errors.length = Math.min(errors.length, 8); set('starbase-errors', errors) }
addEventListener('error', e => { if (e.error || e.message) caught(e.error || e.message, 'page') });
addEventListener('unhandledrejection', e => caught(e.reason, 'promise'));

// ---------- notes ----------
export const KINDS = { bug: ['Bug', 'What happened? What did you expect?'], idea: ['Idea', 'What would make the game better?'], lost: ['Confusing', 'What were you trying to do?'], nice: ['Fun', 'What did you enjoy?'] };
export const notes = get('starbase-notes', []);
export const addNote = (k, t, on) => { notes.push({ k, t: t.slice(0, 1500), on }); notes.length > 30 && notes.shift(); set('starbase-notes', notes) }, dropNote = i => { notes.splice(i, 1); set('starbase-notes', notes) }, clearNotes = () => { notes.length = errors.length = 0; set('starbase-notes', notes); set('starbase-errors', errors) };

// ---------- saves as one line of text ----------
const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
export async function pack(json) { try { const b = await pipe(new TextEncoder().encode(json), new CompressionStream('gzip')); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return 'SBSAVE1.' + btoa(t) + '.END' } catch (e) { return json } }
// takes a save code, a whole report with a code somewhere in it, or the older plain text
export async function unpack(text) { const q = String(text).replace(/\s+/g, '').match(/SBSAVE1\.([A-Za-z0-9+/=]+)\.END/); if (!q) { const i = text.indexOf('{"v":'); return JSON.parse(i >= 0 ? text.slice(i, text.lastIndexOf('}') + 1) : text) } const b = Uint8Array.from(atob(q[1]), c => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(await pipe(b, new DecompressionStream('gzip')))) }

// ---------- the report ----------
let frames = 0, t0 = performance.now(), rate = 0; export const beat = now => { frames++; if (now - t0 > 2000) { rate = Math.round(frames * 1000 / (now - t0)); frames = 0; t0 = now } };
export function report(list, game, save) { const s = screen, l = [`STARBASE TYCOON, ${BUILD}`, ''];
  list.forEach((n, i) => l.push(`${i + 1}. [${KINDS[n.k][0]}] ${n.t}`, `   (${n.on})`, '')); if (!list.length) l.push('No notes, only the details below.', '');
  l.push('GAME', ...game, '', 'DEVICE', navigator.userAgent, `Screen ${s.width} x ${s.height}, window ${innerWidth} x ${innerHeight}, ${devicePixelRatio}x`, `${installed ? 'From the home screen' : 'In a browser'}, ${hosted ? 'web version' : 'Claude version'}, ${rate || '?'} frames a second`);
  if (errors.length) l.push('', 'ERRORS', ...errors.map(e => `${e.n}x ${e.where ? e.where + ': ' : ''}${e.m}`)); if (save) l.push('', 'SAVE (paste this whole report into Settings, Load a backup)', save); return l.join('\n') }
const fit = (t, max) => { let q = t; while (encodeURIComponent(q).length > max) q = q.slice(0, Math.floor(q.length * .9)); return encodeURIComponent(q == t ? t : q + '\n(cut short)') };
const title = l => l.length == 1 ? `[${KINDS[l[0].k][0]}] ${l[0].t.replace(/\s+/g, ' ').slice(0, 60)}` : l.length ? `Playtest notes (${l.length})` : 'Playtest report';
export const links = (list, text) => [FORM && ['Open the form', FORM.replace('{text}', fit(text, 5500))], repo && !SERVER && ['Open a GitHub issue', `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title(list))}&body=${fit(text + '\n\nTo add your save, tap "Copy it" in the game and paste it here:\n', 5500)}`], EMAIL && ['Write an email', `mailto:${EMAIL}?subject=${encodeURIComponent('Starbase Tycoon: ' + title(list))}&body=${fit(text, 1600)}`]].filter(Boolean);
export const canShare = () => !!navigator.share;
export function shareIt(full) { let files; try { files = [new File([full], 'starbase-feedback.txt', { type: 'text/plain' })] } catch (e) {} const big = full.length > 4000; return navigator.share(big && files && navigator.canShare?.({ files }) ? { files, title: 'Starbase Tycoon feedback' } : { title: 'Starbase Tycoon feedback', text: big ? full.split('\nSAVE (')[0] : full }) }

// ---------- when nothing else works ----------
// plain page elements, so it can still appear if the game's own drawing is what broke
export function oops(text, direct) { if (document.getElementById('oops')) return; const b = document.createElement('div'), p = t => { const e = document.createElement('p'); e.textContent = t; b.append(e) }, bt = (t, f, c = '') => { const e = document.createElement('button'); e.className = 'btn wide ' + c; e.textContent = t; e.onclick = ev => { ev.stopPropagation(); f(e) }; b.append(e) }; b.id = 'oops'; b.setAttribute('role', 'alert'); const h = document.createElement('h2'); h.textContent = 'Something broke'; b.append(h);
  p('Sorry about that. Your game was saved a moment ago, and starting again usually fixes it.'); p('Please send the details. They show what went wrong.'); bt('Start again', () => location.reload());
  if (direct) bt('Send the details', async e => { e.textContent = 'Sending'; const bad = await direct(text()); e.textContent = bad || 'Sent. Thank you!' }, 'alt'); else bt(canShare() ? 'Send the details' : 'Copy the details', async e => { const t = text(); try { if (canShare()) await shareIt(t); else { await navigator.clipboard.writeText(t); e.textContent = 'Copied. Paste it in a message' } } catch (x) { if (x?.name == 'AbortError') return; const a = document.createElement('textarea'); a.value = t; a.readOnly = true; b.append(a); a.select() } }, 'alt'); document.body.append(b) }

// ---------- home screen and updates (web version only) ----------
export const app = { ask: null, fresh: null }; let changed = () => {}; export const onApp = f => changed = f;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.ask = e; changed() }); addEventListener('appinstalled', () => { app.ask = null; changed() });
export const install = () => { const a = app.ask; app.ask = null; a?.prompt() };
// a new version waits until it is asked in, so nothing changes in the middle of a game
export const update = () => app.fresh?.postMessage('go');
if (hosted && 'serviceWorker' in navigator && isSecureContext) { const had = !!navigator.serviceWorker.controller; let once = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once) { once = true; location.reload() } });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => { const see = () => { if (r.waiting && navigator.serviceWorker.controller) { app.fresh = r.waiting; changed() } }; see(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', see)); setInterval(() => document.hidden || r.update().catch(() => {}), 18e5) }).catch(e => caught(e, 'offline'))) }
if (hosted) navigator.storage?.persist?.().catch(() => {});
