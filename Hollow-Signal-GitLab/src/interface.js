'use strict';
(() => {
  const {
    names,
    food,
    tools,
    recipes: R,
    tech: T,
    eras,
    buildings: B,
    sites,
    resources,
    entrances,
    icons,
    itemArt,
    dist,
    biomes,
    key,
    has,
    add,
    clamp,
    sum,
  } = HS;
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (a) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[a],
    );
  const paths = {
    plus: 'M12 4v16M4 12h16',
    play: 'M6 4l13 8-13 8z',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    saves: 'M3 6q0-2 2-2h5l2 3h8q1 0 1 2v10H3z M3 10h18',
    settings: 'M5 4v7m0 4v5M12 4v2m0 4v10M19 4v10m0 4v2M2 11h6v4H2zM9 6h6v4H9zM16 14h6v4h-6z',
    guide: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    pack: 'M4 10q0-5 5-5h6q5 0 5 5v11H4zM9 5V2h6v3M7 21v-7h10v7M10 10h4',
    craft: 'M7 3l5 5-4 4-5-5a6 6 0 0 0 8 7l7 7 3-3-7-7a6 6 0 0 0-7-8z',
    build: 'M3 9l9-6 9 6v12H3zM8 21v-8h8v8M6 9h12',
    research: 'M9 2h6M10 2v7L3 20q0 1 2 1h14q2 0 2-1L14 9V2M7 14h10',
    map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
    stats: 'M4 4v16h17M8 16v-4M13 16V5M18 16V9',
    pause: 'M8 5v14M16 5v14',
    close: 'M5 5l14 14M19 5L5 19',
    sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    full: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
    hp: 'M12 21L3 12C-1 5 7 0 12 6c5-6 13-1 9 6z',
    drink: 'M12 2S5 11 5 15a7 7 0 0 0 14 0c0-4-7-13-7-13z',
    energy: 'M14 2L4 14h7l-1 8 10-12h-7z',
    food: 'M6 3v6m3-6v6m3-6v6q-3 5-6 0m3 2v10M18 3q-4 3-3 11h3m0-11v18',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2',
    moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',
    rain: 'M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 0 1 1 8M8 16l-2 5m7-5-2 5m7-5-2 5',
    dice: 'M3 3h18v18H3zM8 8h.2M12 12h.2M16 16h.2M8 16h.2M16 8h.2',
    save: 'M3 3h14l4 4v14H3zM7 3v6h9V3M8 21v-7h8v7',
    download: 'M12 2v13l-5-5m5 5 5-5M3 15v6h18v-6',
    pin: 'M19 9q0 5-7 13Q5 14 5 9a7 7 0 0 1 14 0M14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  };
  const svg = (k) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === 'dice' ? 2.8 : 1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  const btn = (act, title, cls = '', off = false, tip = '') =>
    `<button data-do="${esc(act)}" class="${cls}" ${off ? 'disabled' : ''} ${tip ? 'title="' + esc(tip) + '" aria-label="' + esc(tip) + '"' : ''}>${title}</button>`;
  const art = (id, mini = false) =>
    `<img class="art ${mini ? 'mini' : ''}" alt="" src="${icons[id] || icons.i30}">`;
  const item = (k, mini) => art(k === 'rover' ? 'e8' : 'i' + itemArt[k], mini);
  const head = (t) => `<div class="heading">${t}</div>`;
  const small = (t) => `<small>${t}</small>`;
  const row = (a, b) => `<div class="row">${a}${b}</div>`;
  const fmt = (n) => String(Math.floor(n)).padStart(2, '0');
  const clock = (h) => fmt(h) + ':' + fmt((h % 1) * 60);
  const tabs = {
    pack: 'Pack',
    craft: 'Craft',
    build: 'Build',
    research: 'Research',
    map: 'Map',
    guide: 'Journal',
    stats: 'Factory',
  };
  const keys = {
    pack: 'I',
    craft: 'C',
    build: 'B',
    research: 'T',
    map: 'M',
    guide: 'J',
    stats: 'P',
    pause: 'Esc',
  };
  const orders = [
    ['Move', 'W A S D / Arrows'],
    ['Sprint', 'Shift'],
    ['Gather or interact', 'Hold E / Left click'],
    ['Defend or hunt', 'Space'],
    ['Use hotbar', '1 – 8'],
    ['Inventory', 'I / Tab'],
    ['Craft', 'C'],
    ['Build', 'B'],
    ['Rotate placement', 'R'],
    ['Dismantle', 'X'],
    ['Cancel placement', 'Right click / Esc'],
    ['Research', 'T'],
    ['World map', 'M'],
    ['Journal', 'J'],
    ['Factory report', 'P'],
    ['Show power links', 'L'],
    ['Drive or park rover', 'V'],
    ['Zoom', 'Mouse wheel'],
    ['Pause', 'Esc'],
  ];
  const guide = [
    [
      'Crash site',
      'Hold E by the orange supply case. Craft an axe and a pick in C. Tools equip automatically. Read the flight recorder at the wreck, then gather wood, stone and flax for a campfire and tent. Hold the left mouse button to focus on one target.',
    ],
    [
      'Staying alive',
      'Use I to eat, dress wounds and assign shortcuts. Water lies east. Collect it on shore and boil it at a campfire. Raw water costs health. Berries, meat and fish spoil in half-day batches. Plant grain in garden beds or hunt with Space. A shelter restores rest and sets your recovery point.',
    ],
    [
      'Expedition',
      'Orange diamonds mark supplies and records. Use M to mark a site. Interact at an adit or bunker to descend. Cold, storms and the exclusion zone drain health if you linger. Later you can recover quartz below ground with a steel pick.',
    ],
    [
      'Workshop',
      'Build within five tiles. Click to place, R to turn, right click to finish. X recovers a structure and its contents. Craft within three tiles of a station. Unlock construction with the recorder, then forge iron. Clay lies near water and to the east of the wreck.',
    ],
    [
      'First automation',
      'Set a windmill beside a sawmill or connect them with drive shafts. Load wood from your pack in the sawmill panel. Point the outlet at a chest. Close the panel to run time. Gears, belts and adjacent mechanical machines share torque. Overloaded lines stop.',
    ],
    [
      'Iron line',
      'Place a drill on ore. Point it into a belt, crusher, then a furnace set to concentrate. Supply wood, charcoal or coal. Feed ingots to a press and the plates into a chest. Supply the press with its own drive if the furnace divides the network. Use P to check demand and L to trace the power connections.',
    ],
    [
      'Control systems',
      'Belts move one load at a time. Splitters alternate forward and right, mergers combine lanes, and filters restrict intake. Place a pump in water and route pipes through a purifier into a tank or farm. Connect drive power separately. Powered drone ports pair by channel.',
    ],
    [
      'The signal',
      'Research uses recovered records without consuming them. Visit six sites and make research kits, components and cores. Bring a relay online at 30 kW. Your transmission changes the ending and the valley remains playable.',
    ],
  ];
  class UI {
    constructor(app) {
      this.app = app;
      this.panel = '';
      this.build = '';
      this.dir = 0;
      this.group = '';
      this.mapZoom = 6;
      this.home = true;
      this.pinItem = '';
      this.audio = null;
      $('motes').innerHTML = Array.from(
        { length: 48 },
        (_, i) =>
          `<i style="left:${Math.random() * 100}%;top:${52 + Math.random() * 60}%;animation-delay:-${i * 0.83}s;animation-duration:${8 + (i % 9)}s"></i>`,
      ).join('');
      $('actions').innerHTML = [...Object.keys(tabs), 'pause']
        .map((k) =>
          btn('open:' + k, svg(k) + small(keys[k]), '', false, (tabs[k] || 'Pause') + ' [' + keys[k] + ']'),
        )
        .join('');
    }
    get g() {
      return this.app.game;
    }
    title() {
      this.home = true;
      this.build = '';
      this.close();
      $('home').hidden = false;
      $('hud').hidden = true;
      const recent = this.app.slots()[0];
      $('splashNav').innerHTML =
        (recent
          ? btn(
              'load:' + recent.id,
              svg('play') + 'Continue' + svg('arrow'),
              'mainmenu',
              false,
              recent.name,
            )
          : '') +
        btn('open:new', svg('plus') + 'New world' + (!recent ? svg('arrow') : ''), 'mainmenu') +
        btn('open:saves', svg('saves') + 'Load world', 'mainmenu') +
        btn('open:manual', svg('guide') + 'Field manual', 'mainmenu') +
        btn('open:settings', svg('settings') + 'Settings', 'mainmenu');
      this.quick();
    }
    quick() {
      $('quick').innerHTML =
        btn(
          'mute',
          svg(this.app.opts.muted ? 'mute' : 'sound'),
          '',
          false,
          this.app.opts.muted ? 'Enable audio' : 'Mute audio',
        ) +
        (document.fullscreenEnabled ? btn('fullscreen', svg('full'), '', false, 'Toggle fullscreen') : '');
    }
    enter() {
      this.home = false;
      this.links = false;
      this.build = '';
      this.pinItem = '';
      this.lastBar = '';
      this.tile = null;
      this.focus = null;
      this.close();
      $('home').hidden = true;
      $('hud').hidden = false;
      this.refresh();
    }
    say(text, type) {
      const e = document.createElement('div');
      e.textContent = text;
      e.className = type || '';
      $('alerts').append(e);
      if ($('alerts').childElementCount > 4) $('alerts').firstChild.remove();
      setTimeout(() => e.remove(), 3100);
    }
    close() {
      this.panel = '';
      $('overlay').hidden = true;
      $('overlay').innerHTML = '';
      this.app.clear();
      if (this.audio) {
        speechSynthesis.cancel();
        this.audio = null;
      }
    }
    back() {
      if (this.panel === 'down') return;
      if (!this.home && ['manual', 'settings'].includes(this.panel)) this.open('pause');
      else if (this.panel === 'record' && this.fromJournal) this.open('guide');
      else if (this.panel === 'transmit') this.open('machine');
      else this.close();
    }
    costs(cost) {
      return (
        '<div class="costs">' +
        Object.entries(cost)
          .map(
            ([id, n]) =>
              `<span class="${(this.g.bag[id] || 0) < n ? 'bad' : ''}" title="${names[id]} in pack / required">${item(id, true)}${names[id]} ${this.g.bag[id] || 0}/${n}</span>`,
          )
          .join('') +
        '</div>'
      );
    }
    arts(id) {
      const artKey = B[id].art;
      if (icons[artKey]) return art(artKey);
      if (!icons[artKey]) {
        const c = HS.canvas(72);
        HS.structure(c.getContext('2d'), HS.createMachine({ x: 0, y: 0, z: 0 }, id, 0), 36, 36, 60, 0);
        icons[artKey] = c.toDataURL();
      }
      return art(artKey);
    }
    objective() {
      const { s, bag } = this.g;
      if (s.riding)
        return small('Industrial rover') + '<br>Fuel ' + Math.ceil(s.tank || 0) + ' s · V to park';
      if (s.ending) return '';
      const tips = [
        [s.removed['1,0,0'] === undefined, 'Salvage the supply case', 'Hold E beside the orange case.'],
        [!bag.axe || !bag.pick, 'Make your tools', 'Open crafting [C] for an axe and pick.'],
        [!s.logs.includes(0), 'Find the flight recorder', 'Inspect the wreck to the northwest.'],
        [!s.built.fire, 'Build a campfire', 'Gather wood and stone, then press B.'],
        [!s.built.tent && !s.built.hut, 'Set up shelter', 'Cut trees and collect flax for a tent.'],
        [!s.unlocked.woodwork, 'Start research', 'Press T to unlock construction.'],
        [!s.built.workbench, 'Build a workbench', 'Craft planks beside your bench.'],
        [!s.unlocked.forge, 'Unlock metallurgy', 'Look for clay on the riverbank.'],
        [!s.unlocked.rotor, 'Harness the wind', 'Smelt ore and craft gears at camp.'],
        [s.logs.length < 2, 'Trace the signal', 'Mark a survey site on the map [M].'],
        [!s.unlocked.drill, 'Automate extraction', 'Research logistics and extraction.'],
        [s.logs.length < 6, 'Recover six records', s.logs.length + ' of 6 found. Check the survey map.'],
        [!s.built.relay, 'Rebuild communications', 'Research advanced engineering.'],
        [true, 'Send a transmission', 'Supply 30 kW to the relay.'],
      ];
      const tip = tips.find((t) => t[0]);
      return (
        small('Field objective') +
        '<b>' +
        tip[1] +
        '</b><div style="color:#c9d1bf;font-size:12px;margin-top:3px">' +
        tip[2] +
        '</div>'
      );
    }
    label(t) {
      if (!t) return '';
      const m = this.g.s.machines[t.k];
      return m
        ? B[m.id].name
        : t.type === 'exit'
          ? 'Return ladder'
          : t.poi
            ? t.poi.name
            : resources[this.g.node(t)]?.[0] || (t.b === 'water' ? 'River water' : '');
    }
    refresh() {
      const g = this.g,
        { p, s, bag } = g;
      const set = (k, v) => {
        if (this[k + 'HTML'] !== v) {
          $(k).innerHTML = v;
          this[k + 'HTML'] = v;
        }
      };
      set(
        'meters',
        [
          ['hp', '#f48167'],
          ['food', '#f2bc63'],
          ['drink', '#71c2e5'],
          ['energy', '#a8d58d'],
        ]
          .map(
            ([id, color]) =>
              `<div class="meter" title="${id}" style="--color:${color}">${svg(id)}<div class="track"><i style="width:${Math.ceil(p[id])}%"></i></div><span>${Math.ceil(p[id])}</span></div>`,
          )
          .join('') +
          `<div class="micro"><span class="${p.warm < 25 ? 'alert' : ''}">Heat ${Math.round(p.warm)}</span><span class="${p.rest < 25 ? 'alert' : ''}">Rest ${Math.round(p.rest)}</span></div>` +
          (p.wound ? '<small class="alert">Wounded · use bandage</small>' : ''),
      );
      set(
        'info',
        svg(g.rain ? 'rain' : g.sun > 0.2 ? 'sun' : 'moon') +
          '<b>DAY ' +
          fmt(g.day) +
          ' &nbsp; ' +
          clock(g.hour) +
          '</b><br>' +
          small(biomes[g.here().b][0] + ' · ' + (p.z ? 'Below' : g.weather)),
      );
      set('task', this.app.opts.hints ? this.objective() : '');
      const point = s.waypoint,
        theta = point ? Math.atan2(point.y - p.y, point.x - p.x) : 0;
      set(
        'compass',
        point
          ? `<strong><span style="display:inline-block;transform:rotate(${theta}rad)">➜</span> ${Math.round(dist(p, point))} m</strong> &nbsp;${point.z !== p.z ? 'Other level' : 'Waypoint'}`
          : `${Math.abs(Math.round(p.x))} ${p.x < -0.5 ? 'W' : 'E'} &nbsp; <strong>▲ N</strong> &nbsp; ${Math.abs(Math.round(p.y))} ${p.y > 0.5 ? 'S' : 'N'}`,
      );
      const hot = s.hot.map((k) => k + (bag[k] || 0)).join();
      if (hot !== this.lastBar) {
        $('bar').innerHTML = s.hot
          .map((k, i) =>
            btn(
              'use:' + k,
              small(i + 1) + item(k) + '<b>' + (bag[k] || '') + '</b>',
              'slot ' + (!bag[k] ? 'empty' : ''),
              false,
              names[k] + ' [' + (i + 1) + ']',
            ),
          )
          .join('');
        this.lastBar = hot;
      }
      const t = this.focus,
        place = this.build,
        b = B[place];
      let prompt = '';
      if (place) {
        const msg = this.tile && b ? g.checkBuild(place, this.tile) : '';
        prompt =
          (b
            ? b.name + '  ' + ['→', '↓', '←', '↑'][this.dir] + ' &nbsp; <kbd>R</kbd> Rotate'
            : 'Dismantle') +
          ' &nbsp; ' +
          (msg || 'Click to ' + (b ? 'place' : 'recover')) +
          ' &nbsp; <kbd>Esc</kbd> Cancel';
      } else if (t) {
        const k = g.node(t),
          m = s.machines[t.k];
        prompt =
          '<kbd>E</kbd> ' +
          (m ? 'Inspect ' : t.poi ? 'Explore ' : k === 'cache' ? 'Open ' : k ? 'Gather ' : 'Collect ') +
          this.label(t);
      }
      set('prompt', prompt);
      const hover = $('hover'),
        label = this.label(this.tile);
      hover.hidden = !!(this.panel || this.build || !label || !this.app.mouse.active);
      if (!hover.hidden) {
        hover.textContent =
          label + (dist(this.tile, p) > 2.55 ? '  ·  ' + Math.round(dist(this.tile, p)) + ' m' : '');
        hover.style.left = Math.min(innerWidth - 190, this.app.mouse.x + 16) + 'px';
        hover.style.top = Math.min(innerHeight - 40, this.app.mouse.y + 17) + 'px';
      }
    }
    open(panel, refresh = false) {
      const g = this.g,
        app = this.app,
        o = app.opts;
      if (!refresh) {
        this.group = '';
        this.pinItem = '';
        this.build = '';
        this.app.clear();
      }
      if (this.audio) {
        speechSynthesis.cancel();
        this.audio = null;
      }
      const old = refresh ? $('content')?.scrollTop : 0;
      let title = tabs[panel],
        subtitle = g ? 'Day ' + fmt(g.day) + '  /  ' + eras[g.era - 1] : 'Hollow Signal',
        html = '';
      const wide = !!title || ['machine', 'manual'].includes(panel);
      this.panel = panel;
      $('overlay').hidden = false;
      $('hover').hidden = true;
      if (panel === 'new') {
        title = 'New world';
        subtitle = 'Kestrel 06  /  Expedition setup';
        html = `<p>Your helicopter is down. Salvage the wreck, establish a camp and find the source of the interference.</p>
          <label for="worldname">World name</label><input id="worldname" type="text" maxlength="32" value="Blackpine Valley">
          <label for="seed">World seed</label><div class="row"><input class="grow" id="seed" maxlength="44" type="text" value="${app.seed()}">${btn('roll', svg('dice'), '', false, 'Randomize seed')}</div>
          <label for="mode">Survival</label><select id="mode" style="width:100%"><option value="standard">Standard — wilderness survival</option><option value="quiet">Quiet — gentler needs and no raids</option></select>
          ${btn('start', 'Start expedition' + svg('arrow'), 'primary full')}`;
      } else if (panel === 'saves') {
        title = 'Load world';
        subtitle = 'Local saves';
        const slots = app.slots();
        html =
          '<p>Saved in this browser. Import a JSON backup to bring a world to a different device.</p><div class="stack">' +
          (slots.length
            ? slots
                .map(
                  (s) =>
                    `<div class="card"><h3>${esc(s.name)}</h3>${small('Day ' + s.day + ' · ' + new Date(s.date).toLocaleString())}${row(btn('load:' + s.id, 'Play', 'primary'), btn('export:' + s.id, 'Export', 'tiny') + btn('remove:' + s.id, 'Delete', 'tiny'))}</div>`,
                )
                .join('')
            : '<div class="card">No expeditions saved yet.' + btn('open:new', 'New world') + '</div>') +
          '</div>' +
          btn('import', svg('download') + 'Import save', 'full') +
          btn('sample', svg('stats') + 'Try the sample factory', 'full');
      } else if (panel === 'confirm') {
        title = 'Delete this save?';
        html =
          '<p>This removes the selected expedition from this browser. Export a copy first if you want to keep it.</p>' +
          row(btn('open:saves', 'Cancel'), btn('erase:' + this.pending, 'Delete save', 'primary'));
      } else if (panel === 'settings') {
        title = 'Settings';
        const setting = (text, control) => '<div class="setting">' + text + control + '</div>';
        html =
          setting(
            'Master volume',
            '<input aria-label="Master volume" id="volume" type="range" min="0" max="100" value="' +
              o.volume +
              '">',
          ) +
          [
            ['muted', 'Mute all'],
            ['music', 'Ambient music'],
            ['detail', 'Fog, smoke & particles'],
            ['hints', 'Field objectives'],
          ]
            .map(([k, v]) => setting(v, btn('option:' + k, o[k] ? 'On' : 'Off', o[k] ? 'active' : '')))
            .join('') +
          setting(
            'Camera zoom',
            '<input aria-label="Camera zoom" type="range" id="zoom" min=".7" max="1.65" step=".05" value="' +
              o.zoom +
              '">',
          ) +
          setting('Frame limit', btn('option:low', o.low ? '30 FPS' : '60 FPS')) +
          btn('back', 'Done', 'primary full');
      } else if (panel === 'manual') {
        title = 'Field manual';
        html =
          head('Controls') +
          '<div class="grid">' +
          orders.map(([a, b]) => row(a, '<kbd>' + b + '</kbd>')).join('') +
          '</div><hr>' +
          this.manual();
      } else if (panel === 'pause') {
        title = 'Paused';
        subtitle = esc(g.s.name) + ' / ' + clock(g.hour);
        html =
          '<div class="stack">' +
          btn('back', svg('play') + 'Resume', 'primary') +
          btn('save', svg('save') + 'Save world') +
          btn('export', svg('download') + 'Export save') +
          btn('open:manual', svg('guide') + 'Field manual') +
          btn('open:settings', svg('settings') + 'Settings') +
          btn('quit', 'Save & return to title') +
          '</div><br>' +
          small('Seed · ' + esc(g.s.seed));
      } else if (panel === 'discard') {
        title = 'Storage unavailable';
        html =
          '<p>This browser could not save the world. Export a backup before leaving or return to your expedition.</p>' +
          btn('export', 'Export save', 'primary full') +
          btn('leave', 'Leave without saving', 'full') +
          btn('back', 'Resume', 'full');
      } else if (panel === 'down') {
        title = 'Signal lost';
        html =
          '<p>You collapsed in the valley. Recover at your last shelter or the crash site. Your pack and factory remain intact.</p>' +
          btn('recover', 'Recover', 'primary full');
      } else if (panel === 'pack') html = this.pack();
      else if (panel === 'craft' || panel === 'build') html = this.catalog(panel);
      else if (panel === 'research') html = this.research();
      else if (panel === 'machine') {
        title = B[this.machine.id].name;
        html = this.machinePanel();
      } else if (panel === 'map') html = this.mapPanel();
      else if (panel === 'stats') html = this.stats();
      else if (panel === 'guide') {
        html =
          head('Recovered records  /  ' + g.s.logs.length + ' of ' + sites.length) +
          (g.s.ending ? this.ending() : '') +
          (g.s.logs.length
            ? '<div class="grid">' +
              g.s.logs.map((id) => btn('record:' + id, svg('guide') + sites[id].name)).join('') +
              '</div>'
            : '<p>Check the flight recorder at the wreck to recover your first entry.</p>') +
          '<hr>' +
          this.manual();
      } else if (panel === 'record') {
        const t = this.record,
          l = t.poi,
          exit = t.type === 'exit';
        title = exit ? 'Return ladder' : l.name;
        subtitle = exit ? 'Surface access' : l.title;
        html = exit
          ? '<p>Climb back to the surface.</p>'
          : '<div class="quote">' +
            l.text +
            '</div>' +
            ('speechSynthesis' in window ? btn('listen', svg('sound') + 'Read aloud', 'full') : '');
        if (entrances.includes(l.type) && !this.fromJournal)
          html += btn('descend', exit ? 'Return to surface' : 'Enter underground', 'primary full');
        html += btn('back', this.fromJournal ? 'Back to journal' : 'Return to field', 'full');
      } else if (panel === 'transmit') {
        title = 'Open channel';
        subtitle = 'Long-range relay';
        html = g.s.ending
          ? this.ending() + btn('back', 'Continue', 'primary full')
          : '<p>The carrier is stable. A pilot replies with your own call sign. There is enough time to send one message.</p>' +
            btn('end:rescue', 'Transmit extraction coordinates', 'primary full') +
            btn('end:stay', 'Send the shutdown sequence', 'full');
      }
      $('overlay').innerHTML =
        `<div class="dialog ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}"><header><div>${small(subtitle)}<h2>${title}</h2></div>${panel === 'down' ? '' : btn('back', svg('close'), '', false, 'Close')}</header>
        ${
          tabs[panel]
            ? '<div class="tabs">' +
              Object.keys(tabs)
                .map((k) => btn('open:' + k, svg(k) + tabs[k], k === panel ? 'active' : '', false, keys[k]))
                .join('') +
              '</div>'
            : ''
        }
        <div class="body" id="content">${html}</div></div>`;
      $('content').scrollTop = old || 0;
      if (panel === 'map') this.drawMap();
      if (!refresh) $('alerts').replaceChildren();
    }
    manual() {
      return (
        '<div class="grid">' +
        guide
          .map(([name, text]) => '<div class="card"><h3>' + name + '</h3><p>' + text + '</p></div>')
          .join('') +
        '</div>'
      );
    }
    ending() {
      return (
        '<div class="quote">' +
        (this.g.s.ending === 'rescue'
          ? 'The pilot reads back your coordinates. This time the voice is human. A second seat waits on the next supply flight. Until then, the valley is yours.'
          : 'The hum drops by an octave and vanishes. One by one the trees fill with birdsong. You log the last transmission and turn back to the machines.') +
        '</div>'
      );
    }
    pack() {
      const { bag, s, p } = this.g,
        k = this.pinItem;
      const gear = ['axe', bag.steelPick ? 'steelPick' : 'pick', 'rod', 'coat', 'coil', 'lens'];
      return (
        head('Equipped automatically') +
        '<div class="row">' +
        gear
          .map(
            (id) =>
              `<div style="opacity:${bag[id] ? 1 : 0.4}" title="${names[id]}">${item(id)} ${small(names[id])}</div>`,
          )
          .join('') +
        '</div>' +
        (k
          ? '<hr>' +
            row(
              '<h3>' + names[k] + '</h3>',
              food[k]
                ? btn('use:' + k, 'Use item', 'primary')
                : small(tools.includes(k) ? 'Equipped' : 'Material'),
            ) +
            '<p>' +
            this.describe(k) +
            '</p>' +
            small('Assign a hotbar slot') +
            '<div class="chips">' +
            s.hot
              .map((id, i) => btn('bind:' + i, i + 1 + ' ' + item(id, true), k === id ? 'active' : ''))
              .join('') +
            '</div>'
          : '') +
        head('Backpack  /  ' + sum(bag) + ' units') +
        (sum(bag)
          ? '<div class="pack">' +
            Object.keys(bag)
              .map((id) =>
                btn(
                  'pick:' + id,
                  item(id) + names[id] + '<strong>' + bag[id] + '</strong>',
                  k === id ? 'active' : '',
                  false,
                  this.describe(id),
                ),
              )
              .join('') +
            '</div>'
          : '<p>Your pack is empty. Start at the orange supply case beside the wreck.</p>')
      );
    }
    describe(id) {
      if (food[id]) {
        const [a, b, c] = food[id];
        return [
          a ? 'Food +' + a : '',
          b ? 'Water +' + b : '',
          c ? 'Health ' + (c > 0 ? '+' : '') + c : '',
          ['kit', 'bandage'].includes(id) ? 'Treats injuries' : '',
        ]
          .filter(Boolean)
          .join(' · ');
      }
      const uses = [
        ...Object.values(R)
          .filter((r) => r.cost[id])
          .map((r) => names[r.item]),
        ...Object.values(B)
          .filter((b) => b.cost[id])
          .map((b) => b.name),
      ];
      return (
        Object.values(R).find((r) => r.item === id)?.desc ||
        (uses.length
          ? 'Used for ' + [...new Set(uses)].slice(0, 6).join(', ')
          : 'Research and industrial supplies.')
      );
    }
    catalog(panel) {
      const g = this.g,
        build = panel === 'build';
      const list = Object.values(build ? B : R).filter((r) => g.s.unlocked[r.tech] && r.station !== 'auto');
      const group = (r) => (build ? r.group : r.station ? B[r.station].name : 'By hand');
      const groups = [...new Set(list.map(group))];
      return (
        '<div class="chips">' +
        ['All', ...groups]
          .map((k) => btn('group:' + k, k, k === (this.group || 'All') ? 'active' : ''))
          .join('') +
        (build ? btn('demolish', 'Dismantle [X]', 'bad') : '') +
        '</div><div class="grid">' +
        list
          .filter((r) => !this.group || group(r) === this.group)
          .map((r) => {
            const ready = build ? has(g.bag, r.cost) : g.canCraft(r);
            const owns = !build && tools.includes(r.item) && g.bag[r.item];
            const away = r.station && !g.nearby(r.station);
            const label = owns
              ? 'Equipped'
              : away
                ? 'Move near ' + group(r)
                : !ready
                  ? 'Need materials'
                  : build
                    ? 'Place structure'
                    : 'Craft';
            return `<div class="card"><div class="head">${build ? this.arts(r.id) : item(r.item)}<div>${small(group(r))}<h3>${build ? r.name : names[r.item] + (r.count > 1 ? ' ×' + r.count : '')}</h3></div></div>
            <p>${r.desc || this.describe(r.item)}</p>${this.costs(r.cost)}
            <div class="row push">${btn((build ? 'place:' : 'make:') + r.id, label, 'grow ' + (ready ? 'primary' : ''), !ready)}
            ${!build && ready && !tools.includes(r.item) && has(g.bag, r.cost, 5) ? btn('batch:' + r.id, '×5') : ''}</div></div>`;
          })
          .join('') +
        '</div>'
      );
    }
    research() {
      const { s } = this.g;
      return (
        '<p>Recovered records &nbsp; ' +
        s.logs.length +
        ' / ' +
        sites.length +
        ' &nbsp; · &nbsp; Records are kept when you research.</p>' +
        eras
          .map(
            (e, i) =>
              head(fmt(i + 1) + '  /  ' + e) +
              '<div class="grid">' +
              Object.values(T)
                .filter((t) => t.era === i + 1)
                .map((t) => {
                  const done = s.unlocked[t.id],
                    ready =
                      t.needs.every((n) => s.unlocked[n]) && has(s.bag, t.cost) && s.logs.length >= t.logs;
                  return `<div class="card"><h3>${t.name}</h3><p>${t.desc}</p>${done ? '<small class="good">✓ Researched</small>' : `<div class="micro">${t.needs.map((n) => '<span class="' + (s.unlocked[n] ? 'good' : 'bad') + '">' + T[n].name + '</span>').join(' + ')} → ${t.logs} records</div>${this.costs(t.cost)}${btn('learn:' + t.id, ready ? 'Research' : 'Requirements unmet', ready ? 'primary' : '', !ready)}`}</div>`;
                })
                .join('') +
              '</div>',
          )
          .join('')
      );
    }
    machinePanel() {
      const m = this.machine,
        b = B[m.id],
        g = this.g;
      const r = R[m.recipe],
        network = g.factory.groups.find((a) => a.list.includes(m));
      const portion = (bag, side) =>
        Object.keys(bag)
          .map((id) =>
            btn(
              'take:' + side + ':' + id,
              item(id, true) + names[id] + ' ×' + bag[id],
              'tiny',
              false,
              'Take stack',
            ),
          )
          .join('');
      const inventory = Object.keys(g.bag).filter((k) => HS.accepts(m, k));
      const accepted = b.recipes || b.store || b.fuel || b.belt || m.id === 'drone';
      const upgrade = { plate: 2, gear: 2 };
      const special = ['tent', 'hut'].includes(m.id)
        ? btn('sleep', g.hour >= 18 || g.hour < 6 ? 'Sleep to dawn' : 'Rest for 3 hours', 'primary full')
        : m.id === 'bed' && !m.planted
          ? btn('plant', 'Replant · 2 seeds', 'primary full', g.bag.seed < 2 || !g.bag.seed)
          : m.id === 'relay'
            ? btn('transmit', m.speed ? 'Open channel' : 'Requires 30 kW', 'primary full', !m.speed)
            : ['workbench', 'anvil', 'fire', 'kiln', 'lab'].includes(m.id)
              ? btn('station:' + m.id, 'Craft here', 'primary full')
              : '';
      const selector = (id, values, selected, fn) =>
        `<select id="${id}" aria-label="${id}">${values.map((v) => `<option value="${v}" ${selected === v ? 'selected' : ''}>${fn(v)}</option>`).join('')}</select>`;
      return `<div class="grid machine"><div class="card">
       <div class="head">${this.arts(m.id)}<div>${small('Condition ' + m.hp + ' / ' + (m.maxHp || b.hp || 100))}<h3 class="gold">${m.status}</h3></div></div><p>${b.desc}</p>
       ${m.hp < (m.maxHp || b.hp || 100) ? btn('repair', 'Repair · 1 wood', '', !g.bag.wood) : ''}
       ${b.net ? row(small(b.net === 'grid' ? 'Grid load / supply' : 'Torque load / supply'), network ? this.network(network) : 'Disconnected') : ''}
       ${b.net === 'shaft' && network ? small(60 * network.ratio + ' RPM') : ''}
       ${b.fuel ? small('Fuel remaining · ' + Math.ceil(Math.max(0, m.fuel)) + ' s') : ''}
       ${m.id === 'battery' ? small('Stored · ' + Math.round(m.charge) + ' / 600 kJ') : ''}
       ${b.cycle ? `<div>${small('Cycle · ' + Math.round(m.progress * 100) + '%   /   Total ' + m.total)}<div class="track"><i style="width:${m.progress * 100}%"></i></div></div>` : ''}
       ${special}
       ${m.ore ? small('Deposit · ' + names[m.ore]) : ''}
       ${
         r
           ? row(
               'Recipe',
               selector(
                 'recipe',
                 b.recipes.filter((k) => g.s.unlocked[R[k].tech]),
                 m.recipe,
                 (k) => names[R[k].item] + ' ×' + R[k].count,
               ),
             )
           : ''
       }
       ${
         r
           ? '<p>' +
             Object.entries(r.cost)
               .map(([k, n]) => n + ' ' + names[k])
               .join(' + ') +
             ' → ' +
             r.count +
             ' ' +
             names[r.item] +
             '</p>'
           : ''
       }
       ${accepted || b.cycle || b.net ? row(btn('toggle', m.enabled ? 'Switch off' : 'Switch on'), b.cycle || b.store ? btn('turn', 'Outlet ' + ['→ East', '↓ South', '← West', '↑ North'][m.dir]) : '') : ''}
       ${b.store ? btn('outlet', 'Auto output · ' + (m.outlet ? 'On' : 'Off')) : ''}
       ${
         m.id === 'filter'
           ? row(
               'Filter',
               selector('filter', ['', ...Object.keys(names)], m.filter, (k) => names[k] || 'Any item'),
             )
           : ''
       }
       ${
         m.id === 'gearbox'
           ? row(
               'Ratio',
               selector('ratio', [0.5, 1, 2], m.ratio, (k) => k + '×'),
             )
           : ''
       }
       ${
         m.id === 'drone'
           ? row(
               btn('route', m.receive ? 'Receive' : 'Send'),
               selector('channel', [1, 2, 3, 4, 5, 6, 7, 8], m.channel, (k) => 'Channel ' + k),
             )
           : ''
       }
       ${
         b.cycle && b.net
           ? row(
               'Throttle',
               selector('rate', [0.5, 0.75, 1], m.rate, (k) => 100 * k + '%'),
             )
           : ''
       }
       ${b.cycle && b.net && m.level < 3 ? btn('upgrade', 'Upgrade to level ' + (m.level + 1) + ' · 2 plates + 2 gears', '', !has(g.bag, upgrade)) : ''}
       </div><div class="card">
       ${accepted ? head(b.store ? 'Storage · click to take' : 'Input · click to take') + '<div class="chips">' + (portion(m.input, 'input') || small('Empty')) + '</div>' : ''}
       ${b.cycle && !b.belt ? head('Output · click to take') + '<div class="chips">' + (portion(m.out, 'out') || small('No items ready')) + '</div>' : ''}
       ${accepted ? head('Load from pack') + '<p>Click to load one. Hold Shift to load a stack.</p><div class="chips">' + (inventory.map((k) => btn('put:' + k, item(k, true) + names[k] + ' ×' + g.bag[k])).join('') || small('No more compatible items')) + '</div>' : ''}
       <p>Time is paused while this panel is open. Close it to resume.</p>
       ${btn('salvage', 'Dismantle & recover materials', 'push')}</div></div>`;
    }
    network(a) {
      return (
        '<span class="' +
        (a.active ? 'good' : 'bad') +
        '">' +
        a.demand.toFixed(1) +
        ' / ' +
        a.supply.toFixed(1) +
        (a.net === 'grid' ? ' kW' : ' Nm') +
        '</span>'
      );
    }
    stats() {
      const g = this.g,
        groups = g.factory.groups,
        ms = Object.values(g.s.machines).filter((m) => B[m.id].cycle || B[m.id].net);
      const recent = {};
      for (const bag of g.factory.recent.values()) add(recent, bag);
      return (
        '<p>Press L in the field to trace power links. Amber carries rotation, blue carries electricity and red indicates a stopped network.</p>' +
        head('Power networks · demand / supply') +
        (groups.length
          ? groups
              .map((a, i) =>
                row(
                  '<h4>' +
                    fmt(i + 1) +
                    '  ' +
                    (a.net === 'grid' ? 'Electric' : 'Mechanical') +
                    ' · ' +
                    a.list.length +
                    ' connected</h4>',
                  this.network(a),
                ),
              )
              .join('')
          : '<p>Build a windmill or water wheel and connect a sawmill with shafts to start a network.</p>') +
        head('Output · lifetime / last 60 seconds of play') +
        ('<div class="chips">' +
          (Object.entries(g.s.production)
            .map(([k, n]) =>
              btn(
                'pickstat:' + k,
                item(k, true) + names[k] + ' ' + n + ' / ' + (recent[k] || 0),
                'tiny',
                false,
                'Show producer locations',
              ),
            )
            .join('') || small('No production logged yet')) +
          '</div>') +
        head('Machines · select to mark on map') +
        '<div class="grid">' +
        ms
          .map((m) =>
            btn(
              'locate:' + m.k,
              this.arts(m.id) +
                '<span>' +
                B[m.id].name +
                '<br>' +
                small(m.status + ' · ' + m.x + ', ' + m.y) +
                '</span>',
            ),
          )
          .join('') +
        '</div>'
      );
    }
    mapPanel() {
      const { s, p } = this.g;
      return (
        row(
          btn('center', svg('pin') + 'My position', 'tiny') +
            btn('base', 'Camp', 'tiny') +
            btn('level', this.mapZ ? 'Underground' : 'Surface', 'tiny') +
            btn('deposits', 'Minerals', this.oreMap ? 'tiny active' : 'tiny'),
          btn('out', '−', 'tiny') + btn('in', '+', 'tiny') + btn('clearpoint', 'Clear waypoint', 'tiny'),
        ) +
        (this.oreMap
          ? '<div class="micro" style="margin-top:6px"><span style="color:#ff8844">■ Copper</span> &nbsp; <span style="color:#cee5f9">■ Iron</span> &nbsp; <span style="color:#44ffdf">■ Quartz</span> &nbsp; <span style="color:#fff492">■ Tin</span> &nbsp; <span style="color:#f5dac0">■ Limestone</span> &nbsp; Dark dots mark coal and oil</div>'
          : '') +
        '<div class="mapwrap"><canvas id="chart"></canvas></div><p>Click to set a waypoint. Drag to pan. Orange diamonds are survey coordinates. Dark terrain is unexplored.</p>' +
        '<div class="chips">' +
        sites
          .filter((l) => l.z === this.mapZ || (this.mapZ && entrances.includes(l.type)))
          .map((l) => btn('site:' + l.id, (s.logs.includes(l.id) ? '✓ ' : '') + l.name))
          .join('') +
        '</div>'
      );
    }
    drawMap() {
      const a = $('chart');
      if (!a || !this.g) return;
      const g = this.g,
        s = g.s,
        p = g.p;
      const w = (a.width = a.clientWidth),
        h = (a.height = a.clientHeight),
        z = this.mapZ,
        zoom = this.mapZoom;
      const c = a.getContext('2d'),
        cx = this.mapX,
        cy = this.mapY;
      const X = (x) => Math.round((x - cx) * zoom + w / 2),
        Y = (y) => Math.round((y - cy) * zoom + h / 2);
      const step = zoom < 4 ? 3 : 1;
      for (let j = Math.floor(cy - h / zoom / 2); j <= cy + h / zoom / 2 + 1; j += step)
        for (let i = Math.floor(cx - w / zoom / 2); i <= cx + w / zoom / 2 + 1; i += step) {
          if (!s.seen[key(Math.round(i / 5), Math.round(j / 5), z)]) continue;
          const b = g.world.terrain(i, j, z);
          c.fillStyle = biomes[b][1];
          c.fillRect(X(i - 0.5), Y(j - 0.5), step * zoom + 1, step * zoom + 1);
        }
      if (this.oreMap) {
        const oreColors = {
          copperOre: '#ff8844',
          ironOre: '#cee5f9',
          quartz: '#44ffdf',
          oil: '#211b2e',
          tin: '#fff492',
          coal: '#232631',
          lime: '#f5dac0',
        };
        for (const cell of Object.keys(s.seen)) {
          const [i, j, k] = cell.split(',').map(Number);
          if (
            k !== z ||
            Math.abs(X(i * 5) - w / 2) > w / 2 + zoom * 3 ||
            Math.abs(Y(j * 5) - h / 2) > h / 2 + zoom * 3
          )
            continue;
          for (let y = j * 5 - 2; y <= j * 5 + 2; y++)
            for (let x = i * 5 - 2; x <= i * 5 + 2; x++) {
              const t = g.tile(x, y, z),
                color = oreColors[g.node(t)];
              if (color) {
                c.fillStyle = color;
                c.fillRect(X(x) - 2, Y(y) - 2, 4, 4);
              }
            }
        }
      }
      c.fillStyle = '#c2dad61c';
      for (let i = -250; i < 250; i += 10) {
        c.fillRect(X(Math.floor(cx / 10) * 10 + i), 0, 1, h);
        c.fillRect(0, Y(Math.floor(cy / 10) * 10 + i), w, 1);
      }
      for (const m of Object.values(s.machines))
        if (m.z === z) {
          c.fillStyle = '#e3cc9f';
          c.fillRect(X(m.x) - 2, Y(m.y) - 2, 5, 5);
        }
      c.font = '12px Plex';
      c.textAlign = 'center';
      for (const l of sites)
        if (l.z === z || (z && entrances.includes(l.type))) {
          const x = X(l.x),
            y = Y(l.y);
          HS.marker(c, x, y, 0);
          c.fillStyle = '#081317cf';
          c.fillRect(x - 53, y + 12, 106, 19);
          c.fillStyle = '#ffcf8d';
          c.fillText(l.name, x, y + 26);
        }
      if (s.waypoint?.z === z) {
        c.strokeStyle = '#fff08f';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(X(s.waypoint.x), Y(s.waypoint.y), 15, 0, Math.PI * 2);
        c.stroke();
      }
      if (p.z === z) {
        c.fillStyle = 'white';
        c.beginPath();
        c.arc(X(p.x), Y(p.y), 6, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#0d2325';
        c.lineWidth = 2;
        c.stroke();
      }
    }
  }
  Object.assign(HS, { UI, $, tabs, keys });
})();
