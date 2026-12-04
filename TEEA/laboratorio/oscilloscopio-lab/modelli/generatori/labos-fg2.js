/*
 * Modello di generatore: LABOS FG-2 — generatore di funzioni da 0,1 Hz a 2 MHz
 * (pannello della prima versione). Stessa struttura dei file degli oscilloscopi.
 */
(function (Lab) {
  'use strict';

  const specs = {
    ranges: [1, 10, 100, 1e3, 1e4, 1e5, 1e6],   // gamme (Hz): frequenza = gamma × manopola
    dialMin: 0.1, dialMax: 2,                    // la manopola FREQUENCY va da ×0,1 a ×2
    digits: 5,                                   // cifre del display
    vppMax: 20,                                  // ampiezza massima a vuoto (Vpp)
    offsetMax: 10,                               // offset massimo (V)
    bw: 15e6                                     // banda dell'uscita: tempo di salita ≈ 23 ns
  };

  const html = `
  <div class="gen">
    <div class="nameplate">
      <span class="brand">LABOS FG-2</span>
      <span>FUNCTION GENERATOR 0,1 Hz – 2 MHz</span>
    </div>
    <div class="gen__top">
      <div class="display" data-m="display" role="button" tabindex="0" title="Clic per scrivere la frequenza (es. 1,5k)">
        <div data-m="seg"></div>
        <div class="display__units"><div data-m="u-hz"></div><div data-m="u-khz"></div><div data-m="u-mhz"></div></div>
        <input class="display__edit" data-m="edit" type="text" inputmode="decimal" aria-label="Frequenza in hertz (puoi usare k e M)" hidden>
      </div>
      <div data-m="range"></div>
    </div>
    <div class="gen__grid">
      <div class="sect">
        <h3 class="sect__title">FREQUENCY</h3>
        <div class="gen__col"><div data-m="dial"></div></div>
      </div>
      <div class="sect">
        <h3 class="sect__title">FUNCTION</h3>
        <div class="gen__col">
          <div data-m="shape"></div>
          <div class="gen__pair"><div data-m="sym"></div><div data-m="symon"></div></div>
        </div>
      </div>
      <div class="sect sect--out">
        <h3 class="sect__title">OUTPUT</h3>
        <div class="gen__out">
          <div data-m="ampl"></div>
          <div class="gen__btns"><div data-m="att20"></div><div data-m="att40"></div></div>
          <div class="gen__pair"><div data-m="offset"></div><div data-m="offon"></div></div>
          <div class="gen__btns"><div data-m="ginv"></div><div data-m="out"></div></div>
          <div class="gen__terms">
            <div class="bnc" title="Uscita principale"><span class="bnc__ring"></span><span class="bnc__label">OUTPUT 50 Ω</span></div>
            <div class="bnc bnc--s" title="Uscita TTL sincronizzata"><span class="bnc__ring"></span><span class="bnc__label">TTL</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const help = `<p>La frequenza è il prodotto della gamma (RANGE) per il valore della manopola FREQUENCY, da ×0,1 a ×2; puoi anche fare clic sul display e scriverla (per esempio 1,5k o 2M). FUNCTION sceglie sinusoide, quadra o triangolare. Con SYM attivo la manopola SYM/DUTY cambia il duty cycle della quadra o trasforma la triangolare in una rampa. AMPLITUDE arriva a 20 Vpp a vuoto; −20 dB e −40 dB dividono l’uscita per 10 e per 100. Con OFFSET attivo si aggiunge una tensione continua; OUTPUT abilita l’uscita.</p>`;

  function build(root) {
    const U = Lab.ui, fmt = Lab.fmt, ctl = Lab.controls, G = Lab.Generator, $ = n => ctl.slot(root, n);
    const leds = {};
    const seg = new U.SevenSeg($('seg'), specs.digits);
    leds.hz = new U.Led($('u-hz'), { label: 'Hz', color: 'red' });
    leds.khz = new U.Led($('u-khz'), { label: 'kHz', color: 'red' });
    leds.mhz = new U.Led($('u-mhz'), { label: 'MHz', color: 'red' });
    U.group($('range'), {
      title: 'RANGE', path: 'gen.range', led: 'red', cls: 'grp--range', aria: 'Gamma di frequenza',
      options: specs.ranges.map((r, i) => ({ value: i, label: fmt.eng(r, '').trim().replace(' ', ''), aria: 'Gamma ' + fmt.eng(r, 'Hz') }))
    });
    new U.Knob($('dial'), {
      label: '×0,1 … ×2', path: 'gen.dial', min: specs.dialMin, max: specs.dialMax, log: true, size: 'l', cap: 'alu',
      format: ctl.freqKnob.format, enter: ctl.freqKnob.enter, aux: true, title: 'Frequenza = gamma × valore della manopola'
    });
    U.group($('shape'), {
      path: 'gen.shape', led: 'red', aria: 'Forma d’onda',
      options: [
        { value: 'sine', html: ctl.ICON.sine, aria: 'Sinusoidale', title: 'Sinusoidale' },
        { value: 'square', html: ctl.ICON.square, aria: 'Quadra', title: 'Quadra' },
        { value: 'triangle', html: ctl.ICON.triangle, aria: 'Triangolare', title: 'Triangolare' }
      ]
    });
    new U.Knob($('sym'), {
      label: 'SYM / DUTY', path: 'gen.sym', min: 10, max: 90, snap: 50, cap: 'alu', aux: true,
      format: v => Math.round(v) + '%', title: 'Duty cycle della quadra o simmetria della triangolare'
    });
    new U.Button($('symon'), { label: 'SYM', path: 'gen.symOn', led: 'red', title: 'Attiva la regolazione SYM / DUTY' });
    new U.Knob($('ampl'), {
      label: 'AMPLITUDE', path: 'gen.vpp', min: 0, max: specs.vppMax, size: 'l', cap: 'alu', aux: true,
      format: v => fmt.num(v, 3) + ' Vpp', title: 'Ampiezza picco-picco a vuoto, prima dell’attenuatore'
    });
    new U.Button($('att20'), { label: '−20 dB', path: 'gen.att20', led: 'red', title: 'Attenuatore: divide per 10' });
    new U.Button($('att40'), { label: '−40 dB', path: 'gen.att40', led: 'red', title: 'Attenuatore: divide per 100' });
    new U.Knob($('offset'), {
      label: 'DC OFFSET', path: 'gen.offset', min: -specs.offsetMax, max: specs.offsetMax, snap: 0, cap: 'alu', aux: true,
      format: v => fmt.signed(v, 3) + ' V', title: 'Componente continua aggiunta al segnale'
    });
    new U.Button($('offon'), { label: 'OFFSET', path: 'gen.offsetOn', led: 'red', title: 'Attiva la regolazione DC OFFSET' });
    new U.Button($('ginv'), { label: 'INV', path: 'gen.inv', led: 'red', title: 'Inverte il segnale' });
    new U.Button($('out'), { label: 'OUTPUT', path: 'gen.on', led: 'green', title: 'Abilita l’uscita' });
    ctl.freqEntry($('display'), $('edit'));

    return {
      refresh() {
        const f = G.frequency(Lab.state.gen), d = G.display(f, specs.digits);
        seg.show(d.text);
        leds.hz.set(d.unit === 1);
        leds.khz.set(d.unit === 1e3);
        leds.mhz.set(d.unit === 1e6);
        $('display').setAttribute('aria-label', 'Frequenza ' + fmt.eng(f, 'Hz', 5) + '. Premi per scriverla');
      }
    };
  }

  function normalize(s) {
    s.gen.att20b = false;            // questo modello ha −20 dB e −40 dB
  }

  Lab.models.add('gen', {
    id: 'labos-fg2',
    nome: 'LABOS FG-2 – 0,1 Hz … 2 MHz',
    specs, html, help, build, normalize
  });
})(window.Lab = window.Lab || {});
