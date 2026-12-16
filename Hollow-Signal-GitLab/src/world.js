'use strict';
const HS = {};
(() => {
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const key = (x, y, z = 0) => x + ',' + y + ',' + z;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  function seedOf(str) {
    let h = 2166136261;
    for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function hash(x, y, s = 0) {
    let a = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1013904223)) | 0;
    a = Math.imul(a ^ (a >>> 13), 1274126177);
    return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, s) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    return (
      (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) +
      (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b
    );
  }
  const biomes = {
    forest: ['Blackpine forest', '#587048'],
    meadow: ['Sedge flats', '#919347'],
    rock: ['Slate highlands', '#7e7d70'],
    marsh: ['Silt marsh', '#536952'],
    water: ['Deep water', '#255757'],
    bank: ['Riverbank', '#b5a070'],
    taiga: ['Rustwood', '#916c37'],
    cave: ['Lower galleries', '#44464b'],
    wall: ['Bedrock', '#20282e'],
    zone: ['Exclusion zone', '#74554c'],
    scar: ['Impact clearing', '#866548'],
  };
  const sites = [
    [
      -2,
      -2,
      'wreck',
      'Kestrel 6',
      'Flight recorder • 06:41',
      'Both engines cut at the same instant. The last six seconds on tape are my own voice reading out coordinates. I was unconscious. A survey post stands east of the river.',
    ],
    [
      22,
      -9,
      'post',
      'Survey post',
      'Duty log • Sena Vale',
      'The drill crew heard a carrier wave under the rock. The night shift learned to tap back. The return signal grew louder every time. The old adit is southwest of base.',
    ],
    [
      -17,
      16,
      'cave',
      'Mica adit',
      'Shift note • D. Lai',
      'Quartz for the relay comes from below. If you hear knocking, kill the drive. It follows the sound of the gears.',
    ],
    [
      -37,
      -24,
      'ruin',
      'Ashfield',
      'Town dispatch • 03:17',
      'We pulled the fuses. Street lights still burning. Something in the valley is copying the grid. We evacuated south to the pump station.',
    ],
    [
      38,
      31,
      'post',
      'Intake hall',
      'Maintenance tape • 044',
      'The pump house was never moving water. Those pipes run all the way down to the resonator. They filled it with oil to damp the signal.',
    ],
    [
      59,
      -44,
      'bunker',
      'Station Nine',
      'Restricted • Sable program',
      'Orders from command. Broadcast a false distress call on the flight channel. A field engineer must arrive with a working radio. No landing zone was prepared.',
    ],
    [
      -62,
      49,
      'bunker',
      'Echo vault',
      'Last transmission • Vale',
      'It learned to interrupt the ignition of anything flying over the ridge. You can tune a carrier that gets through, or send the shutdown sequence and bury the frequency.',
    ],
    [
      67,
      53,
      'cave',
      'Drift shaft',
      'Lab book • 211',
      'The bodies outside were never the crew. They are echoes made of silt, repeating the shapes of the first people they met.',
    ],
    [
      -2,
      16,
      'lab',
      'Substation K',
      'Incident log • Underground',
      'The quartz remembers alternating current. It remembers everything else too. Keep the samples away from a live antenna.',
      1,
    ],
    [
      70,
      -45,
      'lab',
      'Resonator',
      'Core trace • Underground',
      'The wave repeats our last message, thousands of times a second. A counterphase pulse might finally let this valley sleep.',
      1,
    ],
  ].map(([x, y, type, name, title, text, z = 0], id) => ({ x, y, z, type, name, title, text, id }));
  const entrances = ['cave', 'bunker'];
  const camp = {
    '1,0': 'cache',
    '-1,1': 'twig',
    '2,1': 'stone',
    '0,2': 'hemp',
    '3,-1': 'berries',
    '-3,2': 'tree',
    '3,3': 'tree',
    '-4,0': 'tree',
    '1,-3': 'tree',
    '4,1': 'twig',
    '-1,3': 'stone',
    '-2,3': 'hemp',
    '-5,2': 'ironOre',
    '5,-3': 'copperOre',
    '5,3': 'coal',
    '2,-5': 'stone',
    '6,0': 'clay',
    '-4,-4': 'cache',
    '0,5': 'berries',
    '-6,4': 'tree',
    '3,-4': 'tree',
    '-5,-2': 'tree',
    '-6,1': 'tree',
    '-5,4': 'tree',
    '4,5': 'tree',
    '6,4': 'tree',
    '-6,-3': 'tree',
    '-3,-5': 'tree',
    '5,-5': 'tree',
    '-6,-5': 'tree',
    '-2,6': 'tree',
    '-4,6': 'tree',
    '6,-1': 'hemp',
  };
  const resources = {
    tree: ['Pine', 4, { wood: 5, stick: 2, fibre: 1 }, 'axe'],
    twig: ['Branches', 1, { stick: 3, wood: 1 }],
    stone: ['Fieldstone', 2, { stone: 4 }],
    hemp: ['Flax', 1, { fibre: 4, seed: 2 }],
    berries: ['Wild berries', 1, { berry: 4, seed: 2 }],
    ironOre: ['Iron seam', 4, { ironOre: 6, stone: 2 }, 'pick'],
    copperOre: ['Copper seam', 4, { copperOre: 6, stone: 1 }, 'pick'],
    tin: ['Cassiterite', 4, { tin: 5 }, 'pick'],
    coal: ['Coal seam', 3, { coal: 7 }, 'pick'],
    sand: ['Sand', 1, { sand: 5 }],
    clay: ['Clay', 2, { clay: 5 }],
    lime: ['Limestone', 3, { lime: 5 }, 'pick'],
    oil: ['Oil seep', 4, { oil: 3 }, 'steelPick'],
    quartz: ['Signal quartz', 5, { quartz: 4 }, 'steelPick'],
    cache: ['Supply case', 1, { stick: 4, stone: 4, fibre: 3, water: 2, ration: 2, bandage: 1 }],
  };
  class World {
    constructor(seed) {
      this.seed = seedOf(seed);
      this.chunks = new Map();
      this.tick = 0;
    }
    terrain(x, y, z = 0) {
      const s = this.seed,
        d = Math.hypot(x, y);
      if (z) {
        if (sites.some((p) => (p.z || entrances.includes(p.type)) && Math.hypot(p.x - x, p.y - y) < 4))
          return 'cave';
        return noise(x / 8, y / 8, s + 18) > 0.69 && Math.abs(x % 11) > 2 && Math.abs(y % 10) > 2
          ? 'wall'
          : 'cave';
      }
      if (d < 3.8 && y < 1 && x < 1) return 'scar';
      if (Math.max(Math.abs(x), Math.abs(y)) <= 6) return 'forest';
      if (sites.some((p) => !p.z && Math.hypot(p.x - x, p.y - y) < 3.6)) return d > 55 ? 'zone' : 'meadow';
      const river = Math.abs(
        x - (10 + 3 * Math.sin(y * 0.11) + Math.sin(y * 0.29) + Math.sin(y * 0.038) * 5),
      );
      const n = noise(x / 21, y / 21, s + 4) * 0.78 + noise(x / 7, y / 7, s + 21) * 0.22;
      if ((river < 1.7 && Math.abs(y % 25) !== 7) || n < 0.17) return 'water';
      if (river < 2.7 || n < 0.21) return 'bank';
      if (sites.some((p) => p.type === 'bunker' && Math.hypot(p.x - x, p.y - y) < 10)) return 'zone';
      if (n < 0.29) return 'marsh';
      if (n > 0.7) return 'rock';
      const a = noise(x / 17, y / 17, s + 3);
      return a < 0.29 ? 'meadow' : a > 0.73 ? 'taiga' : 'forest';
    }
    generate(x, y, z) {
      const s = this.seed + z * 321,
        b = this.terrain(x, y, z),
        r = hash(x, y, s + 7),
        t = hash(x, y, s + 13),
        d = Math.hypot(x, y);
      const poi = sites.find(
        (p) => x === p.x && y === p.y && (z === p.z || (z && entrances.includes(p.type))),
      );
      let type = null;
      if (poi) type = z && !poi.z ? 'exit' : poi.type;
      else if (!z && Math.abs(x) <= 6 && Math.abs(y) <= 6) type = camp[x + ',' + y] || null;
      else if (z && x === -15 && y === 16) type = 'quartz';
      else if (
        b !== 'wall' &&
        b !== 'water' &&
        !sites.some(
          (p) => (z === p.z || (z && entrances.includes(p.type))) && Math.hypot(p.x - x, p.y - y) < 2,
        )
      ) {
        if (z || b === 'rock' || b === 'zone') {
          if (r < 0.32)
            type =
              t < 0.19
                ? 'ironOre'
                : t < 0.32
                  ? 'coal'
                  : t < 0.44
                    ? 'copperOre'
                    : t < 0.56
                      ? 'tin'
                      : t < 0.7
                        ? 'lime'
                        : t < 0.85 && z
                          ? 'quartz'
                          : d > 30 && t > 0.91
                            ? 'oil'
                            : 'stone';
        } else if (b === 'bank') type = r < 0.36 ? (t < 0.5 ? 'clay' : 'sand') : null;
        else if (r < ({ meadow: 0.035, marsh: 0.1, forest: 0.255, taiga: 0.29 }[b] || 0)) type = 'tree';
        else if (r > 0.84)
          type =
            t < 0.18
              ? 'berries'
              : t < 0.4
                ? 'hemp'
                : t < 0.53
                  ? 'twig'
                  : t < 0.69
                    ? 'stone'
                    : t < 0.78
                      ? 'coal'
                      : t < 0.86
                        ? 'ironOre'
                        : t < 0.94
                          ? 'copperOre'
                          : b === 'marsh' && d > 28
                            ? 'oil'
                            : 'clay';
      }
      return { x, y, z, k: key(x, y, z), b, type, poi, r, t };
    }
    chunk(cx, cy, z = 0) {
      const id = key(cx, cy, z);
      let c = this.chunks.get(id);
      if (!c) {
        if (this.chunks.size >= 64) this.chunks.delete(this.chunks.keys().next().value);
        c = { cx, cy, z, tiles: [] };
        for (let j = 0; j < 16; j++)
          for (let i = 0; i < 16; i++) c.tiles.push(this.generate(cx * 16 + i, cy * 16 + j, z));
        this.chunks.set(id, c);
      }
      return c;
    }
    tile(x, y, z = 0) {
      x = Math.round(x);
      y = Math.round(y);
      return this.chunk(x >> 4, y >> 4, z).tiles[(x & 15) + 16 * (y & 15)];
    }
  }
  Object.assign(HS, {
    clamp,
    key,
    dist,
    dirs,
    seedOf,
    hash,
    noise,
    biomes,
    sites,
    entrances,
    resources,
    World,
  });
})();
