// Game rules only: no DOM and no drawing, so this file also runs in Node for balance tests.
import * as D from './data.js';
const { RAPTOR, BLOCK, VARIANT, MISSION, SITES, WORLDS, ROLE, UPS, BASE, STATION, YEAR, PROD, TAX } = D;
export const G = 9.80665e-3, UNITS = 30;
export const AUTO = [0, 1, 2.5, 6, 14, 30];       // load units every three days
const LIFE = [10, 20, 35, 60, 100, 200];

let gridAt = -1;
export let S, note = () => {};
export const onNote = f => note = f;
export const setState = s => { S = s; gridAt = -1; if (s) for (const w in WORLDS) { (s.out ??= {})[w] ??= {}; (s.osat ??= {})[w] ??= { link: [], survey: [], ai: [] }; (s.oon ??= {})[w] ??= {}; (s.oclk ??= {})[w] ??= 0; (s.olast ??= {})[w] ??= [-99, 0]; for (const k in WORLDS[w].sats) s.osat[w][k] ??= [] } if (s) { s.stns ??= [{ w: 'earth', o: 0 }]; s.sj ??= []; s.far ??= {}; s.yards ??= {}; s.big ??= []; s.sun ??= { on: 0, col: [], rel: {}, rj: [], clk: 0, flare: -999 }; s.gone ??= []; s.ring ??= { n: 0, job: null, st: 0, on: 1, data: 0, dry: 0 }; if (s.up?.coord) { s.up.log = 3; delete s.up.coord } for (const p of s.proj || []) if (p.id == 'u:coord') p.id = 'u:log'; s.targ ??= {}; s.keep ??= 2; s.sci ??= { pts: 0, tot: 0, jobs: [], on: {}, pr: [], eye: {}, seen: {}, n: 0 }; if (s.auto) { s.auto.wmod ??= true; s.auto.sci ??= true; s.auto.wship ??= true } } return s };
export const L = k => S.up[k] || 0;
const rnd = () => Math.random();

// ---------- ledger: every dollar in or out goes through one of these two ----------
const add = (o, k, v) => o[k] = (o[k] || 0) + v;
export function earn(k, amt) { S.money += amt; add(S.yr.rev, k, amt) }
// life: years the tax office makes you spread the deduction over. 0 means deduct it now
export function pay(k, amt, life = 0) { S.money -= amt; add(S.yr.exp, k, amt); if (life) add(S.yr.cap, life, amt) }
export const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
export const newYear = y => ({ y, rev: {}, exp: {}, cap: {}, rd: 0 });
export const yearOf = t => new Date(D.EPOCH + t * 864e5).getUTCFullYear();
// The tax bill if the year closed now
// part: how much of the year has passed, so a mid-year estimate only takes that share of write-offs
export const yearPart = () => { const t = D.EPOCH + S.t * 864e5, y = Date.UTC(S.yr.y, 0, 1); return Math.max(.01, Math.min(1, (t - y) / (Date.UTC(S.yr.y + 1, 0, 1) - y))) };
export function taxBill(Y = S.yr, part = 1) {
  const rev = sum(Y.rev), cap = sum(Y.cap), dep = part * (S.dep.reduce((a, x) => a + x.a, 0) + Object.entries(Y.cap).reduce((a, [n, c]) => a + c / n, 0));
  const costs = sum(Y.exp) - cap, profit = rev - costs - dep, nol = profit > 0 ? Math.min(S.nol, profit * TAX.nol) : 0, taxable = Math.max(0, profit - nol);
  const gross = taxable * TAX.fed, credit = Math.min(S.cred + Y.rd * TAX.credit, gross * TAX.creditMax);
  const min = profit > TAX.minAt ? profit * TAX.min : 0, fed = Math.max(gross - credit, min), state = rev > 2.65e6 ? rev * TAX.state : 0;
  return { rev, costs, dep, profit, nol, taxable, gross, credit, min, topUp: Math.max(0, min - (gross - credit)), fed, state, total: fed + state } }
function closeYear() {
  const Y = S.yr, b = taxBill(Y), paid = Math.min(Math.max(0, S.money), b.total);
  S.money -= paid; S.debt += b.total - paid; S.n.tax += paid;
  S.nol = Math.max(0, S.nol - b.nol + Math.max(0, -b.profit)); S.cred += Y.rd * TAX.credit - b.credit;
  S.years.push({ y: Y.y, rev: b.rev, profit: b.profit, tax: b.total, by: Y.rev, exp: sum(Y.exp) }); if (S.years.length > 30) S.years.shift();
  S.dep.forEach(x => x.n--); for (const n in Y.cap) if (Y.cap[n] > 0) S.dep.push({ a: Y.cap[n] / n, n: n - 1 }); S.dep = S.dep.filter(x => x.n > 0);
  S.yr = newYear(yearOf(S.t)); note(`${Y.y} tax paid: $${fmt(paid)} on a ${b.profit < 0 ? 'loss' : 'profit'} of $${fmt(Math.abs(b.profit))}` + (b.total > paid ? `. $${fmt(b.total - paid)} still owed, with interest` : '')) }

// ---------- research and construction take time ----------
// ids: rap, blk, lic, tower:3 (a pad at site 3), site:3, v:tanker, u:tile, p:mobile
const siteNeeds = (k, l) => { const own = i => (S.zone[i] || 0) > 0, W = L('works');
  return [['', block() < 3 ? 'Needs Block 3' : '', W < 4 ? 'Needs Starfactory level 4' : ''], ['', W < 2 ? 'Needs Starfactory level 2' : ''], [own(1) ? '' : 'Needs Kennedy Space Center'], [block() < 3 ? 'Needs Block 3' : S.pads.length < 5 ? `Needs 5 pads, you have ${S.pads.length}` : ''], [own(2) ? '' : 'Needs SLC-37', ''], [own(3) ? '' : 'Needs Starbase, Louisiana'],
    [own(5) ? '' : 'Needs the converted oil rigs', '', ''], [!own(3) ? 'Needs Starbase, Louisiana' : S.n.fl < 300 ? `Needs 300 launches, you have ${S.n.fl}` : '', ''], [own(6) ? S.zone[6] < 2 ? 'Needs two floating platforms' : '' : 'Needs the floating spaceport', '']][k][l] || '' };
// ---------- launch sites: S.zone[i] is how many stages of site i are open ----------
export const padMax = i => S.zone[i] ? SITES[i].st[Math.min(S.zone[i], SITES[i].st.length) - 1][0] : 0;
export const padsAt = i => S.pads.filter(p => p.site == i);
export const padRoom = i => padMax(i) - padsAt(i).length - S.proj.reduce((a, p) => a + (p.id == 'tower:' + i ? p.many : 0), 0);
export const padTitle = (i, no) => SITES[i].names?.[no] || SITES[i].s + ' Pad ' + (no + 1);
export const padName = p => padTitle(p.site, p.no);
const freeNo = i => { let n = 0; const used = new Set(S.pads.filter(p => p.site == i).map(p => p.no)); while (used.has(n)) n++; return n };
export const nextSite = () => { const l = SITES.map((z, i) => i).filter(i => padRoom(i) > 0).sort((a, b) => SITES[a].x * (SITES[a].slow || 1) - SITES[b].x * (SITES[b].slow || 1)); return l.length ? l[0] : -1 };
export function tech(id) {
  const [a, k] = id.split(':');
  if (id == 'rap') { const l = L('rap') + 1, x = RAPTOR[l]; return x ? { n: x.n, d: x.d, c: x.price, t: x.days, go: () => S.up.rap = l } : null }
  if (id == 'blk') { const x = BLOCK[block() + 1]; return x ? { n: 'Block ' + (block() + 1), d: `${x.h} m tall, ${(x.bp + x.sp).toLocaleString('en-US')} t of propellant`, c: x.price, t: x.days, lock: L('rap') < x.need ? 'Needs ' + RAPTOR[x.need].n : '', go: () => S.up.blk = L('blk') + 1 } : null }
  if (id == 'lic') return S.slic ? null : { n: 'Second Starlink licence', d: 'FCC approval for ' + D.SL_CAP[1].toLocaleString('en-US') + ' satellites', c: 1e8, t: 365, lock: count('starlink') < 792 ? 'Needs 792 in orbit, half the first licence' : '', go: () => S.slic = 1 };
  if (a == 'site') { const z = SITES[k], l = S.zone[k] || 0, x = z.st[l]; return x ? { n: l ? z.n + ': ' + x[0] + ' pads' : z.n, d: x[3] + (l ? '' : '. ' + z.d), c: x[1], t: x[2], con: 1, life: 1, lock: siteNeeds(+k, l), go: () => { S.zone[k] = l + 1 } } : null }
  if (a == 'tower') { const q = k == null ? nextSite() : +k; if (q < 0 || padRoom(q) < 1) return null; const z = SITES[q], n = Math.min(z.pair || 1, padRoom(q)); return { n: n > 1 ? `${z.s}, two new pads` : padTitle(q, freeNo(q)), d: 'Tower' + (n > 1 ? 's, mounts and tank farms' : ', mount and tank farm') + ' at ' + z.n, c: towerPrice() * z.x * (n > 1 ? 1.8 : 1), t: 330 - 25 * L('works'), con: 1, life: 1, site: q, many: n, go: () => {} } }
  if (a == 'w') { const w = WORLDS[k], o = w.open; if (!o || S.open[k]) return null; const lack = o.need.find(b => !S.built[b]); return { n: w.s + ' programme', d: w.d, c: o.c * (1 - scout(k)), t: o.t, lock: noRoom(k) ? noRoom(k) : !S.own.deep ? 'Needs the Deep space ship' : lack ? `Needs the ${BASE[lack][1].toLowerCase()} on ${WORLDS[BASE[lack][0]].n}` : o.nuke && L('nuke') < o.nuke ? `Needs Nuclear transfer stage level ${o.nuke}` : miss((o.tech || []).map(x => ['u', ...x])) || (o.prop && S.w[o.prop[0]].prop < o.prop[1] ? `Needs ${o.prop[1].toLocaleString('en-US')} t of propellant stored on ${WORLDS[o.prop[0]].n}, you have ${Math.floor(S.w[o.prop[0]].prop).toLocaleString('en-US')}` : ''), go: () => S.open[k] = 1 } }
  if (a == 'v') { const x = VARIANT[k]; return S.own[k] ? null : { n: x.n, d: x.d, c: x.price, t: x.days, lock: x.need && !S.own[x.need] ? 'Needs the ' + VARIANT[x.need].n : x.blk > block() ? 'Needs Block ' + x.blk : x.base?.some(b => !S.built[b]) ? 'Needs the ' + x.base.filter(b => !S.built[b]).map(b => BASE[b][1].toLowerCase()).join(' and ') + ' on Mars' : x.catches > S.n.sc ? `Needs ${x.catches} safe ship landings, you have ${S.n.sc}` : '', go: () => S.own[k] = 1 } }
  if (a == 'p') { const x = PROD[k]; return S.prod[k] ? null : { n: x.n, d: x.d, c: x.price, t: x.days, lock: S.n.peak < x.at ? `Needs ${x.at.toLocaleString('en-US')} Starlinks in orbit` : '', go: () => { S.prod[k] = 1; if (k == 'shield') S.gov.wait = 30 } } }
  const u = UPS[k], l = L(k); if (!u || u.p[l] == null) return null;
  const con = D.BUILT.includes(k); return { n: u.n + ': ' + u.l[l].replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()), d: `${u.e}. Level ${l} of ${u.p.length}`, c: u.p[l] * 1.1, t: u.days ? u.days[l] : 150 + 70 * l, con, lock: u.blk > block() ? 'Needs Block ' + u.blk : u.built && !S.built[u.built] ? `Needs the ${BASE[u.built][1].toLowerCase()} on ${WORLDS[BASE[u.built][0]].n}` : u.after && L(u.after[0]) < u.after[1] ? `Needs ${UPS[u.after[0]].n}${UPS[u.after[0]].p.length > 1 ? ' level ' + u.after[1] : ''}` : u.also && L(u.also[0]) < u.also[1] ? `Needs ${UPS[u.also[0]].n}` : u.last && l >= (u.lastAt ?? u.p.length - 1) && u.last.some(b => !S.built[b]) ? 'Needs the ' + u.last.filter(b => !S.built[b]).map(b => BASE[b][1].toLowerCase()).join(', ') + ' on Mars' : u.dep && !L(u.dep) ? 'Needs the ' + UPS[u.dep].n : u.prod && !S.prod[u.prod] ? 'Needs ' + PROD[u.prod].n : u.own && !S.own[u.own] ? 'Needs the ' + VARIANT[u.own].n : u.mw && mw() < u.mw[l] ? `Needs ${u.mw[l].toLocaleString('en-US')} MW of AI computing, you have ${Math.floor(mw()).toLocaleString('en-US')}` : miss(u.reqs?.[l]), go: () => { S.up[k] = l + 1; if (D.FAR[k]?.lv == l + 1) send(k) } } }
// What a research level, shipyard part or big ship needs first. Each check gives [what, done yet?, how far along]
const need1 = ([a, k, n]) => a == 'u' ? [UPS[k].n + (UPS[k].p.length > 1 ? ' level ' + n : ''), L(k) >= n] : a == 'stn' ? [k + ' working space stations', liveStn() >= k, liveStn()] : a == 'dep' ? [k + ' propellant depots in orbit', S.depot.caps.length >= k, S.depot.caps.length] : a == 'fl' ? [k.toLocaleString('en-US') + ' launches flown', S.n.fl >= k, S.n.fl] : a == 'mw' ? [k.toLocaleString('en-US') + ' MW of AI computing', mw() >= k, Math.floor(mw())]
  : a == 'yard' ? [k > 1 ? k + ' open shipyards' : 'An open shipyard', yards().length >= k, yards().length] : a == 'ship' ? [n > 1 ? `${n} ${D.BIG[k].n.toLowerCase()}s` : an(D.BIG[k].n).replace(/^a/, 'A'), bigN(k) >= n, bigN(k)] : a == 'w' ? ['A base on ' + WORLDS[k].n, Object.keys(S.built).some(b => BASE[b][0] == k)] : a == 'data' ? [k + (k > 1 ? ' years' : ' year') + ' of data from the Moon collider', S.ring.data >= k, Math.floor(S.ring.data * 10) / 10] : a == 'yardat' ? ['A shipyard at ' + WORLDS[k].n, isYard(k)] : a == 'sci' ? [k.toLocaleString('en-US') + ' science gathered', S.sci.tot >= k, Math.floor(S.sci.tot)] : a == 'stnat' ? [`${n} working stations around ${WORLDS[k].n}`, stnsOf(k).filter(i => modsAt(i).length).length >= n, stnsOf(k).filter(i => modsAt(i).length).length] : a == 'full' ? ['Every site on ' + WORLDS[k].n + ' built', full(k)] : a == 'b' ? [`${BASE[k][1]} on ${WORLDS[BASE[k][0]].n}`, !!S.built[k]] : ['', true];
const liveStn = () => S.stns.filter((x, i) => modsAt(i).length).length;
// everything the next level of an upgrade needs, for the checklist. Empty if it has no list
export const reqList = k => { const u = UPS[k], q = u?.reqs?.[L(k)]; return q ? [...(u.blk ? [['Block ' + u.blk, block() >= u.blk]] : []), ...(u.own ? [['The ' + VARIANT[u.own].n, !!S.own[u.own]]] : []), ...(u.after ? [need1(['u', ...u.after])] : []), ...(u.also ? [need1(['u', ...u.also])] : []), ...q.map(need1)] : [] };
export const reqs2 = q => (q || []).map(need1), miss2 = q => miss(q);
const miss = q => { const x = (q || []).map(need1).find(x => !x[1]); return x ? 'Needs ' + x[0].replace(/^(An?) (?=open|solar|base)/, (m, a) => a.toLowerCase() + ' ') + (x[2] != null ? ', you have ' + x[2].toLocaleString('en-US') : '') : '' };
export const slots = con => con ? 1 + (L('works') >= 2) + (L('works') >= 4) : 1 + L('team');
export const quicker = () => 1 - .1 * L('simlab');      // research time left after simulated laboratories
export const running = con => S.proj.filter(p => !!p.con == !!con).length;
export const active = id => S.proj.find(p => p.id == id);
export function start(id) { if (id == 'tower') id = 'tower:' + nextSite(); const x = tech(id); if (!x || x.lock || (!x.many && active(id)) || running(x.con) >= slots(x.con) || S.money < x.c) return false;
  pay(x.con ? (x.life ? 'Launch towers' : 'Factory and pad upgrades') : 'Research', x.c); if (!x.con) S.yr.rd += x.c;
  const T = x.t * (x.con ? 1 : quicker()); S.proj.push({ id, n: x.n, t: T, T, con: x.con ? 1 : 0, many: x.many }); note(x.n + (x.con ? ': construction started' : ': research started')); return true }

// ---------- vehicles and performance ----------
// Two-stage rocket equation. Low liftoff thrust costs extra delta-v through gravity losses.
const memo = {};
export const payload = (bb, br, sb, sr, v = 'cargo') => (memo[bb + '/' + br + '/' + sb + '/' + sr + v] ??= lift(bb, br, sb, sr, v)) * (S ? 1 + .04 * L('comp') : 1);
function lift(bb, br, sb, sr, v) {
  const b = BLOCK[bb], s = BLOCK[sb], dry = s.sd + s.rs + VARIANT[v].dm + 25;    // 25 t of landing propellant
  const dv = P => {
    const up = dry + s.sp + P, m0 = b.bd + b.bp + up;
    const v1 = (RAPTOR[br].isp - 12) * G * Math.log(m0 / (m0 - b.bp * .9));   // 10% kept for the flight back
    const v2 = (RAPTOR[sr].isp + 15) * G * Math.log(up / (up - s.sp));        // sea-level and vacuum engines mixed
    return v1 + v2 - 1.5 / (33 * RAPTOR[br].tf / m0) };
  let lo = 0, hi = 400;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; dv(m) > DV ? lo = m : hi = m }
  return lo }
const DV = 8.8;
export const block = () => 2 + L('blk');
export const payOf = p => { const b = veh(p.b), s = veh(p.s); return b && s ? payload(b.blk, b.r, s.blk, s.r, s.v) : payload(block(), L('rap'), block(), L('rap'), variantFor(p.m)) };
export function price(k, v) {
  const r = RAPTOR[L('rap')].cost, works = Math.pow(.72, L('works')), e = BLOCK[block()].se;
  return (k == 'B' ? 33 * r + 30e6 * works : (e * r + 21e6 * works) * VARIANT[v].x * (docked(v) ? .7 : 1)) }
// a yard at Earth fits out ships that never come down, so only a bare hull has to be launched
export const docked = v => ['hls', 'mars', 'deep', 'depot'].includes(v) && isYard('earth');
export const veh = id => S.fleet.find(f => f.id == id);
export const rated = () => LIFE[L('life')];
export const ops = () => (1.2e6 + 9e6 * Math.pow(.62, L('gse'))) * Math.pow(.8, L('air'));      // propellant plus ground crew
export const padDays = p => 48 * (1 - .16 * L('gse')) * (p && SITES[p.site].slow || 1) * (1 - eyeUp('earth', 'mon'));      // weather and supply ships slow the sea pads
export const turn = k => (k == 'B' ? 40 : 55) * (1 - .17 * L('refb'));
export const lines = () => 2 + L('works');
export const buildDays = k => (k == 'B' ? 90 : 60) / (1 + .6 * L('works'));
export const label = f => (f.k == 'B' ? 'Booster ' : 'Ship ') + f.id % 1e5;      // ship ids start at 100,000 so they never clash with boosters

export function order(k, v) {
  const c = price(k, v); if (S.money < c) return false;
  pay('Vehicles', c); S.builds.push({ k, v, blk: block(), r: L('rap'), c, t: buildDays(k) * (docked(v) ? .7 : 1), T: buildDays(k) * (docked(v) ? .7 : 1) }); return true }
function lose(f, why) { if (!f) return; S.fleet = S.fleet.filter(x => x != f); if (S.auto.rep && !(VARIANT[f.v]?.exp)) S.want.push({ k: f.k, v: f.v }); if (why) note(why) }
export function retire(id) { const f = veh(id); if (f && f.st == 'idle') lose(f, label(f) + ' retired after ' + f.n + ' flights') }

// ---------- risk ----------
const ODDS = { asc: [.1, .003], bc: [.34, .005], ent: [.34, .003], sc: [.32, .005], land: [.25, .01] };
export function risk(m, f) {
  const [p0, floor] = ODDS[m]; let p = p0 * Math.pow(.94, S.n.fl) * Math.pow(.62, S.fix[m] || 0) + floor;
  if (m == 'land' && S.built.pad) p *= .4;
  if (m == 'ent' && f) p += Math.pow((1 - f.tl) * 1.1, 3);
  if (f && f.n >= rated()) p += .01 * (f.n - rated() + 1);
  return Math.min(.9, p) }
function fault(m) {
  const known = D.FAULTS[m], q = S.fix[m] || 0, list = q < known.length ? known : D.LATE, i = q < known.length ? q : (q + m.length) % list.length; S.fix[m] = (S.fix[m] || 0) + 1;
  S.hist.unshift({ t: S.t, m, a: list[i][0], b: list[i][1] }); S.hist.length = Math.min(S.hist.length, 12);
  return list[i][0] + '. Fix: ' + list[i][1].toLowerCase() }
export function mile(id) { if (S.ms[id]) return; const m = D.MILE.find(x => x[0] == id); S.ms[id] = S.t || .01; if (m[3]) earn('Milestones', m[3]); note('Milestone: ' + m[1] + (m[3] ? '. +$' + fmt(m[3]) : '')) }

// ---------- money ----------
export const years = () => S.t / YEAR;
// satellites that went up within days of each other are kept as one group, which keeps long games fast
function addSats(k, b) { const l = S.con4[k], a = l.at(-1); if (a && a.g == b.g && b.t - a.t < 10) { a.t = (a.t * a.n + b.t * b.n) / (a.n + b.n); a.n += b.n } else l.push(b) }
export const count = k => S.con4[k].reduce((a, b) => a + b.n, 0);
export const nsat = () => count('starlink');
export const demand = () => Math.min(6e10, 11.4e9 * Math.pow(1.12, years()));
export const satCap = k => k == 'starlink' ? D.SL_CAP[S.slic] : PROD[k].cap;
const flying = (k, not) => S.pads.reduce((a, p) => a + (p != not && p.m == k ? p.fly > 0 ? (p.step < 1 ? p.ev.n : 0) : p.load > 0 ? manifest(p).n : 0 : 0), 0);
export const room = (k, not) => satCap(k) - count(k) - flying(k, not);
export const coverage = () => Math.min(1, nsat() / 720);
export const tbps = () => S.con4.starlink.reduce((a, b) => a + b.n * b.g, 0);
// the phone market grows 4% a year and then levels off. Without a ceiling it would outgrow the whole world economy in a long game
export const phoneMarket = () => Math.min(D.PHONETOP, 6e9 * Math.pow(1.04, years() - 8)) * (1 + .4 * L('mob'));
// what each network would earn once customers have caught up with it, $ a year
export function target(k) {
  if (k == 'starlink') { const d = demand(); return d * (1 - Math.exp(-tbps() * 4e6 / d)) * (.45 + .55 * coverage()) * room9('leo') }
  const n = count('mobile'), cov = Math.max(0, Math.min(1, (n - 300) / 900));
  return phoneMarket() * cov * (.35 + .65 * n / PROD.mobile.cap) * room9('leo') }
export const aiRate = () => S.con4.ai.reduce((a, b) => a + b.n * b.g * Math.pow(.85, 5 - b.t / YEAR), 0) * 22e5 / (1 + count('ai') / aiMarket()) * room9('leo') * (aiOn() ? 1 - AIMAX().run / mw() : 1);
// satellites at which the price has halved. Demand for computing grows 10% a year from 2040, slowing to 4%
export const aiMarket = () => { const y = Math.max(0, years() - 15); return Math.min(1e6, 25000 * Math.exp(.04 * y + .9 * (1 - Math.exp(-y / 15)))) };
export const aiWorth = () => 22e5 * (1 + .25 * L('chip')) * 3.7 / (1 + count('ai') / aiMarket());      // what one earns over its life
export const FLOORS = [0, 1e9, 5e9, 2e10, 1e11];
export const reserve = () => Math.max(2e8 + overhead() / 12, FLOORS[S.floor || 0]);      // automatic AI launches never spend below this
export const mw = () => count('ai') * .12;
export const AIMAX = () => D.AIM[L('aim') - 1];
export const aiOn = () => L('aim') > 0 && mw() >= AIMAX().run;
export const aboard = () => S.crew.reduce((a, c) => a + c.n, 0), mods = k => S.mods.filter(m => m.k == k && S.stns[Math.floor(m.slot / 15)]?.w == 'earth').length;      // Earth's stations share one crew and one larder
// ---------- stations ----------
// S.stns lists every station: which world and which of its orbits. Station n owns plots n*15 to n*15+14
// modules sorted by station, kept until the list or the day changes
let mm = null, mmKey = null, mmLen = -1, mmT = -1; const NONE = [];
function modMap() { if (mmKey === S.mods && mmLen === S.mods.length && mmT === S.t) return mm; mm = []; for (const m of S.mods) { const l = mm[Math.floor(m.slot / 15)] ??= []; l.push(m); (l[m.k] ??= []).push(m) } mmKey = S.mods; mmLen = S.mods.length; mmT = S.t; return mm }
export const stnOf = slot => S.stns[Math.floor(slot / 15)], stnAt = (w, o) => S.stns.findIndex(x => x.w == w && x.o == o), stnsOf = w => S.stns.map((x, i) => i).filter(i => S.stns[i].w == w);
export const orbitOf = i => D.ORBITS[S.stns[i].w][S.stns[i].o], modsAt = (i, k) => { const c = modMap(), l = c[i] || NONE; return k ? l[k] || NONE : l };
export const stnName = i => (S.stns[i].w == 'earth' ? '' : WORLDS[S.stns[i].w].s + ', ') + orbitOf(i).n;
export const modInfo = (i, k) => { const x = D.KITS[S.stns[i].w][k], o = orbitOf(i); return { n: x[0], d: k == 'sol' ? `${x[1]} for ${o.sun + L('cond')} more modules` : x[1], c: Math.round(x[2] * o.cf / 1e7) * 1e7, inc: (x[3] || 0) * o.inc, ic: D.MODPIC[S.stns[i].w][k] || 'm_' + k } };
export const trussRuns = i => orbitOf(i).sun + L('cond');
export const power = i => 3 + trussRuns(i) * modsAt(i, 'sol').length + Math.round(4 * fed(S.stns[i].w));              // modules a station can run
const EARNS = ['lab', 'fab'], earners = w => S.mods.filter(m => EARNS.includes(m.k) && stnOf(m.slot).w == w).length;
// research and factory work around one world gets less rare as you add more of it
export const wanted = w => { const n = earners(w), f = w == 'earth' ? 16 : 6; return n > f ? (f + (n - f) * .6) / n : 1 };
export const staffAt = i => { const w = S.stns[i].w; return w == 'earth' ? staff() : manned(WORLDS[w].boss || w) * (D.KITS[w].hab ? Math.min(1, .5 + .17 * modsAt(i, 'hab').length) : 1) };
export const stnRate = i => EARNS.reduce((a, k) => a + modsAt(i, k).length * modInfo(i, k).inc, 0) * staffAt(i) * wanted(S.stns[i].w) * Math.min(1, power(i) / Math.max(1, modsAt(i).length - modsAt(i, 'sol').length));
export const staff = () => { const j = mods('lab') + mods('fab'); return j ? starved('st') ? .1 : .25 + .75 * Math.min(1, aboard() / (2 * j)) : 0 };
export const stationRate = w => S.stns.reduce((a, x, i) => a + (!w || x.w == w ? stnRate(i) : 0), 0);
export const falcon = () => { const { start, turn, fade } = D.FALCON; return years() < 26 ? start * Math.pow(fade, Math.max(0, years() - turn)) : 0 };      // customers drift to Starship, and it retires in 2051
export const incomes = () => ({ 'Falcon 9': falcon(), Starlink: S.run.starlink, 'Starlink Mobile': S.run.mobile, Starshield: count('shield') * 6e5, 'AI compute': aiRate(), Station: stationRate(), 'Moon and Mars': ['moon', 'mars', 'phobos', 'deimos'].reduce((a, w) => a + baseRate(w), 0), 'Satellites elsewhere': Object.keys(WORLDS).reduce((a, w) => a + satsRate(w), 0), 'Deep space science': farRate(), 'Ships built in orbit': bigRate(), 'Power from the Sun': sunRate(), 'Outer solar system': Object.keys(WORLDS).filter(w => !['moon', 'mars', 'phobos', 'deimos', 'venus', 'mercury'].includes(w)).reduce((a, w) => a + baseRate(w), 0), 'Inner planets': baseRate('venus') + baseRate('mercury'), 'Physics grants': 4e9 * L('phys'), 'Science missions': sciInc(), 'Asteroid mining': rigRate(), 'Orbital cleanup': cleanRate() });
export const baseRate = w => (1 + D.SUN.boost * fed(w)) * (1 + eyeUp(w, 'mon')) * baseRate0(w);
const baseRate0 = w => (AT[w] || NONE).reduce((a, k) => a + (S.built[k] && !worn(k) ? BASE[k][6] : 0), 0) * manned(WORLDS[w].boss || w) + outs(w) * WORLDS[w].out.inc * manned(WORLDS[w].boss || w);
// ---------- craft leaving the solar system ----------
// S.far[k] is the day craft k left, and how many of its stops it has made
function send(k) { S.far[k] = { t0: S.t, n: 0 }; note(D.FAR[k].n + ' is on its way out of the solar system'); if (k == 'ark') mile('arkgo') }
export const farList = () => Object.keys(D.FAR).filter(k => S.far[k]).map(k => { const q = D.FAR[k], y = (S.t - S.far[k].t0) / YEAR, i = S.far[k].n, next = q.stops[i], from = i ? q.stops[i - 1][0] : 0; return { k, q, y, au: Math.min(q.end || 1e99, q.v * y), next, left: next ? next[0] - y : 0, part: next ? (y - from) / (next[0] - from) : 1, inc: q.inc[next ? 0 : 1] } });
const farRate = () => Object.keys(S.far).reduce((a, k) => a + D.FAR[k].inc[D.FAR[k].stops[S.far[k].n] ? 0 : 1], 0);
function farOut() { for (const k in S.far) { const f = S.far[k], s = D.FAR[k].stops[f.n]; if (s && (S.t - f.t0) / YEAR >= s[0]) { f.n++; note(`${D.FAR[k].n}: ${s[2]}`); mile(s[1]) } } }
// ---------- sites and satellites at other worlds ----------
const key0 = w => WORLDS[w].shop || AT[w].at(-1);      // the building that lets a world spread to more sites
const outs = w => Object.keys(S.out[w]).filter(i => i > 0 && S.out[w][i].o).length;
export const hasOut = (w, i) => i ? !!S.out[w][i]?.o : !!S.built[key0(w)], hasTower = (w, i) => !!S.out[w][i]?.t;
const cnt = (w, f) => WORLDS[w].sites.filter((x, i) => f(w, i)).length;
export const bases = w => cnt(w, hasOut), towers = w => cnt(w, hasTower), full = w => bases(w) + towers(w) >= 2 * outN(w);
// ---- how many sites can be kept supplied. Anything built before a limit was reached stays
const begun = (w, i) => hasOut(w, i) || hasTower(w, i) || !!S.out[w][i]?.job || !i && (AT[w].some(k => S.built[k]) || S.sites.some(s => BASE[s.k][0] == w));
export const inUse = w => cnt(w, begun);
export const sysName = w => D.SYSROOM[WORLDS[w].s] ? WORLDS[w].s : D.SYSROOM[WORLDS[w].of] ? WORLDS[w].of : '';
// Uranus and Neptune start with room for three sites each. Every four Deep freighters can keep one more supplied in each system
export const sysRoom = w => D.SYSROOM[sysName(w)] + Math.floor(bigN('frt') / D.PERSITE), sysUsed = w => SYSW[sysName(w)].reduce((a, k) => a + inUse(k), 0);
// how many freighters it takes before one more site fits
export const frtFor = w => Math.max(0, (sysUsed(w) + 1 - D.SYSROOM[sysName(w)]) * D.PERSITE);
const SYSW = Object.fromEntries(Object.keys(D.SYSROOM).map(n => [n, Object.keys(WORLDS).filter(w => sysName(w) == n)]));
export const sysLeft = w => sysName(w) ? Math.max(0, sysRoom(w) - sysUsed(w)) : 99;
export const outN = w => { const n = inUse(w); return Math.max(1, Math.min(WORLDS[w].sites.length, Math.max(n, WORLDS[w].room || 99), n + sysLeft(w))) };
// closing an outpost frees its place for a site somewhere else in the same system
export const tight = w => !!(WORLDS[w].room || sysName(w));
export function closeOut(w, i) { const o = S.out[w][i]; if (!i || !o?.o || o.job) return false; delete S.out[w][i]; note(`${WORLDS[w].sites[i][0]}: site closed`); return true }
export const noRoom = (w, i = 0) => begun(w, i) ? '' : inUse(w) >= (WORLDS[w].room || 99) ? `Only ${WORLDS[w].room} sites here can be supplied` : sysLeft(w) < 1 ? `Needs ${frtFor(w)} Deep freighters, you have ${bigN('frt')}` : '';
export const canSettle = Object.keys(WORLDS).length;
// which site a ship uses. Flights share out between every site that has a base, and the first landings go to the main one
export const landsAt = (w, id) => { const l = WORLDS[w].sites.map((x, i) => i).filter(i => hasOut(w, i)); return l.length ? l[id % l.length] : 0 };
// days a landing and a take-off are shown for. The Moon is only days away, so there they take a share of the trip
export const RISE = 9, LAND = 9, SATUP = 20, rise = x => Math.min(RISE, x.T * .45), touch = x => Math.min(LAND, x.T * .45);
export const traffic = (w, i) => S.trans.filter(x => x.w == w && landsAt(w, x.id) == i);
export const parked = (w, i) => S.w[w].ships.filter(id => landsAt(w, id) == i);
const nextTower = (w, i) => { const n = WORLDS[w].sites.length; for (let k = 1; k <= n; k++) if (hasTower(w, (i + k) % n)) return (i + k) % n; return 0 };
export const outJobs = w => Object.values(S.out[w]).filter(o => o.job).length;
export const outLock = (w, i, k) => !worldOpen(w) ? 'Not reached yet' : (k == 'o' ? hasOut(w, i) : hasTower(w, i)) ? 'Built' : S.out[w][i]?.job ? 'Under way' : !hasOut(w, i) && i && k == 't' ? 'Build the outpost first' : noRoom(w, i) ? noRoom(w, i) : !hasOut(w, 0) ? `Build the ${BASE[key0(w)][1].toLowerCase()} at the main base first` : outJobs(w) > 1 ? 'Two sites are already being worked on here' : '';
export const outPrice = (w, k) => WORLDS[w].out.c[k == 'o' ? 0 : 1] * (1 - eyeUp(w, 'map')) * (1 - scout(w) / 2);
export function buildOut(w, i, k) { const c = outPrice(w, k); if (outLock(w, i, k) || S.money < c) return false; pay('Bases', c, 15); const T = WORLDS[w].out.t[k == 'o' ? 0 : 1]; (S.out[w][i] ??= {}).job = { k, t: T, T }; note(WORLDS[w].sites[i][0] + `: ${(k == 'o' ? D.OUTN(w) : D.TOWN(w)).toLowerCase()} started`); return true }
export const satN = (w, k) => (S.osat[w][k] || []).reduce((a, b) => a + b.n, 0), satMax = (w, k) => WORLDS[w].sats[k].max;
export const satsRate = w => Object.keys(WORLDS[w].sats).reduce((a, k) => a + satN(w, k) * WORLDS[w].sats[k].inc, 0) * (1 + .25 * L('laser')) * room9(w);
export const satFuel = w => WORLDS[w].cap ? w : WORLDS[w].boss;      // robot worlds are fuelled by the crewed base next door
export const satProp = w => WORLDS[w].sat.prop * (1 - .15 * L('sail'));
export const satWhy = w => { const f = satFuel(w), n = satProp(w) + keepBack(f) + propCap(f) * .15; return S.w[f].prop < n ? `Waiting for propellant. ${WORLDS[f].n[0].toUpperCase() + WORLDS[f].n.slice(1)} has ${Math.floor(S.w[f].prop)} t and keeps ${Math.round(n - satProp(w))} t for ships` : '' };
// ---------- shipyards and the ships built in them ----------
// S.yards[w]: parts it has (core, slip, crane, forge), st: tonnes of parts in store, job: the part being added, hulls: ships on the slips, dry: out of spares
// Parts come up from Earth on Starship, or from the base below at other worlds
export const isYard = w => !!S.yards[w]?.core, yards = () => Object.keys(S.yards).filter(isYard), slipsOf = w => S.yards[w].core + (S.yards[w].slip || 0);
export const bigN = k => S.big.reduce((a, b) => a + (b.k == k), 0), bigDue = k => bigN(k) + yards().reduce((a, w) => a + S.yards[w].hulls.filter(h => h.k == k && !h.swap).length + (S.yards[w].q || []).filter(x => x == k).length, 0);
// every big ship has a number of its own. Ships from before numbers existed get theirs the first time they are listed
const nextNo = k => { S.bno ??= {}; return S.bno[k] = (S.bno[k] || 0) + 1 };
export const bigShips = k => { const l = S.big.filter(b => b.k == k).sort((a, b) => a.t - b.t); for (const b of l) b.no ??= nextNo(k); return l };
// where a big ship works, from the places that really have work for it. Numbers share the routes out evenly
export const bigRoute = b => { const nm = w => w == 'earth' ? 'Earth' : WORLDS[w].s, pick = (l, n) => l[n % l.length], base = w => hasOut(w, 0), far = Object.keys(WORLDS).filter(w => WORLDS[w].ship == 'deep' && base(w));
  if (b.k == 'tank') return 'Earth orbit'; if (b.k == 'tend') return 'Close to the Sun';
  if (b.k == 'haul') { const from = [...Object.keys(D.FIELDS).filter(rigN).map(f => [D.FIELDS[f].s, '']), ...['ceres', 'vesta', 'mars', 'moon', 'callisto', 'titan'].filter(base).map(w => [nm(w), w])], to = ['earth', ...yards().filter(w => w != 'earth')], [n, w] = from.length ? pick(from, b.no) : ['Ceres', 'ceres'], l = to.filter(x => x != w); return `${n} to ${nm(pick(l, b.no >> 1))}` }
  if (b.k == 'liner') { const l = Object.keys(WORLDS).filter(w => w != 'moon' && people(w)); return 'Earth to ' + (l.length ? nm(pick(l, b.no)) : 'Mars') }
  return 'Earth to ' + (far.length ? nm(pick(far, b.no)) : 'Ceres') };
// ---------- how much of the game is done ----------
// Six equal parts, each from 0 to 1. Only things that can really be reached are counted
const share = (a, b) => b ? Math.min(1, a / b) : 0, seen5 = w => probeKinds(w).filter(k => seen(w, k)).length;
export const progParts = () => { const free = Object.keys(WORLDS), roomN = w => Math.min(WORLDS[w].sites.length, WORLDS[w].room || 99), done = w => bases(w) + towers(w), targets = [...Object.keys(WORLDS).filter(w => w != 'moon'), ...Object.keys(D.SMALL)], tel = Object.keys(D.CRAFT).filter(k => D.CRAFT[k].g == 'tel'), avg = l => l.reduce((a, b) => a + b, 0) / l.length;
  const ups = Object.keys(D.UPS), res = ups.reduce((a, k) => a + Math.min(L(k), D.UPS[k].p.length), 0) + L('rap') + L('blk') + (S.slic ? 1 : 0) + Object.keys(VARIANT).filter(k => S.own[k]).length + Object.keys(PROD).filter(k => S.prod[k]).length, all = ups.reduce((a, k) => a + D.UPS[k].p.length, 0) + RAPTOR.length - 1 + Object.keys(BLOCK).filter(k => k > 2).length + 1 + Object.keys(VARIANT).length + Object.keys(PROD).length;
  return [['t_rd', 'Research', share(res, all)], ['flag', 'Worlds settled', share(settled(), canSettle)], ['tower', 'Bases and launch sites', share(SITES.reduce((a, z, i) => a + Math.min(z.st.length, S.zone[i] || 0), 0) + free.reduce((a, w) => a + Math.min(2 * roomN(w), done(w)), 0), SITES.reduce((a, z) => a + z.st.length, 0) + free.reduce((a, w) => a + 2 * roomN(w), 0))],
    ['sci', 'Exploration', (share(targets.reduce((a, w) => a + seen5(w), 0), targets.reduce((a, w) => a + probeKinds(w).length, 0)) + share(tel.filter(k => craftN(k)).length, tel.length)) / 2], ['yard', 'Great projects', avg([share(yards().length, Object.keys(D.YARD).length), share(S.ring.n, D.RING.stages.length), share(collN(), D.SUN.max[3]), share(Object.keys(D.NET).filter(w => cover(w)).length, Object.keys(D.NET).length), share(L('ark'), 3)])], ['cup', 'Milestones', share(D.MILE.filter(m => S.ms[m[0]]).length, D.MILE.length)]] };
export const finished = () => Math.floor(progParts().reduce((a, q) => a + q[2], 0) / 6 * 1000) / 10;
export const settled = () => Object.keys(WORLDS).filter(w => hasOut(w, 0)).length, bigMax = k => D.BIG[k].max + Math.floor((D.BIG[k].per || 0) * Math.min(21, settled())) + (k == 'haul' ? Math.floor(allRigs() / 2) : 0);      // more worlds, more work for ships
export const bigInc = k => { const n = Math.min(bigN(k), bigMax(k)), q = D.BIG[k], f = q.full ? q.full + (k == 'haul' ? Math.floor(allRigs() / 2) : 0) : 1e9; return q.inc * (k == 'haul' ? 1 + .04 * craftN('pros') : 1) * (Math.min(n, f) + .5 * Math.max(0, n - f)) }, bigRate = () => Object.keys(D.BIG).reduce((a, k) => a + bigInc(k), 0);
// each extra ship helps a little less than the one before
export const linerCut = () => .6 * (1 - .8 ** bigN('liner')), clipCut = () => .35 * (1 - .84 ** bigN('clip')), frtCut = () => .5 * (1 - .88 ** bigN('frt'));
const an = n => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n.toLowerCase();
const LEAD = 800;      // days before a big ship retires that its replacement is started
export const QMAX = 12, queued2 = w => S.yards[w]?.q || [];
// order a ship: it starts now if a bay is free, or joins the queue. A queued ship is paid for when work begins
export const orderWhy = (w, k) => !isYard(w) ? 'Build the dock frame first' : miss(D.BIG[k].reqs) || (bigDue(k) >= bigMax(k) ? `You have or have ordered ${bigMax(k)}, as many as there is work for. Settling more worlds makes room` : S.yards[w].hulls.length >= slipsOf(w) && queued2(w).length >= QMAX ? 'The queue is full' : '');
export function orderBig(w, k) { if (orderWhy(w, k)) return ''; if (S.yards[w].hulls.length < slipsOf(w) && !queued2(w).length) return layHull(w, k) ? 'laid' : ''; (S.yards[w].q ??= []).push(k); return 'queued' }
export const yardLock = w => { const q = D.YARD[w]; return L('yard') < q.lv ? 'Needs Orbital shipyards level ' + q.lv : w == 'earth' ? '' : !worldOpen(w) ? 'Not reached yet' : !hasOut(w, 0) ? `Build the ${BASE[key0(w)][1].toLowerCase()} at the main base first` : towers(w) < 2 ? 'Build two launch towers here first' : '' };
export const partPrice = (w, k) => D.YPART[k][2] * D.YARD[w].c, partHas = (w, k) => S.yards[w]?.[k] || 0;
export const partWhy = (w, k) => yardLock(w) || (S.yards[w]?.job ? 'Another part is being built' : k != 'core' && !isYard(w) ? 'Build the dock frame first' : partHas(w, k) >= D.YPART[k][5] ? 'Built' : k == 'forge' ? miss([['u', 'ore', 1]]) : '');
export function buildPart(w, k) { const c = partPrice(w, k), [n, , , m, t] = D.YPART[k]; if (partWhy(w, k) || S.money < c) return false; pay('Shipyards', c, 15); const y = S.yards[w] ??= { st: 0, hulls: [], dry: 0 }; y.job = { k, need: m, got: 0, t: t * D.YARD[w].t, T: t * D.YARD[w].t }; note(`${yardName(w)}: ${n.toLowerCase()} started`); return true }
export const yardName = w => (w == 'earth' ? 'Earth' : WORLDS[w].s) + ' shipyard';
export const hullPrice = (w, k) => D.BIG[k].c * D.YARD[w].hull * (1 - .08 * L('aman')) * (1 - .01 * rigN('inner')), hullTons = (w, k) => D.BIG[k].m * (1 - .2 * L('ore')) * (partHas(w, 'forge') ? .7 : 1), hullDays = (w, k) => D.BIG[k].t * D.YARD[w].t / (1 + .25 * partHas(w, 'crane'));
export const hullWhy = (w, k, swap) => !isYard(w) ? 'Build the dock frame first' : miss(D.BIG[k].reqs) || (!swap && bigDue(k) >= bigMax(k) ? `You have ${bigMax(k)}, as many as there is work for` : S.yards[w].hulls.length >= slipsOf(w) ? 'Every ship bay is in use' : '');
export function layHull(w, k, swap) { const c = hullPrice(w, k); if (hullWhy(w, k, swap) || S.money < c) return false; pay('Shipyards', c, 15); const T = hullDays(w, k); S.yards[w].hulls.push({ id: ++S.ids, k, need: hullTons(w, k), got: 0, t: T, T, ...(swap && { swap: 1 }) }); note(`${yardName(w)}: work on ${an(D.BIG[k].n)} has begun`); return true }
const SPARES = 60;      // tonnes a year each yard uses up
export const yardShort = w => { const y = S.yards[w]; return Math.max(0, 30 + [y.job, ...y.hulls].reduce((a, j) => a + (j ? j.need - j.got : 0), 0) - y.st) };
export const liftRate = w => 1.5 * (1 + towers(w));      // tonnes a day the towers of another world can send up
function yardWork(d) {
  for (const w in S.yards) { const y = S.yards[w], short = yardShort(w);
    if (short > 0) { if (w == 'earth') { const on = S.orders.filter(o => o.type == 'part').length; if (on < Math.min(6, Math.ceil(short / 100))) order2({ type: 'part', to: 'yard' }) } else { const f = satFuel(w), per = WORLDS[w].sat.prop / 100, q = Math.min(short, liftRate(w) * d, Math.max(0, S.w[f].prop - keepBack(f)) / per); S.w[f].prop -= q * per; y.st += q } }
    if (y.core) { y.st = Math.max(0, y.st - SPARES / YEAR * d); if (y.st > 5) y.dry = 0; else if (!y.dry && y.st <= 0) { y.dry = 1; note(yardName(w) + ' has run out of spare parts. Work has slowed down') } }
    for (const j of [y.job, ...y.hulls]) { if (!j) continue; if (j.got < j.need) { const q = Math.min(j.need - j.got, Math.max(0, y.st - (y.core ? 12 : 0))); j.got += q; y.st -= q }
      const cap = j.T * (1 - j.got / j.need); if (j.t > cap) j.t = Math.max(cap, j.t - d * (y.dry ? .25 : 1)) }      // work can only get as far as the parts that have arrived
    if (y.job?.t <= 0) { const k = y.job.k; y[k] = (y[k] || 0) + 1; y.job = null; note(`${yardName(w)}: ${D.YPART[k][0].toLowerCase()} finished`); if (k == 'core') mile('yard') }
    for (const h of y.hulls.filter(h => h.t <= 0)) { S.big.push({ k: h.k, t: D.BIG[h.k].life * YEAR, w, no: nextNo(h.k) }); note(`${D.BIG[h.k].n} finished at the ${yardName(w)}`); mile('bigship') }
    y.hulls = y.hulls.filter(h => h.t > 0); while (y.q?.length && y.core && y.hulls.length < slipsOf(w)) { const k = y.q[0]; if (S.money < hullPrice(w, k) || miss(D.BIG[k].reqs)) break; y.q.shift(); if (!layHull(w, k)) break } }
  for (const b of S.big) if ((b.t -= d) <= 0) note(`${an(D.BIG[b.k].n).replace(/^a/, 'A')} has reached the end of its life`); S.big = S.big.filter(b => b.t > 0);
  if (S.auto.big && !works('wship')) for (const k in D.BIG) { const old = S.big.filter(b => b.k == k && b.t < LEAD).length, on = yards().reduce((a, w) => a + S.yards[w].hulls.filter(h => h.k == k && h.swap).length, 0); if (old > on) { const w = yards().filter(w => !hullWhy(w, k, 1)).sort((a, b) => hullPrice(a, k) - hullPrice(b, k))[0]; if (w && S.money > hullPrice(w, k) * 2) layHull(w, k, 1) } }
  if (S.depot.prop > depotCap()) S.depot.prop = depotCap() }

// ---------- the collider ring round the Moon ----------
// S.ring.n: stages finished. st: tonnes of parts in store. data: years of collisions recorded. dry: out of spare parts
export const ringDone = () => S.ring.n >= D.RING.stages.length, ringUp = () => ringDone() && !!S.ring.on && !S.ring.dry, ringPace = () => fed('moon') >= .5 ? 1 : .5;
export const ringWhy = () => !L('ring') ? 'Needs the Moon collider design from R&D' : !isYard('moon') ? 'Needs the Moon shipyard' : S.ring.job ? 'A stage is already being built' : ringDone() ? 'Finished' : '';
export const ringPrice = () => D.RING.c[Math.min(S.ring.n, 9)];
export function buildRing() { const c = ringPrice(); if (ringWhy() || S.money < c) return false; pay('Moon collider', c, 15); S.ring.job = { need: D.RING.m, got: 0, t: D.RING.t, T: D.RING.t }; note(`Moon collider: ${D.RING.stages[S.ring.n].toLowerCase()} started`); return true }
export const ringLift = () => WORLDS.moon.sat.prop / 100 * (on('rail') ? .4 : 1);      // tonnes of propellant to send up a tonne of parts. The mass driver throws most of them for free
function ringWork(d) { const r = S.ring; if (!r.job && !r.n) return; const j = r.job, short = Math.max(0, (ringDone() ? 60 : 0) + (j ? j.need - j.got : 0) - r.st);
  if (short > 0) { const per = ringLift(), q = Math.min(short, liftRate('moon') * d, Math.max(0, S.w.moon.prop - keepBack('moon')) / per); S.w.moon.prop -= q * per; r.st += q }
  if (j) { const q = Math.min(j.need - j.got, r.st); j.got += q; r.st -= q; const cap = j.T * (1 - j.got / j.need); if (j.t > cap) j.t = Math.max(cap, j.t - d); if (j.t <= 0) { note(`Moon collider: ${D.RING.stages[r.n].toLowerCase()} finished`); r.n++; r.job = null; if (ringDone()) { r.st = Math.max(r.st, 60); mile('ringup') } } }
  if (ringDone() && r.on) { r.st = Math.max(0, r.st - D.RING.spare / YEAR * d); if (r.st > 5) r.dry = 0; else if (!r.dry && r.st <= 0) { r.dry = 1; note('The Moon collider has run out of spare magnets and stopped. The Moon base needs more propellant to send them up') } if (!r.dry) { r.data += d / YEAR * ringPace(); mile('ring1') } } }
// ---------- science: telescopes, probes, observers and the craft that help them ----------
// S.sci.jobs: everything that is not at work yet. g: c craft, p probe, e observer set. ph: make, fly (waiting for launches), wait (for propellant or a window), go, back.
// on[k]: days left on each working craft. pr: probes at work. eye[w][k]: days left on a set of observers. seen[w][k]: how many of each probe got there
export const sciJob = id => S.sci.jobs.find(j => j.id == id);
export const targ = w => D.SMALL[w] || (q => { if (!q) return; const p = q.gas ? q.s : q.of; return { n: q.s, z: p == 'Uranus' || p == 'Neptune' || p == 'Pluto' || w == 'pluto' ? 2 : p == 'Jupiter' || p == 'Saturn' ? 1 : 0, T: D.REACH[w] || D.REACH[p] || 100, ic: 'w_' + w, d: q.d, gas: q.gas, hot: p == 'Jupiter' && w != 'callisto' } })(WORLDS[w]);      // p: the planet it circles
const PNAME = { fly: 'flyby probe', orb: 'orbiter', imp: 'impactor', lan: 'lander', sam: 'sample return' };
export const sciName = j => !j ? 'Science payload' : j.g == 'p' ? `${targ(j.w).n} ${PNAME[j.k]}` : j.g == 'e' ? `${eyeInfo(j.w, j.k).n}${j.w == 'earth' ? '' : ' for ' + WORLDS[j.w].n}` : D.CRAFT[j.k].n + (j.w ? ' for ' + placeName(j.w).replace(/^(The|Low|High)/, c => c.toLowerCase()) : '');
const ckey = (k, w) => w ? k + ':' + w : k;
// w for a craft can be a world, an asteroid field or a meteor stream. A mining rig costs and makes something different in each field
export const placeName = w => (D.ZONES[w] || D.FIELDS[w] || D.STREAMS[w] || WORLDS[w]).n;
const mass = k => !!D.CRAFT[k]?.mass, far9 = w => WORLDS[w] ? [1, 1.6, 2.6][targ(w).z] : 1;
export const craftOf = (k, w) => { const q = D.CRAFT[k], f = k == 'rig' && D.FIELDS[w]?.rig; return f ? { ...q, ...f, up: ['mining', f.lv], max: D.FIELDS[w].max } : q.mass && WORLDS[w] ? { ...q, c: q.c * far9(w), m: 0, prop: 0, at: 'Built and launched at the base there', max: q.max / 2 } : q };
export const craftN = (k, w) => S.sci.on[ckey(k, w)]?.length || 0, craftJobs = (k, w) => S.sci.jobs.filter(j => j.g == 'c' && j.k == k && (j.w || '') == (w || '')), craftMax = (k, w) => { const q = craftOf(k, w); return q.more && L(q.up[0]) > 1 ? q.more : q.max };
// the numbers the player sees before buying: launches, price, propellant
const perFlight = () => Math.max(20, payload(block(), L('rap'), block(), L('rap'), 'cargo') * .9), loads = m => m ? Math.max(1, Math.ceil(m / perFlight())) : 0;
export const craftInfo = (k, w) => { const q = craftOf(k, w); return { ...q, fl: loads(q.m), life: q.life * (1 + (q.zone || q.per ? .2 * L('rad') : .15 * L('serv'))) } };
const LAB = 12, labFree = () => LAB - S.sci.jobs.filter(j => j.ph == 'make' && j.g != 'e' && !mass(j.k)).length, busyLab = () => labFree() < 1 ? 'Twelve science craft are already being built' : '';
const fuelWhy = p => !p ? '' : !S.depot.caps.length ? 'Put a depot in orbit first' : depotCap() < p * 1.03 ? `Needs depots that hold ${p.toLocaleString('en-US')} t` : '';
const goDays = (k, w) => mass(k) && WORLDS[w] ? 30 : w && WORLDS[w] ? trip(w) + 60 : craftOf(k, w).go;
export const craftLead = (k, w) => craftOf(k, w).t + goDays(k, w) + 200, craftFresh = (k, w) => (S.sci.on[ckey(k, w)] || []).filter(t => t > craftLead(k, w)).length;      // ones that will still be working when a new one could take over
export const craftWhy = (k, w) => { const q = craftOf(k, w); return miss([['u', ...q.up], ...(q.b ? [['b', q.b]] : [])]) || (k == 'rig' && !surveyed(w) ? 'Send a probe there first' : '') || (q.moon && !on('shop') ? 'Needs the regolith workshop on the Moon' : '') || (WORLDS[w] && !(worldOpen(w) && towers(w)) ? 'Needs a launch tower there' : '') || (craftFresh(k, w) + craftJobs(k, w).length >= craftMax(k, w) ? craftMax(k, w) > 1 ? 'You have all there is room for' : craftFresh(k, w) ? 'Working' : 'Under way' : '') || (q.mass ? '' : busyLab()) || fuelWhy(q.prop) };
export function buyCraft(k, w) { const q = craftOf(k, w); if (craftWhy(k, w) || S.money < q.c) return false; pay('Science missions', q.c); S.sci.jobs.push({ id: ++S.ids, g: 'c', k, w, ph: 'make', t: q.t, T: q.t, m: q.m, prop: q.prop, c: q.c, fl: 0, of: 1 }); if (!q.mass) note(sciName(S.sci.jobs.at(-1)) + ': construction started'); return true }
// ---- asteroid fields and meteor streams
export const surveyed = w => !!D.FIELDS[w]?.scout.some(k => Object.values(S.sci.seen[k] || {}).some(Boolean));
export const rigN = w => craftN('rig', w), allRigs = () => Object.keys(D.FIELDS).reduce((a, w) => a + rigN(w), 0);
const glut = n => 1 - Math.pow(.92, n);      // Earth only wants so much platinum, so each rig earns a bit less than the last
export const rigInc = (w, n = rigN(w)) => { const q = D.FIELDS[w].rig; return !q ? 0 : q.market ? q.market * glut(n) : q.inc * n };
export const rigRate = () => Object.keys(D.FIELDS).reduce((a, w) => a + rigInc(w), 0);
export const RIGFUEL = { nea: 1.5, outer: 2.5, tro: 4 };      // tonnes of propellant a day from each rig
function rigWork(d) { const n = rigN('nea') * RIGFUEL.nea * d; if (n && S.depot.caps.length) S.depot.prop = Math.max(S.depot.prop, Math.min(depotCap(), S.depot.prop + n));
  for (const [f, w] of [['outer', 'ceres'], ['tro', 'callisto']]) { const m = rigN(f) * RIGFUEL[f] * d; if (m) S.w[w].prop = Math.max(S.w[w].prop, Math.min(propCap(w), S.w[w].prop + m)) } }
// days until a stream is at its best. Just after a peak this starts again from a year
export const peakIn = (k, t = S.t) => { const d = new Date(D.EPOCH + t * 864e5), [m, x] = D.STREAMS[k].peak, y = d.getUTCFullYear(), a = (Date.UTC(y, m - 1, x + 1) - D.EPOCH) / 864e5 - t; return a > 0 ? a : (Date.UTC(y + 1, m - 1, x + 1) - D.EPOCH) / 864e5 - t };
export const shower = (t, days) => Object.keys(D.STREAMS).find(k => { const a = peakIn(k, t); return a < days + 1 || a > 365 - days });
const yearNow = (t = S.t) => 2025 + t / YEAR;
export const stormy = (k, t = S.t) => { const q = D.STREAMS[k]; if (!q.storm) return false; const a = ((yearNow(t) - q.peri) % q.storm + q.storm) % q.storm; return a < 1.6 };
export const perHour = (k, t = S.t) => D.STREAMS[k].zhr * (stormy(k, t) ? 60 : 1), watchSci = (k, t = S.t) => Math.round((6 + D.STREAMS[k].zhr / 10) * (stormy(k, t) ? 8 : 1) * sciUp());
function showers(d) { for (const k in D.STREAMS) { if (!craftN('met', k) || peakIn(k, S.t) < 364 || peakIn(k, S.t - d) > 300) continue; const n = watchSci(k); learn(n); mile('peak1'); note(`${D.STREAMS[k].n} have peaked${stormy(k) ? ', with a meteor storm' : ''}. Your Meteor watch filmed them. +${n} science`) } }
const PZ = [1, 1.5, 2.3], PF = [1, 1.4, 1.9];
export const probeInfo = (w, k) => { const q = D.PROBE[k], t = targ(w), z = t.z, T = Math.round(t.T * q.time * (L('probe') >= 4 ? .6 : 1)); return { ...q, c: q.c * PZ[z], prop: Math.round(q.prop * PF[z]), T, fl: loads(q.m), hit: sciHit(w, k), sci: q.sci * [1, 1.6, 2.6][z] * sciUp() * link(z), life: q.life * (1 + .2 * L('rad')) } };
export const probeKinds = w => Object.keys(D.PROBE).filter(k => !(targ(w).gas && ['imp', 'lan', 'sam'].includes(k)));
export const probesAt = (w, k) => S.sci.pr.filter(p => p.w == w && (!k || p.k == k)), probeJobs = (w, k) => S.sci.jobs.filter(j => j.g == 'p' && j.w == w && (!k || j.k == k)), seen = (w, k) => S.sci.seen[w]?.[k] || 0;
export const probeWhy = (w, k) => { const q = D.PROBE[k], t = targ(w), stay = k != 'fly' && k != 'imp'; return miss([['u', ...q.up], ...(k == 'sam' && !t.easy ? [['u', 'samp', 2]] : []), ...(t.lv ? [['u', 'probe', t.lv]] : []), ...(t.z ? [['u', 'rtg', t.z > 1 && stay ? 2 : 1]] : []), ...(t.hot && stay ? [['u', 'rad', 1]] : [])])
  || (t.z > 1 && stay && !craftN('r_ice') && w != 'vis' ? 'Needs a working Far relay' : t.z == 1 && (k == 'lan' || k == 'sam') && !craftN('r_gas') ? 'Needs a working Giant planet relay' : '') || (probeJobs(w, k).length ? 'Under way' : probesAt(w, k).length ? 'Working there' : t.one && seen(w, k) ? 'It has moved on' : '') || busyLab() || fuelWhy(Math.round(q.prop * PF[t.z])) };
export function buyProbe(w, k) { const x = probeInfo(w, k); if (probeWhy(w, k) || S.money < x.c) return false; pay('Science missions', x.c); S.sci.jobs.push({ id: ++S.ids, g: 'p', k, w, ph: 'make', t: x.t, T: x.t, m: x.m, prop: x.prop, c: x.c, fl: 0, of: 1 }); note(sciName(S.sci.jobs.at(-1)) + ': construction started'); return true }
// probes nobody has sent yet, cheapest first, as many as there is room to build
export const probesDue = () => { const n = labFree(); return n < 1 ? [] : [...Object.keys(WORLDS).filter(w => w != 'moon'), ...Object.keys(D.SMALL)].flatMap(w => probeKinds(w).filter(k => !seen(w, k) && !probeWhy(w, k)).map(k => [w, k, probeInfo(w, k).c])).sort((a, b) => a[2] - b[2]).slice(0, n) };
export const lostOdds = () => .02 + .12 * Math.pow(.88, S.sci.n);      // probes that go silent. Practice brings it down
// what is known about a world makes its programme cheaper, and helps builders half as much
export const scout = w => { const q = S.sci.seen[w]; return q ? Object.keys(q).reduce((a, k) => a + (q[k] ? D.PROBE[k].cut : 0), 0) : 0 };
// ---- observers
export const eyeInfo = (w, k) => { const e = w == 'earth', q = (e ? D.HOMEEYES : D.EYES)[k]; return { ...q, c: (e ? D.EYE.home : WORLDS[w].out.c[0] * D.EYE.share) * satMade(), sci: D.EYE.sci * (e ? 1 : [1, 1.6, 2.6][targ(w).z] * link(targ(w).z)) * sciUp(), life: D.EYE.life * (1 + (e ? .15 * L('serv') : .2 * L('rad'))), v: (q.v || 0) * (1 + .25 * L('inst')) } };
export const eyeLeft = (w, k) => S.sci.eye[w]?.[k] || 0, eyeJob = (w, k) => S.sci.jobs.find(j => j.g == 'e' && j.w == w && j.k == k), eyeUp = (w, k) => eyeLeft(w, k) > 0 ? (w == 'earth' ? D.HOMEEYES : D.EYES)[k].v * (1 + .25 * L('inst')) : 0;
const safer = w => eyeLeft(w, 'map') > 0 ? .75 : 1;
export const eyeLv = w => w == 'earth' ? 1 : w == 'moon' || w == 'mars' ? 2 : 3;
export const eyeWhy = (w, k) => miss([['u', 'eye', eyeLv(w)]]) || (eyeJob(w, k) ? 'Under way' : eyeLeft(w, k) > 400 ? 'Working' : w != 'earth' && !towers(w) ? `Build ${/^O/.test(D.TOWN(w)) ? 'an' : 'a'} ${D.TOWN(w).toLowerCase()} here first` : '');
export function buyEye(w, k) { const x = eyeInfo(w, k); if (eyeWhy(w, k) || S.money < x.c) return false; pay('Science missions', x.c); S.sci.jobs.push({ id: ++S.ids, g: 'e', k, w, ph: 'make', t: D.EYE.t, T: D.EYE.t, m: 12, prop: 0, c: x.c, fl: 0, of: 1 }); return true }
export const eyesDue = () => ['earth', ...Object.keys(WORLDS)].flatMap(w => Object.keys(D.EYES).filter(k => !eyeWhy(w, k)).map(k => [w, k]));
// ---- what it all brings in
export const sciUp = () => 1 + .2 * L('inst'), link = z => S.sci.on[['r_sun', 'r_gas', 'r_ice'][z]]?.length ? 1.4 : 1;
const sciHit = (w, k) => Math.round(D.PROBE[k].hit * [1, 1.6, 2.6][targ(w).z] * sciUp() * link(targ(w).z) * (seen(w, k) ? .4 : 1));
const FARSCI = { edge: 30, lens: 1600, star: 2500 };      // craft that left the solar system send science too, once they get somewhere
export const sciParts = () => { const o = { Telescopes: 0, Probes: 0, Observers: 0, Others: 0 }; for (const k in S.sci.on) { const q = D.CRAFT[k.split(':')[0]]; o[q.g == 'tel' ? 'Telescopes' : 'Others'] += S.sci.on[k].length * q.sci * sciUp() } for (const p of S.sci.pr) o.Probes += probeInfo(p.w, p.k).sci; for (const w in S.sci.eye) for (const k in S.sci.eye[w]) if (S.sci.eye[w][k] > 0) o.Observers += eyeInfo(w, k).sci;
  for (const k in FARSCI) if (S.far[k]?.n) o.Others += FARSCI[k] * (k == 'edge' || !D.FAR[k].stops[S.far[k].n] ? 1 : 0); return o };
let srAt = -1, srV = 0; export const sciRate = () => { if (srAt !== S.t) { srAt = S.t; srV = sum(sciParts()) } return srV };
export const sciInc = () => { let a = 0; for (const k in S.sci.on) a += S.sci.on[k].length * D.CRAFT[k.split(':')[0]].inc * (k == 'psat' ? room9('geo') : 1); const e = S.sci.eye.earth; if (e) for (const k in e) if (e[k] > 0) a += D.HOMEEYES[k].inc || 0; return a };
const sciCare = () => { let a = 0; for (const k in S.sci.on) a += S.sci.on[k].length * craftOf(...k.split(':')).c * .015; return a + S.sci.pr.length * 2e7 };
const learn = n => { S.sci.pts += n; S.sci.tot += n };
// science can hurry one research project along, once each
export const pushCost = p => Math.max(10, Math.round(20 * Math.pow((tech(p.id)?.c || 1e9) / 1e9, .35))), pushWhy = p => p.con ? 'x' : p.push ? 'Already used on this project' : p.t < p.T * .1 ? 'Nearly done' : S.sci.pts < pushCost(p) ? `Needs ${pushCost(p)} science, you have ${Math.floor(S.sci.pts)}` : '';
export function push(id) { const p = active(id); if (!p || pushWhy(p)) return false; S.sci.pts -= pushCost(p); p.push = 1; p.t = Math.max(1, p.t - p.T * .2); note(p.n + ': new findings have saved a fifth of the work'); return true }
export const sciPhase = j => j.ph == 'make' ? `Being built, ${Math.ceil(j.t)} days left` : j.ph == 'pad' ? `Waiting for ${WORLDS[satFuel(j.w)].n} to make enough propellant` : j.ph == 'fly' ? j.of > 1 ? `${j.of - j.fl} of ${j.of} launches done` : (o => o ? progress(o)[1] : 'Waiting for its launch')(S.orders.find(o => o.job == j.id)) : j.ph == 'wait' ? S.depot.prop < j.prop ? `In orbit, waiting for propellant: ${Math.round(S.depot.prop).toLocaleString('en-US')} of ${j.prop.toLocaleString('en-US')} t` : `In orbit, window opens in ${Math.ceil(windowIn(winOf(j)))} days` : j.ph == 'back' ? `Flying home with samples, ${Math.ceil(j.t).toLocaleString('en-US')} days left` : `On its way, ${Math.ceil(j.t).toLocaleString('en-US')} days left`;
export const sciPart = j => j.ph == 'fly' ? 1 - j.fl / j.of : j.ph == 'wait' ? Math.min(1, S.depot.prop / j.prop) : j.ph == 'pad' ? 1 : 1 - j.t / j.T;
const winOf = j => j.g == 'p' && WORLDS[j.w]?.syn ? j.w : 'moon';      // the Moon has no launch windows, so it stands for "leave any time"
function arrived(j) {
  if (j.g == 'c') { const q = craftInfo(j.k, j.w); { const l = S.sci.on[ckey(j.k, j.w)] ??= []; l.push(q.life * YEAR); l.sort((a, b) => b - a); l.length = Math.min(l.length, craftMax(j.k, j.w)) } if (q.mass) { mile('clean1'); if (WORLDS[j.w]) return } note(`${sciName(j)} ${q.g == 'tel' ? 'has opened its eyes' : 'is in place and working'}`); if (q.g == 'tel') mile('tel1'); if (j.k == 't_hyp') mile('hyper'); if (j.k == 'rig') mile('rig1'); return }
  if (j.g == 'e') { (S.sci.eye[j.w] ??= {})[j.k] = eyeInfo(j.w, j.k).life * YEAR; if (j.w != 'earth') mile('eye1'); return }
  const x = probeInfo(j.w, j.k), n = targ(j.w).n, back = j.ph == 'back'; if (!back && rnd() < lostOdds()) { S.sci.n++; note(`The ${sciName(j)} was lost on arrival. Its signal stopped`); return }
  if (j.k == 'sam' && !back) { S.sci.jobs.push({ ...j, ph: 'back', t: x.T, T: x.T }); note(`The ${sciName(j)} has drilled its samples and is flying home`); return }
  learn(x.hit); S.sci.n++; (S.sci.seen[j.w] ??= {})[j.k] = seen(j.w, j.k) + 1; note(`${back ? `Samples from ${n} are home` : `The ${sciName(j)} has ${j.k == 'fly' ? 'flown past its target' : j.k == 'imp' ? 'hit its target' : j.k == 'lan' ? 'touched down' : 'arrived'}`}. +${x.hit} science`); mile(back ? 'samp1' : 'pro1'); if (j.w == 'vis') mile('visit'); if (x.life) S.sci.pr.push({ w: j.w, k: j.k, t: x.life * YEAR }) }
let sclk = 0;
function sciWork(d) { const q = S.sci; learn(sciRate() * d / YEAR);
  for (const j of [...q.jobs]) {
    if (j.ph == 'make' && (j.t -= d) <= 0) { const m = j.g == 'c' && D.CRAFT[j.k].moon; if (m || j.g == 'e' && j.w != 'earth' || j.g == 'c' && mass(j.k) && WORLDS[j.w]) { j.ph = 'pad'; j.t = 0 } else { j.of = j.fl = loads(j.m); j.ph = 'fly' } }
    if (j.ph == 'pad') { const m = j.g == 'c' ? D.CRAFT[j.k].moon : 0, f = m ? 'moon' : satFuel(j.w), n = m || satProp(j.w); if (S.w[f].prop < n + keepBack(f)) continue; S.w[f].prop -= n; j.ph = 'go'; j.t = j.T = m ? D.CRAFT[j.k].go : 30 }
    if (j.ph == 'fly') { const on = S.orders.reduce((a, o) => a + (o.job == j.id), 0); if (j.fl < 1) { j.ph = 'wait'; j.t = 0 } else for (let i = on; i < Math.min(4, j.fl); i++) order2({ type: 'sci', to: 'sci', job: j.id }) }
    if (j.ph == 'wait') { if (j.prop && (S.depot.prop < j.prop || windowIn(winOf(j)))) continue; S.depot.prop -= j.prop; const T = j.g == 'p' ? probeInfo(j.w, j.k).T : j.g == 'e' ? 20 : goDays(j.k, j.w); j.ph = 'go'; j.t = j.T = T; continue }
    if ((j.ph == 'go' || j.ph == 'back') && (j.t -= d) <= 0) { q.jobs = q.jobs.filter(x => x != j); arrived(j) } }
  for (const k in q.on) { const l = q.on[k]; for (let i = 0; i < l.length; i++) l[i] -= d; if (l.some(t => t <= 0)) { q.on[k] = l.filter(t => t > 0); const [a, w] = k.split(':'); if (!mass(a)) note(`${sciName({ g: 'c', k: a, w })} has worn out`) } }
  for (const p of q.pr) if ((p.t -= d) <= 0) note(`The ${sciName({ g: 'p', ...p })} has finished its mission`); q.pr = q.pr.filter(p => p.t > 0);
  for (const w in q.eye) for (const k in q.eye[w]) if (q.eye[w][k] > 0) q.eye[w][k] -= d;
  rigWork(d); showers(d); cleanWork(d);
  if (craftN('t_plan') && !S.ms.earth2) { q.look = (q.look || 0) + d; if (q.look > 3 * YEAR) mile('earth2') }
  if ((sclk -= d) > 0 || !team('log', 3) || !S.auto.sci) return; sclk = 10;      // the renewal planners order a new one in good time
  for (const k in q.on) { const [a, w] = k.split(':'), x = craftOf(a, w), l = q.on[k], old = l.filter(t => t <= craftLead(a, w)).length; if (old > craftJobs(a, w).length && S.money > x.c * 2 && (mass(a) || S.sci.jobs.filter(j => !mass(j.k)).length < 40)) { pay('Science missions', x.c); q.jobs.push({ id: ++S.ids, g: 'c', k: a, w, ph: 'make', t: x.t, T: x.t, m: x.m, prop: x.prop, c: x.c, fl: 0, of: 1 }) } }
  for (const w in q.eye) for (const k in q.eye[w]) if (q.eye[w][k] < 380 && !eyeWhy(w, k) && S.money > eyeInfo(w, k).c * 2) buyEye(w, k) }
// ---------- junk in orbit ----------
// S.junk[z]: how crowded an orbit is with dead satellites and fragments, 0 to 100. z is one of D.ZONES round Earth, or a world
const inSky = w => S.stns.some(x => x.w == w) || Object.values(S.osat[w] || {}).some(l => l.length) || Object.values(S.sci.eye[w] || {}).some(t => t > 0);
const skyFill = w => { const k = Object.keys(WORLDS[w].sats); return Math.min(1, k.reduce((a, q) => a + satN(w, q), 0) / Math.max(1, k.reduce((a, q) => a + satMax(w, q), 0))) };
export const junkZones = () => [...Object.keys(D.ZONES), ...Object.keys(WORLDS).filter(w => S.junk?.[w] > 1 || inSky(w))], junkOf = z => S.junk?.[z] ?? D.ZONES[z]?.start ?? 0;
// what is added in a year, what falls out by itself, and what your craft can clear
export const litter = z => z == 'leo' ? 1 + 2 * Math.min(1, (count('starlink') + count('mobile') + count('shield') + count('ai')) / 9000) + .1 * stnsOf('earth').length : z == 'geo' ? .3 + .06 * craftN('psat') : z == 'lane' ? .3 + 1.7 * Math.min(1, (S.trans.length + S.big.length / 4) / 60) : inSky(z) ? .4 + 1.3 * skyFill(z) + .15 * stnsOf(z).length : 0;
export const fades = z => D.ZONES[z]?.fall ?? (z == 'moon' ? .035 : WORLDS[z].air || WORLDS[z].gas || WORLDS[z].cloud ? .03 : .01);      // the Moon's lumpy gravity brings things down. Other airless worlds keep them
const sweepers = (z, due) => ['tug', 'zap'].reduce((a, k) => a + D.CRAFT[k].rid * Math.min(craftMax(k, z), due ? craftFresh(k, z) + craftJobs(k, z).length : craftN(k, z)), 0);
export const swept = z => { const j = junkOf(z); return sweepers(z) * j / (j + D.JUNK.soft) };
// where the crowding settles if nothing changes. due: count craft that are on their way
export const heading = (z, due) => { const a = litter(z), f = fades(z), c = sweepers(z, due), k = D.JUNK.soft, b = k * f + c - a; return Math.min(100, (-b + Math.sqrt(b * b + 4 * f * k * a)) / (2 * f)) };
export const cleanInc = z => swept(z) * (D.ZONES[z]?.fee || D.JUNK.fee * far9(z)) * (L('clean') > 2 ? 1.4 : 1);
let clAt = -1, clV = 0; export const cleanRate = () => { if (clAt !== S.t) { clAt = S.t; clV = [...new Set(Object.keys(S.sci.on).filter(k => mass(k.split(':')[0])).map(k => k.split(':')[1]))].reduce((a, z) => a + cleanInc(z), 0) } return clV };
// dodging: satellites in a crowded orbit spend time getting out of the way. 1 is no trouble at all
export const room9 = z => 1 - D.JUNK.worst * Math.max(0, Math.min(1, (junkOf(z) - D.JUNK.ok) / (100 - D.JUNK.ok)));
// the next craft each orbit could do with, if it is in trouble or heading for it
export const cleanDue = () => junkZones().flatMap(z => heading(z, 1) < 22 && junkOf(z) <= D.JUNK.ok ? [] : ['zap', 'tug'].filter(k => !craftWhy(k, z)).slice(0, 1).map(k => [k, z, craftOf(k, z).c]));
let jclk = 0; function cleanWork(d) { const old = !S.junk; S.junk ??= {}; const zs = junkZones();
  for (const z of zs) { S.junk[z] ??= D.ZONES[z] ? D.ZONES[z].start + (old ? 20 * Math.min(1, count('starlink') / 4000) : 0) : old ? 20 : 2; const was = S.junk[z]; let j = Math.max(0, Math.min(100, was + (litter(z) - fades(z) * was - swept(z)) * d / YEAR));
    if (j > 55 && S.t > (S.crash || 0) && rnd() < d / YEAR * (j - 55) / 90) { j = Math.min(100, j + 6); S.crash = S.t + 500; note(`Two dead satellites have collided ${D.ZONES[z] ? 'in ' + placeName(z).replace(/^[TLH]/, c => c.toLowerCase()) : 'above ' + placeName(z)}. The pieces are spreading`) }
    if (D.ZONES[z] && was <= D.JUNK.ok && j > D.JUNK.ok) note(`Junk is getting in the way in ${placeName(z).replace(/^[TLH]/, c => c.toLowerCase())}`); S.junk[z] = j }
  clAt = -1; if ((jclk -= d) > 0) return; jclk = 10; if (!S.ms.cleanall && L('clean') && zs.filter(z => junkOf(z) < 20 && craftN('tug', z) + craftN('zap', z)).length > 9) mile('cleanall');
  if (S.auto.clean && L('clean') && team('log', 3)) for (const [k, z, c] of cleanDue()) if (S.money > c * 3) buyCraft(k, z) }
// ---------- power from the Sun ----------
// S.sun.col: collectors in groups with days left. rel[w]: days left on each relay. rj: relays on their way
export const collN = () => S.sun.col.reduce((a, b) => a + b.n, 0), collMax = () => D.SUN.max[L('coll')], relN = w => (S.sun.rel[w] || []).length, relDue = w => relN(w) + S.sun.rj.filter(j => j.w == w).length;
export const cover = w => { const q = D.NET[w], c = Math.min(1, relN(w) / q.need); return c < .5 ? 0 : q.via && !cover(q.via) ? 0 : c };      // half the relays are needed before anything gets through
export const beamEff = w => D.NET[w].eff * (L('beam') >= 3 ? 1.3 : 1);
export const relayWhy = w => { const q = D.NET[w]; return L('rely') < q.lv ? 'Needs Power relays level ' + q.lv : w != 'earth' && !Object.keys(S.built).some(b => BASE[b][0] == w) ? 'Build a base there first' : relDue(w) >= q.need ? 'Every relay is in place or on its way' : '' };
export const relayDays = w => 200 + (w == 'earth' ? 0 : trip(w));
export function buyRelay(w) { const c = D.NET[w].c; if (relayWhy(w) || S.money < c) return false; pay('Solar power network', c, 15); const T = relayDays(w); S.sun.rj.push({ w, t: T, T }); (S.sun.want ??= {})[w] = relDue(w); return true }
// Bases are served first, nearest world first. Earth buys what is left
let gridWas = {};
export function grid() { if (gridAt === S.t) return gridWas; let left = collN() * (S.sun.flare > S.t ? .8 : 1); const out = { sent: left }; for (const w in D.NET) { const q = D.NET[w], c = cover(w) * (S.sun.off?.[w] ? 0 : 1), e = beamEff(w) * c, use = c ? Math.min(left, q.want / e) : 0; left -= use; out[w] = use * e } gridAt = S.t; return gridWas = out }
export const sendTo = (w, on) => { (S.sun.off ??= {})[w] = on ? 0 : 1; gridAt = -1 };
export const fed = w => { const b = WORLDS[w]?.boss || w, r = S.sci.on['rsat:' + b]?.length ? .4 : 0; if (!S.sun.col.length) return r; return b == 'earth' ? grid().earth > 0 ? 1 : 0 : !D.NET[b] ? r : Math.max(r, Math.min(1, (grid()[b] || 0) / D.NET[b].want)) };
export const sunRate = () => S.sun.col.length ? grid().earth * 1000 * 8766 * D.SUN.mwh : 0;
export const collCost = () => D.SUN.c * (on('me_sun') ? .7 : 1);
export const tendCare = () => bigN('tend') * D.SUN.care;
export const collWhy = () => !L('coll') ? 'Needs Sun collectors from R&D' : !bigN('tend') ? 'Needs a solar tender, built in a shipyard' : collN() >= collMax() ? L('coll') < 3 ? 'The ring is full. More research makes room' : 'The swarm is complete' : S.depot.prop < D.SUN.prop ? `Waiting for ${D.SUN.prop} t of propellant in the Earth depot` : '';
function sunWork(d) { const q = S.sun; if (!q.col.length && !q.rj.length && !L('coll') && !L('rely')) return;
  for (const j of q.rj) if ((j.t -= d) <= 0) (q.rel[j.w] ??= []).push(D.SUN.relayLife * YEAR * (1 + .2 * L('rad'))); q.rj = q.rj.filter(j => j.t > 0);
  for (const w in q.rel) q.rel[w] = q.rel[w].map(t => t - d).filter(t => t > 0 || (note(`A power relay at ${w == 'earth' ? 'Earth' : WORLDS[w].n} has worn out`), false));
  const n = collN(), worn = n > tendCare() ? 2 : 1; q.col = q.col.filter(b => (b.t -= d * worn) > 0);      // without enough tenders nobody repairs them
  if (n && rnd() < d / (YEAR * 3.5)) { const hit = Math.max(1, Math.round(n * (.02 + rnd() * .05) * (1 - .3 * L('rad')) * (craftN('s_sun') ? .5 : 1))); let left = hit; for (const b of q.col) { const x = Math.min(left, b.n); b.n -= x; left -= x } q.col = q.col.filter(b => b.n > 0); q.flare = S.t + 30; note(`Solar flare: ${hit} collector${hit > 1 ? 's' : ''} lost, and the rest run at 80% for a month`) }
  if (q.on && !collWhy()) { q.clk += d * bigN('tend') / D.SUN.days; if (q.clk >= 1) { q.clk = Math.min(1, q.clk - 1); const k = Math.min(D.SUN.run, collMax() - collN()), c = k * collCost(); if (S.money > c * 1.5 + 2e8) { pay('Solar power network', c, 15); S.depot.prop -= D.SUN.prop; q.col.push({ n: k, t: D.SUN.life * YEAR }) } } }
  if (q.col.length) { if (grid().earth > 0) mile('sunpow'); if (Object.keys(D.NET).every(w => grid()[w] > 0)) mile('allpow') }
  if (team('log', 3)) for (const w in q.rel) if (q.want?.[w]) { const due = q.rel[w].filter(t => t > relayDays(w) + 200).length + q.rj.filter(j => j.w == w).length; if (due < Math.min(q.want[w], D.NET[w].need) && S.money > D.NET[w].c * 2) { pay('Solar power network', D.NET[w].c, 15); const T = relayDays(w); q.rj.push({ w, t: T, T }) } } }
function abroad(d) { for (const w in WORLDS) { const q = WORLDS[w];
    for (const i in S.out[w]) { const o = S.out[w][i]; if (o.job && (o.job.t -= d) <= 0) { o[o.job.k] = 1; note(q.sites[i][0] + `: ${(o.job.k == 'o' ? D.OUTN(w) : D.TOWN(w)).toLowerCase()} finished`); delete o.job; if (full(w)) note(`Every site on ${q.n} is built. You can now launch satellites there`) } }
    for (const k in S.osat[w]) if (S.osat[w][k].length) S.osat[w][k] = S.osat[w][k].filter(b => (b.t -= d) > 0);
    if (!full(w)) continue; S.oclk[w] = Math.min(3, S.oclk[w] + towers(w) * d / 60);
    while (S.oclk[w] >= 1) { const k = Object.keys(q.sats).find(k => S.oon[w][k] && satMax(w, k) - satN(w, k) >= Math.min(q.sats[k].b, Math.max(1, satMax(w, k) * .1))); if (!k || satWhy(w)) break;
      const n = Math.min(q.sats[k].b, satMax(w, k) - satN(w, k)), c = n * q.sats[k].c * satMade() + 2e6; if (S.money < c * 1.5 + 2e8) break;
      S.oclk[w]--; pay('Satellites', c); S.w[satFuel(w)].prop -= satProp(w); S.osat[w][k].push({ n, t: q.sats[k].t * YEAR * (1 + .2 * L('rad')) }); S.olast[w] = [S.t, nextTower(w, S.olast[w][1])]; mile('olink') } } }
export const worn = k => S.wear[k] <= 0, lifeOf = k => WORLDS[BASE[k][0]].wear * YEAR * (1 + .25 * L('smat')), on = k => S.built[k] && !worn(k);
export const rate = () => sum(incomes());
// payroll, rent and upkeep, $ a year
// ---------- the books: what comes in and goes out, by product and by place ----------
const farSats = w => { const q = WORLDS[w].sats; return Object.keys(q).reduce((a, k) => a + satN(w, k) * q[k].c, 0) * .02 }, eyeCare = w => { const e = S.sci.eye[w]; return e ? Object.keys(e).filter(k => e[k] > 0).length * eyeInfo(w, 'mon').c * .02 : 0 };
const stnCare = w => S.mods.reduce((a, m) => { const x = stnOf(m.slot); return x.w != w ? a : a + (w == 'earth' ? 12e6 * orbitOf(Math.floor(m.slot / 15)).cf : .03 * modInfo(Math.floor(m.slot / 15), m.k).c) }, 0) + S.stns.reduce((a, x, i) => x.w == w ? a + orbitOf(i).core * .02 : a, 0);
const baseCare = w => (AT[w] || NONE).reduce((a, k) => a + (S.built[k] ? BASE[k][3] * .03 : 0), 0) + (outs(w) * outPrice(w, 'o') + towers(w) * outPrice(w, 't')) * .015;
const yardCare = w => isYard(w) ? ['core', 'slip', 'crane', 'forge'].reduce((b, k) => b + partHas(w, k) * partPrice(w, k), 0) * .03 : 0, relayCare = w => D.NET[w] ? relN(w) * D.NET[w].c * .03 : 0, ringCare = () => ringUp() ? D.RING.up[fed('moon') >= .5 ? 1 : 0] : S.ring.n * 6e9, bigCare = () => S.big.reduce((a, b) => a + D.BIG[b.k].c * .03, 0);
const craftSum = (f, g) => { let a = 0; for (const k in S.sci.on) { const [c, w] = k.split(':'); if (f(c)) a += S.sci.on[k].length * g(c, w) } return a };
const eyesInc = () => { const e = S.sci.eye.earth; let a = 0; if (e) for (const k in e) if (e[k] > 0) a += D.HOMEEYES[k].inc || 0; return a };
// every product line with what it brings in a year. They add up to rate()
export const lines3 = () => { const W = Object.keys(WORLDS), I = incomes(), tel = craftSum(c => D.CRAFT[c].g == 'tel', c => D.CRAFT[c].inc), psat = craftSum(c => c == 'psat', c => D.CRAFT[c].inc) * room9('geo'), eyes = eyesInc();
  return { starlink: I.Starlink, mobile: I['Starlink Mobile'], shield: I.Starshield, ai: I['AI compute'], falcon: I['Falcon 9'], osat: I['Satellites elsewhere'], eyes, stn: I.Station, base: W.reduce((a, w) => a + baseRate(w), 0), big: I['Ships built in orbit'], rig: I['Asteroid mining'], clean: I['Orbital cleanup'], sun: I['Power from the Sun'], psat, tel, sup: I['Science missions'] - tel - psat - eyes, far: I['Deep space science'], phys: I['Physics grants'] } };
// the same money by where it is earned, beside what each place costs to run
const PL = { earth: [], moon: ['moon'], mars: ['mars', 'phobos', 'deimos'], inner: ['mercury', 'venus'], rocks: ['ceres', 'vesta'], jup: 'Jupiter', sat: 'Saturn', ura: 'Uranus', nep: 'Neptune' };
export const PLW = Object.fromEntries(Object.entries(PL).map(([k, l]) => [k, typeof l == 'string' ? Object.keys(WORLDS).filter(w => WORLDS[w].s == l || WORLDS[w].of == l || l == 'Neptune' && (w == 'pluto' || WORLDS[w].of == 'Pluto')) : l]));
export const books = () => { const I = incomes(), O = overheads(), o = {}; for (const k in PLW) { const l = PLW[k]; o[k] = [l.reduce((a, w) => a + baseRate(w) + satsRate(w) + stationRate(w) + cleanInc(w), 0), l.reduce((a, w) => a + baseCare(w) + farSats(w) + stnCare(w) + yardCare(w) + relayCare(w) + eyeCare(w), 0)] }
  const tro = rigInc('tro'); o.jup[0] += tro; o.rocks[0] += I['Asteroid mining'] - tro; o.moon[1] += ringCare(); o.moon[0] += I['Physics grants'];
  o.earth[0] = I.Starlink + I['Starlink Mobile'] + I.Starshield + I['AI compute'] + I['Falcon 9'] + stationRate('earth') + I['Science missions'] + Object.keys(D.ZONES).reduce((a, z) => a + cleanInc(z), 0);
  o.sun = [I['Power from the Sun'], collN() * 1e7]; o.ways = [I['Ships built in orbit'], O['Ships built in orbit']]; o.deep = [I['Deep space science'], 0];
  o.earth[1] = sum(O) - Object.keys(o).reduce((a, k) => a + (k == 'earth' ? 0 : o[k][1]), 0); return o };
// money that comes flight by flight: the last full year, or this one once most of it has passed
export const perFlight9 = () => { const now = yearPart() > .6, y = now ? S.yr.rev : S.years.at(-1)?.by || {}, k = now ? 1 / yearPart() : 1; return k9.map(n => [n, (y[n] || 0) * k]) };
const k9 = ['Customer launches', 'Crew seats', 'Starshield contracts', 'Cargo deliveries'];
export const overheads = () => ({ 'Core staff': 25e6, 'Launch towers': 15e6 * S.pads.length, Factory: 2e7 * L('works'), 'Extra engineering teams': 4e7 * L('team'), 'Vehicle storage': 1e6 * S.fleet.length,
  'Satellites at Earth': 2e5 * (count('starlink') + count('mobile') + count('shield') + count('ai')) + eyeCare('earth'), 'Satellites at other worlds': Object.keys(WORLDS).reduce((a, w) => a + farSats(w) + eyeCare(w), 0), 'Space stations': stnCare('earth') + Object.keys(WORLDS).reduce((a, w) => a + stnCare(w), 0), Bases: Object.keys(WORLDS).reduce((a, w) => a + baseCare(w), 0), 'Orbital shipyards': yards().reduce((a, w) => a + yardCare(w), 0), 'Ships built in orbit': bigCare(), 'Science craft': sciCare(), 'Moon collider': ringCare(), 'Solar power network': collN() * 1e7 + Object.keys(D.NET).reduce((a, w) => a + relayCare(w), 0) });
export const overhead = () => sum(overheads());
const stays = l => l.reduce((a, c) => a + (c.t > 40 ? c.n : 0), 0);      // people about to go home do not hold a bed
export const berths = () => mods('hab') * 4 - stays(S.crew);

// ---------- people, food and water ----------
export const PLACES = ['st', ...Object.keys(WORLDS)];
const AT = Object.fromEntries(Object.keys(WORLDS).map(w => [w, Object.keys(BASE).filter(k => BASE[k][0] == w)]));      // the buildings each world can have
const roles = (w, f, live = 1) => { let a = 0; for (const k of AT[w] || NONE) { const v = ROLE[k]?.[f]; if (v && S.built[k] && (!live || !worn(k))) a += v } return a };
export const worldOpen = w => !!S.own[WORLDS[w].ship] && (!WORLDS[w].open || !!S.open[w]);
export const shipOf = x => x.crew && WORLDS[x.w].ship != 'deep' ? 'crew' : WORLDS[x.w].ship;
// fast Mars transfers only apply on the way out, and only while they are switched on
export const quick = () => S.auto.fast === false ? 0 : L('fast');
export const trip = (w, back) => { const q = WORLDS[w], far = q.ship == 'deep'; return Math.round(Math.max(q.least || 0, q.T * (far ? (1 - .2 * L('nuke')) * (1 - .25 * L('fusion')) * (1 - .15 * L('anti')) * (1 - clipCut()) * (skies(q) ? 1 - .2 * L('aero') : 1) : w == 'mars' ? (1 - .15 * L('fusion')) * (back ? 1 : 1 - .25 * quick()) : 1))) };
const skies = q => q.air && q.s != 'Mars' || ['Saturn', 'Uranus', 'Neptune'].includes(q.of);      // somewhere a ship can brake in thick air
export const hop = w => Math.round((WORLDS[w].hop || 0) * (skies(WORLDS[w]) ? 1 - .25 * L('aero') : 1) * (1 - .12 * L('mucat'))), retOf = w => Math.round((WORLDS[w].ret || 0) * (1 - .12 * L('mucat')));
// the last AI level does the work of every support team
export const director = () => L('aim') >= 6 && aiOn() && S.auto.dir !== false;
const team = (k, n = 1) => L(k) >= n || director();
export const people = w => w == 'st' ? aboard() : S.w[w].crew.reduce((a, c) => a + c.n, 0);
export const beds = w => w == 'st' ? mods('hab') * 4 : roles(w, 'beds', 0);
export const freeBeds = w => w == 'st' ? berths() : beds(w) - stays(S.w[w].crew);
const sent = (w, k) => S.stns.reduce((a, x, i) => a + (x.w == w ? modsAt(i, k).length : 0), 0);      // gardens in orbit feed the base below
export const makes = w => w == 'st' ? [.02 * mods('grow'), .035 * mods('eco')] : [roles(w, 'food') + .02 * sent(w, 'grow'), roles(w, 'water') + .035 * sent(w, 'eco')];
export const capOf = w => w == 'st' ? D.LIFE.cap.st.map(x => x * stnsOf('earth').length) : D.LIFE.cap[w];      // each Earth station adds its own store
export const lasts = (w, i, n = people(w)) => { const net = n * D.LIFE.use[i] - makes(w)[i]; return net <= 0 ? Infinity : S.life[w][i] / net };      // days
export const daysLeft = w => Math.min(lasts(w, 0), lasts(w, 1));
export const starved = w => people(w) > 0 && (S.life[w][0] <= 0 || S.life[w][1] <= 0);
export const manned = w => beds(w) ? starved(w) ? .1 : Math.max(.4 + .15 * (w == 'st' ? 0 : L('bots')), .4 + .6 * Math.min(1, people(w) / beds(w))) : 1;
export function topUp(w) { const cap = capOf(w), t = cap[0] - S.life[w][0] + cap[1] - S.life[w][1]; S.life[w] = [...cap]; return t }
function living(d) {
  for (const w of PLACES) { const n = people(w), m = makes(w), l = S.life[w]; if (w != 'st') { const c = S.w[w]; c.crew = c.crew.filter(x => (x.t -= d) > 0) }
    for (const i of [0, 1]) l[i] = Math.max(0, Math.min(capOf(w)[i], l[i] + (beds(w) ? m[i] - n * D.LIFE.use[i] : 0) * d));
    if (!starved(w)) { S.dry[w] = 0; if (n && daysLeft(w) < 45 && !S.low[w]) { S.low[w] = 1; note(`Food or water is running low at ${D.LIFE.name[w]}`) } if (daysLeft(w) > 60) S.low[w] = 0; continue }
    if (!S.dry[w]) note(`Supplies have run out at ${D.LIFE.name[w]}. Work has almost stopped`);
    S.dry[w] += d; if (S.dry[w] > 20 && (w == 'st' || w == 'moon')) { S.dry[w] = 0; if (w == 'st') S.crew = []; else S.w[w].crew = []; S.con.rep = Math.max(.4, S.con.rep - .2); note(`The crew has left ${D.LIFE.name[w]} and come home. Send supplies before the next crew`) } }
  // the logistics team looks after every place by itself
  if (team('log')) for (const w of PLACES) { if (beds(w) < 1) continue; const want = team('log', 2) && daysLeft(w) < (WORLDS[w]?.lead || 150) && lasts(w, 0, beds(w)) + lasts(w, 1, beds(w)) < Infinity;
    if ((want || team('log', 2) && Math.min(...S.life[w]) <= 0) && !booked('sup', w)) { order2({ type: 'sup', to: w }); note('Logistics team: supplies booked for ' + D.LIFE.name[w]) }
    if (S.own.crew && freeBeds(w) >= (w == 'st' ? 2 : 3) && Math.min(...S.life[w]) > 0 && (w != 'st' || S.seat >= 2) && !booked('crew', w)) { order2({ type: 'crew', to: w }); note('Logistics team: crew flight booked for ' + D.LIFE.name[w]) } } }

// ---------- deliveries ----------
// An order is one flight: a station module, a crew, supplies or building cargo.
// st: wait, pad, fly, leo (waiting in orbit), trans, dock. The next free pad takes the first one waiting.
export const booked = (type, to) => S.orders.some(o => o.type == type && o.to == to);
export const orderOf = id => S.orders.find(o => o.id == id);
export function order2(o) { o = { id: ++S.ids, st: 'wait', t: 0, ...o }; S.orders.push(o); S.pads.some(takeJob); return o }
const done = id => S.orders = S.orders.filter(o => o.id != id);
export function cancel(id) { const o = orderOf(id); if (o?.st == 'wait') done(id) }
const again = (id, why) => { const o = orderOf(id); if (o) { o.st = 'wait'; note(why) } };
export const flightOf = o => o.type == 'sci' ? 'sci' : o.type == 'part' ? 'yard' : o.type == 'fuel' ? 'tanker' : o.type == 'mod' ? 'stn' : o.type == 'crew' ? (o.to == 'st' ? 'crew' : 'c' + o.to) : o.to == 'st' ? 'sup' : o.to;
// modules on their way to station i, by rocket at Earth or from the base below elsewhere
const adding = i => [...S.orders.filter(o => o.type == 'mod'), ...S.sj.filter(o => o.k != 'core')].filter(o => Math.floor(o.slot / 15) == i && !(o.swap && S.mods.some(m => m.slot == o.slot)));
export const modRoom = (k, i) => { const l = modsAt(i), a = adding(i), run = x => x.filter(m => m.k != 'sol').length; return l.length + a.length < orbitOf(i).cap && (k == 'sol' || run(l) + run(a) < power(i) + trussRuns(i) * a.filter(o => o.k == 'sol').length) };
export const swapping = slot => S.orders.some(o => o.swap && o.slot == slot) || S.sj.some(o => o.swap && o.slot == slot);
// Earth modules fly up on a Cargo ship. Elsewhere the base makes them and its towers lift them
const crewsAt = () => works('wmod') ? 12 : 3;      // modules other worlds can build at once
export const modWhy = (k, i) => { const w = S.stns[i].w; return modLock(k) || (w == 'earth' ? '' : S.sj.filter(o => o.k != 'core' && S.stns[Math.floor(o.slot / 15)].w == w).length >= crewsAt() ? `${crewsAt() > 3 ? 'Twelve' : 'Three'} modules are already being built here` : satWhy(w)) };
export function addMod(slot, k, swap) { const i = Math.floor(slot / 15), w = S.stns[i].w, { c } = modInfo(i, k); if (swap && swapping(slot)) return false; if (w == 'earth') { order2({ type: 'mod', to: 'st', k, slot, ...(swap && { swap: 1 }) }); return true }
  if (modWhy(k, i) || S.money < c) return false; pay("Station modules", c, 15); S.w[satFuel(w)].prop -= WORLDS[w].sat.prop; const T = (90 + WORLDS[w].out.t[0] * .2) * (1 - .2 * L('asm')); S.sj.push({ k, slot, t: T, T, ...(swap && { swap: 1 }) }); return true }
export const swapMod = m => addMod(m.slot, m.k, 1);
export const coreJob = (w, o) => S.sj.find(x => x.k == 'core' && x.w == w && x.o == o);
const equator = () => SITES.some((z, i) => S.zone[i] && Math.abs(z.lat) < 25);
export const stnLock = (w, o) => { const q = D.ORBITS[w][o]; if (S.sj.some(x => x.k == 'core' && x.w == w)) return 'Another core is being built here'; const big = stnsOf(w).filter(i => modsAt(i).length < Math.min(5, orbitOf(i).cap - 1));
  if (w == 'earth') return !S.own.crew ? 'Needs the Crew ship' : big.length ? `Grow your ${orbitOf(big[0]).n.toLowerCase()} station to 5 modules first` : q.near && !equator() ? 'Needs a launch site near the equator: the overseas site or the island' : '';
  return !worldOpen(w) ? 'Not reached yet' : !hasOut(w, 0) ? `Build the ${BASE[key0(w)][1].toLowerCase()} at the main base first` : !towers(w) ? `Build ${/^O/.test(D.TOWN(w)) ? 'an' : 'a'} ${D.TOWN(w).toLowerCase()} here first` : big.length ? `Grow your ${orbitOf(big[0]).n.toLowerCase()} station to 5 modules first` : '' };
export const coreDays = (w, o) => D.ORBITS[w][o].days * (1 - .2 * L('asm')), modLife = i => orbitOf(i).t * (S.stns[i].w == 'earth' ? 1 : 1 + .2 * L('rad'));
export function found(w, o) { const q = D.ORBITS[w][o]; if (stnAt(w, o) >= 0 || stnLock(w, o) || S.money < q.core) return false; pay("Station modules", q.core, 15); S.sj.push({ k: 'core', w, o, t: coreDays(w, o), T: coreDays(w, o) }); note(`${q.n}: station core started`); return true }
function stationWork(d) { for (const j of S.sj) { if ((j.t -= d) > 0) continue; if (j.k == 'core') { S.stns.push({ w: j.w, o: j.o }); note(`${j.w == 'earth' ? '' : WORLDS[j.w].s + ', '}${D.ORBITS[j.w][j.o].n}: the new station is open`); mile('stn2') } else install(j) } S.sj = S.sj.filter(j => j.t > 0) }
function install(o) { const i = Math.floor(o.slot / 15), x = modInfo(i, o.k), t = modLife(i) * YEAR, old = o.swap && S.mods.find(m => m.slot == o.slot && m.k == o.k); if (old) old.t = t; else S.mods.push({ k: o.k, t, slot: o.slot }); layout(); note(x.n + (old ? ' replaced with a new one' : ' delivered and installed') + (S.stns.length > 1 ? `: ${stnName(i)}` : '')) }
// the logistics team, at level 3, renews things before they fail, as long as there is cash to spare
function refuel() { if (!team('log') || !S.own.tanker || !S.depot.caps.length) return;      // either team flies tankers for deliveries stuck in orbit
  const need = S.leo.filter(x => x.ord && windowIn(x.w) < 200).reduce((a, x) => a + needOf(x), 0) + S.sci.jobs.reduce((a, j) => a + (j.ph == 'wait' ? j.prop : 0), 0), lift = payload(block(), L('rap'), block(), L('rap'), 'tanker') * .95, on = S.orders.filter(o => o.type == 'fuel').length + S.docks.length + S.pads.filter(p => p.m == 'tanker' && !p.once).length;
  if (need > S.depot.prop && on < 3 + S.pads.length / 8 && S.depot.prop + on * lift < Math.min(need, depotCap() * .95)) { order2({ type: 'fuel', to: 'depot' }); if (on == 0) note('Tanker booked so a waiting delivery can leave orbit') } }
// ---------- the AI's station and shipyard manager ----------
// Level 7 is the only one that spends money. It stops when cash falls to the amount you told it to keep
export const works = k => L('aim') >= 7 && aiOn() && (!k || S.auto[k] !== false);
export const KEEP = [0, .5, 1, 3], worksFloor = () => 2e8 + overhead() * KEEP[S.keep];      // years of running costs held back
export const modDays = w => w == 'earth' ? 120 : (90 + WORLDS[w].out.t[0] * .2) * (1 - .2 * L('asm'));
// Modules that need replacing now, the most worn first. When many wear out together it starts sooner, since only so many can be built at once
export const dueMods = crews => Object.keys(D.ORBITS).flatMap(w => { const l = S.mods.filter(m => m.t < 1100 && stnOf(m.slot)?.w == w && !swapping(m.slot)).sort((a, b) => a.t - b.t); return l.filter(m => m.t < Math.max(330, modDays(w) * (1 + l.length / (w == 'earth' ? crews * 4 : crews)) + 60)) });
// How many of each big ship to keep. Tenders follow the size of the collector ring until you choose a number
export const wantBig = k => Math.min(bigMax(k), S.targ[k] ?? (k == 'tend' ? Math.max(4, Math.ceil(collMax() / D.SUN.care)) : bigMax(k)));
const fresh4 = k => S.big.filter(b => b.k == k && b.t > LEAD).length + yards().reduce((a, w) => a + S.yards[w].hulls.filter(h => h.k == k).length + queued2(w).filter(x => x == k).length, 0);      // ships that will still be here in three years
const did = t => { S.did.unshift({ t, at: S.t }); S.did.length = Math.min(S.did.length, 12) };
let wclk = 0;
function manage(d) { if (!works() || (wclk -= d) > 0) return; wclk = 6; const floor = worksFloor(), can = c => S.money - c > floor, tally = {};
  if (works('wmod')) {
    S.gone = S.gone.filter(q => S.stns[Math.floor(q.slot / 15)] && plotOpen2(q.slot));
    for (const q of [...S.gone]) { const i = Math.floor(q.slot / 15), w = S.stns[i].w; if (can(modInfo(i, q.k).c) && !modWhy(q.k, i) && addMod(q.slot, q.k)) (tally[w] ??= [0, 0])[1]++ }
    for (const m of dueMods(12)) { const i = Math.floor(m.slot / 15), w = S.stns[i].w; if (can(modInfo(i, m.k).c) && swapMod(m)) (tally[w] ??= [0, 0])[0]++ }
    for (const w in tally) { const [a, b] = tally[w], at = w == 'earth' ? 'around Earth' : 'around ' + WORLDS[w].n, s = n => n > 1 ? n + ' station modules' : 'a station module'; if (a) did(`Replacing ${s(a)} ${at}`); if (b) did(`Rebuilding ${s(b)} lost ${at}`) } }
  if (works('wship')) for (let n = 0; n < 18; n++) { const ok = yards().filter(w => !S.yards[w].dry && S.yards[w].hulls.length < slipsOf(w)); if (!ok.length) break;
    const k = ['tend', 'clip', 'frt', 'haul', 'liner', 'tank'].filter(k => fresh4(k) < wantBig(k)).sort((a, b) => fresh4(a) / wantBig(a) - fresh4(b) / wantBig(b)).find(k => ok.some(w => !hullWhy(w, k, 1) && can(hullPrice(w, k)))); if (!k) break;
    const w = ok.filter(w => !hullWhy(w, k, 1)).sort((a, b) => hullPrice(a, k) - hullPrice(b, k))[0], old = S.big.some(b => b.k == k && b.t <= LEAD); if (!layHull(w, k, old ? 1 : 0)) break; did(`${old ? 'Replacing an old' : 'Building a new'} ${D.BIG[k].n.toLowerCase()} at the ${yardName(w)}`) } }
function coordinate() { refuel(); if (!team('log', 3)) return;
  if (!works('wmod')) for (const m of dueMods(3)) { const x = modInfo(Math.floor(m.slot / 15), m.k); if (S.money > x.c * 1.5 && swapMod(m)) note('Logistics team: replacement booked for the ' + x.n.toLowerCase()) }
  for (const k in S.built) { const w = BASE[k][0]; if (S.wear[k] < WORLDS[w].lead + 400 && !site(k) && S.money > renewPrice(k) * 1.5 && S.sites.filter(s => s.renew && BASE[s.k][0] == w).length < 2 && renew(k)) note('Logistics team: renewing the ' + BASE[k][1].toLowerCase()) } }
export const modLock = k => (k == 'grow' || k == 'eco') && !L('food') ? 'Needs Life support research' : '';
// how far an order has got: step 0 to 4 and a line of text
export function progress(o) { const p = S.pads.find(p => p.ord == o.id || p.ev?.ord == o.id), pn = p && padName(p), x = S.leo.find(x => x.ord == o.id), q = S.trans.find(x => x.ord == o.id);
  if (o.st == 'wait') return [0, 'Booked, waiting for a free pad'];
  if (o.st == 'pad') return [1, `${pn}: ${p && (blocker(p) || (p.load < 1 ? (p.auto ? 'loading ' : 'tap to load, ') + Math.floor(p.load * 100) + '%' : 'fuelling'))}`];
  if (o.st == 'fly') return [2, 'Lifted off from ' + pn];
  if (o.st == 'leo') return [2, x ? S.depot.prop < needOf(x) ? `In orbit, waiting for propellant: ${Math.round(S.depot.prop)} of ${Math.round(needOf(x))} t` : viaShort(x.w) ? viaShort(x.w) : windowIn(x.w) ? `In orbit, window opens in ${Math.ceil(windowIn(x.w))} days` : 'Fuelled, ready to leave orbit' : 'In orbit'];
  if (o.st == 'trans') return [3, q ? Math.ceil(q.t) + ' days until landing' : 'On the way'];
  return [3, 'Docking and installing, ' + Math.ceil(o.t) + ' days'] }
export const orderName = o => o.type == 'sci' ? sciName(sciJob(o.job)) : o.type == 'part' ? 'Parts for the shipyard' : o.type == 'fuel' ? 'Tanker for waiting ships' : o.type == 'mod' ? modInfo(Math.floor(o.slot / 15), o.k).n + (o.swap ? ' (replacement)' : '') + (stnsOf('earth').length > 1 ? ', ' + stnName(Math.floor(o.slot / 15)).toLowerCase() : '') : o.type == 'crew' ? 'Crew for ' + D.LIFE.name[o.to] : o.type == 'sup' ? 'Food and water for ' + D.LIFE.name[o.to] : 'Building cargo for ' + D.LIFE.name[o.to];
function docking(d) { for (const o of S.orders.filter(o => o.st == 'dock')) { o.t -= d; if (o.t > 0) continue; done(o.id);
  if (o.type == 'part') { if (S.yards.earth) S.yards.earth.st += o.q || 100 } else if (o.type == 'mod') { if (o.k == 'hab' && !mods('hab') && !aboard()) S.life.st = D.LIFE.cap.st.map(x => x / 2); install(o) } else { topUp('st'); note('Food and water unloaded at the station') } } }

// ---------- building on the Moon and Mars ----------
export const shop = w => !!on(WORLDS[w].shop);
// ships heading further out refuel at the world before
export const viaShort = w => { const v = WORLDS[w].via; return v && S.w[v].prop < hop(w) ? `Needs ${hop(w).toLocaleString('en-US')} t waiting on ${WORLDS[v].n}, there is ${Math.floor(S.w[v].prop).toLocaleString('en-US')} t` : '' };
export const partsFor = s => BASE[s.k][4] * (s.renew ? D.WEAR.renew : 1) * (1 - .2 * L('print'));
// parts can be shipped early, but work waits for the building it depends on
export const queued = s => { const pre = BASE[s.k][5]; return !s.renew && pre && !S.built[pre] ? BASE[pre][1] : '' };
export const site = k => S.sites.find(s => s.k == k);
function building(d) { for (const s of [...S.sites]) { const [w, n] = BASE[s.k], t = partsFor(s);
  if (!s.local && s.got < t) { const q = Math.min(t - s.got, S.w[w].cargo); s.got += q; S.w[w].cargo -= q; if (s.got < t - .01) continue; s.got = t; note('All the parts for the ' + n.toLowerCase() + ' have landed' + (queued(s) ? '' : '. Construction has begun')) }
  if (queued(s)) continue; s.t -= d; if (s.t > 0) continue; S.sites = S.sites.filter(x => x != s); S.wear[s.k] = lifeOf(s.k); if (s.renew) { note(n + ' has been renewed'); continue } S.built[s.k] = 1; if (ROLE[s.k]?.beds && beds(w) == ROLE[s.k].beds) S.life[w] = D.LIFE.cap[w].map(x => x / 2); if (s.k == 'e_lab') mile('ocean'); if (s.k == 't_town') mile('thome'); note(n + ' is finished' + (s.local ? ', made on site' : '')); if (s.k == 'town') mile('town') } }
export function costs(n = 10) { const l = S.log.slice(-n); if (!l.length) return null; const c = l.reduce((a, x) => a + x.c, 0), t = l.reduce((a, x) => a + x.t, 0); return { f: c / l.length, kg: t ? c / t / 1000 : Infinity } }
export const fmt = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; for (const [n, u] of [[1e30, ''], [1e27, 'Oc'], [1e24, 'Sp'], [1e21, 'Sx'], [1e18, 'Qi'], [1e15, 'Qa']]) if (a >= n) return s + (u ? (a / n).toFixed(2) + u : a.toExponential(2)); return s + (a >= 1e12 ? (a / 1e12).toFixed(2) + 'T' : a >= 1e9 ? (a / 1e9).toFixed(a < 1e10 ? 2 : 1) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(a < 1e7 ? 1 : 0) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(1) + 'K' : Math.floor(a) + '') };

// ---------- missions ----------
export const emptyLander = () => S.leo.find(x => x.w == 'moon' && !x.cargo && !x.crew);
export const needOf = x => { const n = need(x.w) * (x.crew ? .7 * (x.w != 'moon' && L('torp') ? .7 : 1) * (x.w != 'moon' ? 1 - linerCut() : 1) : (1 - .08 * L('ion')) * (WORLDS[x.w].ship == 'deep' ? 1 - frtCut() : 1)) * (x.crew && x.w == 'mars' && L('cycl') ? .6 : 1); return Math.max(n, Math.min(n * (2 - room9('lane')), depotCap() * .97)) };      // crew ships travel lighter
// a lander already waiting empty in orbit only needs an ordinary cargo ship to bring its load
export const variantFor = m => m == 'moon' && emptyLander() ? 'cargo' : MISSION[m].v;
export const returns = m => !!MISSION[m].ret || (m == 'moon' && !!emptyLander());
export const crewTo = m => m[0] == 'c' && WORLDS[m.slice(1)] ? m.slice(1) : '';
export const missionOpen = m => (!WORLDS[m] || worldOpen(m)) && (!PROD[m] || !!S.prod[m]) && !!S.own[MISSION[m].v];
export const satMade = () => 1 - .08 * L('aman');
export const satCost = k => PROD[k].cost * satMade() * (k == 'ai' ? Math.pow(.85, L('chip')) : 1);
export function manifest(p) {
  const P = payOf(p), x = PROD[p.m], cw = crewTo(p.m);
  if (cw) { const n = Math.max(0, Math.min(12, freeBeds(cw))); return { n, t: Math.min(P, 20), c: 3e6 * n, u: 'crew' } }
  if (x) { const n = Math.min(x.max, Math.floor(P / x.t)); return { n, t: n * x.t, c: n * satCost(p.m), u: 'satellites' } }
  switch (p.m) {
    case 'cust': return { n: 1, t: Math.min(P, 25), c: 0, u: 'payload' };
    case 'stn': return { n: 1, t: Math.min(P, 30), c: p.ord && orderOf(p.ord) ? modInfo(Math.floor(orderOf(p.ord).slot / 15), orderOf(p.ord).k).c : 0, u: 'module' };
    case 'sci': { const j = sciJob(orderOf(p.ord)?.job); return { n: 1, t: Math.min(P, j ? j.m / j.of : 10), c: 0, u: 'science craft' } }
    case 'yard': { const t = Math.min(P, 100); return { n: Math.round(t), t, c: t * 2e5, u: 't parts' } }
    case 'sup': { const t = Math.min(P, 24); return { n: Math.round(t), t, c: 25e6, u: 't supplies' } }
    case 'tanker': return { n: Math.round(P), t: P, c: P * 300, u: 't propellant' };
    case 'depot': return { n: 1, t: Math.min(P, 20), c: 0, u: 'depot' };
    case 'crew': { const n = Math.max(0, Math.min(20, berths(), Math.floor(S.seat))); return { n, t: Math.min(P, 20), c: 2e6 * n, u: 'crew' } }
    default: { const t = Math.min(100, P); return { n: Math.round(t), t, c: t * 2e5, u: 't cargo' } } } }
export const need = w => {            // propellant a waiting ship takes from the depots, tonnes
  const g = 375 * G;
  if (w != 'moon') return WORLDS[w].m * (Math.exp((WORLDS[w].dv + (w == 'mars' ? [0, .6, 1.3][quick()] : 0)) / g) - 1);
  const ch4 = S.built.ice ? 81 : 0;   // methane for the trip home. The oxygen comes from the Moon
  return (185 + ch4) * (Math.exp(6 / g) - 1) + ch4 };
export const depotCap = () => S.depot.caps.reduce((a, b) => a + b, 0) + 12000 * bigN('tank');
export const boil = () => .002 * Math.pow(.55, L('cryo'));
export const windowIn = (w = 'mars') => { const { syn, w0 } = WORLDS[w]; if (!syn) return 0; const t = ((S.t - w0) % syn + syn) % syn; return t < 45 || t > syn - 45 ? 0 : syn - 45 - t };   // open 90 days around mid Nov 2026, then every 780
export const licence = i => SITES[i].lic * Math.pow(2, S.lic[i] || 0);
export const yearLaunches = i => (S.lt[i] || []).filter(t => S.t - t < YEAR).length;
const reserved = p => S.pads.filter(q => q != p && q.m == 'cust' && q.load > 0 && q.fly <= 0).length;
export function blocker(p) {
  const b = veh(p.b), s = veh(p.s);
  if (!b || !s) { const v = variantFor(p.m), k = !b ? 'B' : 'S', same = S.fleet.filter(f => f.k == k && (k == 'B' || f.v == v)), nm = k == 'B' ? 'booster' : VARIANT[v].n.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
    return same.length ? 'Every ' + nm + ' is busy. Wait, or order another in Fleet' : S.builds.some(f => f.k == k && (k == 'B' || f.v == v)) ? 'A new ' + nm + ' is being built' : 'Order a ' + nm + ' in Fleet' }
  if (PROD[p.m] && room(p.m, p) < 1) return PROD[p.m].n + ' is full: ' + satCap(p.m).toLocaleString('en-US') + ' satellites. Pick another product';
  if (p.m == 'ai' && aiWorth() < satCost('ai') * 1.2) return 'AI prices are too low to pay for more satellites';
  if (p.m == 'shield' && S.gov.open - flying('shield', p) < 1) return 'No Starshield contract open. Next award in ' + Math.ceil(Math.max(0, S.gov.wait)) + ' days';
  if (p.m == 'cust' && S.con.open - reserved(p) < 1) return 'No customer contracts waiting';
  if (p.m == 'tanker' && !S.depot.caps.length) return 'Deploy a depot first';
  if (p.m == 'tanker' && S.depot.prop > depotCap() * .97) return 'The depot is full';
  if (p.m == 'tanker' && S.docks.length >= 2 + 2 * S.depot.caps.length) return 'Tankers are queuing at the depot';
  if (p.m == 'depot' && S.depot.caps.length >= 4) return 'Four depots is the limit';
  if (p.m == 'sci' && !p.ord) return 'Nothing is ordered for Science';
  if (p.m == 'yard' && !p.ord) return 'Nothing is ordered for the shipyard';
  if (p.m == 'stn' && !p.ord) return 'Order a module in Station';
  if (crewTo(p.m) && freeBeds(crewTo(p.m)) < 1) return 'No free beds there';
  if (p.m == 'crew' && Math.min(...S.life.st) <= 0) return 'Send food and water to the station first';
  if (p.m == 'crew' && berths() < 1) return 'No free station berths';
  if (p.m == 'crew' && S.seat < 1) return 'No passengers waiting';
  if (WORLDS[p.m] && S.leo.filter(x => x.w == p.m && x.cargo).length >= 4) return 'Four loaded ships are already waiting for propellant';
  if (S.ground > 0) return 'Grounded for the mishap investigation, ' + Math.ceil(S.ground) + ' days';
  const i = p.site; if (yearLaunches(i) >= licence(i)) return 'Launch licence used up: ' + licence(i) + ' a year at ' + SITES[i].n;
  return '' }
const ONCE = { sci: 1, yard: 1, stn: 1, depot: 1, sup: 1, ...Object.fromEntries(Object.keys(WORLDS).map(w => ['c' + w, 1])) };      // expensive one-offs: the pad goes back to its old job afterwards
export function setMission(p, m, auto) { if (p.fly > 0 || p.m == m) return; if (p.ord) { const o = orderOf(p.ord); if (o?.st == 'pad') o.st = 'wait'; p.ord = 0 } p.once = 0; p.home = auto ? p.home || p.m : ''; if (ONCE[m] && !ONCE[p.m]) p.prev = p.m; unload(p); const s = veh(p.s); if (s) { s.st = 'idle'; p.s = 0 } p.m = m; p.load = 0 }
const cat = m => PROD[m] && m != 'shield' ? ['Satellites', 0] : m == 'stn' ? ['Station modules', 0] : ['Payloads', 0];
export function unload(p) { if (p.paid) pay(cat(p.m)[0], -p.paid, cat(p.m)[1]); p.paid = 0; p.load = 0 }
function assign(p) {
  const pick = k => S.fleet.filter(f => f.k == k && f.st == 'idle' && f.rd <= 0 && (k == 'B' || f.v == variantFor(p.m))).sort((a, b) => b.blk - a.blk || a.n - b.n)[0];
  const s0 = veh(p.s); if (s0 && s0.v != variantFor(p.m)) { s0.st = 'idle'; p.s = 0; unload(p) }
  if (!veh(p.b)) { const b = pick('B'); p.b = b ? b.id : 0; if (b) b.st = 'pad' }
  if (!veh(p.s)) { const s = pick('S'); p.s = s ? s.id : 0; if (s) s.st = 'pad' } }
export function load(p, units) {      // returns the fraction added
  if (p.fly > 0 || blocker(p)) return 0;
  const m = manifest(p); let q = Math.min(1 - p.load, units / UNITS);
  if (m.c > 0) q = Math.min(q, S.money / m.c);
  if (q <= 0) return 0;
  if (m.c) pay(cat(p.m)[0], q * m.c, cat(p.m)[1]); p.paid = (p.paid || 0) + q * m.c; p.load += q; if (p.load > .9995) p.load = 1; return q }

function launch(p) {
  const why = blocker(p); if (why || S.money < ops()) return;
  const b = veh(p.b), s = veh(p.s), m = manifest(p), fee = ops(), site = p.site;
  pay('Launch operations', fee); S.last = site; (S.lt[site] ||= []).push(S.t); S.lt[site] = S.lt[site].filter(t => S.t - t < YEAR);
  let out = 0; for (let e = 0; e < 33; e++) if (rnd() < RAPTOR[b.r].bad * (1 - .2 * L('heat')) * (1 + b.n * .02)) out++;
  const first = S.n.fl == 0, ret = returns(p.m), ev = { m: p.m, n: m.n, t: m.t, paid: p.paid || 0, out, ret,
    asc: !first && (out > 3 || rnd() < risk('asc')), bc: rnd() < risk('bc', b) + out * .02, ent: ret && rnd() < risk('ent', s), sc: ret && rnd() < risk('sc', s), ord: p.ord || 0 };
  if (p.ord) { const o = orderOf(p.ord); if (o) o.st = 'fly'; p.ord = 0 }
  // accounting: write each vehicle down over its rated life, and all at once if it never returns
  const exp = VARIANT[s.v].exp, wear = f => { const c = Math.min(f.bk, f.c / rated()); f.bk -= c; return c };
  const c = fee + wear(b) + (exp ? s.bk : wear(s)) + (b.ref || 0) + (s.ref || 0); if (exp) s.bk = 0; b.ref = s.ref = 0;
  ev.id = ++S.ids; S.log.push({ id: ev.id, c, t: m.t, d: S.t, m: p.m }); if (S.log.length > 60) S.log.shift();
  if (p.m == 'cust') S.con.open--;
  b.n++; s.n++; b.st = s.st = 'fly'; S.n.fl++; p.ev = ev; p.step = 0; p.load = 0; p.paid = 0; p.fuel = 0; p.full = p.fly = padDays(p);
  mile('launch'); if (b.n > 1) mile('breuse'); if (s.n > 1) mile('sreuse');
  note('Liftoff from ' + padName(p) + (out ? '. ' + out + ' engine' + (out > 1 ? 's' : '') + ' out' : '')) }
const book = (ev, f) => { const r = S.log.find(x => x.id == ev?.id); if (r) r.c += f.bk; f.bk = 0 };

function deploy(p) {
  const ev = p.ev, s = veh(p.s), yrs = 5 + (ev.m == 'ai' ? 0 : L('serv')), life = yrs * YEAR;
  mile('orbit');
  if (PROD[ev.m]) { const n = Math.min(ev.n, satCap(ev.m) - count(ev.m), ev.m == 'shield' ? S.gov.open : 1e9); if (n > 0) addSats(ev.m, { n, g: ev.m == 'starlink' ? 1 + .2 * L('sat') : ev.m == 'ai' ? 1 + .25 * L('chip') : 1, t: life }); S.n.sat += n;
    if (ev.m == 'shield') { S.gov.open -= n; earn('Starshield contracts', n * S.gov.price); note(n + ' Starshield satellites accepted. +$' + fmt(n * S.gov.price)); if (S.gov.open < 1) { S.gov.done++; S.gov.wait = 420; mile('ship1') } }
    if (ev.m == 'starlink') { S.n.peak = Math.max(S.n.peak, count('starlink')); if (S.slic && room('starlink', p) < 1) mile('full1') } if (ev.m == 'mobile' && count('mobile') >= 1200) mile('phone'); if (ev.m == 'ai' && count('ai') >= 834) mile('mw') }
  else if (ev.m == 'cust') { earn('Customer launches', 9e7); S.con.rep = Math.min(1.6, S.con.rep + .03); S.n.cust++; note('Customer payload delivered. +$90M') }
  else if (ev.m == 'stn' || ev.m == 'sup' || ev.m == 'yard') { const o = orderOf(ev.ord); if (o) { o.st = 'dock'; o.t = ev.m == 'stn' ? 12 : 5; if (ev.m == 'yard') o.q = ev.t; else note(orderName(o) + ' is approaching the station') } }
  else if (ev.m == 'sci') { const j = sciJob(orderOf(ev.ord)?.job); done(ev.ord); if (j) { j.fl--; if (j.fl < 1 && j.g != 'p') note(`${sciName(j)} is in orbit${j.of > 1 ? `, all ${j.of} loads of it` : ''}`) } }
  else if (ev.m == 'tanker') { s.st = 'orbit'; S.docks.push({ id: s.id, prop: ev.t, t: 3, st: 'near' }); done(ev.ord) }
  else if (ev.m == 'depot') { S.depot.caps.push(BLOCK[s.blk].sp); lose(s); note('Depot on station. Send tankers') }
  else if (ev.m == 'crew') { earn('Crew seats', ev.n * 55e6); S.seat -= ev.n; S.crew.push({ n: ev.n, t: 180 }); done(ev.ord); s.st = 'orbit'; S.home.push({ id: s.id, t: 10 }); note(ev.n + ' crew at the station. +$' + fmt(ev.n * 55e6)) }
  else if (ev.ret) { const x = emptyLander(); if (x) { x.cargo = ev.t; x.ord = ev.ord; const o = orderOf(ev.ord); if (o) o.st = 'leo' } note('Cargo moved to the waiting lander') }
  else if (crewTo(ev.m)) { s.st = 'orbit'; S.leo.push({ id: s.id, w: ev.m.slice(1), cargo: 0, crew: ev.n, ord: ev.ord }); const o = orderOf(ev.ord); if (o) o.st = 'leo'; note('Crew ship in orbit, waiting for propellant') }
  else { s.st = 'orbit'; S.leo.push({ id: s.id, w: ev.m, cargo: ev.t, ord: ev.ord }); { const o = orderOf(ev.ord); if (o) o.st = 'leo' } note(VARIANT[s.v].n + ' in orbit, needs ' + Math.round(need(ev.m)) + ' t of propellant') } }
function refurb(f) {       // decides downtime and bill after a flight
  let d = turn(f.k), c = f.c * .04 * (1 - .15 * L('refb'));
  if (f.k == 'S' && f.v != 'hls') { f.tl = Math.max(0, f.tl - .3 * Math.max(.06, 1 - .21 * L('tile')) * (.6 + rnd() * .8));
    if (f.tl < [.97, .8, .6][S.pol]) { const miss = 1 - f.tl; d += 70 * miss * (1 - .15 * L('refb')); c += 12e6 * miss * (1 - .12 * L('refb')); f.tl = 1 } }
  if (f.n > rated()) { d *= 1.5; c *= 2 }
  c = Math.min(c, Math.max(0, S.money)); pay('Turnaround', c); f.ref = c; f.rd = f.RD = d; f.st = 'idle';
  if (S.auto.ret && f.n >= rated()) lose(f, label(f) + ' retired after ' + f.n + ' flights') }
function shipHome(id, ent, sc, ev) {
  const s = veh(id); if (!s) return false;
  if (ent ?? rnd() < risk('ent', s)) { book(ev, s); lose(s, label(s) + ' lost. ' + fault('ent')); return false }
  if (sc ?? rnd() < risk('sc', s)) { book(ev, s); lose(s, label(s) + ' lost. ' + fault('sc')); return false }
  S.n.sc++; mile('scatch'); refurb(s); return true }

function fly(p, d) {
  p.fly -= d; const ev = p.ev, f = 1 - Math.max(0, p.fly) / p.full;
  const end = () => { p.fly = 0; p.b = p.s = 0; p.ev = null; if (ONCE[p.m] || p.once) { p.m = p.prev || 'starlink'; p.prev = ''; p.once = 0 } };
  if (p.step < 1 && f > .3) { p.step = 1; const b = veh(p.b), s = veh(p.s);
    if (ev.asc) { book(ev, b); book(ev, s); const r = S.log.find(x => x.id == ev.id); if (r) r.t = 0; lose(b); lose(s, 'Vehicle lost on ascent. ' + fault('asc')); if (ev.m == 'sci') { const j = sciJob(orderOf(ev.ord)?.job); if (j) pay('Science missions', Math.min(Math.max(0, S.money), j.c / j.of * .35)) } if (ev.ord) again(ev.ord, orderName(orderOf(ev.ord) || { type: 'cargo', to: 'moon' }) + ' was lost with the rocket. A replacement is booked'); S.ground = 60 * Math.pow(.8, (S.fix.asc || 1) - 1);
      if (ev.m == 'cust') { S.con.open++; S.con.rep = Math.max(.4, S.con.rep - .15) } return end() }
    deploy(p) }
  if (p.step < 2 && f > .56) { p.step = 2; const b = veh(p.b);
    if (ev.bc) { book(ev, b); lose(b, label(b) + ' lost. ' + fault('bc')) } else { S.n.bc++; mile('bcatch'); refurb(b) } p.b = 0 }
  if (p.step == 2 && f > .66 && (!ev.ret || ev.ent)) { if (ev.ret) shipHome(p.s, true, false, ev); return end() }
  if (p.fly <= 0) { if (shipHome(p.s, ev.ent, ev.sc, ev) && !ev.bc) mile('full'); end() } }

// ---------- orbit, Moon and Mars ----------
export function dock(i) { const x = S.docks[i]; if (x && x.st == 'wait') { x.st = 'xfer'; note('Docked. Propellant is flowing') } }
export function pump(t) { const x = S.docks.find(x => x.st == 'xfer'); if (!x) return 0;
  const q = Math.min(t, x.prop, depotCap() - S.depot.prop); if (q <= 0) return 0;
  x.prop -= q; S.depot.prop += q * (.94 + .02 * L('dock')); S.n.prop += q; return q }
export function depart(x) {
  const n = needOf(x); if (!(x.cargo || x.crew) || S.depot.prop < n || windowIn(x.w) > 0 || viaShort(x.w)) return false; if (WORLDS[x.w].via) S.w[WORLDS[x.w].via].prop -= hop(x.w);
  S.depot.prop -= n; S.leo = S.leo.filter(y => y != x); { const o = orderOf(x.ord); if (o) o.st = 'trans' } S.trans.push({ id: x.id, w: x.w, cargo: x.cargo, crew: x.crew, ord: x.ord, t: trip(x.w), T: trip(x.w) }); veh(x.id).st = 'deep';
  note(VARIANT[shipOf(x)].n + ' has left for ' + WN[x.w]); return true }
const WN = Object.fromEntries(Object.keys(WORLDS).map(w => [w, WORLDS[w].n]));
function arrive(x) {
  const s = veh(x.id); if (!s) return;
  if (x.back) { if (x.w == 'moon') { s.st = 'orbit'; S.leo.push({ id: x.id, w: 'moon', cargo: 0 }); mile('ice'); note('Lander back in Earth orbit, ready for new cargo') }
    else { if (x.w == 'mars') mile('rback'); shipHome(x.id) } return }
  if (x.crew) { const o = S.w[x.w]; if (rnd() < risk('land') * .5 * safer(x.w)) { S.home.push({ id: x.id, t: 5 }); again(x.ord, 'Crew landing waved off, everyone is safe. Another flight is booked'); return }
    o.crew.push({ n: x.crew, t: D.LIFE.stay[x.w] * (1 + .5 * L('grav')) }); done(x.ord); if (x.w == 'moon') { mile('hab'); S.home.push({ id: x.id, t: 5 }) } else { s.st = 'there'; o.ships.push(x.id) } note(x.crew + ' people have arrived at ' + D.LIFE.name[x.w]); return }
  const sup = orderOf(x.ord)?.type == 'sup'; if (rnd() < risk('land') * safer(x.w)) return again(x.ord, 'Delivery lost on landing. A replacement is booked'), lose(s, 'Landing failed on ' + WN[x.w] + '. ' + fault('land'));
  if (sup) { x.cargo = Math.max(0, x.cargo - topUp(x.w)); note('Food and water delivered to ' + D.LIFE.name[x.w]) } done(x.ord);
  const sold = Math.min(20, S.sell[x.w], x.cargo); S.sell[x.w] -= sold; if (sold) earn('Cargo deliveries', sold * 1e8); S.w[x.w].cargo += x.cargo - sold; S.w[x.w].n++; if (S.built.town && x.w == 'mars') S.pop = (S.pop || 1000) + 100;
  mile(WORLDS[x.w].mile); note((WORLDS[x.w].gas || WORLDS[x.w].cloud ? 'Arrived at ' : 'Landed on ') + WN[x.w] + ' with ' + Math.round(x.cargo) + ' t' + (sold > .5 ? '. Customers paid $' + fmt(sold * 1e8) : ''));
  s.st = 'there'; S.w[x.w].ships.push(x.id) }
// why a building cannot be ordered yet, or an empty string
export function siteLock(k) { const [w, , , , , pre] = BASE[k]; return S.built[k] ? 'Built' : site(k) ? 'Under way' : pre && !S.built[pre] && !site(pre) ? 'Build the ' + BASE[pre][1].toLowerCase() + ' first' : ROLE[k]?.beds && !S.own.crew && w != 'ceres' ? 'Needs the Crew ship from R&D' : ROLE[k]?.food && L('food') < 2 ? 'Needs Life support level 2 from R&D' : !worldOpen(w) ? (S.own[WORLDS[w].ship] ? `Needs the ${WORLDS[w].s} programme from R&D` : 'Needs the ' + VARIANT[WORLDS[w].ship].n) : S.sites.filter(s => BASE[s.k][0] == w && !s.renew).length >= 3 ? 'Three buildings are already under way here' : noRoom(w) }
export const canBuild = k => !siteLock(k);
export const sitePrice = k => BASE[k][3] * (shop(BASE[k][0]) ? .85 : 1) * (1 - .12 * L('print')) * (1 - eyeUp(BASE[k][0], 'map')) * (1 - scout(BASE[k][0]) / 2);
export function build(k) { const [w, n, , , t] = BASE[k], c = sitePrice(k), local = shop(w); if (!canBuild(k) || S.money < c) return; pay('Bases', c, 15);
  S.sites.push({ k, got: 0, local, t: local ? 180 : 90, T: local ? 180 : 90 });
  if (local) { note(n + ' is being made on site. No delivery flight needed'); return }
  fetchParts(w, n) }
// renewing keeps the building standing and resets its life
export const renewPrice = k => sitePrice(k) * D.WEAR.renew;
export function renew(k) { const [w, n] = BASE[k], c = renewPrice(k), local = shop(w); if (!S.built[k] || site(k) || S.money < c) return false; pay('Bases', c, 15);
  S.sites.push({ k, renew: 1, got: 0, local, t: local ? 90 : 45, T: local ? 90 : 45 }); if (local) note(n + ': renewal parts are being made on site'); else fetchParts(w, n + ' renewal'); return true }
function fetchParts(w, n) { const short = S.sites.reduce((a, s) => a + (BASE[s.k][0] == w && !s.local ? partsFor(s) - s.got : 0), 0) - S.w[w].cargo, coming = S.orders.filter(o => o.type == 'cargo' && o.to == w).length * 90, fly = S.pads.some(p => p.m == w && !p.once) ? 0 : Math.ceil(Math.max(0, short - coming) / 90);
  for (let q = 0; q < fly; q++) order2({ type: 'cargo', to: w }); note(fly ? `${n} ordered. ${fly} delivery flight${fly > 1 ? 's' : ''} booked` : n + ' ordered') }

export const propDay = w => (roles(w, 'prop') * (1 + .35 * L('react')) + towers(w) * WORLDS[w].out.prop) * (1 + D.SUN.boost * fed(w)) * (1 + eyeUp(w, 'min'));      // tonnes of propellant made a day
export const propCap = w => WORLDS[w].cap * (WORLDS[w].big && on(WORLDS[w].big) ? 3 : 1);
// a fuel stop holds enough for ships waiting to pass through before it sends its own home
const keepBack = w => S.leo.reduce((a, x) => a + (WORLDS[x.w].via == w && (x.cargo || x.crew) ? hop(x.w) : 0), 0);
function orbit(d) {
  const slow = [1, 1, 2, 4][L('dock')];
  for (const x of S.docks) { if (x.st == 'near') { x.t -= d; if (x.t <= 0) { x.st = L('dock') || S.auto.dock ? 'xfer' : 'wait'; if (x.st == 'wait') note('Tanker alongside. Dock it in Orbit') } } }
  pump(d * 12 * slow);
  for (const x of S.docks.filter(x => x.st == 'xfer' && x.prop < .5)) { S.docks = S.docks.filter(y => y != x); mile('xfer'); S.home.push({ id: x.id, t: 2 }) }
  S.depot.prop *= Math.pow(1 - boil(), d); if (S.depot.prop >= 800) mile('fill');
  for (const h of S.home) h.t -= d; const back = S.home.filter(h => h.t <= 0); S.home = S.home.filter(h => h.t > 0); back.forEach(h => shipHome(h.id));
  if (S.auto.dep) for (const x of [...S.leo]) depart(x);
  for (const x of S.trans) x.t -= d; const at = S.trans.filter(x => x.t <= 0); S.trans = S.trans.filter(x => x.t > 0); at.forEach(arrive);
  for (const w in WORLDS) { const q = WORLDS[w], o = S.w[w]; if (!worldOpen(w)) continue; if (q.sell) S.sell[w] = Math.min(30, S.sell[w] + d * (w == 'moon' && S.built.pad ? 20 : q.sell) / YEAR);
    o.prop = Math.min(propCap(w), o.prop + propDay(w) * d);
    while (o.ships.length && q.ret && on(q.plant) && o.prop >= retOf(w) + keepBack(w) && !windowIn(w)) { o.prop -= retOf(w); const T = trip(w, 1); S.trans.push({ id: o.ships.shift(), w, back: 1, t: T, T }) }
    while (o.ships.length > 6) S.fleet = S.fleet.filter(f => f.id != o.ships[0] || !o.ships.shift()) }   // old hulls become habitat steel
  if (on('rail')) { S.railN = (S.railN || 0) + 200 * d / YEAR; if (S.railN >= 25) { addSats('ai', { n: 25, g: 1 + .25 * L('chip'), t: 5 * YEAR }); S.railN -= 25 } } }

export const towerPrice = () => 27e7 * (1 + .24 * (S.pads.length - 1 + S.proj.reduce((a, p) => a + (p.many || 0), 0)));
// flights on order for the station: the next pad that comes free flies it, then returns to its old work
function takeJob(p) {
  if (p.fly > 0 || p.once || ONCE[p.m] || p.load > 0 && !blocker(p)) return false;
  const o = S.orders.find(o => o.st == 'wait'); if (!o) return false;
  const old = p.home || p.m; if (p.load > 0) unload(p); if (p.m != flightOf(o)) setMission(p, flightOf(o)); p.home = ''; p.prev = old; p.once = 1; p.ord = o.id; o.st = 'pad'; return true }
// A station is a 5 by 3 grid of plots with the core in the middle (7). Every module sits on its own plot.
export const FILL = [6, 8, 2, 12, 5, 9, 1, 3, 11, 13, 0, 4, 10, 14], isCore = i => i % 15 == 7;
export const near = i => { const b = Math.floor(i / 15) * 15, q = i - b; return [q % 5 ? q - 1 : -1, q % 5 < 4 ? q + 1 : -1, q - 5, q + 5].filter(j => j >= 0 && j < 15).map(j => j + b) };
export function layout() { mmKey = null; const used = new Set(), lost = []; for (const m of S.mods) { if (m.slot >= 0 && m.slot < S.stns.length * 15 && !isCore(m.slot) && !used.has(m.slot)) used.add(m.slot); else lost.push(m) }
  for (const m of lost) { const free = FILL.find(i => !used.has(i) && !S.orders.some(o => o.slot == i)); m.slot = free ?? 0; used.add(free) } return S.mods }
const plotOpen2 = i => !isCore(i) && !S.mods.some(m => m.slot == i) && !S.orders.some(o => o.slot == i) && !S.sj.some(o => o.slot == i);
export const plotOpen = i => !isCore(i) && !S.mods.some(m => m.slot == i) && !S.orders.some(o => o.slot == i) && !S.sj.some(o => o.slot == i) && near(i).some(j => isCore(j) || S.mods.some(m => m.slot == j));
export const freePlot = i => FILL.map(x => x + i * 15).find(plotOpen);
// swaps runaway cash from the old income bug for a fair amount. Tax leftovers from those years go with it, so no giant bill or endless tax break is left behind
export function fairMoney(x) { S.money = x; S.debt = 0; const big = o => Object.values(o || {}).some(v => Math.abs(v) > 1e17); if (big(S.yr.rev) || big(S.yr.exp) || big(S.yr.cap)) S.yr = newYear(S.yr.y); if (S.nol > 1e17) S.nol = 0; if (S.cred > 1e17) S.cred = 0 }
// ---------- owning the company ----------
// investors pay about 20 times yearly profit, plus the cash in the bank
export const value = () => Math.max(15e8, S.money - S.debt + 20 * Math.max(0, rate() - overhead()));
export const buyback = () => Math.min(.05, 1 - S.stake) * value();
export function buyShares() { const c = buyback(), q = Math.min(.05, 1 - S.stake); if (q <= 0 || S.money < c) return; S.money -= c; S.stake = S.stake + q > .999 ? 1 : S.stake + q; note(`Bought back ${Math.round(q * 100)}% of the company for $${fmt(c)}`) }
// ---------- one step ----------
function step(d) {
  if (yearOf(S.t + d) > S.yr.y) { S.t += d; closeYear() } else S.t += d;
  if (S.run.mobile > phoneMarket() * 1.5) S.run.mobile = target('mobile');      // saves from before the ceiling
  for (const k of ['starlink', 'mobile']) { const g = target(k) - S.run[k]; S.run[k] += g * Math.min(1, d / (g > 0 ? 300 : 90)) }      // customers arrive slowly and leave fast
  const inc = incomes(); for (const k in inc) if (inc[k]) earn(k, inc[k] / YEAR * d);
  const ov = Math.min(overhead() / YEAR * d, Math.max(0, S.money)); if (ov) pay('Overhead', ov);
  if (S.debt > 0) { S.debt *= 1 + TAX.late / YEAR * d; const q = Math.min(S.debt, Math.max(0, S.money - 5e7)); S.debt -= q; S.money -= q; S.n.tax += q; if (S.debt < 1) S.debt = 0 }
  for (const p of S.proj) p.t -= d; for (const p of S.proj.filter(p => p.t <= 0)) { S.proj = S.proj.filter(q => q != p); if (p.many) for (let q = 0; q < p.many; q++) S.pads.push(newPad(+p.id.split(':')[1])); else tech(p.id)?.go(); note(p.n + (p.con ? ' finished' : ' is ready')) }
  { const n = stnsOf('earth').length - 1; S.seat = Math.min(16 + 8 * n, S.seat + d / YEAR * 7 * (1 + .5 * n) * Math.pow(1.06, years())) }
  if (S.prod.shield) { const v = S.gov; if (v.open < 1) { v.wait -= d; const left = room('shield'); if (v.wait <= 0 && left >= 30) { v.size = v.open = Math.min(left, [60, 120, 240][Math.min(2, v.done)]); v.price = 9e6 * Math.pow(.92, v.done); v.t = 900; note('Starshield contract won: ' + v.open + ' satellites at $' + fmt(v.price) + ' each') } }
    else { v.t -= d; if (v.t < 0 && !v.late) { v.late = 1; v.price *= .75; note('Starshield delivery is late. Price cut 25%') } } if (v.open < 1) v.late = 0 }
  S.ground = Math.max(0, S.ground - d);
  for (const f of S.fleet) if (f.rd > 0) f.rd -= d;
  if (S.auto.rep) for (const p of S.pads) if (p.fly <= 0) for (const k of ['B', 'S']) {      // never leave a pad with nothing to fly
    const v = k == 'S' ? variantFor(p.m) : undefined, is = f => f.k == k && f.v == v, gone = f => f.st == 'there' || f.st == 'deep' || S.leo.some(x => x.id == f.id);
    if (veh(k == 'B' ? p.b : p.s)) continue; const got = S.fleet.filter(f => is(f) && !gone(f)).length + S.builds.filter(is).length + S.want.filter(is).length, use = k == 'B' ? S.pads.length : S.pads.filter(q => variantFor(q.m) == v).length;
    if (!got || got < use && S.money > price(k, v) * 3) S.want.push({ k, v }) }
  if (S.builds.length < lines()) { const i = S.want.findIndex(w => order(w.k, w.v)); if (i >= 0) S.want.splice(i, 1) }
  S.builds.slice(0, lines()).forEach(b => b.t -= d);
  for (const b of S.builds.filter(b => b.t <= 0)) { const f = { id: ++S.ser[b.k], k: b.k, v: b.v, blk: b.blk, r: b.r, n: 0, tl: 1, rd: 0, st: 'idle', c: b.c, bk: b.c }; S.fleet.push(f); note(label(f) + ' rolled out of the factory') }
  S.builds = S.builds.filter(b => b.t > 0);
  for (const p of S.pads) {
    if (p.fly > 0) { fly(p, d); continue }
    if (!takeJob(p) && !p.once && S.auto.shift && p.load == 0) shift(p);
    assign(p); if (!p.b || !p.s) continue;
    p.fuel = Math.min(1, p.fuel + d * (1 + .6 * L('gse')) / 24);
    if (p.auto && !(p.m == 'ai' && S.money < reserve())) load(p, AUTO[p.auto] * d / 3);
    if (p.load >= 1 && p.fuel >= 1) launch(p) }
  let gone = 0; const age = l => l.filter(b => (b.t -= d) > 0 || (gone += b.n || 0, false));
  for (const k in S.con4) S.con4[k] = age(S.con4[k]); S.crew = S.crew.filter(c => (c.t -= d) > 0); S.mods = S.mods.filter(c => (c.t -= d) > 0 || (S.gone.push({ slot: c.slot, k: c.k }), S.gone.length > 400 && S.gone.shift(), false));
  if (gone) note(gone + ' satellites reached end of life and deorbited');
  const c = S.con; c.acc += d / YEAR * 2.6 * c.rep * (1 + .08 * years()) * (1 + .5 * L('p2p')); if (c.acc >= 1) { c.acc--; if (c.open < 12) c.open++; else c.rep = Math.max(.4, c.rep - .05) }
  orbit(d); abroad(d); stationWork(d); yardWork(d); ringWork(d); sunWork(d); sciWork(d); farOut(); if (settled() >= canSettle) mile('allw'); docking(d); building(d); living(d); coordinate(); manage(d); for (const k in S.built) { const a = S.wear[k] ?? lifeOf(k); S.wear[k] = a - d; if (a > 0 && a <= d) note('The ' + BASE[k][1].toLowerCase() + ' has worn out and stopped working. Renew it in Bases') }
  const k = costs(); if (k && S.log.length > 4) { if (k.kg < 2700) mile('f9'); if (k.kg < 100) mile('kg100') }
  if (S.money < 3e7 && S.t > (S.round || 0) && !S.pads.some(p => p.fly > 0) && rate() < 6e8) { S.round = S.t + 365; S.money += 12e7; S.stake *= 1 - 12e7 / Math.max(15e8, value()); note('Emergency funding round: +$120M. Your stake falls to ' + Math.round(S.stake * 100) + '%') } }
// when a product is full, lend its pad to the next one that has work, and take it back once there is room
export const LEND = ['shield', 'cust', 'mobile', 'ai'], lendOrder = () => [...(S.lend || []).filter(k => LEND.includes(k)), ...LEND.filter(k => !(S.lend || []).includes(k))];
export const lendFirst = k => { const l = lendOrder(), i = l.indexOf(k); if (i > 0) { l.splice(i, 1); l.splice(i - 1, 0, k); S.lend = l } };
function shift(p) {
  const free = m => PROD[m] ? S.prod[m] && room(m, p) >= 60 && (m != 'ai' || aiWorth() >= satCost('ai') * 1.2) && (m != 'shield' || S.gov.open - flying('shield', p) > 0) : m == 'cust' && S.con.open - reserved(p) > 0;
  if (p.home && free(p.home)) { const h = p.home; setMission(p, h); return }
  if (!PROD[p.m] && !p.home) return; if (free(p.m) || (PROD[p.m] && p.m != 'ai' && p.m != 'shield' && room(p.m, p) >= 1 && !p.home && room(p.m, p) >= manifest(p).n)) return;
  const n = lendOrder().find(m => m != p.m && free(m)); if (n) setMission(p, n, 1) }
export function tick(sec) { let d = sec * D.DAYS_PER_SEC; while (d > 0) { const h = Math.min(.75, d); step(h); d -= h } }

// ---------- saves ----------
export const newPad = (site = 0) => ({ site, no: freeNo(site), m: 'starlink', load: 0, paid: 0, fuel: 0, auto: 0, fly: 0, full: 1, b: 0, s: 0, step: 0, ev: null });
export function fresh() {
  S ??= { pads: [], proj: [] };
  const c = [63e6, 27e6], mk = (k, i) => ({ id: i ? 100024 : 7, k, v: i ? 'cargo' : undefined, blk: 2, r: 0, n: 0, tl: 1, rd: 0, st: 'idle', c: c[i], bk: c[i] });
  return { v: 5, money: 25e7, yr: newYear(2025), years: [], dep: [], nol: 0, cred: 0, debt: 0, stake: 1, proj: [], orders: [], sites: [], zone: { 0: 1 }, wear: {}, scan: null, floor: 0, open: {}, did: [], life: Object.fromEntries(PLACES.map(w => [w, [0, 0]])), dry: Object.fromEntries(PLACES.map(w => [w, 0])), low: {}, prod: { starlink: 1 }, slic: 0, run: { starlink: 0, mobile: 0 }, gov: { open: 0, wait: 0, price: 0, t: 0, done: 0, size: 0 }, seat: 4, t: 0, ids: 0, ser: { B: 7, S: 100024 }, up: {}, own: { cargo: 1 }, fleet: [mk('B', 0), mk('S', 1)], builds: [], want: [], pads: [{ ...newPad(), no: 0 }],
    con4: { starlink: [], shield: [], mobile: [], ai: [] }, mods: [], stns: [{ w: 'earth', o: 0 }], sj: [], far: {}, yards: {}, big: [], sun: { on: 0, col: [], rel: {}, rj: [], clk: 0, flare: -999 }, crew: [], mod: 'hab', depot: { caps: [], prop: 0 }, docks: [], home: [], leo: [], trans: [], w: Object.fromEntries(Object.keys(WORLDS).map(w => [w, { cargo: 0, prop: 0, ships: [], n: 0, crew: [] }])),
    sell: Object.fromEntries(Object.keys(WORLDS).map(w => [w, WORLDS[w].sell ? 20 : 0])), built: {}, con: { open: 1, acc: 0, rep: 1 }, auto: { dir: true, fast: true, shift: true, rep: true, ret: true, dep: true, dock: false }, pol: 0, fix: {}, hist: [], ms: {}, log: [], lt: {}, lic: {}, last: 0, ground: 0,
    n: { fl: 0, bc: 0, sc: 0, sat: 0, cust: 0, prop: 0, peak: 0, tax: 0 } } }
// adds what newer versions need to a v5 save. Bases that already exist start crewed and stocked
export function patch(s) { setState(s); for (const k in s.con4 || {}) { const l = s.con4[k]; if (l.length > 400) { s.con4[k] = []; l.forEach(b => addSats(k, b)) } } s.auto.dir ??= true; s.auto.fast ??= true; s.open ??= {}; s.did ??= []; for (const w in WORLDS) { s.w[w] ??= { cargo: 0, prop: 0, ships: [], n: 0, crew: [] }; s.sell[w] ??= 0; if (s.life) { s.life[w] ??= [0, 0]; s.dry[w] ??= 0 } }
  if (!s.zone) { const old = [0, 0, 1, 2, 2, 3, 3, 3], count = {}; s.zone = { 0: 1 }; s.pads.forEach((p, i) => { p.site = old[i] ?? 3; p.no = count[p.site] = (count[p.site] ?? -1) + 1; s.zone[p.site] ||= 1 }); for (const p of s.proj || []) if (p.id == 'tower') { const q = old[s.pads.length] ?? 3; p.id = 'tower:' + q; p.many = 1; s.zone[q] ||= 1 }
    s.wear = {}; Object.keys(s.built || {}).forEach((k, i) => s.wear[k] = lifeOf(k) * (.45 + i * .05)); s.scan = null }
  if (s.life) return s; const f = fresh(); setState(s); Object.assign(s, { orders: [], sites: [], life: f.life, dry: f.dry, low: {} });
  s.life.st = [...D.LIFE.cap.st]; for (const w of ['moon', 'mars']) { s.w[w].crew ??= []; if (beds(w)) { s.life[w] = [...D.LIFE.cap[w]]; s.w[w].crew.push({ n: beds(w), t: D.LIFE.stay[w] }) } }
  s.pads.forEach(p => { if (p.fly > 0) { if (p.ev?.m == 'stn') { const o = { id: ++s.ids, type: 'mod', to: 'st', k: p.ev.mod, slot: p.ev.slot, st: 'fly', t: 0 }; s.orders.push(o); p.ev.ord = o.id } } else if (p.m == 'stn') { s.money += p.paid || 0; p.paid = p.load = 0; p.m = p.prev || 'starlink'; p.once = 0; s.orders.push({ id: ++s.ids, type: 'mod', to: 'st', k: s.mod, slot: s.slot, st: 'wait', t: 0 }) } });
  for (const j of s.jobs || []) if (j == 'stn') s.orders.push({ id: ++s.ids, type: 'mod', to: 'st', k: s.mod, slot: s.slot, st: 'wait', t: 0 }); else if (j == 'crew') s.orders.push({ id: ++s.ids, type: 'crew', to: 'st', st: 'wait', t: 0 }); delete s.jobs; return s }
// brings a save from the second version (v4) up to date. Cash is cut because prices and income were rebalanced
export function upgrade(o) {
  const f = fresh(), s = Object.assign(f, o, { v: 5, con4: f.con4, n: { ...f.n, ...o.n }, auto: { ...f.auto, ...o.auto } }); setState(s);
  s.money = Math.max(2e8, Math.min(3e9, o.money || 0)); let left = D.SL_CAP[1]; for (const b of [...(o.sats || [])].reverse()) { const n = Math.min(left, b.n); if (n > 0) s.con4.starlink.unshift({ ...b, n }); left -= n }
  s.con4.ai = (o.ai || []).map(b => ({ ...b, g: 1 })); s.n.peak = count('starlink'); if (s.n.peak > D.SL_CAP[0]) s.slic = 1; if (o.up.aisat) s.prod.ai = 1; delete s.up.aisat; delete s.sats; delete s.ai;
  s.pads.forEach(p => { if (p.m == 'ai' && !s.prod.ai) p.m = 'starlink'; if (p.fly <= 0) { p.load = 0; p.paid = 0 } }); s.run.starlink = target('starlink') * .8; s.yr = newYear(yearOf(s.t)); if (!s.mods.every(m => STATION[m.k])) s.mods = []; delete s.life; for (const w of ['moon', 'mars']) s.w[w].crew = []; return patch(s) }
// turns a save from the first version of the game into the new shape
export function convert(o) {
  const s = fresh(), u = o.up || {}, top = (a, b) => Math.min(a || 0, b); s.t = (o.t || 0) + 730;
  s.money = Math.max(25e7, Math.min(5e9, o.money || 0));
  s.up = { rap: Math.max(1, top(u.eng, 4)), blk: 1, tile: top(u.shield, 4), life: top(u.shield, 4), gse: top(Math.max(u.site || 0, u.pump || 0), 5), works: top(u.works, 5), sat: top(u.design, 3) };
  const own = o.own || {}, b = o.built || {}; if (own.tank) s.own.tanker = 1; if (own.moon) s.own.tanker = s.own.depot = s.own.hls = 1; if (own.mars) Object.keys(VARIANT).forEach(k => { if (k != 'deep') s.own[k] = 1 });
  if (b.hab) s.own.crew = 1; const map = { hab: ['hab'], ice: ['pow', 'ice'], lpad: ['pad'], ref: ['lab'], fac: ['lab', 'fac'], rail: ['fac', 'rail'], mhab: ['site', 'mpow', 'mhab'], sab: ['sab'], farm: ['farm'], city: ['town'] };
  for (const k in map) if (b[k]) map[k].forEach(x => s.built[x] = 1);
  s.fleet = []; s.pads = (o.pads || [{}]).slice(0, 8).map(p => Object.assign(newPad(), { auto: top(p.auto, 5) })); delete s.zone; S = s;
  s.pads.forEach(() => { for (const k of ['B', 'S']) s.fleet.push({ id: ++s.ser[k], k, v: k == 'S' ? 'cargo' : undefined, blk: 3, r: s.up.rap, n: 0, tl: 1, rd: 0, st: 'idle', c: price(k, 'cargo'), bk: price(k, 'cargo') }) });
  const n = Math.min(3000, Math.round((o.batch || []).reduce((a, x) => a + (x.k == 'sat' ? x.n : 0), 0))); if (n) s.sats = [{ n, g: 1 + .2 * L('sat'), t: 1200 }];
  if (s.own.tanker && s.own.depot) s.depot.caps.push(1600);
  s.n.fl = 12; s.n.sc = 5; return upgrade(s) }
