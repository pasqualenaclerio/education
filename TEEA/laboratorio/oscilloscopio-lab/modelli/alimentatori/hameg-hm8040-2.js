/*
 * Modello di alimentatore: Hameg HM8040-2 — alimentatore triplo (modulo del telaio HM8001).
 *   uscite A e B: 0…20 V, 0,5 A, regolate con COARSE + FINE; spia I max in limitazione
 *   uscita fissa: 4,5…5,5 V, 1 A, regolata a cacciavite
 *   due display (A e B) che mostrano tensione o corrente con il tasto V/mA
 *   OUTPUT ON abilita le tre uscite; il tasto POWER rosso a destra accende il telaio
 *   (alimentatore e generatore Hameg)
 * Finché sul banco non ci sono circuiti, le uscite non erogano corrente (0 mA).
 */
(function (Lab) {
  'use strict';

  const specs = {
    vmax: 20,          // tensione massima delle uscite A e B (V)
    imax: 0.5,         // corrente massima delle uscite A e B (A)
    fixedMin: 4.5, fixedMax: 5.5, fixedImax: 1,
    ripple: 0.002      // residuo di alternata a 100 Hz (V di picco)
  };

  const html = `
  <div class="hm hm8040">
    <div class="hm8040__body">
      <div class="hm-head"><span>TRIPLE POWER SUPPLY HM8040-2</span><span class="hm-logo">HAMEG</span></div>
      <div class="hm8040__disp">
        <div class="hm8040__sel"><span class="hm-lbl">A</span><div data-m="selA"></div><span class="hm-vma">V<br>mA</span></div>
        <div class="hm-vfd hm-vfd--psu">
          <div data-m="segA"></div>
          <div data-m="outled"></div>
          <div data-m="segB"></div>
        </div>
        <div class="hm8040__sel"><span class="hm-lbl">B</span><div data-m="selB"></div><span class="hm-vma">V<br>mA</span></div>
      </div>
      <div class="hm8040__knobs">
        <div data-m="coarseA"></div>
        <div class="hm8040__imax"><span class="hm-lbl">I<br>max.</span><div data-m="imaxA"></div></div>
        <div data-m="fineA"></div>
        <div class="hm8040__out"><span class="hm-lbl">OUTPUT ON</span><div data-m="out"></div></div>
        <div data-m="fineB"></div>
        <div class="hm8040__imax"><span class="hm-lbl">I<br>max.</span><div data-m="imaxB"></div></div>
        <div data-m="coarseB"></div>
      </div>
      <div class="hm8040__jacks">
        <div class="hm-outbox"><span class="hm-lbl">0-20V</span>
          <div class="hm-jacks"><span class="hm-post hm-post--blue" title="Uscita A, polo negativo"></span><span class="hm-post hm-post--red" title="Uscita A, polo positivo"></span></div>
          <span class="hm-lbl">0.5A</span></div>
        <div class="hm-outbox"><span class="hm-lbl">4.5V <span data-m="fixed"></span> 5.5V</span>
          <div class="hm-jacks"><span class="hm-post hm-post--black" title="Uscita fissa, polo negativo"></span><span class="hm-post hm-post--red" title="Uscita fissa, polo positivo"></span></div>
          <span class="hm-lbl">1A</span></div>
        <div class="hm-outbox"><span class="hm-lbl">0-20V</span>
          <div class="hm-jacks"><span class="hm-post hm-post--blue" title="Uscita B, polo negativo"></span><span class="hm-post hm-post--red" title="Uscita B, polo positivo"></span></div>
          <span class="hm-lbl">0.5A</span></div>
      </div>
    </div>
    <div class="hm-rack"><div data-m="power"></div><span class="hm-rack__lbl">POWER</span></div>
  </div>`;

  const help = `<p><strong>Hameg HM8040-2.</strong> Le uscite A e B vanno da 0 a 20 V: COARSE regola la tensione a grandi passi, FINE la ritocca di ±0,5 V. Il tasto accanto a ogni display sceglie se mostrare la tensione (V) o la corrente (mA); la spia I max si accende quando l’uscita arriva al limite di 0,5 A. L’uscita fissa da 5 V si regola a cacciavite tra 4,5 e 5,5 V. OUTPUT ON abilita le uscite. Il tasto rosso POWER, a destra, accende il telaio con alimentatore e generatore. Per misurare una tensione dell’alimentatore all’oscilloscopio, collega un canale a «Alimentatore – uscita A» nel pannello Collegamenti e usa l’accoppiamento DC.</p>`;

  function build(root) {
    const U = Lab.ui, fmt = Lab.fmt, ctl = Lab.controls, P = Lab.PSU, $ = n => ctl.slot(root, n);
    const ps = () => Lab.state.psu;
    const on = () => Lab.rackOn();
    const btn = (slot, o) => ctl.panelButton($(slot), o);

    const seg = [new U.SevenSeg($('segA'), 3), new U.SevenSeg($('segB'), 3)];
    const imax = [0, 1].map(i => new U.Led($('imax' + 'AB'[i]), { color: 'red', on: () => on() && P.limited(ps(), i), title: 'Limitazione di corrente' }));
    new U.Led($('outled'), { color: 'green', cls: 'hm-outled', on: () => on() && ps().out, title: 'Uscite abilitate' });

    [0, 1].forEach(i => {
      const L = 'AB'[i];
      btn('sel' + L, {
        label: '', aria: 'Display ' + L + ': volt o milliampere', isOn: () => ps().ch[i].show === 'mA',
        title: 'Il display ' + L + ' mostra la tensione (V) o la corrente (mA)',
        onPress: () => { const c = ps().ch[i]; c.show = c.show === 'V' ? 'mA' : 'V'; return 'psu.ch.' + i + '.show'; }
      });
      new U.Knob($('coarse' + L), {
        label: 'COARSE', path: `psu.ch.${i}.coarse`, min: 0, max: specs.vmax, cap: 'hameg', aux: true,
        format: v => fmt.num(v, 3) + ' V', title: 'Tensione dell’uscita ' + L + ' (regolazione grossa)'
      });
      new U.Knob($('fine' + L), {
        label: 'FINE', path: `psu.ch.${i}.fine`, min: -0.5, max: 0.5, snap: 0, cap: 'hameg', size: 's', aux: true,
        format: v => fmt.signed(v, 2) + ' V', title: 'Ritocco fine della tensione dell’uscita ' + L
      });
    });
    /* Con «Scrivi i valori» attivo si può scrivere la tensione direttamente sul display */
    [0, 1].forEach(i => {
      const L = 'AB'[i], d = $('seg' + L);
      d.title = 'Con «Scrivi i valori» attivo: clic per scrivere la tensione dell’uscita ' + L;
      ctl.inlineEntry(d, {
        label: 'Tensione dell’uscita ' + L + ' in volt',
        text: () => fmt.num(P.setV(ps(), i), 3) + ' V',
        apply: txt => {
          if (ps().ch[i].show === 'mA') { ctl.toast('La corrente dipende dal circuito: scrivi la tensione (tasto V/mA su V).'); return false; }
          const v = fmt.parseQty(txt);
          if (!isFinite(v) || v < 0) return false;
          const c = ps().ch[i];
          c.coarse = Math.min(specs.vmax, v); c.fine = 0;
          Lab.ui.emit('psu.ch.' + i + '.coarse');
          return true;
        }
      });
    });
    btn('out', { label: '', path: 'psu.out', aria: 'OUTPUT ON', title: 'Abilita le uscite' });
    new U.Knob($('fixed'), {
      label: '', path: 'psu.fixed', min: specs.fixedMin, max: specs.fixedMax, snap: 5, size: 's', cap: 'trim', aux: true,
      aria: 'Uscita fissa', format: v => fmt.num(v, 3) + ' V', title: 'Uscita fissa: regolazione a cacciavite da 4,5 a 5,5 V'
    });
    new U.Button($('power'), { label: '', path: 'rack.power', cls: 'pb--hm pb--power', aria: 'POWER del telaio', title: 'POWER: accende alimentatore e generatore' });

    return {
      refresh() {
        const s = ps();
        [0, 1].forEach(i => {
          if (!on()) { seg[i].show(''); return; }
          if (s.ch[i].show === 'V') seg[i].show(P.setV(s, i).toFixed(1).padStart(4, '0'));
          else seg[i].show(String(Math.round(1000 * P.current(s, 'AB'[i]))).padStart(3, '0'));
        });
      }
    };
  }

  function normalize(s) {
    const p = s.psu;
    p.fixed = Math.max(specs.fixedMin, Math.min(specs.fixedMax, p.fixed));
    p.ch.forEach(c => { c.coarse = Math.max(0, Math.min(specs.vmax, c.coarse)); });
  }

  Lab.models.add('psu', {
    id: 'hameg-hm8040-2',
    nome: 'Hameg HM8040-2 – triplo 2 × 0…20 V + 5 V',
    rack: true,
    specs, html, help, build, normalize
  });
})(window.Lab = window.Lab || {});
