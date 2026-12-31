const $ = (id) => document.getElementById(id);
const crear = (t, p = {}) => Object.assign(document.createElement(t), p);
const ruta = (n) => window.FOTOS?.[n] ?? `recordatorios/${n}.webp`;
const euros = (n) => `${n.toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })} €`;

const LAZOS = [['lazo-1', 'Lazo 1, verde agua'], ['lazo-2', 'Lazo 2, rosa'], ['lazo-3', 'Lazo 3, flores azules'], ['lazo-4', 'Lazo 4, flores rojas']];
const COLORES = [['#3b3b40', 'Gris oscuro'], ['#a3233f', 'Granate'], ['#c9788c', 'Rosa'], ['#2f4a7c', 'Azul'], ['#6d8fb5', 'Azul claro'], ['#5f7042', 'Verde'], ['#7b5a93', 'Malva'], ['#a9762b', 'Ocre']];
// Datos inventados: solo se ven mientras no se escribe nada.
const EJEMPLO = { nombre: 'María Jiménez Santos', fecha: '2027-05-18', iglesia: 'Ntra. Sra. de la Paz', localidad: 'Madrid' };

const f = $('opciones');
let config;

function opcion(nombre, valor, contenido, marcada, clase = '') {
  const l = crear('label', { className: clase });
  l.append(crear('input', { type: 'radio', name: nombre, value: valor, checked: marcada }), ...contenido);
  return l;
}

function colores(id, nombre, inicial) {
  const lista = COLORES.map(([c, n], i) => {
    const l = opcion(nombre, `${n} (${c})`, [], i === inicial);
    l.style.setProperty('--c', c);
    l.title = n;
    l.firstChild.setAttribute('aria-label', n);
    return l;
  });
  const selector = crear('input', { type: 'color', value: '#8a9a5b' });
  selector.setAttribute('aria-label', 'Elegir otro color');
  const otro = opcion(nombre, 'otro', [selector, 'Otro color'], false, 'otro');
  selector.addEventListener('input', () => { otro.firstChild.checked = true; pintar(); });
  $(id).append(...lista, otro);
}

function color(nombre) {
  const r = f.elements[nombre].value;
  if (r !== 'otro') return { hex: r.match(/#\w+/)[0], texto: r };
  const hex = f.querySelector(`input[name="${nombre}"][value="otro"]`).parentElement.querySelector('[type="color"]').value;
  return { hex, texto: `Otro (${hex})` };
}

/** La Virgen Niña de Labores de flores, en sus tres formatos. */
function dibujo(formato, tinte) {
  const puntos = [];
  for (let i = 0; i < 24; i++) {
    const a = ((153 + i * (264 / 23)) * Math.PI) / 180;
    puntos.push([275 + 139 * Math.cos(a), 238 + 143 * Math.sin(a)]);
  }
  const bordado = formato !== 3;
  const halo = puntos.map(([x, y]) => bordado
    ? `<circle cx="${x}" cy="${y}" r="10" fill="#b98322"/><path d="M${x - 5} ${y + 3}q5-9 10-4M${x - 4} ${y - 4}q6 1 7 7" fill="none" stroke="#70480b" stroke-width="2.2"/><circle cx="${x - 3}" cy="${y - 4}" r="2.6" fill="#ecc566"/>`
    : `<circle cx="${x}" cy="${y}" r="8.5" fill="${tinte}" opacity=".6"/>`).join('');
  const cabeza = 'M382 246C392 184 340 137 282 138C214 139 166 184 168 246';
  const interior = 'M382 246C312 232 262 272 233 330C208 382 196 440 184 540';
  const cuerpo = 'M184 540C206 586 236 610 273 610C322 609 354 580 352 536C351 512 345 492 337 474';
  const trazos = `<path d="${interior}"/><path d="${cuerpo}"/><path d="M337 474L298 471C272 446 248 402 236 350"/>
    <path d="M382 246C378 284 350 314 314 325L306 333L309 342L301 351C280 368 246 360 233 345"/>
    <path d="M298 309Q301 318 310 318M303 303Q306 312 313 311" stroke-width="3"/><path d="M205 398Q223 418 243 399"/>
    <path d="M337 474C336 440 331 408 317 391C308 388 306 402 306 420C305 432 306 444 310 456C304 448 300 441 295 440C292 452 301 462 304 472"/>`;
  if (formato === 1) {
    const flor = (x, y, r) => `${[0, 72, 144, 216, 288].map((g) => `<circle cx="${x + r * Math.cos((g * Math.PI) / 180)}" cy="${y + r * Math.sin((g * Math.PI) / 180)}" r="${r * 0.72}" fill="${tinte}" opacity=".62"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#e3b45a"/>`;
    return `${halo}<g fill="#7d8f58" opacity=".85"><path d="M206 470q26 4 27 32q-25-4-27-32"/><path d="M262 548q18-14 36 6q-22 14-36-6"/></g>${flor(256, 502, 12)}${flor(212, 520, 8)}${flor(238, 545, 9)}
      <g fill="none" stroke="#33343a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${cabeza}C168 280 172 304 177 326"/>${trazos.replace(interior, 'M382 246C312 232 262 272 233 330C208 382 186 440 184 540')}</g>`;
  }
  const manto = `${cabeza}C168 304 182 326 172 374C152 440 162 498 184 540C196 440 208 382 233 330C262 272 312 232 382 246Z`;
  const vestido = 'M184 540C206 586 236 610 273 610C322 609 354 580 352 536C351 512 345 492 337 474L298 471C272 446 248 402 236 350C208 392 194 450 184 540Z';
  const cara = 'M382 246C378 284 350 314 314 325L306 333L309 342L301 351C280 368 246 360 233 345C250 290 300 236 382 246Z';
  return `${halo}<defs><filter id="acuarela" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.9 -.25"/><feComposite in2="SourceGraphic" operator="in" result="n"/><feFlood flood-color="${tinte}" flood-opacity=".34"/><feComposite in2="n" operator="in" result="m"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m"/></feMerge></filter></defs>
    <g fill="${tinte}" filter="url(#acuarela)"><path d="${manto}" opacity=".42"/><path d="${vestido}" opacity=".32"/></g>
    <path d="${cara}" fill="#e9a99c" opacity=".55"/><path d="M337 474C336 440 331 408 317 391C308 388 306 402 306 420L310 456L295 440L304 472Z" fill="#e9a99c" opacity=".5"/>
    <g fill="none" stroke="#26262b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${cabeza}C168 304 182 326 172 374C152 440 162 498 184 540"/>${trazos}</g>`;
}

function fraseAutomatica(d) {
  const fecha = new Date(`${d.fecha}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const que = d.celebracion === 'Bautizo' ? 'Recibió el Sacramento del Bautismo' : 'Recibió su Primera Comunión';
  return `${que} el día ${fecha} en la Iglesia ${d.iglesia} (${d.localidad})`;
}

function ajustarTexto() {
  const caja = $('v-texto');
  let t = f.elements.letra.value === '2' ? 11.4 : 8.6;
  do { caja.style.fontSize = `${t}cqw`; t -= 0.3; } while (caja.scrollHeight > caja.clientHeight + 1 && t > 4);
}

function pintar() {
  const v = Object.fromEntries(['nombre', 'celebracion', 'fecha', 'iglesia', 'localidad', 'frase'].map((n) => [n, f.elements[n].value.trim()]));
  const formato = config.formatos[Number(f.elements.formato.value) - 1];
  const texto = color('texto');
  const tinte = color('dibujo');
  const lazo = LAZOS.find(([n]) => n === f.elements.lazo.value);
  const letra = f.elements.letra.value;

  const visto = { ...v, ...Object.fromEntries(Object.entries(EJEMPLO).map(([k, e]) => [k, v[k] || e])) };
  $('v-lazo').src = ruta(lazo[0]);
  $('v-dibujo').innerHTML = dibujo(Number(f.elements.formato.value), tinte.hex);
  $('v-nombre').textContent = visto.nombre;
  $('v-frase').textContent = v.frase || fraseAutomatica(visto);
  $('v-texto').style.color = texto.hex;
  $('v-texto').style.fontFamily = `"Letra ${letra}"`;
  ajustarTexto();

  const n = Number(f.elements.unidades.value);
  const valida = Number.isInteger(n) && n >= config.minimo;
  $('aviso-unidades').textContent = `Pedido mínimo: ${config.minimo} unidades.`;
  $('total').replaceChildren(...(valida
    ? [`${n} × ${euros(formato.precio)} + ${euros(config.envio)} de envío = `, crear('b', { textContent: euros(n * formato.precio + config.envio) })]
    : [`Indica al menos ${config.minimo} unidades.`]));

  const faltan = [!v.nombre && 'el nombre', !v.frase && !v.fecha && 'la fecha', !v.frase && !v.iglesia && 'la iglesia', !v.frase && !v.localidad && 'la localidad'].filter(Boolean);
  $('falta').hidden = !faltan.length;
  $('falta').textContent = `Te falta por escribir ${new Intl.ListFormat('es').format(faltan)}. En la vista previa se ven datos inventados.`;
  $('copiar').disabled = !valida;
  $('copiar').textContent = 'Copiar pedido';

  const o = (x) => x || 'por confirmar';
  $('resumen').value = [
    'Hola, me gustaría encargar estos recordatorios:', '',
    `Formato: ${formato.nombre}`, `Lazo: ${lazo[1]}`, `Letra: tipo ${letra}`,
    `Color del texto: ${texto.texto}`, `Color de la ilustración: ${tinte.texto}`, '',
    `Nombre: ${o(v.nombre)}`,
    ...(v.frase ? [`Frase: ${v.frase}`] : [`Celebración: ${v.celebracion}`, `Fecha: ${v.fecha ? v.fecha.split('-').reverse().join('/') : 'por confirmar'}`, `Iglesia: ${o(v.iglesia)}`, `Localidad: ${o(v.localidad)}`]), '',
    valida ? `Unidades: ${n}` : 'Unidades: por confirmar',
    ...(valida ? [`Total: ${euros(n * formato.precio + config.envio)}, con envío`] : []),
  ].join('\n');
}

$('copiar').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('resumen').value);
    $('copiar').textContent = 'Pedido copiado';
  } catch {
    $('resumen').focus();
    $('resumen').select();
    $('copiar').textContent = 'Selecciónalo abajo y cópialo';
  }
});

config = window.RECORDATORIOS ?? await fetch('recordatorios.json', { cache: 'no-cache' }).then((r) => r.json());
$('formatos').append(...config.formatos.map((x, i) => opcion('formato', String(i + 1), [crear('img', { src: ruta(`formato-${i + 1}`), alt: '' }), crear('span', { textContent: x.nombre }), crear('b', { textContent: `${euros(x.precio)} / unidad` })], i === 0)));
$('lazos').append(...LAZOS.map(([n, t], i) => opcion('lazo', n, [crear('img', { src: ruta(n), alt: '' }), crear('span', { textContent: t })], i === 1)));
$('letras').append(...[1, 2, 3].map((n) => { const s = crear('span', { textContent: `Tipo de letra ${n}` }); s.style.fontFamily = `"Letra ${n}"`; return opcion('letra', String(n), [s], n === 2); }));
colores('color-texto', 'texto', 0);
colores('color-dibujo', 'dibujo', 2);
Object.assign(f.elements.unidades, { min: config.minimo, value: config.minimo });
for (const [k, e] of Object.entries(EJEMPLO)) if (k !== 'fecha') f.elements[k].placeholder = `Por ejemplo, ${e}`;
f.addEventListener('input', pintar);
f.addEventListener('submit', (e) => e.preventDefault());
new ResizeObserver(ajustarTexto).observe($('tarjeta'));
pintar();
document.fonts.ready.then(ajustarTexto);
document.fonts.addEventListener?.('loadingdone', ajustarTexto);
