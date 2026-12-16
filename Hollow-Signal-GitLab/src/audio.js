'use strict';
(() => {
  class Sound {
    constructor(opts) {
      this.opts = opts;
      this.clock = 0;
      this.melody = 0;
      this.beat = 0;
    }
    start() {
      if (this.c) {
        if (this.c.state === 'suspended') this.c.resume();
        return;
      }
      if (!window.AudioContext) return;
      const c = (this.c = new AudioContext());
      this.master = c.createGain();
      this.master.connect(c.destination);
      this.buffer = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
      const data = this.buffer.getChannelData(0);
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
      this.air = this.noise(500, 0.14, 0);
      this.rain = this.noise(2900, 0.001, 0);
      this.volume();
    }
    volume() {
      if (this.c)
        this.master.gain.setTargetAtTime(
          this.opts.muted ? 0 : this.opts.volume / 100,
          this.c.currentTime,
          0.05,
        );
    }
    noise(hz, v, len) {
      const c = this.c,
        n = c.createBufferSource(),
        gain = c.createGain(),
        f = c.createBiquadFilter();
      f.frequency.value = hz;
      n.buffer = this.buffer;
      n.loop = !len;
      gain.gain.value = v;
      n.connect(f).connect(gain).connect(this.master);
      n.start();
      if (len) {
        gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + len);
        n.stop(c.currentTime + len);
      }
      return gain;
    }
    note(hz, v, len, end = hz, kind = 'sine', delay = 0, attack = 0.006) {
      const c = this.c,
        gain = c.createGain(),
        o = c.createOscillator(),
        t = c.currentTime + delay;
      o.type = kind;
      o.frequency.setValueAtTime(hz, t);
      o.frequency.exponentialRampToValueAtTime(end, t + len);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(v, t + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(gain).connect(this.master);
      o.start(t);
      o.stop(t + len + 0.05);
    }
    play(type, d) {
      if (!this.c || this.opts.muted) return;
      switch (type) {
        case 'step':
          this.noise(d === 'marsh' ? 2600 : d === 'rock' ? 1200 : 600, 0.17, 0.13);
          break;
        case 'hit':
          this.noise(1800, 0.27, 0.18);
          this.note(d.wood ? 280 : 780, 0.22, 0.24, d.wood ? 100 : 660, 'triangle');
          break;
        case 'build':
        case 'craft':
          this.note(260, 0.16, 0.23, 120);
          this.note(510, 0.09, 0.18, 480, 'triangle', 0.07);
          break;
        case 'research':
        case 'travel':
          [196, 294, 392, 493.88].forEach((h, i) => this.note(h, 0.12, 1.3, h, 'sine', i * 0.12));
          break;
        case 'pulse':
          this.noise(1700, 0.27, 0.25);
          this.note(320, 0.2, 0.27, 65);
          break;
        case 'hurt':
        case 'down':
          this.note(112, 0.41, 0.6, 33, 'triangle');
          this.noise(800, 0.4, 0.34);
          break;
        case 'splash':
        case 'eat':
          this.noise(2700, 0.14, 0.35);
          this.note(425, 0.06, 0.22, 710);
          break;
        case 'click':
          this.note(520, 0.064, 0.087, 300);
          break;
      }
    }
    tick(dt, g) {
      if (!this.c || this.opts.muted) return;
      this.clock += dt;
      this.melody -= dt;
      this.beat -= dt;
      if (this.beat < 0) {
        this.beat = 0.54;
        this.rain.gain.setTargetAtTime(g?.rain && !g.p.z ? 0.19 : 0.0001, this.c.currentTime, 0.5);
        this.air.gain.setTargetAtTime(0.07 + (g?.wind || 0.3) * 0.13, this.c.currentTime, 1);
        if (g?.weather === 'Storm' && Math.random() < 0.06) this.noise(180, 0.84, 3);
        if (
          g?.factory.all.some(
            (m) =>
              m.speed &&
              m.z === g.p.z &&
              HS.dist(m, g.p) < 7 &&
              (m.status === 'Running' || m.status === 'Generating'),
          )
        ) {
          this.note(78, 0.075, 0.47, 65, 'triangle');
          this.noise(1450, 0.05, 0.14);
        }
        if (Math.random() < 0.045) {
          if (g && (g.p.z || g.sun < 0.32)) this.note(235, 0.06, 2.8, 150, 'sine', 0, 0.7);
          else
            for (let i = 0; i < 3; i++)
              this.note(1980 - i * 170, 0.026, 0.23, 2650 - i * 180, 'sine', 0.13 * i, 0.04);
        }
      }
      if (this.melody < 0 && this.opts.music) {
        this.melody = 7.6;
        const root = [98, 73.42, 82.41, 65.41][Math.floor(this.clock / 7.6) % 4];
        [1, 1.498, 2, 3].forEach((f, i) =>
          this.note(root * f, 0.07 - i * 0.012, 12, root * f * 1.005, 'sine', 0.5 * i, 2),
        );
        [4, 5.99, 4.5].forEach((f, i) =>
          this.note(root * f, 0.036, 4.3, root * f, 'sine', 1.7 * i + 0.7, 0.035),
        );
      }
    }
  }
  HS.Sound = Sound;
})();
