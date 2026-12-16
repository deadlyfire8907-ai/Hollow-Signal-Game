'use strict';
(() => {
  const {
    dist,
    key,
    clamp,
    hash,
    sites,
    entrances,
    resources,
    buildings: B,
    recipes: R,
    tech,
    tools,
    food,
    names,
    has,
    add,
    minerals,
  } = HS;
  const mobs = [
    ['Elk', 30, 2.7, 0],
    ['Wolf', 42, 1.9, 8],
    ['Boar', 58, 1.6, 10],
    ['Shardback', 90, 2.2, 14],
    ['Mimic', 60, 1.55, 9],
    ['Shade', 55, 2.1, 11],
    ['Custodian', 130, 1, 18],
    ['Listener', 95, 1.8, 14],
  ];
  const DAY = 960;
  function start(seed, name, mode = 'standard') {
    return {
      version: 1,
      id: Date.now() + '-' + Math.floor(Math.random() * 10000),
      seed,
      name,
      mode,
      time: 0,
      p: {
        x: 0,
        y: 0,
        z: 0,
        hp: 100,
        food: 92,
        drink: 88,
        energy: 100,
        warm: 90,
        rest: 95,
        wound: false,
        dir: 0,
        walk: 0,
      },
      bag: {},
      removed: {},
      machines: {},
      floors: {},
      unlocked: { camp: true },
      logs: [],
      production: {},
      built: {},
      seen: {},
      home: null,
      waypoint: null,
      mobs: [],
      guards: {},
      ending: '',
      deaths: 0,
      spoils: 0,
      kills: 0,
      lastRaid: 0,
      hot: ['axe', 'pick', 'ration', 'water', 'bandage', 'berry', 'meal', 'rod'],
    };
  }
  class Game {
    constructor(state, emit = () => {}) {
      this.s = state;
      this.p = state.p;
      this.bag = state.bag;
      this.world = new HS.World(state.seed);
      this.emit = emit;
      this.factory = new HS.Factory(this);
      this.cool = 0;
      this.hurt = 0;
      this.swing = 0;
      this.noise = 0;
      this.selected = null;
      this.acc = 0;
      this.second = 0;
      this.lastSay = '';
      this.sayTime = -1;
      this.stepClock = 0;
      this.climate();
      this.survey();
      this.factory.rebuild();
    }
    say(text, type = 'info') {
      if (text !== this.lastSay || this.s.time - this.sayTime > 1.4) {
        this.emit('say', { text, type });
        this.lastSay = text;
        this.sayTime = this.s.time;
      }
    }
    get era() {
      return Math.max(...Object.keys(this.s.unlocked).map((k) => tech[k].era));
    }
    tile(x, y, z = this.p.z) {
      return this.world.tile(x, y, z);
    }
    here() {
      return this.tile(this.p.x, this.p.y);
    }
    node(t) {
      if (this.s.removed[t.k] !== undefined) {
        const until = this.s.removed[t.k];
        if (!until || until > this.s.time || this.s.floors[t.k] || this.s.machines[t.k]) return null;
        delete this.s.removed[t.k];
      }
      return t.type;
    }
    nearby(id, r = 3.25) {
      const p = this.p;
      for (let y = Math.round(p.y) - Math.ceil(r); y <= p.y + r; y++)
        for (let x = Math.round(p.x) - Math.ceil(r); x <= p.x + r; x++) {
          const m = this.s.machines[key(x, y, p.z)];
          if (m?.id === id && dist(m, p) <= r) return m;
        }
    }
    blocked(x, y, z, mob = false) {
      const t = this.tile(x, y, z),
        m = this.s.machines[t.k],
        f = this.s.floors[t.k];
      if (t.b === 'wall' || (t.b === 'water' && !f)) return true;
      if (m && (!B[m.id].pass || (mob && m.id === 'door'))) return true;
      const k = this.node(t);
      if (
        ['tree', 'stone', 'wreck', 'ruin', 'post', 'lab', 'bunker'].includes(k) &&
        Math.hypot(x - t.x, y - t.y) < (k === 'tree' ? 0.34 : k === 'stone' ? 0.25 : 0.6)
      )
        return true;
      return false;
    }
    climate() {
      const t = this.s.time;
      this.day = 1 + Math.floor((t + DAY / 3) / DAY);
      this.hour = (8 + (t * 24) / DAY) % 24;
      this.sun = clamp(Math.sin(((this.hour - 6) / 12) * Math.PI) * 1.5);
      const weather = t < 110 ? 0 : hash(Math.floor(t / 110), 5, this.world.seed);
      this.weather = weather > 0.88 ? 'Storm' : weather > 0.62 ? 'Rain' : weather > 0.39 ? 'Mist' : 'Clear';
      this.rain = weather > 0.62;
      this.wind = 0.5 + 0.5 * Math.sin(t / 20);
    }
    survey() {
      const p = this.p,
        x = Math.round(p.x / 5),
        y = Math.round(p.y / 5),
        r = this.bag.lens ? 5 : 2;
      if (this.lastCell === key(x, y, p.z)) return;
      this.lastCell = key(x, y, p.z);
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++)
          if (i * i + j * j <= r * r + 1) this.s.seen[key(x + i, y + j, p.z)] = 1;
    }
    canCraft(r) {
      return !!(
        r &&
        this.s.unlocked[r.tech] &&
        (!r.station || (r.station !== 'auto' && this.nearby(r.station))) &&
        has(this.bag, r.cost) &&
        !(tools.includes(r.item) && this.bag[r.item])
      );
    }
    craft(id, n = 1) {
      const r = R[id];
      let done = 0;
      while (done < n && this.canCraft(r)) {
        add(this.bag, r.cost, -1);
        add(this.bag, { [r.item]: r.count });
        done++;
      }
      if (done) {
        this.say('Crafted  ' + names[r.item] + ' ×' + done * r.count, 'good');
        this.emit('craft');
      }
      return done;
    }
    research(id) {
      const t = tech[id],
        s = this.s;
      if (
        !t ||
        s.unlocked[id] ||
        !t.needs.every((n) => s.unlocked[n]) ||
        !has(s.bag, t.cost) ||
        s.logs.length < t.logs
      )
        return false;
      add(s.bag, t.cost, -1);
      s.unlocked[id] = true;
      this.emit('research');
      this.say(t.name + ' unlocked', 'good');
      return true;
    }
    drive() {
      const s = this.s;
      if (s.riding) {
        s.riding = false;
        this.say('On foot');
        return;
      }
      if (!s.bag.rover) {
        this.say('Research manufacturing to craft a rover');
        return;
      }
      if (s.p.z) {
        this.say('Rover requires the surface');
        return;
      }
      if (!(s.tank > 0) && !s.bag.diesel) {
        this.say('Requires refined fuel');
        return;
      }
      s.riding = true;
      this.say('Driving  ·  V to park');
    }
    use(id) {
      if (id === 'rover') {
        this.drive();
        return;
      }
      const p = this.p;
      if (!this.bag[id]) {
        this.say('No ' + names[id] + ' in pack');
        return false;
      }
      if (!food[id]) {
        this.say(
          names[id] + (tools.includes(id) ? '  •  Equipped automatically' : '  •  Crafting material'),
        );
        return false;
      }
      const [a, b, c] = food[id];
      if ((a || b) && (!a || p.food >= 100) && (!b || p.drink >= 100) && (!(c > 0) || p.hp >= 100)) {
        this.say('No need to use this yet');
        return false;
      }
      if (!a && !b && p.hp >= 100 && !p.wound) {
        this.say('Already healthy');
        return false;
      }
      add(this.bag, { [id]: -1 });
      p.food = clamp(p.food + a, 0, 100);
      p.drink = clamp(p.drink + b, 0, 100);
      p.hp = clamp(p.hp + c, 1, 100);
      if (id === 'bandage' || id === 'kit') p.wound = false;
      this.emit('eat');
      this.say('Used ' + names[id], 'good');
      return true;
    }
    checkBuild(id, t) {
      const b = B[id],
        s = this.s,
        p = this.p;
      if (!b || !s.unlocked[b.tech]) return 'Research required';
      if (dist(t, p) > 5 || t.z !== p.z) return 'Move closer';
      if (s.machines[t.k] || (b.floor && s.floors[t.k])) return 'Occupied';
      if (t.b === 'wall') return 'Bedrock';
      const resource = this.node(t);
      if (b.mine) {
        if (id === 'oilpump' ? resource !== 'oil' : !minerals.includes(resource))
          return id === 'oilpump' ? 'Place on oil' : 'Place on a mineral seam';
      } else if (resource) return 'Clear this tile';
      if (b.water && (t.b !== 'water' || s.floors[t.k])) return 'Requires open water';
      if (!b.water && t.b === 'water' && !s.floors[t.k]) return 'Build a bridge first';
      if (t.z && ['wind', 'solar', 'catch', 'bed', 'farm', 'relay'].includes(id))
        return 'Requires open sky';
      if (!b.floor && !b.pass && t.k === this.here().k) return 'Step aside';
      if (!has(this.bag, b.cost)) return 'Missing materials';
      return '';
    }
    place(id, t, dir = 0) {
      const error = this.checkBuild(id, t);
      if (error) {
        this.say(error);
        return false;
      }
      const b = B[id],
        s = this.s;
      add(this.bag, b.cost, -1);
      const m = HS.createMachine(t, id, dir);
      if (s.floors[t.k]?.id === 'foundation') m.hp *= 2;
      m.maxHp = m.hp;
      if (b.floor) s.floors[t.k] = m;
      else {
        s.machines[t.k] = m;
        this.factory.dirty = true;
      }
      s.built[id] = true;
      if (id === 'tent' || id === 'hut') s.home = t.k;
      this.emit('build', t);
      this.say('Built ' + b.name, 'good');
      return true;
    }
    remove(t, ruined = false) {
      const s = this.s,
        m = s.machines[t.k] || s.floors[t.k];
      if (!m || (!ruined && (dist(t, this.p) > 5 || t.z !== this.p.z))) return false;
      if (!ruined && m.id === 'bridge' && t.k === this.here().k) {
        this.say('Step off the bridge');
        return false;
      }
      if (!ruined) {
        add(this.bag, B[m.id].cost);
        add(this.bag, m.input);
        add(this.bag, m.out);
        if (m.level > 1) add(this.bag, { gear: 2, plate: 2 }, m.level - 1);
      }
      if (m.id === 'bed' && !m.planted && !ruined) add(this.bag, { seed: -2 });
      delete (B[m.id].floor ? s.floors : s.machines)[t.k];
      if (s.home === t.k) s.home = null;
      this.factory.dirty = true;
      this.say(B[m.id].name + (ruined ? ' destroyed' : ' dismantled'));
      this.emit('build', t);
      return true;
    }
    target(aim) {
      const p = this.p;
      let best = null,
        score = 99;
      if (aim && dist(aim, p) <= 2.45 && (this.node(aim) || this.s.machines[aim.k] || aim.b === 'water'))
        return aim;
      for (let y = Math.round(p.y) - 2; y <= p.y + 2; y++)
        for (let x = Math.round(p.x) - 2; x <= p.x + 2; x++) {
          const t = this.tile(x, y),
            m = this.s.machines[t.k],
            type = this.node(t);
          if (!m && !type && t.b !== 'water') continue;
          const d = dist(p, t);
          if (d > 2.25) continue;
          const v = d - (type === 'cache' ? 1 : 0) + (m && B[m.id].pass ? 0.42 : 0);
          if (v < score) {
            best = t;
            score = v;
          }
        }
      return best;
    }
    act(t) {
      const { s, p, bag } = this;
      if (!t || dist(p, t) > 2.55 || p.z !== t.z) {
        this.say(t ? 'Move closer' : 'Nothing in reach');
        return;
      }
      if (this.cool > 0) return;
      const m = s.machines[t.k],
        k = this.node(t);
      if (m) {
        this.emit('open', m);
        return;
      }
      if (t.poi) {
        if (k !== 'exit' && !s.logs.includes(t.poi.id)) {
          s.logs.push(t.poi.id);
          if (t.poi.id) add(bag, { ration: 1, ironOre: 3, water: 1 });
          this.emit('research');
        }
        this.emit('log', t);
        return;
      }
      if (t.b === 'water') {
        add(bag, { raw: 2 });
        const fish = bag.rod && Math.random() < 0.46;
        if (fish) add(bag, { fish: 1 });
        this.say('+2 River water' + (fish ? '   +1 Fish' : ''), 'good');
        this.cool = 0.85;
        this.emit('splash');
        return;
      }
      const def = resources[k];
      if (!def) return;
      const [name, hp, yieldBag, tool] = def;
      if (tool && !bag[tool] && !(tool === 'pick' && bag.steelPick)) {
        this.say('Requires ' + names[tool] + '  •  C to craft');
        return;
      }
      if (p.energy < 4) {
        this.say('Catch your breath');
        return;
      }
      this.cool = 0.31;
      this.swing = 0.22;
      this.noise = 2.5;
      p.energy -= k === 'cache' ? 0 : 3;
      if (this.selected?.k !== t.k) this.selected = { k: t.k, hp, max: hp };
      this.selected.hp -=
        bag.steelPick && (tool === 'pick' || tool === 'steelPick' || k === 'stone')
          ? 3
          : tool === 'axe' || (k === 'stone' && bag.pick)
            ? 2
            : 1;
      this.emit('hit', { t, wood: k === 'tree' || k === 'twig', k });
      if (this.selected.hp <= 0) {
        add(bag, yieldBag);
        s.removed[t.k] =
          k === 'cache'
            ? 0
            : s.time + (['berries', 'hemp', 'twig'].includes(k) ? 120 : k === 'tree' ? 420 : 960);
        this.say(
          Object.entries(yieldBag)
            .map(([id, n]) => '+' + n + ' ' + names[id])
            .join('   '),
          'good',
        );
        this.selected = null;
      }
    }
    descend(t) {
      if (!t?.poi || !entrances.includes(t.poi.type) || dist(t, this.p) > 2.6) return;
      const p = this.p;
      this.s.riding = false;
      p.z = 1 - p.z;
      p.x = t.x;
      p.y = t.y;
      p.dir = 0;
      this.selected = null;
      this.cool = 0.5;
      this.survey();
      this.say(p.z ? 'Underground  •  E at ladder to return' : 'Back on the surface');
      this.emit('travel');
    }
    sleep(m) {
      const s = this.s,
        p = this.p;
      if (p.food < 16 || p.drink < 16) {
        this.say('Eat and drink before sleeping');
        return false;
      }
      s.home = m.k;
      const hours = this.hour >= 18 || this.hour < 6 ? (30 - this.hour) % 24 : 3;
      const elapsed = (hours * DAY) / 24;
      // Fast-forward on the same clock, with a capped number of unattended cycles.
      let left = elapsed;
      while (left > 0.001) {
        const dt = Math.min(0.5, left);
        s.time += dt;
        left -= dt;
        this.climate();
        this.factory.tick(dt);
      }
      this.spoil(elapsed);
      p.food -= 12;
      p.drink -= 14;
      p.rest = 100;
      p.warm = 100;
      p.hp = Math.min(100, p.hp + 25);
      s.mobs = s.mobs.filter((a) => dist(a, p) > 8);
      this.say('Rested  •  Day ' + this.day, 'good');
      return true;
    }
    spoil(dt) {
      const s = this.s;
      s.spoils += dt;
      if (s.spoils < 480) return;
      s.spoils -= 480;
      for (const bag of [
        s.bag,
        ...Object.values(s.machines)
          .filter((m) => m.id === 'chest')
          .map((m) => m.input),
      ]) {
        for (const id of ['berry', 'meat', 'fish'])
          if (bag[id]) {
            const n = Math.ceil(bag[id] * 0.5);
            add(bag, { [id]: -n, rot: n });
            if (bag === s.bag) this.say('Some food spoiled into compost');
          }
      }
    }
    spawn(kind, x, y, raid = false) {
      const p = this.p;
      for (let i = 0; i < 12; i++) {
        const a = x + Math.round(Math.random() * 4 - 2),
          b = y + Math.round(Math.random() * 4 - 2);
        if (!this.blocked(a, b, p.z, true) && Math.hypot(a - p.x, b - p.y) > 3) {
          this.s.mobs.push({
            x: a,
            y: b,
            z: p.z,
            ox: a,
            oy: b,
            kind,
            hp: mobs[kind][1],
            flee: 0,
            raid,
            angle: 0,
            cd: 0.5,
          });
          return;
        }
      }
    }
    attack(aim) {
      if (this.cool > 0 || this.p.energy < 5) return;
      const { p, bag, s } = this;
      const range = bag.coil ? 5 : 2.35;
      const target = s.mobs
        .filter((a) => a.z === p.z && dist(a, p) <= range && a.hp > 0)
        .sort((a, b) => dist(a, aim || p) - dist(b, aim || p))[0];
      this.cool = 0.39;
      this.swing = 0.24;
      this.noise = 4;
      p.energy -= 5;
      this.emit('pulse', p);
      if (!target) return;
      target.hp -= bag.coil ? 45 : bag.axe ? 24 : 15;
      target.flee = target.hp < 13 ? 1.2 : 0.22;
      this.emit('hit', { t: target, k: 'mob' });
    }
    creatures(dt) {
      const { p, s } = this;
      for (const a of s.mobs) {
        if (a.z !== p.z || a.hp <= 0) continue;
        const [name, hp, speed, damage] = mobs[a.kind],
          d = dist(a, p);
        a.cd -= dt;
        a.flee -= dt;
        let chase = d < (this.sun < 0.25 ? 9 : 5) + this.noise || a.raid;
        let dx = p.x - a.x,
          dy = p.y - a.y,
          v = speed;
        if (a.flee > 0 || (!damage && d < 4)) {
          dx = -dx;
          dy = -dy;
        } else if (!chase || !damage) {
          dx = a.ox + Math.cos(s.time * 0.34 + a.oy) * 3 - a.x;
          dy = a.oy + Math.sin(s.time * 0.34 + a.ox) * 3 - a.y;
          v *= 0.44;
        } else if (d < 1.05) {
          if (this.hurt <= 0 && a.cd <= 0) {
            this.hurt = 0.74;
            p.hp -= damage * (s.mode === 'quiet' ? 0.45 : 1);
            p.wound ||= Math.random() < 0.16;
            this.emit('hurt');
            a.cd = 1.55;
            a.flee = 0.35;
          }
          continue;
        }
        a.angle = Math.atan2(dy, dx);
        for (const offset of [0, 0.85, -0.85, 1.55, -1.55]) {
          const x = a.x + Math.cos(a.angle + offset) * v * dt,
            y = a.y + Math.sin(a.angle + offset) * v * dt;
          if (!this.blocked(x, y, a.z, true)) {
            a.x = x;
            a.y = y;
            break;
          }
          const t = this.tile(x, y),
            m = s.machines[t.k];
          if (m && damage && chase && a.cd < 0) {
            m.hp -= damage;
            a.cd = 1.4;
            if (m.hp <= 0) this.remove(t, true);
            break;
          }
        }
      }
      s.mobs = s.mobs.filter((a) => {
        if (a.hp <= 0) {
          const loot =
            a.kind < 3 ? { meat: 2, fibre: 2 } : a.kind > 4 ? { quartz: 1, coal: 2 } : { coal: 2 };
          add(s.bag, loot);
          s.kills++;
          this.say(
            'Recovered ' +
              Object.keys(loot)
                .map((k) => names[k])
                .join(' + '),
            'good',
          );
          return false;
        }
        return a.z === p.z && dist(a, p) < 32;
      });
    }
    survival() {
      const { s, p } = this,
        t = this.here(),
        cold = p.z || this.sun < 0.25 || this.rain,
        protectedTile = s.floors[t.k]?.id === 'roof';
      const warm = this.nearby('fire', 4) || this.nearby('hut', 3) || this.nearby('tent', 2);
      const rate = s.mode === 'quiet' ? 0.54 : 1;
      p.food = Math.max(0, p.food - 0.105 * rate);
      p.drink = Math.max(0, p.drink - 0.145 * rate);
      p.rest = Math.max(0, p.rest - 0.069 * rate);
      p.warm = clamp(
        p.warm + (warm ? 1.5 : cold && !protectedTile && !s.bag.coat ? -0.24 * rate : 0.27),
        0,
        100,
      );
      const danger = !p.food || !p.drink || !p.warm || !p.rest;
      p.hp = clamp(
        p.hp +
          (danger ? -0.67 : p.wound ? -0.04 : p.food > 58 && p.drink > 50 ? 0.13 : 0) -
          (t.b === 'zone' && !s.bag.coat ? 0.15 : 0),
        0,
        100,
      );
      if (danger)
        this.say(
          !p.drink ? 'Dehydrated' : !p.food ? 'Starving' : !p.warm ? 'Freezing' : 'Exhausted',
          'alert',
        );
      this.spoil(1);
      this.survey();
      const night = this.sun < 0.2 || p.z;
      const activity = this.factory.all.filter(
        (m) => m.z === p.z && dist(m, p) < 15 && m.status === 'Running',
      ).length;
      this.noise = Math.max(this.noise, Math.min(5, activity * 0.4));
      if (s.mobs.length < 8 && Math.random() < 0.1) {
        const a = Math.random() * 6.28,
          hostile = s.time > 95 || Math.hypot(p.x, p.y) > 14;
        const kind =
          hostile && Math.random() < (night ? 0.88 : 0.33) * rate
            ? night
              ? 3 + Math.floor(Math.random() * 3)
              : 1 + Math.floor(Math.random() * 2)
            : 0;
        this.spawn(kind, p.x + Math.cos(a) * 12, p.y + Math.sin(a) * 12);
      }
      for (const l of sites)
        if (l.z === p.z && l.id > 0 && l.id !== 2 && dist(l, p) < 11 && !s.guards[l.id]) {
          this.spawn(l.id > 4 ? 7 : 4, l.x + 2, l.y);
          s.guards[l.id] = true;
        }
      if (night && s.lastRaid !== this.day && activity > 1 && s.mode !== 'quiet') {
        s.lastRaid = this.day;
        this.say('Something heard the machines', 'alert');
        for (let i = 0; i < Math.min(5, 2 + activity / 5); i++)
          this.spawn(i % 2 ? 3 : 4, p.x - 11, p.y + i, true);
      }
    }
    recover() {
      const { s, p } = this,
        h = s.machines[s.home] || { x: 0, y: 0, z: 0 };
      let x = h.x,
        y = h.y;
      for (let i = 0; i < 400 && this.blocked(x, y, h.z); i++) {
        x = h.x + Math.round(Math.cos(i) * Math.sqrt(i));
        y = h.y + Math.round(Math.sin(i) * Math.sqrt(i));
      }
      Object.assign(p, {
        x,
        y,
        z: h.z,
        hp: 80,
        food: 65,
        drink: 70,
        warm: 90,
        rest: 90,
        wound: false,
        energy: 100,
      });
      s.riding = false;
      s.deaths++;
      s.mobs = [];
      this.hurt = 4;
      this.emit('travel');
    }
    update(dt, input = {}) {
      const { s, p } = this;
      if (p.hp <= 0) return;
      s.time += dt;
      this.climate();
      this.cool -= dt;
      this.swing -= dt;
      this.hurt -= dt;
      this.noise = Math.max(0, this.noise - dt);
      const x = input.x || 0,
        y = input.y || 0,
        mag = Math.hypot(x, y),
        run = mag && input.run && p.energy > 2 && p.rest > 8;
      if (mag) {
        if (s.riding) {
          if (!(s.tank > 0) && s.bag.diesel) {
            add(s.bag, { diesel: -1 });
            s.tank = 60;
          }
          s.tank = Math.max(0, (s.tank || 0) - dt);
          if (!s.tank) {
            this.say('Rover out of fuel');
            s.riding = false;
          }
          this.noise = 7;
        }
        const t = this.here(),
          speed =
            (s.riding ? 8 : run ? 5.6 : 3.4) *
            (s.floors[t.k]?.id === 'road' ? 1.4 : t.b === 'marsh' ? 0.66 : 1) *
            (p.wound ? 0.84 : 1);
        const substeps = Math.ceil((speed * dt) / 0.22) || 1;
        for (let i = 0; i < substeps; i++) {
          const nx = p.x + ((x / mag) * dt * speed) / substeps,
            ny = p.y + ((y / mag) * dt * speed) / substeps;
          if (!this.blocked(nx, p.y, p.z)) p.x = nx;
          if (!this.blocked(p.x, ny, p.z)) p.y = ny;
        }
        p.walk += dt * speed;
        p.dir = Math.abs(y) >= Math.abs(x) ? (y < 0 ? 2 : 0) : x > 0 ? 1 : 3;
        if (p.walk > this.stepClock) {
          this.emit('step', t.b);
          this.stepClock = p.walk + 0.92;
        }
      }
      p.moving = !!mag;
      p.energy = clamp(p.energy + dt * (run && !s.riding ? -15 : this.swing > 0 ? 0 : 11), 0, 100);
      this.acc += dt;
      this.second += dt;
      while (this.acc >= 0.2) {
        this.factory.tick(0.2);
        this.acc -= 0.2;
      }
      if (this.second >= 1) {
        this.second -= 1;
        this.survival();
      }
      this.creatures(dt);
      if (s.waypoint && s.waypoint.z === p.z && dist(s.waypoint, p) < 1.2) {
        s.waypoint = null;
        this.say('Waypoint reached');
      }
      if (p.hp <= 0) {
        p.hp = 0;
        this.emit('down');
      }
    }
  }
  Object.assign(HS, { Game, start, mobs, DAY });
})();
