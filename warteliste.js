// Softwake – Warteliste: Die Knöpfe „Bald im App Store“ öffnen ein Fenster, in dem man seine
// E-Mail-Adresse einträgt. Sie geht erst beim Absenden an Brevo; vorher wird nichts geladen.
// Ohne JavaScript öffnen die Knöpfe stattdessen eine fertige E-Mail an uns.
(() => {
  // „action“ des Brevo-Formulars, ohne ?isAjax=1
  const ADRESSE = 'https://adb68f29.sibforms.com/serve/MUIFAF3FLmlZwnohflR7PDTPq3hcMp615DieH0rCUNVr50pzD57Pfo0s8ve52m2T88ydD9Z_rBJCvd8oXujpaez-31weXcY4Yeh-ougbHR3aDBKM4wmlkwNpo2bWV-uFiA_tjfGQNUXfNFJ54EY2kswWPZnG6h5tPocBqio7ENj66Q18mEZjaaVOI7pvxbFSK5GeCaEurbWvuBNaxA==';
  const fenster = document.querySelector('.warteliste');
  if (!fenster?.showModal) return;
  const form = fenster.querySelector('form'), feld = form.elements.EMAIL, knopf = form.querySelector('.bald');
  const meldung = form.querySelector('.meldung'), danke = fenster.querySelector('.danke'), beschriftung = knopf.textContent;
  const melde = (text, amFeld = false) => { meldung.textContent = text; if (amFeld) feld.setAttribute('aria-invalid', 'true'); else feld.removeAttribute('aria-invalid'); };
  const oeffnen = () => {
    if (fenster.open) return;
    form.hidden = false; danke.hidden = true; melde('');
    fenster.showModal(); fenster.scrollTop = 0;
  };

  document.querySelectorAll('[data-warteliste]').forEach((k) => {
    k.setAttribute('role', 'button');
    k.setAttribute('aria-haspopup', 'dialog');
    k.addEventListener('click', (e) => { e.preventDefault(); oeffnen(); });
    k.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); oeffnen(); } });
  });
  fenster.querySelector('.zu').addEventListener('click', () => fenster.close());

  // Klick neben das Fenster schließt es, ein im Fenster begonnenes Markieren nicht
  const daneben = (e) => { const r = fenster.getBoundingClientRect(); return e.target === fenster && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let start = false;
  fenster.addEventListener('pointerdown', (e) => { start = daneben(e); });
  fenster.addEventListener('click', (e) => { if (start && daneben(e)) fenster.close(); });

  danke.querySelector('.bald').addEventListener('click', () => fenster.close());
  feld.addEventListener('input', () => melde(''));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (knopf.disabled) return;
    feld.value = feld.value.trim();
    if (!feld.checkValidity() || !/\.[^.\s@]{2,}$/.test(feld.value)) { melde(form.dataset.bitte, true); feld.focus(); return; }
    melde(''); knopf.disabled = true; knopf.textContent = form.dataset.warte;
    try {
      const daten = new FormData(form);
      daten.append('locale', document.documentElement.lang);
      const antwort = await fetch(ADRESSE + '?isAjax=1', { method: 'POST', body: daten, signal: AbortSignal.timeout?.(15000) });
      const inhalt = await antwort.json();
      if (!antwort.ok || !inhalt.success) throw new Error('Anmeldung abgelehnt');
      form.reset(); form.hidden = true; danke.hidden = false; danke.querySelector('h2').focus();
    } catch { melde(form.dataset.fehler); }
    knopf.disabled = false; knopf.textContent = beschriftung;
  });

  // Direkter Link, zum Beispiel aus Social Media: softwake.app/#waitlist
  const ausLink = () => { if (location.hash === '#' + fenster.id) { history.replaceState(null, '', location.pathname + location.search); oeffnen(); } };
  addEventListener('hashchange', ausLink);
  ausLink();
})();
