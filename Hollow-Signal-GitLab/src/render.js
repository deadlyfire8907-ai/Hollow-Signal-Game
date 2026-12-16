'use strict';
(() => {
  const { clamp, dirs, noise, hash, key, biomes, dist, buildings: B, itemArt, resources, mobs } = HS;
  const PI = Math.PI,
    TAU = PI * 2,
    colors = {
      ironOre: '#aab4c5',
      coal: '#374048',
      tin: '#eedebe',
      lime: '#ebdec6',
      oil: '#151a22',
      quartz: '#62fded',
      copperOre: '#ff9a51',
    };
  const images = {},
    sprites = {},
    icons = {};
  function canvas(w, h = w) {
    const a = document.createElement('canvas');
    a.width = w;
    a.height = h;
    return a;
  }
  async function load() {
    await Promise.all(
      ['grove', 'works', 'actors', 'items', 'extras'].map(async (name, i) => {
        const img = (images[name] = new Image());
        img.src = document.getElementById(name).getAttribute('src');
        await img.decode();
        const n = i === 3 ? 6 : 4,
          size = img.width / n;
        for (let j = 0; j < n * n; j++) {
          const a = canvas(i === 0 ? 196 : 128),
            c = a.getContext('2d');
          const x = Math.round((j % n) * size),
            y = Math.round(Math.floor(j / n) * size);
          let top = 0,
            bottom = 0;
          if (i === 3) {
            const rows = [0, 218, 442, 655, 843, 1037, 1254];
            top = rows[Math.floor(j / n)] - y;
            bottom = y + size - rows[Math.floor(j / n) + 1];
          }
          c.imageSmoothingQuality = 'high';
          c.drawImage(img, x + 2, y + top + 2, size - 4, size - top - bottom - 4, 0, 0, a.width, a.height);
          const code = name[0].replace('w', 'm') + j;
          sprites[code] = a;
          if (i !== 2) {
            const b = canvas(72);
            b.getContext('2d').drawImage(a, 0, 0, 72, 72);
            icons[code] = b.toDataURL();
          }
        }
      }),
    );
    await document.getElementById('moss').decode();
  }
  const ready = load();
  function ellipse(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }
  function glow(c, x, y, r, color) {
    const gr = c.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'transparent');
    c.fillStyle = gr;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function sprite(c, id, x, y, w, h = w) {
    if (sprites[id])
      c.drawImage(sprites[id], Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h));
  }
  const palette = {
    forest: [86, 111, 64],
    meadow: [144, 151, 78],
    taiga: [132, 113, 55],
    rock: [119, 119, 103],
    bank: [178, 151, 103],
    scar: [126, 103, 66],
    water: [38, 93, 99],
    zone: [113, 81, 65],
    marsh: [66, 100, 78],
    cave: [70, 72, 71],
    wall: [31, 36, 39],
  };
  // Textures are baked once per visible chunk in world coordinates, at 16 samples/tile.
  function ground(world, chunk) {
    const a = canvas(256),
      c = a.getContext('2d'),
      s = world.seed;
    const mask = canvas(256),
      mc = mask.getContext('2d'),
      alpha = mc.createImageData(256, 256);
    const data = c.createImageData(256, 256),
      px = data.data;
    const x0 = chunk.cx * 16,
      y0 = chunk.cy * 16;
    const map = Array.from({ length: 18 }, (_, j) =>
      Array.from({ length: 18 }, (_, i) => {
        const t =
          i * j && i < 17 && j < 17
            ? chunk.tiles[i - 1 + 16 * (j - 1)].b
            : world.terrain(x0 + i - 1, y0 + j - 1, chunk.z);
        return palette[t];
      }),
    );
    let ptr = 0;
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const x = x0 + i / 16,
          y = y0 + j / 16,
          h = hash(x * 16, y * 16, s);
        const n = noise(x * 0.69, y * 0.69, s),
          u = noise(x * 3.6, y * 3.6, s + 1);
        const xx = i / 16 + 1 + (u - 0.5) * 0.45 + (h - 0.5) * 0.13,
          yy = j / 16 + 1 + (noise(x * 2, y * 2, s + 77) - 0.5) * 0.5;
        const tile = map[Math.floor(yy)][Math.floor(xx)];
        const watery = tile === palette.water;
        let light =
          0.64 + Math.floor(n * 7) * 0.047 + u * 0.19 + h * 0.09 + noise(x * 0.24, y * 0.24, s + 7) * 0.23;
        if (watery) light = 0.63 + n * 0.31 + noise(x * 1.4, y * 8, s) * 0.45;
        const edge =
          watery &&
          [
            map[Math.floor(yy - 0.12)][Math.floor(xx)],
            map[Math.floor(yy + 0.12)][Math.floor(xx)],
            map[Math.floor(yy)][Math.floor(xx - 0.12)],
            map[Math.floor(yy)][Math.floor(xx + 0.12)],
          ].some((k) => k !== tile);
        alpha.data[ptr + 3] =
          tile === palette.forest
            ? 175
            : tile === palette.meadow || tile === palette.taiga
              ? 118
              : tile === palette.marsh
                ? 96
                : tile === palette.scar
                  ? 31
                  : 0;
        px[ptr++] = tile[0] * light + (edge ? 65 : 0);
        px[ptr++] = tile[1] * light + (edge ? 70 : 0);
        px[ptr++] = tile[2] * light + (edge ? 51 : 0);
        px[ptr++] = 255;
      }
    c.putImageData(data, 0, 0);
    for (const t of chunk.tiles) {
      if (t.b === 'water' || t.b === 'wall') continue;
      const i = (t.x & 15) * 16,
        j = (t.y & 15) * 16;
      const grassy = ['forest', 'taiga', 'marsh', 'meadow'].includes(t.b);
      for (let v = 0; v < (grassy ? 3 : 4); v++) {
        const x = i + Math.floor(hash(t.x, t.y, s + v + 9) * 16),
          y = j + Math.floor(hash(t.x, t.y, s + v + 90) * 16);
        c.fillStyle = '#0f241c42';
        c.fillRect(x - 1, y, 3, 1);
        c.fillStyle = v % 3 ? '#ebda784d' : '#fff2ad70';
        c.fillRect(x, y - 1, v % 2 ? 1 : 2, 1);
        if (grassy && v % 3 === 0) {
          c.fillRect(x - 1, y - 2, 1, 1);
          if (t.t > 0.88) {
            c.fillStyle = t.t > 0.94 ? '#ffad4b' : '#fff4bb';
            c.fillRect(x, y - 2, 1, 1);
          }
        }
      }
      if (t.b === 'scar' && t.r < 0.25) c.fillRect(i + 4, j + 3, 2, 1);
    }
    if (chunk.z) return a;
    const result = canvas(512),
      dc = result.getContext('2d');
    mc.putImageData(alpha, 0, 0);
    dc.drawImage(mask, 0, 0, 512, 512);
    dc.globalCompositeOperation = 'source-in';
    dc.drawImage(document.getElementById('moss'), 0, 0, 512, 512);
    dc.globalCompositeOperation = 'destination-over';
    dc.drawImage(a, 0, 0, 512, 512);
    dc.globalCompositeOperation = 'source-over';
    for (const t of chunk.tiles) {
      const i = (t.x & 15) * 32,
        j = (t.y & 15) * 32;
      if (!t.type && ['forest', 'marsh', 'bank', 'taiga'].includes(t.b) && t.r < 0.55) {
        const lush = t.b === 'bank' || t.b === 'marsh';
        const size = (lush ? 14 : 6) + t.t * 12;
        sprite(dc, lush ? 'e14' : t.b === 'taiga' || t.r < 0.29 ? 'e13' : 'e12', i + 16, j + 26, size);
      }
      if ((t.x === -1 && t.y === -1) || (t.x === -4 && t.y === -2)) sprite(dc, 'e15', i + 13, j + 29, 29);
    }
    return result;
  }
  function arrow(c, x, y, d, size, color) {
    c.save();
    c.translate(x, y);
    c.rotate((d * PI) / 2);
    c.beginPath();
    c.moveTo(-size * 0.42, -size * 0.56);
    c.lineTo(size * 0.23, 0);
    c.lineTo(-size * 0.42, size * 0.56);
    c.lineWidth = Math.ceil(size * 0.32);
    c.strokeStyle = '#141d22';
    c.stroke();
    c.lineWidth = Math.ceil(size * 0.17);
    c.strokeStyle = color;
    c.stroke();
    c.restore();
  }
  function cog(c, x, y, size, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = '#ac7341';
    for (let j = 0; j < 8; j++) {
      c.rotate(PI / 4);
      c.fillRect(-size * 0.18, -size, size * 0.36, size * 0.9);
    }
    ellipse(c, 0, 0, size * 0.77, size * 0.77, '#eab15f');
    ellipse(c, 0, 0, size * 0.37, size * 0.37, '#352d27');
    c.restore();
  }
  function structure(c, m, x, y, w, time) {
    const b = B[m.id],
      id = m.id,
      d = m.dir,
      art = b.art;
    const online = m.speed > 0,
      spin = time * m.speed * 3;
    c.save();
    c.translate(x, y);
    c.scale(w / 50, w / 50);
    if (sprites[art]) {
      const size = ['wall', 'window', 'door', 'fence', 'fort'].includes(id)
        ? 65
        : id === 'wind' || id === 'relay'
          ? 75
          : id === 'hut'
            ? 74
            : id === 'tent'
              ? 65
              : 52;
      if (['fence', 'wall', 'window', 'door', 'fort'].includes(id) && d % 2) c.rotate(PI / 2);
      sprite(c, art, 0, size === 65 ? 27 : 20, size);
      if (id === 'gearbox') cog(c, 4, -6, 9, spin);
      if (id === 'wind') {
        c.save();
        c.translate(0, -30);
        c.rotate(spin * 0.45);
        for (let i = 0; i < 4; i++) {
          c.rotate(PI / 2);
          c.fillStyle = '#412c20';
          c.fillRect(-2, -43, 4, 43);
          c.fillStyle = '#d7b987';
          c.fillRect(1, -42, 10, 32);
          c.fillStyle = '#997553';
          for (let j = 0; j < 4; j++) c.fillRect(1, j * 8 - 42, 10, 2);
        }
        cog(c, 0, 0, 8, 0);
        c.restore();
      } else if (
        [
          'wheel',
          'press',
          'crush',
          'saw',
          'mill',
          'pump',
          'generator',
          'drill',
          'electric',
          'deep',
          'mix',
          'boiler',
        ].includes(id)
      )
        cog(c, 7, 1, 10, b.load < 0 || m.status === 'Running' ? spin : 0);
      if (id === 'bed' && !m.planted) {
        c.fillStyle = '#573c29c9';
        c.fillRect(-23, -14, 46, 31);
      }
    } else if (b.belt || (b.net && ['shaft', 'gearbox', 'clutch', 'cable'].includes(id))) {
      c.save();
      c.rotate((d * PI) / 2);
      const h = b.belt ? 17 : id === 'cable' ? 5 : 9;
      c.fillStyle = '#1a2427';
      c.fillRect(-25, -h - 3, 50, h * 2 + 6);
      c.fillStyle =
        b.net === 'grid' ? '#b86529' : id === 'line' ? '#65919b' : b.belt ? '#3b4548' : '#928670';
      c.fillRect(-25, -h, 50, h * 2);
      c.fillStyle = '#ffffff50';
      c.fillRect(-25, -h + 2, 50, 2);
      if (b.belt) {
        c.fillStyle = '#121e24b0';
        for (let i = 0; i < 5; i++)
          c.fillRect(-25 + i * 10 + ((time * 16 * m.speed) % 10), -h + 3, 2, h * 2 - 5);
        arrow(c, 0, 0, 0, 18, id === 'filter' ? '#8de0bb' : '#ebad55');
        if (id === 'split') arrow(c, 0, 14, 1, 11, '#ffe9ba');
        const item = Object.keys(m.input)[0];
        if (item) sprite(c, 'i' + itemArt[item], (m.progress - 0.5) * 38, 12, 24);
      } else if (id !== 'cable') cog(c, 0, 0, id === 'gearbox' ? 20 : 11, spin);
      c.restore();
    } else {
      const metal = ['fort', 'road', 'anvil', 'battery', 'sensor'].includes(id);
      if ((b.floor || id === 'fence' || id === 'door') && d % 2) c.rotate(PI / 2);
      const h = b.floor ? 50 : id === 'fence' ? 19 : 36;
      c.fillStyle = '#2a241d';
      c.fillRect(-25, -h / 2, 50, h);
      for (let j = 0; j < Math.floor(h / 8); j++) {
        c.fillStyle = metal ? '#697579' : id === 'roof' ? '#994e39' : j % 2 ? '#93623c' : '#a27343';
        c.fillRect(-24, -h / 2 + j * 8 + 1, 48, 7);
        c.fillStyle = '#ffffff45';
        c.fillRect(-24, -h / 2 + j * 8 + 1, 48, 1);
      }
      if (!b.floor) {
        c.fillStyle = '#432e20';
        for (const x of [-23, 17]) c.fillRect(x, -h / 2 - 4, 6, h + 7);
        if (id === 'window' || id === 'door') {
          c.fillStyle = '#193039';
          c.fillRect(-12, -11, 24, id === 'door' ? 29 : 15);
          c.fillStyle = '#b7d1ce';
          c.fillRect(-9, -9, 7, 9);
        }
        if (id === 'anvil') sprite(c, 'i26', 0, 7, 34);
        if (id === 'battery') sprite(c, 'i34', 0, 10, 38);
        if (id === 'sensor') {
          ellipse(c, 0, -9, 12, 12, '#152229');
          ellipse(c, 0, -9, 6, 6, online ? '#6de4dd' : '#d9694f');
        }
      }
    }
    if (!b.belt && (b.cycle || (b.store && m.outlet)))
      arrow(c, 18 * dirs[d][0], 18 * dirs[d][1], d, 11, '#ffe2a2');
    if (b.net || b.recipes) {
      ellipse(c, -17, 16, 4.2, 4.2, '#111e20');
      ellipse(c, -17, 16, 2.8, 2.8, !online ? '#ff6642' : m.status === 'Running' ? '#88df9b' : '#ffcb70');
    }
    if (m.hp < (m.maxHp || b.hp || 100)) {
      c.fillStyle = '#ef6955';
      c.fillRect(-20, -34, (40 * m.hp) / (m.maxHp || b.hp || 100), 3);
    }
    c.restore();
  }
  function drawNode(c, g, t, k, x, y, w, time) {
    const r = t.r;
    const sway = Math.sin(time * 1.7 + t.x + t.y) * w * (g.rain ? 0.023 : 0.009);
    if (k === 'tree') {
      const size = w * (2.06 + t.t * 0.92),
        j = t.b === 'taiga' ? 3 : t.t > 0.92 ? 3 : t.t > 0.79 ? 2 : r < 0.35 ? 0 : 1;
      c.save();
      if (Math.abs(t.x - g.p.x) < 0.88 && t.y > g.p.y && t.y - g.p.y < 2.42) c.globalAlpha = 0.37;
      sprite(c, 'g' + j, x + sway, y + w * 0.18, size * (j < 2 ? 0.78 : 1), size);
      c.restore();
    } else if (t.poi) {
      const j = { exit: 11, wreck: 8, ruin: 12, post: 10, bunker: 10, cave: 11, lab: 10 }[k],
        size = w * (k === 'wreck' ? 3.6 : 2.4);
      sprite(c, 'g' + j, x, y + w * (k === 'wreck' ? 0.71 : 0.4), size, size * (k === 'wreck' ? 0.88 : 1));
      if (!g.s.logs.includes(t.poi.id) || k === 'exit') marker(c, x, y - size * 0.56, time);
    } else if (k === 'cache') {
      sprite(c, 'g9', x, y + w * 0.2, w * 0.95);
      marker(c, x, y - w * 0.83, time);
    } else if (k === 'hemp' || k === 'berries')
      sprite(c, k === 'hemp' ? 'e12' : 'g6', x + sway, y + w * 0.27, w * 0.83);
    else if (k === 'twig') sprite(c, 'i1', x, y + w * 0.16, w * 0.59);
    else if (k === 'stone' || k === 'copperOre')
      sprite(c, k === 'stone' ? 'g4' : 'g5', x, y + w * 0.25, w * (k === 'stone' ? 0.88 : 1.02));
    else if (k in itemArt) {
      if (colors[k]) sprite(c, 'g4', x, y + w * 0.27, w);
      sprite(c, 'i' + itemArt[k], x, y + w * 0.18, w * 0.68);
    }
    if (g.selected?.k === t.k) {
      c.fillStyle = '#18231e';
      c.fillRect(x - w * 0.39, y - w * 0.65, w * 0.78, 6);
      c.fillStyle = '#ffb360';
      c.fillRect(x - w * 0.39 + 1, y - w * 0.65 + 1, ((w * 0.78 - 2) * g.selected.hp) / g.selected.max, 4);
    }
  }
  function marker(c, x, y, time) {
    c.save();
    c.translate(x, y + Math.sin(time * 3) * 3);
    c.rotate(PI / 4);
    c.fillStyle = '#142325';
    c.strokeStyle = '#ffab57';
    c.lineWidth = 2;
    c.fillRect(-7, -7, 14, 14);
    c.strokeRect(-7, -7, 14, 14);
    c.fillStyle = '#ffae5b';
    c.fillRect(-3, -3, 6, 6);
    c.restore();
  }
  class View {
    constructor(el, opts) {
      this.el = el;
      this.c = el.getContext('2d', { alpha: false });
      this.opts = opts;
      this.parts = [];
      this.flights = [];
      this.flash = 0;
      this.resize();
    }
    resize() {
      this.W = this.el.width = innerWidth;
      this.H = this.el.height = innerHeight;
      this.w = Math.round(clamp(Math.min(innerWidth / 21, innerHeight / 12), 43, 80) * this.opts.zoom);
    }
    locate(g, mouse) {
      const w = this.w;
      return g.tile((mouse.x - this.W / 2) / w + g.p.x, (mouse.y - this.H / 2) / w + g.p.y);
    }
    pick(g, mouse) {
      const raw = this.locate(g, mouse);
      if (g.node(raw) || g.s.machines[raw.k]) return raw;
      const x = (mouse.x - this.W / 2) / this.w + g.p.x,
        y = (mouse.y - this.H / 2) / this.w + g.p.y;
      for (let j = 0; j <= 2; j++)
        for (const i of [0, -1, 1]) {
          const t = g.tile(raw.x + i, raw.y + j),
            k = g.node(t);
          const dx = Math.abs(x - t.x),
            dy = t.y - y;
          if (t.poi && dx < (k === 'wreck' ? 1.7 : 1.1) && dy > -0.3 && dy < 1.87) return t;
          if (k === 'tree' && dx < 0.57 && dy > 0 && dy < 1.86) return t;
          if (g.s.machines[t.k] && dx < 0.54 && dy > 0 && dy < 0.7) return t;
        }
      return raw;
    }
    effect(type, data) {
      if (type === 'drone') {
        this.flights.push({ ...data, life: 1 });
        return;
      }
      if (type === 'hurt') {
        this.flash = 0.35;
        return;
      }
      if (!['build', 'hit', 'cycle', 'pulse'].includes(type)) return;
      const p = data.t || data;
      for (let i = 0; i < (type === 'cycle' ? 2 : 10) && this.parts.length < 190; i++)
        this.parts.push({
          x: p.x,
          y: p.y - 0.2,
          z: p.z,
          vx: Math.cos(i * 2.4) * (1 + Math.random()),
          vy: Math.sin(i * 2.4) * 2 - 1,
          life: 0.28 + Math.random() * 0.24,
          color:
            type === 'pulse' ? '#a0edff' : data.wood ? '#ffb760' : data.k === 'mob' ? '#db674f' : '#f6e7bd',
        });
    }
    draw(g, ui, time, dt) {
      const { W, H, w, c } = this,
        p = g.p;
      const left = Math.round(W / 2 - p.x * w),
        top = Math.round(H / 2 - p.y * w);
      const x0 = Math.floor(-left / w) - 2,
        y0 = Math.floor(-top / w) - 2,
        x1 = Math.ceil((W - left) / w) + 2,
        y1 = Math.ceil((H - top) / w) + 3;
      const X = (x) => left + x * w,
        Y = (y) => top + y * w;
      c.imageSmoothingEnabled = false;
      for (let cy = y0 >> 4; cy <= y1 >> 4; cy++)
        for (let cx = x0 >> 4; cx <= x1 >> 4; cx++) {
          const chunk = g.world.chunk(cx, cy, p.z);
          if (!chunk.texture) chunk.texture = ground(g.world, chunk);
          c.drawImage(
            chunk.texture,
            Math.round(X(cx * 16 - 0.5)),
            Math.round(Y(cy * 16 - 0.5)),
            16 * w,
            16 * w,
          );
        }
      const list = [],
        lights = [],
        smoke = [];
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const x = X(i),
            y = Y(j),
            t = g.tile(i, j),
            k = g.node(t),
            m = g.s.machines[t.k],
            f = g.s.floors[t.k];
          if (t.b === 'water') {
            c.fillStyle = 'rgba(180,242,218,' + (0.22 + 0.18 * Math.sin(time * 2 + x * 0.1)) + ')';
            c.fillRect(
              x + Math.sin(time * 1.4 + t.t * 30) * w * 0.23,
              y + (t.r - 0.5) * w,
              w * (0.07 + t.r * 0.3),
              2,
            );
          }
          if (f) structure(c, f, x, y, w, time);
          if (!k && !m) continue;
          if (k === 'tree') {
            const dx = w * (0.22 + 0.37 * Math.sin(((g.hour - 12) * PI) / 15));
            c.save();
            c.translate(x, y);
            c.rotate(-dx / w);
            c.scale(0.67, 1.25);
            glow(c, 0, -w * 0.52, w * 1.16, '#021914d9');
            c.restore();
          }
          if (m && B[m.id].pass && m.id !== 'door') {
            structure(c, m, x, y, w, time);
            continue;
          }
          c.save();
          c.translate(x + 3, y + w * (k === 'wreck' ? -0.16 : 0.1));
          c.scale(1, k === 'wreck' ? 0.51 : 0.45);
          glow(c, 0, 0, w * (k === 'wreck' ? 2.2 : k === 'tree' ? 0.99 : 0.67), '#06170fea');
          c.restore();
          list.push({ t, k, m, x, y });
          if (m?.id === 'fire' || m?.id === 'kiln' || k === 'wreck') {
            lights.push([x, y]);
            smoke.push([x, y, k]);
          }
          if (m?.id === 'generator' && m.output) smoke.push([x, y, k]);
        }
      if (ui.build) {
        c.strokeStyle = '#fcf4db36';
        c.lineWidth = 1;
        for (let i = -5; i <= 5; i++)
          for (let j = -5; j <= 5; j++)
            if (i * i + j * j <= 25)
              c.strokeRect(X(Math.round(p.x) + i - 0.5), Y(Math.round(p.y) + j - 0.5), w, w);
      }
      const focus = ui.focus;
      if (focus && !ui.build) {
        const x = X(focus.x),
          y = Y(focus.y);
        ellipse(c, x, y + 5, w * 0.49, w * 0.28, '#ffcc5c3b');
        c.strokeStyle = '#ffdd8d';
        c.lineWidth = 2;
        c.stroke();
      }
      list.push({ p, x: X(p.x), y: Y(p.y) });
      for (const a of g.s.mobs) if (a.z === p.z) list.push({ a, x: X(a.x), y: Y(a.y) });
      list.sort((a, b) => a.y - b.y);
      for (const o of list) {
        const { t, k, m, x, y, a } = o;
        if (o.p) {
          const dir = p.dir,
            step = p.moving && Math.sin(p.walk * 5) > 0;
          ellipse(c, x, y + 4, w * 0.29, w * 0.12, '#141c1ea0');
          c.save();
          c.translate(x, y);
          if (g.swing > 0) c.rotate(Math.sin(g.swing * 14) * -0.24);
          if (g.hurt > 0 && Math.sin(time * 25) > 0) c.globalAlpha = 0.64;
          if (g.s.riding) {
            if (dir === 1) c.scale(-1, 1);
            sprite(c, dir === 2 ? 'e9' : 'e8', 0, w * 0.32 + Math.sin(p.walk * 8) * 1.5, w * 1.45);
          } else sprite(c, 'a' + (dir + (step ? 4 : 0)), 0, w * 0.18 + (step ? -3 : 0), w * 1.16, w * 1.22);
          c.restore();
        } else if (a) {
          ellipse(c, x, y + 5, w * 0.39, w * 0.13, '#0f171a8a');
          c.save();
          c.translate(x, y);
          if (a.kind < 4 && Math.cos(a.angle) > 0) c.scale(-1, 1);
          sprite(
            c,
            'a' + (8 + a.kind),
            0,
            w * 0.2 + Math.sin(time * 10) * 2,
            w * (a.kind < 4 ? 1.08 : 1.2),
          );
          c.restore();
          if (a.hp < mobs[a.kind][1]) {
            c.fillStyle = '#301817';
            c.fillRect(x - 21, y - w, 42, 5);
            c.fillStyle = '#fa745f';
            c.fillRect(x - 20, y - w + 1, (40 * a.hp) / mobs[a.kind][1], 3);
          }
        } else if (m) structure(c, m, x, y, w, time);
        else drawNode(c, g, t, k, x, y, w, time);
      }
      if (this.opts.detail)
        for (const [x, y, k] of smoke) {
          for (let i = 0; i < 12; i++) {
            const age = (time * 0.23 + i / 12) % 1,
              dx = age * w * 0.37 + Math.sin(time * 0.8 + i) * w * 0.14;
            ellipse(
              c,
              x + dx,
              y - w * (k === 'wreck' ? 1.18 : 0.7) - age * w * 2,
              age * w * 0.37 + 5,
              age * w * 0.34 + 4,
              'rgba(42,53,54,' + 0.26 * (1 - age) + ')',
            );
          }
        }
      for (const a of this.parts) {
        a.life -= dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.vy += dt * 8;
        if (a.z === p.z) {
          c.fillStyle = a.color;
          c.fillRect(X(a.x), Y(a.y), 4, 4);
        }
      }
      this.parts = this.parts.filter((a) => a.life > 0);
      for (const f of this.flights) {
        f.life -= dt * 0.45;
        if (f.from.z === p.z) {
          const x = X(f.from.x * f.life + f.to.x * (1 - f.life)),
            y = Y(f.from.y * f.life + f.to.y * (1 - f.life)) - w;
          sprite(c, 'e10', x, y, w * 0.95);
          sprite(c, 'i' + itemArt[f.item], x, y, 20);
        }
      }
      this.flights = this.flights.filter((f) => f.life > 0);
      const dark = p.z ? 0.84 : (1 - g.sun) * 0.66 + (g.rain ? 0.12 : 0);
      if (dark > 0.01) {
        c.fillStyle = 'rgba(8,19,42,' + dark + ')';
        c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = 'screen';
        glow(c, W / 2, H / 2, w * 4.4, dark > 0.4 ? '#fee8a95e' : '#fee8a914');
        c.globalCompositeOperation = 'source-over';
      }
      c.globalCompositeOperation = 'screen';
      for (const [x, y] of lights)
        glow(
          c,
          x,
          y - w * 0.32,
          w * (2.25 + Math.sin(time * 10) * 0.08),
          dark > 0.25 ? '#ff843fa1' : '#ff9f482c',
        );
      if (this.opts.detail) {
        for (let i = 0; i < 9; i++) {
          const x =
            ((((time * (8 + i) + W * hash(i, 14) + left * 0.19) % (W + 800)) + (W + 800)) % (W + 800)) -
            400;
          glow(c, x, H * hash(i, 5), 430, g.weather === 'Mist' ? '#c9e1d131' : '#c3e7ca0a');
        }
        for (let i = 0; i < 45; i++) {
          c.fillStyle = i % 3 ? '#f7dc9794' : '#effeb9b0';
          c.fillRect(
            (W * hash(i, 161) + Math.sin(time + i) * 16 + time * 6) % W,
            (H * hash(i, 172) + time * 4) % H,
            2,
            2,
          );
        }
      }
      c.globalCompositeOperation = 'source-over';
      if (g.rain && !p.z) {
        c.beginPath();
        for (let j = 0; j < (this.opts.detail ? 450 : 110); j++) {
          const y = (H * hash(j, 5) + time * 780) % H,
            x = W * hash(j, 18) - y * 0.16 + 50;
          c.moveTo(x, y);
          c.lineTo(x - 3, y + 15);
        }
        c.strokeStyle = '#daf1ff5c';
        c.lineWidth = 1;
        c.stroke();
        if (g.weather === 'Storm' && time % 11 < 0.13 && this.opts.detail) {
          c.fillStyle = '#eafaff5c';
          c.fillRect(0, 0, W, H);
        }
      }
      const shade = c.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(H, W) * 0.2,
        W / 2,
        H / 2,
        Math.hypot(W, H) * 0.52,
      );
      shade.addColorStop(0, '#06151300');
      shade.addColorStop(1, this.flash > 0 ? '#af231cc4' : '#0210169c');
      c.fillStyle = shade;
      c.fillRect(0, 0, W, H);
      this.flash -= dt;
      if (ui.links || B[ui.build]?.net) {
        c.save();
        c.lineWidth = 3;
        c.lineCap = 'round';
        for (let j = y0; j <= y1; j++)
          for (let i = x0; i <= x1; i++) {
            const m = g.s.machines[key(i, j, p.z)];
            if (!m || !B[m.id].net) continue;
            const net = B[m.id].net,
              color = !m.speed ? '#ff6359' : net === 'grid' ? '#53e2ff' : '#ffba58';
            const x = X(i),
              y = Y(j);
            for (const [dx, dy] of [
              [1, 0],
              [0, 1],
            ]) {
              const n = g.s.machines[key(i + dx, j + dy, p.z)];
              if (n?.enabled && m.enabled && B[n.id].net === net) {
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(x + dx * w, y + dy * w);
                c.strokeStyle = '#0f171bc4';
                c.lineWidth = 7;
                c.stroke();
                c.strokeStyle = color;
                c.lineWidth = 2.5;
                c.stroke();
              }
            }
            ellipse(c, x, y, 6, 6, '#122124');
            ellipse(c, x, y, 4, 4, color);
          }
        c.restore();
      }
      if (ui.build && ui.tile) {
        const t = ui.tile,
          x = X(t.x),
          y = Y(t.y),
          ok = ui.build === 'delete' ? g.s.machines[t.k] || g.s.floors[t.k] : !g.checkBuild(ui.build, t);
        c.fillStyle = ok ? '#85ffab52' : '#ff574856';
        c.strokeStyle = ok ? '#acffb5' : '#ff6655';
        c.lineWidth = 2;
        c.fillRect(x - w / 2, y - w / 2, w, w);
        c.strokeRect(x - w / 2, y - w / 2, w, w);
        if (ui.build !== 'delete') {
          c.globalAlpha = 0.68;
          structure(c, HS.createMachine(t, ui.build, ui.dir), x, y, w, time);
          c.globalAlpha = 1;
          arrow(c, x, y, ui.dir, 21, '#fff3cb');
        }
      }
    }
  }
  Object.assign(HS, { View, ready, icons, marker, structure, canvas });
})();
