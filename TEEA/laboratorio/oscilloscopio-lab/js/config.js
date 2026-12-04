/*
 * config.js — Costanti comuni a tutti i modelli di strumento (reticolo, sonde, trigger,
 * sintesi dei segnali). Le caratteristiche di ogni modello stanno nel suo file in modelli/.
 */
(function (Lab) {
  'use strict';
  const C = {};

  /* Reticolo dello schermo */
  C.DIV_X = 10;            // divisioni orizzontali
  C.DIV_Y = 8;             // divisioni verticali

  /* Sequenze 1-2-5 per VOLTS/DIV e TIME/DIV: C.seq125(min, max) */
  C.seq125 = function (min, max) {
    const out = [];
    for (let e = -10; e <= 3; e++) for (const m of [1, 2, 5]) {
      const v = +(m * Math.pow(10, e)).toPrecision(3);
      if (v >= min * 0.9999 && v <= max * 1.0001) out.push(v);
    }
    return out;
  };

  /* Le caratteristiche di ogni modello (scale, banda, calibratore, gamme del generatore…)
     sono nel file del modello, nella cartella modelli/. Qui restano le costanti comuni. */

  /* Ingressi, cavi e sonde */
  C.INPUT_R = 1e6;          // resistenza d'ingresso (Ω)
  C.INPUT_C = 25e-12;       // capacità d'ingresso (F) se il modello non la indica
  C.CABLE_C = 85e-12;       // capacità del cavo della sonda (F)
  C.PROBE_X1_BW = 6e6;      // banda tipica di una sonda ×1 (Hz)
  C.PROBE_X10_R = 9e6;      // resistenza della sonda ×10 (Ω)
  C.COUPLING_CAP = 22e-9;   // condensatore dell'accoppiamento AC (F)

  /* Trigger */
  C.LINE_FREQ = 50;         // frequenza di rete (Hz)
  C.AUTO_TIMEOUT = 0.1;     // dopo quanto tempo senza trigger il modo AUTO fa partire la scansione (s)

  C.SYNC_BW = 30e6;         // banda dell'uscita TTL
  C.NOISE_BW = 1e6;         // banda equivalente del disturbo simulato (Hz)

  /* Sintesi dei segnali (vedi js/core/synth.js) */
  C.TABLE_SIZE = 8192;      // punti per periodo nelle tabelle d'onda (potenza di 2)
  C.MAX_HARMONICS = 1024;   // armoniche massime usate nella sintesi
  C.MAX_HARMONIC_FREQ = 200e6;

  /* Schermo */
  C.PHOSPHOR_TAU = 0.04;    // persistenza del fosforo (s): più alto = traccia che svanisce più lentamente

  /* Punti del banco a cui si possono collegare gli ingressi */
  C.SOURCES = [
    { value: 'gen', label: 'Generatore – uscita OUTPUT' },
    { value: 'rcin', label: 'Rete RC – ingresso (punto A)' },
    { value: 'rcout', label: 'Rete RC – uscita (punto B)' },
    { value: 'sync', label: 'Generatore – uscita TTL' },
    { value: 'cal', label: 'Calibratore dell’oscilloscopio' },
    { value: 'psuA', label: 'Alimentatore – uscita A' },
    { value: 'psuB', label: 'Alimentatore – uscita B' },
    { value: 'psuF', label: 'Alimentatore – uscita fissa 5 V' },
    { value: 'none', label: 'Nessun collegamento' }
  ];

  Lab.config = C;
})(window.Lab = window.Lab || {});
