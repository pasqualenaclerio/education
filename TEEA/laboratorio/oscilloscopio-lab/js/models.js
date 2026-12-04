/*
 * models.js — Registro dei modelli di strumento.
 *
 * Ogni file della cartella modelli/ descrive un modello (marca e tipo) di oscilloscopio,
 * generatore o alimentatore e lo registra con Lab.models.add(tipo, definizione).
 * La definizione contiene:
 *   id, nome          identificativo e nome mostrato nel menu
 *   specs             caratteristiche usate dalla simulazione (scale, banda, gamme…)
 *   html              pannello frontale, con i segnaposto dei comandi
 *   build(root)       crea i comandi nel pannello; restituisce { refresh(), tick(engine) }
 *   normalize(state)  adatta le regolazioni al modello (ad es. porta VOLTS/DIV sul valore
 *                     più vicino della sua scala); facoltativo
 *   readout(state)    scritte sullo schermo (solo oscilloscopi che le hanno); facoltativo
 *   help              testo HTML aggiunto alla guida; facoltativo
 */
(function (Lab) {
  'use strict';
  const M = Lab.models = {
    list: { scope: [], gen: [], psu: [] },
    active: {},      // definizione del modello in uso per ogni tipo
    inst: {}         // comandi creati per il modello in uso
  };
  M.KINDS = ['scope', 'gen', 'psu'];
  M.NAMES = { scope: 'Oscilloscopio', gen: 'Generatore', psu: 'Alimentatore' };

  M.add = function (kind, def) { M.list[kind].push(def); };
  M.get = (kind, id) => M.list[kind].find(d => d.id === id) || M.list[kind][0];

  /** Caratteristiche del modello in uso: Lab.spec('scope').bw */
  Lab.spec = kind => M.active[kind].specs;

  /** Il telaio dei moduli (POWER rosso dell'alimentatore Hameg) è acceso? */
  Lab.rackOn = () => !(M.active.psu && M.active.psu.rack) || Lab.state.rack.power;
})(window.Lab = window.Lab || {});
