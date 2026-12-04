/*
 * Modello di oscilloscopio: Hameg HM407 — analogico-digitale a due canali, 40 MHz, 100 MS/s.
 *
 * In questa versione è simulato il funzionamento ANALOGICO, con il readout (scritte sullo
 * schermo) e l'AUTOSET. I comandi della memoria digitale (STOR. ON, STOR. MODE, HOLD,
 * REFERENCE, SAVE/RECALL), i cursori e il prova-componenti (CT) sono presenti sul pannello
 * ma non ancora attivi: un clic mostra un avviso.
 *
 * Come sullo strumento vero alcuni tasti hanno due funzioni:
 *   CH I, CH II     pressione breve: solo quel canale; lunga: VOLTS/DIV regola il VAR
 *   DUAL            breve: DUAL alternato → DUAL CHOP → ADD; lunga: X-Y
 *   NM/AT           breve: fronte di trigger; lunga: trigger normale (NM) o automatico
 *   DEL.TRIG./VAR.  lunga: TIME/DIV regola il VAR della base dei tempi
 *   SINGLE          breve: scansione singola e, se già attiva, nuova attesa (RES); lunga: esce
 * Con il mouse la pressione lunga si ottiene anche con Maiusc + clic.
 */
(function (Lab) {
  'use strict';
  const C = Lab.config;

  const specs = {
    vdiv: C.seq125(0.001, 20),      // VOLTS/DIV da 1 mV a 20 V
    tdiv: C.seq125(50e-9, 0.5),     // TIME/DIV in analogico da 50 ns a 0,5 s
    bw: 40e6,                       // banda passante (Hz)
    chop: 500e3,                    // frequenza di commutazione in CHOP (Hz)
    inputC: 20e-12,                 // ingresso 1 MΩ ∥ 20 pF
    cal: { freqs: [1000, 1e6], vpp: 0.2, bw: 40e6 }   // calibratore 0,2 Vpp, 1 kHz o 1 MHz
  };

  const TMODES = ['AC', 'DC', 'HF', 'LF', 'TVL', 'TVF', '~'];
  const TMODE_CPL = { AC: 'AC', DC: 'DC', HF: 'HFR', LF: 'LFR', TVL: 'TVL', TVF: 'TVF' };

  const html = `
  <div class="hm hm407">
    <div class="hm407__left">
      <div class="hm407__screenbox">
        <div class="hm407__bezel">
          <div class="crt crt--hm407">
            <canvas class="crt__grat" aria-hidden="true"></canvas>
            <canvas class="crt__trace" role="img" aria-label="Schermo dell’oscilloscopio"></canvas>
            <div class="crt__glass" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      <div class="hm407__strip">
        <div data-m="ct"></div>
        <span class="hm-jack" title="Prova-componenti (non simulato)"></span>
        <div class="hm-cal">
          <span class="hm-lbl">0.2Vpp</span>
          <span class="hm-jack hm-jack--cal" title="Uscita del calibratore: onda quadra 0,2 Vpp. Collegala dal pannello Collegamenti."></span>
        </div>
        <div data-m="calf"></div>
        <div class="hm-cursor" data-m="cursor"></div>
        <div data-m="cur-dv"></div>
        <div data-m="cur-ch"></div>
        <div data-m="cur-on"></div>
        <div data-m="print"></div>
      </div>
    </div>

    <div class="hm407__panel">
      <div class="hm407__top">
        <div class="hm-cell hm-power"><div data-m="power"></div><div data-m="leds-a"></div></div>
        <div class="hm-cell"><div data-m="intens"></div></div>
        <div class="hm-cell"><div data-m="focus"></div></div>
        <div class="hm-cell"><div data-m="ptr"></div></div>
        <div class="hm-cell hm-stor"><div data-m="stor-leds"></div><div class="hm-updown"><div data-m="stor-up"></div><div data-m="stor-dn"></div></div></div>
        <div class="hm-cell hm-ref"><div data-m="ref-leds"></div><div data-m="ref"></div></div>
        <div class="hm-cell hm-save"><div data-m="save"></div><div data-m="recall"></div></div>
        <div class="hm-cell"><div data-m="autoset"></div></div>
        <div class="hm-cell"><div data-m="readout"></div></div>
        <div class="hm-cell"><div data-m="tr"></div></div>
        <div class="hm-cell"><div data-m="storon"></div></div>
        <div class="hm-cell"><div data-m="hold"></div></div>
        <div class="hm-cell hm-single"><div data-m="single-leds"></div><div data-m="single"></div></div>
        <div class="hm-cell"><div data-m="exit"></div></div>
      </div>

      <div class="hm407__mid">
        <div class="hm-a1"><div data-m="ypos1"></div></div>
        <div class="hm-a2 hm-title"><span>ANALOG<br>DIGITAL<br>SCOPE</span><strong>HM407</strong></div>
        <div class="hm-a3"><div data-m="ypos2"></div></div>
        <div class="hm-a4 hm-nmat"><div data-m="nm-led"></div><div data-m="nmat"></div></div>
        <div class="hm-a5"><div data-m="level"></div><div data-m="tr-led"></div><span class="hm-small">PUSH LONG<br>PUSH BOTH</span></div>
        <div class="hm-a6 hm-xpos"><div data-m="xpos"></div><div class="hm-x10"><div data-m="x10-led"></div><div data-m="x10"></div><span class="hm-small">X-MAG.</span></div></div>

        <div class="hm-b1 hm-frame"><span class="hm-frame__t">VOLTS/DIV.</span><div data-m="var1"></div><div data-m="vdiv1"></div><span class="hm-frame__l">20V</span><span class="hm-frame__r">1mV</span></div>
        <div class="hm-b2 hm-trig"><span class="hm-lbl">TRIG.</span><div data-m="tsrc-leds"></div><div data-m="tsrc"></div></div>
        <div class="hm-b3 hm-frame"><span class="hm-frame__t">VOLTS/DIV.</span><div data-m="var2"></div><div data-m="vdiv2"></div><span class="hm-frame__l">20V</span><span class="hm-frame__r">1mV</span></div>
        <div class="hm-b4 hm-tmode"><span class="hm-lbl">TRIG. MODE</span><div data-m="tmode-leds"></div><div class="hm-updown"><div data-m="tmode-up"></div><div data-m="tmode-dn"></div></div></div>
        <div class="hm-b6 hm-frame hm-frame--time"><span class="hm-frame__t">TIME/DIV.</span><div data-m="tvar"></div><div data-m="tdiv"></div><span class="hm-frame__l">100s</span><span class="hm-frame__r">50ns</span></div>

        <div class="hm-c1"><div data-m="ch1"></div></div>
        <div class="hm-c2"><div data-m="dual"></div></div>
        <div class="hm-c3"><div data-m="ch2"></div></div>
        <div class="hm-c4"><div data-m="ho-led"></div></div>
        <div class="hm-c5"><div data-m="delpos"></div></div>
        <div class="hm-c6 hm-del"><div data-m="seadel"></div><div data-m="deltrig"></div></div>
      </div>

      <div class="hm407__inputs">
        <div class="hm-in">
          <div class="bnc bnc--hm" title="Ingresso CH I (asse X in modo X-Y)"><span class="bnc__ring"></span></div>
          <span class="hm-lbl">INPUT CH I (HOR. INP. (X))<br><small>1MΩ ∥ 20pF</small></span>
          <div data-m="acdc1"></div><div data-m="gd1"></div>
        </div>
        <div class="hm-spec">40 MHz<br>100 MS/s</div>
        <div class="hm-in">
          <div class="bnc bnc--hm" title="Ingresso CH II"><span class="bnc__ring"></span></div>
          <span class="hm-lbl">INPUT CH II</span>
          <div data-m="acdc2"></div><div data-m="inv2"></div><div data-m="gd2"></div>
        </div>
        <div class="hm-brand"><span class="hm-logo">HAMEG</span><span class="hm-lbl">Instruments</span></div>
        <div class="hm-in hm-in--ext">
          <span class="hm-lbl">TRIG. EXT.</span>
          <div class="bnc bnc--hm bnc--s" title="Ingresso di trigger esterno, collegato all’uscita TTL del generatore"><span class="bnc__ring"></span></div>
        </div>
      </div>
    </div>
  </div>`;

  const help = `
    <p>Pannello dell’Hameg HM407 del laboratorio. È simulato il funzionamento analogico; i tasti della memoria digitale, i cursori e il prova-componenti ci sono ma non sono ancora attivi.</p>
    <dl>
      <dt>Pressione lunga</dt><dd>Come sullo strumento vero, alcuni tasti hanno una seconda funzione se tenuti premuti (o con Maiusc + clic).</dd>
      <dt>POWER, INTENS, FOCUS, TR</dt><dd>Accensione, luminosità, messa a fuoco e rotazione della traccia (TR, a cacciavite).</dd>
      <dt>READOUT</dt><dd>Accende o spegne le scritte sullo schermo: T = tempo per divisione, Y1 e Y2 = volt per divisione con l’accoppiamento (~ AC, = DC, ⏚ GD), sorgente e fronte del trigger. Il segno &gt; al posto dei due punti indica una regolazione non calibrata (VAR).</dd>
      <dt>AUTOSET</dt><dd>Regola da solo VOLTS/DIV, TIME/DIV e trigger in base ai segnali collegati.</dd>
      <dt>Y-POS. I, Y-POS. II, X-POS.</dt><dd>Posizione verticale delle tracce e posizione orizzontale. ×10 espande dieci volte la traccia attorno al centro.</dd>
      <dt>VOLTS/DIV.</dt><dd>Da 1 mV a 20 V per divisione. Tenendo premuto CH I (o CH II) si accende la spia VAR e la manopola regola in modo continuo, non calibrato; tenendolo premuto di nuovo si torna agli scatti.</dd>
      <dt>CH I, DUAL, CH II</dt><dd>Un solo canale oppure due. DUAL premuto più volte passa da alternato a CHOP ad ADD (somma; con INV sul CH II diventa differenza). Tenendo premuto DUAL si passa al modo X-Y.</dd>
      <dt>AC/DC, GD, INV</dt><dd>Accoppiamento dell’ingresso, ingresso a massa (traccia dello zero), inversione del CH II.</dd>
      <dt>TRIG.</dt><dd>Sceglie la sorgente: CH I, CH II o EXT (uscita TTL del generatore).</dd>
      <dt>TRIG. MODE</dt><dd>Con le frecce: AC, DC, HF (taglia le alte frequenze), LF (taglia le basse), TVL e TVF (sincronismi TV, qui trattati come AC), ~ (rete a 50 Hz).</dd>
      <dt>LEVEL, NM/AT</dt><dd>Livello di trigger; la spia TR indica che il trigger aggancia. NM/AT premuto brevemente cambia il fronte, tenuto premuto passa da automatico a normale (spia NM).</dd>
      <dt>TIME/DIV.</dt><dd>Da 50 ns a 0,5 s per divisione in analogico. La regolazione continua (VAR) si attiva tenendo premuto DEL.TRIG./VAR.</dd>
      <dt>DEL.POS.</dt><dd>In questa versione regola l’hold-off (spia HO).</dd>
      <dt>SINGLE</dt><dd>Scansione singola: la spia SGL indica il modo, RES l’attesa del trigger. Premuto di nuovo prepara una nuova scansione; tenuto premuto torna al funzionamento normale.</dd>
      <dt>CAL.</dt><dd>Calibratore a onda quadra da 0,2 Vpp; il tasto sceglie 1 kHz o 1 MHz.</dd>
    </dl>`;

  /* ---- Scritte del readout ---- */
  const engT = v => Lab.fmt.eng(v, 's').replace(/\s/g, '').replace(',', '.');
  const engV = v => Lab.fmt.eng(v, 'V').replace(/\s/g, '').replace(',', '.');
  function readout(s) {
    const sc = s.scope, t = sc.trig;
    const cplSym = c => (c.gd ? '⏚' : c.coupling === 'AC' ? '~' : c.coupling === 'GND' ? '⏚' : '=');
    const y = i => {
      const c = sc.ch[i];
      return 'Y' + (i + 1) + (c.vvar > 0.002 ? '>' : ':') + (i === 1 && c.inv ? '-' : '') + engV(c.vdiv) + cplSym(c);
    };
    const shown = sc.xy ? [0, 1] : { CH1: [0], CH2: [1], DUAL: [0, 1], ADD: [0, 1] }[sc.vmode];
    const bottom = ['', '', ''];
    if (shown.includes(0)) bottom[0] = y(0);
    if (shown.includes(1)) bottom[1] = y(1);
    bottom[2] = sc.xy ? 'XY' : sc.vmode === 'ADD' ? 'ADD' : sc.vmode === 'DUAL' && sc.dual === 'CHOP' ? 'CHP' : '';
    if (sc.xy) return { top: ['X-Y', '', ''], bottom };
    const tdiv = sc.tdiv / (sc.mag ? 10 : 1);
    const src = t.source === 'LINE' ? '~' : t.source === 'EXT' ? 'EXT' : t.source === 'CH1' ? 'I' : 'II';
    const cpl = t.source === 'LINE' ? '' : ',' + ({ AC: 'AC', DC: 'DC', HFR: 'HF', LFR: 'LF', TVL: 'TVL', TVF: 'TVF' }[t.coupling] || t.coupling);
    const top = [
      'T' + (sc.tvar > 0.002 ? '>' : ':') + engT(tdiv) + (sc.mag ? ' x10' : ''),
      (t.slope === '+' ? '↗' : '↘') + ' Tr:' + src + cpl,
      t.mode === 'NORM' ? 'NM' : t.mode === 'SINGLE' ? 'SGL' : ''
    ];
    return { top, bottom };
  }

  function build(root) {
    const U = Lab.ui, fmt = Lab.fmt, ctl = Lab.controls, $ = n => ctl.slot(root, n);
    const st = () => Lab.state.scope;
    const ns = ctl.notSimulated;
    const btn = (slot, o) => ctl.panelButton($(slot), o);
    const pw = () => st().power;

    /* ---- Riga superiore ---- */
    btn('power', { label: 'POWER', path: 'scope.power', cls: 'pb--power', title: 'POWER: accende e spegne l’oscilloscopio' });
    U.ledList($('leds-a'), { color: 'green', cls: 'ledlist--hm', items: [
      { label: 'A', on: () => pw(), title: 'Modo analogico' },
      { label: 'RO', on: () => false, title: 'Funzionamento digitale (non simulato)' }
    ] });
    new U.Knob($('intens'), { label: 'INTENS', path: 'scope.intensity', cap: 'hameg', format: ctl.pct, aux: true, title: 'Luminosità della traccia' });
    new U.Knob($('focus'), { label: 'FOCUS', path: 'scope.focus', cap: 'hameg', format: ctl.pct, aux: true, title: 'Messa a fuoco della traccia' });
    btn('ptr', { label: 'PTR.', onPress: ns('PTR (pre-trigger)') });
    U.ledList($('stor-leds'), { title: 'STOR. MODE', color: 'green', cls: 'ledlist--hm', items: ['RFR', 'ENV', 'AVM', 'ROL'].map(l => ({ label: l, on: () => false })) });
    btn('stor-up', { sym: '▲', onPress: ns('STOR. MODE'), aria: 'STOR. MODE su' });
    btn('stor-dn', { sym: '▼', onPress: ns('STOR. MODE'), aria: 'STOR. MODE giù' });
    U.ledList($('ref-leds'), { title: 'REFERENCE', color: 'green', cls: 'ledlist--hm', items: ['I', 'II'].map(l => ({ label: l, on: () => false })) });
    btn('ref', { label: 'SET', onPress: ns('REFERENCE') });
    btn('save', { label: 'SAVE ▲', onPress: ns('SAVE') });
    btn('recall', { label: 'RECALL ▼', onPress: ns('RECALL') });
    btn('autoset', { label: 'AUTOSET', onPress: autoset, title: 'Regola da solo scale e trigger in base ai segnali collegati' });
    btn('readout', { label: 'READ\nOUT', path: 'scope.readout', title: 'Accende e spegne le scritte sullo schermo' });
    new U.Knob($('tr'), {
      label: 'TR', path: 'scope.rotation', min: -1, max: 1, snap: 0, size: 's', cap: 'trim', aux: true,
      format: v => fmt.signed(v * 3, 2) + '°', parse: ctl.parseRot, title: 'Rotazione della traccia (regolazione a cacciavite)'
    });
    btn('storon', { label: 'STOR.\nON', onPress: ns('Memoria digitale (STOR. ON)') });
    btn('hold', { label: 'HOLD', onPress: ns('HOLD') });
    U.ledList($('single-leds'), { color: 'green', cls: 'ledlist--hm', items: [
      { label: 'RES', on: () => pw() && Lab.engine.ready(), title: 'Scansione singola in attesa del trigger' },
      { label: 'SGL', on: () => pw() && st().trig.mode === 'SINGLE', title: 'Modo scansione singola' }
    ] });
    btn('single', {
      label: 'SINGLE', title: 'Breve: scansione singola (di nuovo: nuova attesa). Lunga: torna al trigger automatico',
      onPress: () => {
        const t = st().trig;
        if (t.mode !== 'SINGLE') { t.mode = 'SINGLE'; return 'scope.trig.mode'; }
        Lab.engine.arm(); return '*';
      },
      onLong: () => { st().trig.mode = 'AUTO'; return 'scope.trig.mode'; }
    });
    btn('exit', { label: 'EXIT', onPress: ns('Menu') });

    /* ---- Sezione centrale ---- */
    new U.Knob($('ypos1'), { label: 'Y-POS. I', path: 'scope.ch.0.pos', min: -6, max: 6, snap: 0, cap: 'hameg', format: ctl.divs, aux: true, title: 'Posizione verticale del CH I' });
    new U.Knob($('ypos2'), { label: 'Y-POS. II', path: 'scope.ch.1.pos', min: -6, max: 6, snap: 0, cap: 'hameg', format: ctl.divs, aux: true, title: 'Posizione verticale del CH II' });
    new U.Led($('nm-led'), { label: 'NM', color: 'green', on: () => pw() && st().trig.mode === 'NORM', title: 'Trigger normale' });
    btn('nmat', {
      html: 'NM<br>AT &nbsp;⤨', title: 'Breve: fronte di salita o di discesa. Lunga: trigger normale (NM) o automatico (AT)',
      onPress: () => { const t = st().trig; t.slope = t.slope === '+' ? '-' : '+'; return 'scope.trig.slope'; },
      onLong: () => { const t = st().trig; t.mode = t.mode === 'NORM' ? 'AUTO' : 'NORM'; return 'scope.trig.mode'; }
    });
    new U.Knob($('level'), {
      label: 'LEVEL', path: 'scope.trig.level', min: -5, max: 5, snap: 0, cap: 'hameg', aux: true,
      format: v => (st().trig.source === 'EXT' ? fmt.signed(v, 2) + ' V' : ctl.divs(v)), title: 'Livello di trigger'
    });
    const trLed = new U.Led($('tr-led'), { label: 'TR', color: 'green', title: 'Il trigger aggancia il segnale' });
    new U.Knob($('xpos'), { label: 'X-POS.', path: 'scope.hpos', min: -5, max: 5, snap: 0, cap: 'hameg', format: ctl.divs, aux: true, title: 'Posizione orizzontale' });
    new U.Led($('x10-led'), { label: 'x10', color: 'green', on: () => pw() && st().mag });
    btn('x10', { label: '', path: 'scope.mag', aria: 'X-MAG ×10', title: 'Espande dieci volte la traccia attorno al centro' });

    [0, 1].forEach(i => {
      const n = i + 1, name = n === 1 ? 'I' : 'II';
      new U.Led($('var' + n), { label: 'VAR', color: 'green', cls: 'hm-var', on: () => pw() && (st().varEdit[i] || st().ch[i].vvar > 0.002), title: 'Regolazione continua (non calibrata)' });
      new U.Knob($('vdiv' + n), {
        label: '', path: `scope.ch.${i}.vdiv`, list: specs.vdiv, reverse: true, size: 'l', cap: 'hameg',
        format: v => fmt.eng(v, 'V'), title: `Sensibilità del CH ${name}: in senso orario meno volt per divisione`,
        aria: 'VOLTS/DIV CH ' + name,
        altWhen: () => st().varEdit[i],
        alt: { path: `scope.ch.${i}.vvar`, min: 0, max: 1, format: v => 'VAR ' + ctl.cal(v), parse: ctl.parseVar, title: 'VAR attivo: regolazione continua. Tieni premuto CH ' + name + ' per tornare agli scatti' }
      });
      btn('ch' + n, {
        label: 'CH' + name, title: `Breve: solo il CH ${name}. Lunga: VOLTS/DIV regola il VAR`,
        onPress: () => { st().vmode = 'CH' + n; st().xy = false; return 'scope.vmode'; },
        onLong: () => { st().varEdit[i] = !st().varEdit[i]; return '*'; }
      });
      btn('acdc' + n, {
        label: 'AC\nDC', isOn: () => st().ch[i].coupling === 'AC', title: 'Accoppiamento AC o DC del CH ' + name,
        onPress: () => { const c = st().ch[i]; c.coupling = c.coupling === 'AC' ? 'DC' : 'AC'; return `scope.ch.${i}.coupling`; }
      });
      btn('gd' + n, { label: 'GD', path: `scope.ch.${i}.gd`, title: 'Ingresso a massa: la traccia mostra lo zero' });
    });
    btn('inv2', { label: 'INV.', path: 'scope.ch.1.inv', title: 'Inverte il CH II (con ADD si ottiene CH I − CH II)' });
    btn('dual', {
      label: 'DUAL', title: 'Breve: alternato → CHOP → ADD. Lunga: modo X-Y',
      onPress: () => {
        const sc = st();
        if (sc.xy) sc.xy = false;
        else if (sc.vmode !== 'DUAL' && sc.vmode !== 'ADD') { sc.vmode = 'DUAL'; sc.dual = 'ALT'; }
        else if (sc.vmode === 'DUAL' && sc.dual === 'ALT') sc.dual = 'CHOP';
        else if (sc.vmode === 'DUAL') sc.vmode = 'ADD';
        else { sc.vmode = 'DUAL'; sc.dual = 'ALT'; }
        return 'scope.vmode';
      },
      onLong: () => { st().xy = !st().xy; return 'scope.xy'; }
    });

    /* Trigger: sorgente e modo */
    U.ledList($('tsrc-leds'), { color: 'green', cls: 'ledlist--hm', items: [
      { label: 'CHI', on: () => pw() && st().trig.source === 'CH1' },
      { label: 'CHII', on: () => pw() && st().trig.source === 'CH2' },
      { label: 'EXT', on: () => pw() && st().trig.source === 'EXT' },
      { label: 'ALT', on: () => false, title: 'Trigger alternato (non simulato)' }
    ] });
    btn('tsrc', {
      sym: '⇕', aria: 'Sorgente di trigger', title: 'Sorgente di trigger: CH I, CH II, EXT',
      onPress: () => {
        const t = st().trig, seq = ['CH1', 'CH2', 'EXT'];
        t.source = seq[(seq.indexOf(t.source) + 1) % seq.length];
        return 'scope.trig.source';
      }
    });
    let lastSrc = 'CH1';
    const tmodeIdx = () => {
      const t = st().trig;
      if (t.source === 'LINE') return 6;
      return Math.max(0, TMODES.findIndex(m => TMODE_CPL[m] === t.coupling));
    };
    const setTmode = k => {
      const t = st().trig, m = TMODES[Math.max(0, Math.min(TMODES.length - 1, k))];
      if (m === '~') { if (t.source !== 'LINE') lastSrc = t.source; t.source = 'LINE'; }
      else { t.coupling = TMODE_CPL[m]; if (t.source === 'LINE') t.source = lastSrc; }
      return 'scope.trig.coupling';
    };
    U.ledList($('tmode-leds'), { color: 'green', cls: 'ledlist--hm', items: TMODES.map((m, k) => ({
      label: m, on: () => pw() && tmodeIdx() === k,
      title: { TVL: 'Sincronismo di riga TV (qui come AC)', TVF: 'Sincronismo di quadro TV (qui come AC)', '~': 'Rete elettrica a 50 Hz' }[m]
    })) });
    btn('tmode-up', { sym: '▲', aria: 'TRIG. MODE su', onPress: () => setTmode(tmodeIdx() - 1) });
    btn('tmode-dn', { sym: '▼', aria: 'TRIG. MODE giù', onPress: () => setTmode(tmodeIdx() + 1) });

    /* Base dei tempi */
    new U.Led($('tvar'), { label: 'VAR', color: 'green', cls: 'hm-var', on: () => pw() && (st().tvarEdit || st().tvar > 0.002) });
    new U.Knob($('tdiv'), {
      label: '', path: 'scope.tdiv', list: specs.tdiv, reverse: true, size: 'l', cap: 'hameg', aria: 'TIME/DIV',
      format: v => fmt.eng(v, 's'), title: 'Base dei tempi: in senso orario meno tempo per divisione',
      altWhen: () => st().tvarEdit,
      alt: { path: 'scope.tvar', min: 0, max: 1, format: v => 'VAR ' + ctl.cal(v), parse: ctl.parseVar, title: 'VAR attivo: regolazione continua. Tieni premuto DEL.TRIG./VAR. per tornare agli scatti' }
    });
    new U.Led($('ho-led'), { label: 'HO', color: 'green', on: () => pw() && st().trig.holdoff > 0.005, title: 'Hold-off attivo' });
    new U.Knob($('delpos'), {
      label: 'DEL. POS.', path: 'scope.trig.holdoff', cap: 'hameg', aux: true,
      format: v => (v < 0.005 ? 'HO MIN' : 'HO ×' + fmt.num(1 + 9 * v, 2)), parse: ctl.parseHoldoff, title: 'In questa versione: hold-off (attesa dopo ogni scansione)'
    });
    btn('seadel', { label: 'SEA./DEL.\nON/OFF', onPress: ns('Base dei tempi ritardata (SEA./DEL.)') });
    btn('deltrig', {
      label: 'DEL.TRIG.\nVAR.', title: 'Lunga: TIME/DIV regola il VAR della base dei tempi',
      onPress: ns('Trigger ritardato (DEL.TRIG.)'),
      onLong: () => { st().tvarEdit = !st().tvarEdit; return '*'; }
    });

    /* Striscia sotto lo schermo */
    btn('ct', { label: 'CT', onPress: ns('Prova-componenti (CT)') });
    btn('calf', {
      html: 'CAL.<br><small>1kHz/1MHz</small>', isOn: () => st().calFreq === 1e6,
      title: 'Frequenza del calibratore: 1 kHz (tasto su) o 1 MHz (tasto giù)',
      onPress: () => { st().calFreq = st().calFreq === 1e6 ? 1000 : 1e6; return 'scope.calFreq'; }
    });
    $('cursor').innerHTML = '<span class="hm-lbl">CURSOR</span><span class="hm-slide" title="Cursori (non simulati)"></span>';
    btn('cur-dv', { html: '<small>ΔV/Δt</small>', onPress: ns('Cursori') });
    btn('cur-ch', { html: '<small>CHI/II</small>', onPress: ns('Cursori') });
    btn('cur-on', { html: '<small>ON/OFF</small>', onPress: ns('Cursori') });
    btn('print', { html: '<small>PRINT<br>MENU</small>', onPress: ns('Menu di stampa dello strumento (usa «Stampa in PDF» in alto)') });

    /* ---- AUTOSET ---- */
    function autoset() {
      const eng = Lab.engine, sc = st(), M = 10;
      sc.ch.forEach(c => { c.gd = false; c.coupling = 'DC'; c.vvar = 0; });   // misura con ingressi in DC
      eng.invalidate();
      eng.rebuild();
      const sig = [0, 1].map(i => {
        const c = eng.ch[i], pp = c.tbl.max - c.tbl.min;
        return { pp, f: c.f, on: pp > 1e-4 || Math.abs(c.tbl.mean) > 1e-3, mean: c.tbl.mean };
      });
      sc.power = true; sc.xy = false; sc.mag = false; sc.hpos = 0; sc.tvar = 0;
      sc.varEdit = [false, false]; sc.tvarEdit = false;
      if (sc.intensity < 0.35) sc.intensity = 0.6;
      sc.focus = 0.5;
      const both = sig[0].on && sig[1].on;
      sc.vmode = both ? 'DUAL' : sig[1].on && !sig[0].on ? 'CH2' : 'CH1';
      if (both) sc.dual = 'ALT';
      [0, 1].forEach(i => {
        const c = sc.ch[i], s = sig[i];
        c.vvar = 0; c.gd = false;
        const span = s.pp > 1e-4 ? s.pp : Math.abs(s.mean) * 2;
        const room = both ? 3 : 6;           // divisioni a disposizione della traccia
        c.vdiv = specs.vdiv.find(v => span / v <= room) || specs.vdiv[specs.vdiv.length - 1];
        if (s.pp > 1e-4 && Math.abs(s.mean) / c.vdiv > 2) c.coupling = 'AC';
        c.pos = both ? (i === 0 ? 2 : -2) : 0;
      });
      const ref = sig[0].on ? 0 : sig[1].on ? 1 : -1;
      const f = ref >= 0 ? sig[ref].f : 0;
      if (f > 0) {
        const want = 2 / (f * M);            // almeno due periodi sullo schermo
        sc.tdiv = specs.tdiv.find(v => v >= want * 0.999) || specs.tdiv[specs.tdiv.length - 1];
      } else sc.tdiv = 1e-3;
      const t = sc.trig;
      t.source = ref === 1 ? 'CH2' : 'CH1';
      t.coupling = 'AC'; t.level = 0; t.slope = '+'; t.mode = 'AUTO'; t.holdoff = 0;
      eng.setTrigMode('AUTO');
      ctl.toast('AUTOSET: scale e trigger regolati.');
      return '*';
    }

    return {
      tick(eng) {
        trLed.set(pw() && eng.trigd());
      }
    };
  }

  function normalize(s) {
    const sc = s.scope;
    sc.ch.forEach(c => { if (c.coupling === 'GND') { c.coupling = 'DC'; c.gd = true; } });   // GND diventa il tasto GD
    sc.illum = 0;               // reticolo inciso, senza illuminazione
    sc.beamFind = false;
    if (sc.calFreq !== 1e6) sc.calFreq = 1000;
  }

  Lab.models.add('scope', {
    id: 'hameg-hm407',
    nome: 'Hameg HM407 – 40 MHz',
    specs, html, help, build, normalize, readout
  });
})(window.Lab = window.Lab || {});
