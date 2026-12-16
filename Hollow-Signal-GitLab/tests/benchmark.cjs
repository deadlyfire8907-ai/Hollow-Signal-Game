const fs = require('node:fs'),
  assert = require('node:assert/strict');
const H = Function(
  ['world', 'catalog', 'factory', 'game']
    .map((f) => fs.readFileSync('src/' + f + '.js', 'utf8'))
    .join('\n') + ';return HS',
)();
const g = new H.Game(H.start('Bench', 'Bench'));
function put(x, y, id) {
  const m = H.createMachine(g.tile(x, y), id, 0);
  g.s.machines[m.k] = m;
  return m;
}
for (let line = 0; line < 160; line++) {
  const y = line * 3,
    src = put(0, y, 'chest');
  src.outlet = true;
  src.input.wood = 160;
  put(1, y, 'belt');
  put(2, y, 'mill');
  put(3, y, 'belt');
  put(4, y, 'chest');
  put(2, y + 1, 'wind');
}
g.factory.dirty = true;
const t = performance.now();
for (let i = 0; i < 600; i++) {
  g.s.time += 0.2;
  g.factory.tick(0.2);
}
const elapsed = performance.now() - t;
assert.ok(g.s.production.plank > 1000);
console.log(
  g.factory.all.length +
    ' structures, ' +
    g.factory.groups.length +
    ' networks, ' +
    g.s.production.plank +
    ' planks, ' +
    (elapsed / 600).toFixed(3) +
    ' ms per factory tick, ' +
    (JSON.stringify(g.s).length / 1024).toFixed(0) +
    ' KiB JSON.',
);
