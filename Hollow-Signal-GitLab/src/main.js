'use strict';
(() => {
  const { Game, View, Sound, UI, buildings: B, recipes: R, clamp, dist, sites, tabs, keys, $, add } = HS;
  const PREFIX = 'hollow-signal.v1.';
  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + k));
    } catch {
      return null;
    }
  };
  const write = (k, obj) => {
    try {
      localStorage.setItem(PREFIX + k, JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  };
  function validate(s) {
    const numeric = (n) => Number.isFinite(n) && Math.abs(n) < 1e8;
    const bag = (obj) =>
      obj &&
      typeof obj === 'object' &&
      Object.entries(obj).every(([k, n]) => Object.hasOwn(HS.names, k) && Number.isSafeInteger(n) && n > 0);
    const validKey = (k) => /^-?\d+,-?\d+,[01]$/.test(k);
    if (
      !s ||
      s.version !== 1 ||
      typeof s.seed !== 'string' ||
      typeof s.name !== 'string' ||
      !bag(s.bag) ||
      !numeric(s.time) ||
      s.time < 0 ||
      !['quiet', 'standard'].includes(s.mode) ||
      ![0, 1].includes(s.p.z) ||
      !s.built ||
      !s.guards ||
      !numeric(s.spoils) ||
      (s.tank !== undefined && !numeric(s.tank)) ||
      (s.waypoint &&
        (!numeric(s.waypoint.x) || !numeric(s.waypoint.y) || ![0, 1].includes(s.waypoint.z))) ||
      !s.unlocked.camp ||
      !Object.keys(s.unlocked).every((k) => Object.hasOwn(HS.tech, k)) ||
      !s.logs.every((i) => Number.isInteger(i) && sites[i]) ||
      !s.hot.every((k) => Object.hasOwn(HS.names, k)) ||
      s.hot.length !== 8 ||
      !bag(s.production) ||
      !['x', 'y', 'hp', 'energy', 'food', 'drink', 'rest', 'warm', 'walk', 'dir', 'z'].every((k) =>
        numeric(s.p[k]),
      ) ||
      !s.mobs.every((a) => HS.mobs[a.kind] && numeric(a.x) && numeric(a.y)) ||
      ![s.removed, s.seen].every((o) => Object.keys(o).every(validKey))
    )
      throw Error('Incompatible save');
    for (const [k, m] of Object.entries({ ...s.machines, ...s.floors })) {
      const b = B[m.id];
      if (
        !validKey(k) ||
        k !== m.k ||
        k !== HS.key(m.x, m.y, m.z) ||
        !Object.hasOwn(B, m.id) ||
        !bag(m.input) ||
        !bag(m.out) ||
        ![0, 1, 2, 3].includes(m.dir) ||
        !numeric(m.hp) ||
        !numeric(m.rate) ||
        !numeric(m.progress) ||
        !numeric(m.level) ||
        !numeric(m.charge) ||
        (b.recipes && !b.recipes.includes(m.recipe)) ||
        (m.ore && !Object.hasOwn(HS.names, m.ore))
      )
        throw Error('Invalid structure');
      if (
        ![m.total, m.fuel, m.channel, m.speed, m.ratio, m.x, m.y, m.z].every(numeric) ||
        (m.maxHp !== undefined && !numeric(m.maxHp)) ||
        (m.filter && !Object.hasOwn(HS.names, m.filter)) ||
        (!b.recipes && m.recipe)
      )
        throw Error('Invalid machine settings');
      m.status = 'Idle';
    }
    return s;
  }
  class Application {
    constructor() {
      this.opts = {
        volume: 38,
        muted: false,
        music: true,
        low: false,
        hints: true,
        detail: true,
        zoom: 1,
        ...read('options'),
      };
      this.view = new View($('game'), this.opts);
      this.sound = new Sound(this.opts);
      this.mouse = { x: 0, y: 0, active: false };
      this.ui = new UI(this);
      this.ui.title();
      this.events();
      this.last = 0;
      this.uiTime = 0;
      this.frame = this.frame.bind(this);
      requestAnimationFrame(this.frame);
    }
    clear() {
      this.held = new Set();
      this.clicked = false;
      this.mouse.active = false;
      this.repeat = 0;
    }
    seed() {
      return 'KV-' + Math.floor(100000 + Math.random() * 900000);
    }
    slots() {
      const out = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k.startsWith(PREFIX + 'slot.')) continue;
          const s = read(k.slice(PREFIX.length));
          if (!s || !/^\d+-\d+$/.test(s.id)) continue;
          out.push({ id: s.id, name: s.name, date: s.date, day: 1 + Math.floor((s.time + 320) / 960) });
        }
      } catch {}
      return out.sort((a, b) => b.date - a.date);
    }
    save(manual = false) {
      if (!this.game) return false;
      const s = this.game.s;
      s.date = Date.now();
      const ok = write('slot.' + s.id, s);
      if (!ok) this.ui.say('Storage unavailable. Export your save from Pause.', 'alert');
      else if (manual) this.ui.say('World saved', 'good');
      this.auto = 0;
      return ok;
    }
    load(s) {
      try {
        const g = new Game(validate(s), (type, data) => this.handle(type, data));
        this.game = g;
        this.view.parts = [];
        this.view.flights = [];
        this.ui.enter();
        this.save();
        if (g.p.hp <= 0) this.ui.open('down');
      } catch (e) {
        console.error(e);
        this.ui.say('Could not open this save. Check the file version.', 'alert');
      }
    }
    handle(type, data) {
      const ui = this.ui,
        g = this.game;
      if (type === 'say') {
        ui.say(data.text, data.type);
        return;
      }
      if (type === 'open') {
        ui.machine = data;
        ui.open('machine');
        return;
      }
      if (type === 'log') {
        ui.fromJournal = false;
        ui.record = data;
        ui.open('record');
        return;
      }
      if (type === 'down') ui.open('down');
      if (type === 'travel') {
        ui.tile = null;
        ui.focus = null;
        this.clear();
      }
      if (type !== 'cycle' || dist(g.p, data) < 14) {
        this.view.effect(type, data);
        this.sound.play(type, data);
      }
    }
    option() {
      write('options', this.opts);
      this.sound.volume();
      this.view.resize();
      this.ui.quick();
    }
    open(k) {
      if (k === 'map') {
        this.ui.mapZ = this.game.p.z;
        this.ui.mapX = this.game.p.x;
        this.ui.mapY = this.game.p.y;
      }
      this.ui.open(k);
    }
    choose(action, shift = false) {
      const [cmd, id, arg] = action.split(':'),
        ui = this.ui,
        g = this.game,
        s = g?.s,
        m = ui.machine;
      const render = () => ui.open(ui.panel, true);
      this.sound.start();
      this.sound.play('click');
      switch (cmd) {
        case 'open':
          this.open(id);
          break;
        case 'back':
          ui.back();
          break;
        case 'roll':
          $('seed').value = this.seed();
          break;
        case 'start':
          this.load(
            HS.start(
              $('seed').value.trim() || this.seed(),
              $('worldname').value.trim() || 'Blackpine Valley',
              $('mode').value,
            ),
          );
          break;
        case 'load':
          this.load(read('slot.' + id));
          break;
        case 'remove':
          ui.pending = id;
          ui.open('confirm');
          break;
        case 'erase':
          localStorage.removeItem(PREFIX + 'slot.' + id);
          ui.title();
          ui.open('saves');
          break;
        case 'save':
          this.save(true);
          break;
        case 'export': {
          const data = id ? read('slot.' + id) : s;
          const a = document.createElement('a');
          a.download = 'Hollow-Signal-' + data.id + '.json';
          a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          break;
        }
        case 'sample': {
          const sample = structuredClone(HS.example);
          sample.id = HS.start('', '').id;
          this.load(sample);
          ui.say('Riverside works  ·  P for production, E to inspect', 'good');
          break;
        }
        case 'import':
          $('file').click();
          break;
        case 'quit':
          if (!this.save()) {
            ui.open('discard');
            break;
          }
        case 'leave':
          this.game = null;
          ui.title();
          break;
        case 'recover':
          g.recover();
          ui.close();
          this.save();
          break;
        case 'mute':
          this.opts.muted = !this.opts.muted;
          this.option();
          break;
        case 'option':
          this.opts[id] = !this.opts[id];
          this.option();
          render();
          break;
        case 'fullscreen':
          (document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen()
          ).catch(() => ui.say('Fullscreen is unavailable here'));
          break;
        case 'group':
          ui.group = id === 'All' ? '' : id;
          render();
          $('content').scrollTop = 0;
          break;
        case 'make':
        case 'batch':
          g.craft(id, cmd === 'batch' ? 5 : 1);
          render();
          break;
        case 'learn':
          g.research(id);
          render();
          break;
        case 'pick':
          ui.pinItem = id;
          render();
          break;
        case 'bind':
          s.hot[Number(id)] = ui.pinItem;
          render();
          break;
        case 'use':
          g.use(id);
          if (ui.panel) {
            if (!s.bag[id]) ui.pinItem = '';
            render();
          }
          break;
        case 'place':
        case 'demolish':
          ui.close();
          ui.build = id || 'delete';
          break;
        case 'record':
          ui.fromJournal = true;
          ui.record = { poi: sites[id] };
          ui.open('record');
          break;
        case 'listen': {
          if (ui.audio) {
            speechSynthesis.cancel();
            ui.audio = null;
            break;
          }
          const a = new SpeechSynthesisUtterance(ui.record.poi.text);
          a.lang = 'en-US';
          a.rate = 0.88;
          a.volume = this.opts.muted ? 0 : this.opts.volume / 100;
          a.onend = () => {
            ui.audio = null;
          };
          ui.audio = a;
          speechSynthesis.speak(a);
          break;
        }
        case 'descend':
          ui.close();
          g.descend(ui.record);
          break;
        case 'deposits':
          ui.oreMap = !ui.oreMap;
          render();
          break;
        case 'level':
          ui.mapZ = 1 - ui.mapZ;
          render();
          break;
        case 'center':
          this.open('map');
          break;
        case 'out':
        case 'in':
          ui.mapZoom = clamp(ui.mapZoom + (cmd === 'out' ? -2 : 2), 2, 20);
          ui.drawMap();
          break;
        case 'clearpoint':
          s.waypoint = null;
          ui.drawMap();
          break;
        case 'site':
        case 'base':
        case 'locate':
        case 'pickstat': {
          const to =
            cmd === 'site'
              ? sites[id]
              : cmd === 'base'
                ? s.machines[s.home] || { x: 0, y: 0, z: 0 }
                : cmd === 'locate'
                  ? s.machines[id]
                  : Object.values(s.machines).find(
                      (m) =>
                        m.ore === id ||
                        R[m.recipe]?.item === id ||
                        { pump: 'raw', catch: 'water', bed: 'wheat', saw: 'wood' }[m.id] === id,
                    );
          if (!to) {
            ui.say('No current producer for this item');
            break;
          }
          ui.mapX = to.x;
          ui.mapY = to.y;
          ui.mapZ = cmd === 'site' && ui.mapZ && !to.z ? 1 : to.z;
          s.waypoint = { x: to.x, y: to.y, z: ui.mapZ };
          ui.open('map');
          break;
        }
        case 'take':
          add(s.bag, { [arg]: m[id][arg] });
          delete m[id][arg];
          if (B[m.id].belt) m.progress = 0;
          render();
          break;
        case 'put': {
          let n = shift ? s.bag[id] : 1;
          while (n-- && s.bag[id] && HS.accepts(m, id)) {
            add(m.input, { [id]: 1 });
            add(s.bag, { [id]: -1 });
          }
          render();
          break;
        }
        case 'station':
          ui.open('craft');
          ui.group = B[id].name;
          render();
          break;
        case 'sleep':
          if (g.sleep(m)) {
            ui.close();
            this.save();
          }
          break;
        case 'plant':
          if (s.bag.seed >= 2) {
            add(s.bag, { seed: -2 });
            m.planted = true;
            m.status = 'Growing';
            render();
          }
          break;
        case 'toggle':
          m.enabled = !m.enabled;
          g.factory.dirty = true;
          m.status = m.enabled ? 'Starting' : 'Offline';
          m.speed = 0;
          render();
          break;
        case 'outlet':
          m.outlet = !m.outlet;
          render();
          break;
        case 'route':
          m.receive = !m.receive;
          render();
          break;
        case 'turn':
          m.dir = (m.dir + 1) % 4;
          render();
          break;
        case 'repair':
          if (s.bag.wood) {
            add(s.bag, { wood: -1 });
            m.hp = m.maxHp || B[m.id].hp || 100;
            render();
          }
          break;
        case 'upgrade':
          if (m.level < 3 && HS.has(s.bag, { plate: 2, gear: 2 })) {
            add(s.bag, { plate: -2, gear: -2 });
            m.level++;
            render();
          }
          break;
        case 'salvage':
          if (g.remove(m)) ui.close();
          break;
        case 'transmit':
          if (m.speed) ui.open('transmit');
          break;
        case 'end':
          if (!s.ending && m.speed) {
            s.ending = id;
            this.save();
            this.sound.play('research');
            render();
          }
          break;
      }
      if (g && !ui.home) ui.refresh();
    }
    events() {
      const ui = this.ui;
      document.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-do]');
        if (b) {
          this.choose(b.dataset.do, e.shiftKey);
          return;
        }
        if (e.target === $('overlay')) ui.back();
      });
      $('file').onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          if (f.size > 6e6) throw Error();
          const s = validate(JSON.parse(await f.text()));
          s.id = HS.start('', '').id;
          this.load(s);
        } catch {
          ui.say('Invalid or incompatible save', 'alert');
        }
        e.target.value = '';
      };
      document.addEventListener('input', (e) => {
        if (['volume', 'zoom'].includes(e.target.id)) {
          this.opts[e.target.id] = Number(e.target.value);
          if (e.target.id === 'volume') this.opts.muted = false;
          this.option();
        }
      });
      document.addEventListener('change', (e) => {
        const id = e.target.id,
          m = ui.machine;
        if (!m || ui.panel !== 'machine' || !['recipe', 'rate', 'filter', 'ratio', 'channel'].includes(id))
          return;
        m[id] = ['rate', 'ratio', 'channel'].includes(id) ? Number(e.target.value) : e.target.value;
        if (id === 'recipe') m.progress = 0;
        ui.open('machine', true);
      });
      window.addEventListener('resize', () => {
        this.view.resize();
        ui.drawMap();
      });
      window.addEventListener('pagehide', () => {
        if (this.game) this.save();
      });
      window.addEventListener('blur', () => this.clear());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.game) {
          this.save();
          if (!ui.panel) ui.open('pause');
        }
        if (this.sound.c) {
          if (document.hidden) this.sound.c.suspend();
          else this.sound.c.resume();
        }
      });
      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (k === 'escape') {
          if (e.repeat) return;
          if (ui.panel) ui.back();
          else if (ui.build) ui.build = '';
          else if (this.game) ui.open('pause');
          return;
        }
        if (ui.panel === 'new' && k === 'enter') {
          this.choose('start');
          return;
        }
        if (
          !this.game ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          ['INPUT', 'SELECT'].includes(e.target.tagName)
        )
          return;
        if (['tab', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
        if (e.repeat) return;
        const target = k === 'tab' ? 'pack' : Object.keys(tabs).find((t) => keys[t].toLowerCase() === k);
        if (target && (!ui.panel || tabs[ui.panel])) {
          if (target === ui.panel) ui.close();
          else this.open(target);
          return;
        }
        if (ui.panel) return;
        if (k === 'r' && ui.build) ui.dir = (ui.dir + 1) % 4;
        if (k === 'x') ui.build = ui.build === 'delete' ? '' : 'delete';
        if (/^[1-8]$/.test(k)) this.choose('use:' + this.game.s.hot[Number(k) - 1]);
        if (k === 'l') {
          ui.links = !ui.links;
          ui.say(ui.links ? 'Power links  ·  Amber drive, blue grid, red stalled' : 'Power links hidden');
        }
        if (k === 'v') this.game.drive();
        if (k === 'e' && !ui.build) {
          this.game.act(this.game.target(ui.tile));
          this.repeat = 0.22;
          if (ui.panel) return;
        }
        if (k === ' ' && !ui.build) this.game.attack(ui.tile);
        this.held.add(k);
      });
      window.addEventListener('keyup', (e) => this.held.delete(e.key.toLowerCase()));
      $('game').addEventListener('wheel', (e) => {
        if (ui.panel || ui.home) return;
        this.opts.zoom = clamp(this.opts.zoom - Math.sign(e.deltaY) * 0.1, 0.7, 1.65);
        this.option();
      });
      const point = (e) => {
        Object.assign(this.mouse, { active: true, x: e.clientX, y: e.clientY });
      };
      $('game').addEventListener('pointermove', point);
      $('game').addEventListener('contextmenu', (e) => e.preventDefault());
      $('game').addEventListener('pointerdown', (e) => {
        if (ui.panel || ui.home) return;
        this.sound.start();
        point(e);
        const g = this.game,
          t = ui.build ? this.view.locate(g, this.mouse) : this.view.pick(g, this.mouse);
        if (e.button === 2) {
          ui.build = '';
          return;
        }
        if (e.button !== 0) return;
        if (ui.build) {
          if (ui.build === 'delete') g.remove(t);
          else g.place(ui.build, t, ui.dir);
        } else {
          this.clicked = true;
          this.repeat = 0;
          this.interact(t);
        }
      });
      document.addEventListener('pointerdown', (e) => {
        if (e.target.id === 'chart') this.drag = { x: e.clientX, y: e.clientY, cx: ui.mapX, cy: ui.mapY };
      });
      window.addEventListener('pointermove', (e) => {
        if (this.drag && ui.panel === 'map') {
          ui.mapX = this.drag.cx + (this.drag.x - e.clientX) / ui.mapZoom;
          ui.mapY = this.drag.cy + (this.drag.y - e.clientY) / ui.mapZoom;
          ui.drawMap();
        }
      });
      window.addEventListener('pointerup', (e) => {
        this.clicked = false;
        if (
          this.drag &&
          ui.panel === 'map' &&
          Math.hypot(this.drag.x - e.clientX, this.drag.y - e.clientY) < 5
        ) {
          const r = $('chart').getBoundingClientRect();
          this.game.s.waypoint = {
            x: Math.round(ui.mapX + (e.clientX - r.left - r.width / 2) / ui.mapZoom),
            y: Math.round(ui.mapY + (e.clientY - r.top - r.height / 2) / ui.mapZoom),
            z: ui.mapZ,
          };
          ui.drawMap();
        }
        this.drag = null;
      });
    }
    interact(t) {
      const g = this.game;
      if (!t) return;
      const a = g.s.mobs.find((a) => a.z === g.p.z && Math.hypot(a.x - t.x, a.y - 0.4 - t.y) < 1);
      if (a) g.attack(a);
      else if (g.node(t) || g.s.machines[t.k] || t.b === 'water') g.act(t);
      else if (this.ui.focus) g.act(this.ui.focus);
      this.repeat = 0.13;
    }
    frame(now) {
      requestAnimationFrame(this.frame);
      if (now - this.last < (this.opts.low ? 31 : 14)) return;
      const ui = this.ui,
        g = this.game,
        dt = clamp((now - this.last) / 1000, 0, 0.08);
      this.last = now;
      this.sound.tick(dt, g);
      if (!g || ui.home) return;
      if (!ui.panel) {
        const key = (a, b) => Number(this.held.has(a) || this.held.has(b));
        const input = {
          x: key('d', 'arrowright') - key('a', 'arrowleft'),
          y: key('s', 'arrowdown') - key('w', 'arrowup'),
          run: this.held.has('shift'),
        };
        g.update(dt, input);
        ui.tile = this.mouse.active
          ? ui.build
            ? this.view.locate(g, this.mouse)
            : this.view.pick(g, this.mouse)
          : null;
        ui.focus = g.target(ui.tile);
        this.repeat -= dt;
        if (!ui.panel && !ui.build) {
          if (this.held.has(' ')) g.attack(ui.tile);
          else if (this.repeat <= 0 && this.clicked) this.interact(ui.tile);
          else if (this.repeat <= 0 && this.held.has('e')) {
            g.act(ui.focus);
            this.repeat = 0.14;
          }
        }
        this.auto += dt;
        if (this.auto >= 30) this.save();
        if (now > this.uiTime) {
          ui.refresh();
          this.uiTime = now + 90;
        }
        this.view.draw(g, ui, now / 1000, dt);
      }
    }
  }
  HS.ready
    .then(() => {
      new Application();
    })
    .catch((e) => {
      console.error(e);
      $('splashNav').textContent = 'Artwork failed to load. Open the complete build and refresh.';
    });
})();
