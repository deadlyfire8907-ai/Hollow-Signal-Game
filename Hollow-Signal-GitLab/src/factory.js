'use strict';
(() => {
  const { key, dirs, buildings: B, recipes: R, dist, clamp, names } = HS;
  const sum = (bag) => Object.values(bag).reduce((a, b) => a + b, 0);
  const has = (bag, cost, n = 1) => Object.keys(cost).every((k) => (bag[k] || 0) >= cost[k] * n);
  function add(bag, cost, n = 1) {
    for (const k in cost) {
      bag[k] = (bag[k] || 0) + cost[k] * n;
      if (!bag[k]) delete bag[k];
    }
  }
  const fluids = ['raw', 'oil', 'diesel', 'water'];
  const minerals = ['ironOre', 'copperOre', 'stone', 'tin', 'coal', 'quartz', 'lime', 'sand', 'clay'];
  const offset = (m, d = m.dir) => key(m.x + dirs[d][0], m.y + dirs[d][1], m.z);
  function createMachine(t, id, dir) {
    const b = B[id];
    return {
      x: t.x,
      y: t.y,
      z: t.z,
      k: t.k,
      id,
      dir,
      hp: b.hp || 100,
      input: {},
      out: {},
      progress: 0,
      recipe: b.recipes?.[0] || '',
      level: 1,
      rate: 1,
      enabled: true,
      outlet: false,
      ore: b.mine ? t.type : null,
      charge: 0,
      fuel: 0,
      ratio: 1,
      channel: 1,
      receive: false,
      filter: '',
      flip: 0,
      planted: !!b.crop,
      total: 0,
      status: 'Idle',
      speed: 0,
    };
  }
  function accepts(m, id) {
    const b = B[m.id],
      n = sum(m.input);
    if (m.id === 'tank' || m.id === 'line') {
      if (!fluids.includes(id)) return false;
    }
    if (b.store) return n < b.store;
    if (b.belt) return !n && (!m.filter || m.filter === id);
    if (m.id === 'drone') return !m.receive && n < 12;
    if ((m.input[id] || 0) >= 24) return false;
    if (b.fuel) return b.fuel === id || (m.id === 'boiler' && id === 'raw');
    const r = R[m.recipe];
    return (
      !!(r && r.cost[id]) ||
      !!(m.id === 'kiln' && r?.id !== 'char' && r?.cost.wood && ['coal', 'char'].includes(id))
    );
  }
  class Factory {
    constructor(game) {
      this.g = game;
      this.dirty = true;
      this.groups = [];
      this.frame = 0;
      this.recent = new Map();
    }
    rebuild() {
      const map = this.g.s.machines,
        seen = new Set();
      this.groups = [];
      this.all = Object.values(map);
      this.ports = this.all.filter((m) => m.id === 'drone');
      for (const root of this.all) {
        const net = B[root.id].net;
        if (!net || seen.has(root.k) || !root.enabled) continue;
        const group = { net, list: [root], batteries: [], demand: 0, supply: 0, active: false, ratio: 1 };
        seen.add(root.k);
        for (const m of group.list) {
          if (m.id === 'battery') group.batteries.push(m);
          for (let i = 0; i < 4; i++) {
            const next = map[offset(m, i)];
            if (next?.enabled && !seen.has(next.k) && B[next.id].net === net) {
              group.list.push(next);
              seen.add(next.k);
            }
          }
        }
        this.groups.push(group);
      }
      this.dirty = false;
    }
    power(group, dt) {
      const g = this.g;
      let supply = 0,
        demand = 0,
        ratio = 1;
      for (const m of group.list) {
        const b = B[m.id];
        let output = -(b.load || 0);
        if (m.id === 'gearbox') ratio *= m.ratio;
        if (m.id === 'wind') output = 9 + 5 * g.wind;
        if (m.id === 'solar') output = 18 * g.sun * (g.rain ? 0.45 : 1);
        if (b.fuel) {
          const cost = m.id === 'boiler' ? { coal: 1, raw: 1 } : { [b.fuel]: 1 };
          if (m.fuel <= 0 && has(m.input, cost)) {
            add(m.input, cost, -1);
            m.fuel = 45;
          }
          if (m.fuel <= 0) output = 0;
          else m.fuel -= dt;
        }
        m.output = Math.max(0, output);
        if (output > 0) supply += output;
        if (output < 0) demand -= output * m.rate * (1 + (m.level - 1) * 0.36);
      }
      ratio = clamp(ratio, 0.5, 2);
      demand *= ratio;
      let delta = (supply - demand) * dt;
      for (const b of group.batteries) {
        const change = clamp(delta, -b.charge, 600 - b.charge);
        b.charge += change;
        delta -= change;
      }
      const active =
        delta >= -1e-7 && supply + group.batteries.reduce((a, b) => a + b.charge, 0) + demand > 0;
      Object.assign(group, { supply, demand, ratio, active });
      for (const m of group.list) {
        const b = B[m.id];
        m.speed = active ? ratio * m.rate * (1 + (m.level - 1) * 0.6) : 0;
        m.status =
          b.fuel && !m.output
            ? 'Out of fuel'
            : !active
              ? supply
                ? 'Overloaded'
                : 'No power'
              : b.load < 0
                ? 'Generating'
                : 'Online';
      }
    }
    send(m, bag) {
      const g = this.g,
        b = B[m.id],
        id = Object.keys(bag)[0];
      if (!id) return false;
      for (let i = 0; i < (m.id === 'split' ? 2 : 1); i++) {
        let next = g.s.machines[offset(m, (m.dir + ((m.flip + i) % 2)) % 4)];
        const air = m.id === 'drone' && !m.receive;
        if (air)
          next = this.ports.find(
            (n) => n.receive && n.enabled && n.speed && n.channel === m.channel && sum(n.out) < 12,
          );
        if (!next || !next.enabled || (!air && !accepts(next, id))) continue;
        if (m.id === 'split') m.flip = (m.flip + i + 1) % 2;
        if (b.belt && next.id === 'merge' && next.lastInput === m.k) {
          const waiting = dirs.some((_, d) => {
            const alt = g.s.machines[offset(next, d)];
            return (
              alt &&
              alt.k !== m.k &&
              B[alt.id].belt &&
              alt.progress >= 1 &&
              offset(alt) === next.k &&
              sum(alt.input)
            );
          });
          if (waiting) continue;
        }
        if (next.id === 'merge') next.lastInput = m.k;
        add(bag, { [id]: -1 });
        add(air ? next.out : next.input, { [id]: 1 });
        if (air) g.emit('drone', { from: m, to: next, item: id });
        if (B[next.id].belt) next.enter = (m.dir + 2) % 4;
        return true;
      }
      return false;
    }
    produce(m, id, n) {
      add(m.out, { [id]: n });
      m.total += n;
      add(this.g.s.production, { [id]: n });
      const second = Math.floor(this.g.s.time);
      if (!this.recent.has(second)) this.recent.set(second, {});
      add(this.recent.get(second), { [id]: n });
      this.g.emit('cycle', m);
    }
    tick(dt) {
      if (this.dirty) this.rebuild();
      for (const group of this.groups) this.power(group, dt);
      const g = this.g;
      this.frame++;
      if (this.frame % 5 === 0)
        for (const sec of this.recent.keys()) if (sec <= Math.floor(g.s.time) - 60) this.recent.delete(sec);
      for (const m of this.all) {
        const b = B[m.id];
        if (!m.enabled) {
          m.speed = 0;
          m.status = 'Offline';
          continue;
        }
        if (!b.net) m.speed = m.rate;
        if (b.store) {
          if (m.outlet && this.frame % 3 === 0) this.send(m, m.input);
          m.status = sum(m.input) + ' / ' + b.store;
          continue;
        }
        if (!m.speed) continue;
        if (m.id === 'sensor' || m.id === 'ward') {
          const target = g.s.mobs.find(
            (a) => a.z === m.z && a.kind !== 0 && dist(a, m) < (m.id === 'ward' ? 6 : 12),
          );
          if (target && m.id === 'sensor' && this.frame % 40 === 0)
            g.say('Motion near ' + m.x + ', ' + m.y, 'alert');
          if (target && m.id === 'ward' && this.frame % 5 === 0) {
            target.hp -= 24;
            target.flee = 2;
            g.emit('pulse', m);
          }
        }
        if (!b.cycle) continue;
        if (!b.belt && sum(m.out)) this.send(m, m.out);
        if (m.id === 'drone' && m.receive) {
          m.status = 'Receiving';
          continue;
        }
        let cost,
          product,
          count = 1,
          tree;
        if (b.belt || m.id === 'drone') {
          if (!sum(m.input)) {
            m.progress = 0;
            m.status = 'Waiting';
            continue;
          }
        } else {
          if (sum(m.out) >= 24) {
            m.status = 'Output full';
            continue;
          }
          if (m.id === 'catch' && !g.rain) {
            m.status = 'Waiting for rain';
            continue;
          }
          if (m.id === 'bed' && !m.planted) {
            m.status = 'Replant seeds';
            continue;
          }
          if (m.id === 'saw') {
            tree = dirs
              .map(([x, y]) => g.tile(m.x + x, m.y + y, m.z))
              .find((t) => g.node(t) === 'tree' && !g.s.machines[t.k] && !g.s.floors[t.k]);
            if (!tree) {
              m.status = 'Needs adjacent tree';
              continue;
            }
          }
          if (b.recipes) {
            const r = R[m.recipe];
            cost = r.cost;
            product = r.item;
            count = r.count;
            if (m.id === 'kiln' && r.id !== 'char' && cost.wood && !m.input.wood) {
              const fuel = m.input.char ? 'char' : m.input.coal ? 'coal' : null;
              if (fuel) {
                cost = { ...cost, [fuel]: cost.wood };
                delete cost.wood;
              }
            }
            if (!has(m.input, cost)) {
              m.status = 'Needs ' + names[Object.keys(cost).find((id) => (m.input[id] || 0) < cost[id])];
              continue;
            }
          } else {
            product = m.ore || { pump: 'raw', catch: 'water', bed: 'wheat', saw: 'wood' }[m.id];
            count = m.id === 'saw' ? 5 : m.id === 'bed' ? 4 : 1;
          }
        }
        m.status = 'Running';
        m.progress += (dt * m.speed) / b.cycle;
        if (m.progress < 1) continue;
        if (b.belt || m.id === 'drone') {
          if (!this.send(m, m.input)) {
            m.progress = 1;
            m.status = 'Blocked';
            continue;
          }
          m.total++;
        } else {
          if (cost) add(m.input, cost, -1);
          if (tree) g.s.removed[tree.k] = g.s.time + 72;
          if (m.id === 'bed') m.planted = false;
          this.produce(m, product, count);
        }
        m.progress = 0;
      }
    }
  }
  Object.assign(HS, { sum, has, add, minerals, accepts, createMachine, Factory });
})();
