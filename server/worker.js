// The online leaderboard and feedback inbox for Starbase Tycoon. A Cloudflare Worker with a D1 database called DB.
// Each game makes its own id and secret key. Only a fingerprint of the key is kept. Internet addresses are used to slow down floods, and are never stored.
const TOP = { v: 1e18, l: 1e8 }, BIG = 4e5, HEAD = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' };
const out = (x, status = 200, more) => Response.json(x, { status, headers: { ...HEAD, ...more } }), no = (why, status = 400) => out({ error: why }, status);
const hex = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const same = (a, b) => { const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b); if (x.length != y.length) return false; let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d == 0 };
const cleanName = t => String(t ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const num = (x, top) => typeof x == 'number' && isFinite(x) && x >= 0 && x <= top ? x : 0, show = r => ({ i: r.pub, n: r.n, v: r.v, l: r.l, p: r.p });

// reads at most BIG bytes, so nobody can fill the memory with one huge message
async function read(req) { if (+req.headers.get('Content-Length') > BIG || !req.body) return null; const parts = []; let n = 0; for await (const c of req.body) { n += c.byteLength; if (n > BIG) return null; parts.push(c) }
  const all = new Uint8Array(n); let at = 0; for (const c of parts) { all.set(c, at); at += c.byteLength } try { const x = JSON.parse(new TextDecoder().decode(all)); return x && typeof x == 'object' ? x : null } catch { return null } }
// who is asking. The first message from a new id sets its key
async function who(db, x) { if (!/^[a-z0-9]{12}$/.test(x?.id) || !/^[A-Za-z0-9]{24,64}$/.test(x?.key)) return null; const print = await hex('key ' + x.key), row = await db.prepare('SELECT * FROM players WHERE id = ?').bind(x.id).first(); return { id: x.id, print, row, ok: !row || same(row.key, print) } }
const isOwner = async (db, w) => !!w?.row && w.ok && !!await db.prepare('SELECT id FROM owners WHERE id = ?').bind(w.id).first();

async function board(db, url) { const top = k => db.prepare('SELECT pub, n, v, l, p FROM players WHERE hide = 0 AND ' + k + ' > 0 ORDER BY ' + k + ' DESC LIMIT 100'), me = url.searchParams.get('i') || '';
  const [a, b, c, n, mine] = await db.batch([top('v'), top('l'), top('p'), db.prepare('SELECT count(*) AS n FROM players WHERE hide = 0'), db.prepare('SELECT pub, n, v, l, p, (SELECT count(*) FROM players o WHERE o.hide = 0 AND o.v > players.v) AS rv, (SELECT count(*) FROM players o WHERE o.hide = 0 AND o.l > players.l) AS rl, (SELECT count(*) FROM players o WHERE o.hide = 0 AND o.p > players.p) AS rp FROM players WHERE pub = ? AND hide = 0').bind(me)]);
  const rows = new Map(); for (const r of [...a.results, ...b.results, ...c.results, ...mine.results]) rows.set(r.pub, show(r)); const m = mine.results[0]; return out({ rows: [...rows.values()], players: n.results[0].n, me: m ? { v: m.rv + 1, l: m.rl + 1, p: m.rp + 1 } : null }) }

async function score(db, x) { const w = await who(db, x); if (!w) return no('bad'); if (!w.ok) return no('key', 403); if (w.row?.hide) return no('removed', 403);
  const n = cleanName(x.n), nk = n.toLowerCase(), now = Date.now(), old = w.row; if (n.length < 2) return no('name short');
  const v = num(x.v, TOP.v), l = Math.floor(num(x.l, TOP.l)), p = Math.round(num(x.p, 100) * 10) / 10; if (p > 20 && l < 20) return no('odd');
  const taken = await db.prepare('SELECT id FROM players WHERE nk = ? AND id != ?').bind(nk, w.id).first(); if (taken) return no('taken', 409);
  if (old && now - old.at < 5000) return no('soon', 429);
  try { await db.prepare('INSERT INTO players (id, pub, key, n, nk, v, l, p, at, made) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9) ON CONFLICT (id) DO UPDATE SET n = ?4, nk = ?5, v = max(v, ?6), l = max(l, ?7), p = max(p, ?8), at = ?9 WHERE key = ?3 AND hide = 0').bind(w.id, (await hex('pub ' + w.id)).slice(0, 14), w.print, n, nk, v, l, p, now).run() } catch (e) { if (/UNIQUE/.test(e.message)) return no('taken', 409); throw e }
  const r = await db.prepare('SELECT * FROM players WHERE id = ?').bind(w.id).first(); if (!same(r.key, w.print)) return no('key', 403); return out({ ok: 1, row: show(r), owner: await isOwner(db, { ...w, row: r }) }) }

async function feedback(db, x) { const t = String(x?.t ?? '').slice(0, 30000).trim(), s = String(x?.s ?? ''); if (t.length < 5) return no('empty'); const left = await db.prepare('SELECT count(*) AS n FROM feedback').first(); if (left.n >= 2000) return no('full', 507);
  await db.prepare('INSERT INTO feedback (at, n, t, s) VALUES (?, ?, ?, ?)').bind(Date.now(), cleanName(x.n), t, /^SBSAVE1\.[A-Za-z0-9+/=]+\.END$/.test(s) ? s : '').run(); return out({ ok: 1 }) }

export default { async fetch(req, env) { const url = new URL(req.url), db = env.DB, path = url.pathname;
  try {
    if (req.method == 'OPTIONS') return new Response(null, { status: 204, headers: { ...HEAD, 'Access-Control-Max-Age': '86400' } });
    const ip = req.headers.get('CF-Connecting-IP') || 'none';
    if (req.method == 'GET') return path == '/board' ? env.READS && !(await env.READS.limit({ key: ip })).success ? no('slow down', 429) : await board(db, url) : path == '/' ? out({ ok: 'Starbase Tycoon leaderboard' }) : no('nothing here', 404);
    if (req.method != 'POST') return no('nothing here', 404);
    if (env.WRITES && !(await env.WRITES.limit({ key: (path == '/feedback' ? 'f ' : 'w ') + ip })).success) return no('slow down', 429);
    const x = await read(req); if (!x) return no('bad');
    if (path == '/score') return await score(db, x);
    if (path == '/feedback') return await feedback(db, x);
    const w = await who(db, x); if (!w?.row || !w.ok) return no('key', 403);
    if (path == '/leave') { if (!w.row.hide) await db.prepare('DELETE FROM players WHERE id = ?').bind(w.id).run(); return out({ ok: 1 }) }
    if (!await isOwner(db, w)) return no('owner only', 403);
    if (path == '/remove') { await db.prepare("UPDATE players SET hide = 1, nk = 'removed ' || id WHERE pub = ? AND id != ?").bind(String(x.i), w.id).run(); return out({ ok: 1 }) }
    if (path == '/inbox') return out({ rows: (await db.prepare("SELECT id, at, n, t, s != '' AS s FROM feedback ORDER BY id DESC LIMIT 60").all()).results });
    if (path == '/inbox/save') return out({ s: (await db.prepare('SELECT s FROM feedback WHERE id = ?').bind(+x.f || 0).first())?.s || '' });
    if (path == '/inbox/delete') { await db.prepare('DELETE FROM feedback WHERE id = ?').bind(+x.f || 0).run(); return out({ ok: 1 }) }
    return no('nothing here', 404) }
  catch (e) { console.error(JSON.stringify({ path, error: String(e?.message || e) })); return no('server', 500) } } };
