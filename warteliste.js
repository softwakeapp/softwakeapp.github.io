// Softwake – Warteliste: Die Knöpfe „Bald im App Store“ öffnen ein Fenster, aus dem man uns
// eine fertige E-Mail schickt. Ohne JavaScript öffnen die Knöpfe direkt die E-Mail.
(() => {
  const fenster = document.querySelector('.warteliste');
  if (!fenster?.showModal) return;
  const oeffnen = () => { if (!fenster.open) { fenster.showModal(); fenster.scrollTop = 0; } };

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

  const kopieren = fenster.querySelector('.adresse button'), adresse = fenster.querySelector('.adresse b'), text = kopieren.textContent;
  let uhr = 0;
  kopieren.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(adresse.textContent);
      kopieren.textContent = kopieren.dataset.kopiert;
      clearTimeout(uhr); uhr = setTimeout(() => { kopieren.textContent = text; }, 2500);
    } catch { getSelection().selectAllChildren(adresse); }
  });

  // Direkter Link, zum Beispiel aus Social Media: softwake.app/#waitlist
  const ausLink = () => { if (location.hash === '#' + fenster.id) { history.replaceState(null, '', location.pathname + location.search); oeffnen(); } };
  addEventListener('hashchange', ausLink);
  ausLink();
})();
