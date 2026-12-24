// Saffron Vale world data: landmarks, roads, river, quests and seeded scenery.
// Everything is procedural and deterministic — no assets, no network.
'use strict';
const SV = {
  W: 3400, H: 2500,
  palette: {
    ink: '#1d1430', cream: '#fff6e3', saffron: '#ffb340', ember: '#ff6b4a',
    teal: '#2ec4b6', leaf: '#57a773', rose: '#ef476f', plum: '#3a2358',
  },
};

function mulberry(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry(20261224);
const rand = (lo, hi) => lo + rng() * (hi - lo);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// The river bends down the middle of the vale; x is a function of y.
function riverX(y) { return 1860 + Math.sin(y / 420) * 150 + Math.sin(y / 173) * 42; }
function inRiver(x, y) { return Math.abs(x - riverX(y)) < 92; }
function inLake(x, y) { return ((x - 2920) / 330) ** 2 + ((y - 2050) / 215) ** 2 < 1; }
function inWater(x, y) { return inRiver(x, y) || inLake(x, y); }

// Named places the courier crosses between. kind drives the building art.
const LANDMARKS = [
  { id: 'market', name: 'Lantern Market', x: 820, y: 1280, kind: 'town', blurb: 'Festival stalls and the courier depot' },
  { id: 'windmill', name: 'Old Windmill', x: 600, y: 590, kind: 'windmill', blurb: 'Miller Bram grinds saffron flour' },
  { id: 'pinewood', name: 'Pinewood Camp', x: 1420, y: 470, kind: 'camp', blurb: 'Rangers watch the north pines' },
  { id: 'bridge', name: 'Riverbend Bridge', x: 1860, y: 1240, kind: 'bridge', blurb: 'The only dry crossing for miles' },
  { id: 'observatory', name: 'Ember Observatory', x: 2720, y: 560, kind: 'observatory', blurb: 'Star charts for the festival night' },
  { id: 'fields', name: 'Sunken Fields', x: 2380, y: 1680, kind: 'farm', blurb: 'Pumpkin rows and a sleepy scarecrow' },
  { id: 'falls', name: 'Crystal Falls', x: 2900, y: 1980, kind: 'falls', blurb: 'The lake glitters at dusk' },
  { id: 'shrine', name: 'Wayfarer Shrine', x: 1180, y: 1980, kind: 'shrine', blurb: 'Rest, save and fast-travel here' },
  { id: 'harbor', name: 'Reed Harbor', x: 1760, y: 1960, kind: 'harbor', blurb: 'Borrow the little reed boat' },
];
const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Dirt roads stitch the landmarks together; the route line follows them.
const ROADS = [
  [[820, 1280], [720, 950], [600, 590]],
  [[820, 1280], [1080, 980], [1420, 640], [1420, 470]],
  [[820, 1280], [1250, 1250], [1600, 1245], [1860, 1240], [2150, 1180], [2450, 900], [2720, 560]],
  [[1860, 1240], [2100, 1450], [2380, 1680], [2650, 1880], [2900, 1980]],
  [[820, 1280], [950, 1650], [1180, 1980], [1500, 1980], [1760, 1960]],
  [[1760, 1960], [2050, 1850], [2380, 1680]],
];

// Six courier tasks carry the festival across the whole vale.
const QUESTS = [
  { title: 'Flour for the Festival', from: 'market', to: 'windmill', item: 'Saffron flour sack', coins: 40, xp: 30,
    giver: 'Depot Master Lina', text: 'Take this flour to Miller Bram at the Old Windmill.' },
  { title: 'Lantern Oil North', from: 'windmill', to: 'pinewood', item: 'Crate of lantern oil', coins: 55, xp: 40,
    giver: 'Miller Bram', text: 'The rangers at Pinewood Camp need lantern oil before dark.' },
  { title: 'A Chart of Stars', from: 'pinewood', to: 'observatory', item: 'Sealed star chart', coins: 80, xp: 60,
    giver: 'Ranger Sella', text: 'Cross Riverbend Bridge and climb to the Ember Observatory.' },
  { title: 'Pumpkins for the Feast', from: 'observatory', to: 'fields', item: 'Festival seed pouch', coins: 70, xp: 55,
    giver: 'Astronomer Ivo', text: 'Farmer June in the Sunken Fields is waiting on these seeds.' },
  { title: 'Crystal Water', from: 'fields', to: 'falls', item: 'Empty crystal flask', coins: 90, xp: 70,
    giver: 'Farmer June', text: 'Fill this flask at Crystal Falls — mind the lake shore.' },
  { title: 'Light the Vale', from: 'falls', to: 'market', item: 'Crystal festival lantern', coins: 160, xp: 120,
    giver: 'The Falls Keeper', text: 'Bring the lit crystal lantern home to Lantern Market!' },
];

const NPC_DEFS = [
  { name: 'Lina', home: 'market', color: '#ef476f', line: 'Festival night is coming, courier!' },
  { name: 'Bram', home: 'windmill', color: '#f4a261', line: 'Wind is perfect for grinding today.' },
  { name: 'Sella', home: 'pinewood', color: '#2a9d8f', line: 'Pines whisper when rain is near.' },
  { name: 'Ivo', home: 'observatory', color: '#7b6fd6', line: 'Tonight the Ember Comet returns.' },
  { name: 'June', home: 'fields', color: '#e9c46a', line: 'Best pumpkins in the whole vale!' },
  { name: 'Pip', home: 'market', color: '#4cc9f0', line: 'Race you to the bridge on your scooter!' },
  { name: 'Moss', home: 'shrine', color: '#90be6d', line: 'Rest here. The road keeps.' },
  { name: 'Wren', home: 'harbor', color: '#f28482', line: 'My boat loves the river current.' },
];

// ---- Seeded scenery -------------------------------------------------------
function nearRoadOrTown(x, y) {
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i]; const [bx, by] = road[i + 1];
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
      if (dist(x, y, ax + t * (bx - ax), ay + t * (by - ay)) < 78) return true;
    }
  }
  return LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 210);
}

function scatter(count, minGap, accept) {
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const x = rand(90, SV.W - 90); const y = rand(90, SV.H - 90);
    if (!accept(x, y)) continue;
    if (out.some((p) => dist(x, y, p.x, p.y) < minGap)) continue;
    out.push({ x, y, s: rand(0.75, 1.35), v: rng() });
  }
  return out;
}

const TREES = scatter(340, 64, (x, y) => !inWater(x, y) && !nearRoadOrTown(x, y));
const PINES = scatter(170, 58, (x, y) => y < 950 && !inWater(x, y) && !nearRoadOrTown(x, y));
const ROCKS = scatter(90, 90, (x, y) => !inWater(x, y));
const FLOWERS = scatter(420, 34, (x, y) => !inWater(x, y));
const GRASS = scatter(520, 30, (x, y) => !inWater(x, y));
const LAMPS = [];
for (const road of ROADS) {
  for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i]; const [bx, by] = road[i + 1];
    const steps = Math.floor(dist(ax, ay, bx, by) / 260);
    for (let s = 1; s <= steps; s++) {
      const t = s / (steps + 1);
      LAMPS.push({ x: ax + t * (bx - ax) + 34, y: ay + t * (by - ay) - 20 });
    }
  }
}
// Houses ring the market; tents, barns and huts dress the other landmarks.
const HOUSES = [];
{
  const roofColors = ['#c75146', '#e07a5f', '#7b6fd6', '#2a9d8f', '#e9c46a', '#ef476f'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rand(-0.12, 0.12);
    const r = rand(150, 300);
    const hx = 820 + Math.cos(a) * r; const hy = 1280 + Math.sin(a) * r * 0.72;
    if (hy > 1345 && hx > 560 && hx < 1120) continue; // keep the south plaza + stalls clear
    HOUSES.push({ x: hx, y: hy,
      w: rand(74, 108), h: rand(56, 80), roof: pick(roofColors), v: rng() });
  }
  const extras = [
    [1420, 470, '#2a9d8f'], [2380, 1680, '#c75146'], [1180, 1980, '#e9c46a'],
    [2720, 560, '#7b6fd6'], [600, 590, '#e07a5f'], [1760, 1960, '#4cc9f0'],
  ];
  for (const [lx, ly, roof] of extras) {
    for (let i = 0; i < 3; i++) {
      HOUSES.push({ x: lx + rand(-190, 190), y: ly + rand(-120, 130),
        w: rand(66, 96), h: rand(50, 72), roof, v: rng() });
    }
  }
}
// Golden firefly shards: the vale-wide collectible hunt.
const SHARDS = scatter(30, 220, (x, y) => !inWater(x, y) && !nearRoadOrTown(x, y))
  .map((p, i) => ({ ...p, id: i, taken: false }));
