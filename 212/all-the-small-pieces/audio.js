// All the sound is synthesized here; there are no audio files.
export class Sound {
  constructor() { this.on = true; this.ctx = null; this.pad = null; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const c = this.ctx, m = this.master = c.createGain(); m.gain.value = this.on ? 0.55 : 0;
    const comp = c.createDynamicsCompressor(); m.connect(comp); comp.connect(c.destination);
    const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter(); d.delayTime.value = 0.31; fb.gain.value = 0.42; wet.gain.value = 0.35; lp.frequency.value = 2400;
    this.bus = c.createGain(); this.bus.connect(m); this.bus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(m);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), a = n.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; this.noise = n;
    if (this.chord) this.ambient(this.chord);
  }
  toggle(v = !this.on) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.55 : 0, this.ctx.currentTime, 0.08); return v; }
  hush(v) { if (this.master && this.on) this.master.gain.setTargetAtTime(v ? 0.14 : 0.55, this.ctx.currentTime, 0.2); }
  ambient(chord) { // a slow, breathing pad; chord = MIDI notes
    this.chord = chord; const c = this.ctx; if (!c) return; const now = c.currentTime;
    if (this.pad) { const old = this.pad; old.g.gain.setTargetAtTime(0, now, 1.2); setTimeout(() => old.o.forEach(o => o.stop()), 6000); }
    const g = c.createGain(), f = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain(), o = [lfo]; f.type = 'lowpass'; f.frequency.value = 520; lfo.frequency.value = 0.06; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    chord.forEach((n, i) => [-4, 5].forEach(det => { const x = c.createOscillator(), v = c.createGain(); x.type = i ? 'triangle' : 'sawtooth'; x.frequency.value = hz(n); x.detune.value = det; v.gain.value = i ? 0.05 : 0.022; x.connect(v); v.connect(f); x.start(); o.push(x); }));
    f.connect(g); g.gain.value = 0; g.gain.setTargetAtTime(0.75, now, 2.2); g.connect(this.master); this.pad = { g, o };
  }
  note(n, { t = 0, len = 0.9, vol = 0.22, type = 'sine' } = {}) {
    const c = this.ctx; if (!c) return; const s = c.currentTime + t, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = hz(n); o2.frequency.value = hz(n) * 2.005;
    const g2 = c.createGain(); g2.gain.value = 0.25; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0004, s + len); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.bus); o.start(s); o2.start(s); o.stop(s + len + 0.05); o2.stop(s + len + 0.05);
  }
  arp(ns, gap = 0.09, opt = {}) { ns.forEach((n, i) => this.note(n, { t: i * gap, len: 1.4, vol: 0.16, ...opt })); }
  rush(len = 1.6, { from = 200, to = 1800, vol = 0.35 } = {}) { // wind
    const c = this.ctx; if (!c) return; const s = c.currentTime, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); b.buffer = this.noise; b.loop = true; f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, s); f.frequency.exponentialRampToValueAtTime(to, s + len * 0.5); f.frequency.exponentialRampToValueAtTime(from, s + len); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + len * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, s + len); b.connect(f); f.connect(g); g.connect(this.bus); b.start(s); b.stop(s + len);
  }
  thud(vol = 0.5) { const c = this.ctx; if (!c) return; const s = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, s); o.frequency.exponentialRampToValueAtTime(34, s + 0.35); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.6); o.connect(g); g.connect(this.master); o.start(s); o.stop(s + 0.65); }
  tick() { this.note(76, { len: 0.12, vol: 0.06 }); }
  word() { this.arp([72, 76, 79, 84], 0.08); }
  no() { this.note(51, { len: 0.5, vol: 0.2, type: 'triangle' }); this.note(50, { len: 0.6, vol: 0.2, type: 'triangle', t: 0.11 }); }
  win() { this.arp([60, 64, 67, 72, 76, 79, 84], 0.085, { len: 2.2 }); }
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
