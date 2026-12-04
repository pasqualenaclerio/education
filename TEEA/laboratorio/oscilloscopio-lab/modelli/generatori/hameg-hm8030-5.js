/*
 * Modello di generatore: Hameg HM8030-5 — generatore di funzioni da 50 mHz a 5 MHz
 * (modulo del telaio HM8001, acceso dal tasto POWER rosso accanto all'alimentatore).
 *
 * Simulati: frequenza (manopola e tasti di gamma ← →), forma d'onda, ampiezza, due
 * attenuatori da −20 dB, offset ±5 V con il tasto ON, uscita TTL. Lo SWEEP è presente
 * sul pannello ma non ancora attivo.
 */
(function (Lab) {
  'use strict';

  const specs = {
    // gamme a decadi: con la manopola da ×0,1 a ×1 si copre da 50 mHz a 5 MHz
    ranges: [0.5, 5, 50, 500, 5e3, 50e3, 500e3, 5e6],
    dialMin: 0.1, dialMax: 1,
    digits: 4,                       // cifre del display
    vppMax: 20,                      // ampiezza massima a vuoto (Vpp)
    offsetMax: 5,                    // offset ±5 V
    offsetAttenuated: false,         // l'offset non passa dagli attenuatori
    bw: 25e6                         // banda dell'uscita: tempo di salita ≈ 15 ns
  };
  const SHAPES = ['sine', 'triangle', 'square'];

  const html = `
  <div class="hm hm8030">
    <div class="hm-head"><span>FUNCTION GENERATOR HM 8030-5</span><span class="hm-logo">HAMEG</span></div>
    <div class="hm8030__grid">
      <div class="hm8030__disp">
        <div class="hm-vfd" data-m="display" role="button" tabindex="0" title="Clic per scrivere la frequenza (es. 1,5k)">
          <div data-m="seg"></div>
          <div class="hm-vfd__units"><div data-m="u-hz"></div><div data-m="u-khz"></div><div data-m="u-mhz"></div></div>
          <input class="display__edit" data-m="edit" type="text" inputmode="decimal" aria-label="Frequenza in hertz (puoi usare k e M)" hidden>
        </div>
      </div>
      <div class="hm8030__offset"><div data-m="offset"></div><span class="hm-scale"><span>−5V</span><span>+5V</span></span></div>
      <div class="hm8030__on"><span class="hm-lbl">ON</span><div data-m="offon"></div></div>
      <div class="hm8030__ampl"><div data-m="ampl"></div><span class="hm-scale"><span>min.</span><span>max.</span></span></div>

      <div class="hm8030__sweep"><div data-m="sweep-leds"></div><div data-m="sweep"></div><span class="hm-lbl">SWEEP</span></div>
      <div class="hm8030__freq hm-frame"><span class="hm-frame__t">FREQUENCY</span><div data-m="dial"></div>
        <span class="hm-frame__l">50 mHz</span><span class="hm-frame__r">5 MHz</span>
        <div class="hm8030__range"><div data-m="rdn"></div><span class="hm-lbl">◂ ▸</span><div data-m="rup"></div></div>
      </div>
      <div class="hm8030__func"><span class="hm-lbl">FUNCTION</span><div data-m="func-leds"></div><div data-m="func"></div></div>
      <div class="hm8030__att"><span class="hm-lbl">AMPLITUDE</span><div class="hm8030__attb"><div data-m="att1"></div><div data-m="att2"></div></div></div>

      <div class="hm8030__trig"><div class="bnc bnc--hm bnc--s" title="Uscita TTL sincronizzata"><span class="bnc__ring"></span></div><span class="hm-lbl">TRIG.<br>OUTP.<br>(TTL)</span></div>
      <div class="hm8030__out"><span class="hm-lbl">50Ω OUTP.<br><small>max. 20Vpp</small></span><div class="bnc bnc--hm" title="Uscita principale 50 Ω"><span class="bnc__ring"></span></div></div>
    </div>
  </div>`;

  const help = `<p><strong>Hameg HM8030-5.</strong> La frequenza va da 50 mHz a 5 MHz: i tasti ◂ ▸ scelgono la decade, la manopola FREQUENCY regola entro la decade e il display mostra il valore (puoi anche fare clic sul display e scriverla, per esempio 1,5k). FUNCTION cambia forma d’onda: sinusoide, triangolo, quadra. AMPLITUDE arriva a 20 Vpp a vuoto; i due tasti −20 dB dividono per 10 ciascuno (insieme per 100). OFFSET aggiunge da −5 V a +5 V quando il tasto ON è premuto. Il modulo è acceso dal tasto POWER rosso del telaio, a destra dell’alimentatore. Lo SWEEP non è ancora simulato.</p>`;

  function build(root) {
    const U = Lab.ui, fmt = Lab.fmt, ctl = Lab.controls, G = Lab.Generator, $ = n => ctl.slot(root, n);
    const g = () => Lab.state.gen;
    const on = () => Lab.rackOn();
    const btn = (slot, o) => ctl.panelButton($(slot), o);

    const seg = new U.SevenSeg($('seg'), specs.digits);
    const units = {
      1: new U.Led($('u-hz'), { label: 'Hz', color: 'green', cls: 'hm-unit' }),
      1e3: new U.Led($('u-khz'), { label: 'kHz', color: 'green', cls: 'hm-unit' }),
      1e6: new U.Led($('u-mhz'), { label: 'MHz', color: 'green', cls: 'hm-unit' })
    };
    ctl.freqEntry($('display'), $('edit'));

    new U.Knob($('offset'), {
      label: 'OFFSET', path: 'gen.offset', min: -specs.offsetMax, max: specs.offsetMax, snap: 0, cap: 'blue', aux: true,
      format: v => fmt.signed(v, 3) + ' V', title: 'Tensione continua aggiunta al segnale (attiva con il tasto ON)'
    });
    btn('offon', { label: '', path: 'gen.offsetOn', aria: 'OFFSET ON', title: 'Attiva l’offset' });
    new U.Knob($('ampl'), {
      label: 'AMPLITUDE', path: 'gen.vpp', min: 0, max: specs.vppMax, cap: 'blue', aux: true,
      format: v => fmt.num(v, 3) + ' Vpp', title: 'Ampiezza picco-picco a vuoto, prima degli attenuatori'
    });

    U.ledList($('sweep-leds'), { color: 'green', cls: 'ledlist--hm ledlist--bar', items: ['START', 'STOP', 'TIME'].map(l => ({ label: l, on: () => false })) });
    btn('sweep', { label: '', onPress: ctl.notSimulated('SWEEP'), aria: 'SWEEP' });

    new U.Knob($('dial'), {
      label: '', path: 'gen.dial', min: specs.dialMin, max: specs.dialMax, log: true, size: 'l', cap: 'hameg', aux: true,
      aria: 'FREQUENCY', format: ctl.freqKnob.format, enter: ctl.freqKnob.enter, title: 'Frequenza entro la decade scelta con ◂ ▸'
    });
    const R = specs.ranges.length - 1;
    btn('rdn', { sym: '◂', aria: 'Decade inferiore', onPress: () => { g().range = Math.max(0, g().range - 1); return 'gen.range'; } });
    btn('rup', { sym: '▸', aria: 'Decade superiore', onPress: () => { g().range = Math.min(R, g().range + 1); return 'gen.range'; } });

    const ICON = ctl.ICON;
    U.ledList($('func-leds'), { color: 'green', cls: 'ledlist--hm ledlist--row', items: [
      { label: ICON.sine, on: () => on() && g().shape === 'sine', title: 'Sinusoide' },
      { label: ICON.triangle, on: () => on() && g().shape === 'triangle', title: 'Triangolo' },
      { label: ICON.square, on: () => on() && g().shape === 'square', title: 'Quadra' }
    ] });
    btn('func', {
      sym: '➔', aria: 'FUNCTION', title: 'Forma d’onda successiva',
      onPress: () => { g().shape = SHAPES[(SHAPES.indexOf(g().shape) + 1) % SHAPES.length]; return 'gen.shape'; }
    });
    btn('att1', { label: '−20dB', path: 'gen.att20', title: 'Attenuatore: divide per 10' });
    btn('att2', { label: '−20dB', path: 'gen.att20b', title: 'Attenuatore: divide per 10' });

    return {
      refresh() {
        const f = G.frequency(g()), d = G.display(f, specs.digits), lit = on();
        seg.show(lit ? d.text : '');
        for (const u in units) units[u].set(lit && +u === d.unit);
        $('display').setAttribute('aria-label', 'Frequenza ' + fmt.eng(f, 'Hz', 5) + '. Premi per scriverla');
      }
    };
  }

  function normalize(s) {
    const gs = s.gen;
    gs.on = true;              // nessun tasto OUTPUT: l'uscita è sempre attiva a modulo acceso
    gs.symOn = false; gs.inv = false; gs.att40 = false;
    if (SHAPES.indexOf(gs.shape) < 0) gs.shape = 'sine';
    gs.offset = Math.max(-specs.offsetMax, Math.min(specs.offsetMax, gs.offset));
  }

  Lab.models.add('gen', {
    id: 'hameg-hm8030-5',
    nome: 'Hameg HM8030-5 – 50 mHz … 5 MHz',
    rack: true,
    specs, html, help, build, normalize
  });
})(window.Lab = window.Lab || {});
