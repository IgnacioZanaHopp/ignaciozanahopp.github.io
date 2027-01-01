{
const $ = id => document.getElementById(id), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const secs = [...document.querySelectorAll('section')];
const rapido = $('rapido');

// --- Brújula: apunta a la próxima parada y sirve de navegación ---
const estado = window.viaje = { meta: 0, secs, quieto };
let actual = -1, topes = [], fichas = [];
const tactil = matchMedia('(pointer:coarse)').matches;
function ubicar() { topes = secs.map(s => s.getBoundingClientRect().top + scrollY); fichas = [...document.querySelectorAll('.panel,.cartel')].map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY, r.width]; }); medir(); }
function medir() {
  const vh = innerHeight; let p = 0;
  for (let i = 1; i < secs.length; i++) p += Math.min(1, Math.max(0, (vh - topes[i] + scrollY) / (vh * .8)));
  estado.meta = p;
  estado.tapado = rapido.open || fichas.some(([a, b, w]) => w > innerWidth * .85 && a < scrollY + vh * .12 && b > scrollY + vh * .95);
  const n = Math.round(p), sig = (n + 1) % secs.length;
  if (n !== actual) {
    actual = n;
    $('rumbo').textContent = secs[sig].dataset.n;
    $('pose').setAttribute('aria-label', 'Ir a la próxima parada: ' + secs[sig].dataset.n);
    document.querySelectorAll('nav a').forEach(a => a.hash === '#' + secs[n].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const giro = [70, -60, 65, -65, 60, 180][n];
    quieto ? gsap.set('#aguja', { rotation: giro, svgOrigin: '32 27' }) : gsap.to('#aguja', { rotation: giro, svgOrigin: '32 27', duration: 1.8, ease: 'elastic.out(1,.35)' });
  }
}
addEventListener('scroll', medir, { passive: true }); addEventListener('resize', ubicar); addEventListener('load', ubicar); document.fonts?.ready.then(ubicar); new ResizeObserver(ubicar).observe(document.querySelector('main')); ubicar();
$('pose').onclick = () => secs[(actual + 1) % secs.length].scrollIntoView();

// --- Resumen para reclutadores ---
{
  const abrir = $('abrir-rapido'), video = $('rapido-video');
  const movimiento = matchMedia('(prefers-reduced-motion:reduce)');
  let posicion, scrollAnterior;
  function reproducir() {
    if (!rapido.open || movimiento.matches || document.hidden) { video.pause(); return; }
    video.play().catch(() => { /* Los controles permiten iniciarlo si se bloquea la reproducción. */ });
  }
  function mostrar() {
    if (rapido.open) return;
    posicion = { left: scrollX, top: scrollY, behavior: 'instant' };
    scrollAnterior = document.body.style.getPropertyValue('--rapido-scroll');
    document.body.style.setProperty('--rapido-scroll', `${-scrollY}px`);
    document.documentElement.classList.add('rapido-abierto');
    rapido.showModal();
    rapido.scrollTop = 0;
    estado.tapado = true;
    reproducir();
  }
  // Queda en el historial: así el gesto de volver del celular cierra el resumen y no la página.
  abrir.addEventListener('click', () => { history.pushState({ rapido: 1 }, '', '#rapido'); mostrar(); });
  rapido.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', () => rapido.close()));
  // Esc usa el cierre nativo del dialog; todos los caminos restauran la página aquí.
  rapido.addEventListener('close', () => {
    if (rapido.open) return;
    video.pause();
    document.documentElement.classList.remove('rapido-abierto');
    if (scrollAnterior) document.body.style.setProperty('--rapido-scroll', scrollAnterior);
    else document.body.style.removeProperty('--rapido-scroll');
    if (location.hash === '#rapido') history.state?.rapido ? history.back() : history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(posicion);
    ubicar();
    abrir.focus({ preventScroll: true });
  });
  video.addEventListener('play', () => { if (!rapido.open) video.pause(); });
  movimiento.addEventListener('change', reproducir);
  document.addEventListener('visibilitychange', reproducir);
  addEventListener('hashchange', () => {
    if (location.hash === '#rapido') mostrar();
    else if (rapido.open) rapido.close();
  });
  if (location.hash === '#rapido') mostrar();
}

// --- Videos de Ohralia y del agente: corren solo cuando están a la vista ---
for (const [caja, boton, que] of [['.en-uso', 'pausa-ohralia', 'video'], ['.partida', 'pausa', 'videos']]) {
  const zona = document.querySelector(caja), vids = [...zona.querySelectorAll('video')], bot = $(boton); let quiere = !quieto, cerca = false;
  const dar = () => { bot.textContent = `${quiere ? 'Pausar' : 'Ver'} ${que}`; vids.forEach(v => quiere && cerca ? v.play().catch(e => { if (e.name === 'NotAllowedError') v.controls = true; }) : v.pause()); };
  new IntersectionObserver(x => { cerca = x[x.length - 1].isIntersecting; dar(); }, { rootMargin: '150px 0px' }).observe(zona);
  bot.onclick = () => { quiere = !quiere; dar(); };
}

// --- Movimiento de la interfaz ---
gsap.registerPlugin(ScrollTrigger);
if (!quieto) {
  gsap.from('.hero > *', { y: 36, duration: 1, stagger: .12, ease: 'power3.out' });
  if (!tactil) document.querySelectorAll('.panel').forEach(el => gsap.from(el.children, { y: i => 40 + i * 14, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 45%', scrub: .6 } }));
  gsap.fromTo('.cartel', { rotation: 7, y: 90 }, { rotation: -1.2, y: 0, ease: 'back.out(1.6)', duration: 1.1, scrollTrigger: { trigger: '.cartel', start: 'top 85%' } });
  const bola = document.createElement('i'), r = document.querySelector('.ruta'); r.append(bola);
  gsap.timeline({ repeat: -1, repeatDelay: .8, scrollTrigger: { trigger: r, toggleActions: 'play pause resume pause' } })
    .to(bola, { left: '25%', duration: .7, ease: 'power2.inOut' }).to(bola, { left: '50%', duration: .7, ease: 'power2.inOut' }, '+=.35').to(bola, { left: '75%', duration: .7, ease: 'power2.inOut' }, '+=.35').to(bola, { scale: 1.5, duration: .25, yoyo: true, repeat: 1 });
}

// --- Demo: Q-learning tabular ---
const W = 10, H = 6, N = W * H, INI = 5 * W, FIN = W - 1, D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const cv = $('juego'), c = cv.getContext('2d'), cu = $('curva'), g = cu.getContext('2d');
let malo, Q, pos, eps, pasos, ep, hist, tEp, corre = !quieto, visible = false, dib = { x: 0, y: 5 }, acum = 0;
const mover = (s, a) => { const x = s % W + D[a][0], y = (s / W | 0) + D[a][1]; return x < 0 || y < 0 || x >= W || y >= H ? s : y * W + x; };
const maxQ = s => Math.max(Q[s * 4], Q[s * 4 + 1], Q[s * 4 + 2], Q[s * 4 + 3]);
const mejor = s => { const m = maxQ(s), o = [0, 1, 2, 3].filter(a => Q[s * 4 + a] === m); return o[Math.random() * o.length | 0]; };
function hayRuta() { const v = new Set([INI]), f = [INI]; while (f.length) { const s = f.pop(); if (s === FIN) return true; for (let a = 0; a < 4; a++) { const n = mover(s, a); if (!v.has(n) && !malo[n]) { v.add(n); f.push(n); } } } return false; }
function olvidar() { Q = new Float32Array(N * 4); pos = INI; eps = .35; pasos = ep = 0; hist = []; dib = { x: 0, y: 5 }; }
function mapa(fijo) { do { malo = new Uint8Array(N); if (fijo) fijo.forEach(i => malo[i] = 1); else for (let i = 0; i < 15; i++) { const k = Math.random() * N | 0; if (k !== INI && k !== FIN) malo[k] = 1; } } while (!hayRuta()); olvidar(); }
function paso() {
  const a = Math.random() < eps ? Math.random() * 4 | 0 : mejor(pos), n = mover(pos, a), fin = n === FIN, cae = malo[n];
  const r = fin ? 1 : cae ? -1 : -.01, i = pos * 4 + a;
  Q[i] += .4 * (r + (fin || cae ? 0 : .96 * maxQ(n)) - Q[i]);
  pos = n; pasos++;
  if (fin || cae || pasos > 150) { hist.push(fin ? 1 : 0); if (hist.length > 60) hist.shift(); ep++; pasos = 0; pos = INI; eps = Math.max(.02, eps * .985); return true; }
}
function pintar() {
  const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = w * H / W, k = w / W;
  if (!w) return;
  if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  c.setTransform(r, 0, 0, r, 0, 0); c.lineCap = 'round';
  for (let s = 0; s < N; s++) {
    const x = s % W, y = s / W | 0, cx = (x + .5) * k, cy = (y + .5) * k, v = Math.max(0, Math.min(1, maxQ(s)));
    c.fillStyle = (x + y) % 2 ? '#0b57a8' : '#0d60b6'; c.fillRect(x * k, y * k, k + 1, k + 1);
    if (malo[s]) { c.strokeStyle = '#bfe6ff'; c.lineWidth = k * .06; c.beginPath(); for (let t = 0; t < 15; t += .3) { const q = t / 15 * k * .4, u = t + (quieto ? 0 : performance.now() / 500); c.lineTo(cx + Math.cos(u) * q, cy + Math.sin(u) * q * .8); } c.stroke(); }
    else if (v > .02 && s !== FIN) { c.save(); c.translate(cx, cy); c.rotate([0, 1, 2, 3][[0, 1, 2, 3].reduce((m, a) => Q[s * 4 + a] > Q[s * 4 + m] ? a : m, 0)] * Math.PI / 2); c.globalAlpha = .25 + v * .75; c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(0, -k * .22); c.lineTo(k * .15, k * .12); c.lineTo(0, k * .04); c.lineTo(-k * .15, k * .12); c.fill(); c.restore(); }
  }
  const fx = (FIN + .5) * k, fy = .5 * k; // cofre
  c.fillStyle = '#5c3117'; c.fillRect(fx - k * .34, fy - k * .24, k * .68, k * .52); c.fillStyle = '#a5653a'; c.fillRect(fx - k * .3, fy - k * .2, k * .6, k * .16); c.fillRect(fx - k * .3, fy, k * .6, k * .23); c.fillStyle = '#ffd24a'; c.fillRect(fx - k * .08, fy - k * .1, k * .16, k * .2);
  const bx = (dib.x + .5) * k, by = (dib.y + .55) * k; // barquito
  c.fillStyle = '#7a4524'; c.beginPath(); c.moveTo(bx - k * .36, by + k * .08); c.lineTo(bx + k * .38, by + k * .08); c.lineTo(bx + k * .24, by + k * .3); c.lineTo(bx - k * .24, by + k * .3); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx, by - k * .42); c.quadraticCurveTo(bx + k * .4, by - k * .2, bx, by + k * .03); c.fill(); c.fillStyle = '#cf1f2e'; c.fillRect(bx - k * .24, by - k * .44, k * .24, k * .14); c.fillStyle = '#12233f'; c.fillRect(bx - k * .02, by - k * .44, k * .045, k * .54);
  // historial
  const gw = cu.clientWidth, gh = cu.clientHeight; if (cu.width !== Math.round(gw * r)) { cu.width = Math.round(gw * r); cu.height = gh * r; }
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, gw, gh); const b = gw / 60;
  for (let i = 0; i < 60; i++) { const v = hist[i]; g.fillStyle = v === undefined ? '#e3eaf3' : v ? '#0b57a8' : '#cf1f2e'; const al = v ? gh : gh * .3; g.fillRect(i * b, gh - al, Math.max(1, b - 1.5), al); }
  const u = hist.slice(-20); $('ep').textContent = ep; $('ok').textContent = (u.length ? Math.round(u.reduce((a, z) => a + z, 0) / u.length * 100) : 0) + '%';
}
let par = 0;
function ciclo() {
  if (visible && !(tactil && (par ^= 1))) {
    if (corre) { acum += +$('vel').value / (tactil ? 3 : 6); let salto = false; while (acum >= 1) { acum--; salto = paso() || salto; } if (salto) { dib.x = 0; dib.y = 5; } }
    dib.x += (pos % W - dib.x) * (tactil ? .7 : .45); dib.y += ((pos / W | 0) - dib.y) * (tactil ? .7 : .45); pintar();
  }
  requestAnimationFrame(ciclo);
}
mapa([12, 14, 17, 23, 26, 31, 34, 38, 42, 45, 47, 53]);
if (quieto) { for (let i = 0; i < 9000; i++) paso(); pos = INI; }
$('jugar').textContent = corre ? 'Pausar' : 'Entrenar';
$('jugar').onclick = e => { corre = !corre; e.target.textContent = corre ? 'Pausar' : 'Entrenar'; };
$('mapa').onclick = () => mapa(); $('cero').onclick = olvidar;
cv.onclick = e => { const b = cv.getBoundingClientRect(), s = ((e.clientY - b.top) / b.height * H | 0) * W + ((e.clientX - b.left) / b.width * W | 0); if (s === INI || s === FIN || s >= N) return; malo[s] ^= 1; if (!hayRuta()) { malo[s] = 0; return; } eps = Math.max(eps, .25); hist = []; };
const io = new IntersectionObserver(x => visible = x[0].isIntersecting); io.observe(cv);
pintar(); requestAnimationFrame(ciclo);
}
