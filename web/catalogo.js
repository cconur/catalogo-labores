const $ = (id) => document.getElementById(id);
const normalizar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const crear = (etiqueta, props = {}) => Object.assign(document.createElement(etiqueta), props);
const foto = (id, w) => window.FOTOS?.[id] ?? `img/${id}-${w}.webp`;
const TODO = 'Todo';

let datos;
let elegida = TODO;
let etiqueta = '';

function pintarCategorias() {
  const conPiezas = datos.categorias.filter((c) => datos.piezas.some((p) => p.categorias.includes(c)));
  $('categorias').replaceChildren(...[TODO, ...conPiezas].map((c) => {
    const li = crear('li');
    const b = crear('button', { type: 'button', textContent: c });
    b.setAttribute('aria-pressed', String(c === elegida));
    b.addEventListener('click', () => { location.hash = c === TODO ? '' : `categoria=${encodeURIComponent(c)}`; });
    li.append(b);
    return li;
  }));
}

const direccion = (categoria, tipo) => {
  if (categoria === TODO) return '';
  return new URLSearchParams({ categoria, ...(tipo && { tipo }) }).toString();
};

const botonDisenar = (c) => crear('a', { className: 'boton', href: c.url, textContent: c.texto });

function botonTipo(categoria, tipo, texto, pulsado) {
  const li = crear('li');
  const b = crear('button', { type: 'button', textContent: texto });
  if (pulsado !== undefined) b.setAttribute('aria-pressed', String(pulsado));
  b.addEventListener('click', () => {
    if ($('ficha').open) $('ficha').close();
    $('buscar').value = '';
    location.hash = direccion(categoria, tipo);
  });
  li.append(b);
  return li;
}

/** Solo aparecen los tipos que tienen piezas en la categoría elegida. */
function pintarTipos() {
  const enCategoria = datos.piezas.filter((p) => p.categorias.includes(elegida));
  const tipos = (datos.etiquetas?.[elegida] ?? []).map((t) => [t, enCategoria.filter((p) => p.etiquetas.includes(t)).length]).filter(([, n]) => n);
  const accesos = datos.configuradores.filter((c) => c.categoria === elegida && (!etiqueta || !c.etiqueta || c.etiqueta === etiqueta));
  $('disenar').hidden = !accesos.length;
  $('disenar').replaceChildren(...accesos.map(botonDisenar));
  $('etiquetas').hidden = tipos.length < 2;
  $('etiquetas').replaceChildren(botonTipo(elegida, '', 'Todas', !etiqueta), ...tipos.map(([t, n]) => botonTipo(elegida, t, `${t} (${n})`, t === etiqueta)));
}

function pintarPiezas() {
  const busca = normalizar($('buscar').value.trim());
  const lista = datos.piezas.filter((p) =>
    (elegida === TODO || p.categorias.includes(elegida)) &&
    (!etiqueta || p.etiquetas.includes(etiqueta)) &&
    (!busca || normalizar(`${p.titulo} ${p.texto} ${p.categorias.join(' ')} ${p.etiquetas.join(' ')}`).includes(busca)));
  $('recuento').textContent = lista.length === 1 ? '1 pieza' : `${lista.length} piezas`;
  $('vacio').hidden = lista.length > 0;
  $('vacio').textContent = busca
    ? 'Ninguna pieza coincide con la búsqueda. Prueba con otra palabra o elige «Todo».'
    : 'Todavía no hay piezas publicadas.';
  $('piezas').replaceChildren(...lista.map((p) => {
    const li = crear('li');
    const b = crear('button', { type: 'button', className: 'pieza' });
    b.append(crear('img', { src: foto(p.imagenes[0], 480), alt: '', loading: 'lazy' }), crear('strong', { textContent: p.titulo }));
    if (p.precio) b.append(crear('span', { className: 'precio', textContent: p.precio }));
    b.addEventListener('click', () => abrir(p));
    li.append(b);
    return li;
  }));
}

function abrir(p) {
  $('ficha-titulo').textContent = p.titulo;
  $('ficha-precio').textContent = p.precio;
  $('ficha-precio').hidden = !p.precio;
  $('ficha-categorias').textContent = p.categorias.join(', ');
  $('ficha-etiquetas').replaceChildren(...p.etiquetas.map((t) => botonTipo(p.categorias.find((c) => datos.etiquetas[c].includes(t)), t, t)));
  $('ficha-etiquetas').hidden = !p.etiquetas.length;
  $('ficha-descripcion').textContent = p.texto;
  $('ficha-descripcion').hidden = !p.texto || p.texto === p.titulo;
  const accesos = datos.configuradores.filter((c) => p.categorias.includes(c.categoria) && (!c.etiqueta || p.etiquetas.includes(c.etiqueta)));
  $('ficha-disenar').hidden = !accesos.length;
  $('ficha-disenar').replaceChildren(...accesos.map(botonDisenar));
  $('ficha-encargar').className = accesos.length ? '' : 'boton';
  $('ficha-enlace').href = p.enlace;
  const fotos = $('ficha-fotos');
  fotos.replaceChildren(...p.imagenes.map((id, i) => {
    const alt = `${p.titulo}, foto ${i + 1} de ${p.imagenes.length}`;
    const b = crear('button', { type: 'button', ariaLabel: `Ampliar: ${alt}` });
    b.append(crear('img', { src: foto(id, 1200), alt }));
    b.addEventListener('click', () => ampliar(foto(id, 1200), alt));
    return b;
  }));
  if (p.imagenes.length > 1) { fotos.tabIndex = 0; fotos.setAttribute('role', 'group'); fotos.setAttribute('aria-label', 'Fotos: desliza para ver más'); }
  else { fotos.removeAttribute('tabindex'); fotos.removeAttribute('role'); fotos.removeAttribute('aria-label'); }
  $('ficha').showModal();
  fotos.scrollLeft = 0;
}

function ampliar(src, alt) {
  Object.assign($('foto-ampliada'), { src, alt });
  acercar(false);
  $('ampliada').showModal();
}

/** Entera en pantalla o al doble de tamaño, centrada en el punto pulsado. */
function acercar(si, x = 0.5, y = 0.5) {
  const lupa = $('lupa');
  const img = $('foto-ampliada');
  const ancho = img.clientWidth;
  lupa.classList.toggle('cerca', si);
  lupa.setAttribute('aria-label', si ? 'Alejar' : 'Acercar');
  img.style.width = si ? `${ancho * 2}px` : '';
  if (si) lupa.scrollTo(img.offsetLeft + img.clientWidth * x - lupa.clientWidth / 2, img.offsetTop + img.clientHeight * y - lupa.clientHeight / 2);
}

function leerDireccion() {
  const parametros = new URLSearchParams(location.hash.slice(1));
  const c = parametros.get('categoria');
  elegida = datos.categorias.includes(c) ? c : TODO;
  const t = parametros.get('tipo');
  etiqueta = datos.etiquetas?.[elegida]?.includes(t) ? t : '';
  for (const b of $('categorias').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.textContent === elegida));
  pintarTipos();
  pintarPiezas();
}

$('cerrar').addEventListener('click', () => $('ficha').close());
$('ficha').addEventListener('click', (e) => { if (e.target === $('ficha')) $('ficha').close(); });
$('cerrar-ampliada').addEventListener('click', () => $('ampliada').close());
$('lupa').addEventListener('click', (e) => {
  const lupa = $('lupa');
  if (lupa.classList.contains('cerca')) return acercar(false);
  if (e.detail === 0) return acercar(true); // con el teclado, al centro
  if (e.target === lupa) return $('ampliada').close(); // fuera de la foto
  const r = $('foto-ampliada').getBoundingClientRect();
  acercar(true, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});
$('buscar').addEventListener('input', pintarPiezas);

try {
  datos = window.CATALOGO ?? await fetch('catalogo.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  $('portada-disenar').hidden = !datos.configuradores.length;
  pintarCategorias();
  leerDireccion();
  addEventListener('hashchange', leerDireccion);
} catch {
  $('vacio').hidden = false;
  $('vacio').textContent = 'No se ha podido cargar el catálogo. Recarga la página para volver a intentarlo.';
}
