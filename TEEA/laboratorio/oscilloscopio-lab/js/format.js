/*
 * format.js — Formattazione dei numeri all'italiana (virgola decimale, prefissi SI).
 */
(function (Lab) {
  'use strict';
  const fmt = {};
  const PRE = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];

  /** Numero con `sig` cifre significative, virgola decimale e segno meno tipografico. */
  fmt.num = function (v, sig) {
    if (!isFinite(v)) return '–';
    if (Math.abs(v) < 1e-12) return '0';
    const s = String(Number(v.toPrecision(sig || 3)));
    return s.replace('.', ',').replace('-', '−');
  };

  /** Valore con prefisso SI: fmt.eng(0.0002, 's') → "200 µs". */
  fmt.eng = function (v, unit, sig) {
    if (!isFinite(v)) return '–';
    if (Math.abs(v) < 1e-15) return '0 ' + unit;
    const a = Math.abs(v);
    const p = PRE.find(([m]) => a >= m * 0.99995) || PRE[PRE.length - 1];
    return fmt.num(v / p[0], sig || 3) + ' ' + p[1] + unit;
  };

  /** Numero con segno esplicito: +1,5 / −2 / 0. */
  fmt.signed = function (v, sig) {
    const s = fmt.num(v, sig);
    return v > 0 && s !== '0' ? '+' + s : s;
  };

  fmt.pct = v => Math.round(v * 100) + '%';

  /** Converte un testo scritto dall'utente ("1,5k", "2 M", "470") in numero. */
  fmt.parse = function (str) {
    const m = String(str).trim().replace(/\s+/g, '').replace(',', '.').match(/^([0-9]*\.?[0-9]+)([kKM]?)(hz|Hz|HZ)?$/);
    if (!m) return NaN;
    const mult = { '': 1, k: 1e3, K: 1e3, M: 1e6 }[m[2]];
    return parseFloat(m[1]) * mult;
  };

  /**
   * Converte un valore scritto a mano sotto una manopola in numero.
   * Accetta virgola o punto, segno, prefissi p n µ (o u) m k M e un'unità qualsiasi dopo:
   * "2 V" → 2, "200µs" → 0,0002, "−1,5 div" → −1,5, "×0,2" → 0,2, "60 %" → 60.
   */
  fmt.parseQty = function (str) {
    const t = String(str).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/[−–]/g, '-').replace(/^[×x*]/i, '');
    const m = t.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:e([+-]?\d+))?([pnuµmkM]?)/);
    if (!m) return NaN;
    let v = parseFloat(m[1]) * (m[2] ? Math.pow(10, +m[2]) : 1);
    const rest = t.slice(m[0].length);
    // "m" seguito da nulla o da un'unità è milli; "mHz" è milli, "MHz" è mega
    const mult = { '': 1, p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, M: 1e6 }[m[3]];
    if (m[3] && /^(in|ax)/i.test(rest)) return NaN;    // "min", "max": non sono numeri
    return v * mult;
  };

  Lab.fmt = fmt;
})(window.Lab = window.Lab || {});
