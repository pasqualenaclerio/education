/*
 * psu.js — Alimentatore da laboratorio: tensioni e correnti delle uscite.
 * Per ora il banco non ha carichi: la corrente erogata è zero. Quando i circuiti
 * assorbiranno corrente basterà assegnare Lab.PSU.load (funzione uscita → ampere).
 */
(function (Lab) {
  'use strict';
  const sp = () => Lab.spec('psu');

  const P = {
    load: null,

    /** Tensione impostata sul canale i (0 = A, 1 = B) */
    setV(ps, i) {
      const c = ps.ch[i];
      return Math.max(0, Math.min(sp().vmax, c.coarse + c.fine));
    },

    /** Le uscite sono attive? */
    on: ps => ps.out && Lab.rackOn(),

    /** Corrente richiesta dal carico (A) */
    current(ps, out) { return P.on(ps) && P.load ? Math.max(0, P.load(out)) : 0; },

    /** In limitazione di corrente? */
    limited(ps, i) { return P.current(ps, i === 0 ? 'A' : 'B') >= sp().imax; },

    /** Tensione presente ai morsetti di un'uscita ('A', 'B', 'F') */
    output(ps, out) {
      if (!P.on(ps)) return 0;
      if (out === 'F') return Math.max(sp().fixedMin, Math.min(sp().fixedMax, ps.fixed));
      return P.setV(ps, out === 'A' ? 0 : 1);
    }
  };

  Lab.PSU = P;
})(window.Lab = window.Lab || {});
