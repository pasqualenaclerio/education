/*
 * state.js — Stato iniziale del banco e funzioni per leggerlo/scriverlo.
 * Tutte le regolazioni stanno in un unico oggetto Lab.state:
 *   models → modello scelto per oscilloscopio, generatore e alimentatore (vedi cartella modelli/)
 *   scope  → oscilloscopio
 *   gen    → generatore di funzioni
 *   psu    → alimentatore
 *   rack   → telaio che alimenta generatore e alimentatore (tasto POWER dei moduli Hameg)
 *   bench  → collegamenti sul banco (cavi, sonde, rete RC, disturbo)
 * Le grandezze sono salvate come valori fisici (volt, secondi), non come posizioni delle
 * manopole: così si può cambiare modello di strumento senza perdere le regolazioni.
 * Per cambiare la configurazione con cui si apre la pagina modifica Lab.defaults.
 */
(function (Lab) {
  'use strict';

  Lab.STATE_VERSION = 2;

  Lab.defaults = {
    models: {
      scope: 'hameg-hm407',     // id del modello (vedi modelli/oscilloscopi/)
      gen: 'hameg-hm8030-5',    // vedi modelli/generatori/
      psu: 'hameg-hm8040-2'     // vedi modelli/alimentatori/
    },
    scope: {
      power: true,
      intensity: 0.6,       // 0…1
      focus: 0.5,           // 0…1, fuoco ottimo a 0,5
      illum: 0.3,           // illuminazione del reticolo 0…1
      rotation: 0,          // rotazione traccia −1…1 (±3°)
      beamFind: false,
      readout: true,        // scritte sullo schermo (modelli che le hanno, ad es. HM407)
      calFreq: 1000,        // frequenza del calibratore (l'HM407 ha 1 kHz e 1 MHz)
      ch: [
        // vdiv: volt per divisione; vvar: regolazione fine 0 (CAL) … 1; pos in divisioni;
        // coupling AC | DC | GND; gd: ingresso a massa con il tasto GD (HM407)
        { vdiv: 2, vvar: 0, pos: 2, coupling: 'DC', gd: false, inv: false },
        { vdiv: 2, vvar: 0, pos: -2, coupling: 'DC', gd: false, inv: false }
      ],
      varEdit: [false, false],   // HM407: VOLTS/DIV regola il VAR (pressione lunga su CH I / CH II)
      tvarEdit: false,           // HM407: TIME/DIV regola il VAR (pressione lunga su DEL.TRIG./VAR.)
      vmode: 'DUAL',        // CH1 | CH2 | DUAL | ADD
      dual: 'ALT',          // ALT | CHOP
      xy: false,
      tdiv: 0.2e-3,         // secondi per divisione
      tvar: 0,
      hpos: 0,              // divisioni
      mag: false,
      trig: {
        source: 'CH1',      // CH1 | CH2 | LINE | EXT
        coupling: 'DC',     // AC | DC | HFR | LFR
        slope: '+',         // + | -
        level: 0,           // divisioni (volt per EXT), −5…+5
        mode: 'AUTO',       // AUTO | NORM | SINGLE
        holdoff: 0          // 0…1
      }
    },
    gen: {
      on: true,
      shape: 'sine',        // sine | square | triangle
      range: 4,             // indice nell'elenco delle gamme del modello di generatore
      dial: 0.2,            // posizione della manopola FREQUENCY (frequenza = gamma × manopola)
      vpp: 4,               // ampiezza a vuoto prima dell'attenuatore (Vpp)
      att20: false,
      att20b: false,        // secondo tasto −20 dB (HM8030-5)
      att40: false,
      offsetOn: false,
      offset: 0,            // V
      symOn: false,
      sym: 50,              // %
      inv: false
    },
    psu: {
      out: false,           // OUTPUT ON
      fixed: 5,             // uscita fissa (4,5…5,5 V con il cacciavite)
      ch: [                 // canali A e B: tensione = COARSE + FINE
        { coarse: 5, fine: 0, show: 'V' },
        { coarse: 12, fine: 0, show: 'V' }
      ]
    },
    rack: { power: true },
    bench: {
      src: ['gen', 'rcout'],   // a cosa sono collegati CH1 e CH2
      probe: [1, 1],           // sonda ×1 o ×10
      comp: [0, 0],            // compensazione sonda ×10: −1 … +1 (0 = corretta)
      rcType: 'LP',            // LP passa-basso | HP passa-alto
      R: 1000,                 // Ω
      C: 100e-9,               // F
      noise: 0                 // disturbo sovrapposto al generatore (V efficaci)
    }
  };

  Lab.clone = o => JSON.parse(JSON.stringify(o));

  Lab.getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

  Lab.setPath = function (obj, path, val) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], obj);
    target[last] = val;
  };

  /* Unisce un oggetto (ad es. letto da un file) ai valori predefiniti, ignorando chiavi sconosciute. */
  function merge(base, src) {
    if (src === null || typeof src !== 'object') return base;
    for (const k of Object.keys(base)) {
      if (!(k in src)) continue;
      const b = base[k], s = src[k];
      if (b && typeof b === 'object') base[k] = merge(b, s);
      else if (typeof s === typeof b) base[k] = s;
    }
    return base;
  }

  /* File salvati con la versione 1: VOLTS/DIV, TIME/DIV e gamma erano posizioni negli
     elenchi dell'unico modello di allora (LABOS 2020 e LABOS FG-2). */
  const V1 = {
    VDIV: [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5],
    TDIV: (() => { const a = []; for (let e = -7; e <= 0; e++) for (const m of [1, 2, 5]) { const v = +(m * Math.pow(10, e)).toPrecision(3); if (v <= 2.0001) a.push(v); } return a; })()
  };
  function fromV1(src) {
    src = Lab.clone(src);
    src.models = { scope: 'labos-2020', gen: 'labos-fg2' };
    const sc = src.scope;
    if (sc) {
      if (Array.isArray(sc.ch)) sc.ch.forEach(c => { if (c && typeof c.vdiv === 'number') c.vdiv = V1.VDIV[c.vdiv] || 1; });
      if (typeof sc.tdiv === 'number') sc.tdiv = V1.TDIV[sc.tdiv] || 1e-3;
    }
    return src;
  }

  /** Carica uno stato (ad es. letto da un file); version = versione del file */
  Lab.applyState = function (src, version) {
    if (version === 1) src = fromV1(src);
    const m = merge(Lab.clone(Lab.defaults), src);
    for (const k of Object.keys(m)) Lab.state[k] = m[k];
  };

  Lab.state = Lab.clone(Lab.defaults);
})(window.Lab = window.Lab || {});
