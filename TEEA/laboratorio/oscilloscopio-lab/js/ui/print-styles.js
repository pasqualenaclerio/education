/*
 * print-styles.js — Stili didattici del foglio stampato (PROTOTIPI DA SCEGLIERE).
 *
 *   A  «Scheda di misura»   schermo con le scale scritte sui bordi, strumenti stilizzati,
 *                           tabella delle misure da compilare (o con le soluzioni)
 *   B  «Banco disegnato»    il banco come illustrazione: strumenti, manopole nella loro
 *                           posizione, cavi dei collegamenti, schermo dentro l'oscilloscopio
 *   C  «Schede riassuntive» schermo con le misure segnate (frecce Vpp e periodo), tre schede
 *                           con i valori in grande e il calcolo passo per passo
 *   BC (PREDEFINITO)        pagina 1 = B, pagina 2 = C con in più la sezione «Il circuito»
 *                           (schema, τ, fc, valori attesi dalla teoria e confronto con le misure)
 *
 * Ogni stile è una funzione (stato, opzioni) → HTML del foglio. Gli strumenti sono disegnati
 * in SVG a partire dallo stato, quindi rispecchiano sempre le regolazioni del momento.
 */
(function (Lab) {
  'use strict';
  const fmt = Lab.fmt, G = Lab.Generator;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COL = { ch1: '#1d5fa8', ch2: '#c2571a', ink: '#1d2731', soft: '#5d6873', panel: '#f3f1ea', line: '#9aa3ab', accent: '#2c8a4a' };
  const DIVX = 10, DIVY = 8, MARGIN = 0.35;

  /* ---------------- Grandezze utili ---------------- */
  function info(s) {
    const sc = s.scope, b = s.bench, eng = Lab.engine;
    const shown = sc.xy ? [0, 1] : { CH1: [0], CH2: [1], DUAL: [0, 1], ADD: [0, 1] }[sc.vmode];
    const ch = [0, 1].map(i => {
      const c = sc.ch[i], vd = c.vdiv * (1 + 1.5 * c.vvar), t = eng.ch[i] && eng.ch[i].tbl;
      const sgn = i === 1 && c.inv ? -1 : 1;
      const max = t ? t.max : 0, min = t ? t.min : 0;
      return {
        i, n: 'CH' + (i + 1), color: i ? COL.ch2 : COL.ch1, shown: shown.includes(i),
        vd, vdTip: vd * b.probe[i], probe: b.probe[i], cpl: c.gd ? 'GND' : c.coupling, uncal: c.vvar > 0.002,
        src: b.src[i], f: eng.ch[i] ? eng.ch[i].f : 0,
        ppDiv: (max - min) / vd,
        top: c.pos + (sgn > 0 ? max : -min) / vd, bot: c.pos + (sgn > 0 ? min : -max) / vd,
        pos: c.pos
      };
    });
    const td = sc.tdiv * (1 + 1.5 * sc.tvar) / (sc.mag ? 10 : 1);
    const g = s.gen, f = G.frequency(g);
    return { sc, ch, td, tuncal: sc.tvar > 0.002, f, gen: g, genOn: G.outputOn(g), psu: s.psu };
  }

  const vtxt = v => fmt.eng(v, 'V');
  const ttxt = v => fmt.eng(v, 's');
  const shapeName = g => ({ sine: 'sinusoidale', square: 'quadra', triangle: 'triangolare' }[g.shape] || g.shape);
  const SHAPE_PATH = {
    sine: 'M0 8 C4 -2 8 -2 12 8 S20 18 24 8',
    square: 'M0 14 V2 H12 V14 H24 V2',
    triangle: 'M0 14 L6 2 L12 14 L18 2 L24 14'
  };
  const shapeIcon = (g, x, y, k, color) => `<path d="${SHAPE_PATH[g.shape] || SHAPE_PATH.sine}" transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${color || COL.ink}" stroke-width="${1.6 / k}" stroke-linejoin="round"/>`;

  /* ---------------- Disegni ---------------- */

  /** Manopola stilizzata: n = posizione 0…1 (corsa di 300°) */
  function knob(x, y, r, n, label, value, o) {
    o = o || {};
    const a = (-150 + 300 * Math.max(0, Math.min(1, n))) * Math.PI / 180;
    const px = x + Math.sin(a) * r * 0.78, py = y - Math.cos(a) * r * 0.78;
    let ticks = '';
    for (let k = 0; k <= 10; k++) {
      const t = (-150 + 30 * k) * Math.PI / 180;
      ticks += `<line x1="${x + Math.sin(t) * r * 1.12}" y1="${y - Math.cos(t) * r * 1.12}" x2="${x + Math.sin(t) * r * 1.28}" y2="${y - Math.cos(t) * r * 1.28}"/>`;
    }
    return `<g class="pk">
      <g stroke="${COL.soft}" stroke-width="0.25">${ticks}</g>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${o.fill || '#d9d4c7'}" stroke="${COL.ink}" stroke-width="0.4"/>
      <line x1="${x}" y1="${y}" x2="${px}" y2="${py}" stroke="${o.mark || COL.ink}" stroke-width="${Math.max(0.5, r * 0.16)}" stroke-linecap="round"/>
      ${label ? `<text x="${x}" y="${y - r * 1.45}" class="pk__l" text-anchor="middle">${esc(label)}</text>` : ''}
      ${value ? `<g transform="translate(${x} ${y + r * 1.5 + 3})"><rect x="${-value.length * 1.05 - 1.6}" y="-3" width="${value.length * 2.1 + 3.2}" height="4.4" rx="2.2" fill="#fff" stroke="${o.color || COL.ink}" stroke-width="0.35"/>
        <text y="0.45" text-anchor="middle" class="pk__v" fill="${o.color || COL.ink}">${esc(value)}</text></g>` : ''}
    </g>`;
  }
  const idxNorm = (list, v) => { const i = list.indexOf(Lab.ui.nearest(list, v)); return 1 - i / (list.length - 1); };

  /** Schermo: immagine reale (tema chiaro) dentro una cornice, con livelli di disegno sopra.
      Coordinate in divisioni: x 0…10, y +4 (in alto) … −4 (in basso). */
  function screen(w, img, overlay, o) {
    o = o || {};
    const W = DIVX + 2 * MARGIN, H = DIVY + 2 * MARGIN, k = w / W, h = H * k;
    return `<svg class="ps-screen" viewBox="${-MARGIN} ${-MARGIN - DIVY / 2} ${W} ${H}" width="${w}mm" height="${h}mm" ${o.attrs || ''}>
      <image href="${img}" x="${-MARGIN}" y="${-MARGIN - DIVY / 2}" width="${W}" height="${H}" preserveAspectRatio="none"/>
      <g transform="scale(1 -1)">${overlay || ''}</g>
    </svg>`;
  }

  /** Frecce di misura sullo schermo (C) */
  function measureMarks(I, sol) {
    let s = '';
    const lbl = (x, y, t, color, anchor) => `<text x="${x}" y="${-y}" transform="scale(1 -1)" text-anchor="${anchor || 'middle'}" class="ps-mk" fill="${color}">${esc(t)}</text>`;
    const arrowV = (x, y0, y1, c) => `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${c}" stroke-width="0.06" marker-start="url(#ah-${c.slice(1)})" marker-end="url(#ah-${c.slice(1)})"/>
      <line x1="${x - 0.35}" y1="${y0}" x2="${x + 0.12}" y2="${y0}" stroke="${c}" stroke-width="0.04" stroke-dasharray="0.12 0.08"/>
      <line x1="${x - 0.35}" y1="${y1}" x2="${x + 0.12}" y2="${y1}" stroke="${c}" stroke-width="0.04" stroke-dasharray="0.12 0.08"/>`;
    const shownCh = I.ch.filter(c => c.shown && c.ppDiv > 0.15);
    shownCh.forEach((c, k) => {
      const x = 9.55 - k * 0.75;
      const top = Math.min(4.2, c.top), bot = Math.max(-4.2, c.bot);
      s += arrowV(x, bot, top, c.color);
      s += lbl(x - 0.15, (top + bot) / 2, sol ? fmt.num(c.ppDiv, 2) + ' div' : '? div', c.color, 'end');
    });
    // periodo sul canale di trigger
    const tc = I.ch[I.sc.trig.source === 'CH2' ? 1 : 0];
    if (tc.f > 0 && tc.shown) {
      const P = 1 / (tc.f * I.td);
      if (P > 0.6 && P < 9.5) {
        const x0 = (I.sc.hpos - 5) * (I.sc.mag ? 10 : 1) + 5;
        let xa = x0; while (xa < -0.01) xa += P;
        const xb = xa + P;
        if (xb <= 10) {
          const y = Math.max(-3.7, Math.min(3.2, tc.bot - 0.45));
          s += `<line x1="${xa}" y1="${y}" x2="${xb}" y2="${y}" stroke="${COL.accent}" stroke-width="0.06" marker-start="url(#ah-2c8a4a)" marker-end="url(#ah-2c8a4a)"/>
            <line x1="${xa}" y1="${y - 0.25}" x2="${xa}" y2="${tc.top}" stroke="${COL.accent}" stroke-width="0.04" stroke-dasharray="0.12 0.08"/>
            <line x1="${xb}" y1="${y - 0.25}" x2="${xb}" y2="${tc.top}" stroke="${COL.accent}" stroke-width="0.04" stroke-dasharray="0.12 0.08"/>`;
          s += lbl((xa + xb) / 2, y - 0.5, sol ? 'T = ' + fmt.num(P, 2) + ' div' : 'T = ? div', COL.accent);
        }
      }
    }
    const marker = c => `<marker id="ah-${c.slice(1)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
    return `<defs>${[COL.ch1, COL.ch2, COL.accent].map(marker).join('')}</defs>` + s;
  }

  /** Scale scritte sui bordi dello schermo (A): volt per CH1 a sinistra, CH2 a destra, tempo sotto */
  function scaleFrame(I, w) {
    const W = DIVX + 2 * MARGIN, k = w / W;          // mm per divisione
    const pad = 10, ph = (DIVY + 2 * MARGIN) * k;
    let s = '';
    const c1 = I.ch[0], c2 = I.ch[1];
    for (let j = -4; j <= 4; j++) {
      const y = pad + (MARGIN + 4 - j) * k;
      if (c1.shown) s += `<text x="${pad - 1.5}" y="${y + 1}" text-anchor="end" class="ps-ax" fill="${c1.color}">${esc(fmt.num((j - c1.pos) * c1.vdTip, 3))}</text>`;
      if (c2.shown) s += `<text x="${pad + w + 1.5}" y="${y + 1}" class="ps-ax" fill="${c2.color}">${esc(fmt.num((j - c2.pos) * c2.vdTip, 3))}</text>`;
    }
    for (let i = 0; i <= 10; i += 2) {
      const x = pad + (MARGIN + i) * k;
      s += `<text x="${x}" y="${pad + ph + 4.5}" text-anchor="middle" class="ps-ax">${esc(fmt.eng(i * I.td, 's', 2).replace(' ', ' '))}</text>`;
    }
    if (c1.shown) s += `<text x="0.5" y="${pad - 3}" class="ps-axt" fill="${c1.color}">CH1 (V)</text>`;
    if (c2.shown) s += `<text x="${pad + w + 1.5}" y="${pad - 3}" class="ps-axt" fill="${c2.color}">CH2 (V)</text>`;
    return { svg: s, pad, ph };
  }

  /* --- Oscilloscopio stilizzato --- */
  function scopeDrawing(I, img, x, y, w, o) {
    o = o || {};
    const sc = I.sc, sp = Lab.spec('scope'), m = Lab.models.active.scope;
    const noScreen = !img;
    const h = noScreen ? 50 : w * 0.47;
    const c1 = I.ch[0], c2 = I.ch[1];
    let s = `<g class="ps-inst">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${COL.panel}" stroke="${COL.ink}" stroke-width="0.5"/>
      <text x="${x + 3}" y="${y + 4.6}" class="ps-name">${esc(m.nome)}</text>`;
    let cx0, cw;
    if (noScreen) { cx0 = x + 3; cw = w - 6; }
    else {
      const scrW = w * 0.44, scrX = x + w * 0.035, scrY = y + 8;
      const scrH = scrW * (DIVY + 2 * MARGIN) / (DIVX + 2 * MARGIN);
      s += `<rect x="${scrX - 1.5}" y="${scrY - 1.5}" width="${scrW + 3}" height="${scrH + 3}" rx="2.5" fill="#cfccc4" stroke="${COL.ink}" stroke-width="0.3"/>
        <image href="${img}" x="${scrX}" y="${scrY}" width="${scrW}" height="${scrH}" preserveAspectRatio="none"/>`;
      cx0 = x + w * 0.5; cw = w * 0.48;
    }
    const col = k => cx0 + cw * (2 * k + 1) / 6;
    const r = Math.min(cw / 3 * 0.14, 6.5);
    const ky = y + (noScreen ? 16 : h * 0.3), ky2 = y + (noScreen ? 36 : h * 0.66);
    s += knob(col(0), ky, r, idxNorm(sp.vdiv, sc.ch[0].vdiv), 'VOLTS/DIV CH1', vtxt(c1.vd) + '/div', { color: COL.ch1 });
    s += knob(col(1), ky, r, idxNorm(sp.vdiv, sc.ch[1].vdiv), 'VOLTS/DIV CH2', vtxt(c2.vd) + '/div', { color: COL.ch2 });
    s += knob(col(2), ky, r, idxNorm(sp.tdiv, sc.tdiv), 'TIME/DIV', ttxt(I.td) + '/div');
    const r2 = r * 0.7;
    s += knob(col(0), ky2, r2, (sc.ch[0].pos + 6) / 12, 'POSIZIONE CH1', fmt.signed(sc.ch[0].pos, 2) + ' div', { color: COL.ch1 });
    s += knob(col(1), ky2, r2, (sc.ch[1].pos + 6) / 12, 'POSIZIONE CH2', fmt.signed(sc.ch[1].pos, 2) + ' div', { color: COL.ch2 });
    s += knob(col(2), ky2, r2, (sc.trig.level + 5) / 10, 'LEVEL', fmt.signed(sc.trig.level, 2) + ' div');
    // ingressi e riga di stato
    const iy = y + h - 4, ix1 = x + (noScreen ? 6 : w * 0.06), ix2 = x + (noScreen ? 30 : w * 0.22);
    if (o.inputs) { o.inputs.ch1 = [ix1, iy]; o.inputs.ch2 = [ix2, iy]; }
    s += `<circle cx="${ix1}" cy="${iy}" r="2" fill="#333"/><text x="${ix1 + 3}" y="${iy + 1}" class="ps-sm" fill="${COL.ch1}" font-weight="700">CH1 ${esc(c1.cpl)}</text>
      <circle cx="${ix2}" cy="${iy}" r="2" fill="#333"/><text x="${ix2 + 3}" y="${iy + 1}" class="ps-sm" fill="${COL.ch2}" font-weight="700">CH2 ${esc(c2.cpl)}</text>`;
    if (!noScreen) s += `<text x="${x + w * 0.5}" y="${iy + 1}" class="ps-sm">Modo ${esc(sc.xy ? 'X-Y' : sc.vmode)} · Trigger ${esc(sc.trig.source)}, ${sc.trig.slope === '+' ? 'salita' : 'discesa'}, ${esc(sc.trig.mode)}</text>`;
    return s + '</g>';
  }

  /* --- Generatore stilizzato --- */
  function genDrawing(I, x, y, w, o) {
    const h = 50, g = I.gen, sp = Lab.spec('gen'), m = Lab.models.active.gen;
    const d = G.display(I.f, sp.digits), unit = { 1: 'Hz', 1e3: 'kHz', 1e6: 'MHz' }[d.unit];
    const dw = w * 0.58, dy = y + 7.5, dh = 11;
    const att = (g.att20 ? 1 : 0) + (g.att20b ? 1 : 0) + (g.att40 ? 2 : 0);
    let s = `<g class="ps-inst">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${COL.panel}" stroke="${COL.ink}" stroke-width="0.5"/>
      <text x="${x + 3}" y="${y + 4.6}" class="ps-name">${esc(m.nome)}</text>
      <rect x="${x + 3}" y="${dy}" width="${dw}" height="${dh}" rx="1.5" fill="#16201a"/>
      <text x="${x + 3 + dw - 9}" y="${dy + 8.3}" text-anchor="end" class="ps-seg">${I.genOn ? esc(d.text.replace('.', ',')) : ''}</text>
      <text x="${x + 3 + dw - 8}" y="${dy + 8.3}" class="ps-unit">${I.genOn ? unit : ''}</text>
      <rect x="${x + w * 0.67}" y="${dy}" width="${w * 0.3}" height="${dh}" rx="1.5" fill="#fff" stroke="${COL.line}" stroke-width="0.3"/>
      ${shapeIcon(g, x + w * 0.82 - 6, dy + 1.8, 0.5)}
      <text x="${x + w * 0.82}" y="${dy + dh + 3.4}" text-anchor="middle" class="ps-sm">${esc(shapeName(g))}${att ? ' · −' + 20 * att + ' dB' : ''}</text>`;
    const r = 5, ky = y + 35;
    s += knob(x + w * 0.14, ky, r, Math.log(g.dial / sp.dialMin) / Math.log(sp.dialMax / sp.dialMin), 'FREQUENCY', fmt.eng(I.f, 'Hz', 3));
    s += knob(x + w * 0.38, ky, r, g.vpp / sp.vppMax, 'AMPLITUDE', fmt.num(G.amplitude(g), 3) + ' Vpp', { fill: '#cfe0f5' });
    s += knob(x + w * 0.62, ky, r, (g.offset + sp.offsetMax) / (2 * sp.offsetMax), 'OFFSET', g.offsetOn ? fmt.signed(G.offset(g), 3) + ' V' : 'off', { fill: '#cfe0f5' });
    const ox = x + w * 0.86, oy = y + 37;
    s += `<text x="${ox}" y="${oy - 4.5}" class="ps-sm" text-anchor="middle" font-weight="700">OUTPUT</text>
      <circle cx="${ox}" cy="${oy}" r="2.6" fill="#333"/><circle cx="${ox}" cy="${oy}" r="0.9" fill="#ccc"/>`;
    if (o && o.out) o.out.gen = [ox, oy];
    return s + '</g>';
  }

  /* --- Alimentatore stilizzato --- */
  function psuDrawing(I, x, y, w, o) {
    const h = 50, p = I.psu, P = Lab.PSU, m = Lab.models.active.psu, on = P.on(p);
    const box = (bx, lbl, v) => `<rect x="${bx}" y="${y + 7.5}" width="${w * 0.36}" height="11" rx="1.5" fill="#16201a"/>
      <text x="${bx + w * 0.36 - 6}" y="${y + 15.8}" text-anchor="end" class="ps-seg">${esc(v)}</text>
      <text x="${bx + w * 0.36 - 5}" y="${y + 15.8}" class="ps-unit">V</text>
      <text x="${bx}" y="${y + 6}" class="ps-sm" dy="-0.5">${lbl}</text>`;
    let s = `<g class="ps-inst">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${COL.panel}" stroke="${COL.ink}" stroke-width="0.5"/>
      <text x="${x + 3}" y="${y + 4.6}" class="ps-name">${esc(m.nome)}</text>
      ${box(x + 3, '', fmt.num(P.setV(p, 0), 3))}${box(x + w * 0.6, '', fmt.num(P.setV(p, 1), 3))}
      <text x="${x + w * 0.5}" y="${y + 12}" text-anchor="middle" class="ps-sm" font-weight="700" fill="${on ? COL.accent : '#9b2b1f'}">OUTPUT</text>
      <text x="${x + w * 0.5}" y="${y + 15.5}" text-anchor="middle" class="ps-sm" font-weight="700" fill="${on ? COL.accent : '#9b2b1f'}">${on ? 'ON' : 'OFF'}</text>`;
    const posts = (cx, lbl, neg) => `<rect x="${cx - 10}" y="${y + 24}" width="20" height="21" rx="2" fill="none" stroke="${COL.line}" stroke-width="0.3"/>
      <circle cx="${cx - 3.5}" cy="${y + h - 13}" r="2.6" fill="${neg || '#2e69c9'}"/><circle cx="${cx + 3.5}" cy="${y + h - 13}" r="2.6" fill="#e3392b"/>
      <text x="${cx}" y="${y + 29}" text-anchor="middle" class="ps-sm" font-weight="700">${lbl}</text>`;
    s += posts(x + w * 0.2, 'uscita A');
    s += posts(x + w * 0.5, 'fissa ' + fmt.num(p.fixed, 3) + ' V', '#303030');
    s += posts(x + w * 0.8, 'uscita B');
    if (o && o.out) { o.out.psuA = [x + w * 0.2 + 3.5, y + h - 13]; o.out.psuB = [x + w * 0.8 + 3.5, y + h - 13]; o.out.psuF = [x + w * 0.5 + 3.5, y + h - 13]; }
    return s + '</g>';
  }

  /* ---------------- Parti comuni del foglio ---------------- */
  function head(o, sub) {
    const date = new Date().toLocaleDateString('it-IT', { dateStyle: 'long' });
    return `<header class="ps-head">
      <div><h1>${esc(o.title || 'Misure all’oscilloscopio')}</h1><p>${esc(sub)}</p></div>
      <dl><dt>Studente</dt><dd>${esc(o.student || "") || "&nbsp;"}</dd><dt>Classe</dt><dd>${esc(o.klass || "") || "&nbsp;"}</dd><dt>Data</dt><dd>${esc(date)}</dd></dl>
    </header>`;
  }
  const notes = o => (o.notes ? `<section class="ps-notes"><h2>Note</h2><p>${esc(o.notes).replace(/\n/g, '<br>')}</p></section>` : '');
  const fill = (sol, v) => (sol ? `<b class="ps-sol">${esc(v)}</b>` : '<span class="ps-blank"></span>');

  function srcText(v) {
    return { gen: 'uscita del generatore', rcin: 'ingresso della rete RC (A)', rcout: 'uscita della rete RC (B)', sync: 'uscita TTL del generatore', cal: 'calibratore', psuA: 'alimentatore, uscita A', psuB: 'alimentatore, uscita B', psuF: 'alimentatore, uscita fissa', none: 'nulla' }[v] || v;
  }

  /* ---------------- Stile A: scheda di misura ---------------- */
  function styleA(s, o) {
    const I = info(s), img = o.img, sol = o.solutions;
    const w = 74, fr = scaleFrame(I, w);
    let h = head(o, 'Scheda di misura');
    h += `<div class="ps-a-top">
      <svg class="ps-a-screen" viewBox="0 0 ${w + 2 * fr.pad + 8} ${fr.ph + fr.pad + 7}" width="${w + 2 * fr.pad + 8}mm">
        <image href="${img}" x="${fr.pad}" y="${fr.pad}" width="${w}" height="${fr.ph}" preserveAspectRatio="none"/>${fr.svg}</svg>
      <aside class="ps-a-read"><h2>Come leggo lo schermo</h2>
        ${I.ch.filter(c => c.shown).map(c => `<p class="ps-a-rule" style="--c:${c.color}"><span class="ps-sq"></span><span>${c.n}${c.probe === 10 ? ' (sonda ×10)' : ''}: 1 quadretto in verticale = <b>${esc(vtxt(c.vdTip))}</b></span></p>`).join('')}
        <p class="ps-a-rule" style="--c:${COL.ink}"><span class="ps-sq ps-sq--h"></span><span>1 quadretto in orizzontale = <b>${esc(ttxt(I.td))}</b></span></p>
      </aside></div>`;
    // strumenti
    const out = {};
    h += `<h2 class="ps-a-h">Come erano regolati gli strumenti</h2><svg class="ps-a-inst" viewBox="0 0 186 51" width="170mm">
      ${scopeDrawing(I, null, 0, 0.5, 92)}
      ${genDrawing(I, 96, 0.5, 89.5, { out })}
    </svg>`;
    // misure da compilare
    const boxes = I.ch.filter(c => c.shown).map(c => {
      const P = c.f > 0 ? 1 / (c.f * I.td) : NaN;
      return `<div class="ps-a-box" style="--c:${c.color}"><h3>${c.n}</h3>
        <p>Vpp = ${fill(sol, fmt.num(c.ppDiv, 2))} div × ${fill(sol, vtxt(c.vdTip))}/div = ${fill(sol, vtxt(c.ppDiv * c.vdTip))}</p>
        <p>T = ${fill(sol, isFinite(P) ? fmt.num(P, 2) : '–')} div × ${fill(sol, ttxt(I.td))}/div = ${fill(sol, isFinite(P) ? ttxt(P * I.td) : '–')}</p>
        <p>f = 1 / T = ${fill(sol, c.f > 0 ? fmt.eng(c.f, 'Hz') : '–')}</p></div>`;
    }).join('');
    h += `<section class="ps-a-meas"><h2>Le mie misure</h2><div class="ps-a-boxes">${boxes}</div>
      <p class="ps-a-q">Il generatore indica ${esc(fmt.eng(I.f, 'Hz'))}, ${esc(fmt.num(G.amplitude(I.gen), 3))} Vpp. Le misure coincidono? ${fill(false)}${fill(false)}</p>
    </section>`;
    return h + notes(o);
  }

  /* ---------------- Stile B: banco disegnato ---------------- */
  function styleB(s, o) {
    const I = info(s), img = o.img, b = s.bench;
    let h = head(o, 'Il banco di misura');
    const out = {}, inp = {};
    let svg = `<svg class="ps-b-bench" viewBox="0 0 186 190" width="170mm">
      <rect x="0" y="0" width="186" height="190" rx="4" fill="#eef1f3"/>
      ${scopeDrawing(I, img, 4, 4, 178, { inputs: inp })}
      ${psuDrawing(I, 4, 98, 82, { out })}
      ${genDrawing(I, 96, 98, 86, { out })}`;
    // circuito RC (se usato) e cavi
    const usesRC = b.src.some(v => v === 'rcin' || v === 'rcout');
    const rcX = 96, rcY = 156;
    if (usesRC) {
      const lp = b.rcType === 'LP';
      svg += `<g class="ps-rc"><rect x="${rcX}" y="${rcY}" width="88" height="34" rx="2" fill="#fff" stroke="${COL.line}" stroke-width="0.3"/>
        <text x="${rcX + 3}" y="${rcY + 5}" class="ps-sm" font-weight="700">Rete RC ${lp ? 'passa-basso' : 'passa-alto'}</text>
        <path d="M${rcX + 10} ${rcY + 14} H${rcX + 30}" stroke="${COL.ink}" stroke-width="0.5"/>
        ${lp ? `<rect x="${rcX + 30}" y="${rcY + 11.5}" width="14" height="5" fill="none" stroke="${COL.ink}" stroke-width="0.5"/>` : `<path d="M${rcX + 36} ${rcY + 10} V${rcY + 18} M${rcX + 38} ${rcY + 10} V${rcY + 18} M${rcX + 30} ${rcY + 14} H${rcX + 36} M${rcX + 38} ${rcY + 14} H${rcX + 44}" stroke="${COL.ink}" stroke-width="0.5" fill="none"/>`}
        <path d="M${rcX + 44} ${rcY + 14} H${rcX + 64} V${rcY + 18}" stroke="${COL.ink}" stroke-width="0.5" fill="none"/>
        ${lp ? `<path d="M${rcX + 60} ${rcY + 19} H${rcX + 68} M${rcX + 60} ${rcY + 21} H${rcX + 68} M${rcX + 64} ${rcY + 21} V${rcY + 26}" stroke="${COL.ink}" stroke-width="0.5" fill="none"/>` : `<rect x="${rcX + 61.5}" y="${rcY + 18}" width="5" height="8" fill="none" stroke="${COL.ink}" stroke-width="0.5"/>`}
        <path d="M${rcX + 61} ${rcY + 26} H${rcX + 67} L${rcX + 64} ${rcY + 29} Z" fill="none" stroke="${COL.ink}" stroke-width="0.5"/>
        <circle cx="${rcX + 10}" cy="${rcY + 14}" r="1" fill="${COL.ink}"/><text x="${rcX + 8}" y="${rcY + 11}" class="ps-sm" font-weight="700">A</text>
        <circle cx="${rcX + 64}" cy="${rcY + 14}" r="1" fill="${COL.ink}"/><text x="${rcX + 66}" y="${rcY + 11}" class="ps-sm" font-weight="700">B</text>
        <text x="${rcX + 3}" y="${rcY + 31.5}" class="ps-sm">R = ${esc(fmt.eng(b.R, 'Ω'))}, C = ${esc(fmt.eng(b.C, 'F'))}, fc = ${esc(fmt.eng(1 / (2 * Math.PI * b.R * b.C), 'Hz'))}</text></g>`;
      out.rcin = [rcX + 10, rcY + 14]; out.rcout = [rcX + 64, rcY + 14];
    }
    // cavi: dall'ingresso dell'oscilloscopio scendono nel corridoio tra alimentatore e generatore
    [0, 1].forEach(i => {
      const src = b.src[i], to = inp['ch' + (i + 1)];
      const from = out[src] || (src === 'gen' || src === 'sync' ? out.gen : null);
      if (!from || !to) return;
      const c = I.ch[i].color, lane = 90 + i * 2.2, ybus = 93 + i * 2.2, ylow = 151 + i * 2.2;
      let d = `M${to[0]} ${to[1]} V${ybus} H${lane} V${ylow}`;
      if (from[1] > ylow) d += ` H${from[0]} V${from[1]}`;                 // circuito sotto
      else if (from[0] > lane) d += ` H${from[0] + (i ? 4 : 2)} V${from[1] + 3} H${from[0]} V${from[1]}`;   // generatore
      else d += ` H${from[0]} V${from[1]}`;                                 // alimentatore
      svg += `<path d="${d}" fill="none" stroke="${c}" stroke-width="0.9" stroke-linejoin="round" stroke-linecap="round"/>`;
      svg += `<text x="${i ? lane + 2 : to[0] + 1.5}" y="${ybus - 1}" class="ps-sm" fill="${c}" font-weight="700">cavo CH${i + 1}${b.probe[i] === 10 ? ' (sonda ×10)' : ''}</text>`;
    });
    if (usesRC && out.gen) svg += `<path d="M${out.gen[0]} ${out.gen[1] + 2.6} V${rcY - 3} H${out.rcin[0]} V${out.rcin[1]}" fill="none" stroke="#555" stroke-width="0.7" stroke-dasharray="1.4 0.9"/>`;
    svg += '</svg>';
    h += svg;
    // in breve
    const chips = [];
    I.ch.filter(c => c.shown).forEach(c => chips.push(`<span style="--c:${c.color}">${c.n}: ${esc(vtxt(c.vdTip))}/div, ${esc(c.cpl)}, collegato a ${esc(srcText(c.src))}</span>`));
    chips.push(`<span>Tempo: ${esc(ttxt(I.td))}/div</span>`);
    chips.push(`<span>Generatore: ${esc(shapeName(I.gen))}, ${esc(fmt.eng(I.f, 'Hz'))}, ${esc(fmt.num(G.amplitude(I.gen), 3))} Vpp</span>`);
    h += `<div class="ps-b-chips">${chips.join('')}</div>`;
    return h + notes(o);
  }

  /* ---------------- Stile C: schede riassuntive ---------------- */
  function styleC(s, o) {
    const I = info(s), img = o.img, sol = o.solutions;
    let h = head(o, 'Riepilogo della misura');
    h += `<div class="ps-c-top"><figure class="ps-c-screen">${screen(o.circuit ? 88 : 110, img, measureMarks(I, sol))}
      <figcaption>${I.ch.filter(c => c.shown).map(c => `<span style="color:${c.color}">${c.n} ${esc(vtxt(c.vdTip))}/div</span>`).join('')}<span>tempo ${esc(ttxt(I.td))}/div</span></figcaption></figure>
      <div class="ps-c-cards">
        <div class="ps-card"><h3>Generatore</h3>
          <svg viewBox="0 0 26 16" class="ps-card__ico">${shapeIcon(I.gen, 1, 0, 1, COL.accent)}</svg>
          <p class="ps-big">${esc(fmt.eng(I.f, 'Hz'))}</p>
          <p>${esc(shapeName(I.gen))}, <b>${esc(fmt.num(G.amplitude(I.gen), 3))} Vpp</b>${I.gen.offsetOn ? ', offset ' + esc(fmt.signed(G.offset(I.gen), 3)) + ' V' : ''}</p></div>
        <div class="ps-card"><h3>Oscilloscopio</h3>
          ${I.ch.filter(c => c.shown).map(c => `<p class="ps-mid" style="color:${c.color}">${c.n} ${esc(vtxt(c.vdTip))}/div <small>${esc(c.cpl)}</small></p>`).join('')}
          <p class="ps-mid">${esc(ttxt(I.td))}/div</p>
          <p>Trigger ${esc(I.sc.trig.source)}, fronte di ${I.sc.trig.slope === '+' ? 'salita' : 'discesa'}, ${esc(I.sc.trig.mode)}</p></div>
        <div class="ps-card"><h3>Alimentatore</h3>
          <p class="ps-mid">A ${esc(fmt.num(Lab.PSU.setV(I.psu, 0), 3))} V · B ${esc(fmt.num(Lab.PSU.setV(I.psu, 1), 3))} V</p>
          <p>${Lab.PSU.on(I.psu) ? 'uscite accese' : 'uscite spente'}</p></div>
      </div></div>`;
    // calcolo passo per passo
    const steps = I.ch.filter(c => c.shown).map(c => {
      const P = c.f > 0 ? 1 / (c.f * I.td) : NaN;
      return `<div class="ps-step" style="--c:${c.color}"><h4>${c.n} – collegato a ${esc(srcText(c.src))}</h4>
        <ol>
          <li><span>Conto i quadretti tra picco e picco</span> ${fill(sol, fmt.num(c.ppDiv, 2) + ' div')}</li>
          <li><span>Moltiplico per i volt di un quadretto</span> ${fill(sol, fmt.num(c.ppDiv, 2) + ' × ' + vtxt(c.vdTip) + ' = ' + vtxt(c.ppDiv * c.vdTip))}</li>
          ${isFinite(P) && c.f > 0 ? `<li><span>Conto i quadretti di un periodo</span> ${fill(sol, fmt.num(P, 2) + ' div')}</li>
          <li><span>T = quadretti × tempo di un quadretto</span> ${fill(sol, fmt.num(P, 2) + ' × ' + ttxt(I.td) + ' = ' + ttxt(P * I.td))}</li>
          <li><span>f = 1 / T</span> ${fill(sol, fmt.eng(c.f, 'Hz'))}</li>` : ''}
        </ol></div>`;
    }).join('');
    h += `<section class="ps-c-steps"><h2>Dal disegno ai numeri</h2><div class="ps-c-grid">${steps}</div></section>`;
    if (o.circuit) h += circuitSection(I, s, sol);
    return h + notes(o);
  }

  /* ---------------- Il circuito (dettagli per la pagina di riepilogo) ---------------- */
  function circuitSection(I, s, sol) {
    const b = s.bench, usesRC = b.src.some(v => v === 'rcin' || v === 'rcout');
    const conn = I.ch.filter(c => c.shown).map(c => `<li style="color:${c.color}"><b>${c.n}</b> collegato a ${esc(srcText(c.src))}${c.probe === 10 ? ', sonda ×10' : ''}, accoppiamento ${esc(c.cpl)}</li>`).join('');
    if (!usesRC) {
      return `<section class="ps-circ"><h2>Il circuito</h2><p>Nessuna rete RC collegata: le sonde misurano direttamente gli strumenti.</p><ul class="ps-circ__conn">${conn}</ul></section>`;
    }
    const lp = b.rcType === 'LP', R = b.R, C = b.C, tau = R * C, fc = 1 / (2 * Math.PI * tau);
    const f = I.f, x = f / fc;
    const H = lp ? 1 / Math.sqrt(1 + x * x) : x / Math.sqrt(1 + x * x);
    const phi = (lp ? -Math.atan(x) : Math.atan(1 / x)) * 180 / Math.PI;
    const T = 1 / f, dt = Math.abs(phi) / 360 * T;
    const dB = 20 * Math.log10(H);
    // misure dalla simulazione: canale sul punto A e canale sul punto B
    const chA = I.ch.find(c => c.src === 'rcin' || c.src === 'gen'), chB = I.ch.find(c => c.src === 'rcout');
    const vA = chA ? chA.ppDiv * chA.vdTip : NaN, vB = chB ? chB.ppDiv * chB.vdTip : NaN;
    const ratio = vB / vA;
    const dtDiv = dt / I.td;
    const num = (v, d) => fmt.num(v, d || 3);

    // schema (massa a triangolino vuoto)
    const g = 'stroke="#1d2731" stroke-width="0.5" fill="none"';
    const series = lp
      ? `<rect x="30" y="9.5" width="14" height="5" ${g}/><text x="37" y="6.5" text-anchor="middle" class="ps-sm">R = ${esc(fmt.eng(R, 'Ω'))}</text>`
      : `<path d="M36 7 V17 M38.5 7 V17" ${g}/><text x="37" y="4.8" text-anchor="middle" class="ps-sm">C = ${esc(fmt.eng(C, 'F'))}</text>`;
    const shunt = lp
      ? `<path d="M60 19 H68 M60 21.4 H68" ${g}/><text x="69" y="22" class="ps-sm">C = ${esc(fmt.eng(C, 'F'))}</text>`
      : `<rect x="61.5" y="16" width="5" height="9" ${g}/><text x="69" y="22" class="ps-sm">R = ${esc(fmt.eng(R, 'Ω'))}</text>`;
    const schem = `<svg viewBox="0 0 92 38" width="58mm" class="ps-circ__sch">
      <circle cx="10" cy="24" r="5" ${g}/><path d="M7 24 c1 -3 2 -3 3 0 s2 3 3 0" ${g}/>
      <text x="17" y="26" class="ps-sm">GEN</text>
      <path d="M10 19 V12 H${lp ? 30 : 36} M${lp ? 44 : 38.5} 12 H64 V${lp ? 19 : 16} M64 ${lp ? 21.4 : 25} V31 M10 29 V31" ${g}/>
      ${series}${shunt}
      <path d="M7 31 H13 L10 35 Z M61 31 H67 L64 35 Z" ${g}/>
      <circle cx="22" cy="12" r="0.9" fill="#1d2731"/><text x="20.5" y="9.5" class="ps-sm" font-weight="700">A</text>
      <circle cx="64" cy="12" r="0.9" fill="#1d2731"/><text x="65.5" y="9.5" class="ps-sm" font-weight="700">B</text>
      ${chA ? `<text x="20" y="${chA.i ? 3 : 3}" class="ps-sm" font-weight="700" fill="${chA.color}">${chA.n}</text>` : ''}
      ${chB ? `<text x="62" y="3" class="ps-sm" font-weight="700" fill="${chB.color}">${chB.n}</text>` : ''}
    </svg>`;

    const rows = [
      ['Rapporto V<sub>B</sub> / V<sub>A</sub>', num(H, 3) + ' (' + fmt.signed(dB, 3) + ' dB)', isFinite(ratio) ? num(ratio, 3) : '–'],
      ['Sfasamento φ', fmt.signed(phi, 3) + '°', fmt.signed(phi, 2) + '°'],
      ['Ritardo Δt = |φ| / 360° · T', fmt.eng(dt, 's'), fmt.eng(dt, 's') + ' (' + num(dtDiv, 2) + ' div)']
    ];
    return `<section class="ps-circ"><h2>Il circuito: rete RC ${lp ? 'passa-basso' : 'passa-alto'}</h2>
      <div class="ps-circ__top">${schem}
        <div class="ps-circ__f">
          <p>Costante di tempo <span class="ps-eq">τ = R · C = ${esc(fmt.eng(R, 'Ω'))} · ${esc(fmt.eng(C, 'F'))} = <b>${esc(fmt.eng(tau, 's'))}</b></span></p>
          <p>Frequenza di taglio <span class="ps-eq">f<sub>c</sub> = 1 / (2π · R · C) = <b>${esc(fmt.eng(fc, 'Hz'))}</b></span></p>
          <p>Frequenza del generatore <span class="ps-eq">f = <b>${esc(fmt.eng(f, 'Hz'))}</b>, cioè f / f<sub>c</sub> = <b>${esc(num(x, 3))}</b></span></p>
          <p class="ps-circ__note">${x < 0.5 ? (lp ? 'f è molto sotto la frequenza di taglio: il segnale passa quasi intero.' : 'f è molto sotto la frequenza di taglio: il segnale viene attenuato molto.')
            : x > 2 ? (lp ? 'f è molto sopra la frequenza di taglio: il segnale viene attenuato molto.' : 'f è molto sopra la frequenza di taglio: il segnale passa quasi intero.')
            : 'f è vicina alla frequenza di taglio: a f = f<sub>c</sub> il rapporto vale 0,707 (−3 dB) e lo sfasamento ' + (lp ? '−45°' : '+45°') + '.'}</p>
          <p class="ps-circ__law">Formule: ${lp ? '|H| = 1 / √(1 + (f/f<sub>c</sub>)²),&nbsp; φ = −arctan(f/f<sub>c</sub>)' : '|H| = (f/f<sub>c</sub>) / √(1 + (f/f<sub>c</sub>)²),&nbsp; φ = +arctan(f<sub>c</sub>/f)'}. ${lp ? 'L’uscita B è in ritardo rispetto ad A.' : 'L’uscita B è in anticipo rispetto ad A.'}</p>
        </div></div>
      <table class="ps-circ__tbl"><thead><tr><th></th><th>Teoria (formule)</th><th>Misura sullo schermo</th></tr></thead>
        <tbody>${rows.map(r => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td><td>${sol ? '<b class="ps-sol">' + esc(r[2]) + '</b>' : '<span class="ps-blank"></span>'}</td></tr>`).join('')}</tbody></table>
    </section>`;
  }

  /* ---------------- Stile BC: banco disegnato + riepilogo (stile predefinito) ---------------- */
  function styleBC(s, o) {
    return sheet('B', styleB(s, o)) + sheet('C', styleC(s, Object.assign({}, o, { notes: '', circuit: true })));
  }

  /* Un foglio A4: contenuto + piè di pagina con logo e copyright, spinto in fondo.
     Il piè di pagina è nel flusso della pagina (non «fixed»): Safari stampa gli elementi
     fissi una sola volta. */
  function sheet(id, html) {
    return `<section class="ps-sheet"><div class="ps ps--${id}">${html}</div>${Lab.printFoot()}</section>`;
  }
  Lab.printSheet = sheet;
  Lab.printFoot = function () {
    const tpl = document.querySelector('.print-foot');
    return `<footer class="ps-foot">${tpl ? tpl.innerHTML : '© 2026 prof. Pasquale Naclerio'}</footer>`;
  };

  Lab.printStyles = {
    list: [
      { id: 'BC', nome: 'Banco disegnato + riepilogo', fn: styleBC, wrap: false },
      { id: 'A', nome: 'Scheda di misura', fn: styleA },
      { id: 'B', nome: 'Banco disegnato', fn: styleB },
      { id: 'C', nome: 'Schede riassuntive', fn: styleC }
    ],
    build(id, o) {
      const st = this.list.find(x => x.id === id);
      if (!st) return null;
      return st.wrap === false ? st.fn(Lab.state, o) : sheet(id, st.fn(Lab.state, o));
    }
  };
})(window.Lab = window.Lab || {});
