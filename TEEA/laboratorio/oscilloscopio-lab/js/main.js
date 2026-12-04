/*
 * main.js — Avvio: crea motore e strumenti (dal modello scelto), poi esegue il ciclo di animazione.
 */
(function (Lab) {
  'use strict';
  const $ = id => document.getElementById(id);
  const M = () => Lab.models;

  function onChange(path) {
    if (path === 'scope.trig.mode') Lab.engine.setTrigMode(Lab.state.scope.trig.mode);
    Lab.engine.invalidate();
    Lab.ui.renderAll();
    Lab.controls.refresh();
    Lab.bench.refresh();
  }

  /* ---------- Modelli degli strumenti ---------- */

  /** Adatta le regolazioni al modello in uso (scale a scatti, limiti, comandi che non ha) */
  function normalize(kind) {
    const def = M().active[kind], s = Lab.state, sp = def.specs, U = Lab.ui;
    if (kind === 'scope') {
      s.scope.ch.forEach(c => { c.vdiv = U.nearest(sp.vdiv, c.vdiv); });
      s.scope.tdiv = U.nearest(sp.tdiv, s.scope.tdiv);
    }
    if (kind === 'gen') {
      s.gen.vpp = Math.max(0, Math.min(sp.vppMax, s.gen.vpp));
      s.gen.offset = Math.max(-sp.offsetMax, Math.min(sp.offsetMax, s.gen.offset));
      s.gen.range = Math.max(0, Math.min(sp.ranges.length - 1, s.gen.range));
      s.gen.dial = Math.max(sp.dialMin, Math.min(sp.dialMax, s.gen.dial));
    }
    if (def.normalize) def.normalize(s);
  }

  /** Disegna il pannello del modello scelto per lo strumento kind */
  function mount(kind) {
    const m = M(), U = Lab.ui;
    const def = m.get(kind, Lab.state.models[kind]);
    Lab.state.models[kind] = def.id;
    const host = $('inst-' + kind);
    U.dispose(kind);
    if (kind === 'scope' && Lab.crt) { Lab.crt.destroy(); Lab.crt = null; }
    host.innerHTML = def.html;
    host.dataset.model = def.id;
    m.active[kind] = def;
    U.owner = kind;
    try { m.inst[kind] = def.build(host) || {}; } finally { U.owner = null; }
    if (kind === 'scope') Lab.crt = new Lab.CRT(host.querySelector('.crt'));
    $('model-' + kind).value = def.id;
    updateHelp();
    applyKbd();
  }

  /** Cambio di modello dal menu: le grandezze restano, cambia il pannello */
  function switchModel(kind, id) {
    const f = Lab.models.active.gen ? Lab.Generator.frequency(Lab.state.gen) : null;
    Lab.state.models[kind] = id;
    mount(kind);
    if (kind === 'gen' && f) Lab.Generator.setFrequency(Lab.state.gen, f);   // stessa frequenza
    normalize(kind);
    Lab.engine.resetSweep();
    onChange('*');
  }

  function initModelMenus() {
    for (const kind of M().KINDS) {
      const sel = $('model-' + kind);
      M().list[kind].forEach(d => {
        const o = document.createElement('option');
        o.value = d.id;
        o.textContent = d.nome;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => switchModel(kind, sel.value));
    }
  }

  /* Con «Scrivi i valori» attivo i valori sotto le manopole si raggiungono anche con Tab */
  function applyKbd() {
    const on = document.body.classList.contains('kbd-entry');
    document.querySelectorAll('.knob__value').forEach(o => {
      if (on) { o.tabIndex = 0; o.setAttribute('role', 'button'); o.title = 'Clic per scrivere il valore'; }
      else { o.removeAttribute('tabindex'); o.removeAttribute('role'); o.removeAttribute('title'); }
    });
  }

  function updateHelp() {
    const box = $('help-models');
    if (!box) return;
    box.innerHTML = M().KINDS.filter(k => M().active[k]).map(k => {
      const d = M().active[k];
      return '<h3>' + M().NAMES[k] + ' ' + d.nome + '</h3>' + (d.help || '');
    }).join('');
  }

  function loadState(obj, version) {
    Lab.applyState(obj, version);
    for (const kind of M().KINDS) { mount(kind); normalize(kind); }
    Lab.engine.resetSweep();
    onChange('*');
  }

  /* ---------- Barra superiore ---------- */
  function initTopbar() {
    const help = $('dlg-help');
    $('btn-help').addEventListener('click', () => help.showModal());
    help.querySelector('.dlg__close').addEventListener('click', () => help.close());

    const values = $('opt-values');
    const applyValues = () => document.body.classList.toggle('hide-aux', !values.checked);
    values.addEventListener('change', applyValues);
    applyValues();

    const kbd = $('btn-kbd');
    kbd.addEventListener('click', () => {
      const on = kbd.getAttribute('aria-pressed') !== 'true';
      kbd.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('kbd-entry', on);
      applyKbd();
    });

    $('btn-reset').addEventListener('click', () => loadState(Lab.defaults, Lab.STATE_VERSION));

    $('btn-save').addEventListener('click', () => {
      const data = JSON.stringify({ app: 'oscilloscopio-lab', version: Lab.STATE_VERSION, state: Lab.state }, null, 2);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = 'configurazione-banco.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });

    const file = $('file-open');
    $('btn-open').addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      const f = file.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const obj = JSON.parse(r.result);
          if (obj.state) loadState(obj.state, obj.version || 1);
          else loadState(obj, 1);
        } catch (e) {
          alert('Il file non è una configurazione valida: scegli un file .json salvato da questa pagina.');
        }
        file.value = '';
      };
      r.readAsText(f);
    });
  }

  function start() {
    Lab.engine = new Lab.Engine(Lab.state);
    initModelMenus();
    for (const kind of M().KINDS) { mount(kind); normalize(kind); }
    Lab.bench.init();
    Lab.printing.init();
    initTopbar();
    Lab.ui.onChange = onChange;
    onChange('*');

    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const out = Lab.engine.step(dt);
      if (Lab.crt) Lab.crt.frame(Lab.engine, out, Lab.state.scope);
      Lab.controls.tick(Lab.engine);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', start);
})(window.Lab = window.Lab || {});
