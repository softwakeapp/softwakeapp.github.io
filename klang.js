// Hörproben: immer nur eine gleichzeitig, der Balken zeigt den Fortschritt.
{
  let jetzt = null;
  const stopp = () => {
    if (!jetzt) return;
    const { ton, knopf } = jetzt;
    jetzt = null;
    ton.pause();
    ton.currentTime = 0;
    knopf.classList.remove('an');
    knopf.setAttribute('aria-pressed', 'false');
    knopf.querySelectorAll('.war').forEach((s) => s.classList.remove('war'));
  };
  document.querySelectorAll('[data-klang]').forEach((knopf) => {
    const balken = [...knopf.querySelectorAll('.welle s')];
    knopf.addEventListener('click', () => {
      const lief = jetzt && jetzt.knopf === knopf;
      stopp();
      if (lief) return;
      const ton = new Audio('klaenge/' + knopf.dataset.klang + '.mp3');
      jetzt = { ton, knopf };
      knopf.classList.add('an');
      knopf.setAttribute('aria-pressed', 'true');
      ton.addEventListener('timeupdate', () => {
        if (!jetzt || jetzt.ton !== ton) return;
        const n = (ton.currentTime / (ton.duration || 28)) * balken.length;
        balken.forEach((s, i) => s.classList.toggle('war', i < n));
      });
      const ende = () => { if (jetzt && jetzt.ton === ton) stopp(); };
      ton.addEventListener('ended', ende);
      ton.addEventListener('error', ende);
      ton.play().catch(ende);
    });
  });
}
