// Nicknames, personal bests and the shared leaderboard.
// Scores live in the page's shared database. Everyone signed in can read them. The owner, and members of the owner's
// organisation, save their own. Anyone else gets a score code, which the owner can paste in.
import { S, value, finished } from './sim.js';
const KEY = 'starbase-me', store = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } }, was = store();
const newId = () => Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
delete was.m;      // an old Mars record that no longer counts
export const me = { nick: '', share: false, v: 0, l: 0, p: 0, ...was, pid: /^[a-z0-9]{12}$/.test(was.pid) ? was.pid : newId() };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)) } catch (e) {} };
// st: idle, wait, slow, off (no database here), ok
export const board = { st: 'idle', rows: [], owner: false, can: true, id: null };
let db, busy = false;

export const cleanNick = t => String(t ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
export function setNick(t) { const n = cleanNick(t); if (n.length < 2) return 'Use at least 2 letters or numbers'; if (board.rows.some(r => !mineRow(r) && r.n.toLowerCase() == n.toLowerCase())) return 'Someone on the board has that name already'; me.nick = n; keep(); if (me.share) post(); return '' }

// bests: company value, launches, and how much of the game is done, in percent
export function track() { const v = value(), l = S.n.fl, p = finished(), a = me.v + '/' + me.l + '/' + me.p; if (isFinite(v)) me.v = Math.max(me.v, Math.round(v)); me.l = Math.max(me.l, l); if (isFinite(p)) me.p = Math.max(me.p, p); if (a != me.v + '/' + me.l + '/' + me.p) keep() }
const num = (x, top) => typeof x == 'number' && isFinite(x) && x >= 0 ? Math.min(x, top) : 0;
// everything read back is somebody else's input, so it is checked field by field
const clean = (id, d) => { const n = cleanNick(d?.n); return n.length < 2 ? null : { id, n, v: num(d.v, 1e60), l: Math.floor(num(d.l, 1e15)), p: Math.round(num(d.p, 100) * 10) / 10 } };
export const mineRow = r => r.id == board.id || r.id == 'g-' + me.pid;
export const mine = () => board.rows.find(mineRow);
export const sorted = k => { const l = board.rows.filter(r => r[k] > 0); return l.sort((a, b) => b[k] - a[k]) };

export async function connect(change) { if (board.st != 'idle') return; board.st = 'wait'; const slow = setTimeout(() => { if (board.st == 'wait') { board.st = 'slow'; change() } }, 1e4);
  try { const use = window.claude?.use; if (!use) throw 0; const user = use('user').catch(() => null); db = await use('db'); if (!db) throw 0; const u = await user; board.id = await u?.id() ?? null; board.owner = await u?.isOwner() ?? false; board.can = !!board.id && await u?.can('data.write') !== false || board.owner;
    db.collection('scores').limit(1000).onSnapshot(s => { clearTimeout(slow); if (s.metadata.fromCache && s.empty) return; board.rows = s.docs.map(d => clean(d.id, d.data())).filter(Boolean); board.st = 'ok'; change() }, () => { clearTimeout(slow); board.st = 'off'; change() }) }
  catch (e) { clearTimeout(slow); board.st = 'off'; change() } }

const better = (a, b) => ({ v: Math.max(a.v, b?.v || 0), l: Math.max(a.l, b?.l || 0), p: Math.max(a.p, b?.p || 0) });
// saves this player's bests. One write at a time, and only when something changed
export async function post() { if (busy || !db || !me.nick || !me.share || !board.can || board.st != 'ok') return false; const id = board.id || (board.owner ? 'g-' + me.pid : ''); if (!id) return false; const old = board.rows.find(r => r.id == id), x = { n: me.nick, ...better(me, old) }; if (old && old.n == x.n && old.v == x.v && old.l == x.l && old.p == x.p) return true;
  busy = true; try { await db.doc('scores/' + id).set({ ...x, at: Date.now() }); return true } catch (e) { if (e?.code == 'invalid_argument') board.can = false; return false } finally { busy = false } }
export const share = on => { me.share = on; keep() };
export const drop = id => db.doc('scores/' + id).delete().then(() => true, () => false);
export async function leave() { share(false); const r = mine(); return r && r.id == board.id ? drop(r.id) : true }

// The first kind of code, SBT1, carried a Mars date in place of progress, so that part is ignored
// score codes: nickname and bests in one line of text. The check at the end catches typing slips. It cannot stop cheats
const sum = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36) };
export const makeCode = () => { const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([me.pid, me.nick, me.v, me.l, me.p])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `SBT2.${b}.${sum(b)}` };
export function readCode(t) { const q = String(t).match(/SBT([12])\.([\w-]{10,400})\.([a-z0-9]+)/); if (!q || sum(q[2]) != q[3]) return null; try { const [pid, n, v, l, p] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(q[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return /^[a-z0-9]{12}$/.test(pid) ? clean('g-' + pid, { n, v, l, p: q[1] == 2 ? p : 0 }) : null } catch (e) { return null } }
export async function addCode(t) { const r = readCode(t); if (!r) return 'That is not a full score code. Ask them to copy it again'; if (r.id == 'g-' + me.pid) return 'That is your own code'; const old = board.rows.find(x => x.id == r.id), x = { n: r.n, ...better(r, old) }; try { await db.doc('scores/' + r.id).set({ ...x, at: Date.now() }); return '' } catch (e) { return 'It could not be saved just now. Try again in a minute' } }
