/*
 * print.js — Stampa in PDF.
 * Compone un foglio A4 (nascosto a video, visibile solo in stampa) con l'immagine dello
 * schermo e le tabelle delle impostazioni, poi apre la stampa del browser:
 * scegliendo «Salva come PDF» si ottiene il file.
 */
(function (Lab) {
  'use strict';
  const C = Lab.config, fmt = Lab.fmt, G = Lab.Generator;
  const $ = id => document.getElementById(id);
  const P = Lab.printing = {};

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const srcLabel = v => (C.SOURCES.find(s => s.value === v) || { label: v }).label;
  const CPL = { AC: 'AC', DC: 'DC', GND: 'GND (ingresso a massa)' };
  const TSRC = { CH1: 'CH1', CH2: 'CH2', LINE: 'Rete elettrica (50 Hz)', EXT: 'Esterna (uscita TTL del generatore)' };
  const TCPL = { AC: 'AC', DC: 'DC', HFR: 'HF REJ (taglia le alte frequenze)', LFR: 'LF REJ (taglia le basse frequenze)', TVL: 'TV riga (come AC)', TVF: 'TV quadro (come AC)' };
  const cplOf = c => (c.gd ? 'GND' : c.coupling);
  const model = kind => Lab.models.active[kind].nome;
  const TMODE = { AUTO: 'AUTO', NORM: 'NORM', SINGLE: 'SINGLE (scansione singola)' };

  const vdivEff = (sc, i) => sc.ch[i].vdiv * (1 + 1.5 * sc.ch[i].vvar);
  const tdivEff = sc => sc.tdiv * (1 + 1.5 * sc.tvar);

  /* ---------- Descrizione delle impostazioni ---------- */
  P.scopeRows = function (s) {
    const sc = s.scope, b = s.bench, rows = [['Modello', model('scope')]];
    const mode = sc.xy ? 'X-Y (CH1 orizzontale, CH2 verticale)'
      : { CH1: 'Solo CH1', CH2: 'Solo CH2', DUAL: 'Doppia traccia, ' + (sc.dual === 'ALT' ? 'alternata (ALT)' : 'commutata (CHOP)'), ADD: sc.ch[1].inv ? 'Differenza CH1 − CH2 (ADD con INV)' : 'Somma CH1 + CH2 (ADD)' }[sc.vmode];
    rows.push(['Modo verticale', mode]);
    [0, 1].forEach(i => {
      const c = sc.ch[i], vd = c.vdiv, eff = vdivEff(sc, i), n = 'CH' + (i + 1);
      let sens = fmt.eng(vd, 'V') + '/div' + (c.vvar > 0.002 ? ', VAR non calibrato (circa ' + fmt.eng(eff, 'V') + '/div)' : ' (calibrata)');
      if (b.probe[i] === 10) sens += '; al puntale della sonda ×10: ' + fmt.eng(eff * 10, 'V') + '/div';
      rows.push([n + ' sensibilità', sens]);
      rows.push([n + ' accoppiamento', CPL[cplOf(c)]]);
      rows.push([n + ' posizione', fmt.signed(c.pos, 2) + ' div']);
      if (i === 1) rows.push(['CH2 inversione', c.inv ? 'attiva' : 'no']);
    });
    const td = sc.tdiv, te = tdivEff(sc);
    let tb = fmt.eng(td, 's') + '/div' + (sc.tvar > 0.002 ? ', VAR non calibrato (circa ' + fmt.eng(te, 's') + '/div)' : ' (calibrata)');
    if (sc.mag) tb += '; con ×10 MAG: ' + fmt.eng(te / 10, 's') + '/div';
    rows.push(['Base dei tempi', sc.xy ? 'non usata (modo X-Y)' : tb]);
    rows.push(['Posizione orizzontale', fmt.signed(sc.hpos, 2) + ' div']);
    const tr = sc.trig;
    rows.push(['Trigger', 'sorgente ' + TSRC[tr.source] + ', accoppiamento ' + TCPL[tr.coupling] + ', fronte di ' + (tr.slope === '+' ? 'salita (+)' : 'discesa (−)')]);
    let lev;
    if (tr.source === 'EXT') lev = fmt.signed(tr.level, 2) + ' V';
    else if (tr.source === 'LINE') lev = fmt.signed(tr.level, 2) + ' div (rispetto alla tensione di rete)';
    else {
      const i = tr.source === 'CH1' ? 0 : 1;
      lev = fmt.signed(tr.level, 2) + ' div, circa ' + fmt.eng(tr.level * vdivEff(sc, i) * b.probe[i], 'V') + ' al puntale';
      if (tr.coupling === 'AC' || tr.coupling === 'LFR') lev += ' rispetto al valor medio';
    }
    rows.push(['Livello di trigger', lev]);
    rows.push(['Modo di trigger', TMODE[tr.mode] + ', hold-off ' + (tr.holdoff < 0.005 ? 'minimo' : '×' + fmt.num(1 + 9 * tr.holdoff, 2))]);
    rows.push(['Schermo', 'intensità ' + fmt.pct(sc.intensity) + ', fuoco ' + fmt.pct(sc.focus) + (sc.illum > 0 ? ', illuminazione ' + fmt.pct(sc.illum) : '')]);
    rows.push(['Calibratore', fmt.num(Lab.spec('scope').cal.vpp, 2) + ' Vpp, ' + fmt.eng(Lab.engine.calFreq(), 'Hz')]);
    return rows;
  };

  P.genRows = function (s) {
    const g = s.gen, f = G.frequency(g), att = [g.att20 ? '−20 dB' : '', g.att20b ? '−20 dB' : '', g.att40 ? '−40 dB' : ''].filter(Boolean);
    return [
      ['Modello', model('gen')],
      ['Uscita', G.outputOn(g) ? 'attiva' : 'disattivata'],
      ['Forma d’onda', G.shapeName(g) + (g.inv ? ', invertita' : '')],
      ['Frequenza', fmt.eng(f, 'Hz', 5)],
      ['Periodo', fmt.eng(1 / f, 's', 4)],
      ['Ampiezza', fmt.num(G.amplitude(g), 3) + ' Vpp a vuoto'],
      ['Attenuatore', att.length ? att.join(' e ') : 'nessuno'],
      ['Offset', g.offsetOn ? fmt.signed(G.offset(g), 3) + ' V' : 'disattivato'],
      ['Regolazioni', 'gamma ' + fmt.eng(Lab.spec('gen').ranges[g.range], 'Hz') + ' × ' + fmt.num(g.dial, 4) + '; ampiezza ' + fmt.num(g.vpp, 3) + ' Vpp prima dell’attenuatore']
    ];
  };

  P.psuRows = function (s) {
    const p = s.psu, PS = Lab.PSU, on = PS.on(p);
    const out = k => fmt.num(PS.output(Object.assign({}, p, { out: true }), k), 3) + ' V' +
      (on ? ', ' + fmt.num(1000 * PS.current(p, k), 3) + ' mA' : '');
    return [
      ['Modello', model('psu')],
      ['Uscite', on ? 'abilitate (OUTPUT ON)' : 'disabilitate'],
      ['Uscita A', out('A')],
      ['Uscita B', out('B')],
      ['Uscita fissa', out('F')]
    ];
  };

  P.benchRows = function (s) {
    const b = s.bench, fc = 1 / (2 * Math.PI * b.R * b.C);
    const rows = [];
    [0, 1].forEach(i => {
      let t = srcLabel(b.src[i]) + ', sonda ×' + b.probe[i];
      if (b.probe[i] === 10) t += ', compensazione ' + Lab.bench.compText(b.comp[i]);
      rows.push(['CH' + (i + 1) + ' collegato a', t]);
    });
    rows.push(['Rete RC', (b.rcType === 'LP' ? 'passa-basso' : 'passa-alto') + ', R = ' + fmt.eng(b.R, 'Ω') + ', C = ' + fmt.eng(b.C, 'F')]);
    rows.push(['Frequenza di taglio', fmt.eng(fc, 'Hz') + ' (τ = RC = ' + fmt.eng(b.R * b.C, 's') + ')']);
    rows.push(['Disturbo sul generatore', b.noise > 0 ? fmt.eng(b.noise, 'V', 2) + ' efficaci' : 'assente']);
    return rows;
  };

  /* Didascalia sotto l'immagine: i fattori di scala, come si annotavano sulle foto dello schermo */
  P.caption = function (s) {
    const sc = s.scope, b = s.bench, parts = [];
    const shown = sc.xy ? [0, 1] : { CH1: [0], CH2: [1], DUAL: [0, 1], ADD: [0, 1] }[sc.vmode];
    shown.forEach(i => {
      const vd = vdivEff(sc, i) * b.probe[i];
      parts.push((sc.xy ? (i ? 'Y = CH2 ' : 'X = CH1 ') : 'CH' + (i + 1) + ' ') + fmt.eng(vd, 'V') + '/div ' + cplOf(sc.ch[i]) + (sc.ch[i].vvar > 0.002 ? ' (non calibrato)' : ''));
    });
    if (!sc.xy) {
      parts.push('Tempo ' + fmt.eng(tdivEff(sc) / (sc.mag ? 10 : 1), 's') + '/div' + (sc.tvar > 0.002 ? ' (non calibrato)' : ''));
      parts.push('Trigger ' + sc.trig.source + ', ' + (sc.trig.slope === '+' ? 'salita' : 'discesa') + ', ' + sc.trig.mode);
    }
    return parts;
  };

  function table(title, rows) {
    return '<table class="rep__tbl"><caption>' + esc(title) + '</caption><tbody>' +
      rows.map(r => '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>').join('') +
      '</tbody></table>';
  }

  /* ---------- Composizione del foglio ---------- */
  P.build = function (o) {
    const s = Lab.state;
    if (o.style && o.style !== 'classic' && Lab.printStyles) {
      const img = Lab.crt.snapshot(Lab.engine, s.scope, 'light');
      const rep = $('report');
      rep.innerHTML = Lab.printStyles.build(o.style, Object.assign({ img }, o));
      return Promise.resolve();
    }
    const date = new Date().toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' });
    let html = '<header class="rep__head"><div><h1>' + esc(o.title || 'Misure all’oscilloscopio') + '</h1>' +
      '<p class="rep__sub">Banco di misura virtuale: ' + esc(model('scope')) + ', ' + esc(model('gen')) + ', ' + esc(model('psu')) + '</p></div>' +
      '<dl class="rep__meta">' +
      (o.student ? '<dt>Studente</dt><dd>' + esc(o.student) + '</dd>' : '') +
      (o.klass ? '<dt>Classe</dt><dd>' + esc(o.klass) + '</dd>' : '') +
      '<dt>Data</dt><dd>' + esc(date) + '</dd></dl></header>';

    if (o.screen) {
      const url = Lab.crt.snapshot(Lab.engine, s.scope, o.theme);
      html += '<figure class="rep__screen"><img alt="Schermo dell’oscilloscopio" src="' + url + '">' +
        '<figcaption>' + P.caption(s).map(p => '<span>' + esc(p) + '</span>').join('') + '</figcaption></figure>';
    }
    const left = o.scope ? table('Oscilloscopio', P.scopeRows(s)) : '';
    const right = (o.gen ? table('Generatore di funzioni', P.genRows(s)) : '') + (o.psu ? table('Alimentatore', P.psuRows(s)) : '') + (o.bench ? table('Collegamenti sul banco', P.benchRows(s)) : '');
    if (left || right) html += '<div class="rep__tables">' + (left ? '<div>' + left + '</div>' : '') + (right ? '<div>' + right + '</div>' : '') + '</div>';
    if (o.notes) html += '<section class="rep__notes"><h2>Note</h2><p>' + esc(o.notes).replace(/\n/g, '<br>') + '</p></section>';

    const rep = $('report');
    rep.innerHTML = Lab.printSheet ? `<section class="ps-sheet"><div>${html}</div>${Lab.printFoot()}</section>` : html;
    const img = rep.querySelector('img');
    return img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  };

  P.init = function () {
    const dlg = $('dlg-print'), form = dlg.querySelector('form');
    $('btn-print').addEventListener('click', () => {
      dlg.returnValue = '';
      dlg.showModal();
    });
    dlg.addEventListener('close', () => {
      if (dlg.returnValue !== 'ok') return;
      const fd = new FormData(form);
      const o = {
        title: (fd.get('title') || '').trim(),
        student: (fd.get('student') || '').trim(),
        klass: (fd.get('klass') || '').trim(),
        notes: (fd.get('notes') || '').trim(),
        screen: fd.has('screen'), scope: fd.has('scope'), gen: fd.has('gen'), psu: fd.has('psu'), bench: fd.has('bench'),
        theme: fd.get('theme') || 'light',
        style: fd.get('style') || 'BC',
        solutions: fd.has('solutions')
      };
      P.build(o).then(() => {
        const old = document.title;
        document.title = ['Oscilloscopio', o.student, new Date().toLocaleDateString('it-IT')].filter(Boolean).join(' - ');
        const restore = () => { document.title = old; window.removeEventListener('afterprint', restore); };
        window.addEventListener('afterprint', restore);
        requestAnimationFrame(() => window.print());
      });
    });
  };
})(window.Lab = window.Lab || {});
