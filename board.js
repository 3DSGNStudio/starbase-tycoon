// Nicknames, personal bests and the shared leaderboard.
// Scores live in the page's shared database. Everyone signed in can read them. The owner, and members of the owner's
// organisation, save their own. Anyone else gets a score code, which the owner can paste in.
import { S, value, finished } from './sim.js';
import { SERVER } from './settings.js';
// with a SERVER the game sends scores there by itself. Without one it uses Claude's shared data, and score codes for everyone else
export const online = !!SERVER, TOPV = 1e18;
const KEY = 'starbase-me', store = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } }, was = store();
const longKey = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'[b % 54]).join('');
const newId = () => Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
delete was.m;      // an old Mars record that no longer counts
export const me = { nick: '', share: false, v: 0, l: 0, p: 0, ...was, pid: /^[a-z0-9]{12}$/.test(was.pid) ? was.pid : newId() };
if (online) { if (!/^[A-Za-z0-9]{24,64}$/.test(me.key)) me.key = longKey(); if (me.v > TOPV) me.v = 0 }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)) } catch (e) {} };
if (online) keep();
// st: idle, wait, slow, off (no database here), ok. why: what stopped the last score
export const board = { st: 'idle', rows: [], owner: !!(online && me.own), can: true, id: online ? me.pub || null : null, rank: null, players: 0, why: '' };
let db, busy = false;

export const cleanNick = t => String(t ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
export function setNick(t) { const n = cleanNick(t); if (n.length < 2) return 'Use at least 2 letters or numbers'; if (board.rows.some(r => !mineRow(r) && r.n.toLowerCase() == n.toLowerCase())) return 'Someone on the board has that name already'; me.nick = n; keep(); if (me.share) post(); return '' }

// bests: company value, launches, and how much of the game is done, in percent
// while you look at a tester's game, nothing in it counts as yours
const VISIT = 'starbase-visit'; export const visiting = () => { try { return !!localStorage.getItem(VISIT) } catch (e) { return false } }, visit = on => { try { on ? localStorage.setItem(VISIT, '1') : localStorage.removeItem(VISIT) } catch (e) {} };
export function track() { if (visiting()) return; const v = value(), l = S.n.fl, p = finished(), a = me.v + '/' + me.l + '/' + me.p; if (isFinite(v) && !(online && v > TOPV)) me.v = Math.max(me.v, Math.round(v)); me.l = Math.max(me.l, l); if (isFinite(p)) me.p = Math.max(me.p, p); if (a != me.v + '/' + me.l + '/' + me.p) keep() }
const num = (x, top) => typeof x == 'number' && isFinite(x) && x >= 0 ? Math.min(x, top) : 0;
// everything read back is somebody else's input, so it is checked field by field
const clean = (id, d) => { const n = cleanNick(d?.n); return n.length < 2 ? null : { id, n, v: num(d.v, 1e60), l: Math.floor(num(d.l, 1e15)), p: Math.round(num(d.p, 100) * 10) / 10 } };
export const mineRow = r => !!r.id && r.id == board.id || r.id == 'g-' + me.pid;
export const mine = () => board.rows.find(mineRow);
export const sorted = k => { const l = board.rows.filter(r => r[k] > 0); return l.sort((a, b) => b[k] - a[k]) };

// ---- the online board
const ask = async (path, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12e3); try { const r = await fetch(SERVER + path, body ? { method: 'POST', body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }); return await r.json() } catch (e) { return { error: 'offline' } } finally { clearTimeout(t) } };
const mineToo = x => ({ id: me.pid, key: me.key, ...x });
export async function refresh(change = () => {}) { if (!online) return; if (board.st != 'ok') board.st = 'wait'; const x = await ask('/board' + (me.pub ? '?i=' + me.pub : '')); if (x.error || !Array.isArray(x.rows)) { if (board.st != 'ok') board.st = 'off' } else { board.rows = x.rows.map(d => clean(String(d.i), d)).filter(Boolean); board.players = num(x.players, 1e9); board.rank = x.me; board.st = 'ok' } change() }
const WHY = { taken: 'Someone on the board has that name already. If it is yours, open Nickname and tap This name is mine', removed: 'The owner has taken this player off the board', key: 'This name belongs to another device', odd: 'That score does not add up, so it was not saved', offline: 'You are offline. Your score will be sent later by itself' };
const best = r => { for (const k of ['v', 'l', 'p']) me[k] = Math.max(me[k] || 0, num(r[k], 1e18)) };
let sentAs = ''; async function send() { if (busy || !me.nick || !me.share) return false; const now = [me.nick, me.v, me.l, me.p].join('/'); if (now == sentAs) return true; busy = true; const x = await ask('/score', mineToo({ n: me.nick, v: me.v, l: me.l, p: me.p })); busy = false;
  if (x.ok) { sentAs = now; board.why = ''; board.id = me.pub = x.row.i; me.own = x.owner ? 1 : 0; board.owner = !!x.owner; best(x.row); keep(); return true } board.why = x.error == 'soon' ? '' : WHY[x.error] || 'Your score could not be saved just now. It will try again by itself'; return x.error == 'soon' }
export const sendNote = (t, s) => ask('/feedback', { n: me.nick, t, s }).then(x => x.ok ? '' : x.error == 'offline' ? 'You seem to be offline. Your notes are kept, so you can send them later' : 'It could not be sent just now. Your notes are kept, so try again in a minute');
export const inbox = (path = '', f) => ask('/inbox' + path, mineToo({ f }));
// A player code proves a name is yours on another device. It holds the secret key, so it is only for the player's own use. Backups carry one too
export const joined = () => online && !!me.pub && me.share, myCode = () => `SBME1.${me.pid}.${me.key}`;
const readMe = t => { const q = String(t).match(/SBME1\.([a-z0-9]{12})\.([A-Za-z0-9]{24,64})/); return q && { pid: q[1], key: q[2] } };
const pubOf = async id => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pub ' + id)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 14);
// whose code is this? null when there is none, or when it is already this device's own
export async function whose(t) { const c = online && readMe(t); if (!c || c.pid == me.pid && c.key == me.key) return null; const pub = await pubOf(c.pid), x = await ask('/board?i=' + pub), row = x.rows?.find(r => r.i == pub); return { ...c, pub, row: row || null, offline: !!x.error } }
// takes over the name. If this device had a place of its own on the board, that one goes, so nobody is listed twice
export async function claim(w) { if (!w) return 'That is not a full player code. Copy it again'; if (w.offline) return 'The board cannot be reached. Check your connection and try again'; if (!w.row) return 'That player is not on the board any more'; const old = { ...me }, was = joined() && me.pid != w.pid;
  Object.assign(me, { pid: w.pid, key: w.key, pub: w.pub, nick: cleanNick(w.row.n), share: true, own: 0 }); board.id = me.pub; sentAs = ''; best(w.row); const ok = await send();
  if (!ok && board.why == WHY.key) { Object.assign(me, old); board.id = old.pub || null; board.owner = !!old.own; board.why = ''; keep(); return 'That code does not work any more' }
  keep(); if (was) await ask('/leave', { id: old.pid, key: old.key }); await refresh(); return '' }

export async function connect(change) { if (online) return refresh(change); if (board.st != 'idle') return; board.st = 'wait'; const slow = setTimeout(() => { if (board.st == 'wait') { board.st = 'slow'; change() } }, 1e4);
  try { const use = window.claude?.use; if (!use) throw 0; const user = use('user').catch(() => null); db = await use('db'); if (!db) throw 0; const u = await user; board.id = await u?.id() ?? null; board.owner = await u?.isOwner() ?? false; board.can = !!board.id && await u?.can('data.write') !== false || board.owner;
    db.collection('scores').limit(1000).onSnapshot(s => { clearTimeout(slow); if (s.metadata.fromCache && s.empty) return; board.rows = s.docs.map(d => clean(d.id, d.data())).filter(Boolean); board.st = 'ok'; change() }, () => { clearTimeout(slow); board.st = 'off'; change() }) }
  catch (e) { clearTimeout(slow); board.st = 'off'; change() } }

const better = (a, b) => ({ v: Math.max(a.v, b?.v || 0), l: Math.max(a.l, b?.l || 0), p: Math.max(a.p, b?.p || 0) });
// saves this player's bests. One write at a time, and only when something changed
export async function post() { if (online) return send(); if (busy || !db || !me.nick || !me.share || !board.can || board.st != 'ok') return false; const id = board.id || (board.owner ? 'g-' + me.pid : ''); if (!id) return false; const old = board.rows.find(r => r.id == id), x = { n: me.nick, ...better(me, old) }; if (old && old.n == x.n && old.v == x.v && old.l == x.l && old.p == x.p) return true;
  busy = true; try { await db.doc('scores/' + id).set({ ...x, at: Date.now() }); return true } catch (e) { if (e?.code == 'invalid_argument') board.can = false; return false } finally { busy = false } }
export const share = on => { me.share = on; keep() };
export const drop = id => online ? ask('/remove', mineToo({ i: id })).then(async x => { if (x.ok) await refresh(); return !!x.ok }) : db.doc('scores/' + id).delete().then(() => true, () => false);
export async function leave() { share(false); if (online) { sentAs = ''; const x = await ask('/leave', mineToo({})); if (x.ok) { me.pub = ''; board.id = null; keep() } await refresh(); return !!x.ok } const r = mine(); return r && r.id == board.id ? drop(r.id) : true }

// The first kind of code, SBT1, carried a Mars date in place of progress, so that part is ignored
// score codes: nickname and bests in one line of text. The check at the end catches typing slips. It cannot stop cheats
const sum = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36) };
export const makeCode = () => { const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([me.pid, me.nick, me.v, me.l, me.p])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `SBT2.${b}.${sum(b)}` };
export function readCode(t) { const q = String(t).match(/SBT([12])\.([\w-]{10,400})\.([a-z0-9]+)/); if (!q || sum(q[2]) != q[3]) return null; try { const [pid, n, v, l, p] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(q[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return /^[a-z0-9]{12}$/.test(pid) ? clean('g-' + pid, { n, v, l, p: q[1] == 2 ? p : 0 }) : null } catch (e) { return null } }
export async function addCode(t) { const r = readCode(t); if (!r) return 'That is not a full score code. Ask them to copy it again'; if (r.id == 'g-' + me.pid) return 'That is your own code'; const old = board.rows.find(x => x.id == r.id), x = { n: r.n, ...better(r, old) }; try { await db.doc('scores/' + r.id).set({ ...x, at: Date.now() }); return '' } catch (e) { return 'It could not be saved just now. Try again in a minute' } }
