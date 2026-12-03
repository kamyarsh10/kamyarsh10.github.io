// Kamyar hub: the shell shared by every page + page modules that mount when their markup is on the page.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WA = 'https://wa.me/34641629730?text=';
const ROUTES = ['/', '/trabajos/', '/probador/', '/precios/', '/sobre-mi/'];
let booted = false, lang = 'es', typed = '', scene = null, lenis = null, page = null;
const T = (o) => o[lang];
const bizName = () => typed.trim();
try { typed = sessionStorage.getItem('biz') || ''; } catch (e) {}

// old one-page links keep working
const OLD = {'#precios': '/precios/', '#como': '/precios/#como', '#probador': '/probador/', '#sobre-mi': '/sobre-mi/'};
if (location.pathname === '/' && OLD[location.hash]) { const [p, h] = OLD[location.hash].split('#'); location.replace(p + location.search + (h ? '#' + h : '')); }

// ---------- scrolling: Lenis on mouse and trackpad, native on touch ----------
const smoothTo = (y, now) => { if (lenis) lenis.scrollTo(y, {immediate: !!now, force: true}); else scrollTo({top: y, behavior: now || reduce.matches ? 'instant' : 'smooth'}); };
async function startLenis() {
  if (!fine.matches || reduce.matches) return;
  try {
    const {default: Lenis} = await import('lenis');
    lenis = new Lenis({lerp: .095, smoothWheel: true, syncTouch: false, autoRaf: false}); window.lenis = lenis;
    lenis.on('scroll', () => { if (page) page.scroll(scrollY); });
  } catch (e) { lenis = null; }
}

// ---------- one loop for the whole site ----------
let tick = true, last = 0, lastY = -1, running = false, docH = 1;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (lenis) lenis.raf(now);
  const y = scrollY;
  if (y !== lastY) { lastY = y; tick = true; }
  if (tick) { tick = false; onScroll(y); }
  if (page) page.frame(dt, y);
  if (scene) scene.frame(dt, y, page ? page.burst(y) : 0);
  if (!reduce.matches && !document.hidden) requestAnimationFrame(loop); else running = false;
}
const run = () => { if (!running && !reduce.matches && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
document.addEventListener('visibilitychange', run);
if (reduce.matches) addEventListener('scroll', () => requestAnimationFrame(() => { onScroll(scrollY); if (scene) scene.still(scrollY); }), {passive: true});
const bar = $('.progress');
function onScroll(y) {
  bar.style.transform = `scaleX(${clamp(y / docH, 0, 1).toFixed(4)})`;
  if (page) { if (!lenis) page.scroll(y); page.update(y); }
  fx.pick(y);
}

// ---------- which figure the particles form: the last [data-fx] whose top has passed 62% of the screen ----------
// data-fx="name x y size opacity tilt" (x, y from -1 to 1); data-fxm is the phone version
const fx = (() => {
  let list = [], hover = null, active = null;
  const parse = (el) => {
    const s = (innerWidth <= 820 && el.dataset.fxm) || el.dataset.fx, [name, x, y, sz, o, tilt] = s.split(' ');
    const t = {el0: el, name, x: +x || 0, y: +y || 0, s: +sz || 1, o: o === undefined ? 1 : +o, tilt: +tilt || 0, id: s};
    if (name === 'mark' || name === 'word') { t.el = el.dataset.fxEl ? $(el.dataset.fxEl) : el; t.flat = true; t.id += Math.random(); }
    if (name === 'word') t.text = el.dataset.word;
    if (name === 'mark') t.live = () => clamp(scrollY / (innerHeight * .26), .14, 1) * clamp(2.2 - scrollY / (innerHeight * .45), 0, 1);
    return t;
  };
  return {
    collect() { list = $$('[data-fx]').map(el => ({t: parse(el), top: 0})); this.measure(); active = null; hover = null; },
    measure() { list.forEach(i => { i.top = i.t.el0.getBoundingClientRect().top + scrollY; }); },
    pick(y) {
      if (!scene || hover || !list.length) return;
      let t = list[0]; for (const i of list) if (i.top <= y + innerHeight * .62) t = i;
      if (t.t !== active) { active = t.t; scene.go(active); }
    },
    show(name, o) { hover = {name, x: .5, y: 0, s: 1.1, o: 1, id: 'h' + name, dur: 1.1, ...o}; if (scene) scene.go(hover); },
    hide() { if (!hover) return; hover = null; active = null; this.pick(scrollY); },
    word(el, text) { el.dataset.word = text; const i = list.find(x => x.t.el0 === el); if (!i) return; i.t = parse(el); i.t.dur = 1; active = null; this.pick(scrollY); }
  };
})();
let hoverT = 0;
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest('[data-hover-fx]');
  clearTimeout(hoverT);
  // a short pause, so sweeping across a list does not start every figure
  hoverT = setTimeout(() => { if (el) { const [n, x, y, s] = el.dataset.hoverFx.split(' '); fx.show(n, {x: +x, y: +y, s: +s}); } else if (!menu.classList.contains('open')) fx.hide(); }, el ? 90 : 220);
});

// ---------- language ----------
const collectLang = (el) => $$('[data-en]', el).forEach(n => { if (n.dataset.es === undefined) n.dataset.es = n.innerHTML; });
const applyLang = (el) => $$('[data-en]', el).forEach(n => { n.innerHTML = lang === 'en' ? n.dataset.en : n.dataset.es; });
const meta = () => { const m = $('main'); document.title = lang === 'en' ? m.dataset.titleEn : m.dataset.title; };
const pressLang = () => $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
function setLang(l) {
  lang = l; root.lang = l; applyLang(document); meta(); pressLang();
  try { localStorage.setItem('lang', l); } catch (e) {}
  if (page) page.lang(); personalise(); layoutSoon();
}
$$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

// a typed name follows the visitor: the closing headline and the WhatsApp messages use it
function personalise() {
  const n = bizName();
  const msg = n
    ? (lang === 'en' ? `Hi Kamyar, I saw your portfolio and I'd like to see a draft for ${n}` : `Hola Kamyar, he visto tu portfolio y me gustaría ver un boceto para ${n}`)
    : (lang === 'en' ? "Hi Kamyar, I saw your portfolio and I'd like to see a draft for my business" : 'Hola Kamyar, he visto tu portfolio y me gustaría ver un boceto para mi negocio');
  $$('#final-wa, #precios-wa, .wa-float').forEach(a => { a.href = WA + encodeURIComponent(msg); });
  $$('.plato').forEach(a => {
    const p = a.dataset.price;
    const m = lang === 'en'
      ? `Hi Kamyar, I'm interested in the ${a.dataset.planEn} website (€${p}) for ${n || 'my business'}. Could we have a quick consultation?`
      : `Hola Kamyar, me interesa la web ${a.dataset.plan} (${p} €) para ${n || 'mi negocio'}. ¿Podemos hablar para una consulta?`;
    a.href = WA + encodeURIComponent(m);
  });
  finalH.build();
}

const finalH = (() => {
  const h = document.getElementById('final-h');
  let chars = [], rects = [], vals = [];
  return {
    build() {
      const n = bizName();
      const text = n
        ? (lang === 'en' ? `Want to see ${n} in one of these?` : `¿Quieres ver ${n} en una de estas?`)
        : (lang === 'en' ? 'Want to see your business in one of these?' : '¿Quieres ver tu negocio en una de estas?');
      h.setAttribute('aria-label', text);
      h.innerHTML = text.split(' ').map(w => `<span class="wd" aria-hidden="true">${[...w].map(c => `<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ');
      vals = []; chars = [...h.querySelectorAll('.ch')]; rects = [];
    },
    move(x, y) {
      if (reduce.matches || !fine.matches) return;
      const hr = h.getBoundingClientRect();
      if (y < hr.top - 250 || y > hr.bottom + 250) return;
      if (!rects.length) rects = chars.map(c => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2 - hr.left, r.top + r.height / 2 - hr.top]; });
      chars.forEach((c, i) => {
        const k = clamp(1 - Math.hypot(rects[i][0] + hr.left - x, rects[i][1] + hr.top - y) / 260, 0, 1);
        // #F3F5F9 (on-night) -> #FFC97A (marigold, the complement of the cobalt background)
        const v = k ? `rgb(${Math.round(243 + 12 * k)},${Math.round(245 - 44 * k)},${Math.round(249 - 127 * k)})` : '';
        if (v !== vals[i]) { vals[i] = v; c.style.setProperty('--cc', v); }
      });
    },
    reset() { rects = []; }
  };
})();


// ---------- cursor light: one layer, moved on the GPU ----------
const torch = $('.torch'), fan = $('.fan');
let pq = false, px = 0, py = 0, finalOn = false;
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || reduce.matches) return;
  px = e.clientX; py = e.clientY;
  if (pq) return; pq = true;
  requestAnimationFrame(() => {
    pq = false; torch.style.transform = `translate3d(${px}px,${py}px,0)`; torch.classList.add('on');
    if (!finalOn) return;
    finalH.move(px, py); fan.style.transform = `translate3d(${((px / innerWidth - .5) * 24).toFixed(1)}px,${((py / innerHeight - .5) * 18).toFixed(1)}px,0)`;
  });
}, {passive: true});
new IntersectionObserver(([e]) => { finalOn = e.isIntersecting; }).observe($('.final'));

// ---------- main buttons lean toward the cursor ----------
let magnet = null;
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || reduce.matches) return;
  const b = e.target.closest ? e.target.closest('.btn') : null;
  if (magnet && magnet !== b) { magnet.style.removeProperty('--bx'); magnet.style.removeProperty('--by'); }
  magnet = b; if (!b) return;
  const r = b.getBoundingClientRect();
  b.style.setProperty('--bx', clamp((e.clientX - r.left - r.width / 2) * .12, -8, 8).toFixed(1) + 'px');
  b.style.setProperty('--by', clamp((e.clientY - r.top - r.height / 2) * .25, -5, 5).toFixed(1) + 'px');
}, {passive: true});

// ---------- floating WhatsApp steps aside while another WhatsApp button is on screen ----------
const wa = $('.wa-float'), seen = new Set();
const waIO = new IntersectionObserver((es) => { es.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); wa.classList.toggle('off', seen.size > 0); });

function roll(el) {
  const end = +el.dataset.n, t0 = performance.now();
  const step = (t) => { const k = clamp((t - t0) / 1300, 0, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver((es) => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  if (e.target.classList.contains('plato') && !reduce.matches) $$('[data-n]', e.target).forEach(roll);
}), {rootMargin: '0px 0px -10% 0px'});

const TRADES = [
  {f:'barberia', acc:'#E2B064', x:-9, es:'Barbería', en:'Barber', tag:{es:'Corte, barba y navaja.', en:'Cut, beard and razor.'}, nav:{es:['Servicios','Precios','Reservar'], en:['Services','Prices','Book']}},
  {f:'floristeria_eventos', acc:'#F2B497', x:-9, shade:.62, es:'Floristería', en:'Florist', tag:{es:'Flores de hoy, en tu puerta hoy.', en:'Fresh flowers, at your door today.'}, nav:{es:['Ramos','Bodas','Pedir'], en:['Bouquets','Weddings','Order']}},
  {f:'clinica_dental', acc:'#E3C483', x:-9, shade:.62, es:'Clínica dental', en:'Dental clinic', tag:{es:'Una sonrisa más bonita, que siga pareciendo tuya.', en:'A nicer smile that still looks like yours.'}, nav:{es:['Tratamientos','Equipo','Pedir cita'], en:['Treatments','Team','Book']}},
  {f:'estudio_tatuajes', acc:'#F1E6D0', x:-9, es:'Tatuaje', en:'Tattoo', tag:{es:'Cada diseño se tatúa una sola vez.', en:'Every design is tattooed only once.'}, nav:{es:['Flash','Artistas','Cita'], en:['Flash','Artists','Book']}},
  {f:'joyeria_relojeria', acc:'#E3BC74', x:0, es:'Joyería', en:'Jeweller', tag:{es:'Joyas que se quedan en la familia.', en:'Jewels that stay in the family.'}, nav:{es:['Anillos','Taller','Cita'], en:['Rings','Workshop','Visit']}},
  {f:'estudio_interiorismo', acc:'#E9A576', x:-18, shade:.55, es:'Interiorismo', en:'Interiors', tag:{es:'Tu casa, pensada para ti.', en:'Your home, designed around you.'}, nav:{es:['Proyectos','Reformas','Contacto'], en:['Projects','Renovations','Contact']}},
  {f:'estudio_yoga_pilates', acc:'#F0A07A', x:-9, es:'Pilates y yoga', en:'Pilates & yoga', tag:{es:'Muévete mejor, respira mejor.', en:'Move better, breathe better.'}, nav:{es:['Clases','Horario','Reservar'], en:['Classes','Timetable','Book']}},
  {f:'inmobiliaria_lujo', acc:'#E3C483', x:0, es:'Inmobiliaria', en:'Estate agent', tag:{es:'Encontramos tu casa. O vendemos la tuya.', en:'We find your home. Or sell yours.'}, nav:{es:['Comprar','Vender','Visitas'], en:['Buy','Sell','Viewings']}},
  {f:'detailing_coches', acc:'#E3C483', x:0, shade:.5, es:'Detailing', en:'Detailing', tag:{es:'Tu coche, como el primer día.', en:'Your car, like the first day.'}, nav:{es:['Servicios','Precios','Reservar'], en:['Services','Prices','Book']}},
  {f:'clinica_estetica', acc:'#F2B497', x:-18, shade:.5, es:'Estética', en:'Aesthetics', tag:{es:'Tu cara de siempre, más descansada.', en:'Your same face, more rested.'}, nav:{es:['Tratamientos','Doctora','Cita'], en:['Treatments','Doctor','Book']}}
];


// ================= page modules =================
function studioModule(main, on) {
  const stage = main.querySelector('.name-stage');
  const tradesEl = main.querySelector('.trades'), biz = main.querySelector('#biz');
  const body = main.querySelector('.win-body');
  const q = (s) => body.querySelector(s);
  const photo = q('.win-photo img');
  let trade = 0;
  function buildTrades() {
    tradesEl.innerHTML = TRADES.map((t, i) => `<li><button type="button" style="--c:${t.acc}" aria-pressed="${i === trade}" data-i="${i}">${T(t)}</button></li>`).join('');
  }
  on(tradesEl, 'click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    trade = +b.dataset.i;
    tradesEl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderStudio(true);
  });
  const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'y').replace(/[^a-z0-9]+/g, '');
  function renderStudio(swap) {
    const t = TRADES[trade];
    const name = bizName() || (lang === 'en' ? 'Your business' : 'Tu negocio');
    body.style.setProperty('--acc', t.acc);
    body.style.setProperty('--x', t.x + '%');
    body.style.setProperty('--shade', t.shade || .5);
    const src = `/img/preview/${t.f}.jpg`;
    if (!photo.src.endsWith(src)) photo.src = src;
    q('.win-brand').textContent = name;
    const nav = t.nav[lang];
    q('.win-l1').textContent = nav[0]; q('.win-l2').textContent = nav[1];
    body.querySelectorAll('.win-pill').forEach(p => { p.textContent = nav[2]; });
    q('.win-ghost').textContent = lang === 'en' ? 'Call' : 'Llamar';
    const n = q('.win-name');
    n.innerHTML = esc(name) + (document.activeElement === biz ? '<span class="caret"></span>' : '');
    const len = Math.max(name.length, 1);
    n.style.setProperty('--fs', clamp(112 / len, 4.6, 9) + 'cqw');
    n.style.setProperty('--fsm', clamp(150 / len, 8, 15) + 'cqw');
    q('.win-tag').textContent = T(t.tag);
    body.setAttribute('aria-label', (lang === 'en' ? 'Preview: ' : 'Vista previa: ') + `${name}, ${T(t)}`);
    const slug = slugify(typed) || (lang === 'en' ? 'yourbusiness' : 'tunegocio');
    document.querySelectorAll('.slug').forEach(s => { s.textContent = slug; });
    const msg = lang === 'en'
      ? `Hi Kamyar, I saw your portfolio and I'd like a free ${t.en.toLowerCase()} sample for ${bizName() || 'my business'}`
      : `Hola Kamyar, he visto tu portfolio y me gustaría una muestra gratis de ${t.es.toLowerCase()} para ${bizName() || 'mi negocio'}`;
    document.getElementById('ask').href = WA + encodeURIComponent(msg);
    document.getElementById('full').href = `/Websites/${t.f}.html`;
    if (swap && !reduce.matches) { body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap'); }
  }

  const label = () => (bizName() || (lang === 'en' ? 'Your name' : 'Tu nombre')).toUpperCase();
  let wait = 0;
  const say = () => { clearTimeout(wait); wait = setTimeout(() => { if (stage.isConnected) fx.word(stage, label()); }, 260); };
  const hold = () => { biz.placeholder = lang === 'en' ? biz.dataset.phEn : biz.dataset.phEs; };
  biz.value = typed; hold(); stage.dataset.word = label();
  on(biz, 'input', () => { typed = biz.value; try { sessionStorage.setItem('biz', typed); } catch (e) {} renderStudio(false); personalise(); say(); });
  on(biz, 'focus', () => renderStudio(false)); on(biz, 'blur', () => renderStudio(false));
  buildTrades(); renderStudio(false);
  return {lang() { hold(); buildTrades(); renderStudio(false); say(); }};
}

function tickerModule(main) {
  const ticker = (() => {
    const el = main.querySelector('.ticker-line');
    const names = {es:['Barbería','Cervecería','Floristería','Clínica dental','Tatuaje','Joyería','Churrería','Inmobiliaria','Pilates','Restaurante'], en:['Barber','Beer hall','Florist','Dental clinic','Tattoo','Jeweller','Churros','Estate agent','Pilates','Restaurant']};
    let anim = null, last = scrollY, rate = 1, target = 1, raf = 0;
    const ease = () => {
      target += (1 - target) * .04;
      rate += (target - rate) * .12;
      if (anim) anim.playbackRate = rate;
      raf = Math.abs(rate - 1) > .01 || Math.abs(target - 1) > .01 ? requestAnimationFrame(ease) : 0;
    };
    return {
      build() {
        const s = names[lang].map(n => `<span>${n}</span>`).join(''); el.innerHTML = s + s;
        if (anim) anim.cancel();
        anim = reduce.matches || !el.animate ? null : el.animate([{transform: 'translate3d(0,0,0)'}, {transform: 'translate3d(-50%,0,0)'}], {duration: 60000, iterations: Infinity});
      },
      update() {
        const v = Math.abs(scrollY - last); last = scrollY;
        if (!anim || scrollY > innerHeight * 2.2) return;
        target = Math.min(6, Math.max(target, 1 + v * .12));
        if (!raf) raf = requestAnimationFrame(ease);
      }
    };
  })();


  ticker.build();
  return {update: ticker.update, lang: ticker.build};
}

function inkModule(main) {
  const ink = (() => {
    const el = main.querySelector('.valor');
    let words = [], was = -1;
    return {
      split() {
        const walk = (node) => [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) frag.append(t); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s); } });
            n.replaceWith(frag);
          } else walk(n);
        });
        walk(el); was = -1; words = [...el.querySelectorAll('.w')];
      },
      update() {
        if (reduce.matches) { words.forEach(w => { w.style.color = ''; }); return; }
        const r = el.getBoundingClientRect();
        const lit = Math.round(clamp((innerHeight * .85 - r.top) / (innerHeight * .5), 0, 1) * words.length);
        if (lit === was) return; was = lit;
        words.forEach((w, i) => { w.style.color = i < lit ? '' : 'rgba(243,245,249,.22)'; });
      }
    };
  })();


  ink.split();
  return {update: ink.update, lang() { ink.split(); ink.update(); }};
}

function howModule(main) {
  const how = (() => {
    const sec = main.querySelector('.how');
    const vis = sec.querySelector('.how-vis');
    const steps = sec.querySelectorAll('.pasos li');
    let pinned = false;
    let was = -1, top = 0, span = 1;
    const set = (i) => { if (i === was) return; was = i; vis.dataset.step = i; steps.forEach((s, j) => s.classList.toggle('on', j === i)); };
    return {
      layout() {
        // phones: measure the small viewport, which stays put while the address bar hides, so the pin never flips mid-scroll
        let h = innerHeight;
        if (innerWidth <= 820) { const b = document.createElement('div'); b.style.cssText = 'position:absolute;visibility:hidden;height:100svh'; document.body.append(b); h = b.offsetHeight; b.remove(); }
        pinned = !reduce.matches && h >= (innerWidth > 820 ? 620 : 590); sec.classList.toggle('pin', pinned); if (!pinned) set(2); top = sec.getBoundingClientRect().top + scrollY; span = Math.max(1, sec.offsetHeight - innerHeight); },
      update() {
        if (!pinned) return;
        set(Math.floor(clamp((scrollY - top) / span, 0, .999) * 3));
      }
    };
  })();


  return how;
}

function portraitModule(main) {
  const img = $('.marco img', main), box = img.parentElement;
  return {update() { if (reduce.matches) return; const c = box.getBoundingClientRect(); if (c.bottom < 0 || c.top > innerHeight) return; img.style.transform = `translate3d(0,${(((c.top + c.height / 2 - innerHeight / 2) / innerHeight) * -6).toFixed(2)}%,0)`; }};
}

// each screen plays a tall capture of its demo. The image is decoded off screen before it is shown, so it never stops the scroll.
function strips(cards) {
  cards.forEach(c => { c.y = 0; c.hold = 50; c.state = 0; });
  const fit = (c) => { c.w = c.shot.clientWidth; c.max = c.img.offsetHeight - c.shot.clientHeight; };
  async function load(c) {
    c.state = 1;
    const img = new Image(); img.className = 'strip'; img.alt = ''; img.decoding = 'async'; img.src = `/img/strip/${c.name}.webp`;
    try { await img.decode(); } catch (e) { return; }
    c.img = img; c.shot.prepend(img); c.state = 2; requestAnimationFrame(() => fit(c));
  }
  return {
    play(c, dt) {
      if (!c.state) load(c);
      if (c.state < 2 || !(c.max > 0) || c.shot.classList.contains('blink')) return;
      c.shot.classList.add('live');
      if (c.hold > 0) { c.hold -= dt * 60; return; }
      c.y = Math.min(c.max, c.y + dt * 60 * c.w / 560 * (c.fast ? 3.2 : 1.1));
      c.img.style.transform = `translate3d(0,${(-c.y).toFixed(2)}px,0)`;
      if (c.y >= c.max) { c.shot.classList.add('blink'); setTimeout(() => { c.y = 0; c.hold = 70; c.img.style.transform = ''; c.shot.classList.remove('blink'); }, 650); }
    },
    stop(c) { c.shot.classList.remove('live'); },
    size() { cards.forEach(c => { if (c.img) fit(c); }); }
  };
}
const card = (li) => { const a = $('.demo', li); return {li, a, shot: $('.shot', li), name: a.dataset.shot || a.getAttribute('href').replace(/^\/Websites\/|\.html$/g, '')}; };

// home: on desktop the section is held and the row slides sideways with the scroll
function reelModule(main, on) {
  const sec = $('.reel', main), track = $('.reel-track', sec), grid = $('.reel-grid', sec);
  const cards = [...grid.children].map(card), lis = cards.map(c => c.li), player = strips(cards);
  const now = $('.reel-now', sec), bnow = $('.reel-bar-now', sec), bname = $('.reel-bar-name', sec), fill = $('.reel-bar .line i', sec);
  const arrows = $$('.reel-arrows button', sec), pad = (n) => String(n).padStart(2, '0');
  let pinned = false, dist = 0, top = 0, span = 1, cur = -1, inView = false, x = 0;
  $$('.reel-tot, .reel-bar-tot', sec).forEach(e => { e.textContent = pad(lis.length); });
  function count(i) {
    if (i === cur) return; cur = i;
    now.textContent = bnow.textContent = pad(i + 1); bname.textContent = $('h3', lis[i]).textContent;
    fill.style.transform = `scaleX(${(i + 1) / lis.length})`; arrows[0].disabled = i === 0; arrows[1].disabled = i === lis.length - 1;
  }
  const again = () => { const i = Math.max(cur, 0); cur = -1; count(i); };
  on(grid, 'scroll', () => { if (!pinned) count(grid.scrollLeft >= grid.scrollWidth - grid.clientWidth - 4 ? lis.length - 1 : clamp(Math.round(grid.scrollLeft / (lis[1].offsetLeft - lis[0].offsetLeft)), 0, lis.length - 1)); }, {passive: true});
  arrows.forEach(b => on(b, 'click', () => grid.scrollTo({left: lis[clamp(cur + (+b.dataset.d), 0, lis.length - 1)].offsetLeft - lis[0].offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth'})));
  cards.forEach(c => { on(c.a, 'mouseenter', () => { c.fast = true; }); on(c.a, 'mouseleave', () => { c.fast = false; }); });
  function place(y) {
    if (!pinned) return;
    x = clamp((y - top) / span, 0, 1) * dist;
    track.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)`;
  }
  const view = new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, {rootMargin: '60% 0px'}); view.observe(sec);
  return {
    scroll: place,
    frame(dt) {
      if (!inView) return;
      const off = pinned ? x : grid.scrollLeft; let best = 0, bd = 1e9;
      cards.forEach((c, i) => {
        const l = c.left - off, d = Math.abs(l + c.width / 2 - innerWidth / 2);
        if (d < bd) { bd = d; best = i; }
        if (l + c.width > -innerWidth * .2 && l < innerWidth * 1.2) player.play(c, dt);
      });
      if (pinned) count(best);
    },
    layout() {
      pinned = !reduce.matches && innerWidth > 900 && innerHeight >= 560;
      sec.classList.toggle('pin', pinned);
      track.style.transform = '';
      if (pinned) { dist = Math.max(0, track.scrollWidth - innerWidth); sec.style.height = (innerHeight + dist) + 'px'; } else sec.style.height = '';
      cards.forEach(c => { const r = c.shot.getBoundingClientRect(); c.left = r.left + (pinned ? 0 : grid.scrollLeft); c.width = r.width; });
      top = sec.getBoundingClientRect().top + scrollY; span = Math.max(1, sec.offsetHeight - innerHeight);
      player.size(); place(scrollY); again();
    },
    lang: again,
    stop() { view.disconnect(); }
  };
}

// work page: every site on one wall, filtered by trade. A screen plays while the mouse is on it.
function wallModule(main, on) {
  const cards = [...$('.wall', main).children].map(card), player = strips(cards), btns = $$('.filters button', main);
  let live = null;
  cards.forEach(c => {
    on(c.a, 'pointerenter', (e) => { if (e.pointerType === 'mouse') { c.fast = true; c.hold = 12; live = c; } });
    on(c.a, 'pointerleave', (e) => { if (e.pointerType !== 'mouse') return; player.stop(c); if (live === c) live = null; });
  });
  btns.forEach(b => on(b, 'click', () => {
    btns.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    cards.forEach(c => { c.li.hidden = b.dataset.filter !== 'all' && c.li.dataset.cat !== b.dataset.filter; c.li.classList.add('in'); });
    layoutSoon();
  }));
  // touch: the card in the middle of the screen plays
  const mid = new IntersectionObserver((es) => es.forEach(e => { const c = cards.find(x => x.shot === e.target); if (e.isIntersecting) { if (live && live !== c) player.stop(live); live = c; } else if (live === c) { player.stop(c); live = null; } }), {rootMargin: '-45% 0px -45% 0px'});
  if (!fine.matches && !reduce.matches) cards.forEach(c => mid.observe(c.shot));
  return {frame(dt) { if (live) player.play(live, dt); }, layout() { player.size(); }, stop() { mid.disconnect(); }};
}

// ---------- hero: the wordmark, the phone and the floating objects ----------
function heroModule(main, on) {
  const hero = $('#inicio', main), a = $('#phone', main), body = $('.phone-spin', a), strip = $('.phone-strip', a);
  const num = $('.ph-n', a), nm = $('.ph-name', a), w = $('.mark-w', hero), sub = $('.mark-s', hero), mark = $('.mark', hero), foot = $('.hero-foot', hero), floatEl = $('.phone-float', a);
  const demos = JSON.parse($('#demos', main).textContent);
  const src = (k) => `/img/screen/${demos[k % demos.length].f}.webp`;
  let i = 0, inView = true, t = 0, rx = 8, ry = -16, rz = -5, mx = .5, my = .5, flat = false, fade = -1, drop = null;
  const pose = window.hubPhone = {src, rx, ry, rz, i: 0, at: -1e9, sy: 0, ss: 1};
  function label() { const d = demos[i % demos.length]; num.textContent = String(i % demos.length + 1).padStart(2, '0'); nm.textContent = d[lang]; a.href = `/Websites/${d.f}.html`; }
  // without WebGL the CSS phone shows the same screens
  const paintFlat = () => { strip.innerHTML = `<img src="${src(i)}" alt="" width="375" height="844">`; };
  function next() {
    i++; if (i > demos.length) i = 1; pose.i = i; pose.at = performance.now();
    setTimeout(() => { if (a.isConnected) label(); }, 450);
    if (flat) paintFlat();
  }
  on(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; } }, {passive: true});
  const view = new IntersectionObserver(([e]) => { inView = e.isIntersecting; }); view.observe(hero);
    const vec = (() => {
      const NS = 'http://www.w3.org/2000/svg', mk = (t, par) => par.appendChild(document.createElementNS(NS, t));
      const mark = w.parentNode, svg = mk('svg', mark), rig = mk('svg', mark);
      svg.setAttribute('class', 'vec-out'); rig.setAttribute('class', 'vec-rig');
      [svg, rig].forEach(e => e.setAttribute('aria-hidden', 'true'));
      const path = mk('path', rig), hs = [0, 1, 2].map(() => ({r: mk('rect', rig), t: mk('text', rig), x: 0, y: 0}));
      let MX = 0, MY = 0, W = 0, H = 0, L = 0, TT = 0, R = 0, x = 0, y = 0, tx = 0, ty = 0, o = 0, raf = 0, real = 0, ready = 0, t0 = 0, last = 0;
      function build() {
        W = w.offsetWidth; H = w.offsetHeight; L = w.offsetLeft; TT = w.offsetTop; { const b = mark.getBoundingClientRect(); MX = b.left; MY = b.top + scrollY; }
        if (!W || !main.isConnected) return;
        const cs = getComputedStyle(w), probe = document.createElement('b');
        probe.style.cssText = 'display:inline-block;width:0;height:0';
        w.children[0].append(probe); const base = probe.offsetTop + probe.offsetHeight; probe.remove();
        [svg, rig].forEach(e => { e.setAttribute('width', W); e.setAttribute('height', H); e.style.left = L + 'px'; e.style.top = TT + 'px'; });
        svg.textContent = '';
        [...w.children].forEach(el => { const t = mk('text', svg); t.textContent = el.textContent; t.setAttribute('x', el.offsetLeft); t.setAttribute('y', base); t.style.fontSize = cs.fontSize; t.style.fontStretch = cs.fontStretch; });
        R = Math.max(90, Math.min(300, W * .2));
      }
      function frame(now) {
        raf = 0;
        if (!main.isConnected) return;
        if (document.hidden || reduce.matches || scrollY > innerHeight * .5) { o = 0; paint(); return; }
        const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
        const t = (now - t0) / 1000, idle = now - real > 2500;
        // until the mouse arrives, a slow sweep crosses the name; on touch it plays once and stops
        if (idle) { const k = Math.min(t, 9) / 5; tx = W * (k * 1.5 - .25); ty = H * (.5 + Math.sin(t * 1.3) * .16); }
        const on = (idle ? t < 5 : ty > -R && ty < H + R) ? 1 : 0, f = 1 - Math.exp(-dt * 6);
        if (o < .01) { x = tx; y = ty; }
        x += (tx - x) * f; y += (ty - y) * f; o += (on - o) * (1 - Math.exp(-dt * 5));
        const cell = R * .62;
        [[-.5, .62], [.1, -.8], [.95, -.1]].forEach(([dx, dy], k) => {
          const h = hs[k], gx = Math.round((x + dx * R) / cell) * cell + Math.sin(t * .9 + k * 2) * 9, gy = Math.round((y + dy * R) / cell) * cell + Math.cos(t * .8 + k * 2.4) * 9;
          if (o < .02) { h.x = gx; h.y = gy; }
          h.x += (gx - h.x) * f; h.y += (gy - h.y) * f;
        });
        paint();
        if (t < 6.5 || (fine.matches && (!idle || o > .01))) raf = requestAnimationFrame(frame); else { o = 0; paint(); }
      }
      function paint() {
        const m = mark.style;
        m.setProperty('--wx', x.toFixed(1) + 'px'); m.setProperty('--wy', y.toFixed(1) + 'px');
        m.setProperty('--wr', (R * o).toFixed(1) + 'px'); m.setProperty('--wo', o.toFixed(3));
        rig.style.display = svg.style.display = o < .01 ? 'none' : '';
        if (o < .01) return;
        const q = R * .3;
        hs.forEach(h => { const a = h.x.toFixed(1), b = h.y.toFixed(1); h.r.setAttribute('x', h.x - q / 2); h.r.setAttribute('y', h.y - q / 2); h.r.setAttribute('width', q); h.r.setAttribute('height', q); h.t.setAttribute('x', h.x - q / 2 + 4); h.t.setAttribute('y', h.y - q / 2 + 12); h.t.textContent = `${Math.round(a / W * 100)}, ${Math.round(b / H * 100)}`; });
        path.setAttribute('d', 'M' + hs.map(h => h.x.toFixed(1) + ' ' + h.y.toFixed(1)).join('L') + 'Z');
      }
      const go = () => { if (ready && !raf && !reduce.matches) { last = 0; raf = requestAnimationFrame(frame); } };
      on(window, 'pointermove', (e) => { if (e.pointerType !== 'mouse' || scrollY > innerHeight * .5) return; real = performance.now(); tx = e.clientX - MX - L; ty = e.clientY + scrollY - MY - TT; if (!raf && (ty < -R || ty > H + R)) return; go(); }, {passive: true});
      
      on(document, 'visibilitychange', () => { if (fine.matches) go(); });
      // starts after the letters have risen
      setTimeout(() => { ready = 1; real = -1e9; t0 = performance.now(); w.classList.add('vec'); go(); }, 2000);
      return {build};
    })();

  function fit() {
    w.style.fontSize = '';
    const sum = [...w.children].reduce((s, el) => s + el.offsetWidth, 0), W = w.clientWidth;
    w.style.fontSize = Math.min(parseFloat(getComputedStyle(w).fontSize) * W / sum, innerHeight * .5).toFixed(1) + 'px';
    vec.build();
    hero.style.setProperty('--pt', (mark.offsetTop + sub.offsetTop + sub.offsetHeight + 62) + 'px');
  }
  function objects() {
    if (drop || flat) return;
    if (!scene) { flat = true; paintFlat(); return; }
    const O = scene.O;
    if (reduce.matches) { flat = true; paintFlat(); }
    drop = scene.set('hero', {
      phone: !reduce.matches,
      ready() { if (!flat) a.classList.add('gl'); root.classList.remove('gl-wait'); },
      progress: (y, W, H) => ({p: clamp(y / H, 0, 1), visible: y < H * 1.35}),
      measure(st) {
        const W = innerWidth, top = mark.offsetTop + mark.offsetHeight, bottom = foot.offsetTop, unit = scene.unit();
        st.place = {
          at: p => [W / 2 + p.x * W / 2, (top + bottom) / 2 - p.y * (bottom - top) / 2],
          scale: W <= 820 ? clamp(W / 390, .9, 1.5) * 92 / unit : clamp(Math.min((bottom - top) / 400, W / 1250), .55, 1.15) * 92 / unit,
        };
        const k = a.offsetWidth; st.ph = {x: a.offsetLeft - (innerWidth > 820 ? k / 2 : 0), y: a.offsetTop, w: k, h: floatEl.offsetHeight};
      },
      out: (p, e) => [p.x * 2.6 * e, (p.y * .9 - .15) * e, 2.6 * e],
      spin: .9,
      items: [
        {make: O.tooth, x: -.62, y: .3, s: .66, r: [.12, .42, -.14], depth: 1.3, m: {x: -.82, y: .42, s: .3}},
        {make: O.browser, x: .62, y: .35, s: .62, r: [.08, -.48, .08], depth: 1.1, m: {x: .78, y: .6, s: .24}},
        {make: O.bubble, x: .34, y: -.2, s: .42, r: [.1, -.3, .05], depth: 1.6, m: {x: .82, y: -.42, s: .26}},
        {make: O.cursor, x: -.32, y: -.1, s: .4, r: [.25, .4, -.1], depth: 1.9, m: {x: -.82, y: -.4, s: .26}},
        {make: O.brackets, x: -.88, y: -.45, s: .42, r: [.1, .5, .1], depth: .8},
        {make: O.keycap, x: .88, y: -.4, s: .5, r: [.55, -.45, .2], depth: .7},
      ],
    });
  }
  label();
  return {
    layout: fit, lang: label, objects,
    burst: (y) => clamp((y / innerHeight - .16) * 1.5, 0, 1),
    frame(dt, y) {
      if (!inView) return;
      t += dt; if (t > 2.6) { t = 0; next(); }
      const p = clamp(y / innerHeight, 0, 1.2), k = (s) => 1 - Math.exp(-dt * s);
      rx += (8 - (my - .5) * 14 + p * 12 - rx) * k(4.4); ry += (-16 + (mx - .5) * 28 + Math.min(p / .85, 1) * 360 - ry) * k(5); rz += (-5 + p * 14 - rz) * k(4.4);
      pose.rx = rx; pose.ry = ry; pose.rz = rz;
      const wide = innerWidth > 820; pose.sy = wide ? -p * 150 : 0; pose.ss = wide ? 1 - p * .14 : 1;
      if (flat) body.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      // the solid wordmark gives way to its particles as you leave
      const f = scene ? +(1 - clamp((y / innerHeight - .05) / .25, 0, 1)).toFixed(3) : 1;
      if (f !== fade) { fade = f; w.style.opacity = f; }
    },
    stop() { view.disconnect(); if (drop) drop(); }
  };
}

function aboutModule(main) {
  const box = $('.about-field', main); let drop = null, top = 0, h = 1;
  return {
    objects() {
      if (!scene || drop) return;
      const O = scene.O;
      drop = scene.set('about', {
        progress: (y, W, H) => ({p: Math.pow(1 - clamp((y + H - top) / (H * .75), 0, 1), 3), visible: y + H > top && y < top + h}),
        measure(st) {
          const r = box.getBoundingClientRect(); top = r.top + scrollY; h = r.height;
          st.place = {at: p => [r.left + r.width / 2 + p.x * r.width / 2, top + h / 2 - p.y * h / 2], scale: h / scene.vh()};
        },
        out: (p, e) => [p.x * 3 * e, p.y * 3 * e, 0], spin: 1.2, all: true,
        items: [
          {make: O.dentalMirror, x: .73, y: .42, s: .6, r: [.15, -.4, -.42], depth: .6},
          {make: O.explorer, x: .74, y: -.5, s: .54, r: [.1, .5, -.5], depth: .8},
          {make: O.perioProbe, x: -.74, y: -.42, s: .58, r: [.1, -.3, .4], depth: .7},
          {make: O.tooth, x: -.7, y: .66, s: .46, r: [.1, .45, -.2], depth: 1},
        ],
      });
    },
    stop() { if (drop) drop(); }
  };
}

// ================= mount / unmount a page =================
function mount() {
  const main = $('main'), ac = new AbortController(), mods = [];
  const on = (el, t, f, o) => el.addEventListener(t, f, {...o, signal: ac.signal});
  collectLang(main); applyLang(main); meta();
  const add = (sel, make) => { if ($(sel, main)) mods.push(make(main, on)); };
  add('#inicio', heroModule); add('.ticker-line', tickerModule); add('.reel', reelModule); add('.wall', wallModule);
  add('#biz', studioModule); add('.valor', inkModule); add('.how', howModule); add('.marco', portraitModule); add('.about-field', aboutModule);
  const all = (k) => (...args) => mods.forEach(m => m[k] && m[k](...args));
  page = {
    layout: all('layout'), update: all('update'), frame: all('frame'), scroll: all('scroll'), lang: all('lang'), objects: all('objects'),
    burst: (y) => { const m = mods.find(x => x.burst); return m ? m.burst(y) : 0; },
    stop() { ac.abort(); all('stop')(); }
  };
  seen.clear(); waIO.disconnect(); wa.classList.remove('off');
  $$('#hero-btns, #ask, #sobre-contacto, #precios-wa, #final-contacto').forEach(el => waIO.observe(el));
  $$('.rv, .reel-grid>li, .wall>li', main).forEach(el => io.observe(el));
  $$('[data-route]').forEach(l => { if (l.dataset.route === location.pathname) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
  const li = $('[data-pending="ig-ceu"]', main); if (li) { $('a', li).href = 'https://www.instagram.com/p/DGdcHrZM8Gb/'; li.hidden = false; }
  if (booted) page.objects();
  personalise(); fx.collect(); layout(); setTimeout(warm, 1400);
}
// pictures of the held section and the footer are fetched and decoded one by one while the page is idle, so none of it lands mid-scroll
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
function warm() {
  const imgs = [...$$('.reel .shot img:not(.strip)'), ...$$('.fan img')].filter(i => !i.dataset.warm);
  const step = () => { const i = imgs.shift(); if (!i) return; i.dataset.warm = 1; i.loading = 'eager'; i.decode().catch(() => {}).then(() => setTimeout(() => idle(step), 60)); };
  idle(step);
}
// the first time Chrome draws an effect it compiles it, which freezes a frame. Draw the ones used further down once, almost invisible, during the opening.
function predraw() {
  const li = $('.reel-grid>li'), fanA = $('.fan a'); if (!li || reduce.matches) return;
  const box = document.createElement('div'); box.className = 'predraw'; box.setAttribute('aria-hidden', 'true'); box.inert = true;
  const ul = document.createElement('ul'); ul.className = 'reel-grid'; const c = li.cloneNode(true); c.classList.add('in'); ul.append(c);
  const f = document.createElement('div'); f.className = 'fan'; f.append(fanA.cloneNode(true));
  box.append(ul, f); document.body.append(box);
  const im = $('img', c); im.loading = 'eager'; $('img', f).loading = 'eager';
  const st = im.cloneNode(); st.className = 'strip'; im.before(st); $('.shot', c).classList.add('live');
  const sh = $('.shot', c);
  sh.animate([{clipPath: 'inset(100% 0 0 0 round 10px)'}, {clipPath: 'inset(0 0 0 0 round 10px)'}], {duration: 900, delay: 300, fill: 'both'});
  c.animate([{transform: 'translate3d(0,0,0)'}, {transform: 'translate3d(-30px,0,0)'}], {duration: 1400});
  setTimeout(() => box.remove(), 2400);
}
function layout() {
  if (!page) return;
  page.layout(); docH = Math.max(1, root.scrollHeight - innerHeight); fx.measure(); finalH.reset();
  if (lenis) lenis.resize();
  if (scene) scene.layout(scrollY);
  lastY = -1; if (reduce.matches) onScroll(scrollY);
}
let lt = 0;
const layoutSoon = () => { clearTimeout(lt); lt = setTimeout(layout, 80); };
// on touch, a resize that only changes the height is the address bar sliding away
let rw = innerWidth;
addEventListener('resize', () => { if (!fine.matches && innerWidth === rw) return; rw = innerWidth; layoutSoon(); });
new ResizeObserver(() => { if (page && Math.abs(root.scrollHeight - innerHeight - docH) > 120) layoutSoon(); }).observe(document.body);

// ================= tabs: pages swap without a reload, so the canvas never stops =================
const pages = new Map();
const grab = (path) => { if (!pages.has(path)) pages.set(path, fetch(path).then(r => { if (!r.ok) throw 0; return r.text(); }).catch(() => { pages.delete(path); return null; })); return pages.get(path); };
let turn = 0;
async function visit(path, hash, push, y = 0) {
  const id = ++turn;
  closeMenu(); root.classList.add('leaving');
  const [html] = await Promise.all([grab(path), new Promise(r => setTimeout(r, reduce.matches ? 0 : 320))]);
  if (id !== turn) return;
  if (!html) { location.href = path + hash; return; }
  const doc = new DOMParser().parseFromString(html, 'text/html'), next = $('main', doc);
  if (push) { history.replaceState({y: scrollY}, ''); history.pushState({y: 0}, '', path + location.search + hash); }
  page.stop(); page = null;
  $('main').replaceWith(document.adoptNode(next));
  [['meta[name="description"]', 'content'], ['link[rel="canonical"]', 'href']].forEach(([s, k]) => { const a = $(s), b = $(s, doc); if (a && b) a.setAttribute(k, b.getAttribute(k)); });
  const set = (v) => { if (lenis) { lenis.resize(); lenis.scrollTo(v, {immediate: true, force: true}); } scrollTo({top: v, behavior: 'instant'}); };
  set(0); mount();
  const el = hash && document.getElementById(hash.slice(1));
  if (el || y) set(el ? el.getBoundingClientRect().top + scrollY : y);
  root.classList.remove('leaving');
  const h1 = $('main h1'); if (h1) { h1.tabIndex = -1; h1.focus({preventScroll: true}); }
}
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !ROUTES.includes(url.pathname)) return;
  e.preventDefault();
  if (url.pathname !== location.pathname) { visit(url.pathname, url.hash, true); return; }
  closeMenu();
  const el = url.hash && url.hash !== '#inicio' && document.getElementById(url.hash.slice(1));
  smoothTo(el ? el.getBoundingClientRect().top + scrollY : 0);
});
document.addEventListener('pointerover', (e) => { const a = e.target.closest && e.target.closest('a[href^="/"]'); if (a && ROUTES.includes(a.pathname) && a.pathname !== location.pathname) grab(a.pathname); }, {passive: true});
history.scrollRestoration = 'manual';
addEventListener('popstate', (e) => { if (ROUTES.includes(location.pathname)) visit(location.pathname, location.hash, false, (e.state && e.state.y) || 0); });

// ---------- phone menu ----------
const menu = $('.menu'), menuBtn = $('.menu-btn');
function closeMenu() {
  if (!menu.classList.contains('open')) return false;
  menu.classList.remove('open'); menu.inert = true; menuBtn.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open');
  if (lenis) lenis.start(); fx.hide(); return true;
}
menuBtn.addEventListener('click', () => {
  if (closeMenu()) return;
  menu.classList.add('open'); menu.inert = false; menuBtn.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open');
  if (lenis) lenis.stop();
  fx.show('galaxy', {x: 0, y: -.1, s: 2, o: .8, tilt: .8});
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && closeMenu()) menuBtn.focus(); });

// ================= start =================
collectLang(document);
let saved = null; try { saved = localStorage.getItem('lang'); } catch (e) {}
if (saved === 'en') { lang = 'en'; root.lang = 'en'; applyLang(document); pressLang(); }
(async () => {
  try {
    const [{createScene}] = await Promise.all([import('./scene.js'), Promise.race([document.fonts ? document.fonts.load('900 100px Archivo').then(() => document.fonts.ready) : 0, new Promise(r => setTimeout(r, 1500))])]);
    scene = createScene($('#sky'), reduce.matches);
  } catch (e) { console.warn('3D off:', e); }
  booted = true;
  if (scene) root.classList.add('gl-on'); else root.classList.remove('gl-wait');
  page.objects(); fx.collect(); layout();
})();
mount();
run(); startLenis(); setTimeout(predraw, 150);
document.fonts && document.fonts.ready.then(layoutSoon);
if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => smoothTo(el.getBoundingClientRect().top + scrollY, true), 60); }
