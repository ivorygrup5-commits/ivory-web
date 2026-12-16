/* =====================================================================
   IVORY — Tienda
   Zona de productos con estructura de tienda online:
     · Inicio: banner de publicidad (carrusel) + grilla de categorías
     · Categoría (#looks, #ropa, #accesorios, #perfumes): listado de productos
     · Producto (#p/<categoría>/<id>): fotos, color, talla, cantidad y «Agregar»
     · Bolsa: guarda lo elegido y envía el pedido completo por WhatsApp
   Todo el contenido sale de datos.js (lo edita el panel admin.html).
   ===================================================================== */
(() => {
/* ---------- DATOS ---------- */
const BORRADOR = 'ivory-admin-borrador';
let D = window.IVORY_DATOS, preview = false;
try { const b = localStorage.getItem(BORRADOR); if (b) { D = JSON.parse(b); preview = true; } } catch (e) {}

const WHATSAPP = D.whatsapp || '';
const waLink = text => `https://wa.me/${WHATSAPP.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
const PRENDAS = D.prendas || {};
const LOOKS = D.looks || [];
const ROPA = (D.ropa || []).filter(p => p.colors && p.colors.length);
const ACCESORIOS = D.accesorios || [];
const PERFUMES = D.perfumes || [];
const PACKS = (D.packs || []).filter(pk => PRENDAS[pk.prenda]);

/* ---------- Stock de suéter y cargo ---------- */
const color = (kind, id) => PRENDAS[kind].colors.find(c => c.id === id) || { id, name: id, img: '', agotado: true };
const sizeOut = (kind, t) => PRENDAS[kind].agotado || (PRENDAS[kind].tallasAgotadas || []).includes(t);
const allSizesOut = kind => PRENDAS[kind].sizes.every(t => sizeOut(kind, t));
const colorOut = (kind, id) => PRENDAS[kind].agotado || color(kind, id).agotado || allSizesOut(kind);

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const money = n => `S/ ${Number.isInteger(n) ? n : n.toFixed(2)}`;
const uniq = a => [...new Set(a.filter(Boolean))];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ARROW = '<svg class="ico-arr" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6"/><path d="M8.6 6.6 12 10l-3.4 3.4"/></svg>';
const BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';

/* =====================================================================
   CATÁLOGO — todos los productos con la misma forma
   { cat, id, name, detail, desc, price, sizes, sizeOut, colors[{name,img,vistas,giro,extra,agotado}], parts? }
   ===================================================================== */
const CATS = [
  { id: 'looks', label: 'Looks', eyebrow: 'Conjuntos completos', text: 'Outfits pensados para ir juntos. Elige tus tallas y pide el look completo.' },
  { id: 'ropa', label: 'Ropa', eyebrow: 'Colección Otoño · Invierno', text: 'Elige el color y la talla de cada prenda.' },
  { id: 'accesorios', label: 'Accesorios', eyebrow: 'Complementos', text: 'Los detalles que completan tu look: cuero, metal y estilo.' },
  { id: 'perfumes', label: 'Perfumes', eyebrow: 'Fragancias', text: 'Fragancias para cada momento del día.' },
];
const PRODUCTS = [];

LOOKS.forEach((l, i) => {
  if (l.foto) {
    const parts = (l.piezas || []).map(p => ({ label: p.label, color: p.color || '', price: +p.price || 0, sizes: p.sizes || [], out: !!p.agotado,
      sizeOut: t => (p.tallasAgotadas || []).includes(t), img: p.img }));
    PRODUCTS.push({ cat: 'looks', id: 'look-' + i, name: 'Look ' + l.name, detail: parts.map(p => `${p.label} ${p.color.toLowerCase()}`.trim()).join(' + '),
      desc: 'Piezas pensadas para ir juntas. Elige la talla de cada prenda y pide el look completo, o solo la pieza que quieras.',
      price: parts.length && parts.every(p => p.price) ? parts.reduce((n, p) => n + p.price, 0) : 0,
      colors: [{ id: 'unico', name: parts[0]?.color || '', img: l.foto, giro: l.giro, extra: [l.detalle, ...parts.map(p => p.img)] }],
      parts, sizes: [], agotado: parts.length > 0 && parts.every(p => p.out) });
  } else if (PRENDAS.sueter && PRENDAS.cargo) {   // formato antiguo del panel: suéter + cargo
    const parts = ['sueter', 'cargo'].map(k => ({ label: PRENDAS[k].label, color: color(k, l[k]).name, price: PRENDAS[k].price, sizes: PRENDAS[k].sizes,
      out: colorOut(k, l[k]), sizeOut: t => sizeOut(k, t), img: color(k, l[k]).img }));
    PRODUCTS.push({ cat: 'looks', id: 'look-' + i, name: 'Look ' + l.name, detail: parts.map(p => `${p.label} ${p.color.toLowerCase()}`).join(' + '),
      desc: 'Dos piezas pensadas para ir juntas.', price: parts.reduce((n, p) => n + p.price, 0),
      colors: [{ id: 'unico', name: '', img: parts[0].img, extra: [parts[1].img] }], parts, sizes: [], agotado: parts.every(p => p.out) });
  }
});
ROPA.forEach(p => PRODUCTS.push({ cat: 'ropa', id: p.id || slug(p.name), name: p.name, detail: p.detail, desc: p.desc, price: +p.price || 0,
  sizes: p.sizes || [], sizeOut: t => (p.tallasAgotadas || []).includes(t),
  colors: p.colors.map(c => ({ ...c, agotado: !!c.agotado })),
  agotado: p.agotado || p.colors.every(c => c.agotado) || (p.sizes?.length > 0 && p.sizes.every(t => (p.tallasAgotadas || []).includes(t))) }));
['sueter', 'cargo'].forEach(k => {
  const P = PRENDAS[k]; if (!P) return;
  PRODUCTS.push({ cat: 'ropa', id: k, name: P.label, detail: `Tallas ${P.sizes.join(' · ')}`, price: P.price, sizes: P.sizes, sizeOut: t => sizeOut(k, t),
    desc: k === 'sueter' ? 'Suéter de punto con medio cierre y cuello alto. Combínalo con el cargo drill o el baggy.'
      : 'Pantalón cargo de drill con bolsillos laterales. Cómodo y resistente para todos los días.',
    colors: P.colors.map(c => ({ id: c.id, name: c.name, img: c.img, agotado: colorOut(k, c.id) })), cutout: true,
    agotado: P.agotado || allSizesOut(k) || P.colors.every(c => colorOut(k, c.id)) });
});
const addSimple = (cat, list) => list.forEach((p, i) => PRODUCTS.push({ cat, id: slug(p.name) || cat + i, name: p.name, detail: p.detail, desc: p.desc,
  price: +p.price || 0, sizes: [], colors: [{ id: 'unico', name: '', img: p.img }], agotado: !!p.agotado }));
addSimple('accesorios', ACCESORIOS);
addSimple('perfumes', PERFUMES);

const find = (cat, id) => PRODUCTS.find(p => p.cat === cat && p.id === id);
const inCat = cat => PRODUCTS.filter(p => p.cat === cat);
const firstColor = p => Math.max(0, p.colors.findIndex(c => !c.agotado));
const photos = c => uniq([c.img, ...(c.vistas || []), c.foto, ...(c.extra || [])]);
const priceLabel = p => p.agotado ? 'Agotado' : p.price ? money(p.price) : 'Consultar';
// en la bolsa, las piezas de un look llevan su propio nombre
const partName = b => b.part ? `${b.part} · ${find(b.cat, b.id).name}` : find(b.cat, b.id).name;
const needsChoice = p => p.sizes.length > 0 || p.colors.length > 1 || (p.parts || []).some(x => x.sizes.length);

/* =====================================================================
   BOLSA — se guarda en este navegador
   ===================================================================== */
const BAG_KEY = 'ivory-bolsa';
let bag = [];
try { bag = JSON.parse(localStorage.getItem(BAG_KEY)) || []; } catch (e) {}
bag = bag.filter(it => find(it.cat, it.id));
const saveBag = () => { try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (e) {} renderBag(); };
function addToBag(item) {
  const same = bag.find(b => b.cat === item.cat && b.id === item.id && b.color === item.color && b.size === item.size && b.part === item.part);
  if (same) same.q = Math.min(9, same.q + item.q); else bag.push(item);
  saveBag();
}

/* =====================================================================
   ESQUELETO — reemplaza las salas antiguas
   ===================================================================== */
const shop = $('#tienda');
shop.innerHTML = `<div class="shop-view" id="shopView" aria-live="polite"></div>`;
const view = $('#shopView');

// Botón de la bolsa en la cabecera + panel lateral
$('.masthead .right').insertAdjacentHTML('afterbegin', `<button type="button" class="bag-btn" id="bagBtn" aria-label="Ver mi bolsa">${BAG}<b id="bagCount" hidden>0</b></button>`);
document.body.insertAdjacentHTML('beforeend', `
  <div class="bag-veil" id="bagVeil" hidden></div>
  <aside class="bag" id="bag" aria-label="Mi bolsa" aria-hidden="true">
    <header><h2>Mi <em>bolsa</em></h2><button type="button" class="bag-x" aria-label="Cerrar">×</button></header>
    <div class="bag-list" id="bagList"></div>
    <footer id="bagFoot"></footer>
  </aside>
  <div class="toast" id="toast" role="status" hidden></div>`);
const bagEl = $('#bag'), veil = $('#bagVeil');
const openBag = open => {
  if (open) { const t = $('#toast'); t.classList.remove('on'); t.hidden = true; }
  veil.hidden = false;
  requestAnimationFrame(() => { bagEl.classList.toggle('open', open); veil.classList.toggle('open', open); });
  bagEl.setAttribute('aria-hidden', !open);
  document.documentElement.classList.toggle('bag-open', open);
  if (!open) setTimeout(() => { if (!bagEl.classList.contains('open')) veil.hidden = true; }, 350);
  else $('.bag-x', bagEl).focus({ preventScroll: true });
};
$('#bagBtn').addEventListener('click', () => openBag(true));
$('.bag-x', bagEl).addEventListener('click', () => openBag(false));
veil.addEventListener('click', () => openBag(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && bagEl.classList.contains('open')) openBag(false); });

let toastT = 0;
function toast(html) {
  const t = $('#toast'); t.innerHTML = html; t.hidden = false;
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.hidden = true, 300); }, 2600);
}

function renderBag() {
  const n = bag.reduce((s, b) => s + b.q, 0);
  const cnt = $('#bagCount'); cnt.textContent = n; cnt.hidden = !n;
  const list = $('#bagList'), foot = $('#bagFoot');
  if (!bag.length) {
    list.innerHTML = `<div class="bag-empty">${BAG}<p>Tu bolsa está vacía.</p><a class="sbtn" href="#tienda" data-close>Ver productos</a></div>`;
    foot.innerHTML = ''; return;
  }
  list.innerHTML = bag.map((b, k) => {
    const p = find(b.cat, b.id), c = p.colors.find(x => x.name === b.color) || p.colors[0];
    const unit = b.price;
    return `<article class="bag-item" data-k="${k}">
      <a href="#p/${p.cat}/${encodeURIComponent(p.id)}" data-close class="bag-ph${p.cutout ? ' cut' : ''}"><img src="${esc(c.img)}" alt=""></a>
      <div><span class="s-brand">IVORY</span><h3>${esc(partName(b))}</h3>
        <p>${[b.color && `Color: ${esc(b.color)}`, b.size && `Talla: ${esc(b.size)}`].filter(Boolean).join(' · ')}</p>
        <div class="bag-row"><div class="qty sm"><button type="button" data-bq="-1" aria-label="Menos">−</button><span>${b.q}</span><button type="button" data-bq="1" aria-label="Más">+</button></div>
        <strong>${unit ? money(unit * b.q) : 'Consultar'}</strong></div>
        <button type="button" class="bag-rm" data-rm>Quitar</button></div></article>`;
  }).join('');
  const priced = bag.every(b => b.price), total = bag.reduce((s, b) => s + b.price * b.q, 0);
  const lines = bag.map(b => {
    return `• ${b.q} × ${partName(b)}${b.color ? ` — ${b.color.toLowerCase()}` : ''}${b.size ? ` — talla ${b.size}` : ''}${b.price ? ` — ${money(b.price * b.q)}` : ''}`;
  });
  const msg = `Hola IVORY, quiero hacer este pedido:\n${lines.join('\n')}\n${priced ? `Total: ${money(total)}` : (total ? `Subtotal con precio: ${money(total)} (el resto, por confirmar)` : '¿Me confirman precios y disponibilidad?')}`;
  foot.innerHTML = `<div class="bag-total"><span>Total (${n} ${n === 1 ? 'producto' : 'productos'})</span><strong>${priced ? money(total) : total ? money(total) + ' + consultar' : 'Consultar'}</strong></div>
    <small>El envío y el pago se coordinan por WhatsApp.</small>
    <a class="sbtn gold" target="_blank" rel="noopener" href="${waLink(msg)}">Pedir por WhatsApp</a>
    <button type="button" class="bag-clear" data-clear>Vaciar bolsa</button>`;
}
bagEl.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) { openBag(false); return; }
  if (e.target.closest('[data-clear]')) { if (confirm('¿Vaciar la bolsa?')) { bag = []; saveBag(); } return; }
  const it = e.target.closest('.bag-item'); if (!it) return;
  const b = bag[+it.dataset.k];
  if (e.target.closest('[data-rm]')) bag.splice(+it.dataset.k, 1);
  else if (e.target.closest('[data-bq]')) b.q = Math.max(1, Math.min(9, b.q + +e.target.closest('[data-bq]').dataset.bq));
  else return;
  saveBag();
});

/* =====================================================================
   GIRO — 360° (varias fotos) o frente ↔ espalda (2 vistas)
   ===================================================================== */
function turnable(box, { frames, views }) {
  const img = $('img', box);
  if (frames && frames.length > 1) {
    const N = frames.length; let f = 0, st = null;
    frames.forEach(s => { const im = new Image(); im.src = s; });
    const set = n => { if (!Number.isFinite(n)) return; const k = ((n % N) + N) % N; if (k !== f) { f = k; img.src = frames[f]; } };
    box.addEventListener('pointerdown', e => { if (e.button > 0) return; st = { x: e.clientX, f }; box.setPointerCapture(e.pointerId); box.classList.add('spinning', 'used'); });
    box.addEventListener('pointermove', e => { if (st) set(st.f + Math.round((e.clientX - st.x) / Math.max(30, box.offsetWidth / 7))); });
    const end = () => { st = null; box.classList.remove('spinning'); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    return { reset() { set(0); } };
  }
  if (views && views.length > 1) {
    views.forEach(s => { const im = new Image(); im.src = s; });
    let ang = 0, st = null;
    const paint = smooth => {
      const n = ((ang % 360) + 360) % 360, back = n > 90 && n < 270, s = back ? views[1] : views[0];
      if (img.getAttribute('src') !== s) img.src = s;
      img.style.transition = smooth ? 'transform .45s cubic-bezier(.2,.7,.2,1)' : 'none';
      img.style.transform = `perspective(1100px) rotateY(${ang.toFixed(1)}deg)${back ? ' scaleX(-1)' : ''}`;
    };
    box.addEventListener('pointerdown', e => { if (e.button > 0) return; st = { x: e.clientX, a: ang }; box.setPointerCapture(e.pointerId); box.classList.add('spinning', 'used'); });
    box.addEventListener('pointermove', e => { if (st) { ang = st.a + (e.clientX - st.x) * 0.6; paint(false); } });
    const end = () => { if (!st) return; st = null; box.classList.remove('spinning'); ang = Math.round(ang / 180) * 180; paint(true); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    return { reset() { ang = 0; paint(false); } };
  }
  return null;
}

/* =====================================================================
   VISTAS
   ===================================================================== */
let bannerTimer = 0;
const hdrH = () => ($('.masthead')?.offsetHeight || 64) + 8;
const toTop = () => scrollTo({ top: shop.getBoundingClientRect().top + scrollY - hdrH(), behavior: reduce ? 'auto' : 'smooth' });
const crumbs = items => `<nav class="crumbs" aria-label="Ruta">${items.map((it, k) => k < items.length - 1 ? `<a href="${it[1]}">${esc(it[0])}</a><span aria-hidden="true">›</span>` : `<span aria-current="page">${esc(it[0])}</span>`).join('')}</nav>`;

/* ---------- INICIO: publicidad + categorías ---------- */
const sueterImg = PRENDAS.sueter ? PRENDAS.sueter.colors[0]?.img : '';
const BANNERS = (D.banners && D.banners.length ? D.banners : [
  { img: 'img/looks/boxy-negro.jpg', eyebrow: 'Nueva colección', title: 'Camisa <em>Boxy Fit</em>', text: 'Corte amplio, cuello camisero y tela texturizada. Gíralo en 360° y arma tu look.', cta: 'Ver el look', href: '#p/looks/look-0', label: 'Camisa Boxy Fit' },
  { img: 'img/ropa/baggy/azul-oscuro-frente.jpg', eyebrow: 'Denim', title: 'Pantalón <em>baggy</em>', text: 'Corte ancho en cinco lavados: azul vintage, celeste, gris lavado, gris topo y negro.', cta: 'Elegir mi color', href: '#p/ropa/baggy', label: 'Pantalón baggy' },
  { img: sueterImg, eyebrow: 'Oferta', title: 'Llévate más, <em>paga menos.</em>', text: 'Packs de suéteres y pantalones combinando colores y tallas.', cta: 'Ver packs', href: '#ofertas', label: 'Packs y ofertas', cut: true },
]).filter(b => b.img);
const imgOf = (cat, idx = 0) => inCat(cat)[idx]?.colors[0].img;
const TILES = [
  { label: 'Looks', href: '#looks', img: imgOf('looks'), tone: 'light', pos: '50% 12%' },
  { label: 'Ropa', href: '#ropa', img: imgOf('ropa'), tone: 'dark' },
  { label: 'Accesorios', href: '#accesorios', img: (ACCESORIOS.find(a => /reloj/i.test(a.name)) || ACCESORIOS[0])?.img, tone: 'dark' },
  { label: 'Perfumes', href: '#perfumes', img: imgOf('perfumes'), tone: 'light' },
  { label: 'Lo nuevo', href: '#p/looks/look-0', img: 'img/looks/boxy-camisa.jpg', tone: 'light' },
  { label: 'Packs y ofertas', href: '#ofertas', img: sueterImg, tone: 'dark', cut: true },
].filter(t => t.img);

function homeView() {
  view.innerHTML = `
    <section class="hero" aria-roledescription="carrusel" aria-label="Publicidad">
      <div class="hero-track">${BANNERS.map((b, k) => `
        <a class="hero-slide${k ? '' : ' on'}" href="${esc(b.href)}" aria-label="${esc(b.label || b.eyebrow)}" ${k ? 'tabindex="-1"' : ''}>
          <div class="hero-copy"><span class="s-eyebrow">${esc(b.eyebrow)}</span><h2>${b.title}</h2><p>${esc(b.text)}</p><span class="sbtn gold">${esc(b.cta)}</span></div>
          <div class="hero-ph${b.cut ? ' cut' : ''}"><img src="${esc(b.img)}" alt="" ${k ? 'loading="lazy"' : ''}></div>
          <span class="hero-label">${esc(b.label || b.eyebrow)} ${ARROW}</span>
        </a>`).join('')}</div>
      ${BANNERS.length > 1 ? `<div class="hero-dots" role="tablist">${BANNERS.map((b, k) => `<button type="button" role="tab" aria-label="Anuncio ${k + 1}" aria-selected="${!k}" data-go="${k}"></button>`).join('')}</div>
        <button type="button" class="hero-nav prev" aria-label="Anterior">‹</button><button type="button" class="hero-nav next" aria-label="Siguiente">›</button>` : ''}
    </section>
    <section class="tiles" aria-label="Categorías">
      ${TILES.map((t, k) => `<a class="tile ${t.tone}${k % 2 ? ' r' : ''}${t.cut ? ' cut' : ''}" href="${esc(t.href)}">
        <span class="tile-l">${esc(t.label)} ${ARROW}</span><img src="${esc(t.img)}" alt="" loading="lazy" style="${t.pos ? `object-position:${t.pos}` : ''}"></a>`).join('')}
    </section>`;
  // carrusel de publicidad
  const slides = $$('.hero-slide', view), dots = $$('.hero-dots button', view); let cur = 0;
  const go = k => {
    cur = (k + slides.length) % slides.length;
    slides.forEach((s, n) => { s.classList.toggle('on', n === cur); s.tabIndex = n === cur ? 0 : -1; });
    dots.forEach((d, n) => d.setAttribute('aria-selected', n === cur));
  };
  const auto = () => { clearInterval(bannerTimer); if (!reduce && slides.length > 1) bannerTimer = setInterval(() => go(cur + 1), 6500); };
  dots.forEach(d => d.addEventListener('click', () => { go(+d.dataset.go); auto(); }));
  $('.hero-nav.prev', view)?.addEventListener('click', () => { go(cur - 1); auto(); });
  $('.hero-nav.next', view)?.addEventListener('click', () => { go(cur + 1); auto(); });
  let sx = null;   // deslizar con el dedo
  const hero = $('.hero', view);
  hero.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') sx = e.clientX; });
  hero.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); auto(); } });
  hero.addEventListener('click', e => { if (e.target.closest('.hero-nav,.hero-dots')) e.preventDefault(); }, true);
  hero.addEventListener('mouseenter', () => clearInterval(bannerTimer));
  hero.addEventListener('mouseleave', auto);
  auto();
}

/* ---------- CATEGORÍA: listado de productos ---------- */
const catState = {};
function catView(cat) {
  const C = CATS.find(c => c.id === cat), all = inCat(cat);
  const st = catState[cat] ||= { only: false, sort: 'rel' };
  let list = all.filter(p => !st.only || !p.agotado);
  if (st.sort === 'asc') list = [...list].sort((a, b) => (a.price || 1e9) - (b.price || 1e9));
  if (st.sort === 'desc') list = [...list].sort((a, b) => (b.price || -1) - (a.price || -1));
  view.innerHTML = `
    ${crumbs([['Inicio', '#tienda'], [C.label]])}
    <header class="cat-head"><div><span class="s-eyebrow">${esc(C.eyebrow)}</span><h2>${esc(C.label)}</h2><p>${esc(C.text)}</p></div>
      <nav class="cat-tabs" aria-label="Categorías">${CATS.filter(c => inCat(c.id).length).map(c => `<a href="#${c.id}" class="${c.id === cat ? 'on' : ''}">${esc(c.label)}</a>`).join('')}</nav></header>
    <div class="chips">
      <button type="button" class="chip${st.only ? ' on' : ''}" data-only aria-pressed="${st.only}">Disponibles</button>
      <label class="chip sel">Ordenar <select data-sort aria-label="Ordenar"><option value="rel">Destacados</option><option value="asc">Menor precio</option><option value="desc">Mayor precio</option></select></label>
      <span class="count">${list.length} ${list.length === 1 ? 'producto' : 'productos'}</span>
    </div>
    <div class="grid">${list.map(cardHTML).join('') || '<p class="empty">No hay productos disponibles en este momento.</p>'}</div>`;
  $('[data-sort]', view).value = st.sort;
  $('[data-only]', view).addEventListener('click', () => { st.only = !st.only; catView(cat); });
  $('[data-sort]', view).addEventListener('change', e => { st.sort = e.target.value; catView(cat); });
  // las fichas cambian de foto al tocar un color
  view.addEventListener('click', e => {
    const sw = e.target.closest('.card-sw button'); if (!sw) return;
    e.preventDefault();
    const card = sw.closest('.pcard'); $('.pcard-ph img', card).src = sw.dataset.img;
    $$('.card-sw button', card).forEach(b => b.classList.toggle('on', b === sw));
  });
}
function cardHTML(p) {
  const c = p.colors[firstColor(p)], href = `#p/${p.cat}/${encodeURIComponent(p.id)}`;
  const tag = p.agotado ? '<span class="ptag out">Agotado</span>' : c.giro?.length > 1 ? '<span class="ptag">360°</span>' : c.vistas?.length > 1 ? '<span class="ptag">Frente y espalda</span>' : '';
  return `<article class="pcard${p.agotado ? ' sold' : ''}">
    <a class="pcard-ph${p.cutout ? ' cut' : ''}" href="${href}"><img src="${esc(c.img)}" alt="${esc(p.name)}" loading="lazy" decoding="async">${tag}</a>
    ${p.colors.length > 1 ? `<div class="card-sw" aria-label="Colores">${p.colors.slice(0, 6).map((k, n) => `<button type="button" class="${n === firstColor(p) ? 'on' : ''}${k.agotado ? ' no' : ''}" data-img="${esc(k.img)}" title="${esc(k.name)}" aria-label="${esc(k.name)}"><img src="${esc(k.img)}" alt=""></button>`).join('')}${p.colors.length > 6 ? `<span>+${p.colors.length - 6}</span>` : ''}</div>` : ''}
    <a class="pcard-tx" href="${href}"><span class="s-brand">IVORY</span><h3>${esc(p.name)}</h3><span class="pcard-d">${esc(p.detail || '')}</span>
      <span class="pcard-pr${p.agotado ? ' out' : ''}">${priceLabel(p)}</span></a>
    ${p.agotado ? `<a class="sbtn ghost" href="${href}">Ver producto</a>`
      : needsChoice(p) ? `<a class="sbtn" href="${href}">Agregar ${BAG}</a>`
      : `<button type="button" class="sbtn" data-add="${esc(p.cat)}|${esc(p.id)}">Agregar ${BAG}</button>`}
  </article>`;
}
// «Agregar» directo (productos sin color ni talla que elegir)
shop.addEventListener('click', e => {
  const b = e.target.closest('[data-add]'); if (!b) return;
  const [cat, id] = b.dataset.add.split('|'), p = find(cat, id);
  addToBag({ cat, id, color: '', size: '', q: 1, price: p.price });
  toast(`<b>${esc(p.name)}</b> se agregó a tu bolsa. <button type="button" data-openbag>Ver bolsa</button>`);
});
document.addEventListener('click', e => { if (e.target.closest('[data-openbag]')) openBag(true); });

/* ---------- PRODUCTO ---------- */
function prodView(cat, id) {
  const p = find(cat, id), C = CATS.find(c => c.id === cat);
  if (!p) { catView(cat); return; }
  const s = { c: firstColor(p), size: null, parts: (p.parts || []).map(() => ({ on: true, size: null })), q: 1, pic: 0 };
  view.innerHTML = `
    ${crumbs([['Inicio', '#tienda'], [C.label, '#' + cat], [p.name]])}
    <div class="pd">
      <div class="pd-gal">
        <div class="pd-thumbs" role="group" aria-label="Fotos"></div>
        <div class="pd-main"><div class="pd-ph${p.cutout ? ' cut' : ''}"><img alt="${esc(p.name)}" draggable="false"></div>
          <span class="turn-tip" aria-hidden="true"></span>
          <button type="button" class="pd-nav prev" aria-label="Foto anterior">‹</button><button type="button" class="pd-nav next" aria-label="Foto siguiente">›</button>
          <div class="pd-dots"></div></div>
      </div>
      <div class="pd-info">
        <p class="pd-brand"><b>IVORY</b><span>|</span>${esc(p.name)}</p>
        ${p.detail ? `<p class="pd-detail">${esc(p.detail)}</p>` : ''}
        <div class="pd-opts"></div>
        <div class="pd-price"></div>
        <div class="pd-buy">
          <div class="qty"><button type="button" data-q="-1" aria-label="Menos">−</button><span>1</span><button type="button" data-q="1" aria-label="Más">+</button></div>
          <button type="button" class="sbtn" data-addbag>Agregar ${BAG}</button>
        </div>
        <small class="pd-note"></small>
        <a class="sbtn ghost wa" target="_blank" rel="noopener" data-wa>Comprar ahora por WhatsApp</a>
        <div class="pd-more">
          ${p.desc ? `<details open><summary>Descripción</summary><p>${esc(p.desc)}</p></details>` : ''}
          <details><summary>Envíos y pagos</summary><p>Enviamos a Lima y a provincias. El costo, el plazo y el medio de pago te los confirmamos por WhatsApp antes de despachar.</p></details>
          ${p.sizes.length || p.parts?.length ? `<details><summary>¿Cuál es mi talla?</summary><p>Si estás entre dos tallas, te recomendamos la mayor. Escríbenos con tu altura y peso y te asesoramos.</p></details>` : ''}
        </div>
      </div>
    </div>
    ${related(p)}`;
  const main = $('.pd-main', view);
  let turn = null;

  function gallery() {
    const c = p.colors[s.c], pics = photos(c);
    s.pic = Math.min(s.pic, pics.length - 1);
    $('.pd-thumbs', view).innerHTML = pics.length > 1 ? pics.map((u, n) => `<button type="button" class="${n === s.pic ? 'on' : ''}" data-pic="${n}" aria-label="Foto ${n + 1}"><img src="${esc(u)}" alt=""></button>`).join('') : '';
    $('.pd-dots', view).innerHTML = pics.length > 1 ? pics.map((u, n) => `<i class="${n === s.pic ? 'on' : ''}"></i>`).join('') : '';
    main.classList.toggle('multi', pics.length > 1);
    // la primera foto gira si hay vistas (360° o frente/espalda)
    const ph = $('.pd-ph', view), fresh = ph.cloneNode(true); ph.replaceWith(fresh);   // quita giros anteriores
    const im = $('img', fresh); im.style.transform = ''; im.style.transition = ''; im.src = pics[s.pic];
    const isTurn = s.pic === 0 && (c.giro?.length > 1 || c.vistas?.length > 1);
    turn = isTurn ? turnable(fresh, { frames: c.giro, views: c.vistas }) : null;
    main.classList.toggle('turn', !!turn);
    $('.turn-tip', view).textContent = c.giro?.length > 1 ? '↔ Arrastra para girar 360°' : '↔ Arrastra para ver la espalda';
  }
  function setPic(n) {
    const pics = photos(p.colors[s.c]);
    s.pic = (n + pics.length) % pics.length; gallery();
  }
  $('.pd-thumbs', view).addEventListener('click', e => { const b = e.target.closest('[data-pic]'); if (b) setPic(+b.dataset.pic); });
  $('.pd-nav.prev', view).addEventListener('click', () => setPic(s.pic - 1));
  $('.pd-nav.next', view).addEventListener('click', () => setPic(s.pic + 1));
  let sx = null;   // deslizar fotos con el dedo (salvo cuando la foto gira)
  main.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !main.classList.contains('turn')) sx = e.clientX; });
  main.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) setPic(s.pic + (dx < 0 ? 1 : -1)); });

  function opts() {
    const c = p.colors[s.c];
    let h = '';
    if (p.colors.length > 1) h += `<div class="opt"><p class="opt-l">Color: <b>${esc(c.name)}</b></p><div class="sw" role="group" aria-label="Color">${
      p.colors.map((k, n) => `<button type="button" data-c="${n}" class="${n === s.c ? 'on' : ''}${k.agotado ? ' no' : ''}" aria-pressed="${n === s.c}" aria-label="${esc(k.name)}${k.agotado ? ' (agotado)' : ''}" title="${esc(k.name)}"${k.agotado ? ' disabled' : ''}><img src="${esc(k.img)}" alt=""></button>`).join('')}</div></div>`;
    else if (c.name && !p.parts) h += `<div class="opt"><p class="opt-l">Color: <b>${esc(c.name)}</b></p></div>`;
    if (p.sizes.length) h += `<div class="opt"><p class="opt-l">Elige tu talla:</p><div class="sizes" role="group" aria-label="Talla">${
      p.sizes.map(t => { const no = p.agotado || p.sizeOut(t); return `<button type="button" data-size="${esc(t)}" class="${s.size === t ? 'on' : ''}${no ? ' no' : ''}" aria-pressed="${s.size === t}"${no ? ' disabled title="Talla agotada"' : ''}>${esc(t)}</button>`; }).join('')}</div></div>`;
    (p.parts || []).forEach((x, k) => {
      const ps = s.parts[k];
      h += `<div class="opt part${ps.on && !x.out ? '' : ' off'}"><div class="part-h"><img src="${esc(x.img)}" alt=""><p class="opt-l">${esc(x.label)}${x.color ? ` <span>${esc(x.color.toLowerCase())}</span>` : ''}<br><b>${x.out ? 'Agotado' : x.price ? money(x.price) : 'Consultar'}</b></p>
        <label class="tgl"><input type="checkbox" data-part="${k}" ${ps.on && !x.out ? 'checked' : ''} ${x.out ? 'disabled' : ''}><span>Incluir</span></label></div>
        ${x.sizes.length ? `<div class="sizes" role="group" aria-label="Talla de ${esc(x.label)}">${x.sizes.map(t => { const no = x.out || x.sizeOut(t); return `<button type="button" data-psize="${k}|${esc(t)}" class="${ps.size === t ? 'on' : ''}${no ? ' no' : ''}"${no ? ' disabled' : ''}>${esc(t)}</button>`; }).join('')}</div>` : ''}</div>`;
    });
    $('.pd-opts', view).innerHTML = h;
    price();
  }
  // lo que se va a pedir con la selección actual
  function chosen() {
    const c = p.colors[s.c];
    if (p.parts) return p.parts.map((x, k) => ({ x, ps: s.parts[k] })).filter(o => o.ps.on && !o.x.out)
      .map(o => ({ name: o.x.label, color: o.x.color, size: o.ps.size, price: o.x.price, needs: o.x.sizes.length > 0 }));
    return [{ name: p.name, color: p.colors.length > 1 ? c.name : (c.name || ''), size: s.size, price: p.price, needs: p.sizes.length > 0 }];
  }
  function price() {
    const ch = chosen(), priced = ch.length && ch.every(o => o.price), sum = ch.reduce((n, o) => n + o.price, 0) * s.q;
    $('.pd-price', view).innerHTML = p.agotado ? '<strong class="out">Agotado</strong>'
      : `<strong>${priced ? money(sum) : 'Consultar'}</strong>${s.q > 1 && priced ? `<span>${s.q} × ${money(sum / s.q)}</span>` : ''}`;
    const missing = ch.filter(o => o.needs && !o.size).length;
    const note = p.agotado ? 'Este producto está agotado por ahora. Escríbenos y te avisamos cuando vuelva.'
      : !ch.length ? 'Marca al menos una prenda con «Incluir».'
      : missing ? (p.parts ? 'Elige la talla de cada prenda.' : 'Elige tu talla para agregar.')
      : priced ? 'Listo para agregar a tu bolsa.' : 'Te confirmamos el precio por WhatsApp.';
    $('.pd-note', view).textContent = note;
    const add = $('[data-addbag]', view); add.disabled = p.agotado || !ch.length || missing > 0;
    const lines = ch.map(o => `• ${s.q} × ${o.name}${o.color ? ` — ${o.color.toLowerCase()}` : ''}${o.needs ? ` — talla ${o.size || 'por definir'}` : ''}${o.price ? ` — ${money(o.price * s.q)}` : ''}`);
    $('[data-wa]', view).href = p.agotado ? waLink(`Hola IVORY, me interesa ${p.name}. ¿Me avisan cuando vuelva a estar disponible?`)
      : waLink(`Hola IVORY, quiero comprar${p.parts ? ` el ${p.name}` : ''}:\n${lines.join('\n')}\n${priced ? `Total: ${money(sum)}` : '¿Me confirman precio y disponibilidad?'}`);
    $('[data-wa]', view).textContent = p.agotado ? 'Avisarme cuando vuelva' : 'Comprar ahora por WhatsApp';
    $('.pd-buy', view).hidden = p.agotado;
  }
  view.querySelector('.pd-info').addEventListener('click', e => {
    const cb = e.target.closest('[data-c]:not([disabled])'), sb = e.target.closest('[data-size]:not([disabled])'),
      pb = e.target.closest('[data-psize]:not([disabled])'), qb = e.target.closest('[data-q]');
    if (cb) { s.c = +cb.dataset.c; s.pic = 0; gallery(); opts(); }
    else if (sb) { s.size = s.size === sb.dataset.size ? null : sb.dataset.size; opts(); }
    else if (pb) { const [k, t] = pb.dataset.psize.split('|'); const ps = s.parts[+k]; ps.size = ps.size === t ? null : t; ps.on = true; opts(); }
    else if (qb) { s.q = Math.max(1, Math.min(9, s.q + +qb.dataset.q)); $('.pd-buy .qty span', view).textContent = s.q; price(); }
    else if (e.target.closest('[data-addbag]')) {
      chosen().forEach(o => addToBag({ cat: p.cat, id: p.id, color: o.color || '', size: o.size || '', q: s.q, price: o.price,
        ...(p.parts ? { part: o.name } : {}) }));
      toast(`<b>${esc(p.name)}</b> se agregó a tu bolsa. <button type="button" data-openbag>Ver bolsa</button>`);
    }
  });
  view.querySelector('.pd-info').addEventListener('change', e => {
    const t = e.target.closest('[data-part]'); if (!t) return; s.parts[+t.dataset.part].on = t.checked; opts();
  });
  gallery(); opts();
}
function related(p) {
  const r = inCat(p.cat).filter(x => x !== p).slice(0, 4);
  const more = r.length < 2 ? PRODUCTS.filter(x => x.cat !== p.cat && x.cat !== 'looks').slice(0, 4 - r.length) : [];
  const list = [...r, ...more];
  return list.length ? `<section class="rel"><h3>También te puede gustar</h3><div class="grid">${list.map(cardHTML).join('')}</div></section>` : '';
}

/* =====================================================================
   NAVEGACIÓN (#looks, #ropa, #p/ropa/baggy …)
   ===================================================================== */
function route(scroll) {
  clearInterval(bannerTimer);
  const h = decodeURIComponent(location.hash.slice(1));
  const m = h.match(/^p\/([^/]+)\/(.+)$/);
  if (m) prodView(m[1], m[2]);
  else if (CATS.some(c => c.id === h)) catView(h);
  else if (h === 'tienda' || !h) homeView();
  else return;   // #ofertas, #preguntas…: anclas normales, la tienda no cambia
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  if (scroll) toTop();
}
addEventListener('hashchange', () => route(true));
homeView();
route(false);
renderBag();

/* =====================================================================
   OFERTA (packs), ENLACES DE WHATSAPP Y VISTA PREVIA DEL PANEL
   ===================================================================== */
const groups = $('#groups');
if (groups) groups.innerHTML = PACKS.map(pk => {
  const P = PRENDAS[pk.prenda], out = P.agotado || allSizesOut(pk.prenda) || P.colors.every(c => colorOut(pk.prenda, c.id));
  const sizes = P.sizes.filter(t => !sizeOut(pk.prenda, t));
  return `<div class="group${out ? ' sold' : ''}"><h3>${esc(P.label)}<small>${out ? 'Agotado por ahora' : `Tallas ${sizes.map(esc).join(' · ')}`}</small></h3><div class="tiers">${
  pk.tiers.map(k => {
    const unit = pk.unit[k.n === 1 ? 0 : 1];
    return `<article class="tier${k.best ? ' best' : ''}">${out ? '<span class="tag">Agotado</span>' : k.tag ? `<span class="tag">${esc(k.tag)}</span>` : ''}
      <span class="qty">${k.n} ${esc(unit)}</span>
      <span class="amt"><small>S/</small>${k.total}</span>
      <span class="each">${k.n === 1 ? 'Precio regular' : `S/ ${(k.total / k.n).toFixed(2)} cada uno · combina colores`}</span>
      ${out ? '<span class="btn ghost is-off">Agotado</span>'
        : `<a class="btn${k.best ? '' : ' ghost'}" target="_blank" rel="noopener" href="${waLink(`Hola IVORY, quiero ${k.n} ${unit} ${pk.name} (S/ ${k.total}).\nColor(es): \nTalla(s): `)}">Pedir por WhatsApp <span class="arr"></span></a>`}
    </article>`;
  }).join('')}</div></div>`;
}).join('');

if (preview) {
  const bar = document.createElement('div');
  bar.className = 'preview-bar';
  bar.innerHTML = 'Vista previa con cambios del panel admin (solo en este navegador). <a href="admin.html">Volver al panel</a>';
  document.body.appendChild(bar);
}
const waGeneral = waLink('Hola IVORY, quiero hacer un pedido del catálogo. ¿Me ayudan?');
['#waTop', '#waFaq', '#waFoot', '#waMenu'].forEach(id => { const el = $(id); if (el) el.href = waGeneral; });
})();
