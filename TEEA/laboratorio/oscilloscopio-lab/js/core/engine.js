/*
 * engine.js — Il "cuore" dell'oscilloscopio: segnali ai due ingressi, circuito di trigger
 * e generatore della base dei tempi (scansione).
 *
 * Il tempo simulato scorre come il tempo reale. A ogni fotogramma (≈ 1/60 s) il motore
 * calcola quali scansioni sono partite, se sono state comandate dal trigger o se il modo AUTO
 * le ha fatte partire da solo, e passa i tratti da disegnare al renderer (js/render/crt.js).
 */
(function (Lab) {
  'use strict';
  const C = Lab.config, S = Lab.Synth, F = Lab.Filters, G = Lab.Generator;
  const frac = x => x - Math.floor(x);
  const MAX_FULL = 8;    // scansioni complete disegnate al massimo per fotogramma

  function Engine(root) {
    this.root = root;               // Lab.state
    this.t = 0;                     // tempo simulato (s)
    this.dirty = true;
    this.genF = null;
    this.genPh = 0;                 // fase di riferimento del generatore (continuità al cambio di frequenza)
    this.ch = [null, null];
    this.trig = null;
    this.v = null;
    this.ext = null;
    this.sw = { phase: 'wait', ts: 0, te: 0, holdEnd: 0, alt: 0, traces: ['c1'], free: false };
    this.history = [];              // ultime scansioni (servono alla stampa dello schermo)
    this.lastTrigAt = -1e9;
    this.lastTdiv = null;
    this.ni = 0;                    // indice nel buffer del rumore
    this.line = S.build(S.spectrum('sine', 0.5), C.LINE_FREQ, 1, 0, F.one);
  }
  const E = Engine.prototype;

  E.invalidate = function () { this.dirty = true; };

  /* Grandezze derivate dalle manopole */
  E.view = function () {
    const sc = this.root.scope;
    const vd = i => sc.ch[i].vdiv * (1 + 1.5 * sc.ch[i].vvar);
    return {
      vd1: vd(0), vd2: vd(1),
      pos1: sc.ch[0].pos, pos2: sc.ch[1].pos,
      inv2: sc.ch[1].inv ? -1 : 1,
      tdiv: sc.tdiv * (1 + 1.5 * sc.tvar),
      mag: sc.mag ? 10 : 1,
      hpos: sc.hpos,
      mode: sc.vmode,
      chop: sc.vmode === 'DUAL' && sc.dual === 'CHOP',
      xy: sc.xy,
      beamFind: sc.beamFind
    };
  };

  /* Ricalcola segnali e trigger dopo una modifica delle regolazioni */
  E.rebuild = function () {
    this.dirty = false;
    const f = G.frequency(this.root.gen);
    if (this.genF !== null && f !== this.genF) this.genPh = frac(this.genPh + (this.genF - f) * this.t);
    this.genF = f;
    const v = this.v = this.view();
    if (this.lastTdiv !== null && v.tdiv !== this.lastTdiv) {
      if (this.sw.phase === 'sweep' || this.sw.phase === 'hold') this.sw.phase = 'wait';
      this.history.length = 0;
    }
    this.lastTdiv = v.tdiv;
    this.ch[0] = this.buildChannel(0);
    this.ch[1] = this.buildChannel(1);
    this.ext = G.outputOn(this.root.gen) ? S.build(S.spectrum('ttl', 0.5), f, 5, 0, F.lowpass(C.SYNC_BW)) : S.zero();
    this.trig = this.buildTrigger();
  };

  /* Segnale che arriva all'amplificatore verticale del canale i */
  E.buildChannel = function (i) {
    const st = this.root, gs = st.gen, b = st.bench, sc = st.scope, SP = Lab.spec('scope');
    const src = b.src[i], cpl = sc.ch[i].gd ? 'GND' : sc.ch[i].coupling, probe = b.probe[i];
    const zero = { tbl: S.zero(), f: 0, ref: 'none', noise: 0 };
    if (src === 'none' || cpl === 'GND') return zero;

    let sp, f, gain, offset, ref, noiseK = 0;
    const hs = [];
    switch (src) {
      case 'gen': case 'rcin': case 'rcout': {
        if (!G.outputOn(gs)) return zero;
        sp = S.spectrum(gs.shape, G.symmetry(gs));
        f = this.genF; ref = 'gen';
        gain = G.amplitude(gs) / 2 * (gs.inv ? -1 : 1);
        offset = G.offset(gs);
        hs.push(F.lowpass(Lab.spec('gen').bw));
        noiseK = 1;
        if (src === 'rcout') {
          const fc = 1 / (2 * Math.PI * b.R * b.C);
          hs.push(b.rcType === 'LP' ? F.lowpass(fc) : F.highpass(fc));
          if (b.rcType === 'LP') noiseK = Math.sqrt(Math.min(1, fc / C.NOISE_BW));
        }
        break;
      }
      case 'sync':
        if (!G.outputOn(gs)) return zero;
        sp = S.spectrum('ttl', 0.5); f = this.genF; ref = 'gen';
        gain = 5; offset = 0;
        hs.push(F.lowpass(C.SYNC_BW));
        break;
      case 'cal':
        sp = S.spectrum('square', 0.5); f = this.calFreq(); ref = 'cal';
        gain = SP.cal.vpp / 2; offset = SP.cal.vpp / 2;
        hs.push(F.lowpass(SP.cal.bw));
        break;
      case 'psuA': case 'psuB': case 'psuF': {
        // tensione continua con un piccolo residuo di alternata a 100 Hz (ripple)
        const V = Lab.PSU.output(st.psu, src.slice(3));
        sp = S.spectrum('sine', 0.5); f = 2 * C.LINE_FREQ; ref = 'none';
        gain = V > 0 ? Lab.spec('psu').ripple : 0; offset = V;
        break;
      }
      default:
        return zero;
    }

    const Cin = (SP.inputC || C.INPUT_C) + C.CABLE_C;
    if (probe === 10) {
      const C1opt = C.INPUT_R * Cin / C.PROBE_X10_R;
      const C1 = C1opt * (1 + 0.6 * b.comp[i]);
      hs.push(F.probeX10(C.PROBE_X10_R, C1, C.INPUT_R, Cin));
      noiseK *= 0.1;
    } else {
      hs.push(F.lowpass(C.PROBE_X1_BW));
    }
    if (cpl === 'AC') {
      const Rt = C.INPUT_R + (probe === 10 ? C.PROBE_X10_R : 0);
      hs.push(F.highpass(1 / (2 * Math.PI * Rt * C.COUPLING_CAP)));
    }
    hs.push(F.lowpass(SP.bw));

    return { tbl: S.build(sp, f, gain, offset, F.chain(hs)), f, ref, noise: b.noise * noiseK };
  };

  /* Circuito di trigger: elenco delle fasi in cui il segnale attraversa il livello */
  E.buildTrigger = function () {
    const tr = this.root.scope.trig, v = this.v;
    let T, f, ref, scale, noise = 0;
    if (tr.source === 'CH1' || tr.source === 'CH2') {
      const i = tr.source === 'CH1' ? 0 : 1, ch = this.ch[i];
      T = ch.tbl; f = ch.f; ref = ch.ref;
      scale = (i === 1 ? v.inv2 : 1) / (i === 0 ? v.vd1 : v.vd2);
      noise = ch.noise * Math.abs(scale);
    } else if (tr.source === 'LINE') {
      T = this.line; f = C.LINE_FREQ; ref = 'none'; scale = 4;
    } else {
      T = this.ext; f = this.genF; ref = 'gen'; scale = 1;
    }
    const mean = ['AC', 'LFR', 'TVL', 'TVF'].indexOf(tr.coupling) >= 0 ? T.mean : 0;
    const L = tr.level, rising = tr.slope === '+', M = S.M, d = T.d;
    const cs = [], sl = [];
    if (f > 0) {
      let prev = (d[0] - mean) * scale - L;
      for (let k = 1; k <= M; k++) {
        const cur = (d[k] - mean) * scale - L;
        if (rising ? (prev < 0 && cur >= 0) : (prev > 0 && cur <= 0)) {
          cs.push((k - 1 + prev / (prev - cur)) / M);
          sl.push((cur - prev) * M);
        }
        prev = cur;
      }
    }
    return { cs, sl, f, ref, noise: tr.coupling === 'HFR' ? 0 : noise };
  };

  /** Frequenza del calibratore: quella scelta, se il modello la prevede, altrimenti la prima */
  E.calFreq = function () {
    const fs = Lab.spec('scope').cal.freqs, f = this.root.scope.calFreq;
    return fs.indexOf(f) >= 0 ? f : fs[0];
  };

  E.phase = function (src, t) { return frac(src.f * t + (src.ref === 'gen' ? this.genPh : 0)); };

  /** Tensione all'ingresso del canale i all'istante t (con il disturbo) */
  E.val = function (i, t) {
    const c = this.ch[i];
    let v = S.lookup(c.tbl, this.phase(c, t));
    if (c.noise) v += c.noise * S.NOISE[(this.ni++) & 0xffff];
    return v;
  };

  /** Posizione verticale (in divisioni) della traccia key all'istante t */
  E.y = function (key, t) {
    const v = this.v;
    if (key === 'c1') return this.val(0, t) / v.vd1 + v.pos1;
    if (key === 'c2') return v.inv2 * this.val(1, t) / v.vd2 + v.pos2;
    return this.val(0, t) / v.vd1 + v.inv2 * this.val(1, t) / v.vd2 + v.pos1 + v.pos2;
  };

  E.traceFreq = function (key) {
    const a = this.ch[0].f, b = this.ch[1].f;
    return key === 'c1' ? a : key === 'c2' ? b : Math.max(a, b);
  };

  /** Estensione verticale della traccia quando i periodi sono troppi per essere distinti */
  E.band = function (key) {
    const v = this.v;
    const one = (c, vd, sgn, pos) => {
      const lo = sgn > 0 ? c.tbl.min : -c.tbl.max, hi = sgn > 0 ? c.tbl.max : -c.tbl.min, n = 2.5 * c.noise;
      return { lo: (lo - n) / vd + pos, hi: (hi + n) / vd + pos, hist: c.tbl.hist, flip: sgn < 0 };
    };
    if (key === 'c1') return one(this.ch[0], v.vd1, 1, v.pos1);
    if (key === 'c2') return one(this.ch[1], v.vd2, v.inv2, v.pos2);
    const p = one(this.ch[0], v.vd1, 1, v.pos1), q = one(this.ch[1], v.vd2, v.inv2, v.pos2);
    return { lo: p.lo + q.lo, hi: p.hi + q.hi, hist: null, flip: false };
  };

  /** Prossimo istante di trigger a partire da t (Infinity se il livello non viene mai attraversato) */
  E.nextTrig = function (t) {
    const tr = this.trig;
    if (!tr.cs.length) return Infinity;
    const ph = this.phase(tr, t);
    let best = Infinity, bi = 0;
    for (let j = 0; j < tr.cs.length; j++) {
      let d = tr.cs[j] - ph;
      if (d <= 1e-9) d += 1;
      if (d < best) { best = d; bi = j; }
    }
    let tt = t + best / tr.f;
    if (tr.noise > 0) {               // il disturbo sposta l'istante di trigger (jitter)
      const slope = Math.abs(tr.sl[bi]) * tr.f;
      const lim = 0.15 / tr.f;
      const j = tr.noise * S.NOISE[(this.ni++) & 0xffff] / slope;
      tt += Math.max(-lim, Math.min(lim, j));
      if (tt < t) tt = t;
    }
    return tt;
  };

  E.prevTrig = function (t) {
    const tr = this.trig;
    if (!tr.cs.length) return -Infinity;
    const ph = this.phase(tr, t);
    let best = Infinity;
    for (const c of tr.cs) {
      let d = ph - c;
      if (d < 0) d += 1;
      if (d < best) best = d;
    }
    return t - best / tr.f;
  };

  E.tracesForSweep = function () {
    const m = this.v.mode;
    if (m === 'CH1') return ['c1'];
    if (m === 'CH2') return ['c2'];
    if (m === 'ADD') return ['add'];
    if (this.v.chop) return ['c1', 'c2'];
    return [this.sw.alt ? 'c2' : 'c1'];
  };

  /** Avanza il tempo di dt secondi e restituisce i tratti di traccia da disegnare */
  E.step = function (dt) {
    if (this.dirty) this.rebuild();
    const tr = this.root.scope.trig, v = this.v, sw = this.sw;
    const t0 = this.t, t1 = t0 + dt;
    const out = { t0, t1, dt, segments: [], duty: {}, xy: v.xy };
    this.t = t1;
    if (v.xy) return out;

    const sweepDur = 10 * v.tdiv;
    const hold = Math.max(0.5e-6, 0.5 * v.tdiv) * (1 + 9 * tr.holdoff);
    const busy = {};
    let t = t0, full = 0, tProc = t1, guard = 0;

    while (t < t1 && guard++ < 100) {
      if (sw.phase === 'done') break;

      if (sw.phase === 'hold') {
        if (sw.holdEnd >= t1) break;
        t = sw.holdEnd; sw.phase = 'wait';
        continue;
      }

      if (sw.phase === 'wait') {
        const nt = this.nextTrig(t);
        let start, free = false;
        if (tr.mode === 'AUTO') {
          const expire = this.prevTrig(t) + C.AUTO_TIMEOUT;
          if (expire <= t) { start = t; free = true; }
          else if (nt <= expire) start = nt;
          else { start = expire; free = true; }
        } else {
          start = nt;
        }
        if (!(start < t1)) break;
        sw.phase = 'sweep'; sw.ts = start; sw.te = start + sweepDur; sw.free = free;
        sw.traces = this.tracesForSweep();
        if (!free) this.lastTrigAt = start;
        this.history.push({ ts: start, traces: sw.traces, free });
        if (this.history.length > 8) this.history.shift();
        t = start;
        continue;
      }

      // fase 'sweep': il pennello elettronico percorre lo schermo
      const ta = Math.max(t, sw.ts), tb = Math.min(sw.te, t1);
      const isFull = ta === sw.ts && tb === sw.te;
      out.segments.push({ ts: sw.ts, ta, tb, traces: sw.traces, full: isFull });
      for (const k of sw.traces) busy[k] = (busy[k] || 0) + (tb - ta);
      if (sw.te > t1) break;
      t = sw.te;
      sw.alt ^= 1;
      if (tr.mode === 'SINGLE') { sw.phase = 'done'; break; }
      sw.phase = 'hold';
      sw.holdEnd = t + hold;
      if (isFull && ++full >= MAX_FULL && t < t1) {
        // scansioni molto veloci: quelle che restano nel fotogramma sono identiche, si saltano
        tProc = t;
        sw.holdEnd = t1 + Math.random() * hold;
        break;
      }
    }
    const proc = Math.max(1e-12, tProc - t0);
    for (const k in busy) out.duty[k] = Math.min(1, busy[k] / proc);
    return out;
  };

  /* Modo SINGLE: la scansione parte una sola volta dopo RESET */
  E.setTrigMode = function (mode) {
    if (mode === 'SINGLE') this.sw.phase = 'done';
    else if (this.sw.phase === 'done') this.sw.phase = 'wait';
  };
  E.arm = function () {
    if (this.root.scope.trig.mode === 'SINGLE') this.sw.phase = 'wait';
  };
  E.ready = function () { return this.root.scope.trig.mode === 'SINGLE' && this.sw.phase === 'wait'; };
  E.trigd = function () { return !!this.v && !this.v.xy && this.t - this.lastTrigAt < 0.25; };

  E.resetSweep = function () {
    this.sw.phase = this.root.scope.trig.mode === 'SINGLE' ? 'done' : 'wait';
    this.history.length = 0;
    this.dirty = true;
  };

  /** Scansioni da riprodurre nell'immagine stampata */
  E.snapshotSweeps = function () {
    const h = this.history;
    if (!h.length || !this.v) return [];
    if (this.root.scope.trig.mode === 'SINGLE') return [h[h.length - 1]];
    const dur = 10 * this.v.tdiv, recent = Math.max(0.25, 3 * dur);
    return h.filter(s => s.ts > this.t - recent - dur).slice(-6);
  };

  Lab.Engine = Engine;
})(window.Lab = window.Lab || {});
