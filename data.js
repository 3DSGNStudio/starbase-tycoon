// Every tunable number in the game lives here.
// Tags used in the Money tab: P = published figure, E = outside estimate, A = game assumption.
import * as NEW from './worlds.js';
import * as F from './fields.js';
import * as CL from './clean.js';
export { ZONES, JUNK } from './clean.js';
export { SYSROOM, PERSITE } from './worlds.js';
export const SYS = [...NEW.SYS, ...F.SYS], NEWPLOTS = { ...NEW.PLOTS, ...F.PLOTS }, SMALL = { ...SCI.SMALL, ...F.SMALL }, CRAFT = { ...SCI.CRAFT, ...F.CRAFT, ...CL.CRAFT };
export { FIELDS, STREAMS } from './fields.js';
import * as SCI from './science.js';
export { DARK, PROBE, REACH, EYES, HOMEEYES, EYE } from './science.js';
export const DAYS_PER_SEC = 2;                 // at 1x speed. A year takes about three minutes
export const EPOCH = Date.UTC(2025, 0, 1);     // Block 2 first flew in January 2025
export const YEAR = 365.25;

// tf: sea-level thrust in tonnes-force. isp: sea-level engine measured in vacuum, seconds
export const RAPTOR = [
  { n: 'Raptor 2', tf: 230, isp: 347, cost: 1e6, bad: .012, d: '230 tf, about $1M each' },
  { n: 'Raptor 3', tf: 250, isp: 350, cost: .7e6, bad: .006, price: 28e7, days: 270, d: '250 tf, 1,525 kg, no separate engine heat shield' },
  { n: 'Raptor 3, 280 tf', tf: 280, isp: 350, cost: .5e6, bad: .004, price: 6e8, days: 360, d: 'The thrust SpaceX targeted in April 2024' },
  { n: 'Raptor 3, 300 tf', tf: 303, isp: 351, cost: .35e6, bad: .0025, price: 15e8, days: 540, d: 'The long-term thrust goal. Block 4 needs it' },
  { n: 'LEET-class Raptor', tf: 330, isp: 352, cost: .25e6, bad: .0012, price: 35e8, days: 720, d: 'Full redesign Musk has floated, aimed at very low cost' }];

// bp/sp: booster and ship propellant, bd/sd: dry mass (t), se: ship engines
// Block 2 dry mass is published (85 t). The other two are estimates.
// rs: margin (t) for held-back propellant and hidden mass, solved so the rocket equation gives 35, 100 and 200 t
export const BLOCK = {
  2: { bp: 3400, sp: 1500, bd: 275, sd: 85, rs: 87.7, se: 6, h: 123 },
  3: { bp: 3650, sp: 1600, bd: 275, sd: 100, rs: 32.8, se: 6, h: 124, price: 6e8, days: 400, need: 1 },
  4: { bp: 4050, sp: 2300, bd: 300, sd: 105, rs: 5.8, se: 9, h: 142, price: 4e9, days: 900, need: 3 } };

// dm: change in ship dry mass (t), x: build cost multiple, exp: does not come home by itself
export const VARIANT = {
  cargo:  { n: 'Cargo ship', dm: 0, x: 1, price: 0, d: 'Payload door for Starlink, customer cargo and station modules' },
  tanker: { n: 'Tanker', dm: -5, x: .95, price: 3e8, days: 240, blk: 3, d: 'No payload bay. Delivers its whole payload as propellant' },
  depot:  { n: 'Depot ship', dm: 0, x: 1.5, price: 4e8, days: 300, need: 'tanker', exp: 1, d: 'Insulated, stays in orbit, holds propellant for deep space ships' },
  crew:   { n: 'Crew ship', dm: 25, x: 4, price: 15e8, days: 720, catches: 20, d: 'Life support and cabin. Heavier, so it lifts less' },
  hls:    { n: 'HLS Moon lander', dm: -10, x: 6, price: 9e8, days: 540, need: 'depot', exp: 1, d: 'No flaps or heat shield. Must refuel in orbit' },
  mars:   { n: 'Mars ship', dm: 10, x: 2.5, price: 25e8, days: 720, need: 'hls', exp: 1, d: 'Heat shield for Mars entry. Leaves only in transfer windows' },
  deep:   { n: 'Deep space ship', dm: 20, x: 8, price: 4e10, days: 900, need: 'mars', blk: 4, base: ['town', 'mshop'], exp: 1, d: 'Reactor power, closed-loop life support and storage for years of flight. Refuels at each world on the way out' } };

export const MISSION = {
  starlink: { n: 'Starlink V3', v: 'cargo', ret: 1, p: 1, d: 'Broadband. Subscribers sign up over a year or two' },
  cust:     { n: 'Customer launch', v: 'cargo', ret: 1, d: '$90M a launch, from the contract list' },
  shield:   { n: 'Starshield', v: 'cargo', ret: 1, p: 1, d: 'Government pays on delivery, then a yearly fee' },
  mobile:   { n: 'Starlink Mobile V2', v: 'cargo', ret: 1, p: 1, d: 'Phones. Earns nothing until 300 are up' },
  ai:       { n: 'AI1 compute satellites', v: 'cargo', ret: 1, p: 1, d: 'Expensive, earns at once, chips age fast' },
  sci:      { n: 'Science payload', v: 'cargo', ret: 1, job: 1, d: 'Carries a telescope, a probe or part of one' },
  yard:     { n: 'Shipyard parts', v: 'cargo', ret: 1, job: 1, d: 'Beams and engines for the shipyard' },
  stn:      { n: 'Station module', v: 'cargo', ret: 1, job: 1, d: 'Carries a module you ordered in Station' },
  sup:      { n: 'Station supplies', v: 'cargo', ret: 1, job: 1, d: 'Food and water' },
  cmoon:    { n: 'Moon crew', v: 'crew', job: 1, d: 'Takes people to the Moon base' },
  cmars:    { n: 'Mars crew', v: 'crew', job: 1, d: 'Takes people to the Mars base' },
  tanker:   { n: 'Propellant tanker', v: 'tanker', d: 'Docks with a depot and transfers propellant' },
  depot:    { n: 'Deploy a depot', v: 'depot', d: 'Places a depot in low Earth orbit' },
  crew:     { n: 'Crew rotation', v: 'crew', d: '$55M a seat, needs berths and passengers' },
  moon:     { n: 'Moon cargo', v: 'hls', d: 'Waits in orbit for propellant, then lands' },
  mars:     { n: 'Mars cargo', v: 'mars', d: 'Waits in orbit for propellant and a window' } };

// Launch sites. st: expansion stages, each [pads allowed in all, price, days, what it is]. x: tower price multiple. slow: pad cycle multiple.
// kind: real (flying or being built), plan (reported or announced), idea (a concept). off: where its marker sits on the globe, so close neighbours don't overlap
export const SITES = [
  { n: 'Starbase, Texas', s: 'Starbase', lat: 26, lon: -97.2, lic: 25, x: 1, kind: 'real', off: [-13, 7], names: ['Starbase Pad 2', 'Starbase Pad 1'], d: 'Home base, with two pads', st: [[2, 0, 0, ''], [4, 9e8, 400, 'Two more pads beside the factory']] },
  { n: 'Kennedy Space Center', s: 'LC-39A', lat: 28.6, lon: -80.6, lic: 44, x: 1, kind: 'real', off: [13, -13], names: ['LC-39A', 'LC-39A East'], d: 'The Apollo and Shuttle pad, rebuilt for Starship', st: [[1, 12e7, 120, 'Lease and environmental approval for LC-39A']] },
  { n: 'Cape Canaveral SLC-37', s: 'SLC-37', lat: 28.5, lon: -80.6, lic: 76, x: 1, kind: 'real', off: [17, -3], names: ['SLC-37A', 'SLC-37B'], d: 'Two pads on the old Delta IV site', st: [[2, 25e7, 180, 'Clear the old Delta IV pads']] },
  { n: 'Starbase, Louisiana', s: 'Louisiana', lat: 29.7, lon: -92.4, lic: 200, x: 1, pair: 2, kind: 'plan', off: [-5, -12], d: 'Five complexes with two pads each. The biggest launch site on Earth', st: [[10, 5e9, 900, 'Fuel plant, port and roads for ten pads in Vermilion Parish']] },
  { n: 'Florida expansion', s: 'Florida', lat: 28.4, lon: -80.5, lic: 76, x: 1.1, kind: 'plan', off: [15, 7], d: 'Extra pads at Cape Canaveral', st: [[2, 12e8, 450, 'Two extra pads at Cape Canaveral']] },
  { n: 'Converted oil rigs', s: 'Rig', lat: 26.5, lon: -90, lic: 60, x: 1.5, slow: 1.2, sea: 1, kind: 'idea', off: [0, 9], names: ['Phobos', 'Deimos'], d: 'Two drilling rigs turned into launch pads. SpaceX bought a pair in 2020 and sold them by 2023', st: [[2, 3e9, 500, 'Refit two rigs in the Gulf']] },
  { n: 'Floating spaceport', s: 'Floating', lat: 29, lon: -74, lic: 200, x: 2, slow: 1.1, sea: 1, kind: 'idea', off: [30, 4], d: 'Purpose-built platforms far from any town, so launches face fewer limits', st: [[2, 8e9, 720, 'Design and build the first platform'], [4, 5e9, 400, 'A second platform']] },
  { n: 'Overseas spaceport', s: 'Overseas', lat: -17, lon: 123, lic: 80, x: 1.4, kind: 'idea', off: [0, 0], d: 'A partner site in northern Australia', st: [[2, 6e9, 700, 'Export licences and a partner government']] },
  { n: 'Artificial island', s: 'Island', lat: 24, lon: -76, lic: 400, x: 2.5, pair: 2, sea: 1, kind: 'idea', off: [24, 16], d: 'A fixed island built only for launches. Hugely expensive, with almost no launch limit', st: [[4, 4e10, 1200, 'Dredge and build the island']] }];

// name, [price per level], [what each level is], effect
export const UPS = {
  tile:  { n: 'Heat shield', p: [1e8, 2e8, 4e8, 8e8, 6e9], l: ['Ablative backup layer', 'Gap filler between tiles', 'Curved edge tiles', 'Actively cooled metal panels', 'Self-healing ceramic skin'], e: 'Fewer tiles lost on each entry', reqs: { 4: [['u', 'heat', 2]] } },
  life:  { n: 'Airframe life', p: [15e7, 3e8, 6e8, 12e8, 9e9], l: ['Rated for 20 flights', 'Rated for 35 flights', 'Rated for 60 flights', 'Rated for 100 flights', 'Rated for 200 flights'], e: 'Applies to the whole fleet', reqs: { 4: [['u', 'comp', 2]] } },
  refb:  { n: 'Inspection and refurbishment', p: [8e7, 16e7, 32e7, 64e7, 13e8], l: ['Drone tile scans', 'Robotic tile replacement', 'Engine swap stands', 'On-stand checkouts', 'Fly again in days'], e: 'Vehicles are ready sooner and cost less to turn round' },
  gse:   { n: 'Pad ground systems', p: [8e7, 16e7, 32e7, 64e7, 13e8], l: ['Bigger tank farm', 'Subcooled propellant loading', 'Water-cooled flame trench', 'Faster chopsticks', 'Rapid restack'], e: 'Shorter pad cycle, faster fuelling, cheaper operations' },
  works: { n: 'Starfactory', p: [15e7, 3e8, 6e8, 12e8, 25e8], l: ['Ring automation', 'Second Gigabay', 'In-house forgings', 'Florida factory', 'Moving production line'], e: 'Cheaper airframes, faster builds, one more build line' },
  dock:  { n: 'Orbital docking', p: [12e7, 25e7, 5e8], l: ['Autonomous docking', 'High-flow couplings', 'Settled transfer'], e: 'Level 1 docks tankers by itself. Later levels pump faster and lose less' },
  cryo:  { n: 'Depot insulation', p: [12e7, 25e7, 5e8, 7e9], l: ['Multilayer insulation', 'Sun shade and attitude control', 'Active cryocoolers', 'Zero-loss tanks'], e: 'Less propellant boils off each day', reqs: { 3: [['u', 'cond', 1]] } },
  sat:   { n: 'Starlink payload', p: [3e8, 6e8, 12e8], l: ['Better beam reuse', 'More laser links', 'Higher band spectrum'], e: 'New Starlink satellites carry 20% more per level' },
  mob:   { n: 'Starlink Mobile', p: [8e8, 2e9], l: ['800 MHz spectrum', 'Higher-capacity phone satellites'], e: 'Phone market is 40% bigger per level', prod: 'mobile' },
  chip:  { n: 'AI satellite', p: [12e8, 3e9], l: ['Next chip generation', 'Chips from your own fab'], e: 'New AI satellites compute 25% more and cost 15% less per level', prod: 'ai' },
  food:  { n: 'Life support', p: [6e8, 15e8], l: ['Station gardens and water recycling', 'Greenhouses on other worlds'], e: 'Grow food and recover water away from Earth', own: 'crew' },
  log:   { n: 'Logistics team', p: [7e8, 9e8, 9e8], l: ['Crew planners', 'Supply planners', 'Renewal planners'], e: 'Level 1 books crew flights wherever beds are empty. Level 2 also sends food and water. Level 3 replaces station modules, buildings and relays before they wear out', own: 'crew' },
  aim:   { n: 'AI management', p: [5e9, 8e9, 14e9, 25e9, 4e10, 3e11, 9e11], l: ['Pad and supply monitor', 'Operations analyst', 'Business analyst', 'Programme manager', 'Duty manager', 'Company director', 'Station and shipyard manager'], e: 'Finds bottlenecks and tells you what to do. Each level scans faster, misses less and covers more', prod: 'ai', mw: [200, 450, 900, 1800, 3600, 9000, 15000], days: [400, 480, 560, 640, 720, 1100, 1300], reqs: { 6: [['yard', 1]] }, lastAt: 5, last: ['town', 'mine', 'refin'] },
  nuke:  { n: 'Nuclear transfer stage', p: [4e10, 9e10], l: ['Nuclear thermal engine', 'Nuclear electric engine'], e: 'Deep space ships take 20% less time per level', own: 'deep', days: [900, 1100], real: 'NASA plans to launch SR-1 Freedom, a nuclear electric ship, towards Mars in late 2028' },
  fast:  { n: 'Fast Mars transfers', p: [3e9, 7e9], l: ['Quicker transfer orbits', 'Three month crossings'], e: 'Ships reach Mars 25% sooner per level, but burn more propellant leaving Earth. You can switch it off in Orbit', own: 'mars', days: [400, 500], real: 'A 2025 study found paths that get Starship to Mars in 90 to 104 days' },
  cycl:  { n: 'Mars cycler', p: [18e9], l: ['Crew liner on a permanent loop'], e: 'A big ship loops between Earth and Mars for ever. Crews ride out in small taxis, so each crew trip to Mars needs 40% less propellant', own: 'mars', built: 'mhab', days: [800], real: 'Buzz Aldrin proposed this orbit in 1985, and it is named after him' },
  aero:  { n: 'Aerocapture', p: [25e9], l: ['Braking in an alien sky'], e: 'Ships brake in alien air instead of burning fuel. Trips to Venus, Saturn, Uranus and Neptune take 20% less time and 25% less propellant', own: 'deep', days: [700], real: 'NASA studies show it could cut a trip to Uranus by 40%. No mission has tried it yet' },
  fusion: { n: 'Fusion drive', p: [15e10, 3e11], l: ['First fusion tug', 'Full-power fusion tug'], e: 'Deep space ships take 25% less time per level, and Mars trips 15% less', after: ['nuke', 2], days: [1200, 1400], real: 'Pulsar Fusion is designing Sunbird, a fusion tug it says could halve the trip to Mars. Some experts doubt it' },
  // ---- deep space travel
  anti:  { n: 'Antimatter drive', p: [15e11, 5e12, 15e12], l: ['Antimatter-boosted fusion', 'Pure antimatter engine', 'Antimatter made at the Moon ring'], e: 'Deep space ships take 15% less time per level', after: ['fusion', 2], reqs: { 2: [['data', 5]] }, days: [1500, 1800, 2000], real: 'All the antimatter ever made could not boil a cup of tea. NASA has paid for early studies of engines that would use it' },
  ion:   { n: 'Cargo tugs', p: [6e9, 2e10], l: ['Solar electric tug', 'Heavy cargo tug'], e: 'Slow, thrifty tugs carry fuel ahead, so cargo ships leaving Earth need 8% less propellant per level', own: 'mars', days: [450, 600], real: 'NASA\'s Dawn probe used ion engines to visit both Vesta and Ceres. Its team says no other engine could have done it' },
  torp:  { n: 'Crew hibernation', p: [3e10], l: ['Sleeper crews'], e: 'Crews sleep through the trip in small pods, so crew flights to Mars and beyond need 30% less propellant', dep: 'grav', days: [800], real: 'A European Space Agency study found that sleeping crews could make a Mars ship a third lighter' },
  sail:  { n: 'Solar sails', p: [2e9, 8e9, 25e9], l: ['Test sail in Earth orbit', 'Sails between the planets', 'Sun-diving sail'], e: 'Satellites climb the last stretch on sunlight, so launching them at other worlds burns 15% less propellant per level', own: 'depot', days: [360, 480, 600], real: 'NASA has been testing a solar sail in orbit since 2024, on booms 75% lighter than metal ones' },
  edge:  { n: 'Edge probe', p: [15e9], l: ['Sail probe to interstellar space'], e: 'A sail dives past the Sun, then races out at 20 times the Earth-Sun distance each year. It passes Pluto in two years and leaves the Sun\'s bubble in six', after: ['sail', 3], days: [500], real: 'Studies say sails like this could reach Jupiter in about two years. Voyager 1 took 35 years to leave the Sun\'s bubble' },
  lens:  { n: 'Solar lens telescope', p: [12e10], l: ['Telescope at the Sun\'s focus'], e: 'Far out, the Sun\'s gravity bends light like a giant lens. A telescope there could map a planet of another star. It takes 22 years to arrive', after: ['edge', 1], reqs: { 0: [['u', 'intf', 2], ['sci', 2500]] }, days: [900], real: 'A NASA-funded team has studied this since 2017. The focus starts at 550 times the Earth-Sun distance' },
  star:  { n: 'Laser star probe', p: [6e11], l: ['Tiny sails pushed by a giant laser'], e: 'Lasers push thin sails to a fifth of the speed of light. They reach Proxima in 21 years, and their pictures take 4 more to come home', after: ['lens', 1], also: ['laser', 1], days: [1300], real: 'Breakthrough Starshot set out to do this in 2016. Its funding has since dried up' },
  ark:   { n: 'Interstellar ark', p: [2e13, 2e14, 2e15], l: ['Frame, spun for gravity', 'Farms and homes for thousands', 'Engines, fuel and crew'], e: 'A ship the size of a city, for a trip of 42 years at a tenth of light speed. The last thing a space company could build', after: ['anti', 2], also: ['star', 1], reqs: { 1: [['yard', 2]], 2: [['yard', 3]] }, days: [2000, 2000, 2400], real: 'A 58 km ship for 2,400 people, called Chrysalis, won a design contest for this in 2025. Its trip would take 400 years' },
  // ---- materials science. reqs[level]: what that level needs, checked by need1() in sim.js
  comp:  { n: 'Carbon composites', p: [3e9, 12e9, 5e10], l: ['Woven frames and tanks', 'Whole decks without bolts', 'Nanotube fibre'], e: 'Lighter ships, so every launch carries 4% more per level', blk: 3, days: [450, 600, 800], reqs: { 2: [['mw', 500]] }, real: 'SpaceX first planned Starship in carbon fibre, then chose steel. Rocket Lab\'s Neutron is built from it' },
  heat:  { n: 'Heat-proof ceramics', p: [4e9, 16e9, 7e10], l: ['Ultra-hot ceramics', 'Carbon that takes 2,000 degrees', 'Sun-facing shields'], e: 'Engines fail 20% less often per level. Also opens hotter reactors, better tiles and flights close to the Sun', after: ['tile', 3], days: [500, 700, 900], reqs: { 2: [['mw', 1000]] }, real: 'The carbon shield on NASA\'s Parker Solar Probe reaches about 1,400 \u00b0C, while the craft behind it stays near 30 \u00b0C' },
  rad:   { n: 'Radiation-proof electronics', p: [5e9, 2e10], l: ['Shielded chips', 'Memory that repairs itself'], e: 'Satellites and station modules beyond Earth last 20% longer per level', own: 'mars', days: [480, 650], real: 'NASA\'s Europa Clipper keeps its computers inside a thick metal vault' },
  aman:  { n: 'Automated factories', p: [5e9, 18e9, 8e10], l: ['Robot assembly lines', 'Factories that run in the dark', 'Lines that check themselves'], e: 'Satellites, and ships built in orbit, cost 8% less to make per level', after: ['works', 3], days: [450, 620, 820], reqs: { 1: [['mw', 200]], 2: [['mw', 2000]] }, real: 'SpaceX said in 2025 that its factory near Seattle makes about 70 Starlink satellites a week' },
  ore:   { n: 'Space metals', p: [8e9, 4e10], l: ['Moon soil furnace', 'Weightless smelting'], e: 'Metal comes from asteroids and moons, so ships built in orbit need 20% fewer tonnes sent up per level', built: 'shop', days: [600, 850], reqs: { 1: [['u', 'heat', 1]] }, real: 'Blue Origin has made solar cells from imitation Moon dust, along with iron, silicon and aluminium' },
  asm:   { n: 'Robotic assembly', p: [6e9, 3e10], l: ['Robots that join beams', 'Trusses a kilometre long'], e: 'New station cores and modules are built 20% faster per level, and it opens the way to an orbital shipyard', own: 'depot', days: [500, 750], reqs: { 1: [['u', 'comp', 1]] }, real: 'In November 2026 DARPA and Caltech showed the first automatic assembly of a structure in space' },
  yard:  { n: 'Orbital shipyards', p: [1e11, 3e11, 9e11], l: ['Dry dock in Earth orbit', 'Yards at the Moon and Mars', 'Yards beyond Mars'], e: 'Factories in orbit that build ships too big or too delicate to launch', after: ['asm', 2], days: [900, 1000, 1200], reqs: { 0: [['u', 'comp', 2], ['u', 'aman', 1], ['b', 'shop'], ['stn', 2], ['dep', 2], ['fl', 500]], 1: [['u', 'ore', 1], ['yard', 1]], 2: [['u', 'ore', 2], ['u', 'rad', 1], ['yard', 2]] }, real: 'The Space Station took over 40 flights and 13 years to put together, because no rocket could lift it whole' },
  // ---- power
  cond:  { n: 'Superconductors', p: [8e9, 4e10], l: ['Superconducting tape', 'Loss-free power lines'], e: 'Every solar truss and reactor on a station runs one more module per level', after: ['react', 1], days: [600, 900], reqs: { 1: [['mw', 1000]] }, real: 'In 2021 a superconducting magnet built for fusion power reached 20 tesla, a record for its kind' },
  beam:  { n: 'Power beaming', p: [5e10, 2e11, 6e11], l: ['Test beam to the ground', 'Beams between worlds', 'Self-aiming beams'], e: 'Sends power without wires. Level 3 gets 30% more of it to the far end', after: ['cond', 1], days: [700, 900, 1100], reqs: { 1: [['u', 'cond', 2], ['u', 'laser', 1]], 2: [['u', 'rad', 2]] }, real: 'In 2023 a Caltech satellite beamed power across space, and a faint signal of it down to the campus roof' },
  rely:  { n: 'Power relays', p: [2e11, 8e11], l: ['Relays as far as Ceres', 'Relays to Jupiter and Saturn'], e: 'Stations that catch a beam and pass it on. Each world needs several to stay covered', after: ['beam', 2], days: [900, 1200], reqs: { 1: [['w', 'callisto'], ['u', 'beam', 3]] }, real: 'A beam spreads as it travels, so each relay has to be many kilometres wide' },
  coll:  { n: 'Sun collectors', p: [5e11, 2e12, 8e12], l: ['First ring, up to 60', 'Dense ring, up to 300', 'Swarm, up to 1,500'], e: 'Satellites that fly where sunlight is 100 times stronger, and beam home a gigawatt each. The first step to a Dyson swarm', after: ['rely', 1], days: [1200, 1400, 1800], reqs: { 0: [['u', 'heat', 3], ['u', 'sail', 3], ['ship', 'tend', 1], ['fl', 1500]], 1: [['u', 'aman', 3], ['ship', 'tend', 2]], 2: [['u', 'rad', 2], ['yard', 2], ['ship', 'tend', 4]] }, real: 'A 2024 NASA study found that even solar power sent down from Earth orbit would cost more than power made on the ground, unless prices fall a lot' },
  // ---- fundamental physics, the collider ring, and what its data makes possible
  phys:  { n: 'Particle physics', p: [2e10, 9e10, 3e11], l: ['Muon cooling test', 'Compact plasma injector', 'Beams across open space'], e: 'Fundamental research. Science agencies pay grants of $4B a year per level, and it leads to a collider round the Moon', after: ['cond', 1], days: [700, 900, 1200], reqs: { 1: [['mw', 2000]], 2: [['u', 'cond', 2], ['mw', 8000]] }, real: 'The Large Hadron Collider is 27 km round, and the ring CERN hopes to build next would be about 91 km' },
  ring:  { n: 'Moon collider', p: [2e12], l: ['Ring design and magnet prototypes'], e: 'Lets you build a ring of magnet stations round the Moon. Its data opens research that nothing else can', after: ['phys', 3], days: [1800], reqs: { 0: [['u', 'heat', 3], ['u', 'rad', 2], ['u', 'aman', 3], ['u', 'asm', 2], ['yardat', 'moon'], ['stnat', 'moon', 2], ['full', 'moon']] }, real: 'In 2021 two physicists proposed a ring round the Moon, about 11,000 km long, with a thousand times the energy of CERN\'s collider' },
  smat:  { n: 'Designer matter', p: [3e12, 12e12], l: ['Alloys planned atom by atom', 'Crystals that heal'], e: 'Buildings on every other world last 25% longer per level', after: ['ring', 1], days: [1400, 1800], reqs: { 0: [['data', 2]], 1: [['data', 8]] }, real: 'Particle beams are already used to toughen plastics and to make computer chips' },
  mucat: { n: 'Muon fusion', p: [4e12, 15e12], l: ['Pocket fusion cells', 'Muon-driven ship reactors'], e: 'Tiny fusion reactors make fuel stops go further. Ships need 12% less propellant per level to refuel on the way and to fly home', after: ['ring', 1], days: [1500, 1900], reqs: { 0: [['u', 'fusion', 2], ['data', 3]], 1: [['data', 10]] }, real: 'Muons were first seen to trigger fusion in 1956. Each one manages about 150 reactions before it is lost, which is not quite enough' },
  simlab: { n: 'Simulated laboratories', p: [2e12, 9e12], l: ['AI trained on collider data', 'Whole experiments in software'], e: 'Every research project takes 10% less time per level', after: ['ring', 1], days: [1200, 1600], reqs: { 0: [['data', 1], ['mw', 15000]], 1: [['data', 6], ['mw', 20000]] }, real: 'CERN\'s detectors already use AI to choose, within a millionth of a second, which collisions to keep' },
  react: { n: 'Surface reactors', p: [4e9, 14e9, 6e10], l: ['100 kilowatt reactor', 'Megawatt reactor', 'Ten megawatt reactor'], e: 'Oxygen and propellant plants on every world make 35% more per level', own: 'hls', days: [500, 700, 900], reqs: { 2: [['u', 'heat', 2]] }, real: 'NASA wants a 100 kilowatt reactor on the Moon by 2030' },
  print: { n: '3D-printed buildings', p: [3e9, 1e10], l: ['Printed walls and pads', 'Whole buildings from local soil'], e: 'Buildings on other worlds cost 12% less and need 20% fewer tonnes from Earth per level', own: 'hls', days: [420, 560], real: 'NASA gave ICON $57M to build with Moon dust, in a contract that runs to 2028' },
  bots:  { n: 'Humanoid robots', p: [5e9, 16e9], l: ['Robot helpers', 'Robot work crews'], e: 'Bases keep more of their output when beds are empty: 15% more per level', own: 'mars', days: [450, 600], real: 'Musk plans to send Tesla Optimus robots on the first Starships to Mars' },
  laser: { n: 'Deep space laser links', p: [6e9, 5e12], l: ['Laser ground stations', 'Neutrino links that pass through the Sun'], e: 'Satellites around other worlds earn 25% more per level', own: 'mars', days: [500, 1500], reqs: { 1: [['data', 4]] }, real: 'NASA\'s laser test on the Psyche probe sent data at least 10 times faster than radio. In 2012 Fermilab sent a word through solid rock with neutrinos' },
  serv:  { n: 'Satellite servicing', p: [15e8, 5e9], l: ['Refuelling robots', 'Repair robots'], e: 'New Starlink, Mobile and Starshield satellites last one year longer per level. AI satellites do not gain, because their chips go out of date first', own: 'depot', days: [360, 480], real: 'A servicing robot launched in July 2026 to add six years or more to old satellites' },
  p2p:   { n: 'Rocket cargo', p: [8e8, 3e9], l: ['Military deliveries', 'Express freight'], e: 'Customer contracts arrive 50% faster per level', blk: 3, days: [360, 480], real: 'The US Air Force tested a rocket cargo pod on a SpaceX capsule in October 2026' },
  grav:  { n: 'Artificial gravity', p: [8e9], l: ['Spinning living quarters'], e: 'Crews stay healthy for longer, so tours on the Moon and beyond last 50% longer', dep: 'food', days: [600], real: 'Vast plans a 100 metre spinning station, launched on Starship, in the 2030s' },
  air:   { n: 'On-site propellant', p: [3e8, 9e8], l: ['Air separation plant', 'Gas pipeline'], e: 'Fuelling and running each launch costs 20% less per level', days: [300, 420], real: 'SpaceX is building an oxygen plant at Starbase and plans Starpipe, its own gas pipeline' },
  team:  { n: 'Engineering teams', p: [2e8, 6e8, 18e8], l: ['Second team', 'Third team', 'Fourth team'], e: 'Runs one more research project at once. Adds $40M a year in salaries' }, ...SCI.UPS, ...F.UPS, ...CL.UPS };
// ---------- shipyards in orbit ----------
// c, hull: price of the yard and of its ships. t: build time. lv: research level that allows it
export const YARD = {
  earth: { lv: 1, c: 1, hull: 1, t: 1, d: 'Every beam comes up on Starship, so it keeps your pads busy' },
  moon: { lv: 2, c: 1.4, hull: .82, t: 1.1, d: 'The base below smelts metal and throws it up in weak gravity, so ships cost less' },
  mars: { lv: 2, c: 1.8, hull: .85, t: 1.15, d: 'Metal from the ore mine, and close to the traffic for the outer worlds' },
  ceres: { lv: 3, c: 2.2, hull: .7, t: 1.2, d: 'Surrounded by metal, with almost no gravity to fight' },
  callisto: { lv: 3, c: 2.8, hull: .8, t: 1.3, d: 'The harbour for everything around Jupiter' },
  titan: { lv: 3, c: 3.4, hull: .8, t: 1.4, d: 'Plastics from the air and ice for shielding' } };
// name, what it does, $, tonnes of parts, days, how many
export const YPART = {
  core: ['Dock frame', 'The frame, with the first ship bay', 8e10, 1500, 700, 1], slip: ['Ship bay', 'Builds one more ship at the same time', 4e10, 600, 360, 2],
  crane: ['Robot cranes', 'Ships are finished 25% sooner', 2e10, 200, 240, 3], forge: ['Foundry', 'Casts beams on the spot, so ships need 30% fewer tonnes sent up', 5e10, 500, 420, 1] };
// Ships that could never be launched whole. m: tonnes of parts. t: days to build. life: years. inc: $ a year. max: how many there is work for, plus per more for every world you settle. full: how many earn in full. The rest earn half
export const BIG = {
  tank: { n: 'Giant depot', c: 4e10, m: 900, t: 420, life: 25, inc: 0, max: 6, per: 0, d: 'Holds 12,000 t more propellant in Earth orbit' },
  haul: { n: 'Ore hauler', c: 7e10, m: 1200, t: 540, life: 25, inc: 1e10, max: 20, per: 5, full: 40, reqs: [['b', 'c_port']], d: 'Tows ore between worlds and never lands. Mining rigs give work to more of them' },
  liner: { n: 'Crew liner', c: 9e10, m: 1000, t: 600, life: 25, inc: 8e9, max: 8, per: 2, full: 20, reqs: [['u', 'grav', 1], ['b', 'mhab']], d: 'Spins for gravity. Each one cuts the propellant that crew flights beyond the Moon need' },
  clip: { n: 'Fusion clipper', c: 25e10, m: 1500, t: 800, life: 25, inc: 14e9, max: 6, per: 1, full: 16, reqs: [['u', 'fusion', 1]], d: 'A kilometre long, and too frail to launch. Each one shortens trips by Deep space ships' },
  frt: { n: 'Deep freighter', c: 14e10, m: 1800, t: 700, life: 30, inc: 6e9, max: 8, per: 2, full: 25, reqs: [['u', 'nuke', 1], ['w', 'ceres']], d: 'Carries building parts between worlds. Each one cuts the propellant that Deep space cargo flights need. Every four can supply one more site around Uranus and around Neptune' },
  tend: { n: 'Solar tender', c: 12e10, m: 800, t: 500, life: 20, inc: 0, max: 16, per: 0, reqs: [['u', 'heat', 2]], d: 'Carries sun collectors into place and repairs them behind a heat shield' } };
// ---------- the collider ring round the Moon ----------
// Ten stages, each built by the lunar shipyard from parts the Moon base sends up. A solid ring would drift and crash, so it is a chain of magnet stations that steer themselves.
// c: $ a stage. m: tonnes. t: days. up: upkeep a year on its own reactors, or on power from the Sun. spare: tonnes of parts a year
export const RING = { stages: ['First arc', 'Second arc', 'Third arc', 'Fourth arc', 'Fifth arc', 'Sixth arc', 'Seventh arc', 'Last arc', 'Plasma injector', 'Two giant detectors'], c: [6e11, 6e11, 6e11, 6e11, 6e11, 6e11, 6e11, 6e11, 9e11, 13e11], m: 3000, t: 420, up: [28e10, 12e10], spare: 400 };
// ---------- power from the Sun ----------
// need: relays for full cover. c: price of one. eff: share of the power that arrives. want: gigawatts the bases there can use. via: the world the beam passes through
export const NET = {
  mercury: { lv: 1, need: 3, c: 9e9, eff: .36, want: 12 }, venus: { lv: 1, need: 4, c: 8e9, eff: .32, want: 15 },
  moon: { lv: 1, need: 2, c: 6e9, eff: .28, want: 8 }, mars: { lv: 1, need: 6, c: 12e9, eff: .2, want: 30 }, ceres: { lv: 1, need: 4, c: 2e10, eff: .15, want: 15, via: 'mars' },
  callisto: { lv: 2, need: 8, c: 3e10, eff: .08, want: 20, via: 'ceres', also: 'its neighbours' }, titan: { lv: 2, need: 10, c: 4e10, eff: .045, want: 25, via: 'callisto', also: 'its neighbours' }, earth: { lv: 1, need: 4, c: 6e9, eff: .3, want: Infinity } };
// max: collectors allowed by research level. c: $ each. run: how many one tender carries. days: between its trips. prop: tonnes of propellant a trip. life: years. care: how many one tender can look after
// mwh: $ for a megawatt hour sold on Earth. boost: extra output at a base with all the power it wants
export const SUN = { max: [0, 60, 300, 1500], c: 1e9, run: 6, days: 120, prop: 200, life: 15, care: 200, mwh: 60, boost: .6, relayLife: 15 };
// Craft sent out of the solar system once their research is done. v: Earth-Sun distances (AU) a year. lv: research level that launches it.
// stops: [years after launch, milestone, what happens]. inc: $ a year on the way, then after the last stop
export const LY = 63241, FAR = {
  edge: { n: 'Edge probe', v: 20, lv: 1, inc: [4e8, 6e8], stops: [[2, 'pluto', 'passes Pluto'], [6, 'helio', 'leaves the Sun\'s bubble']] },
  lens: { n: 'Solar lens telescope', v: 25, lv: 1, end: 900, inc: [2e8, 8e9], stops: [[22, 'focus', 'reaches the Sun\'s focus']] },
  star: { n: 'Laser star probe', v: 12648, lv: 1, inc: [0, 6e9], stops: [[21.2, 'prox', 'flies past Proxima'], [25.4, 'proxpic', 'its pictures reach Earth']] },
  ark: { n: 'Interstellar ark', v: 6324, lv: 3, end: 268142, inc: [0, 0], stops: [[42.4, 'arkin', 'arrives at Proxima']] } };
export const BUILT = ['refb', 'gse', 'works', 'air'];      // facility upgrades: construction crews, not research teams

// AI manager by level. run: MW it uses. every: days between scans. show: tips at once. acc: share of problems it spots and ranks correctly.
// cats: what it understands so far
export const AIM = [
  { run: 60, every: 60, show: 3, acc: .6, cats: ['pads', 'life'], d: 'Pads, vehicles and supplies' },
  { run: 130, every: 30, show: 5, acc: .75, cats: ['fuel', 'tech'], d: 'Propellant, research and construction. Adds one-tap buttons' },
  { run: 260, every: 14, show: 8, acc: .87, cats: ['prod', 'station'], d: 'Products, contracts and the station' },
  { run: 500, every: 5, show: 12, acc: .95, cats: ['base', 'money'], d: 'Moon, Mars, tax and launch sites' },
  { run: 900, every: 1, show: 40, acc: 1, cats: [], d: 'Can carry out urgent tasks by itself, as long as they are not purchases' },
  { run: 2500, every: 1, show: 60, acc: 1, cats: [], d: 'Runs day-to-day operations: pad jobs, crews, supplies, tankers and replacements. It never buys anything new' },
  { run: 6000, every: 1, show: 60, acc: 1, cats: [], d: 'Keeps every station whole and every shipyard busy. It is the only level that spends your money, within limits you set' }];
export const WEAR = { renew: .4 };      // building life in years, and the share of price and parts a renewal needs

// world, name, effect, cost, tonnes, prerequisite, income per year
export const BASE = {
  hab:   ['moon', 'Crewed outpost', 'First crewed landing and surface services', 2e9, 60, '', 5e8],
  pow:   ['moon', 'Polar solar and fission power', 'Runs everything that follows', 1e9, 60, 'hab', 0],
  ice:   ['moon', 'Polar oxygen plant', 'Makes 2 t of liquid oxygen a day, so landers fly home and get reused', 2e9, 120, 'pow', 0],
  pad:   ['moon', 'Sintered landing pads', 'Safer landings and more paying cargo', 1e9, 80, 'ice', 3e8],
  lab:   ['moon', 'Science and mining district', 'Drills, labs and visiting crews', 3e9, 150, 'ice', 12e8],
  shop:  ['moon', 'Regolith workshop', 'Makes building parts on site, so later buildings need no delivery flights', 25e8, 120, 'ice', 0],
  grow:  ['moon', 'Moon greenhouse', 'Grows food for 15 people', 15e8, 100, 'lab', 0],
  fac:   ['moon', 'Satellite factory', 'Builds AI satellites from lunar silicon and aluminium', 8e9, 300, 'lab', 1e9],
  rail:  ['moon', 'Mass driver', 'Throws 200 finished AI satellites a year off the Moon', 15e9, 500, 'fac', 0],
  site:  ['mars', 'Robotic site survey', 'Finds ice and proves the landing zone', 1e9, 50, '', 2e8],
  mpow:  ['mars', 'Solar field', 'Power for propellant production', 2e9, 150, 'site', 0],
  well:  ['mars', 'Ice well', 'Melts buried ice into drinking water', 1e9, 60, 'mpow', 0],
  sab:   ['mars', 'Sabatier propellant plant', 'Makes 1.3 t a day of methane and oxygen, so ships fly home', 3e9, 150, 'mpow', 0],
  mhab:  ['mars', 'First crewed base', 'Settlers arrive once a way home exists', 6e9, 200, 'sab', 1e9],
  mshop: ['mars', 'Mars workshop', 'Makes building parts on site, so later buildings need no delivery flights', 3e9, 150, 'mhab', 0],
  farm:  ['mars', 'Greenhouses', 'Grows food for 25 people', 5e9, 250, 'mhab', 1e9],
  town:  ['mars', 'Growing town', 'The start of a city', 2e10, 1000, 'farm', 6e9],
  mine:  ['mars', 'Ore mine', 'Iron, silicon and more ice for the workshop', 12e9, 400, 'mshop', 3e9],
  refin: ['mars', 'Propellant refinery', 'Makes 6 t a day and stores far more, enough to fuel ships going further out', 2e10, 600, 'mine', 0],
  c_site: ['ceres', 'Prospector landers', 'Robots map ice and brine near Occator crater, with a small reactor', 8e9, 80, '', 5e8],
  c_ice:  ['ceres', 'Ice and brine mine', 'Water, plus 5 t of propellant a day for ships heading to Jupiter', 2e10, 100, 'c_site', 0],
  c_hab:  ['ceres', 'Crew outpost', 'Six people who keep the machines running', 3e10, 150, 'c_ice', 1e9],
  c_shop: ['ceres', 'Metal foundry', 'Makes building parts from asteroid metal, so later buildings need no delivery flights', 25e9, 150, 'c_ice', 0],
  c_grow: ['ceres', 'Hydroponic farm', 'Grows food for 10 people under lamps', 15e9, 80, 'c_hab', 0],
  c_port: ['ceres', 'Belt mining port', 'Ships water and metals across the inner solar system', 6e10, 300, 'c_shop', 9e9],
  j_site: ['callisto', 'Landing relay', 'Beacons, a reactor and a radio link home', 1e10, 60, '', 5e8],
  j_ice:  ['callisto', 'Ice propellant plant', 'Water, plus 6 t of propellant a day for ships heading to Saturn', 3e10, 120, 'j_site', 0],
  j_hab:  ['callisto', 'Callisto base', 'Eight people, safely outside the worst of the radiation', 5e10, 180, 'j_ice', 2e9],
  j_shop: ['callisto', 'Callisto workshop', 'Makes building parts on site', 4e10, 150, 'j_ice', 0],
  j_grow: ['callisto', 'Callisto greenhouse', 'Grows food for 15 people', 3e10, 100, 'j_hab', 0],
  j_hub:  ['callisto', 'Jupiter science hub', 'Runs every probe and rover around Jupiter', 9e10, 300, 'j_shop', 12e9],
  e_site: ['europa', 'Hardened lander', 'Robots only. The radiation here would kill a person within days', 2e10, 60, '', 1e9],
  e_melt: ['europa', 'Melt probe', 'A nuclear-heated probe works down through kilometres of ice', 6e10, 100, 'e_site', 0],
  e_lab:  ['europa', 'Ocean laboratory', 'Explores the hidden ocean, controlled from Callisto', 15e10, 150, 'e_melt', 16e9],
  t_site: ['titan', 'Dune explorers', 'Rotorcraft scout the dunes and lakes', 2e10, 60, '', 1e9],
  t_meth: ['titan', 'Lake methane harvester', 'Pumps methane from the lakes and splits ice for oxygen: 8 t of propellant a day', 6e10, 150, 't_site', 0],
  t_hab:  ['titan', 'Titan outpost', 'Twelve people. The thick air blocks radiation, so no pressure suit is needed, only warmth and oxygen', 1e11, 200, 't_meth', 4e9],
  t_shop: ['titan', 'Polymer workshop', 'Makes plastic and building parts from the air', 8e10, 150, 't_meth', 0],
  t_grow: ['titan', 'Titan greenhouse', 'Grows food for 40 people', 5e10, 120, 't_hab', 0],
  t_town: ['titan', 'Titan settlement', 'The furthest permanent home people have built', 6e11, 1500, 't_grow', 5e10],
  n_site: ['enceladus', 'Plume sampler', 'Flies through the ice plumes and tests them for life', 3e10, 50, '', 2e9],
  n_lab:  ['enceladus', 'Plume laboratory', 'A robotic lab beside the tiger stripes, controlled from Titan', 18e10, 150, 'n_site', 18e9] };
// what a building provides: beds, food and water in tonnes a day, propellant in tonnes a day
export const ROLE = { hab: { beds: 6 }, lab: { beds: 6 }, grow: { food: .03 }, ice: { water: .06, prop: 2 }, mhab: { beds: 8 }, mshop: { beds: 4 }, farm: { food: .05 }, well: { water: .09 }, sab: { prop: 1.3 }, refin: { prop: 6 },
  c_ice: { water: .06, prop: 5 }, c_hab: { beds: 6 }, c_grow: { food: .02 }, j_ice: { water: .08, prop: 6 }, j_hab: { beds: 8 }, j_grow: { food: .03 }, t_meth: { water: .15, prop: 8 }, t_hab: { beds: 12 }, t_grow: { food: .08 }, t_town: { beds: 20 } };
// which picture a building uses when it has none of its own
export const BPIC = { refin: 'sab', c_site: 'site', c_ice: 'ice', c_hab: 'hab', c_shop: 'shop', c_grow: 'grow', c_port: 'pad', j_site: 'site', j_ice: 'ice', j_hab: 'hab', j_shop: 'shop', j_grow: 'grow', j_hub: 'lab', e_site: 'site', e_melt: 'drill', e_lab: 'lab', t_site: 'site', t_meth: 'lake', t_hab: 'mhab', t_shop: 'mshop', t_grow: 'farm', t_town: 'town', n_site: 'site', n_lab: 'lab' };

Object.assign(BASE, NEW.BASES); Object.assign(ROLE, NEW.ROLES); Object.assign(BPIC, NEW.PICS);
Object.assign(BASE, F.BASES); Object.assign(BPIC, F.PICS);

// ship: variant that flies there. T: days one way. syn: days between launch windows, w0: day of the first. dv, m: burn from Earth orbit (km/s) and mass (t).
// via, hop: where it refuels on the way, and the tonnes it takes there. plant: building that fuels the trip home, ret: tonnes for that. lead: days ahead to send supplies.
// boss: world whose crew runs the robots here. at: base position on its globe (lat, lon). day: orbit in days, for the solar map
export const WORLDS = {
  moon:      { s: 'Moon', n: 'the Moon', of: 'Earth', ship: 'hls', T: 5, syn: 0, ret: 290, plant: 'ice', shop: 'shop', fuel: 'oxygen', cap: 2000, sell: 12, lead: 150, stay: 365, food: [12, 21], wear: 18, at: [-88, 0], mile: 'mland', d: 'Polar ice, sunlight and NASA contracts' },
  mars:      { s: 'Mars', n: 'Mars', ship: 'mars', T: 200, syn: 780, w0: 685, dv: 5, m: 195, ret: 680, plant: 'sab', shop: 'mshop', fuel: 'propellant', cap: 3000, big: 'refin', sell: 10, lead: 1100, stay: 1560, food: [40, 70], wear: 22, at: [39, -170], mile: 'rland', d: 'The main goal, and the fuel stop for everything beyond' },
  ceres:     { s: 'Ceres', n: 'Ceres', ship: 'deep', T: 480, syn: 467, w0: 200, dv: 5.2, m: 225, via: 'mars', hop: 800, ret: 420, plant: 'c_ice', shop: 'c_shop', fuel: 'propellant', cap: 8000, lead: 1300, stay: 1800, food: [30, 52], wear: 25, at: [18, -118], mile: 'cland', open: { c: 5e10, t: 720, need: ['town', 'mshop'], prop: ['mars', 1500] }, d: 'The largest asteroid. Weak gravity, plenty of ice, and a fuel stop on the way to Jupiter' },
  callisto:  { s: 'Callisto', n: 'Callisto', of: 'Jupiter', ship: 'deep', T: 950, syn: 399, w0: 90, dv: 5.2, m: 225, via: 'ceres', hop: 1000, ret: 700, plant: 'j_ice', shop: 'j_shop', fuel: 'propellant', cap: 8000, lead: 2000, stay: 2500, food: [55, 95], wear: 25, at: [15, -56], mile: 'jland', open: { c: 1e11, t: 900, need: ['c_ice'], prop: ['ceres', 1500], nuke: 1 }, d: 'Outside the worst of Jupiter\'s radiation, so it is where people live' },
  europa:    { s: 'Europa', n: 'Europa', of: 'Jupiter', ship: 'deep', T: 950, syn: 399, w0: 90, dv: 5.2, m: 225, via: 'ceres', hop: 1100, boss: 'callisto', wear: 15, cap: 0, food: [0, 0], stay: 0, lead: 0, at: [10, 87], mile: 'eland', open: { c: 8e10, t: 700, need: ['j_hab'] }, d: 'An ocean under the ice, and the best place to look for life. Too much radiation for crews' },
  titan:     { s: 'Titan', n: 'Titan', of: 'Saturn', ship: 'deep', T: 1900, syn: 378, w0: 40, dv: 5.2, m: 225, via: 'callisto', hop: 1300, ret: 900, plant: 't_meth', shop: 't_shop', fuel: 'propellant', cap: 9000, lead: 3600, stay: 5000, food: [130, 230], wear: 25, at: [70, 112], mile: 'tland', open: { c: 2e11, t: 1100, need: ['j_hab', 'j_ice'], prop: ['callisto', 2500], nuke: 2 }, d: 'Thick air and lakes of methane. The best long-term home beyond Mars' },
  enceladus: { s: 'Enceladus', n: 'Enceladus', of: 'Saturn', ship: 'deep', T: 1900, syn: 378, w0: 40, dv: 5.2, m: 225, via: 'callisto', hop: 1400, boss: 'titan', wear: 15, cap: 0, food: [0, 0], stay: 0, lead: 0, at: [-78, 0], mile: 'nland', open: { c: 12e10, t: 700, need: ['t_hab'] }, d: 'Plumes of ocean water spray into space, ready to sample' } };

// Every world has a fixed number of places worth building on. The first is the main base.
// sites: [name, lat, lon, why there]. out: cost of an outpost and a launch tower ($), days for each, what an outpost earns a year, propellant a tower makes a day.
// sat: propellant for one satellite launch. The satellites themselves are listed in SATS below
const SITEINFO = {
  moon: { lim: 'Only a few ridges near the south pole have both long sunlight and ice close by', orb: 'Lumpy gravity leaves the Moon only four stable low orbit bands, so satellite numbers stay small', out: { c: [3e9, 4e9], t: [300, 360], inc: 4e8, prop: .3 }, sat: { prop: 120 },
    sites: [['Shackleton rim', -89.5, 0, 'Near-constant sunlight beside a permanently dark, icy crater'], ['de Gerlache rim', -88.5, -68, 'A sunny ridge a short drive from Shackleton'], ['Haworth', -87, -5, 'Cold ground that may hold ice close to the surface'], ['Malapert massif', -86, 3, 'A tall peak with Earth nearly always in view'], ['Nobile rim', -85, 37, 'Shadowed craters next to gentle slopes'], ['Mons Mouton', -84, 31, 'The widest flat ground near the pole']] },
  mars: { lim: 'Safe sites need low ground, shallow ice and enough sun. That leaves the northern middle latitudes', orb: 'Room for a real network. Sunlight is 43% of what Earth gets, so AI satellites do less', out: { c: [8e9, 1e10], t: [360, 420], inc: 9e8, prop: .5 }, sat: { prop: 200 },
    sites: [['Arcadia Planitia', 39, -170, 'Low, flat and icy. SpaceX\'s favourite'], ['Erebus Montes', 39, -192, 'Buried glaciers beside the plains'], ['Phlegra Montes', 35, 163, 'Large glaciers in rougher hills'], ['Amazonis Planitia', 34, -155, 'Smooth plains south of Arcadia'], ['Utopia Planitia', 45, 110, 'A huge sheet of underground ice'], ['Deuteronilus Mensae', 43, 23, 'Glaciers under a thin layer of rubble'], ['Protonilus Mensae', 43, 49, 'Ice-filled valleys'], ['Jezero crater', 18, 77, 'An ancient lake bed for science, with ice shipped in']] },
  ceres: { lim: 'Gravity is 3% of Earth\'s, so dust and debris fly far. Few places are worth the risk to crews', orb: 'Weak gravity holds only slow, distant orbits, and sunlight is 13% of Earth\'s', out: { c: [15e9, 2e10], t: [400, 460], inc: 15e8, prop: .8 }, sat: { prop: 40 },
    sites: [['Occator crater', 18, -118, 'Bright salts left by brine from below'], ['Ahuna Mons', -10, -44, 'An ice volcano four kilometres tall'], ['Juling crater', -36, 168, 'Water ice seen on its shaded wall'], ['Ernutet crater', 53, 45, 'Carbon-rich ground for plastics and fuel']] },
  callisto: { lim: 'Old, heavily cratered ice. Smooth landing ground is scarce', orb: 'Mostly clear of Jupiter\'s radiation. AI satellites carry reactors here, which makes them dear', out: { c: [25e9, 3e10], t: [460, 520], inc: 25e8, prop: 1 }, sat: { prop: 90 },
    sites: [['Valhalla basin', 15, -56, 'A smooth centre inside the largest ringed crater known'], ['Asgard basin', 32, -142, 'A second great basin with bright, clean ice'], ['Lofn crater', -56, -22, 'A young, shallow crater near the south'], ['Heimdall crater', -63, 3, 'Fresh ice thrown up from below']] },
  europa: { lim: 'Killing radiation and jagged ice leave only a handful of places to land', orb: 'Radiation ruins electronics within years. No data centre could survive here', out: { c: [35e9, 35e9], t: [500, 560], inc: 35e8, prop: 0 }, sat: { prop: 110 },
    sites: [['Conamara Chaos', 10, 87, 'Broken ice rafts where the shell may be thin'], ['Thera Macula', -47, 179, 'A sunken patch that may sit over a lake'], ['Argadnel Regio', -14, 151, 'Ridges that may leak salty water']] },
  titan: { lim: 'Thick air makes landing easy, but useful sites need lakes, firm dunes or bedrock', orb: 'The air reaches so high that satellites must fly above 1,500 km. Reactors replace solar panels', out: { c: [4e10, 45e9], t: [540, 600], inc: 4e9, prop: 1.2 }, sat: { prop: 200 },
    sites: [['Ligeia Mare', 70, 112, 'A sea of almost pure methane', 1], ['Kraken Mare', 66, 50, 'The largest sea on Titan', 1], ['Selk crater', 7, 161, 'The target of NASA\'s Dragonfly rotorcraft'], ['Xanadu', -15, -100, 'Bright highlands of water ice'], ['Ontario Lacus', -72, 177, 'The great lake of the south', 1]] },
  enceladus: { lim: 'A tiny moon with one active region. Two sites watch it without disturbing it', orb: 'Saturn pulls low orbits apart within days, so only a few satellites can be kept up', out: { c: [5e10, 45e9], t: [540, 600], inc: 5e9, prop: 0 }, sat: { prop: 30 },
    sites: [['Baghdad Sulcus', -78, 0, 'The most active tiger stripe'], ['Damascus Sulcus', -80, 75, 'Its warmest vents']] } };
for (const w in SITEINFO) Object.assign(WORLDS[w], SITEINFO[w]);
// Satellites differ from world to world, because light, radiation, gravity and air do.
// n: name. max: how many the orbits can hold. inc: $ each earns a year. c: $ to build one. t: years it lasts. b: how many fly at once. ic: its design
const sat = (n, max, inc, c, t, b, ic, col, d) => ({ n, max, inc, c, t, b, ic, col, d });
const SATS = {
  moon: { link: sat('South pole relay', 8, 6e7, 22e7, 10, 2, 'sa_dish', '#ffffff', 'Flies long loops that hang over the pole, so bases there never lose Earth'), nav: sat('Moon positioning', 8, 45e6, 18e7, 10, 4, 'sa_nav', '#ffcf5c', 'Tells rovers and landers where they are, as GPS does'),
    survey: sat('Ice mapper', 4, 14e7, 45e7, 5, 1, 'sa_radar', '#8fe388', 'Hunts for ice with radar. One for each of the four low orbits that stay put'), ai: sat('Lunar compute', 600, 24e5, 5e6, 5, 50, 'sa_ai', '#ff9de1', 'Made from lunar metal and silicon, close enough to serve Earth') },
  mars: { link: sat('Marslink', 200, 13e6, 4e7, 7, 20, 'sa_v3', '#ffffff', 'A Starlink-type network linking every base, with lasers home to Earth'), stat: sat('Fixed-spot relay', 4, 15e7, 6e8, 12, 1, 'sa_stat', '#ffcf5c', 'Hangs over one place at 17,000 km. Both small moons tug at it, so it carries extra fuel'),
    storm: sat('Dust storm watch', 6, 9e7, 3e8, 8, 2, 'sa_storm', '#ffab5e', 'Warns bases days before the dust cuts their power'), survey: sat('Ice radar', 8, 14e7, 42e7, 6, 2, 'sa_radar', '#8fe388', 'Finds buried glaciers to drill'), ai: sat('Mars compute', 2000, 3e6, 8e6, 5, 50, 'sa_wide', '#ff9de1', 'Sunlight is 43% of Earth\'s, so its panels are more than twice the size') },
  ceres: { link: sat('Belt relay', 6, 12e7, 35e7, 10, 2, 'sa_dish', '#ffffff', 'A big dish, because Earth is up to four times as far away as the Sun'), beacon: sat('Traffic beacon', 8, 4e7, 12e7, 12, 4, 'sa_nav', '#ffcf5c', 'Guides mining ships through a slow, weak-gravity orbit'), survey: sat('Ore scout', 6, 13e7, 4e8, 7, 2, 'sa_boom', '#8fe388', 'Reads metals and ice from the gamma rays the ground gives off'), ai: sat('Belt compute', 240, 32e5, 9e6, 5, 50, 'sa_wide', '#ff9de1', 'Huge thin-film panels catch sunlight that is 13% of Earth\'s') },
  callisto: { link: sat('Jupiter relay', 12, 15e7, 45e7, 9, 3, 'sa_dish', '#ffffff', 'Links every base and ship around Jupiter'), belt: sat('Radiation sentinel', 6, 14e7, 42e7, 5, 2, 'sa_boom', '#ffab5e', 'Feels Jupiter\'s radiation belts and warns ships before they flare'), survey: sat('Moon scout', 4, 26e7, 8e8, 6, 1, 'sa_storm', '#8fe388', 'Watches Ganymede and Io from a safe distance'), ai: sat('Reactor compute', 400, 5e6, 14e6, 5, 50, 'sa_rct', '#ff9de1', 'Sunlight is 4% of Earth\'s, so each one carries a small reactor') },
  europa: { link: sat('Vault relay', 4, 24e7, 5e8, 3, 1, 'sa_vault', '#ffffff', 'Its electronics sit in a thick metal box, as on Europa Clipper. Radiation still wins in three years'), survey: sat('Ice-piercing radar', 3, 5e8, 11e8, 3, 1, 'sa_radar', '#8fe388', 'Looks through kilometres of ice for the ocean below'), plume: sat('Plume hunter', 2, 4e8, 9e8, 3, 1, 'sa_sniff', '#8be4ec', 'Waits for water to burst through the ice, then flies through it') },
  titan: { link: sat('Haze relay', 30, 7e7, 22e7, 9, 6, 'sa_dish', '#ffffff', 'Flies above 1,500 km, where the thick air can no longer drag it down'), storm: sat('Methane storm watch', 6, 15e7, 45e7, 8, 2, 'sa_storm', '#ffab5e', 'Sees rain and lakes in the few colours that pass through the haze'), survey: sat('Haze-piercing radar', 8, 2e8, 6e8, 8, 2, 'sa_radar', '#8fe388', 'Maps dunes and seas that no camera can see'), ai: sat('Cold compute', 600, 5e6, 14e6, 5, 50, 'sa_rct', '#ff9de1', 'Runs on a reactor. Sunlight here is 1% of Earth\'s') },
  enceladus: { survey: sat('Plume sampler', 3, 6e8, 19e8, 4, 1, 'sa_sniff', '#8fe388', 'Flies through the spray and tests it for signs of life'), link: sat('Ringside relay', 3, 3e8, 9e8, 6, 1, 'sa_dish', '#ffffff', 'Keeps the two sites in touch with Titan and home'), tide: sat('Tide pair', 2, 35e7, 1e9, 5, 1, 'sa_pair', '#ffcf5c', 'Two craft that measure the gap between them to feel the ocean move') } };
for (const w in SATS) WORLDS[w].sats = SATS[w];
Object.assign(WORLDS, NEW.WORLDS, F.WORLDS); WORLDS.titan.air = 1;
// what the two things at each site are called. Giants have no ground, and Venus has none worth landing on
export const TOWN = w => WORLDS[w].gas ? 'Orbital platform' : WORLDS[w].cloud ? 'Launch balloon' : 'Launch tower', OUTN = w => WORLDS[w].gas ? 'Floating lab' : WORLDS[w].cloud ? 'Cloud station' : 'Outpost';

// ---------- space stations ----------
// Every world has a few orbits a station can hold. The first around Earth is the one you start with.
// a: height and tilt. core: $ for the core. days: to build it. cap: module plots. cf: module price. inc: earnings. sun: modules one truss or reactor runs. t: years a module lasts
const orb = (n, a, d, core, days, q = {}) => ({ n, a, d, core, days, cap: 14, cf: 1, inc: 1, sun: 3, t: 15, ...q });
export const ORBITS = {
  earth: [orb('Low orbit', '420 km, 51.6\u00b0', 'Where the Space Station flies. Every launch site can reach it', 0, 0),
    orb('Florida orbit', '450 km, 28.5\u00b0', 'Straight up from Florida, so modules ride for less', 15e8, 240, { cf: .85 }),
    orb('Sunrise orbit', '700 km, 98\u00b0', 'Rides the line between day and night, almost always in sunlight. Good for watching Earth', 2e9, 300, { cf: 1.2, inc: 1.25, sun: 5, t: 12 }),
    orb('Equator orbit', '500 km, 0\u00b0', 'Passes the same places every lap and dodges the worst radiation. Needs a launch site near the equator', 2e9, 300, { cf: 1.1, inc: 1.15, t: 18, near: 1 }),
    orb('High fixed orbit', '35,786 km', 'Above the radiation belts, over one spot. Services the big satellites there. Dear to reach and hard on hardware', 5e9, 420, { cf: 2, inc: 2, sun: 4, t: 10, cap: 10 })],
  moon: [orb('Halo orbit', '3,000 to 70,000 km', 'The long loop picked for NASA\'s Gateway, now on hold. Earth is always in view', 3e9, 300, { sun: 4, t: 12 }),
    orb('Polar low orbit', '100 km, 86\u00b0', 'Passes over the polar bases every two hours. One of four tilts that stay put', 3e9, 300, { inc: 1.1, t: 12 }),
    orb('Middle low orbit', '100 km, 27\u00b0', 'The other useful tilt where lumpy gravity cancels out', 3e9, 300, { t: 12 }),
    orb('Far retrograde orbit', '70,000 km', 'Circles the Moon backwards and stays put for a century. A good place to park fuel', 4e9, 360, { cf: 1.1, inc: 1.15, sun: 4, t: 12 })],
  mars: [orb('Low Mars orbit', '400 km', 'The first stop for every ship going down', 8e9, 360, { sun: 2, t: 12 }),
    orb('Phobos station', 'beside Phobos, 6,000 km', 'Tucked next to the inner moon, which blocks part of the radiation', 9e9, 400, { sun: 2, inc: 1.1, t: 15 }),
    orb('Deimos station', 'beside Deimos, 20,000 km', 'Easy to reach from deep space, with long sunny stretches', 9e9, 400, { sun: 3, t: 14 }),
    orb('Fixed-spot orbit', '17,032 km', 'Hangs over one base all day. Both moons pull at it, so it burns more fuel', 12e9, 460, { cf: 1.2, inc: 1.25, sun: 3, t: 11 })],
  ceres: [orb('Low Ceres orbit', '375 km', 'The height of Dawn\'s last mapping orbit. Ore comes up cheaply in weak gravity', 15e9, 420, { sun: 4, cap: 10, t: 12 }), orb('High Ceres orbit', '1,470 km', 'A slow, steady orbit for ships crossing the belt', 15e9, 420, { sun: 4, cap: 10, t: 14 })],
  callisto: [orb('Low Callisto orbit', '500 km', 'Outside the worst of Jupiter\'s radiation', 22e9, 480, { sun: 4, cap: 10, t: 12 }), orb('High Callisto orbit', '5,000 km', 'A harbour for ships heading to Saturn', 22e9, 480, { sun: 4, cap: 10, t: 12 })],
  europa: [orb('Steered Europa orbit', '200 km', 'Jupiter pulls orbits loose within months, so thrusters hold it all the time. No crew could live through the radiation', 35e9, 540, { sun: 4, cap: 6, t: 6 })],
  titan: [orb('Low Titan orbit', '1,500 km', 'As low as a station can go before the air drags it down', 32e9, 560, { sun: 4, cap: 10, t: 12 }), orb('High Titan orbit', '5,000 km', 'Clear of the haze, with a view of Saturn', 32e9, 560, { sun: 4, cap: 10, t: 14 })],
  enceladus: [orb('Tilted Enceladus orbit', '200 km, 50\u00b0', 'Orbits over the poles crash within days. This tilt lasts for months between nudges', 4e10, 600, { sun: 4, cap: 6, t: 10 })] };
export const ORBLIM = { earth: 'Low orbits are crowded with satellites and debris, and the radiation belts rule out most of the space above 1,000 km. These five lanes suit a crewed station', moon: 'Hidden lumps of dense rock pull most low orbits into the ground. Only four tilts stay put, and two of those suit a station. Two high orbits also last', mars: 'Low orbit, the two small moons and the fixed-spot orbit are the steady places to be', ceres: 'Ceres holds things so weakly that only two heights have been proven to work', callisto: 'The calmest big moon of Jupiter, but only two orbits clear both its ice and its neighbours', europa: 'Radiation ruins hardware and Jupiter tears orbits apart, so there is room for one robot station', titan: 'The air reaches so high that stations must fly above 1,500 km, and Saturn pulls at anything far out', enceladus: 'Only a narrow band of tilts holds together. One robot station is the limit' };
// what modules are called, cost and earn at each world: [name, what it does, $, $ a year]
const kit = (hab, lab, fab, sol, food = 1) => ({ ...(hab && { hab: ['Crew module', 'Four more hands. Raises this station\'s output', hab] }), lab, fab, sol, ...(hab && food && { grow: ['Garden module', 'Sends food for 10 people down to the base', hab], eco: ['Water recycler', 'Sends water for 10 people down to the base', hab * .8] }) });
export const KITS = {
  earth: { hab: ['Habitat module', '4 berths', 4e8], lab: ['Laboratory module', 'Research, with 2 crew each', 3e8, 11e7], fab: ['Manufacturing module', 'Makes drugs and fibre, with 2 crew each', 6e8, 18e7], sol: ['Solar truss', 'Power', 25e7], grow: ['Garden module', 'Grows food for 10 people', 45e7], eco: ['Water recycler', 'Recovers water for 10 people', 35e7] },
  moon: kit(6e8, ['Moon science lab', 'Runs rovers and telescopes on the far side', 6e8, 12e7], ['Lander dock', 'Fuels and repairs landers for other countries', 11e8, 22e7], ['Solar truss', 'Power', 4e8]),
  mars: kit(12e8, ['Mars science lab', 'Checks samples for life before they come home', 13e8, 25e7], ['Cargo port', 'Sorts cargo between big ships and landers', 22e8, 42e7], ['Wide solar truss', 'Twice the panels, for weak sunlight', 7e8]),
  ceres: kit(2e9, ['Asteroid lab', 'Studies rock from across the belt', 22e8, 4e8], ['Ore refinery', 'Turns mined rock into metal in weightlessness', 35e8, 65e7], ['Reactor', 'Nuclear power, where sunlight is too weak', 2e9]),
  callisto: kit(3e9, ['Jupiter observatory', 'Watches the planet and its moons', 34e8, 6e8], ['Jupiter port', 'Fuels ships on their way to Saturn', 54e8, 95e7], ['Reactor', 'Nuclear power, where sunlight is too weak', 28e8]),
  europa: kit(0, ['Shielded ocean lab', 'Tests ice samples behind thick walls', 5e9, 14e8], ['Probe bay', 'Drops probes that melt through the ice', 7e9, 2e9], ['Shielded reactor', 'Nuclear power inside a thick shield', 4e9]),
  titan: kit(4e9, ['Haze lab', 'Studies the chemistry that came before life', 5e9, 9e8], ['Balloon and drone bay', 'Sends drones and balloons down into the thick air', 8e9, 14e8], ['Reactor', 'Nuclear power, where sunlight is too weak', 4e9]),
  enceladus: kit(0, ['Plume lab', 'Tests ocean spray within minutes of catching it', 8e9, 16e8], ['Sample return bay', 'Packs clean samples for the trip to Earth', 11e9, 21e8], ['Reactor', 'Nuclear power, where sunlight is too weak', 5e9]) };
export const MODPIC = { earth: {}, moon: { fab: 'm_dock' }, mars: { fab: 'm_port', sol: 'm_wide' }, ceres: { fab: 'm_ore', sol: 'm_rct' }, callisto: { lab: 'm_eye', fab: 'm_port', sol: 'm_rct' }, europa: { lab: 'm_shield', fab: 'm_probe', sol: 'm_rct' }, titan: { fab: 'm_drone', sol: 'm_rct' }, enceladus: { lab: 'm_shield', fab: 'm_probe', sol: 'm_rct' } };

Object.assign(ORBITS, NEW.ORBITS); Object.assign(ORBLIM, NEW.ORBLIM); Object.assign(KITS, NEW.KITS); Object.assign(MODPIC, NEW.MODPIC);
Object.assign(ORBITS, F.ORBITS); Object.assign(ORBLIM, F.ORBLIM); Object.assign(KITS, F.KITS); Object.assign(MODPIC, F.MODPIC);
export const STATION = {
  hab: ['Habitat module', '4 berths', 4e8, '#dfe6ee'], lab: ['Laboratory module', 'Up to $110M a year of research with 2 crew each', 3e8, '#9fd0ff'],
  fab: ['Manufacturing module', 'Up to $180M a year making drugs and fibre, with 2 crew each', 6e8, '#ffd9a0'], sol: ['Solar truss', 'Powers 3 more modules', 25e7, '#4d78c9'],
  grow: ['Garden module', 'Grows food for 10 people', 45e7, '#7cc46a'], eco: ['Water recycler', 'Recovers water for 10 people', 35e7, '#8be4ec'] };
// Food and water, tonnes. cap: storage. use: per person a day (a game value close to space station figures, with some recycling)
export const LIFE = { use: [.002, .0035], cap: { st: [8, 14], moon: [12, 21], mars: [40, 70] }, stay: { st: 180, moon: 365, mars: 1560 }, name: { st: 'the station', moon: 'the Moon base', mars: 'the Mars base' } };
for (const w in WORLDS) { const q = WORLDS[w]; LIFE.cap[w] = q.food; LIFE.stay[w] = q.stay; LIFE.name[w] ??= q.s + ' base';
  if (q.ship == 'deep') { MISSION[w] = { n: q.s + ' cargo', v: 'deep', world: w, d: (q.via ? 'Refuels at ' + WORLDS[q.via].n + '. ' : 'Flies straight from Earth orbit. ') + (q.T / 365).toFixed(1) + ' years each way' }; MISSION['c' + w] = { n: q.s + ' crew', v: 'deep', job: 1, world: w, d: 'Takes people to ' + q.n } } }

// Satellite businesses. cap: satellites the licence or customer allows. t: tonnes each. cost: to build one
// the design and one-line purpose of each satellite Earth flies, shown the same way as the ones at other worlds
export const PRODSAT = { starlink: ['sa_v3', 'Broadband for homes, planes and ships'], shield: ['sa_shield', 'Secure satellites for the military and government'], mobile: ['sa_mobile', 'Talks straight to ordinary phones, with no dish'], ai: ['sa_ai', 'Data centres in orbit that run on sunlight'] };
export const PROD = {
  starlink: { n: 'Starlink', t: 2, cost: 2e6, max: 60, col: '#ffffff', alt: 1.09 },
  shield: { n: 'Starshield', t: 2.2, cost: 3e6, max: 60, cap: 960, col: '#8fe388', alt: 1.15, price: 4e8, days: 270, at: 600, d: 'Military satellites. Lumpy contracts, paid on delivery, small market' },
  mobile: { n: 'Starlink Mobile', t: 2, cost: 25e5, max: 54, cap: 3000, col: '#6fd6ff', alt: 1.2, price: 2e9, days: 540, at: 1500, d: 'Buys spectrum first. Long wait, then steady phone revenue' },
  ai: { n: 'AI compute', t: 2.1, cost: 57e5, max: 60, cap: 1e6, col: '#ff9de1', alt: 1.27, price: 3e9, days: 540, at: 3900, d: 'Huge market, thin margin. Every satellite needs $4M of chips' } };
// Falcon 9 keeps the lights on while Starship grows up. start: what it clears a year. Customers move to Starship from the year `turn`
export const FALCON = { start: 26e7, turn: 6, fade: .84 };
export const PHONETOP = 15e10;      // the most Starlink Mobile can earn a year, before research. With it, that is just under a quarter of what every phone company earned in 2025
export const SL_CAP = [1584, 4408];      // Starlink licence steps
export const VCOL = { booster: '#ff8c42', cargo: '#c9b6ff', tanker: '#6fd6ff', depot: '#4f86f0', crew: '#ffd166', hls: '#ffffff', mars: '#ff6b4a', station: '#8fe3b0', deep: '#5fcfbd' };
export const TAX = { fed: .21, min: .15, minAt: 1e9, credit: .1, creditMax: .75, nol: .8, state: .0075 * .7, late: .07 };

// id, name, when SpaceX did it, reward
export const MILE = [
  ['launch', 'First launch', '20 Apr 2023', 1e7], ['orbit', 'Working payload in orbit', '28 Sep 2026', 4e7],
  ['bcatch', 'Catch a booster', '13 Oct 2024', 4e7], ['breuse', 'Refly a booster', '27 May 2025', 4e7],
  ['scatch', 'Catch a ship', 'Nov 2026', 6e7], ['full', 'Recover both stages from one flight', '22 Dec 2026', 6e7],
  ['sreuse', 'Refly a ship', '', 6e7], ['f9', 'Beat Falcon 9 on cost, under $2,700/kg', '', 3e7],
  ['xfer', 'Ship-to-ship propellant transfer', 'planned 2027', 35e7], ['fill', 'Hold 800 t in a depot', '', 5e8],
  ['mland', 'Uncrewed Moon landing', '', 9e8], ['hab', 'Crewed Moon landing', '', 115e7],
  ['ice', 'Lander refilled with lunar oxygen', '', 5e8], ['kg100', 'Under $100/kg to orbit', '', 1e8],
  ['full1', 'Fill the Starlink licence', '', 0], ['ship1', 'Finish a Starshield contract', '', 0], ['phone', 'Phone service on every continent', '', 0], ['mw', '100 MW of orbital computing', '', 0], ['cland', 'Land on Ceres', '', 2e9], ['jland', 'Land on Callisto', '', 4e9], ['eland', 'Land on Europa', '', 4e9], ['ocean', 'Reach the ocean of Europa', '', 1e10], ['tland', 'Land on Titan', '', 8e9], ['nland', 'Land on Enceladus', '', 6e9], ['thome', 'Found a settlement on Titan', '', 0], ['rland', 'Cargo on Mars', '', 1e9], ['rback', 'Ship home from Mars on Martian propellant', '', 2e9], ['town', 'Growing town on Mars', '', 0],
  ['olink', 'Satellite network around another world', '', 1e9], ['stn2', 'Open a second space station', '', 5e8],
  ['pluto', 'Send a sail past Pluto', '', 5e8], ['helio', 'Leave the Sun\'s bubble', '', 5e9], ['focus', 'Photograph a planet of another star', '', 2e10], ['prox', 'Reach another star', '', 0], ['proxpic', 'Get pictures home from another star', '', 1e12], ['arkgo', 'Launch the interstellar ark', '', 0], ['arkin', 'Bring people to another star', '', 1e13],
  ['yard', 'Open a shipyard in orbit', '', 5e9], ['bigship', 'Finish a ship built in orbit', '', 1e10], ['sunpow', 'Beam home power from near the Sun', '', 5e10], ['allpow', 'Send Sun power to every world in reach', '', 1e12], ...NEW.MILES, ...SCI.MILES, ...F.MILES, ...CL.MILES];

// what broke, and the fix that follows
export const FAULTS = {
  asc: [['Propellant leak and fire in the engine bay', 'More venting and a nitrogen purge'], ['Propellant line failed under vibration', 'Redesigned feed lines'], ['Engines shut down after staging', 'New filters and hot-staging tweaks']],
  bc:  [['Tower health check failed, booster diverted offshore', 'Hardened tower sensors'], ['Low-propellant alarm on the way back, booster ditched', 'Extra landing propellant'], ['Engine-out on the landing burn, hard splashdown', 'Better engine relight']],
  ent: [['Plasma burned through a flap hinge', 'Flaps moved out of the hot flow'], ['Ship lost attitude control before entry', 'Redundant thrusters'], ['Missing tiles let the skin overheat', 'Better tile attachment']],
  sc:  [['Flip came late, ship fell short of the tower', 'Retuned flip timing'], ['Landing engine did not relight, hard splashdown', 'Header tank changes'], ['Ship waved off the catch and ditched', 'Wider catch limits']],
  land:[['Lander tipped on uneven ground', 'Terrain-relative navigation'], ['Landing engine threw debris into the ship', 'High-mounted landing thrusters']] };

// once every known weakness is fixed, what is left is bad luck and wear
export const LATE = [['A worn valve stuck shut', 'Shorter inspection intervals'], ['Lightning struck during the climb', 'Stricter weather rules'], ['A bad batch of parts slipped through', 'Tighter supplier checks'], ['A sensor failed and fooled the computer', 'One more backup sensor'], ['A hidden crack grew over many flights', 'Ultrasound scans after landing']];

export const SOURCES = [
  ['P', 'Low lunar orbits only last at tilts of 27, 50, 76 and 86 degrees', 'Wikipedia, Frozen orbit', 'https://en.wikipedia.org/wiki/Frozen_orbit'],
  ['P', 'NASA put its Gateway lunar station on hold in March 2026', 'SpacePolicyOnline', 'https://spacepolicyonline.com/?p=87638'],
  ['P', 'The fixed-spot orbit at Mars is 17,032 km up, between Phobos and Deimos, and needs extra steering', 'Wikipedia, Areostationary orbit', 'https://en.wikipedia.org/wiki/Areostationary_orbit'],
  ['P', 'Enceladus: orbits tilted 45 to 60 degrees last months or years, polar ones about 12 days', 'EGU 2024', 'https://meetingorganizer.copernicus.org/EPSC2024/EPSC2024-707.html'],
  ['P', 'Titan orbiter studies settle at 1,500 km', 'NASA aerocapture study', 'https://zenodo.org/records/1264086/files/article.pdf'],
  ['P', 'Dawn mapped Ceres from 1,470 km and 375 km', 'JPL Dawn Journal', 'https://www.jpl.nasa.gov/blog/2014/8/how-dawn-will-get-the-low-down-on-the-first-dwarf-planet-ever-discovered'],
  ['P', 'Solar sails could reach Jupiter in two years and leave at 5 to 10 AU a year', 'Science opportunities with solar sailing smallsats', 'https://arxiv.org/abs/2303.14917'],
  ['P', 'A telescope at the Sun\'s focus, 550 AU out, with a goal of 25 AU a year', 'NASA NIAC final report', 'https://arxiv.org/abs/2002.11871'],
  ['P', 'Breakthrough Starshot aimed for a fifth of light speed. Work has stopped', 'Scientific American', 'https://www.scientificamerican.com/article/the-quiet-demise-of-breakthrough-starshot-a-billionaires-interstellar/'],
  ['P', 'Hibernating crews could cut a ship\'s mass by a third', 'ESA', 'https://www.esa.int/articles/hibernating-astronauts-would-need-smaller-spacecraft'],
  ['P', 'Chrysalis, a 58 km ship for 2,400 people, won Project Hyperion', 'Live Science', 'https://www.livescience.com/space/space-exploration/proposed-spacecraft-could-carry-up-to-2-400-people-on-a-one-way-trip-to-the-nearest-star-system-alpha-centauri'],
  ['P', 'First automatic assembly of a structure in space, announced 5 November 2026', 'DARPA', 'https://www.darpa.mil/news/2026/nom4d-program-demonstrates-automated-in-space-assembly'],
  ['P', 'Parker Solar Probe: a carbon shield 11 cm thick, heated to about 1,400 \u00b0C', 'NASA', 'https://www.nasa.gov/missions/parker-solar-probe/traveling-to-the-sun-why-wont-parker-solar-probe-melt/'],
  ['P', 'Solar power from space would cost more than power made on the ground, unless costs fall', 'NASA, January 2024', 'https://www.nasa.gov/general/space-based-solar-power-report/'],
  ['E', 'Collectors fly at a tenth of the Earth-Sun distance, where light is 100 times stronger. One about 170 m wide could send a gigawatt', 'Worked out from the inverse square law'],
  ['A', 'The share of power that reaches each world, and all shipyard and collector prices, are game values. Real beams that far would need relays many kilometres wide'],
  ['P', 'A collider about 11,000 km round the Moon could reach 14 PeV, a thousand times the Large Hadron Collider', 'Beacham and Zimmermann, New Journal of Physics, 2022', 'https://arxiv.org/abs/2106.02048'],
  ['A', 'The published design is dug into the Moon. Here it flies in orbit, as self-steering stations with magnets far lighter than any made today. Its price and mass are game values'],
  ['P', 'About 50 km above Venus, pressure, gravity and radiation cover are close to Earth\'s', 'NASA HAVOC study', 'https://ntrs.nasa.gov/citations/20160006329'],
  ['P', 'Helium-3 for fusion could be mined from the clouds of Uranus and Neptune', 'NASA Glenn Research Center', 'https://ntrs.nasa.gov/citations/20150009496'],
  ['A', 'Limits on bases, towers and satellites at each world are judgements from its radiation, gravity, air and ice. Prices and earnings there are game values'],
  ['A', 'Deep space project prices, research times and earnings are game values. The ark flies ten times faster than Chrysalis would'],
  ['A', 'Station and satellite prices, earnings, lifetimes and the number of each are game values shaped by those limits'],
  ['P', 'Block 3: 3,650 t and 1,600 t of propellant, 8,240 tf at liftoff, 100 t to orbit', 'Wikipedia, SpaceX Starship', 'https://en.wikipedia.org/wiki/SpaceX_Starship'],
  ['P', 'Block 2: 35 t to orbit. Block 4 plan: 4,050 t, 2,300 t, 9 ship engines, 200 t', 'Wikipedia, SpaceX Starship', 'https://en.wikipedia.org/wiki/SpaceX_Starship'],
  ['P', 'Raptor 2 at 230 tf, Raptor 3 at 250 tf, 280 and 300 tf targets', 'Wikipedia, SpaceX Raptor', 'https://en.wikipedia.org/wiki/SpaceX_Raptor'],
  ['E', '$90M to build a full stack, split 70/30, engines $1M each, falling towards $20M', 'Payload Research, via ThePricer', 'https://www.thepricer.org/how-much-does-a-spacex-super-heavy-booster-cost/'],
  ['P', '$90M for a customer Starship launch', 'Voyager 10-K, via Nasdaq', 'https://nasdaq.com/articles/how-much-will-spacex-starship-launch-cost'],
  ['P', '$100M a tonne to the Moon', 'SpaceX', 'https://new.spacex.com/humanspaceflight/moon'],
  ['P', 'Same $100M a tonne to Mars', 'Benzinga', 'https://www.benzinga.com/news/space/25/10/48168768/elon-musks-spacex-eyes-100-million-per-ton-mars-cargo-missions-by-2030-as-11th-starship-launch-approac'],
  ['P', 'Starlink revenue of $11.4B in 2025, the starting size of the market here', 'Wikipedia, Starlink', 'https://en.wikipedia.org/wiki/Starlink'],
  ['E', 'Starlink V3: 1 Tbps, about 2 t, up to 60 a launch', 'Starsurf', 'https://www.starsurf.com/starlink-v3/'],
  ['E', '$3M to build and run a V3, $1M a year of revenue. The game pays up to $4M so a game stays playable', 'Rational Futures', 'https://rationalfutures.com/wp-content/uploads/2025/10/2025-Rational-Futures-Opportunity-Costs-Drive-the-Market-Price-of-Starship-Launches.pdf'],
  ['P', 'FCC licence for 15,000 second-generation Starlinks. First generation: 4,408, starting with a 1,584 satellite shell', 'FCC', 'https://docs.fcc.gov/public/attachments/DOC-417881A1.pdf'],
  ['A', 'The game stops Starlink at 4,408, because one V3 carries about ten times a V2 Mini. Mobile stops at 3,000 of a real 15,000'],
  ['P', 'Phone companies earned $1.19T worldwide in 2025', 'Mobile World Live', 'https://www.mobileworldlive.com/gsma/mobile-sector-gdp-contribution-tipped-to-top-11t/'],
  ['A', 'Starlink Mobile tops out at $270B a year, a little under a quarter of that'],
  ['P', 'Starlink Mobile V2: 15,000 satellites approved in October 2026, about 100 times the bandwidth', 'Channelchek', 'https://www.channelchek.com/news-channel/fcc-clears-spacex-to-launch-15000-direct-to-phone-satellites-putting-wireless-carriers-on-notice'],
  ['P', 'Starshield: over $6B of multi-year awards', 'SpaceX 8-K', 'https://www.sec.gov/Archives/edgar/data/0001181412/000162828026052515/earningsreleaseq22608042.htm'],
  ['E', 'A 480 satellite military network and a $2.29B Space Force contract', 'Elon Explained', 'https://elonexplained.com/spacex/starshield/'],
  ['E', 'AI computing earns $10B to $20B a year per gigawatt', 'Christopher Gannatti', 'https://christophergannatti.substack.com/p/from-starlink-to-starmind'],
  ['E', 'About $4M of chips in each AI satellite', 'Yahoo Finance', 'https://finance.yahoo.com/technology/article/what-is-spacexs-starmind-elon-musks-plan-to-put-data-centers-in-space-152308174.html'],
  ['P', 'US tax: 21% on profit, research and factory spending deducted at once', 'Bloomberg Tax', 'https://pro.bloombergtax.com/insights/federal-tax/federal-tax-planning-strategies/'],
  ['P', '15% minimum tax for companies earning over $1B', 'IRS', 'https://www.irs.gov/inflation-reduction-act-of-2022/corporate-alternative-minimum-tax'],
  ['P', 'Texas charges 0.75% on up to 70% of revenue, even in a loss-making year', 'Texas Comptroller', 'https://comptroller.texas.gov/taxes/franchise/'],
  ['A', 'Tax here is simplified. Bases on other worlds are deducted over 15 years, and the research credit is a flat 10%'],
  ['P', 'Equipment bought after 19 January 2025 can be deducted in full in its first year', 'PwC', 'https://www.pwc.com/us/en/services/tax/library/pwc-ob3-provides-bonus-depreciation-qualified-production-property.html'],
  ['E', 'SpaceX sold about $2.6B of launch services in 2025. Falcon here clears a tenth of that, to match development costs at a tenth of real ones', 'Funda', 'https://fundaai.substack.com/p/deepspcx-s-1-analysis'],
  ['E', 'A Starship needs roughly 7 km/s to get home from Mars, so the trip takes 680 t of propellant here', 'Scientific Reports', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11377691/'],
  ['P', 'Data centre power use grew 12% a year in recent years and is set to double by 2030', 'IEA', 'https://www.iea.org/reports/energy-and-ai/executive-summary'],
  ['P', 'AI1 satellite: 120 kW average, 70 kW a tonne', 'SpaceX', 'https://new.spacex.com/spacexai/starmind'],
  ['P', 'Launch limits: 25 a year at Starbase, 44 at LC-39A, 76 at SLC-37', 'NextBigFuture', 'https://www.nextbigfuture.com/2026/04/spacex-launch-rate-in-2026-after-reaching-orbital-operations-booster-and-starship-recovery.html'],
  ['E', 'Tankers per Moon landing: 6 to 8 (Musk) up to 22 (NASA safety panel member)', 'Neoteo', 'https://www.neoteo.com/en/how-artemis-iv-would-refuel-starship-in-two-orbital-stages'],
  ['P', 'Starbase Louisiana: five complexes with two pads each, first flight aimed at 2029', 'Space.com', 'https://www.space.com/space-exploration/private-spaceflight/spacex-announces-enormous-usd100-billion-starbase-louisiana-starship-launch-site'],
  ['E', 'Two extra pads reported at Cape Canaveral', 'Basenor', 'https://www.basenor.com/blogs/news/spacex-now-building-17-starship-pads-targeting-15-000-launches-a-year'],
  ['P', 'Oil rigs Phobos and Deimos: bought in 2020, sold by 2023, with sea launch still a long-term aim', 'SpaceNews', 'https://spacenews.com/?p=143105'],
  ['E', 'SpaceX is looking at launch sites overseas. No country is confirmed, so Australia here is a guess', 'Yahoo News', 'https://www.yahoo.com/news/articles/starship-launch-foreign-shores-spacex-200000267.html'],
  ['A', 'Demand for orbital computing grows 10% a year from 2040, slowing towards 4%, because no market keeps its early pace for ever'],
  ['P', 'Musk on going further: refuel at Mars, then "maybe Ceres", then a moon of Jupiter', 'Inverse', 'https://www.inverse.com/innovation/spacex-starship-2022-outline'],
  ['P', 'Mars as the propellant depot for the outer solar system, October 2026', 'Business Newsweek', 'https://businessnewsweek.in/?p=129491'],
  ['P', 'NASA picked Callisto for crews because it lies mostly outside Jupiter\'s radiation belts', 'NASA HOPE study', 'https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/20030063128.pdf'],
  ['E', 'Simple transfer orbits take about 2.8 years to Jupiter and 6 to Saturn. Refuelled ships here fly faster', 'New Mars forum', 'https://newmars.com/forums/viewtopic.php?pid=58395'],
  ['A', 'Every price, building, income and refuelling figure beyond Mars is a game value. SpaceX has shared no detailed plans there'],
  ['E', 'About 17 Starship pads are planned or being built in Texas, Florida and Louisiana', 'Next Big Future', 'https://www.nextbigfuture.com/2026/08/spacex-has-17-starship-launch-pads-under-development.html'],
  ['P', 'NASA has nine candidate landing regions near the Moon\'s south pole. Several are sites here', 'NASA', 'https://www.nasa.gov/news-release/nasa-provides-update-on-artemis-iii-moon-landing-regions/'],
  ['P', 'Starship landing sites under study on Mars sit on low, icy ground in the north', 'ScienceAlert', 'https://www.sciencealert.com/these-9-places-on-mars-could-be-the-target-for-spacex-s-first-starship-missions'],
  ['P', 'Low orbits around the Moon are stable only at four tilts', 'Phys.org', 'https://phys.org/news/2006-11-bizarre-lunar-orbits.pdf'],
  ['P', 'SpaceX pitched NASA a Marslink relay network', 'Gizmodo', 'https://gizmodo.com/marslink-spacex-wants-to-develop-a-version-of-starlink-around-the-red-planet-2000523021'],
  ['A', 'How many sites and satellites each world can hold is a game value, scaled from ice, sunlight, gravity, radiation and orbit stability'],
  ['P', 'NASA plans to launch SR-1 Freedom, a nuclear electric spacecraft, towards Mars in late 2028', 'NASA', 'https://www.nasa.gov/mission/space-reactor-1-freedom/'],
  ['E', 'Starship could cross to Mars in 90 to 104 days', 'Scientific Reports', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12099006/'],
  ['E', 'Aerocapture could cut a Uranus trip by 40% and save about 2 t of propellant', 'NASA', 'https://ntrs.nasa.gov/api/citations/20240005579/downloads/UFW_Aerocapture_Uranus_Dutta_v2.pdf'],
  ['E', 'Sunbird fusion tug: Mars in half the time, Pluto in about four years, by its maker\'s estimate', 'World Nuclear News', 'https://wnn.world-nuclear.org/articles/pulsar-fusion-unveils-nuclear-fusion-rocket-for-space-travel'],
  ['E', 'Aldrin cycler, proposed in 1985', 'Purdue University', 'https://engineering.purdue.edu/people/james.m.longuski.1/ConferencePapersPresentations/2002PreliminaryAnalysisandDesignofPoweredEarth--MarsCyclingTrajectories.pdf'],
  ['P', 'NASA wants a reactor of at least 100 kilowatts on the Moon by 2030', 'NASA', 'https://www.nasa.gov/general/nasa-seeks-industry-feedback-on-fission-surface-power/'],
  ['P', 'ICON holds a $57.2M NASA contract to build with Moon soil', 'NASA', 'https://www.nasa.gov/humans-in-space/nasa-icon-advance-lunar-construction-technology-for-moon-missions/'],
  ['P', 'Optimus robots are planned for the first Starships to Mars', 'Global News', 'https://globalnews.ca/news/11125600/optimus-robots-mars-elon-musk-spacex'],
  ['P', 'Laser links from deep space ran at least 10 times faster than radio', 'NASA JPL', 'https://jpl.nasa.gov/missions/dsoc'],
  ['P', 'A robot launched in July 2026 can fit packs that extend satellites by six years or more', 'DARPA', 'https://www.darpa.mil/news/2026/robotic-servicing-of-geosynchronous-satellites-lifts-off'],
  ['P', 'The Air Force flew a cargo pod on SpaceX\'s Starfall capsule in October 2026', 'The Aviationist', 'https://theaviationist.com/2026/10/22/us-air-force-tests-rocket-cargo-pod/'],
  ['P', 'Vast plans a 100 metre spinning station', 'Vast', 'https://www.vastspace.com/roadmap'],
  ['P', 'Starbase is getting its own oxygen plant', 'NASASpaceflight', 'https://www.nasaspaceflight.com/2025/12/spacex-starbase-upgrades-launch-site/'],
  ['P', 'SpaceX plans Starpipe, an eight mile gas pipeline to Starbase', 'The Next Web', 'https://thenextweb.com/news/spacex-starpipe-natural-gas-starship'],
  ['A', 'What each of these upgrades costs, and how much it helps, is a game value'],
  ...SCI.SOURCES, ...F.SOURCES, ...CL.SOURCES,
  ['A', 'Texas and Florida growth beyond current plans, floating spaceports and the artificial island are concepts. Every site price, build time and offshore launch limit is a game value'],
  ['A', 'Moon buildings last 18 years and Mars buildings 22. Renewing one takes 40% of the price and parts'],
  ['P', 'First recovery of both stages, Flight 16', 'SpacePolicyOnline', 'https://spacepolicyonline.com/news/starship-demonstrates-full-reusability-on-flight-16/'],
  ['A', 'Depot boil-off starts at 0.2% a day. Nobody has published a measured figure'],
  ['A', 'Dry masses for Block 3, Block 4 and each variant are estimates, with a margin solved so the rocket equation returns the published payload'],
  ['A', 'Failure odds, refurbishment times, tile loss, research prices, base costs and base incomes are game values'],
  ['A', 'Food at 2 kg and water at 3.5 kg a person each day. Crews abandon a place that runs out'],
  ['A', 'Development costs are about a tenth of real ones. SpaceX has spent over $15B on Starship'],
  ['A', 'NASA lander contract money is split across the refuelling and Moon milestones']];
