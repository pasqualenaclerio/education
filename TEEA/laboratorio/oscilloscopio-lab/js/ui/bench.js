/*
 * bench.js — Pannello "Collegamenti sul banco": a cosa sono collegati CH1 e CH2,
 * sonde, rete RC (con schema) e disturbo.
 */
(function (Lab) {
  'use strict';
  const C = Lab.config, fmt = Lab.fmt;
  const $ = id => document.getElementById(id);
  const B = Lab.bench = {};

  B.init = function () {
    document.querySelectorAll('select[data-sources]').forEach(sel => {
      C.SOURCES.forEach(s => {
        const o = document.createElement('option');
        o.value = s.value;
        o.textContent = s.label;
        sel.appendChild(o);
      });
    });
    Lab.ui.bindNative(document.querySelector('.bench'));
    quantity($('rc-r'), $('rc-r-unit'), 'bench.R');
    quantity($('rc-c'), $('rc-c-unit'), 'bench.C');
    B.refresh();
  };

  /* Campo numerico + unità di misura (R in Ω, kΩ, MΩ; C in pF, nF, µF) */
  function quantity(input, unitSel, path) {
    const units = [...unitSel.options].map(o => parseFloat(o.value));
    const comp = {
      render() {
        if (document.activeElement === input) return;
        const v = Lab.getPath(Lab.state, path);
        let idx = 0;
        units.forEach((u, i) => { if (v >= u * 0.9999) idx = i; });
        unitSel.selectedIndex = idx;
        input.value = fmt.num(v / units[idx], 4);
        input.classList.remove('is-bad');
      }
    };
    const apply = () => {
      const n = parseFloat(input.value.replace(',', '.'));
      if (n > 0 && isFinite(n)) {
        input.classList.remove('is-bad');
        Lab.setPath(Lab.state, path, n * units[unitSel.selectedIndex]);
        Lab.ui.emit(path);
      } else {
        input.classList.add('is-bad');
      }
    };
    input.addEventListener('input', apply);
    unitSel.addEventListener('change', apply);
    input.addEventListener('blur', () => comp.render());
    Lab.ui.register(comp);
    comp.render();
  }

  function compText(c) {
    if (Math.abs(c) < 0.03) return 'corretta';
    return (c < 0 ? 'sotto-compensata' : 'sovra-compensata') + ' (' + fmt.signed(Math.round(c * 60), 2) + '%)';
  }
  B.compText = compText;

  B.refresh = function () {
    const b = Lab.state.bench;
    const fc = 1 / (2 * Math.PI * b.R * b.C);
    $('rc-fc').textContent = fmt.eng(fc, 'Hz', 3);
    $('rc-tau').textContent = fmt.eng(b.R * b.C, 's', 3);
    $('noise-val').textContent = b.noise > 0 ? fmt.eng(b.noise, 'V', 2) + ' efficaci' : 'assente';

    [0, 1].forEach(i => {
      const on = b.probe[i] === 10;
      $('comp-' + i).disabled = !on;
      $('comp-' + i + '-val').textContent = on ? compText(b.comp[i]) : 'solo con la sonda ×10';
    });

    // schema della rete RC
    const lp = b.rcType === 'LP';
    $('sch-lp-series').style.display = lp ? '' : 'none';
    $('sch-lp-shunt').style.display = lp ? '' : 'none';
    $('sch-hp-series').style.display = lp ? 'none' : '';
    $('sch-hp-shunt').style.display = lp ? 'none' : '';
    const rTxt = 'R = ' + fmt.eng(b.R, 'Ω'), cTxt = 'C = ' + fmt.eng(b.C, 'F');
    $('sch-series-label').textContent = lp ? rTxt : cTxt;
    $('sch-shunt-label').textContent = lp ? cTxt : rTxt;
    const at = list => [0, 1].filter(i => list.includes(b.src[i])).map(i => 'CH' + (i + 1)).join(' ');
    $('sch-tag-a').textContent = at(['gen', 'rcin']);
    $('sch-tag-b').textContent = at(['rcout']);
  };
})(window.Lab = window.Lab || {});
