// Junk in orbit, and the craft that clear it away. data.js folds UPS, CRAFT, MILES and SOURCES into its own tables.
// Dead satellites and fragments only pile up where things share an orbit: round Earth, round each world you settle, and in the lane where ships fill up and leave.
// The space between the planets is far too big to fill, so the journeys themselves stay clear.

// fall: share of the junk that comes down by itself each year. fee: $ paid for each percent cleared. start: how full a new game finds it
export const ZONES = {
  leo:  { n: 'Low Earth orbit', s: 'Low Earth orbit', fall: .05, fee: 36e7, start: 14, ic: 'z_leo', d: 'Home of Starlink. Thin air slowly drags old satellites down' },
  geo:  { n: 'High Earth orbit', s: 'High Earth orbit', fall: .001, fee: 5e8, start: 10, ic: 'z_geo', d: 'Home of power satellites. There is no air here, so junk stays for good' },
  lane: { n: 'The departure lane', s: 'Departure lane', fall: .02, fee: 42e7, start: 4, ic: 'z_lane', d: 'Where ships fill up with propellant and leave for other worlds' } };
export const JUNK = { ok: 40, worst: .2, soft: 6, fee: 28e7 };      // ok: crowding that causes no trouble. worst: how much a full orbit costs you. soft: the last few pieces are the hardest to find

export const UPS = { clean: { n: 'Junk cleanup', p: [9e8, 9e9, 6e10], l: ['Cleanup tugs', 'Laser sweepers', 'Junk recycling'], e: 'Level 1 opens tugs that catch dead satellites. Level 2 opens lasers that push small pieces down. Level 3 melts the catch into ship parts, so all cleanup work earns 40% more', days: [360, 620, 860], reqs: { 0: [['fl', 120]], 1: [['u', 'laser', 1], ['u', 'serv', 1]], 2: [['yard', 1]] }, real: 'In October 2026 the UK hired ClearSpace, for about \u00a361M, to bring down two dead satellites' } };

// mass: built on the satellite line, so it takes no space among the telescopes and probes. rid: percent of an orbit each one can clear in a year
export const CRAFT = {
  tug: { g: 'cln', n: 'Cleanup tug', up: ['clean', 1], c: 9e8, m: 18, prop: 40, t: 300, go: 40, life: 9, inc: 0, sci: 0, max: 4, per: 1, mass: 1, rid: 1.6, ic: 'cl_tug', at: 'In the orbit it cleans', d: 'Grabs dead satellites and old rocket stages with two arms, and drops them where they burn up' },
  zap: { g: 'cln', n: 'Laser sweeper', up: ['clean', 2], c: 4e9, m: 60, prop: 120, t: 460, go: 60, life: 14, inc: 0, sci: 0, max: 2, per: 1, mass: 1, rid: 4.8, ic: 'cl_zap', at: 'In the orbit it cleans', d: 'Finds pieces too small to grab, and nudges them down with short flashes of laser light' } };
export const MILES = [['clean1', 'Clear away the first dead satellite', '', 2e8], ['cleanall', 'Keep ten orbits clear at once', '', 5e10]];
export const SOURCES = [
  ['P', 'About 68,450 objects bigger than 10 cm circle Earth, and 11,300 of them are working satellites. Another 1.5 million pieces are 1 to 10 cm', 'ESA, 2026', 'https://www.esa.int/Space_Safety/Space_Debris/ESA_Space_Environment_Report_2026'],
  ['P', 'Britain is paying ClearSpace about \u00a361M to remove two dead satellites', 'SatNews', 'https://satnews.com/2026/10/15/clearspace-wins-61-million-prime-contract-for-uk-dual-satellite-debris-removal-mission/'],
  ['P', 'NASA found that lasers for small pieces are among the cheapest ways to cut the risk', 'NASA', 'https://www.nasa.gov/wp-content/uploads/2023/03/otps_-_cost_and_benefit_analysis_of_orbital_debris_remediation_-_final.pdf'],
  ['A', 'How fast each orbit fills up, what cleanup craft cost and what customers pay per percent cleared are game values']];
