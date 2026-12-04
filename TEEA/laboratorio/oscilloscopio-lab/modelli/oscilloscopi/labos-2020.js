/*
 * Modello di oscilloscopio: LABOS 2020 — analogico a due canali, 20 MHz.
 * Strumento "generico" del laboratorio virtuale (pannello della prima versione).
 *
 * Struttura del file (uguale per tutti i modelli):
 *   specs  caratteristiche usate dalla simulazione
 *   html   pannello frontale; ogni comando ha un segnaposto data-m="nome"
 *   build  crea i comandi nei segnaposto e restituisce { refresh, tick }
 */
(function (Lab) {
  'use strict';
  const C = Lab.config;

  const specs = {
    vdiv: C.seq125(0.005, 5),      // VOLTS/DIV da 5 mV a 5 V
    tdiv: C.seq125(0.1e-6, 2),     // TIME/DIV da 0,1 µs a 2 s
    bw: 20e6,                      // banda passante (Hz)
    chop: 500e3,                   // frequenza di commutazione in CHOP (Hz)
    inputC: 25e-12,                // capacità d'ingresso (F)
    cal: { freqs: [1000], vpp: 0.5, bw: 3e6 }   // calibratore: quadra 0…0,5 V, 1 kHz
  };

  const html = `
  <div class="scope">
    <div class="nameplate">
      <span class="brand">LABOS 2020</span>
      <span>OSCILLOSCOPE 20 MHz</span>
    </div>
    <div class="scope__face">
      <div class="scope__left">
        <div class="bezel">
          <div class="crt">
            <canvas class="crt__grat" aria-hidden="true"></canvas>
            <canvas class="crt__trace" role="img" aria-label="Schermo dell’oscilloscopio"></canvas>
            <div class="crt__glass" aria-hidden="true"></div>
          </div>
        </div>
        <div class="display-ctl">
          <div data-m="power"></div>
          <div data-m="intens"></div>
          <div data-m="focus"></div>
          <div data-m="illum"></div>
          <div data-m="rot"></div>
          <div data-m="beam"></div>
          <div class="term" title="Uscita del calibratore: onda quadra da 0 a 0,5 V, 1 kHz. Collegala dal pannello Collegamenti.">
            <span class="term__pin"></span>
            <span class="term__label">CAL<br>0,5 V 1 kHz</span>
          </div>
        </div>
      </div>

      <div class="scope__right">
        <div class="sect">
          <h3 class="sect__title">VERTICAL</h3>
          <div class="vert">
            <div class="vert__ch">
              <span class="ch-title">CH 1</span>
              <div data-m="ch1-vdiv"></div>
              <div class="stack"><div data-m="ch1-var"></div><div data-m="ch1-uncal"></div></div>
              <div data-m="ch1-pos"></div>
              <div data-m="ch1-cpl"></div>
              <div class="bnc" title="Ingresso CH1 (asse X in modo X-Y)"><span class="bnc__ring"></span><span class="bnc__label">CH 1 (X)</span></div>
              <span></span>
            </div>
            <div class="vert__mode">
              <div data-m="vmode"></div>
              <div data-m="chop"></div>
              <div data-m="xy"></div>
            </div>
            <div class="vert__ch">
              <span class="ch-title">CH 2</span>
              <div data-m="ch2-vdiv"></div>
              <div class="stack"><div data-m="ch2-var"></div><div data-m="ch2-uncal"></div></div>
              <div data-m="ch2-pos"></div>
              <div data-m="ch2-cpl"></div>
              <div class="bnc" title="Ingresso CH2 (asse Y in modo X-Y)"><span class="bnc__ring"></span><span class="bnc__label">CH 2 (Y)</span></div>
              <div data-m="ch2-inv"></div>
            </div>
          </div>
        </div>

        <div class="row2">
          <div class="sect">
            <h3 class="sect__title">HORIZONTAL</h3>
            <div class="hor">
              <div data-m="tdiv"></div>
              <div class="stack"><div data-m="tvar"></div><div data-m="tuncal"></div></div>
              <div data-m="hpos"></div>
              <div data-m="mag"></div>
            </div>
          </div>
          <div class="sect">
            <h3 class="sect__title">TRIGGER</h3>
            <div class="trig">
              <div class="trig__knobs">
                <div data-m="level"></div>
                <div data-m="holdoff"></div>
              </div>
              <div class="trig__sel">
                <div data-m="tsrc"></div>
                <div data-m="tcpl"></div>
                <div class="trig__row"><div data-m="slope"></div><div data-m="tmode"></div></div>
              </div>
              <div class="trig__status">
                <div data-m="trigd"></div>
                <div data-m="ready"></div>
                <div data-m="reset"></div>
                <div class="bnc bnc--s" title="Ingresso di trigger esterno, collegato all’uscita TTL del generatore"><span class="bnc__ring"></span><span class="bnc__label">EXT</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const help = `
    <dl>
      <dt>POWER</dt><dd>Accende lo strumento; il tubo impiega un istante a scaldarsi.</dd>
      <dt>INTENS, FOCUS</dt><dd>Luminosità e messa a fuoco della traccia. Una luminosità troppo alta allarga la traccia.</dd>
      <dt>ILLUM</dt><dd>Illuminazione del reticolo di 10 × 8 divisioni. Le linee tratteggiate 0%, 10%, 90% e 100% servono a misurare il tempo di salita.</dd>
      <dt>TRACE ROT</dt><dd>Allinea la traccia orizzontale al reticolo.</dd>
      <dt>BEAM FIND</dt><dd>Finché è premuto riporta sullo schermo una traccia uscita dai bordi.</dd>
      <dt>VOLTS/DIV e VAR</dt><dd>Sensibilità del canale, da 5 mV a 5 V. Se VAR non è tutta a sinistra la misura non è calibrata e si accende UNCAL.</dd>
      <dt>POSITION</dt><dd>Sposta la traccia in verticale.</dd>
      <dt>AC / GND / DC</dt><dd>In DC passa tutto il segnale, in AC viene tolta la componente continua, in GND l’ingresso è scollegato e la traccia mostra lo zero.</dd>
      <dt>MODE</dt><dd>CH 1 o CH 2 da soli, DUAL per entrambi, ADD per la somma (con INV sul CH2 diventa CH1 − CH2).</dd>
      <dt>ALT/CHOP</dt><dd>In doppia traccia: ALT disegna i canali in scansioni alternate, CHOP li alterna a 500 kHz durante la stessa scansione.</dd>
      <dt>X-Y</dt><dd>Il CH1 sposta il punto in orizzontale, il CH2 in verticale: si ottengono ellissi e figure di Lissajous.</dd>
      <dt>TIME/DIV, VAR, POSITION</dt><dd>Durata di ogni divisione (da 0,1 µs a 2 s) e posizione della traccia. ×10 MAG ingrandisce dieci volte attorno al centro.</dd>
      <dt>LEVEL e SLOPE</dt><dd>La scansione parte quando il segnale attraversa il livello scelto sul fronte di salita (+) o di discesa (−).</dd>
      <dt>SOURCE</dt><dd>CH 1, CH 2, la rete elettrica a 50 Hz (LINE) o l’uscita TTL del generatore (EXT).</dd>
      <dt>COUPLING</dt><dd>AC confronta il livello con il valor medio, DC con lo zero; HF REJ ignora il disturbo, LF REJ le variazioni lente.</dd>
      <dt>AUTO, NORM, SINGLE</dt><dd>AUTO disegna sempre una traccia, NORM solo quando c’è il trigger, SINGLE una sola scansione dopo RESET (la spia READY indica l’attesa).</dd>
      <dt>HOLDOFF</dt><dd>Allunga l’attesa dopo ogni scansione: serve a stabilizzare segnali complessi.</dd>
    </dl>`;

  function build(root) {
    const U = Lab.ui, fmt = Lab.fmt, ctl = Lab.controls, $ = n => ctl.slot(root, n);
    const leds = {};

    /* ---- Comandi dello schermo ---- */
    new U.Button($('power'), { label: 'POWER', path: 'scope.power', led: 'green', title: 'Accende e spegne l’oscilloscopio' });
    new U.Knob($('intens'), { label: 'INTENS', path: 'scope.intensity', size: 's', format: ctl.pct, aux: true, title: 'Luminosità della traccia' });
    new U.Knob($('focus'), { label: 'FOCUS', path: 'scope.focus', size: 's', format: ctl.pct, aux: true, title: 'Messa a fuoco: la traccia è più sottile al centro della corsa' });
    new U.Knob($('illum'), { label: 'ILLUM', path: 'scope.illum', size: 's', format: ctl.pct, aux: true, title: 'Illuminazione del reticolo' });
    new U.Knob($('rot'), {
      label: 'TRACE\nROT', path: 'scope.rotation', min: -1, max: 1, snap: 0, size: 's', cap: 'trim', aux: true,
      format: v => fmt.signed(v * 3, 2) + '°', parse: ctl.parseRot, title: 'Rotazione della traccia (regolazione a cacciavite)'
    });
    new U.Button($('beam'), { label: 'BEAM\nFIND', path: 'scope.beamFind', momentary: true, title: 'Tieni premuto per ritrovare una traccia uscita dallo schermo' });

    /* ---- Sezione verticale ---- */
    [0, 1].forEach(i => {
      const n = i + 1;
      new U.Knob($(`ch${n}-vdiv`), {
        label: 'VOLTS/DIV', path: `scope.ch.${i}.vdiv`, list: specs.vdiv, reverse: true, size: 'l',
        format: v => fmt.eng(v, 'V'), title: `Sensibilità del CH${n}: in senso orario meno volt per divisione`
      });
      new U.Knob($(`ch${n}-var`), {
        label: 'VAR', path: `scope.ch.${i}.vvar`, size: 's', cap: 'red', format: ctl.cal, parse: ctl.parseVar,
        title: 'Regolazione fine non calibrata (tutta a sinistra = CAL)'
      });
      leds['uncal' + n] = new U.Led($(`ch${n}-uncal`), { label: 'UNCAL', color: 'red', title: 'Sensibilità non calibrata' });
      new U.Knob($(`ch${n}-pos`), {
        label: 'POSITION', path: `scope.ch.${i}.pos`, min: -6, max: 6, snap: 0, format: ctl.divs, aux: true,
        title: `Posizione verticale della traccia del CH${n}`
      });
      new U.Lever($(`ch${n}-cpl`), {
        path: `scope.ch.${i}.coupling`, aria: `Accoppiamento CH${n}`,
        options: [{ value: 'AC', label: 'AC' }, { value: 'GND', label: 'GND' }, { value: 'DC', label: 'DC' }]
      });
    });
    new U.Button($('ch2-inv'), { label: 'INV', path: 'scope.ch.1.inv', led: 'amber', title: 'Inverte il CH2 (con ADD si ottiene CH1 − CH2)' });

    U.group($('vmode'), {
      title: 'MODE', path: 'scope.vmode', led: 'amber', cls: 'grp--col', aria: 'Modo verticale',
      options: [
        { value: 'CH1', label: 'CH 1' }, { value: 'CH2', label: 'CH 2' },
        { value: 'DUAL', label: 'DUAL', title: 'Doppia traccia' }, { value: 'ADD', label: 'ADD', title: 'Somma dei due canali' }
      ]
    });
    new U.Button($('chop'), {
      label: 'ALT/CHOP', path: 'scope.dual', values: ['ALT', 'CHOP'], led: 'amber',
      caption: () => Lab.state.scope.dual, title: 'Doppia traccia: scansioni alternate (ALT) o commutazione veloce (CHOP)'
    });
    new U.Button($('xy'), { label: 'X-Y', path: 'scope.xy', led: 'amber', title: 'CH1 deflette in orizzontale, CH2 in verticale' });

    /* ---- Sezione orizzontale ---- */
    new U.Knob($('tdiv'), {
      label: 'TIME/DIV', path: 'scope.tdiv', list: specs.tdiv, reverse: true, size: 'l',
      format: v => fmt.eng(v, 's'), title: 'Base dei tempi: in senso orario meno tempo per divisione'
    });
    new U.Knob($('tvar'), { label: 'VAR', path: 'scope.tvar', size: 's', cap: 'red', format: ctl.cal, parse: ctl.parseVar, title: 'Regolazione fine non calibrata della base dei tempi' });
    leds.uncalT = new U.Led($('tuncal'), { label: 'UNCAL', color: 'red' });
    new U.Knob($('hpos'), { label: 'POSITION', path: 'scope.hpos', min: -5, max: 5, snap: 0, format: ctl.divs, aux: true, title: 'Posizione orizzontale' });
    new U.Button($('mag'), { label: '×10 MAG', path: 'scope.mag', led: 'amber', title: 'Espande dieci volte la traccia attorno al centro dello schermo' });

    /* ---- Trigger ---- */
    new U.Knob($('level'), {
      label: 'LEVEL', path: 'scope.trig.level', min: -5, max: 5, snap: 0, aux: true,
      format: v => (Lab.state.scope.trig.source === 'EXT' ? fmt.signed(v, 2) + ' V' : ctl.divs(v)),
      title: 'Livello di trigger'
    });
    new U.Knob($('holdoff'), {
      label: 'HOLDOFF', path: 'scope.trig.holdoff', size: 's', aux: true,
      format: v => (v < 0.005 ? 'MIN' : '×' + fmt.num(1 + 9 * v, 2)), parse: ctl.parseHoldoff, title: 'Tempo di attesa dopo ogni scansione'
    });
    U.group($('tsrc'), {
      title: 'SOURCE', path: 'scope.trig.source', led: 'green', aria: 'Sorgente di trigger',
      options: [
        { value: 'CH1', label: 'CH 1' }, { value: 'CH2', label: 'CH 2' },
        { value: 'LINE', label: 'LINE', title: 'Rete elettrica a 50 Hz' }, { value: 'EXT', label: 'EXT', title: 'Ingresso esterno, collegato all’uscita TTL del generatore' }
      ]
    });
    U.group($('tcpl'), {
      title: 'COUPLING', path: 'scope.trig.coupling', led: 'green', aria: 'Accoppiamento del trigger',
      options: [
        { value: 'AC', label: 'AC' }, { value: 'DC', label: 'DC' },
        { value: 'HFR', label: 'HF REJ', title: 'Reiezione delle alte frequenze (ignora il disturbo)' },
        { value: 'LFR', label: 'LF REJ', title: 'Reiezione delle basse frequenze' }
      ]
    });
    U.group($('slope'), {
      title: 'SLOPE', path: 'scope.trig.slope', led: 'green', aria: 'Pendenza',
      options: [
        { value: '+', label: '+', aria: 'Fronte di salita', title: 'Fronte di salita' },
        { value: '-', label: '−', aria: 'Fronte di discesa', title: 'Fronte di discesa' }
      ]
    });
    U.group($('tmode'), {
      title: 'MODE', path: 'scope.trig.mode', led: 'green', aria: 'Modo di trigger',
      options: [
        { value: 'AUTO', label: 'AUTO', title: 'Senza trigger la scansione parte comunque' },
        { value: 'NORM', label: 'NORM', title: 'La scansione parte solo con il trigger' },
        { value: 'SINGLE', label: 'SINGLE', title: 'Una sola scansione dopo RESET' }
      ]
    });
    new U.Button($('reset'), {
      label: 'RESET', onPress: () => { Lab.engine.arm(); }, disabled: () => Lab.state.scope.trig.mode !== 'SINGLE',
      title: 'Prepara una scansione singola'
    });
    leds.trigd = new U.Led($('trigd'), { label: 'TRIG’D', color: 'green', title: 'La scansione è comandata dal trigger' });
    leds.ready = new U.Led($('ready'), { label: 'READY', color: 'amber', title: 'Scansione singola in attesa del trigger' });

    return {
      refresh() {
        const sc = Lab.state.scope, pw = sc.power;
        leds.uncal1.set(pw && sc.ch[0].vvar > 0.002);
        leds.uncal2.set(pw && sc.ch[1].vvar > 0.002);
        leds.uncalT.set(pw && sc.tvar > 0.002);
      },
      tick(eng) {
        const pw = Lab.state.scope.power;
        leds.trigd.set(pw && eng.trigd());
        leds.ready.set(pw && eng.ready());
      }
    };
  }

  /* Adatta le regolazioni a questo modello (si chiama quando lo si sceglie) */
  function normalize(s) {
    const sc = s.scope;
    sc.ch.forEach(c => {
      if (c.gd) { c.coupling = 'GND'; c.gd = false; }   // il tasto GD diventa la posizione GND della levetta
    });
    sc.varEdit = [false, false];
    sc.tvarEdit = false;
    if (sc.trig.coupling === 'TVL' || sc.trig.coupling === 'TVF') sc.trig.coupling = 'AC';
  }

  Lab.models.add('scope', {
    id: 'labos-2020',
    nome: 'LABOS 2020 – 20 MHz',
    specs, html, help, build, normalize
  });
})(window.Lab = window.Lab || {});
