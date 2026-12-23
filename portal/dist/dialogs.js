/*
 * Gemeinsames Verhalten aller Dialoge und Blätter (<dialog>):
 *  - Beim Öffnen mit Finger oder Maus bekommt der Dialog selbst den Fokus, nicht der erste Knopf.
 *    Sonst zeigt Safari einen Fokusrahmen um „Schließen“ oder die erste Kachel. Mit der Tastatur geöffnet
 *    bleibt das gewohnte Verhalten (erster Knopf hat den Fokus).
 *  - Solange ein modaler Dialog offen ist, scrollt die Seite dahinter nicht (Klasse dlg-lock).
 */
(function () {
  if (typeof HTMLDialogElement === 'undefined') return;
  let keyboard = false;
  addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey) keyboard = true; }, true);
  addEventListener('pointerdown', () => { keyboard = false; }, true);
  const anyModal = () => {
    try {
      return !!document.querySelector('dialog[open]:modal');
    } catch (e) {
      return !!document.querySelector('dialog[open]'); // ältere Browser ohne :modal
    }
  };
  const lock = () => document.documentElement.classList.toggle('dlg-lock', anyModal());
  const show = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    const r = show.apply(this, arguments);
    if (!keyboard) {
      if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '-1');
      const a = document.activeElement;
      const typing = a && this.contains(a) && a.matches('input:not([type=checkbox]):not([type=radio]), textarea, select');
      if (!typing) this.focus({ preventScroll: true });
    }
    lock();
    if (!this.__dlgLock) {
      this.__dlgLock = true;
      this.addEventListener('close', () => setTimeout(lock, 0));
    }
    return r;
  };
})();

/*
 * Build 10 (R10-05): eigene Rückfrage statt window.confirm/alert/prompt.
 * In der App zeigte WKWebView diese als Systemfenster ohne Titel mit englischem „Cancel“/„Ok“, ohne rote
 * (destruktive) Aktion. dajeFrage zeigt ein kleines <dialog> im Stil der App (deutsch, über i18n übersetzt).
 *
 *   dajeFrage({ titel, text, ok, abbrechen, destruktiv })            → Promise<boolean>   (wie confirm)
 *   dajeFrage({ titel, text, ok, abbrechen: null })                  → Promise<true>      (wie alert)
 *   dajeFrage({ titel, text, eingabe: { wert, label, nurLesen } })   → Promise<string|null> (wie prompt)
 *
 * Esc und „Abbrechen“ = false bzw. null. Mit der Tastatur liegt der Fokus zuerst auf „Abbrechen“.
 */
(function () {
  const esc = s =>
    String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let n = 0;
  window.dajeFrage = function (o) {
    o = o || {};
    const id = 'df-' + ++n;
    const mitEingabe = !!o.eingabe;
    const abbrechen = o.abbrechen === null ? null : o.abbrechen || 'Abbrechen';
    const ok = o.ok || (abbrechen === null ? 'OK' : 'Weiter');
    if (typeof HTMLDialogElement === 'undefined') {
      // sehr alte Browser: zurück auf die Systemfenster
      const t = [o.titel, o.text].filter(Boolean).join('\n\n');
      if (mitEingabe) return Promise.resolve(window.prompt(t, o.eingabe.wert || ''));
      if (abbrechen === null) return Promise.resolve((window.alert(t), true));
      return Promise.resolve(window.confirm(t));
    }
    return new Promise(resolve => {
      const d = document.createElement('dialog');
      d.className = 'daje-frage' + (o.destruktiv ? ' is-destruktiv' : '');
      d.setAttribute('role', 'alertdialog');
      d.setAttribute('aria-labelledby', id + '-t');
      if (o.text) d.setAttribute('aria-describedby', id + '-x');
      const e = o.eingabe || {};
      const feld = !mitEingabe
        ? ''
        : e.mehrzeilig
          ? `<textarea id="${id}-i" class="df-input" rows="4" ${e.nurLesen ? 'readonly' : ''} aria-label="${esc(e.label || o.titel || '')}">${esc(e.wert || '')}</textarea>`
          : `<input id="${id}-i" class="df-input" type="text" value="${esc(e.wert || '')}" ${e.nurLesen ? 'readonly' : ''} autocomplete="off" aria-label="${esc(e.label || o.titel || '')}">`;
      d.innerHTML =
        `<form method="dialog" class="df-form">` +
        `<h2 id="${id}-t" class="df-titel">${esc(o.titel || '')}</h2>` +
        (o.text ? `<p id="${id}-x" class="df-text">${esc(o.text)}</p>` : '') +
        feld +
        `<div class="df-acts${abbrechen === null ? ' is-single' : ''}">` +
        (abbrechen === null ? '' : `<button type="submit" value="0" class="button secondary df-no" data-frage="abbrechen">${esc(abbrechen)}</button>`) +
        `<button type="submit" value="1" class="button ${o.destruktiv ? 'df-danger' : 'primary'} df-yes" data-frage="ok">${esc(ok)}</button>` +
        `</div></form>`;
      document.body.append(d);
      const input = d.querySelector('.df-input');
      let fertig = false;
      const ende = ja => {
        if (fertig) return;
        fertig = true;
        const v = mitEingabe ? (ja ? input.value : null) : abbrechen === null ? true : ja;
        if (d.open) d.close();
        setTimeout(() => d.remove(), 0);
        resolve(v);
      };
      d.addEventListener('close', () => ende(d.returnValue === '1'));
      d.addEventListener('cancel', () => (d.returnValue = '0'));
      // Eingabe: Enter bestätigt (form method=dialog sendet mit dem ersten Knopf, darum hier gezielt)
      if (input && input.tagName === 'INPUT')
        input.addEventListener('keydown', ev => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            d.close('1');
          }
        });
      d.returnValue = '';
      d.showModal();
      if (input) {
        input.focus({ preventScroll: true });
        if (e.nurLesen || e.markieren) input.select();
      }
      // Ohne Eingabe: mit der Tastatur geöffnet steht der Fokus auf dem ersten Knopf („Abbrechen“, sicher bei
      // destruktiven Fragen); mit Finger oder Maus auf dem Fenster selbst (kein Fokusrahmen, siehe oben).
    });
  };
})();
