// Softwake – alles, was sich auf der Startseite bewegt oder klingt.
// Ohne Bibliotheken. Ein einziger Takt (requestAnimationFrame) versorgt alle Flächen;
// er ruht, sobald nichts Sichtbares mehr zu tun hat.
(() => {
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAUS = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const { min, max, sin, cos, PI, exp, round, floor } = Math;
  const klemm = (x, a = 0, b = 1) => min(b, max(a, x));
  const sanft = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const misch = (a, b, t) => a + (b - a) * t;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mischF = (a, b, t) => a.map((v, i) => misch(v, b[i], t));
  const css = (f, a = 1) => `rgba(${f.map((v) => round(v * 255)).join(',')},${a})`;
  const lies = (s) => [...s].map((z) => parseInt(z, 36) / 35);
  const DATEN = window.KLANGDATEN;

  // ------------------------------------------------------------------- Takt
  const aufgaben = [];
  let laeuft = false, letzte = 0, wach = performance.now(), zeit = 0;
  // Reine Stimmungsbewegung schläft nach 45 s ohne Eingabe ein.
  const muede = () => performance.now() - wach > 45000;
  function takt(jetzt) {
    const dt = min(0.05, (jetzt - letzte) / 1000 || 0.016);
    letzte = jetzt;
    if (!RUHIG) zeit += dt;
    let weiter = false;
    for (const a of aufgaben) if (a.sichtbar !== false && a.tick(dt)) weiter = true;
    if (weiter && !document.hidden) requestAnimationFrame(takt); else laeuft = false;
  }
  const wecken = () => { if (!laeuft && !document.hidden) { laeuft = true; letzte = performance.now(); requestAnimationFrame(takt); } };
  const aufwachen = () => { wach = performance.now(); wecken(); };
  for (const e of ['scroll', 'pointermove', 'pointerdown', 'keydown', 'resize']) addEventListener(e, aufwachen, { passive: true });
  document.addEventListener('visibilitychange', aufwachen);
  function aufgabe(el, tick) {
    const a = { tick, sichtbar: !el };
    if (el) new IntersectionObserver(([e]) => { a.sichtbar = e.isIntersecting; if (a.sichtbar) wecken(); }, { rootMargin: '80px' }).observe(el);
    aufgaben.push(a);
    return a;
  }
  function flaeche(c, faktor = 2) {
    const f = { c, x: c.getContext('2d'), w: 0, h: 0 };
    const messen = () => {
      const d = min(faktor, devicePixelRatio || 1);
      f.w = c.clientWidth; f.h = c.clientHeight;
      c.width = round(f.w * d); c.height = round(f.h * d);
      f.x.setTransform(d, 0, 0, d, 0, 0); f.neu = true; f.sofort?.(); wecken();
    };
    new ResizeObserver(messen).observe(c);
    messen();
    return f;
  }

  // -------------------------------------------------------------- Einblenden
  for (const el of $$('[data-worte]')) {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
    if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'text');
  }
  const zeigen = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('da'); zeigen.unobserve(e.target); } }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-auf],[data-worte]').forEach((e) => zeigen.observe(e));

  // ------------------------------------------------------------------ Himmel
  // Ein Himmel hinter der ganzen Seite. Jeder Abschnitt nennt seine Farben,
  // dazwischen wird überblendet: oben, Mitte, Horizont, Licht, Lichtstärke, Lichtort.
  const H = (o, m, u, l, s, x, y) => ({ o: rgb(o), m: rgb(m), u: rgb(u), l: rgb(l), s, x, y });
  const mischH = (a, b, t) => ({ o: mischF(a.o, b.o, t), m: mischF(a.m, b.m, t), u: mischF(a.u, b.u, t), l: mischF(a.l, b.l, t), s: misch(a.s, b.s, t), x: misch(a.x, b.x, t), y: misch(a.y, b.y, t) });
  const HIMMEL = {
    held: H('#0B1D18', '#14352A', '#3A5340', '#E8D5AC', 0.5, 0.5, 0.55),
    heldWarm: H('#12291F', '#2F4B38', '#7D7C58', '#F1E1BF', 0.8, 0.5, 0.58),
    wald: H('#0B1D18', '#102B23', '#193D30', '#C9B38D', 0.12, 0.85, 0.7),
    nacht: H('#0B1D18', '#0B1D18', '#102B23', '#C9B38D', 0.05, 0.2, 0.3),
    hell: H('#F1E8D5', '#EADFC8', '#DCCBA9', '#FFF8E8', 0.75, 0.75, 0.8),
    schluss: H('#0B1D18', '#17352A', '#6F7050', '#F1E1BF', 0.5, 0.5, 0.18),
  };
  const REISE = [
    [0, H('#050E0B', '#081612', '#0D231C', '#C9B38D', 0, 0.68, 0.2)],
    [0.34, H('#0B1D18', '#15342A', '#35503B', '#D8C19A', 0.3, 0.68, 0.26)],
    [0.6, H('#1E3A2E', '#40573F', '#A08C60', '#F1E1BF', 0.5, 0.68, 0.34)],
    [0.8, H('#B4B996', '#D3C99F', '#E9D3A2', '#FFF3D6', 0.8, 0.68, 0.42)],
    [1, H('#DCD8BE', '#EBDDB9', '#F3E3C1', '#FFF9EA', 1, 0.68, 0.5)],
  ];
  const reiseHimmel = (p) => { for (let i = 1; i < REISE.length; i++) if (p <= REISE[i][0]) return mischH(REISE[i - 1][1], REISE[i][1], (p - REISE[i - 1][0]) / (REISE[i][0] - REISE[i - 1][0])); return REISE[REISE.length - 1][1]; };
  const KLANGHIMMEL = {
    morgenchor: H('#163227', '#2A4535', '#59593E', '#F1E1BF', 0.26, 0.5, 0.55),
    harfenwiese: H('#12332A', '#234B39', '#46663F', '#E3E0B4', 0.2, 0.5, 0.55),
    meer: H('#0B2324', '#143B40', '#2F5956', '#D7E3CF', 0.2, 0.5, 0.55),
    kalimba: H('#1F1D14', '#403523', '#644D31', '#F0D3A0', 0.26, 0.5, 0.55),
    klangschalen: H('#0B1D18', '#1C3B38', '#3A5550', '#D8C7A7', 0.32, 0.5, 0.55),
    morgenlicht: H('#1F3829', '#364A36', '#625D41', '#FFF1D2', 0.27, 0.5, 0.58),
  };
  let klangAlt = HIMMEL.wald, klangNeu = KLANGHIMMEL.morgenchor, klangT = 1;
  let heldWarm = 0, heldZiel = 0, sekunden = 0, pegel = 0;

  const abschnitte = $$('[data-himmel]');
  const zustandVon = (el) => {
    const n = el.dataset.himmel;
    if (n === 'reise') return reiseHimmel(sekunden / 60);
    if (n === 'klang') return klangT < 1 ? mischH(klangAlt, klangNeu, sanft(0, 1, klangT)) : klangNeu;
    if (n === 'held') return mischH(HIMMEL.held, HIMMEL.heldWarm, heldWarm);
    return HIMMEL[n];
  };
  let jetztHimmel = HIMMEL.held;
  function himmelRechnen() {
    const vh = innerHeight;
    let z = zustandVon(abschnitte[0]);
    for (let i = 1; i < abschnitte.length; i++) {
      const y = abschnitte[i].getBoundingClientRect().top / vh;
      // Nach der Klangreise früher abdunkeln, damit die helle Überschrift sofort lesbar ist.
      const frueh = abschnitte[i].dataset.himmel === 'klang', von = frueh ? 1 : 0.9;
      if (y > von) break;
      z = mischH(z, zustandVon(abschnitte[i]), sanft(von, frueh ? 0.62 : 0.3, y));
    }
    return z;
  }
  const helligkeit = (f) => { const [r, g, b] = f.map((v) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

  const leinwand = $('#himmel');
  const gl = leinwand.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (gl) {
    const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const FS = `precision mediump float;
uniform vec2 g;uniform float t,s,ton;uniform vec3 o,m,u,l;uniform vec2 ort;
float w(vec2 q){return sin(q.x*1.7+t*.11)*.5+sin(q.x*3.1-q.y*2.3-t*.07)*.3+sin(q.y*4.1+q.x*.9+t*.13)*.2;}
float z(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 q=gl_FragCoord.xy/g;float a=g.x/g.y;vec2 r=vec2((q.x-ort.x)*a,q.y-ort.y);
  float y=q.y+w(vec2(q.x*a,q.y))*.07;
  vec3 c=mix(u,m,smoothstep(0.,.52,y));c=mix(c,o,smoothstep(.42,1.05,y));
  float d=length(r);
  float win=atan(r.x,r.y);
  float strahl=.5+.5*smoothstep(.06,.5,d)*sin(win*7.+t*.06+sin(win*3.-t*.05)*1.6);
  float schein=exp(-d*d*3.2)*.62+exp(-d*1.9)*.24*(.6+.4*strahl);
  c=mix(c,l,clamp(schein*s*(1.+ton*.22),0.,.92));
  // Nebelbänder: langsam ziehendes, sehr leises Licht
  float n=w(vec2(q.x*a*1.6+3.,q.y*2.2+t*.03));
  c+=l*max(0.,n)*.045*s*(1.-q.y*.5);
  c+=(z(gl_FragCoord.xy)-.5)/170.;
  gl_FragColor=vec4(c,1.);
}`;
    const pr = gl.createProgram();
    for (const [art, q] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      document.documentElement.classList.add('himmel');
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p');
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
      const U = Object.fromEntries(['g', 't', 's', 'ton', 'o', 'm', 'u', 'l', 'ort'].map((n) => [n, gl.getUniformLocation(pr, n)]));
      // Der Himmel ist weich: halbe Auflösung genügt völlig.
      const messen = () => { leinwand.width = max(2, round(leinwand.clientWidth / 2)); leinwand.height = max(2, round(leinwand.clientHeight / 2)); wecken(); };
      new ResizeObserver(messen).observe(leinwand); messen();
      let takte = 0, vorher = '';
      aufgabe(null, () => {
        const z = jetztHimmel;
        const kenn = [z.o, z.m, z.u, z.s].flat().map((v) => v.toFixed(3)).join() + leinwand.width + leinwand.height;
        const ruht = RUHIG || muede();
        if (kenn !== vorher || (!ruht && takte++ % 2 === 0)) {
          vorher = kenn;
          gl.viewport(0, 0, leinwand.width, leinwand.height);
          gl.uniform2f(U.g, leinwand.width, leinwand.height);
          gl.uniform1f(U.t, zeit); gl.uniform1f(U.s, z.s); gl.uniform1f(U.ton, pegel);
          gl.uniform3fv(U.o, z.o); gl.uniform3fv(U.m, z.m); gl.uniform3fv(U.u, z.u); gl.uniform3fv(U.l, z.l);
          gl.uniform2f(U.ort, z.x, z.y);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        return !ruht;
      });
    }
  }

  // ------------------------------------------------------------------- Kopf
  const kopf = $('.kopf');
  const kopfPruefen = () => {
    const y = scrollY;
    kopf.classList.toggle('rollt', y > 40);
    kopf.classList.toggle('hell', helligkeit(jetztHimmel.o) > 0.17);
  };
  addEventListener('scroll', kopfPruefen, { passive: true });

  // -------------------------------------------------- Wellenlinie der Marke
  for (const c of $$('canvas[data-wellen]')) {
    const f = flaeche(c);
    const abschnitt = c.closest('section'), scheibe = $('.gestirn', abschnitt);
    aufgabe(c, () => {
      const ruht = RUHIG || muede();
      const { x, w, h } = f;
      if (abschnitt.classList.contains('schluss')) {
        const r = abschnitt.getBoundingClientRect();
        scheibe.style.setProperty('--auf', sanft(0.75, 0.05, r.top / innerHeight).toFixed(3));
      }
      x.clearRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const y0 = h * (0.42 + i * 0.13), hub = h * (0.075 + i * 0.012), k = (2 * PI) / max(620, w * (0.62 + i * 0.1));
        x.beginPath();
        for (let px = 0; px <= w + 8; px += 8) {
          const y = y0 + sin(px * k + zeit * (0.16 + i * 0.05) + i * 1.3) * hub + sin(px * k * 2.3 - zeit * 0.1 + i) * hub * 0.3;
          px ? x.lineTo(px, y) : x.moveTo(px, y);
        }
        const v = x.createLinearGradient(0, 0, w, 0);
        v.addColorStop(0, 'rgba(216,193,154,0)'); v.addColorStop(0.5, `rgba(225,205,168,${0.62 - i * 0.14})`); v.addColorStop(1, 'rgba(216,193,154,0)');
        x.strokeStyle = v; x.lineWidth = i ? 1.1 : 1.8; x.stroke();
        x.lineTo(w, h); x.lineTo(0, h); x.closePath();
        const b = x.createLinearGradient(0, y0 - hub, 0, h);
        b.addColorStop(0, `rgba(20,53,42,${0.34 + i * 0.1})`); b.addColorStop(1, 'rgba(11,29,24,.0)');
        x.fillStyle = b; x.fill();
      }
      return !ruht;
    });
  }

  // ----------------------------------------------------------------- iPhone
  // Handgriffe je App-Bereich: Zeiten in ms, Orte in iPhone-Punkten.
  const ABLAUF = {
    wecker: { dauer: 4200, lage: [3, -13, 1], tun: [[900, 'hin', 339, 508], [1700, 'tipp'], [1820, 'an'], [2900, 'hin', 151, 803], [3800, 'tipp']] },
    klaenge: { dauer: 5600, lage: [2, 13, 1.035], tun: [[700, 'fahrt', 290], [2700, 'hin', 50, 338], [3500, 'tipp'], [3620, 'an'], [4500, 'weg']] },
    bewerten: { dauer: 4400, lage: [0, -3, 1.05], tun: [[1000, 'hin', 330, 676], [1900, 'tipp'], [2020, 'an'], [2900, 'weg']] },
    rueckblick: { dauer: 4200, lage: [2, 9, 1], tun: [] },
    profil: { dauer: 4200, lage: [2, -7, 1.03], tun: [] },
    statistik: { dauer: 6200, lage: [3, -12, 1.02], tun: [[900, 'fahrt', 876]] },
  };
  // Der Bildschirm ist eine einzige gemalte Fläche und das Gerät dreht sich als Ganzes. Übereinander
  // liegende Ebenen, die Browser bei schneller Bewegung flackern oder schwarz werden lassen, gibt es nicht.
  const BILDER = new Map();
  const bildLaden = (img) => {
    const q = img.getAttribute('src');
    if (!BILDER.has(q)) {
      img.loading = 'eager';
      const e = { b: null, w: 1, h: 1 };
      e.bereit = img.decode().catch(() => {}).then(async () => {
        if (!img.naturalWidth) { BILDER.delete(q); return; }
        e.w = img.naturalWidth; e.h = img.naturalHeight;
        // Fertig entpackt aufheben, damit kein Bild mitten in der Bewegung nachgeladen wird
        try { e.b = await createImageBitmap(img); } catch { e.b = img; }
      });
      BILDER.set(q, e);
    }
    return BILDER.get(q);
  };
  const lauf = (t) => 1 - (1 - klemm(t)) ** 4;
  class Telefon {
    constructor(el) {
      this.el = el; this.szenen = $$('.szene', el); this.stand = $('.stand', el); this.uhren = []; this.i = 0; this.wunsch = 0;
      this.kanten = $$('.kante,.taste', el).map((k) => [k, parseFloat(k.style.getPropertyValue('--k')) || 4]);
      this.mx = this.my = this.zx = this.zy = 0; this.r = null;
      this.teile = this.szenen.map((s) => ({ s, bild: $('img', s), fleck: $('.fleck', s), danach: $('.danach', s), leiste: $('.leiste', s) }));
      this.finger = { x: 200, y: 700, zx: 200, zy: 700, a: 0, za: 0, g: 1.5, zg: 1.5 };
      this.dicht = 0; this.stapel = [this.karte(0)];
      const icon = $('.zustand svg', el);
      this.icon = [...icon.children].map((n) => ({ f: n.getAttribute('fill') === 'none', o: +(n.getAttribute('opacity') || 1), p: n.tagName === 'path' ? new Path2D(n.getAttribute('d')) : null, r: ['x', 'y', 'width', 'height', 'rx'].map((q) => +n.getAttribute(q)) }));
      this.farbe = getComputedStyle($('.zustand', el)).color;
      this.lage(this.szenen[0].dataset.art);
      const c = document.createElement('canvas'); c.className = 'anzeige'; c.setAttribute('aria-hidden', 'true');
      $('.schirm', el).append(c);
      this.f = flaeche(c, 3);
      this.f.sofort = () => this.malen(); // nach einer Größenänderung kein leeres Bild
      this.an = false;
      const los = () => this.laden(0).then(() => { this.neu = true; wecken(); });
      if (el.closest('.held')) los(); else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); los(); } }, { rootMargin: '1500px' }).observe(el);
      aufgabe(el, (dt) => this.tick(dt));
    }
    karte(i) { return { i, t: 0, y: 0, von: 0, zu: 0, ty: 1, an: 0, zan: 0, dir: 1 }; }
    laden(i) { return Promise.all($$('img', this.szenen[i]).map((b) => bildLaden(b).bereit)); }
    da(i) { return $$('img', this.szenen[i]).every((b) => bildLaden(b).b); }
    neigen(x, y) { this.zx = x; this.zy = y; wecken(); }
    lage(art) { this.ziel = ABLAUF[art].lage.slice(); if (!this.r || RUHIG) this.r = this.ziel.slice(); wecken(); }
    zeige(i, spielen = true) {
      // Erst wechseln, wenn die Bilder des neuen Bereichs bereit sind. Bis dahin bleibt der alte stehen.
      const wunsch = ++this.wunsch;
      if (this.da(i)) this.wechsle(i, spielen);
      else Promise.race([this.laden(i), new Promise((f) => setTimeout(f, 4000))]).then(() => { if (wunsch === this.wunsch && this.da(i)) this.wechsle(i, spielen); });
    }
    wechsle(i, spielen) {
      this.uhren.forEach(clearTimeout); this.uhren = [];
      const s = this.szenen[i], art = s.dataset.art, a = ABLAUF[art], f = this.finger;
      let k = this.stapel[this.stapel.length - 1];
      if (i !== this.i) {
        k = this.karte(i); k.dir = i > this.i ? 1 : -1; if (RUHIG) k.t = 1;
        this.stapel.push(k);
        this.szenen.forEach((e, n) => e.classList.toggle('da', n === i));
      } else { k.von = k.y; k.zu = 0; k.ty = 0; k.zan = 0; }
      this.i = i; this.lage(art);
      f.za = 0; this.dichtZiel = 0;
      const griff = {
        hin: (x, y) => { if (f.a < 0.05) { f.x = x + 26; f.y = y + 40; } f.zx = x; f.zy = y; f.za = 1; f.zg = 1; },
        tipp: () => { f.zg = 0.7; this.uhren.push(setTimeout(() => { f.zg = 1; wecken(); }, 190)); },
        an: () => { k.zan = 1; }, weg: () => { f.za = 0; },
        fahrt: (y) => { k.von = k.y; k.zu = y; k.ty = 0; this.dichtZiel = 1; },
      };
      for (const [t, was, ...w] of a.tun) {
        if (RUHIG || !spielen) { if (was === 'an' || was === 'fahrt') griff[was](...w); } else this.uhren.push(setTimeout(() => { griff[was](...w); wecken(); }, t));
      }
      wecken();
    }
    tick(dt) {
      if (RUHIG) dt = 9;
      // Lage im Raum: eine einzige Drehung für das ganze Gerät
      const n = 1 - exp(-dt * 2.7), m = 1 - exp(-dt * 4.4);
      let unruhe = 0;
      this.r = this.r.map((v, q) => { const d = this.ziel[q] - v; unruhe += Math.abs(d); return Math.abs(d) < 0.002 ? this.ziel[q] : v + d * n; });
      const dx = this.zx - this.mx, dy = this.zy - this.my; this.mx += dx * m; this.my += dy * m; unruhe += Math.abs(dx) + Math.abs(dy);
      const rx = this.r[0] - this.my * 6, ry = this.r[1] + this.mx * 9, lage = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${this.r[2].toFixed(4)})`;
      if (lage !== this.alteLage) {
        this.alteLage = lage; this.stand.style.transform = lage;
        const b = this.el.offsetWidth * 0.0085, tx = -sin((ry * PI) / 180) * b, ty = sin((rx * PI) / 180) * b;
        for (const [k, z] of this.kanten) k.style.transform = `translate(${(tx * z).toFixed(1)}px,${(ty * z).toFixed(1)}px)`;
        this.neu = true;
      }
      // Bildschirm
      const f = this.finger, st = this.stapel; let laeuft = false;
      const folgt = (o, w, z, tempo) => { const d = o[z] - o[w]; if (Math.abs(d) < 0.004) { o[w] = o[z]; return; } o[w] += d * (1 - exp(-dt * tempo)); laeuft = true; };
      folgt(f, 'x', 'zx', 5.5); folgt(f, 'y', 'zy', 5.5); folgt(f, 'a', 'za', 9); folgt(f, 'g', 'zg', 22);
      this.dichtZiel ??= 0; folgt(this, 'dicht', 'dichtZiel', 6);
      for (const k of st) {
        if (k.t < 1) { k.t = min(1, k.t + dt / 1.1); laeuft = true; }
        if (k.ty < 1) { k.ty = min(1, k.ty + dt / 2.4); const q = k.ty; k.y = misch(k.von, k.zu, q * q * q * (q * (q * 6 - 15) + 10)); laeuft = true; }
        folgt(k, 'an', 'zan', 9);
      }
      // Was vollständig verdeckt ist, wird nicht mehr gebraucht
      for (let q = st.length - 1; q > 0; q--) if (st[q].t >= 1) { st.splice(0, q); break; }
      if (st.length > 5) st.splice(1, 1);
      if (laeuft || this.neu || this.f.neu) { this.neu = this.f.neu = false; this.malen(); }
      return laeuft || unruhe > 0.01;
    }
    malen() {
      const { x, w, h } = this.f, st = this.stapel, e = w / 402, f = this.finger;
      if (!w || !this.da(st[0].i)) return;
      const bild = (img, l, t, b, hoch = 0) => { const q = bildLaden(img); if (q.b) x.drawImage(q.b, l, t, b, max(hoch, (b * q.h) / q.w)); };
      const zahl = (el, n) => parseFloat(el.style.getPropertyValue(n)) * e;
      x.globalAlpha = 1; x.fillStyle = '#143026'; x.fillRect(0, 0, w, h);
      st.forEach((k, q) => {
        const t = this.teile[k.i], oben = st[q + 1], zoom = t.s.dataset.art === 'bewerten', p = lauf(k.t), a = q ? sanft(0, 0.3, k.t) : 1;
        const vx = (q && !zoom ? (1 - p) * k.dir * 0.38 * w : 0) - (oben ? lauf(oben.t) * oben.dir * 0.1 * w : 0), g = q && zoom ? 1.12 - 0.12 * p : 1;
        x.save(); x.globalAlpha = a;
        x.translate(vx + (w * (1 - g)) / 2, (h * (1 - g)) / 2); x.scale(g, g);
        bild(t.bild, 0, -k.y * e, w, h);
        if (k.an > 0) {
          x.globalAlpha = a * k.an;
          if (t.danach) bild(t.danach, 0, 0, w, h);
          if (t.fleck) bild(t.fleck, zahl(t.fleck, '--l'), zahl(t.fleck, '--t') - k.y * e, zahl(t.fleck, '--w'));
          x.globalAlpha = a;
        }
        if (t.leiste) bild(t.leiste, 0, h - (w * 196) / 804, w);
        x.restore();
      });
      if (this.dicht > 0) { const v = x.createLinearGradient(0, 0, 0, 54 * e); v.addColorStop(0.55, 'rgba(26,58,46,.9)'); v.addColorStop(1, 'rgba(26,58,46,0)'); x.globalAlpha = this.dicht; x.fillStyle = v; x.fillRect(0, 0, w, 54 * e); }
      // Statusleiste und Insel
      x.globalAlpha = 1; x.fillStyle = x.strokeStyle = this.farbe; x.font = `600 ${17 * e}px Manrope,sans-serif`; x.textBaseline = 'middle';
      x.fillText(st[st.length - 1].i === this.i ? this.szenen[this.i].dataset.zeit : '', 48 * e, 34.5 * e);
      x.save(); x.translate(292 * e, 27 * e); x.scale(e, e);
      for (const i of this.icon) { x.globalAlpha = i.o; if (i.p) x.fill(i.p); else { x.beginPath(); x.roundRect(...i.r); i.f ? x.stroke() : x.fill(); } }
      x.restore();
      x.globalAlpha = 1; x.fillStyle = '#000'; x.beginPath(); x.roundRect(139 * e, 12 * e, 124 * e, 36 * e, 18 * e); x.fill();
      if (f.a > 0.01) { x.globalAlpha = f.a; x.beginPath(); x.arc(f.x * e, f.y * e, 23 * e * f.g, 0, 7); x.fillStyle = 'rgba(244,240,231,.32)'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(244,240,231,.65)'; x.stroke(); }
      // Lichtreflex wandert mit der Neigung
      x.globalAlpha = 1; const gx = w * (0.5 + this.mx * 0.8), l = x.createLinearGradient(gx - w * 0.75, 0, gx + w * 0.75, h * 0.3);
      l.addColorStop(0.3, 'rgba(255,255,255,0)'); l.addColorStop(0.47, 'rgba(255,255,255,.09)'); l.addColorStop(0.56, 'rgba(255,255,255,.03)'); l.addColorStop(0.66, 'rgba(255,255,255,0)');
      x.fillStyle = l; x.fillRect(0, 0, w, h);
      if (!this.an) { this.an = true; this.el.classList.add('gemalt'); }
    }
  }

  // --------------------------------------------------------------- Einstieg
  {
    const held = $('.held'), el = $('.iphone', held), tel = new Telefon(el), punkte = $$('.stationen li', held), halt = $('.halt', held);
    // Bilder der weiteren Bereiche vorab entpacken, damit kein Übergang leer beginnt
    // und die Bilder der unteren iPhones laden, bevor jemand schnell dorthin scrollt.
    const vorladen = () => { tel.szenen.forEach((_, i) => tel.laden(i)); $$('.szene img').forEach((b) => { b.loading = 'eager'; }); };
    if (document.readyState === 'complete') vorladen(); else addEventListener('load', vorladen);
    let spielt = false, uhr = 0, runden = 0, schwebt = false, selbst = false, sichtbar = true;
    const zeige = (i, weiter) => {
      clearTimeout(uhr);
      const s = tel.szenen[i], d = ABLAUF[s.dataset.art].dauer;
      tel.zeige(i);
      punkte.forEach((p, n) => { p.classList.toggle('an', n === i); p.classList.toggle('laeuft', n === i && weiter); p.style.setProperty('--dauer', d + 'ms'); $('button', p).setAttribute('aria-pressed', n === i); });
      heldZiel = s.dataset.art === 'bewerten' ? 1 : 0; aufwachen();
      if (weiter) uhr = setTimeout(() => {
        const n = (i + 1) % tel.szenen.length;
        if (n === 0) runden++;
        // Von selbst läuft die Vorführung genau einmal durch, danach nur noch unter der Maus.
        if (n === 0 && !schwebt && !selbst) { zeige(0, false); stand(false); } else zeige(n, true);
      }, d);
    };
    const stand = (an) => { spielt = an; halt.classList.toggle('steht', !an); $('span', halt).textContent = an ? halt.dataset.halt : halt.dataset.weiter; };
    const los = (i = tel.i) => { stand(true); zeige(i, true); };
    const stopp = () => { clearTimeout(uhr); stand(false); punkte.forEach((p) => p.classList.remove('laeuft')); };
    punkte.forEach((p, i) => $('button', p).addEventListener('click', () => { selbst = false; runden = 9; stand(false); zeige(i, false); }));
    halt.addEventListener('click', () => { runden = 9; if (spielt) { selbst = false; stopp(); } else { selbst = true; los(); } });
    if (MAUS) {
      el.addEventListener('pointerenter', () => { schwebt = true; if (!spielt && !RUHIG) los(); });
      el.addEventListener('pointerleave', () => { schwebt = false; });
      held.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); tel.neigen(klemm((e.clientX - r.left - r.width / 2) / (innerWidth / 2), -1, 1), klemm((e.clientY - r.top - r.height / 2) / (innerHeight / 2), -1, 1)); });
      held.addEventListener('pointerleave', () => tel.neigen(0, 0));
    }
    // Touch: wischen blättert, tippen geht weiter
    let start = null;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') start = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', (e) => {
      if (!start) return;
      const dx = e.clientX - start[0], dy = e.clientY - start[1], n = tel.szenen.length; start = null;
      if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) return;
      selbst = false; runden = 9; stand(false); zeige((tel.i + (dx > 30 ? n - 1 : 1)) % n, false);
    });
    new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (!sichtbar && spielt) stopp(); }, { threshold: 0.2 }).observe(el);
    if (!RUHIG) setTimeout(() => { if (!spielt && !runden && sichtbar && scrollY < innerHeight * 0.6) los(0); }, 3200);
    const sonne = $('.gestirn', held);
    aufgabe(held, (dt) => {
      heldWarm += (heldZiel - heldWarm) * min(1, dt * 1.6);
      if (!RUHIG) sonne.style.transform = `translateY(${(scrollY * 0.22).toFixed(1)}px)`;
      return Math.abs(heldZiel - heldWarm) > 0.004;
    });
  }

  // ------------------------------------------------------------- Tonausgabe
  // Immer nur ein Klang. Beim Wechsel wird der alte kurz ausgeblendet.
  let ton = null;
  let lautstaerke = 0.9;
  const ausblenden = (a) => {
    if (!a) return;
    if (RUHIG || document.hidden) { a.pause(); return; }
    const von = a.volume, t0 = performance.now();
    const leiser = setInterval(() => { const t = (performance.now() - t0) / 260; if (t >= 1) { clearInterval(leiser); a.pause(); } else a.volume = von * (1 - t); }, 20);
  };
  const tonStopp = () => { const t = ton; ton = null; if (t) { ausblenden(t.a); t.ende(); } };
  const tonStart = (datei, ab, ende, fehler) => {
    tonStopp();
    const a = new Audio('klaenge/' + datei + '.mp3');
    a.volume = lautstaerke;
    if (ab) a.currentTime = ab;
    const t = (ton = { a, ende });
    a.addEventListener('ended', () => { if (ton === t) tonStopp(); });
    const kaputt = () => { if (ton === t) { tonStopp(); fehler?.(); } };
    a.addEventListener('error', kaputt);
    a.play().catch(kaputt);
    wecken();
    return a;
  };

  // ------------------------------------------------------------- Klangreise
  // Lautstärke wie in den echten Weckklängen: −33 dB → voll, Kosinus über 60 s.
  const kurve = (s) => (s >= 60 ? 1 : (1 - cos((PI * max(0, s)) / 60)) / 2);
  {
    const reise = $('.reise'), buehne = $('.buehne'), f = flaeche($('canvas', buehne)), knopf = $('.tonknopf'), rede = $('.rede', buehne);
    const zeiger = $('.zeiger'), zahl = $('b', zeiger), wort = $('span', zeiger), stufen = zeiger.dataset.stufen.split('|'), achse = $('.achse');
    const roh = lies(DATEN.minute);
    const fein = roh.map((_, i) => { let s = 0, n = 0; for (let k = -5; k <= 5; k++) if (roh[i + k] !== undefined) { s += roh[i + k]; n++; } return s / n; });
    const feinBei = (s) => { const p = klemm(s / 60) * (fein.length - 1), i = floor(p); return misch(fein[i], fein[min(i + 1, fein.length - 1)], p - i); };
    const pollen = Array.from({ length: 46 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, r: 0.7 + ((i * 7) % 5) * 0.42, v: 0.4 + ((i * 3) % 7) / 9, p: i * 1.7 }));
    let klingt = null, rand = 0, fertigGemalt = '', ablauf = 0;
    const messen = () => { rand = achse.offsetLeft; };
    addEventListener('resize', messen); messen();
    knopf.addEventListener('click', () => {
      if (klingt) { tonStopp(); return; }
      klingt = tonStart('minute', 0, () => { klingt = null; knopf.classList.remove('an'); wecken(); });
      if (klingt) knopf.classList.add('an');
    });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && klingt) tonStopp(); }, { rootMargin: '-10% 0px' }).observe(buehne);

    // Die Reise läuft von selbst im Zeitraffer, sobald sie zu sehen ist – das Scrollen bleibt immer frei.
    const RAFFER = 60 / 13;
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) { ablauf = 0; sekunden = RUHIG ? 60 : 0; } }).observe(reise);

    aufgabe(reise, (dt) => {
      const r = reise.getBoundingClientRect(), vh = innerHeight;
      const imBild = r.top < vh * 0.45 && r.bottom > vh * 0.5;
      if (klingt) ablauf = min(60, klingt.currentTime);
      else if (RUHIG) ablauf = 60;
      else if (imBild) ablauf = min(60, ablauf + dt * RAFFER);
      const ziel = ablauf;
      const vorher = sekunden;
      sekunden += (ziel - sekunden) * (RUHIG ? 1 : min(1, dt * (klingt && Math.abs(ziel - sekunden) < 2 ? 14 : 5.5)));
      if (Math.abs(ziel - sekunden) < 0.01) sekunden = ziel;
      const s = sekunden, laut = kurve(s), { x, w, h } = f;
      // Beim Hinausscrollen verabschiedet sich der Text, bevor der Himmel wieder dunkel wird.
      const weg = 1 - sanft(0.25, 0.65, -(r.bottom - vh) / vh);
      rede.style.opacity = achse.style.opacity = zeiger.style.opacity = weg.toFixed(3);
      buehne.classList.toggle('hell', helligkeit(mischF(jetztHimmel.o, jetztHimmel.m, 0.65)) > 0.125);
      buehne.classList.toggle('unten-hell', helligkeit(mischF(jetztHimmel.m, jetztHimmel.u, 0.8)) > 0.14);
      const ruht = RUHIG || muede();
      const kenn = `${s.toFixed(2)}|${w}|${h}|${weg.toFixed(2)}`;
      if (kenn === fertigGemalt && ruht && !klingt) return false;
      fertigGemalt = kenn;

      const flach = h < 560, schmal = w < 720, basis = h * (flach ? 0.52 : schmal ? 0.695 : 0.655), breite = w - rand * 2, px = rand + (s / 60) * breite;
      x.clearRect(0, 0, w, h);
      x.globalAlpha = weg;
      // Sonne steigt aus der Welle
      const sx = w * (schmal ? 0.62 : 0.74), R = min(w * (schmal ? 0.3 : 0.17), h * 0.24), sy = basis + R * misch(1.25, schmal ? -0.12 : -0.5, sanft(4, 60, s));
      x.save();
      x.beginPath(); x.rect(0, 0, w, basis + 2); x.clip();
      const sv = x.createLinearGradient(0, sy - R, 0, sy + R);
      sv.addColorStop(0, '#FFF7E3'); sv.addColorStop(0.55, '#EBCF98'); sv.addColorStop(1, '#D0AE74');
      x.fillStyle = sv; x.globalAlpha = weg * sanft(6, 26, s);
      x.beginPath(); x.arc(sx, sy, R, 0, 7); x.fill();
      x.restore();
      // Spiegelung unter der Linie
      x.globalAlpha = weg * laut * 0.5;
      const sp = x.createRadialGradient(sx, basis, 0, sx, basis, R * 1.7);
      sp.addColorStop(0, 'rgba(255,246,222,.75)'); sp.addColorStop(1, 'rgba(255,246,222,0)');
      x.save(); x.beginPath(); x.rect(0, basis, w, h - basis); x.clip(); x.fillStyle = sp; x.fillRect(0, basis, w, h - basis); x.restore();
      x.globalAlpha = weg;

      // Klangwelle: links vom Licht gehört, rechts noch zu ahnen
      const dunkel = sanft(36, 39.5, s), tinte = mischF(rgb('#E3CFA6'), rgb('#254638'), dunkel);
      const hub = h * (schmal ? 0.115 : 0.17), n = schmal ? 5 : 8, schritt = 5;
      const stelle = klemm(px / w, 0.002, 0.998), vorn = klemm(stelle + 0.035, 0.003, 1);
      const huell = [];
      for (let i = 0; i <= w + schritt; i += schritt) {
        const sek = ((i - rand) / breite) * 60;
        const nah = exp(-(((i - px) / 95) ** 2));
        const gehoert = i <= px ? 1 : 0.34 + 0.66 * exp(-(i - px) / 60);
        huell.push(hub * (0.012 + kurve(sek) * (0.42 + 0.58 * feinBei(sek))) * gehoert * (1 + nah * 0.4 * (0.4 + laut)));
      }
      for (let k = 0; k < n; k++) {
        x.beginPath();
        for (let j = 0, i = 0; i <= w + schritt; i += schritt, j++) {
          const y = basis + huell[j] * (sin(i * 0.0135 + k * 0.42 + zeit * 0.55) * 0.62 + sin(i * 0.031 - k * 0.33 - zeit * 0.38) * 0.38) * (1 - k * 0.085);
          j ? x.lineTo(i, y) : x.moveTo(i, y);
        }
        const v = x.createLinearGradient(0, 0, w, 0), a = (k ? 0.5 - k * 0.045 : 0.95);
        v.addColorStop(0, css(tinte, 0)); v.addColorStop(min(0.06, stelle * 0.9), css(tinte, a * 0.8)); v.addColorStop(stelle, css(tinte, a)); v.addColorStop(vorn, css(tinte, a * 0.3)); v.addColorStop(1, css(tinte, a * 0.12));
        x.strokeStyle = v; x.lineWidth = k ? 1.15 : 2.2; x.stroke();
      }
      // Lichtimpuls
      const lr = (schmal ? 60 : 100) * (0.55 + 0.6 * laut), li = x.createRadialGradient(px, basis, 0, px, basis, lr);
      li.addColorStop(0, 'rgba(255,248,228,.95)'); li.addColorStop(0.07, 'rgba(255,240,205,.5)'); li.addColorStop(0.35, 'rgba(255,240,205,.14)'); li.addColorStop(1, 'rgba(255,240,205,0)');
      x.fillStyle = li; x.fillRect(px - lr, basis - lr, lr * 2, lr * 2);
      // Schwebeteilchen
      for (const t of pollen) {
        const tx = (t.x * w + sin(zeit * 0.12 * t.v + t.p) * 34), ty = h - (((t.y + zeit * 0.006 * t.v + s * 0.004) % 1) * h * 0.95);
        const nah = exp(-(((tx - px) / 190) ** 2));
        x.globalAlpha = weg * (0.08 + 0.3 * laut + 0.4 * nah) * sin(PI * klemm((h - ty) / h));
        x.fillStyle = dunkel > 0.5 ? '#FFFDF4' : '#EBD9B2';
        x.beginPath(); x.arc(tx, ty, t.r * (1 + nah), 0, 7); x.fill();
      }
      x.globalAlpha = 1;

      const halb = schmal ? 78 : 120;
      zeiger.style.transform = `translate(${klemm(px, rand + halb * 0.55, w - rand - halb * 0.7).toFixed(1)}px,${(basis + hub * (schmal ? 0.85 : 0.5) + 14).toFixed(1)}px)`;
      const text = String(round(s)); if (zahl.textContent !== text) zahl.textContent = text;
      const st = stufen[s < 9 ? 0 : s < 21 ? 1 : s < 46 ? 2 : s < 59.4 ? 3 : 4]; if (wort.textContent !== st) wort.textContent = st;
      return !ruht || !!klingt || (imBild && s < 60) || Math.abs(vorher - s) > 0.001;
    });
  }

  // --------------------------------------------------------- Klanglandschaft
  {
    const land = $('.landschaft'), f = flaeche($('canvas', land), 2), wahl = $$('.bluete', land), sonne = $('.sonnenknopf', land), titel = $('.titel', land), zeitEl = $('.zeit', land), regler = $('input', land), wort = land.dataset;
    const ids = wahl.map((b) => b.dataset.klang);
    const D = Object.fromEntries(ids.map((id) => [id, { ...DATEN[id], p: lies(DATEN[id].peaks), T: lies(DATEN[id].t), M: lies(DATEN[id].m), H: lies(DATEN[id].h) }]));
    let aktiv = ids[0], alt = null, wechsel = 1, a = null, tief = 0, mitte = 0, hoch = 0, gemalt = '', ringe = [], tropfen = [], naechsterTropfen = 0;

    // Jede Klangblüte ist aus den echten Lautstärken ihres Klangs gezeichnet.
    wahl.forEach((b) => {
      const p = D[b.dataset.klang].p, bl = 6 + (ids.indexOf(b.dataset.klang) % 3), k = 7, n = bl * k * 2;
      const pkt = Array.from({ length: n }, (_, i) => { const j = i % (k * 2), q = j < k ? j : k * 2 - 1 - j, v = max(...p.slice(14 + q * 9, 23 + q * 9)), r = 17 + v * 14 + 16 * sin((PI * (q + 0.5)) / (k * 2)) ** 1.5, w = (i / n) * 2 * PI; return [cos(w) * r, sin(w) * r]; });
      let d = '';
      pkt.forEach((q, i) => { const m = pkt[(i + 1) % n], v = pkt[(i + n - 1) % n]; if (!i) d = `M${((v[0] + q[0]) / 2).toFixed(1)} ${((v[1] + q[1]) / 2).toFixed(1)}`; d += `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${((q[0] + m[0]) / 2).toFixed(1)} ${((q[1] + m[1]) / 2).toFixed(1)}`; });
      const kreis = (r) => `M${r} 0A${r} ${r} 0 1 0 -${r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
      $('path', b).setAttribute('d', d + 'Z' + kreis(9));
    });

    const mmss = (s) => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;
    const beschriften = () => {
      const b = wahl[ids.indexOf(aktiv)], name = $('b', b).textContent;
      sonne.setAttribute('aria-label', `${a ? wort.pause : wort.spiel}: ${name}`);
      zeitEl.textContent = `${mmss(a ? a.currentTime : 0)} / ${mmss(D[aktiv].dauer)}`;
    };
    const waehlen = (id) => {
      if (id === aktiv) return;
      alt = aktiv; aktiv = id; wechsel = 0;
      klangAlt = klangT < 1 ? mischH(klangAlt, klangNeu, sanft(0, 1, klangT)) : klangNeu; klangNeu = KLANGHIMMEL[id]; klangT = 0;
      const b = wahl[ids.indexOf(id)];
      wahl.forEach((e) => e.setAttribute('aria-pressed', e === b));
      titel.classList.add('wechselt');
      setTimeout(() => { $('b', titel).textContent = $('b', b).textContent; $('span', titel).textContent = $('i', b).textContent; titel.classList.remove('wechselt'); }, RUHIG ? 0 : 340);
      aufwachen();
    };
    const spielen = () => {
      a = tonStart(aktiv, 0, () => { a = null; land.classList.remove('laeuft'); beschriften(); wecken(); }, () => { $('span', titel).textContent = wort.fehler; });
      if (ton) land.classList.add('laeuft');
      beschriften();
    };
    const halten = () => tonStopp();
    sonne.addEventListener('click', () => (a ? halten() : spielen()));
    wahl.forEach((b) => b.addEventListener('click', () => { if (b.dataset.klang === aktiv && a) { halten(); return; } waehlen(b.dataset.klang); spielen(); }));
    const blaettern = (d) => { const lief = !!a; waehlen(ids[(ids.indexOf(aktiv) + d + ids.length) % ids.length]); lief ? spielen() : beschriften(); };
    $('[data-vor]', land).addEventListener('click', () => blaettern(1));
    $('[data-zurueck]', land).addEventListener('click', () => blaettern(-1));
    // iOS lässt die Lautstärke nur über die Tasten ändern: dann keinen Regler zeigen.
    const probe = new Audio(); probe.volume = 0.5; if (probe.volume !== 0.5 || /iP(hone|ad|od)/.test(navigator.userAgent)) regler.closest('label').remove();
    regler.addEventListener('input', () => { lautstaerke = +regler.value; if (ton) ton.a.volume = lautstaerke; });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && a) halten(); }, { rootMargin: '-10% 0px' }).observe(land);

    // Hügellinien: gemeinsame Formen, die jeder Klang anders formt
    const FORM = { // Hub, Dichte, Tempo, Farbe hinten, Farbe vorn
      morgenchor: [0.05, 1, 0.05, '#4F6248', '#14302A'], harfenwiese: [0.032, 1.5, 0.07, '#3F6A4C', '#12332A'], meer: [0.018, 3.4, 0.55, '#2F6463', '#0F2F31'],
      kalimba: [0.042, 0.8, 0.04, '#6B5533', '#2A2416'], klangschalen: [0.012, 0.9, 0.05, '#30514C', '#102B27'], morgenlicht: [0.06, 0.7, 0.04, '#7C7F58', '#2B4435'],
    };
    for (const k in FORM) { FORM[k][3] = rgb(FORM[k][3]); FORM[k][4] = rgb(FORM[k][4]); }
    let phase = 0;
    const huegel = (x, w, h, o, u) => {
      const F = FORM[aktiv], G = alt ? FORM[alt] : F, m = sanft(0, 1, wechsel);
      const q = [0, 1, 2].map((i) => misch(G[i], F[i], m)), c1 = mischF(G[3], F[3], m), c2 = mischF(G[4], F[4], m);
      for (let i = 0; i < 4; i++) {
        const y0 = h * (0.86 + i * 0.042), hub = h * q[0] * (1 - i * 0.14) * (1 + tief * 0.5), k = ((2 * PI) / max(700, w * 0.8)) * q[1] * (1 + i * 0.22);
        x.beginPath(); x.moveTo(0, h);
        for (let p = 0; p <= w + 10; p += 10) x.lineTo(p, y0 + sin(p * k + phase * (1 + i * 0.4) + i * 2.1) * hub + sin(p * k * 2.1 - phase * 0.7 + i) * hub * 0.35);
        x.lineTo(w, h); x.closePath();
        const v = x.createLinearGradient(0, y0 - hub, 0, h), c = mischF(c1, c2, i / 3);
        v.addColorStop(0, css(c, 0.62)); v.addColorStop(1, css(mischF(c2, rgb('#0B1D18'), 0.45), 0.9));
        x.fillStyle = v; x.fill();
      }
    };
    const SZENE = {
      morgenchor(x, w, h) {
        x.lineWidth = 1.7; x.lineCap = 'round';
        for (let i = 0; i < (w > 720 ? 15 : 7); i++) {
          const g = 0.5 + ((i * 7) % 10) / 12, px = (((i * 0.137 + zeit * 0.0075 * (0.6 + g)) % 1.15) - 0.07) * w, py = h * (i % 3 ? 0.8 + ((i * 0.31) % 0.07) : 0.05 + ((i * 0.17) % 0.06)) + sin(zeit * 0.5 + i) * 12;
          const fl = sin(zeit * (4.2 + g * 2) + i * 2) * (0.35 + hoch * 0.8), b = 9 * g + 3;
          x.strokeStyle = `rgba(241,225,191,${0.3 + g * 0.35})`;
          x.beginPath(); x.moveTo(px - b, py - b * fl * 0.7); x.quadraticCurveTo(px - b * 0.4, py - b * 0.35 * (1 + fl), px, py); x.quadraticCurveTo(px + b * 0.4, py - b * 0.35 * (1 + fl), px + b, py - b * fl * 0.7); x.stroke();
        }
      },
      harfenwiese(x, w, h) {
        const n = round(klemm(w / 15, 26, 96));
        for (let i = 0; i < n; i++) {
          const px = ((i + 0.5) / n) * w, hoehe = h * (0.1 + 0.07 * (0.5 + 0.5 * sin(i * 1.9)) + 0.03 * sin((i / n) * 9)), y0 = h * 0.98;
          const wind = sin(zeit * 0.6 + i * 0.16) * 14 + sin(zeit * (9 + (i % 5)) + i) * 7 * mitte * (0.5 + 0.5 * sin(i * 0.7 + zeit));
          const v = x.createLinearGradient(0, y0 - hoehe, 0, y0); v.addColorStop(0, `rgba(227,224,180,${0.5 + mitte * 0.3})`); v.addColorStop(1, 'rgba(227,224,180,0)');
          x.strokeStyle = v; x.lineWidth = 1.15; x.beginPath(); x.moveTo(px, y0); x.quadraticCurveTo(px + wind * 0.2, y0 - hoehe * 0.55, px + wind, y0 - hoehe); x.stroke();
          x.fillStyle = `rgba(241,233,200,${0.4 + mitte * 0.45})`; x.beginPath(); x.arc(px + wind, y0 - hoehe, 1.5 + (i % 3) * 0.6, 0, 7); x.fill();
        }
      },
      meer(x, w, h) {
        for (let i = 0; i < 9; i++) {
          const y0 = h * (0.8 + i * 0.021), hub = (4 + i * 1.8) * (0.7 + mitte * 1.1);
          x.beginPath();
          for (let p = 0; p <= w + 10; p += 10) { const y = y0 + sin(p * (0.012 - i * 0.0006) + zeit * (0.5 + i * 0.05) + i * 1.7) * hub + sin(p * 0.027 - zeit * 0.4 + i) * hub * 0.4; p ? x.lineTo(p, y) : x.moveTo(p, y); }
          const v = x.createLinearGradient(0, 0, w, 0), al = 0.12 + i * 0.035 + mitte * 0.2; v.addColorStop(0, 'rgba(215,227,207,0)'); v.addColorStop(0.5, `rgba(222,232,212,${al})`); v.addColorStop(1, 'rgba(215,227,207,0)');
          x.strokeStyle = v; x.lineWidth = 1.3; x.stroke();
        }
      },
      kalimba(x, w, h) {
        if (zeit > naechsterTropfen) { naechsterTropfen = zeit + (a ? 0.75 - mitte * 0.55 : 1.9); tropfen.push({ x: w * (0.05 + ((tropfen.z = ((tropfen.z || 0) + 0.618) % 1)) * 0.9), y: h * (0.84 + ((zeit * 7.3) % 1) * 0.13), t: zeit, g: 0.6 + mitte * 0.7 }); }
        while (tropfen.length && zeit - tropfen[0].t > 4.5) tropfen.shift();
        for (const d of tropfen) {
          const t = zeit - d.t, fall = klemm(t / 0.9), y = misch(d.y - h * 0.2, d.y, fall * fall);
          if (fall < 1) { x.fillStyle = `rgba(240,211,160,${0.75 * fall})`; x.beginPath(); x.ellipse(d.x, y, 2.6, 4.2, 0, 0, 7); x.fill(); }
          else for (let i = 0; i < 3; i++) { const r = (t - 0.9 - i * 0.28) * 44 * d.g; if (r > 0) { x.strokeStyle = `rgba(240,211,160,${klemm(0.75 - r / 105)})`; x.lineWidth = 1.4; x.beginPath(); x.ellipse(d.x, d.y, r, r * 0.27, 0, 0, 7); x.stroke(); } }
        }
      },
      klangschalen(x, w, h, o) {
        if (!ringe.length || zeit - ringe[ringe.length - 1] > (a ? 1.15 : 2.4)) ringe.push(zeit);
        while (ringe.length && zeit - ringe[0] > 11) ringe.shift();
        for (const r0 of ringe) { const r = o.r + (zeit - r0) * max(70, w * 0.06), al = klemm(1 - r / (w * 0.62 + 160)) * (0.14 + tief * 0.26); x.strokeStyle = `rgba(232,221,200,${al})`; x.lineWidth = 1.5 + tief * 1.6; x.beginPath(); x.arc(o.x, o.y, r, 0, 7); x.stroke(); }
      },
      morgenlicht(x, w, h, o) {
        for (let i = 0; i < 9; i++) {
          const wi = -PI / 2 + (i - 4) * 0.36 + sin(zeit * 0.12 + i) * 0.07, br = 0.055 + 0.03 * sin(i * 2.3 + zeit * 0.25), L = max(w, h) * 0.75;
          const v = x.createRadialGradient(o.x, o.y, o.r, o.x, o.y, L); v.addColorStop(0, `rgba(255,241,210,${0.07 + mitte * 0.11})`); v.addColorStop(1, 'rgba(255,241,210,0)');
          x.fillStyle = v; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x + cos(wi - br) * L, o.y + sin(wi - br) * L); x.lineTo(o.x + cos(wi + br) * L, o.y + sin(wi + br) * L); x.fill();
        }
        for (let i = 0; i < 34; i++) { const px = ((i * 0.618) % 1) * w + sin(zeit * 0.2 + i) * 26, py = h - (((i * 0.37 + zeit * 0.011) % 1) * h); x.fillStyle = `rgba(255,246,224,${(0.25 + hoch * 0.5) * sin(PI * klemm(py / h))})`; x.beginPath(); x.arc(px, py, 1 + (i % 4) * 0.7, 0, 7); x.fill(); }
      },
    };

    const raum = $('.innen', land);
    aufgabe(land, (dt) => {
      raum.style.opacity = sanft(0.68, 0.94, land.getBoundingClientRect().bottom / innerHeight).toFixed(3);
      if (wechsel < 1) wechsel = RUHIG ? 1 : min(1, wechsel + dt / 1.1);
      if (klangT < 1) klangT = RUHIG ? 1 : min(1, klangT + dt / 1.4);
      const d = D[aktiv], t = a ? a.currentTime : 0, i = t * 10;
      const wert = (l) => (a && t > 0 ? misch(l[min(floor(i), l.length - 1)], l[min(floor(i) + 1, l.length - 1)], i % 1) : 0);
      const k = min(1, dt * 9);
      tief += (wert(d.T) - tief) * k; mitte += (wert(d.M) - mitte) * k; hoch += (wert(d.H) - hoch) * k;
      pegel = max(tief, mitte, hoch) * (a ? 1 : 0.999);
      phase += dt * misch((alt ? FORM[alt] : FORM[aktiv])[2], FORM[aktiv][2], wechsel) * (RUHIG ? 0 : 1 + tief);
      if (!RUHIG) sonne.style.setProperty('--p', (1 + pegel * 0.055).toFixed(4));
      if (a) { const s = `${mmss(t)} / ${mmss(d.dauer)}`; if (zeitEl.textContent !== s) zeitEl.textContent = s; }
      const ruht = RUHIG || muede(), kenn = `${aktiv}${f.w}${f.h}`;
      if (ruht && !a && wechsel === 1 && kenn === gemalt && pegel < 0.01) return klangT < 1;
      gemalt = kenn;
      const { x, w, h } = f, q = land.getBoundingClientRect(), b = sonne.getBoundingClientRect(), o = { x: b.left - q.left + b.width / 2, y: b.top - q.top + b.height / 2, r: sonne.offsetWidth / 2 };
      x.clearRect(0, 0, w, h);
      const m = sanft(0, 1, wechsel), unten = { klangschalen: 1, morgenlicht: 1 };
      const malen = (id, al) => { if (al > 0.01) { x.save(); x.globalAlpha = al; SZENE[id](x, w, h, o); x.restore(); } };
      if (alt && unten[alt]) malen(alt, 1 - m); if (unten[aktiv]) malen(aktiv, alt ? m : 1);
      huegel(x, w, h);
      if (alt && !unten[alt]) malen(alt, 1 - m); if (!unten[aktiv]) malen(aktiv, alt ? m : 1);
      // Wellenform rund um die Sonne: 96 echte Messwerte, der gehörte Teil leuchtet
      const N = d.p.length, vorn = a ? t / d.dauer : -1, hell = 0.75 + 0.25 * m;
      x.lineCap = 'round'; x.lineWidth = max(2, (2 * PI * o.r) / N * 0.42);
      for (let j = 0; j < N; j++) {
        const wi = (j / N) * 2 * PI - PI / 2, alter = alt ? D[alt].p[j] : d.p[j], v = misch(alter, d.p[j], m), nah = a ? exp(-(((j / N - vorn) * 26) ** 2)) : 0;
        const r1 = o.r * (1 + pegel * 0.055) + 14, r2 = r1 + 3 + v * o.r * 0.42 * (1 + nah * 0.35) + nah * pegel * 10;
        x.strokeStyle = j / N <= vorn ? `rgba(255,244,218,${hell})` : `rgba(241,225,191,${0.36 * hell})`;
        x.beginPath(); x.moveTo(o.x + cos(wi) * r1, o.y + sin(wi) * r1); x.lineTo(o.x + cos(wi) * r2, o.y + sin(wi) * r2); x.stroke();
      }
      return true;
    });
    beschriften();
  }

  // ------------------------------------------------------------ Entwicklung
  {
    const teil = $('.entwicklung'), geraet = $('.haft.geraet .iphone', teil), schritte = $$('.schritt', teil), tafeln = $$('.tafel figure', teil);
    const tel = new Telefon(geraet), arten = tel.szenen.map((s) => s.dataset.art);
    const rundgang = $('.rundgang', teil), gestapelt = matchMedia('(min-width:721px) and (min-height:561px)'), figuren = schritte.map((s) => $('.mobil figure', s));
    let jetzt = -1, uhr = 0;
    const gesehen = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting && !gestapelt.matches) e.target.classList.add('da'); }), { threshold: 0.15 });
    figuren.forEach((f) => gesehen.observe(f));
    const setze = (i) => {
      if (i === jetzt) return; jetzt = i; clearTimeout(uhr);
      schritte.forEach((s, n) => { s.classList.toggle('an', n === i); s.classList.toggle('vorbei', n < i); if (gestapelt.matches) figuren[n].classList.toggle('da', n === i); });
      tafeln.forEach((t, n) => t.classList.toggle('da', n === i));
      if (i === 0) tel.zeige(0);
      if (i === 1) { tel.zeige(arten.indexOf('rueckblick')); uhr = setTimeout(() => tel.zeige(arten.indexOf('profil')), RUHIG ? 0 : 2600); }
      if (i === 2) tel.zeige(arten.indexOf('statistik'));
    };
    const mobil = $$('.schritt .mobil .iphone', teil).map((e) => new Telefon(e));
    mobil.forEach((t) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); t.zeige(0); t.ziel[1] = -6; } }, { threshold: 0.45 }).observe(t.el));
    if (MAUS) teil.addEventListener('pointermove', (e) => { const r = geraet.getBoundingClientRect(); if (r.width) tel.neigen(klemm((e.clientX - r.left - r.width / 2) / (innerWidth / 2), -1, 1), klemm((e.clientY - r.top - r.height / 2) / (innerHeight / 2), -1, 1)); });
    const innen = $('.innen', teil);
    const lichtwechsel = () => {
      const r = teil.getBoundingClientRect(), vh = innerHeight;
      if (r.top > vh || r.bottom < 0) return;
      // Text erst zeigen, wenn der Himmel hell genug ist; am Ende rechtzeitig ausblenden.
      const p = $('.auftakt', teil).getBoundingClientRect();
      $('.auftakt', teil).style.opacity = sanft(0.56, 0.44, r.top / vh).toFixed(3);
      $('.rundgang', teil).style.opacity = sanft(0.6, 0.86, r.bottom / vh).toFixed(3);
      let i = 0;
      if (gestapelt.matches) {
        // Drei gleich lange Abschnitte; an den Grenzen etwas Spiel, damit nichts hin und her springt.
        const g = rundgang.getBoundingClientRect(), p3 = klemm(-g.top / (g.height - vh)) * 3;
        i = min(2, floor(p3));
        if (jetzt >= 0 && Math.abs(i - jetzt) === 1 && Math.abs(p3 - max(i, jetzt)) < 0.08) i = jetzt;
      } else schritte.forEach((s, n) => { if (s.getBoundingClientRect().top < vh * 0.45) i = n; });
      if (p.bottom < vh * 1.2) setze(i);
    };
    addEventListener('scroll', lichtwechsel, { passive: true }); addEventListener('resize', lichtwechsel); lichtwechsel();
    gestapelt.addEventListener('change', () => { jetzt = -1; lichtwechsel(); });

    // Punkte im Verlauf erklären sich unter Maus oder Finger
    for (const v of $$('.verlauf', teil)) {
      const svg = $('svg', v), tipp = $('.tipp', v), pkt = $$('circle.p', v);
      const zeig = (e) => {
        const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 560;
        const c = pkt.reduce((b, k) => (Math.abs(k.cx.baseVal.value - x) < Math.abs(b.cx.baseVal.value - x) ? k : b));
        const [a, b] = c.dataset.t.split('|'); tipp.innerHTML = `<b>${b}</b><br>${a}`;
        const cx = (c.cx.baseVal.value / 560) * r.width, cy = (c.cy.baseVal.value / 360) * r.height;
        tipp.style.transform = `translate(${klemm(cx - tipp.offsetWidth / 2, 0, r.width - tipp.offsetWidth)}px,${cy > 80 ? cy - tipp.offsetHeight - 14 : cy + 16}px)`; tipp.style.opacity = 1;
      };
      v.addEventListener('pointermove', zeig); v.addEventListener('pointerdown', zeig); v.addEventListener('pointerleave', () => { tipp.style.opacity = 0; });
    }
  }

  // Der Himmel wird zuerst gerechnet: alle anderen Aufgaben lesen seinen Stand.
  aufgaben.unshift({ tick: () => { jetztHimmel = himmelRechnen(); return false; } });
  aufgaben.push({ tick: () => { kopfPruefen(); return false; } });
  wecken();
})();
