/*
 * controls.js — Funzioni comuni ai pannelli dei modelli (cartella modelli/):
 * formati dei valori, icone delle forme d'onda, inserimento della frequenza dal display,
 * aggiornamento di spie e display di tutti gli strumenti.
 */
(function (Lab) {
  'use strict';
  const U = Lab.ui, fmt = Lab.fmt, G = Lab.Generator;
  const ctl = Lab.controls = {};

  /* Formati usati sotto le manopole */
  ctl.pct = v => Math.round(v * 100) + '%';
  ctl.divs = v => fmt.signed(v, 2) + ' div';
  ctl.cal = v => (v > 0.002 ? 'UNCAL' : 'CAL');

  /* Lettura dei valori scritti da tastiera per le manopole con scale particolari */
  ctl.parseRot = t => Lab.fmt.parseQty(t) / 3;                       // gradi → corsa (±3°)
  ctl.parseHoldoff = t => {                                            // "MIN" o "×n" → 0…1
    if (/min/i.test(t)) return 0;
    const n = Lab.fmt.parseQty(t.replace(/^\s*HO\s*/i, ''));
    return isFinite(n) ? (n - 1) / 9 : NaN;
  };
  ctl.parseVar = t => (/^\s*(var\s*)?cal\s*$/i.test(t) ? 0 : Lab.fmt.parseQty(t.replace(/^\s*var\s*/i, '').replace(/uncal/i, '')) / 100);

  ctl.ICON = {
    sine: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 8 C4 -1 7 -1 10 8 C13 17 16 17 19 8"/></svg>',
    square: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 13 V3 H10 V13 H19 V3"/></svg>',
    triangle: '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 13 L5.5 3 L10 13 L14.5 3 L19 13"/></svg>'
  };

  /** Elemento del pannello con il segnaposto data-m="nome" (dentro root) */
  ctl.slot = (root, name) => {
    const e = root.querySelector('[data-m="' + name + '"]');
    if (!e) throw new Error('Segnaposto mancante nel pannello: data-m="' + name + '"');
    return e;
  };

  /**
   * Tasto "da pannello" (stile Hameg): la scritta è serigrafata sopra il tasto, sul tasto
   * c'è al massimo un simbolo (o.sym, ad es. ▲). Le altre opzioni sono quelle di U.Button.
   */
  ctl.panelButton = function (mount, o) {
    const text = o.html || o.label || '';
    const plain = text.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const b = new U.Button(mount, Object.assign({}, o, {
      cls: 'pb--hm' + (o.cls ? ' ' + o.cls : ''),
      noPress: !o.path && !o.isOn,
      label: o.sym || '', html: o.sym || '',
      aria: o.aria || plain || undefined
    }));
    if (text && !o.sym) b.btn.before(U.el('span', 'hm-btnlbl', o.html || o.label));
    if (o.sym && text) b.btn.title = b.btn.title || plain;
    return b;
  };

  /** Comando non ancora simulato: il clic mostra un avviso discreto */
  ctl.notSimulated = what => () => { ctl.toast(what + ': funzione non ancora simulata in questa versione.'); return null; };

  let toastTimer = null;
  ctl.toast = function (msg) {
    let t = document.getElementById('toast');
    if (!t) { t = U.el('div', 'toast'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
  };

  /** Clic sul display del generatore: si può scrivere la frequenza (es. 1,5k) */
  ctl.freqEntry = function (disp, input) {
    const open = () => {
      if (disp.classList.contains('is-edit')) return;
      disp.classList.add('is-edit');
      input.hidden = false;
      input.value = fmt.num(G.frequency(Lab.state.gen), 5);
      input.focus();
      input.select();
    };
    const close = apply => {
      if (!disp.classList.contains('is-edit')) return;
      if (apply) {
        const f = fmt.parse(input.value);
        if (isFinite(f) && f > 0) { G.setFrequency(Lab.state.gen, f); U.emit('gen.range'); }
      }
      disp.classList.remove('is-edit');
      input.hidden = true;
    };
    disp.addEventListener('click', e => { if (e.target !== input) open(); });
    disp.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === disp) { e.preventDefault(); open(); } });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); close(true); disp.focus(); }
      if (e.key === 'Escape') { e.preventDefault(); close(false); disp.focus(); }
    });
    input.addEventListener('blur', () => close(true));
  };

  /**
   * Con «Scrivi i valori» attivo, un clic su el apre un campo al suo posto.
   * o: { text() testo iniziale, apply(testo) → vero se valido, label }
   */
  ctl.inlineEntry = function (el, o) {
    let input = null;
    el.classList.add('entry-target');
    const open = () => {
      if (input || !document.body.classList.contains('kbd-entry')) return;
      input = U.el('input', 'knob__edit entry__edit');
      input.type = 'text';
      input.value = o.text();
      input.setAttribute('aria-label', o.label);
      el.after(input);
      el.hidden = true;
      input.focus();
      input.select();
      const close = apply => {
        if (!input) return;
        if (apply && input.value.trim() !== o.text().trim() && !o.apply(input.value)) {
          input.classList.add('is-bad');
          if (apply === 'enter') return;
        }
        const box = input;
        input = null;
        el.hidden = false;
        box.remove();
      };
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); close('enter'); }
        if (e.key === 'Escape') { e.preventDefault(); close(false); }
        e.stopPropagation();
      });
      input.addEventListener('input', () => input.classList.remove('is-bad'));
      input.addEventListener('blur', () => close('blur'));
    };
    el.addEventListener('click', open);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  };

  /** Manopola FREQUENCY: sotto mostra la frequenza; si può scrivere "1,5 kHz" (o "×0,3") */
  ctl.freqKnob = {
    format: () => Lab.fmt.eng(G.frequency(Lab.state.gen), 'Hz', 4),
    enter(txt) {
      const g = Lab.state.gen, sp = Lab.spec('gen');
      if (/^\s*[×x*]/i.test(txt)) {
        const d = Lab.fmt.parseQty(txt);
        if (!isFinite(d) || d <= 0) return false;
        g.dial = Math.max(sp.dialMin, Math.min(sp.dialMax, d));
        return true;
      }
      const f = Lab.fmt.parseQty(txt.replace(/hz/i, ''));
      if (!isFinite(f) || f <= 0) return false;
      G.setFrequency(g, f);
      return true;
    }
  };

  /* Aggiorna spie e display di tutti gli strumenti dopo ogni modifica */
  ctl.refresh = function () {
    const sc = Lab.state.scope, M = Lab.models;
    document.body.classList.toggle('scope-off', !sc.power);
    document.body.classList.toggle('rack-off', !Lab.rackOn());
    if (Lab.crt) {
      Lab.crt.setIllum(sc.illum, sc.power);
      const ro = M.active.scope.readout;
      Lab.crt.setReadout(sc.power && sc.readout && ro ? ro(Lab.state) : null);
    }
    for (const k of M.KINDS) if (M.inst[k] && M.inst[k].refresh) M.inst[k].refresh();
  };

  /* Spie che dipendono dal funzionamento (chiamata a ogni fotogramma) */
  ctl.tick = function (eng) {
    const M = Lab.models;
    for (const k of M.KINDS) if (M.inst[k] && M.inst[k].tick) M.inst[k].tick(eng);
  };
})(window.Lab = window.Lab || {});
