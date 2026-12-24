// Sample data for the Talent map. Town or region level only, 15 minutes late,
// groups under 5 hidden. Replace with the live feed when it is ready.

export const COLORS = {
  verify: '#A8E063', // skill verified · lime
  assess: '#7CC6FF', // assessment finished · sky
  match: '#FFD86B',  // job match · gold
  hire: '#FF8A65',   // first job · coral
};

/** [longitude, latitude] */
export const CITIES = {
  Accra: [-0.19, 5.6], Kumasi: [-1.62, 6.69], Tamale: [-0.84, 9.4], Takoradi: [-1.76, 4.9],
  Ho: [0.47, 6.6], 'Cape Coast': [-1.25, 5.1], Sunyani: [-2.33, 7.34], Bolgatanga: [-0.85, 10.79],
  Wa: [-2.5, 10.06], Koforidua: [-0.26, 6.09], Techiman: [-1.94, 7.59],
  Lagos: [3.38, 6.52], Abuja: [7.4, 9.06], Abidjan: [-4.01, 5.35], 'Lomé': [1.22, 6.13],
  Dakar: [-17.45, 14.69], Nairobi: [36.82, -1.29], Kigali: [30.06, -1.95], Kampala: [32.58, 0.35],
  'Addis Ababa': [38.74, 9.03], Johannesburg: [28.05, -26.2], 'Cape Town': [18.42, -33.92],
  Cairo: [31.24, 30.04], Casablanca: [-7.59, 33.57], Kinshasa: [15.27, -4.44], Luanda: [13.23, -8.84],
  Lusaka: [28.32, -15.39], 'Dar es Salaam': [39.28, -6.79], Douala: [9.7, 4.05], Freetown: [-13.23, 8.48],
  Tunis: [10.18, 36.8], London: [-0.13, 51.5], Amsterdam: [4.9, 52.37], Berlin: [13.4, 52.52],
  Lisbon: [-9.14, 38.72], Paris: [2.35, 48.85], Dubai: [55.27, 25.2], Doha: [51.53, 25.29],
  Riyadh: [46.72, 24.71], Toronto: [-79.38, 43.65], 'New York': [-74, 40.7],
};

export const GHANA_CITIES = ['Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Ho', 'Cape Coast', 'Sunyani',
  'Bolgatanga', 'Wa', 'Koforidua', 'Techiman'];

/** Tooltip text: [title, detail, tag] */
export const CITY_INFO = {
  Accra: ['Accra · Greater Accra', '412 open roles · 1,120 moments this week', 'Strongest in software and finance'],
  Kumasi: ['Kumasi · Ashanti', '268 open roles · 412 moments this week', 'Strongest in trades and retail'],
  Tamale: ['Tamale · Northern', '131 open roles', 'Strongest in agribusiness'],
  Takoradi: ['Takoradi · Western', '154 open roles', 'Oil, gas and logistics'],
  Lagos: ['Lagos, Nigeria', '52 matches this month', 'Fintech and sales'],
  Nairobi: ['Nairobi, Kenya', '38 Ghanaian talents matched here this month', 'Mostly remote tech roles'],
  Johannesburg: ['Johannesburg, South Africa', '19 first jobs started this month', 'Engineering and mining'],
  Cairo: ['Cairo, Egypt', '9 matches this month', 'Customer support'],
  London: ['London, UK', '24 nurses and carers matched this month', 'Health and care'],
  Berlin: ['Berlin, Germany', '9 matches this month', 'Remote engineering'],
  Dubai: ['Dubai, UAE', '11 matches this month', 'Hospitality and logistics'],
  Doha: ['Doha, Qatar', '8 matches this month', 'Electricians and technicians'],
  Riyadh: ['Riyadh, Saudi Arabia', '7 first jobs this month', 'Nursing and facilities'],
  'New York': ['New York, USA', '6 matches this month', 'Remote design and data'],
  Toronto: ['Toronto, Canada', '5 matches this month', 'Remote support roles'],
};

/** [from, to, event type] */
export const BEAMS = [
  ['Accra', 'Lagos', 'match'], ['Accra', 'Nairobi', 'match'], ['Kumasi', 'Johannesburg', 'hire'],
  ['Accra', 'Kigali', 'match'], ['Takoradi', 'Abidjan', 'hire'], ['Accra', 'Cairo', 'match'],
  ['Tamale', 'Abuja', 'match'], ['Accra', 'Casablanca', 'hire'], ['Kumasi', 'Kinshasa', 'match'],
  ['Accra', 'Dakar', 'match'], ['Ho', 'Lomé', 'hire'], ['Accra', 'Addis Ababa', 'match'],
  ['Cape Coast', 'Cape Town', 'match'], ['Accra', 'London', 'match'], ['Kumasi', 'Amsterdam', 'match'],
  ['Accra', 'Berlin', 'hire'], ['Accra', 'Dubai', 'match'], ['Kumasi', 'Lisbon', 'match'],
  ['Accra', 'Paris', 'match'], ['Tamale', 'Kampala', 'match'], ['Accra', 'Lusaka', 'hire'],
  ['Kumasi', 'Dar es Salaam', 'match'], ['Accra', 'Luanda', 'match'], ['Takoradi', 'Douala', 'hire'],
  ['Accra', 'Freetown', 'match'], ['Wa', 'Tunis', 'match'], ['Accra', 'New York', 'match'],
  ['Kumasi', 'Toronto', 'hire'], ['Kumasi', 'Doha', 'match'], ['Accra', 'Riyadh', 'hire'],
];

export const PULSE_CITIES = ['Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Ho', 'Wa'];

/** Open roles by city */
export const DEMAND = {
  Accra: 412, Kumasi: 268, Lagos: 180, Nairobi: 96, London: 120, Johannesburg: 74, Dubai: 60, Cairo: 44,
  Abidjan: 70, Kigali: 38, Berlin: 40, Casablanca: 30, Dakar: 26, Kinshasa: 22, Tamale: 131,
  Takoradi: 154, 'New York': 34, Toronto: 20, Doha: 36, Riyadh: 42,
};
/** Cities folded into Accra's bubble when zoomed out, so bubbles don't pile up */
export const NEAR_ACCRA = ['Kumasi', 'Tamale', 'Takoradi', 'Abidjan', 'Lagos'];

/** Talents who moved from Ghana to [city, count] this month */
export const FLOWS = [['Lagos', 52], ['London', 38], ['Nairobi', 38], ['Abidjan', 31], ['Johannesburg', 19],
  ['Dubai', 11], ['Berlin', 9], ['Kigali', 8], ['Doha', 8], ['New York', 6]];

/** Verified skills per Ghanaian city */
export const HEAT = { Accra: 150, Kumasi: 120, Tamale: 80, Takoradi: 60, Ho: 44, 'Cape Coast': 50, Sunyani: 46,
  Bolgatanga: 36, Wa: 32, Techiman: 34, Koforidua: 40 };

export const RANGES = {
  live: { verify: 1284, assess: 642, match: 312, hire: 41, label: 'since 00:00 GMT', region: [2410, 1630, 912, 168], short: 'This week' },
  7: { verify: 8941, assess: 4120, match: 2104, hire: 288, label: 'in the last 7 days', region: [16200, 11040, 6320, 1180], short: '7 days' },
  30: { verify: 35210, assess: 16900, match: 8377, hire: 1146, label: 'in the last 30 days', region: [64800, 44100, 25200, 4700], short: '30 days' },
};

export const TOP_JOBS = [['Software developer', 412, '+18%'], ['Registered nurse', 356, '+6%'], ['Electrician', 301, '+22%'],
  ['Customer support', 288, '+9%'], ['Solar technician', 241, '+41%']];

export const TICKER = [
  ['verify', 'A talent in Tamale verified Data analysis', '2 min'],
  ['match', 'Junior data analyst · Kumasi → Lagos', '4 min'],
  ['hire', 'A talent from Ho started as an electrician in Accra', '6 min'],
  ['assess', 'A talent in Wa finished MyAssessment', '9 min'],
  ['match', 'Customer support agent · Accra → Nairobi', '11 min'],
  ['match', 'Nurse · Cape Coast → London', '12 min'],
  ['verify', 'A talent in Kumasi verified Solar PV installation', '14 min'],
];

/** Kiosk tour steps. rot = [lambda, phi] for d3 rotate; colours are the tag colour. */
export const TOUR = [
  { mode: 'beams', rot: [-16, -14], scale: 1, tag: 'Live across Africa', color: COLORS.match,
    title: 'Accra to Lagos is the busiest talent corridor.', sub: '412 matches this week, mostly software and nursing roles.',
    stats: [['1,284', 'Skills verified', COLORS.verify], ['412', 'Accra → Lagos matches', COLORS.match], ['41', 'First jobs today', COLORS.hire]] },
  { mode: 'beams', rot: [-34, -18], scale: 1.05, tag: 'Beyond the continent', color: COLORS.assess,
    title: 'The Gulf is hiring Ghanaian technicians.', sub: 'Dubai, Doha and Riyadh lead demand for electricians and nurses.',
    stats: [['288', 'Gulf matches', COLORS.match], ['+23%', 'Electrician demand', COLORS.verify], ['9', 'Countries hiring', COLORS.assess]] },
  { mode: 'hotspots', rot: [2.5, -7.2], scale: 9.5, tag: 'Inside Ghana', color: COLORS.verify,
    title: 'Kumasi leads in skilled trades.', sub: 'Ashanti verified 640 skills this week. Tamale is rising fast.',
    stats: [['640', 'Ashanti skills verified', COLORS.verify], ['16', 'Regions active', COLORS.assess], ['+41%', 'Tamale growth', COLORS.match]] },
];

/** Map layers shown in the Layers panel. `on` is the default. */
export const LAYERS = [
  { id: 'beams', group: 'Activity', label: 'Talent beams', sub: 'Every match, hire or verified skill', color: COLORS.verify, on: true },
  { id: 'rings', group: 'Activity', label: 'Arrival rings', sub: 'Pulse where a beam lands', color: COLORS.assess, on: true },
  { id: 'pulses', group: 'Activity', label: 'Ghana pulses', sub: 'Live activity inside Ghana', color: COLORS.match, on: true },
  { id: 'bubbles', group: 'Activity', label: 'Demand bubbles', sub: 'Open roles by city', color: COLORS.hire, on: false },
  { id: 'labels', group: 'Map', label: 'City labels', sub: 'Names for active cities', color: '#FFFFFF', on: true },
  { id: 'borders', group: 'Map', label: 'Country borders', sub: 'Outlines for African countries', color: '#FFFFFF', on: false },
  { id: 'graticule', group: 'Map', label: 'Graticule', sub: 'Latitude and longitude grid', color: '#FFFFFF', on: true },
  { id: 'night', group: 'Map', label: 'Day and night', sub: 'Shade the night side of Earth', color: '#FFFFFF', on: true },
];

/** Rankings section. Each period has jobs, rising skills and regions. Sparklines are 8 points, oldest first. */
const JOBS_BASE = [['Software developer', 412, 18], ['Registered nurse', 356, 6], ['Electrician', 301, 22], ['Customer support agent', 288, 9],
  ['Solar technician', 241, 41], ['Accounts assistant', 198, 4], ['Data analyst', 176, 33], ['Sales representative', 164, 7],
  ['Graphic designer', 121, 11], ['Teaching assistant', 109, 3]];
const SKILLS_BASE = [['Solar PV installation', 41], ['Data analysis', 33], ['Digital marketing', 24], ['Python', 22], ['Electrical wiring', 19],
  ['Customer care', 12], ['Graphic design', 9], ['Bookkeeping', 8], ['Welding', 6], ['Public speaking', 5]];
const REGIONS_BASE = [['Greater Accra', 5120], ['Ashanti', 3870], ['Northern', 1910], ['Western', 1640], ['Central', 1210], ['Volta', 990],
  ['Eastern', 940], ['Bono', 610], ['Upper East', 480], ['Upper West', 390]];
const spark = (g, seed) => Array.from({ length: 8 }, (_, i) => Math.round(40 + i * g * 0.5 + 6 * Math.sin(i * 1.7 + seed)));
const period = (mult, growth) => ({
  jobs: JOBS_BASE.map(([n, v, c], i) => [n, Math.round(v * mult), `+${Math.max(1, Math.round(c * growth))}%`, i]),
  skills: SKILLS_BASE.map(([n, c], i) => [n, `+${Math.max(1, Math.round(c * growth))}%`, spark(c * growth, i)]),
  regions: REGIONS_BASE.map(([n, v]) => [n, Math.round(v * mult)]),
});
export const RANKINGS = {
  week: { label: 'this week', ...period(1, 1) },
  month: { label: 'this month', ...period(4.2, 1.6) },
  year: { label: 'this year', ...period(49, 3.1) },
};

/** "Your skills on the map" preview (sample talent, no real person). */
export const SKILLS_PREVIEW = {
  initials: 'EB', name: 'Esi’s skills map', meta: '3 verified skills · Kumasi',
  spots: [['Accra', 'Data analysis', 142], ['Kumasi', 'Excel', 96], ['Takoradi', 'Customer care', 61], ['Tamale', 'Data analysis', 18]],
  next: ['Python', 'Would unlock 58 more matches across 4 regions'],
};
