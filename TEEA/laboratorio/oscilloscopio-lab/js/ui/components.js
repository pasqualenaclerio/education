/*
 * components.js — Comandi del pannello: manopole, pulsanti, deviatori a levetta, LED,
 * display a 7 segmenti. Ogni comando è legato a un "percorso" nello stato, ad esempio
 * 'scope.ch.0.vdiv': legge e scrive direttamente Lab.state.
 *
 * Uso delle manopole: trascina in alto o a destra (senso orario), rotella del mouse,
 * frecce da tastiera; Maiusc = regolazione fine; doppio clic = valore iniziale.
 */
(function (Lab) {
  'use strict';
  const U = Lab.ui = Lab.ui || {};
  U.comps = [];
  U.owner = null;     // strumento che sta creando i comandi (serve a toglierli al cambio di modello)
  U.register = c => { c._owner = U.owner; U.comps.push(c); return c; };
  U.dispose = owner => { U.comps = U.comps.filter(c => c._owner !== owner); };
  U.renderAll = () => { for (const c of U.comps) c.render(); };
  U.emit = path => { if (U.onChange) U.onChange(path); };

  const get = p => Lab.getPath(Lab.state, p);
  const set = (p, v) => Lab.setPath(Lab.state, p, v);
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  U.el = el;

  /* ---------------- Manopola ---------------- */
  function ticks(n, sweep) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-50 -50 100 100');
    svg.setAttribute('class', 'knob__ticks');
    svg.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) {
      const a = (-sweep / 2 + sweep * i / (n - 1)) * Math.PI / 180;
      const r0 = 41, r1 = (i === 0 || i === n - 1) ? 50 : 47;
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (r0 * Math.sin(a)).toFixed(2));
      l.setAttribute('y1', (-r0 * Math.cos(a)).toFixed(2));
      l.setAttribute('x2', (r1 * Math.sin(a)).toFixed(2));
      l.setAttribute('y2', (-r1 * Math.cos(a)).toFixed(2));
      svg.appendChild(l);
    }
    return svg;
  }

  /**
   * o: { label, path, size: 's'|'m'|'l', cap: 'red'|'trim'|'alu'|'hameg'|'blue',
   *      steps: [valori] (lo stato contiene l'indice), list: [valori] (lo stato contiene il valore,
   *      la manopola scatta tra i valori dell'elenco), reverse (orario = elemento precedente),
   *      min, max, log, snap (valore con "scatto"), format(v), aux (valore nascondibile), title,
   *      alt: { …stesse opzioni… } e altWhen(): finché altWhen() è vero la manopola regola
   *      un'altra grandezza (ad es. il VAR dell'HM407),
   *      enter(testo) → vero/falso: imposta lo stato da sé (ad es. la frequenza, che cambia gamma
   *      e manopola insieme); parse(testo) → valore: come leggere un valore scritto da tastiera (facoltativo; senza,
   *      vale il numero con prefissi SI, e per le manopole da 0 a 1 il numero è in percentuale) }
   *
   * Con il tasto «Scrivi i valori» attivo (classe kbd-entry sul body) il valore sotto la
   * manopola diventa un campo: clic, scrivi, Invio. Esc annulla.
   */
  const nearestIdx = (arr, v) => arr.reduce((bi, x, i) =>
    Math.abs(Math.log(x / v)) < Math.abs(Math.log(arr[bi] / v)) ? i : bi, 0);
  U.nearest = (arr, v) => arr[nearestIdx(arr, v)];

  function Knob(mount, o) {
    this.base = o = Object.assign({ size: 'm', sweep: 300, min: 0, max: 1 }, o);
    if (o.alt) this.altO = Object.assign({}, o, { steps: null, list: null, reverse: false, log: false, snap: undefined, alt: null }, o.alt);
    const root = this.root = el('div', 'knob knob--' + o.size + (o.cap ? ' knob--' + o.cap : '') + (o.cls ? ' ' + o.cls : ''));
    root.appendChild(el('span', 'knob__label', o.label));
    const body = this.body = el('div', 'knob__body');
    body.tabIndex = 0;
    body.setAttribute('role', 'slider');
    body.setAttribute('aria-label', o.aria || o.label.replace(/\n/g, ' '));
    body.setAttribute('aria-valuemin', '0');
    body.setAttribute('aria-valuemax', '100');
    if (o.title) body.title = o.title;
    const arr = o.steps || o.list;
    body.appendChild(ticks(arr ? arr.length : 11, o.sweep));
    this.cap = el('div', 'knob__cap');
    this.cap.appendChild(el('span', 'knob__mark'));
    body.appendChild(this.cap);
    root.appendChild(body);
    this.out = el('output', 'knob__value' + (o.aux ? ' knob__value--aux' : ''));
    root.appendChild(this.out);
    this.entry();
    mount.appendChild(root);
    this.bind();
    U.register(this);
    this.render();
  }

  Object.defineProperty(Knob.prototype, 'o', {
    get() { return this.altO && this.base.altWhen && this.base.altWhen() ? this.altO : this.base; }
  });

  Knob.prototype.value = function () { return get(this.o.path); };

  Knob.prototype.toNorm = function (v) {
    const o = this.o;
    if (o.list) v = nearestIdx(o.list, v);
    const arr = o.steps || o.list;
    if (arr) { const n = arr.length - 1; return o.reverse ? 1 - v / n : v / n; }
    if (o.log) return Math.log(v / o.min) / Math.log(o.max / o.min);
    return (v - o.min) / (o.max - o.min);
  };

  Knob.prototype.fromNorm = function (n) {
    const o = this.o;
    n = clamp01(n);
    const arr = o.steps || o.list;
    if (arr) {
      const N = arr.length - 1, i = Math.round(o.reverse ? (1 - n) * N : n * N);
      return o.list ? o.list[i] : i;
    }
    let v = o.log ? o.min * Math.pow(o.max / o.min, n) : o.min + n * (o.max - o.min);
    if (o.snap !== undefined && Math.abs(v - o.snap) < (o.max - o.min) * 0.012) v = o.snap;
    return v;
  };

  Knob.prototype.setNorm = function (n) {
    const v = this.fromNorm(n);
    if (v !== this.value()) { set(this.o.path, v); U.emit(this.o.path); }
  };

  Knob.prototype.nudge = function (k, fine) {
    const o = this.o, n = this.toNorm(this.value()), arr = o.steps || o.list;
    if (arr) {
      const N = arr.length - 1;
      this.setNorm(n + Math.sign(k) * (Math.abs(k) >= 10 ? 3 : 1) / N);
    } else {
      this.setNorm(n + k * (fine ? 0.001 : 0.01));
    }
  };

  Knob.prototype.bind = function () {
    const b = this.body;
    let drag = null;
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      b.setPointerCapture(e.pointerId);
      b.focus();
      drag = { x: e.clientX, y: e.clientY, n: this.toNorm(this.value()) };
      b.classList.add('is-drag');
      e.preventDefault();
    });
    b.addEventListener('pointermove', e => {
      if (!drag) return;
      const d = (e.clientX - drag.x) - (e.clientY - drag.y), o = this.o, arr = o.steps || o.list;
      if (arr) this.setNorm(drag.n + Math.round(d / 14) / (arr.length - 1));
      else this.setNorm(drag.n + d / (e.shiftKey ? 1800 : 260));
    });
    const end = () => { drag = null; b.classList.remove('is-drag'); };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('wheel', e => {
      e.preventDefault();
      this.nudge(e.deltaY < 0 ? 1 : -1, e.shiftKey);
    }, { passive: false });
    b.addEventListener('keydown', e => {
      const map = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 };
      if (e.key in map) { e.preventDefault(); this.nudge(map[e.key], e.shiftKey); }
      else if (e.key === 'Home') { e.preventDefault(); this.setNorm(0); }
      else if (e.key === 'End') { e.preventDefault(); this.setNorm(1); }
    });
    b.addEventListener('dblclick', () => {
      const o = this.o;
      let d = Lab.getPath(Lab.defaults, o.path);
      if (d !== undefined && o.list) d = U.nearest(o.list, d);
      if (d !== undefined) { set(o.path, d); U.emit(o.path); }
    });
  };

  /* Valore scritto da tastiera → valore della manopola (NaN se non valido) */
  Knob.prototype.parseText = function (txt) {
    const o = this.o;
    if (o.parse) return o.parse(txt);
    if (/^\s*cal\s*$/i.test(txt) && o.min === 0) return 0;
    let v = Lab.fmt.parseQty(txt);
    if (!isFinite(v)) return NaN;
    if (!(o.steps || o.list) && o.min === 0 && o.max === 1) v /= 100;   // manopole da 0 a 1: percentuale
    return v;
  };

  /** Applica un valore scritto: scatta sulla scala o viene limitato alla corsa della manopola */
  Knob.prototype.setText = function (txt) {
    const o = this.o;
    if (o.enter) { if (!o.enter(txt)) return false; U.emit(o.path); return true; }
    let v = this.parseText(txt);
    if (!isFinite(v)) return false;
    if (o.list) v = U.nearest(o.list, Math.abs(v) || o.list[0]);
    else if (o.steps) return false;
    else v = Math.max(o.min, Math.min(o.max, v));
    set(o.path, v);
    U.emit(o.path);
    return true;
  };

  Knob.prototype.entry = function () {
    const out = this.out;
    let input = null;
    const open = () => {
      if (input || !document.body.classList.contains('kbd-entry')) return;
      input = el('input', 'knob__edit');
      input.type = 'text';
      input.value = out.textContent;
      input.setAttribute('aria-label', 'Scrivi il valore di ' + (this.base.aria || this.base.label || 'questa manopola').replace(/\n/g, ' '));
      out.after(input);
      out.hidden = true;
      input.focus();
      input.select();
      const close = apply => {
        if (!input) return;
        if (apply && input.value.trim() !== out.textContent.trim() && !this.setText(input.value)) {
          input.classList.add('is-bad');
          if (apply === 'enter') return;            // resta aperto per correggere
        }
        const box = input;
        input = null;                 // prima di rimuoverlo: la rimozione fa scattare 'blur'
        out.hidden = false;
        box.remove();
      };
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); close('enter'); }
        if (e.key === 'Escape') { e.preventDefault(); close(false); this.body.focus(); }
        e.stopPropagation();
      });
      input.addEventListener('input', () => input.classList.remove('is-bad'));
      input.addEventListener('blur', () => close('blur'));
    };
    out.addEventListener('click', open);
    out.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  };

  Knob.prototype.render = function () {
    const v = this.value(), n = clamp01(this.toNorm(v));
    this.cap.style.transform = 'rotate(' + (-this.o.sweep / 2 + n * this.o.sweep).toFixed(1) + 'deg)';
    const txt = this.o.format ? this.o.format(v) : '';
    if (this.out.textContent !== txt) this.out.textContent = txt;
    this.body.setAttribute('aria-valuenow', String(Math.round(n * 100)));
    this.body.setAttribute('aria-valuetext', txt);
    this.root.classList.toggle('is-alt', this.o !== this.base);
  };

  /* ---------------- Pulsante ---------------- */
  /**
   * o: { label | html, path, value (pulsante di un gruppo), values: [a, b] (alterna due valori),
   *      momentary (attivo solo mentre è premuto), onPress() (può restituire il percorso cambiato),
   *      onLong() (pressione lunga, oppure Maiusc + clic), isOn() (stato della spia),
   *      led: 'red'|'green'|'amber', caption(), disabled(), title, aria }
   * Senza value/values il pulsante alterna true/false.
   */
  function Button(mount, o) {
    this.o = o;
    const root = el('div', 'pb' + (o.cls ? ' ' + o.cls : ''));
    if (o.led) { this.led = el('span', 'led led--' + o.led); root.appendChild(this.led); }
    const btn = this.btn = el('button', 'pb__btn', o.html || o.label);
    btn.type = 'button';
    if (o.title) btn.title = o.title;
    if (o.aria) btn.setAttribute('aria-label', o.aria);
    root.appendChild(btn);
    if (o.caption) { this.cap = el('span', 'pb__cap'); root.appendChild(this.cap); }
    mount.appendChild(root);

    if (o.momentary) {
      const on = e => {
        if (e) e.preventDefault();
        if (!get(o.path)) { set(o.path, true); U.emit(o.path); }
      };
      const off = () => { if (get(o.path)) { set(o.path, false); U.emit(o.path); } };
      btn.addEventListener('pointerdown', e => { btn.setPointerCapture(e.pointerId); on(e); });
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') on(e); });
      btn.addEventListener('keyup', off);
      btn.addEventListener('blur', off);
    } else if (o.onLong) {
      let timer = null, fired = false;
      const long = () => { fired = true; const p = o.onLong(); U.emit(p || '*'); };
      btn.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        fired = false;
        clearTimeout(timer);
        timer = setTimeout(long, 650);
      });
      const cancel = () => clearTimeout(timer);
      btn.addEventListener('pointerup', cancel);
      btn.addEventListener('pointerleave', cancel);
      btn.addEventListener('pointercancel', cancel);
      btn.addEventListener('click', e => {
        if (fired) { fired = false; return; }
        if (e.shiftKey) { long(); fired = false; return; }
        this.press();
      });
    } else {
      btn.addEventListener('click', () => this.press());
    }
    U.register(this);
    this.render();
  }

  Button.prototype.active = function () {
    const o = this.o;
    if (o.isOn) return !!o.isOn();
    if (!o.path) return false;
    const v = get(o.path);
    if (o.values) return v === o.values[1];
    if ('value' in o) return v === o.value;
    return !!v;
  };

  Button.prototype.press = function () {
    const o = this.o;
    if (o.onPress) { const p = o.onPress(); if (!o.path) { U.emit(p || '*'); return; } }
    if (!o.path) return;
    const cur = get(o.path);
    let v;
    if (o.values) v = cur === o.values[1] ? o.values[0] : o.values[1];
    else if ('value' in o) v = o.value;
    else v = !cur;
    if (v !== cur) { set(o.path, v); U.emit(o.path); }
  };

  Button.prototype.render = function () {
    const a = this.active(), o = this.o;
    if (!o.noPress) this.btn.setAttribute('aria-pressed', String(a));
    if (this.led) this.led.classList.toggle('is-on', a);
    if (this.cap) this.cap.textContent = o.caption();
    if (o.disabled) this.btn.disabled = o.disabled();
  };

  /* Gruppo di pulsanti a scelta esclusiva */
  function group(mount, o) {
    const root = el('div', 'grp' + (o.cls ? ' ' + o.cls : ''));
    if (o.title) root.appendChild(el('span', 'grp__title', o.title));
    const row = el('div', 'grp__row');
    row.setAttribute('role', 'group');
    if (o.title) row.setAttribute('aria-label', o.aria || o.title);
    root.appendChild(row);
    o.options.forEach(op => new Button(row, {
      path: o.path, value: op.value, label: op.label, html: op.html, led: o.led, title: op.title, aria: op.aria
    }));
    mount.appendChild(root);
    return root;
  }

  /* ---------------- Deviatore a levetta (AC / GND / DC) ---------------- */
  function Lever(mount, o) {
    this.o = o;
    const root = el('div', 'lever');
    if (o.title) root.appendChild(el('span', 'lever__title', o.title));
    const body = el('div', 'lever__body');
    const slot = this.slot = el('button', 'lever__slot');
    slot.type = 'button';
    slot.setAttribute('aria-label', o.aria || o.title);
    this.handle = el('span', 'lever__handle');
    slot.appendChild(this.handle);
    const labels = el('div', 'lever__labels');
    this.labels = o.options.map(op => {
      const b = el('button', 'lever__opt', op.label);
      b.type = 'button';
      b.tabIndex = -1;
      b.addEventListener('click', () => this.pick(op.value));
      labels.appendChild(b);
      return b;
    });
    slot.addEventListener('click', () => this.move(1, true));
    slot.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); this.move(-1); }
      if (e.key === 'ArrowDown') { e.preventDefault(); this.move(1); }
    });
    body.append(slot, labels);
    root.appendChild(body);
    mount.appendChild(root);
    U.register(this);
    this.render();
  }
  Lever.prototype.index = function () { return this.o.options.findIndex(op => op.value === get(this.o.path)); };
  Lever.prototype.pick = function (v) { if (get(this.o.path) !== v) { set(this.o.path, v); U.emit(this.o.path); } };
  Lever.prototype.move = function (d, wrap) {
    const n = this.o.options.length;
    let i = this.index() + d;
    if (wrap) i = (i + n) % n; else i = Math.max(0, Math.min(n - 1, i));
    this.pick(this.o.options[i].value);
  };
  Lever.prototype.render = function () {
    const i = this.index(), n = this.o.options.length;
    this.handle.style.setProperty('--pos', String(i / (n - 1)));
    this.labels.forEach((b, k) => b.classList.toggle('is-sel', k === i));
    this.slot.setAttribute('aria-valuetext', this.o.options[i] ? this.o.options[i].label : '');
    this.slot.title = (this.o.aria || this.o.title) + ': ' + (this.o.options[i] ? this.o.options[i].label : '');
  };

  /* ---------------- Spia luminosa ---------------- */
  /* o: { label, color, title, on() (se c'è, la spia si aggiorna da sola), cls } */
  function Led(mount, o) {
    const root = el('div', 'ind' + (o.cls ? ' ' + o.cls : ''));
    this.l = el('span', 'led led--' + o.color);
    root.append(this.l);
    if (o.label != null) root.append(el('span', 'ind__label', o.label));
    if (o.title) root.title = o.title;
    mount.appendChild(root);
    this.on = false;
    if (o.on) { this.render = () => this.set(o.on()); U.register(this); this.render(); }
  }
  Led.prototype.set = function (on) {
    on = !!on;
    if (on !== this.on) { this.on = on; this.l.classList.toggle('is-on', on); }
  };

  /* ---------------- Display a 7 segmenti ---------------- */
  const SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg',
    '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': ''
  };
  function hseg(x0, x1, y) { return `${x0},${y} ${x0 + 2.5},${y - 2.5} ${x1 - 2.5},${y - 2.5} ${x1},${y} ${x1 - 2.5},${y + 2.5} ${x0 + 2.5},${y + 2.5}`; }
  function vseg(x, y0, y1) { return `${x},${y0} ${x + 2.5},${y0 + 2.5} ${x + 2.5},${y1 - 2.5} ${x},${y1} ${x - 2.5},${y1 - 2.5} ${x - 2.5},${y0 + 2.5}`; }
  const SHAPES = {
    a: hseg(6, 26, 4), g: hseg(6, 26, 26), d: hseg(6, 26, 48),
    f: vseg(4, 6, 24), b: vseg(28, 6, 24), e: vseg(4, 28, 46), c: vseg(28, 28, 46)
  };

  function SevenSeg(mount, n) {
    this.n = n;
    this.digits = [];
    const wrap = el('div', 'seg');
    wrap.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '-2 0 38 52');
      svg.setAttribute('class', 'seg__digit');
      const gEl = document.createElementNS(NS, 'g');
      gEl.setAttribute('transform', 'skewX(-6) translate(4 0)');
      const d = {};
      for (const k of Object.keys(SHAPES)) {
        const p = document.createElementNS(NS, 'polygon');
        p.setAttribute('points', SHAPES[k]);
        gEl.appendChild(p);
        d[k] = p;
      }
      const dp = document.createElementNS(NS, 'circle');
      dp.setAttribute('cx', '33'); dp.setAttribute('cy', '48'); dp.setAttribute('r', '2.4');
      gEl.appendChild(dp);
      d.dp = dp;
      svg.appendChild(gEl);
      wrap.appendChild(svg);
      this.digits.push(d);
    }
    mount.appendChild(wrap);
  }
  SevenSeg.prototype.show = function (str) {
    const cells = [];
    for (const ch of String(str)) {
      if (ch === '.' || ch === ',') { if (cells.length) cells[cells.length - 1].dp = true; }
      else cells.push({ ch, dp: false });
    }
    while (cells.length < this.n) cells.unshift({ ch: ' ', dp: false });
    cells.slice(-this.n).forEach((c, i) => {
      const d = this.digits[i], on = SEG[c.ch] || '';
      for (const k of 'abcdefg') d[k].classList.toggle('on', on.indexOf(k) >= 0);
      d.dp.classList.toggle('on', c.dp);
    });
  };

  /* ---------------- Collegamento di controlli HTML nativi (select, range, checkbox) ---------------- */
  U.bindNative = function (root) {
    root.querySelectorAll('[data-bind]').forEach(input => {
      const path = input.dataset.bind, num = input.dataset.type === 'number';
      const comp = {
        render() {
          const v = get(path);
          if (input.type === 'checkbox') input.checked = !!v;
          else if (String(v) !== input.value) input.value = String(v);
        }
      };
      const ev = input.tagName === 'SELECT' || input.type === 'checkbox' ? 'change' : 'input';
      input.addEventListener(ev, () => {
        let v = input.type === 'checkbox' ? input.checked : input.value;
        if (num) v = parseFloat(v);
        set(path, v);
        U.emit(path);
      });
      U.register(comp);
      comp.render();
    });
  };

  U.Knob = Knob;
  U.Button = Button;
  U.group = group;
  U.Lever = Lever;
  U.Led = Led;
  /* Colonna di spie con etichetta (ad es. sorgente di trigger dell'HM407).
     o: { items: [{ label, on(), title }], color, cls, title } */
  U.ledList = function (mount, o) {
    const root = el('div', 'ledlist' + (o.cls ? ' ' + o.cls : ''));
    if (o.title) root.appendChild(el('span', 'ledlist__title', o.title));
    o.items.forEach(it => new Led(root, { label: it.label, color: o.color || 'green', on: it.on, title: it.title, cls: 'ledlist__item' }));
    mount.appendChild(root);
    return root;
  };
  U.SevenSeg = SevenSeg;
})(window.Lab = window.Lab || {});
