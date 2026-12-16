const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const H = Function(
  ['world', 'catalog', 'factory', 'game']
    .map((f) => fs.readFileSync('src/' + f + '.js', 'utf8'))
    .join('\n') + ';return HS',
)();
function game() {
  return new H.Game(H.start('Test', 'A'));
}
test('Deterministic terrain, signed coordinates and persistence', () => {
  const g = game(),
    w = new H.World('Test');
  for (let i = -105; i < 105; i += 7) assert.deepEqual(g.tile(-i, i), w.generate(-i || 0, i, 0));
  g.act(g.tile(1, 0));
  assert.equal(g.bag.stone, 4);
  assert.equal(g.craft('axe'), 1);
  assert.equal(g.craft('pick'), 1);
  assert.equal(g.craft('axe'), 0);
  const h = new H.Game(JSON.parse(JSON.stringify(g.s)));
  assert.equal(h.node(h.tile(1, 0)), null);
  assert.equal(h.bag.pick, 1);
  h.update(0.05, { x: 1 });
  assert.ok(h.p.x > 0);
});
test('Catalogue references and gating', () => {
  for (const r of [...Object.values(H.recipes), ...Object.values(H.buildings), ...Object.values(H.tech)]) {
    if (r.tech) assert.ok(H.tech[r.tech]);
    if (r.item) assert.ok(H.names[r.item]);
    for (const id of r.needs || []) assert.ok(H.tech[id]);
    for (const id of Object.keys(r.cost)) assert.ok(H.names[id], id);
    for (const id of r.recipes || []) assert.ok(H.recipes[id]);
  }
  const g = game();
  assert.equal(g.research('forge'), false);
  assert.equal(g.place('relay', g.tile(1, 1)), false);
});
function put(g, id, x, y, dir = 0) {
  const t = g.tile(x, y);
  g.factory.dirty = true;
  return (g.s.machines[t.k] = H.createMachine(t, id, dir));
}
function steps(g, n) {
  for (let i = 0; i < n * 5; i++) g.factory.tick(0.2);
}
test('Ore to plate line stalls safely and resumes after power is restored', () => {
  const g = game(),
    drill = put(g, 'drill', -5, 2),
    belt = put(g, 'belt', -4, 2),
    crusher = put(g, 'crush', -3, 2),
    kiln = put(g, 'kiln', -2, 2),
    press = put(g, 'press', -1, 2),
    chest = put(g, 'chest', 0, 2);
  kiln.recipe = 'concentrate';
  kiln.input.wood = 10;
  steps(g, 10);
  assert.equal(drill.total, 0);
  const source = put(g, 'wind', -5, 3);
  put(g, 'wind', -1, 3);
  steps(g, 30);
  assert.ok(chest.input.plate >= 6);
  assert.ok(belt.total > 0);
  assert.ok(kiln.input.wood < 10);
  source.enabled = false;
  g.factory.dirty = true;
  const n = drill.total;
  steps(g, 10);
  assert.equal(drill.total, n);
});
test('Grid fuel, battery discharge and overload', () => {
  const g = game(),
    power = put(g, 'generator', -5, 1),
    b = put(g, 'battery', -4, 1),
    m = put(g, 'electric', -5, 2);
  power.input.coal = 1;
  steps(g, 46);
  assert.ok(b.charge > 500);
  assert.ok(!power.input.coal);
  steps(g, 110);
  assert.equal(b.charge, 0);
  assert.equal(m.speed, 0);
});

test('Starting area supports an unassisted first build and a shelter', () => {
  const g = game();
  function gather(x, y) {
    const t = g.tile(x, y);
    g.p.x = x;
    g.p.y = y + 1;
    for (let i = 0; i < 6 && g.node(t); i++) {
      g.cool = 0;
      g.act(t);
    }
    assert.ok(!g.node(t));
  }
  gather(1, 0);
  g.craft('axe');
  g.craft('pick');
  g.p.x = -1;
  g.p.y = -1;
  g.cool = 0;
  g.act(g.tile(-2, -2));
  assert.deepEqual(g.s.logs, [0]);
  gather(-3, 2);
  gather(3, 3);
  gather(-4, 0);
  gather(0, 2);
  gather(2, 1);
  gather(-1, 3);
  gather(2, -5);
  g.p.x = 0;
  g.p.y = 0;
  assert.ok(g.place('fire', g.tile(1, 0)));
  assert.ok(g.place('tent', g.tile(-1, 0)));
  assert.ok(g.research('woodwork'));
  assert.ok(g.sleep(g.nearby('tent')));
  assert.equal(g.p.rest, 100);
  assert.ok(g.remove(g.tile(1, 0)));
  assert.equal(g.bag.stone, 7);
});
test('Six eras are reachable with raw harvests and manufacturing', () => {
  const g = game(),
    s = g.s;
  g.p.x = 0;
  g.p.y = 0;
  // Only materials found in nature are supplied. Every processed part must be made.
  for (const k of [
    'fibre',
    'stick',
    'berry',
    'wood',
    'stone',
    'ironOre',
    'copperOre',
    'coal',
    'clay',
    'sand',
    'tin',
    'lime',
    'oil',
    'quartz',
    'seed',
    'water',
  ])
    s.bag[k] = 1500;
  function ensure(cost) {
    for (let pass = 0; !H.has(s.bag, cost) && pass < 8; pass++)
      for (const [id, n] of Object.entries(cost)) {
        if ((s.bag[id] || 0) >= n) continue;
        const r = Object.values(H.recipes).find(
          (x) => x.item === id && x.station !== 'auto' && s.unlocked[x.tech],
        );
        assert.ok(r, 'Cannot make ' + id);
        while ((s.bag[id] || 0) < n) {
          ensure(r.cost);
          assert.equal(g.craft(r.id), 1, r.id);
        }
      }
  }
  function build(id, x, y) {
    const t = g.tile(x, y);
    s.removed[t.k] = 0;
    ensure(H.buildings[id].cost);
    assert.equal(g.checkBuild(id, t), '', id);
    assert.ok(g.place(id, t));
  }
  for (const t of Object.values(H.tech)) {
    if (t.id === 'camp') continue;
    while (s.logs.length < t.logs) {
      const site = H.sites[s.logs.length];
      g.p.x = site.x;
      g.p.y = site.y + 1;
      g.act(g.tile(site.x, site.y));
      g.p.x = 0;
      g.p.y = 0;
    }
    ensure(t.cost);
    assert.ok(g.research(t.id), t.id);
    if (t.id === 'woodwork') build('workbench', 1, 0);
    if (t.id === 'forge') {
      build('kiln', 0, 1);
      build('anvil', -1, 0);
    }
    if (t.id === 'drill') ensure({ steelPick: 1 });
  }
  assert.equal(g.era, 6);
  build('lab', 0, -1);
  build('induct', 1, -1);
  build('relay', 2, -1);
  steps(g, 2);
  assert.ok(g.nearby('relay').speed > 0);
});
test('Filter, splitter, blocked conveyor and clutch conserve inventories', () => {
  const g = game(),
    split = put(g, 'split', 0, 0),
    chest = put(g, 'chest', 0, 1),
    filter = put(g, 'filter', 1, 0),
    target = put(g, 'chest', 2, 0);
  const clutch = put(g, 'clutch', -1, 0);
  put(g, 'wind', -2, 0);
  filter.filter = 'iron';
  assert.ok(!H.accepts(filter, 'wood'));
  assert.ok(H.accepts(filter, 'iron'));
  split.input.iron = 1;
  steps(g, 3);
  split.input.iron = 1;
  steps(g, 3);
  assert.equal(target.input.iron, 1);
  assert.equal(chest.input.iron, 1);
  clutch.enabled = false;
  g.factory.dirty = true;
  split.input.iron = 1;
  steps(g, 2);
  assert.equal(split.input.iron, 1);
  clutch.enabled = true;
  g.factory.dirty = true;
  target.input.iron = 300;
  steps(g, 5);
  assert.equal(filter.status, 'Blocked');
  assert.equal(filter.input.iron, 1);
});
test('Fluid network runs a farm, milling and cooking line', () => {
  const g = game();
  put(g, 'wheel', 0, 1);
  put(g, 'pump', 0, 0);
  put(g, 'line', 1, 0);
  put(g, 'purify', 2, 0);
  put(g, 'farm', 3, 0);
  put(g, 'crush', 4, 0).recipe = 'flour';
  put(g, 'bake', 5, 0);
  put(g, 'wheel', 4, 1);
  const c = put(g, 'chest', 6, 0);
  steps(g, 70);
  assert.ok(c.input.bread >= 5);
});
test('Powered freight ports deliver over long distances by channel', () => {
  const g = game(),
    a = put(g, 'drone', 0, 0),
    b = put(g, 'drone', 101, 42);
  b.receive = true;
  b.channel = 2;
  put(g, 'induct', 0, 1);
  put(g, 'induct', 101, 43);
  const c = put(g, 'chest', 102, 42);
  a.input.gear = 3;
  steps(g, 6);
  assert.equal(a.input.gear, 3);
  b.channel = 1;
  steps(g, 12);
  assert.equal(c.input.gear, 3);
  assert.equal(H.sum(a.input), 0);
});
test('Cave access, mineral tool gating, healing, spoilage, recovery', () => {
  const g = game(),
    s = g.s,
    p = g.p;
  p.x = -17;
  p.y = 17;
  g.descend(g.tile(-17, 16));
  assert.equal(p.z, 1);
  const t = g.tile(-15, 16);
  g.cool = 0;
  g.act(t);
  assert.equal(g.node(t), 'quartz');
  s.bag.steelPick = 1;
  g.act(t);
  g.cool = 0;
  g.act(t);
  assert.equal(s.bag.quartz, 4);
  g.descend(g.tile(-17, 16));
  assert.equal(p.z, 0);
  s.bag.bandage = 1;
  s.bag.berry = 6;
  p.wound = true;
  p.hp = 22;
  g.use('bandage');
  assert.equal(p.hp, 54);
  assert.equal(p.wound, false);
  g.spoil(480);
  assert.equal(s.bag.rot, 3);
  p.hp = 0;
  g.recover();
  assert.ok(p.hp > 0);
  assert.equal(s.deaths, 1);
});
