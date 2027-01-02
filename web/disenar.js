const $ = (id) => document.getElementById(id);
const crear = (t, p = {}) => Object.assign(document.createElement(t), p);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const euros = (n) => `${n.toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })} €`;

const HILOS = [['#3b3b40', 'Gris oscuro'], ['#8c2438', 'Granate'], ['#c96f82', 'Rosa'], ['#b4694f', 'Teja'], ['#2f4a7c', 'Azul'], ['#7d9cc0', 'Azul claro'], ['#66713a', 'Verde'], ['#7b5a93', 'Malva'], ['#b98322', 'Ocre']];
const PALETAS = {
  tela: { titulo: 'Color de la cinta', inicial: 0, valores: [['#f6f5f3', 'Blanco'], ['#dcc4a3', 'Crudo'], ['#abc7dc', 'Azul'], ['#f2ccd2', 'Rosa'], ['#a6b3a4', 'Verde']] },
  texto: { titulo: 'Color del texto', inicial: 1, valores: HILOS, libre: true },
  motivo: { titulo: 'Color de los motivos bordados', inicial: 6, valores: HILOS, libre: true },
  padrenuestro: { titulo: 'Color de las flores del Padre Nuestro', inicial: 0, valores: [['#c77f86', 'Rosa'], ['#7f95cc', 'Azul']] },
  manto: { titulo: 'Color del manto', inicial: 5, valores: [...HILOS, ['#93a686', 'Verde salvia']], libre: true },
  flores: { titulo: 'Color de las flores', inicial: 2, valores: HILOS, libre: true },
  terciopelo: { titulo: 'Color del terciopelo', inicial: 0, valores: [['#6a152b', 'Burdeos'], ['#0682a6', 'Turquesa'], ['#876640', 'Camel'], ['#6f5231', 'Marrón'], ['#074253', 'Petróleo'], ['#8e3e27', 'Teja'], ['#e2b5b9', 'Rosa'], ['#c19648', 'Mostaza'], ['#5a6836', 'Verde oliva']] },
};
// Datos inventados: solo se ven mientras no se escribe nada.
const CAMPOS = {
  frase: ['Frase', 'Por amor y para amar'], nombre: ['Nombre', 'Lucía'], novios: ['Nombres de los novios', 'Alejandra y Manuel'], iniciales: ['Iniciales', 'A & M'],
  inicial: ['Inicial', 'L'], fecha: ['Fecha', '2027-05-22'], idea: ['Cuéntame tu idea', ''],
};
const TAMANO = { redonda: 0.86, fina: 0.92, sacramento: 1.25, benilla: 1.2, charmonman: 0.95, mano: 0.95, firma: 1.35, chancery: 1.05, lovely: 1.35 };

// ---------- Dibujos ----------
let semilla = 7;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const polar = (cx, cy, rx, ry, g) => [cx + rx * Math.cos((g * Math.PI) / 180), cy + ry * Math.sin((g * Math.PI) / 180)];

/** Puntada: trazo con brillo de hilo encima. */
const hilo = (d, c, w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".33" stroke-width="${w * 0.36}" stroke-dasharray="${w * 1.1} ${w * 1.3}" stroke-linecap="round"/>`;
const nudo = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.32}" fill="#fff" opacity=".45"/>`;
const flor = (x, y, r, c, centro = '#e0b04c') => `${[0, 72, 144, 216, 288].map((g) => { const [a, b] = polar(x, y, r, r, g - 90); return `<circle cx="${a}" cy="${b}" r="${r * 0.68}" fill="${c}"/><circle cx="${a - r * 0.15}" cy="${b - r * 0.2}" r="${r * 0.2}" fill="#fff" opacity=".35"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${centro}"/>`;
const hoja = (x, y, l, g, c = '#74804a') => `<path transform="translate(${x} ${y}) rotate(${g})" d="M0 0Q${l * 0.5} ${-l * 0.36} ${l} 0Q${l * 0.5} ${l * 0.36} 0 0Z" fill="${c}"/><path transform="translate(${x} ${y}) rotate(${g})" d="M${l * 0.12} 0H${l * 0.85}" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"/>`;
const rama = (x, y, g, c = '#74804a') => `<g transform="translate(${x} ${y}) rotate(${g})">${hilo('M0 22Q3 0 0 -20', c, 3)}${[-16, -4, 8].map((k) => hoja(0, k, 17, -38, c) + hoja(0, k, 17, 218, c)).join('')}${hoja(0, -18, 15, -90, c)}</g>`;
const ramillete = (x, y, e, c) => `<g transform="translate(${x} ${y}) scale(${e})">${hoja(-10, 4, 34, 168)}${hoja(10, 4, 34, 12)}${hoja(-8, 9, 24, 140)}${hoja(8, 9, 24, 40)}${flor(0, 0, 10, c)}${flor(-23, -7, 6.5, c)}${flor(23, -7, 6.5, c)}</g>`;
const cruz = (x, y) => `<g transform="translate(${x} ${y})">${[-4.5, 0, 4.5].map((k) => hilo(`M${k} -29V69`, '#8a5c40', 5)).join('')}${[-4.5, 0, 4.5].map((k) => hilo(`M-29 ${k}H29`, '#8a5c40', 5)).join('')}</g>`;
const corazon = (x, y) => `<path transform="translate(${x} ${y})" d="M0 19C-16 7-20-1-17-9-13-18-3-16 0-8 3-16 13-18 17-9 20-1 16 7 0 19Z" fill="#8d1b34"/><path transform="translate(${x} ${y})" d="M-9-7L-5 6M0-4V13M9-7L5 6" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>${hilo(`M${x} ${y - 24}V${y - 58}M${x - 7} ${y - 23}L${x - 20} ${y - 35}M${x + 7} ${y - 23}L${x + 20} ${y - 35}`, '#dba032', 3)}`;
/** Flor del Padre Nuestro: un racimo de nudos. */
const pompon = (x, y, c) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${c}"/><circle cx="${x}" cy="${y}" r="9.5" fill="#1d1a33" opacity=".16"/>${Array.from({ length: 10 }, (_, i) => polar(x, y, 8, 8, i * 36)).concat(Array.from({ length: 5 }, (_, i) => polar(x, y, 3.8, 3.8, i * 72 + 18))).map(([a, b]) => nudo(a, b, 2.9, c)).join('')}`;
/** Margarita blanca que acompaña al Padre Nuestro. */
const margarita = (x, y) => `${Array.from({ length: 8 }, (_, i) => `<ellipse transform="translate(${x} ${y}) rotate(${i * 45})" cx="7" cy="0" rx="5" ry="3" fill="#fffdf6" stroke="#b9ad96" stroke-width=".9"/>`).join('')}${nudo(x, y, 3.4, '#c9962f')}`;
const texto = (t, x, y, tam, d, max, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-family="L-${d.letra}" font-size="${tam * TAMANO[d.letra]}" fill="${d.c.texto}" data-max="${max}" ${extra}>${esc(t)}</text>`;
const lazoTela = (x, y, e, c, brillo = '.16') => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-4 4C-24 40-40 70-52 104L-32 100-22 110C-12 74 0 40 6 8ZM4 4C24 40 40 70 52 104L32 100 22 110C12 74 0 40-6 8Z" fill="${c}"/><path d="M0 0C-26-32-72-36-84-22-92-4-84 20-70 24-44 28-16 14 0 4 16 14 44 28 70 24 84 20 92-4 84-22 72-36 26-32 0 0Z" fill="${c}"/><path d="M-14-6C-36-20-60-24-74-16M14-6C36-20 60-24 74-16M-14 6C-34 16-52 18-66 14M14 6C34 16 52 18 66 14" fill="none" stroke="#fff" stroke-opacity="${brillo}" stroke-width="6" stroke-linecap="round"/><rect x="-13" y="-12" width="26" height="27" rx="8" fill="${c}"/><rect x="-13" y="-12" width="26" height="27" rx="8" fill="#000" opacity=".14"/></g>`;

/** Lazo de encaje con las puntas abiertas sobre el bastidor. */
const lazoEncaje = (x, y) => `<g transform="translate(${x} ${y})"><g fill="#f1e9d5" stroke="#d8caa8" stroke-width="1.5"><path d="M-4 0C-70 14-140 70-178 158L-150 170C-122 98-66 48 6 22Z"/><path d="M4 0C70 14 140 70 178 158L150 170C122 98 66 48-6 22Z"/><path d="M0 6C-22-24-60-30-74-16-80 4-72 24-60 28-38 30-14 18 0 6 14 18 38 30 60 28 72 24 80 4 74-16 60-30 22-24 0 6Z"/></g><g fill="none" stroke="#c5b48c" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"><path d="M-20 14C-80 36-134 88-162 154M20 14C80 36 134 88 162 154M-60 0C-40-6-24-2-14 5M60 0C40-6 24-2 14 5M-60 14C-44 16-28 14-16 9M60 14C44 16 28 14 16 9"/></g><rect x="-12" y="-7" width="24" height="27" rx="8" fill="#e6dabd" stroke="#cdbd97"/></g>`;

const DEFS = '<defs><pattern id="trama" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1.5H6M0 4.5H6" stroke="#fff" stroke-opacity=".4"/><path d="M1.5 0V6M4.5 0V6" stroke="#5b5546" stroke-opacity=".1"/></pattern><linearGradient id="madera" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9683a"/><stop offset=".5" stop-color="#7d4522"/><stop offset="1" stop-color="#9a5b30"/></linearGradient><pattern id="encaje" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#fdfcf8"/><path d="M12 3a5 5 0 0 1 0 9 5 5 0 0 1 0-9M3 12a5 5 0 0 1 9 0 5 5 0 0 1-9 0" fill="none"/><g fill="#b9ac94" fill-opacity=".62"><circle cx="6" cy="6" r="3.2"/><circle cx="18" cy="6" r="3.2"/><circle cx="6" cy="18" r="3.2"/><circle cx="18" cy="18" r="3.2"/><circle cx="12" cy="12" r="1.7"/><circle cx="0" cy="0" r="1.7"/><circle cx="24" cy="0" r="1.7"/><circle cx="0" cy="24" r="1.7"/><circle cx="24" cy="24" r="1.7"/></g></pattern><filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#27304f" flood-opacity=".28"/></filter></defs>';
const svg = (w, h, dentro) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vista previa del diseño">${DEFS}${dentro}</svg>`;

/** Hilos sueltos a lo largo de un borde, de (x1, y1) a (x2, y2). */
function flecos(x1, y1, x2, y2, lado, c) {
  let t = '';
  const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 5);
  for (let i = 0; i <= n; i++) t += `M${x1 + ((x2 - x1) * i) / n} ${y1 + ((y2 - y1) * i) / n}l${lado * (5 + azar() * 9)} ${azar() * 7 - 3}`;
  return `<path d="${t}" stroke="${c}" stroke-width="1.7" fill="none"/>`;
}

const llevaRosario = (p, m) => p.id === 'rosario' || m.patron === 'rosario';

function cinta(d) {
  semilla = 7;
  const { tela, motivo } = d.c;
  const rosario = llevaRosario(d.pieza, d.modelo);
  const [A, B] = [186, 334];
  // Largo de cinta: 90 cm con texto; sin él se corta tras la última margarita, con el margen habitual.
  const corta = !d.lineas.length;
  const TOTAL = corta ? 2365 : 2996;
  const F = corta ? 1300 : 1606; // final de cada caída, con la cinta doblada por la mitad
  // Una sola cinta doblada: los hombros suben en diagonal hasta el pico y por dentro se ve el revés.
  const izquierda = `M128 ${F}V176Q129 166 137 157L248 24Q254 16 259 20Q262 26 259 40L244 150V${F}Z`;
  const derecha = `M392 ${F}V176Q391 166 383 157L274 22Q267 13 260 19Q257 26 261 40L276 150V${F}Z`;
  const cara = (t) => `<path d="${t}" fill="${tela}"/><path d="${t}" fill="url(#trama)"/>`;
  let s = `<defs><linearGradient id="dobla-i" gradientUnits="userSpaceOnUse" x1="180" y1="82" x2="222" y2="118"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#3a3226" stop-opacity=".07"/><stop offset="1" stop-color="#3a3226" stop-opacity="0"/></linearGradient><linearGradient id="dobla-d" gradientUnits="userSpaceOnUse" x1="342" y1="82" x2="296" y2="122"><stop offset="0" stop-color="#3a3226" stop-opacity=".16"/><stop offset=".5" stop-color="#3a3226" stop-opacity=".07"/><stop offset="1" stop-color="#3a3226" stop-opacity="0"/></linearGradient><linearGradient id="reves" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3226" stop-opacity=".5"/><stop offset="1" stop-color="#3a3226" stop-opacity=".2"/></linearGradient></defs>
    <g filter="url(#sombra)"><path d="M259 22L238 168Q260 180 282 168L261 22Z" fill="${tela}"/><path d="M259 22L238 168Q260 180 282 168L261 22Z" fill="url(#reves)"/>
    ${flecos(276, F, 276, 150, -1, tela)}${flecos(276, 150, 262, 48, -0.6, tela)}${flecos(392, F, 392, 178, 1, tela)}${cara(derecha)}<path d="M392 260V176Q391 166 383 157L274 22Q267 13 260 19L276 150V260Z" fill="url(#dobla-d)"/>
    ${flecos(128, F, 128, 178, -1, tela)}${flecos(244, F, 244, 150, 1, tela)}${flecos(244, 150, 258, 48, 0.6, tela)}${cara(izquierda)}<path d="M128 260V176Q129 166 137 157L248 24Q254 16 259 20L244 150V260Z" fill="url(#dobla-i)"/></g>`;
  const lineas = d.lineas;
  const inicio = d.modelo.flores ? 985 : rosario ? 905 : lineas.length > 2 ? 820 : 1000;
  if (rosario) {
    // Patrón completo de Labores de flores: 90 cm de cinta, cinco decenas, y el pliegue en la mitad.
    // Cada motivo se coloca por su distancia al extremo de la cruz y cae en el lado que le toca.
    const flores = d.c.padrenuestro;
    const poner = (dist, motivoEn) => { const y = F - dist; s += y >= 104 ? motivoEn(B, y) : motivoEn(A, dist - (TOTAL - F)); };
    const cuentas = (dist, n = 10) => { for (let i = 0; i < n; i++) poner(dist + i * 26.1, (x, y) => nudo(x, y, 5, motivo)); };
    const blanca = (dist) => poner(dist, margarita);
    const padrenuestro = (dist) => poner(dist, (x, y) => pompon(x, y, flores));
    poner(167, cruz);
    padrenuestro(235); cuentas(275, 3); blanca(365); padrenuestro(410);
    poner(458, corazon);
    cuentas(544); blanca(819); padrenuestro(864);
    cuentas(903); blanca(1172); padrenuestro(1218);
    cuentas(1264); blanca(1539); padrenuestro(1584);
    cuentas(1630); blanca(1903); padrenuestro(1949);
    cuentas(1985); blanca(2257);
    if (d.modelo.flores) s += ramillete(A, 945, 1.05, flores);
  } else {
    for (const [x, hasta, k] of [[A, inicio - 40, 0], [B, 1570, 1]]) {
      let i = k;
      for (let y = 168; y < hasta; y += 74, i++) {
        const lado = i % 2 ? 14 : -14;
        s += i % 2 ? rama(x + lado, y, 22) : `<g>${hilo(`M${x + lado} ${y}q${-lado} 14 ${-lado * 1.4} 30`, '#74804a', 3)}${hoja(x + lado * 0.2, y + 18, 14, lado > 0 ? 20 : 160)}${flor(x + lado, y, 9, motivo)}</g>`;
        s += nudo(x - lado, y + 38, 3.6, '#c9962f');
      }
    }
  }
  if (lineas.length) s += `<g transform="translate(${A} ${(inicio + 1580) / 2}) rotate(90)" class="tira" data-largo="${1580 - inicio}">${lineas.map((l) => texto(l, 0, 3, 60, d, 9999)).join('')}</g>`;
  return `<svg viewBox="96 0 328 ${F + 24}" class="larga" style="--largo:${(F + 24) / 1630}" data-final="${F}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vista previa del diseño">${DEFS}${s}</svg>`;
}

/** Reparte los textos de la cinta uno tras otro y los encoge si no caben. */
function repartir(raiz) {
  const g = raiz.querySelector('.tira');
  if (!g) return;
  const t = [...g.querySelectorAll('text')];
  const anchos = t.map((x) => x.getComputedTextLength());
  const libre = Number(g.dataset.largo) - anchos.reduce((a, b) => a + b, 0);
  const hueco = Math.max(46, Math.min(130, libre / t.length));
  const total = anchos.reduce((a, b) => a + b, 0) + hueco * (t.length - 1);
  const e = Math.min(1, Number(g.dataset.largo) / total);
  let x = (-total * e) / 2;
  t.forEach((n, i) => { n.setAttribute('font-size', Number(n.getAttribute('font-size')) * e); n.setAttribute('x', x + (anchos[i] * e) / 2); x += (anchos[i] + hueco) * e; });
}

/** La cinta es muy larga: al lado se ven de cerca los textos y el remate. */
function ampliada(d) {
  if (d.pieza.dibujo !== 'cinta') return '';
  const h = d.lineas.length * 62 + 44;
  const textos = d.lineas.length ? `<svg viewBox="0 0 400 ${h}" role="img" aria-label="Texto ampliado"><rect width="400" height="${h}" fill="${d.c.tela}"/>${d.lineas.map((l, i) => texto(l, 200, 50 + i * 62, 46, d, 360)).join('')}</svg>` : '';
  return `${textos}${cinta(d).replace(/viewBox="[^"]*" class="larga" style="[^"]*" data-final="(\d+)"/, (_, f) => `viewBox="262 ${f - 521} 144 440" class="detalle"`).replace(/<g transform="[^"]*" class="tira".*?<\/g>/s, '')}`;
}

function bastidor(redondo, contenido, arriba = '') {
  const [rx, ry] = redondo ? [222, 222] : [205, 258];
  return svg(500, 640, `<g filter="url(#sombra)"><rect x="236" y="${350 - ry - 34}" width="28" height="26" rx="6" fill="none" stroke="#5e5138" stroke-width="7"/><ellipse cx="250" cy="350" rx="${rx + 12}" ry="${ry + 12}" fill="url(#madera)"/><ellipse cx="250" cy="350" rx="${rx + 4}" ry="${ry + 4}" fill="none" stroke="#d9a06c" stroke-opacity=".35" stroke-width="2"/></g><ellipse cx="250" cy="350" rx="${rx - 6}" ry="${ry - 6}" fill="#f7f5f1"/><ellipse cx="250" cy="350" rx="${rx - 6}" ry="${ry - 6}" fill="url(#trama)"/>${contenido}${arriba}`);
}

/** Mezcla un color con otro; `k` es la parte del segundo. */
const mezclar = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** Cambia el tono y la luz de un color, para dar variedad a las flores sin salir de su gama. */
function variar(c, tono, luz, viveza = 1) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const [M, m] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (M + m) / 2;
  const sat = M === m ? 0 : Math.min(0.9, (viveza * (M - m)) / (1 - Math.abs(2 * l - 1)));
  const h = M === m ? 0 : 60 * (M === r ? ((g - b) / (M - m) + 6) % 6 : M === g ? (b - r) / (M - m) + 2 : (r - g) / (M - m) + 4);
  const L = Math.min(0.82, Math.max(0.16, l + luz));
  const k = sat * Math.min(L, 1 - L);
  return `#${[0, 8, 4].map((n) => { const q = (n + (h + tono + 360) / 30) % 12; return Math.round(255 * (L - k * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); }).join('')}`;
}
/** Punto de tallo: cordón retorcido que pasa por los puntos [x, y, x, y, …]. */
function cordon(n, c, w = 15) {
  const P = Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);
  const q = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, e, g] = [P[i - 1] ?? P[i], P[i], P[i + 1], P[i + 2] ?? P[i + 1]];
    const pasos = Math.max(2, Math.round(Math.hypot(e[0] - b[0], e[1] - b[1]) / 9));
    for (let j = i ? 1 : 0; j <= pasos; j++) {
      const t = j / pasos;
      q.push([0, 1].map((k) => 0.5 * (2 * b[k] + (e[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * e[k] - g[k]) * t * t + (3 * b[k] - a[k] - 3 * e[k] + g[k]) * t ** 3)));
    }
  }
  const linea = `M${q.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
  let vuelta = '';
  for (let i = 1; i < q.length - 1; i++) {
    const g = Math.atan2(q[i + 1][1] - q[i - 1][1], q[i + 1][0] - q[i - 1][0]) - 0.5;
    const [u, v] = [Math.cos(g) * w * 0.62, Math.sin(g) * w * 0.62];
    vuelta += `M${(q[i][0] - u).toFixed(1)} ${(q[i][1] - v).toFixed(1)}l${(2 * u).toFixed(1)} ${(2 * v).toFixed(1)}`;
  }
  const trazo = (t, color, ancho) => `<path d="${t}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g>${trazo(linea, mezclar(c, '#2b2118', 0.28), w)}${trazo(vuelta, c, w * 0.34)}${trazo(vuelta, mezclar(c, '#ffffff', 0.35), w * 0.1)}</g>`;
}
/** Nudo francés visto de cerca: el hilo enrollado sobre sí mismo. */
function nudoFrances(x, y, r, c) {
  const g = Math.round(azar() * 360);
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g}) scale(${r})"><circle r="1" fill="${c}" stroke="${mezclar(c, '#1c0d10', 0.5)}" stroke-width=".13"/><path d="M-.62 .2A.64 .6 0 1 1 .3 .56" fill="none" stroke="${mezclar(c, '#ffffff', 0.34)}" stroke-width=".2" stroke-linecap="round"/><path d="M-.26 .12A.3 .28 0 1 1 .2 .24" fill="none" stroke="${mezclar(c, '#1c0d10', 0.45)}" stroke-width=".18" stroke-linecap="round"/></g>`;
}
/** Flor hecha de nudos apretados. */
function racimo(x, y, R, c) {
  const k = 13;
  const fuera = R - k;
  const aro = (n, radio, giro) => Array.from({ length: n }, (_, i) => polar(x, y, radio, radio, giro + (i * 360) / n));
  const giro = azar() * 90;
  const puntos = [...aro(Math.max(3, Math.round((fuera * 6.283) / 22)), fuera, giro), ...(fuera > 30 ? aro(4, 15, giro) : fuera > 16 ? [[x, y]] : [])];
  return `<circle cx="${x}" cy="${y}" r="${fuera}" fill="${mezclar(c, '#1c0d10', 0.4)}"/>${puntos.map(([a, b]) => nudoFrances(a + azar() * 5 - 2.5, b + azar() * 5 - 2.5, k, c)).join('')}`;
}

/** El mismo cordón a partir de un trazo SVG. */
const cordonDe = (d, c, w) => d.match(/M[^M]+/g).map((t) => {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', t);
  const n = Math.max(2, Math.round(p.getTotalLength() / 10));
  return cordon(Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength((p.getTotalLength() * i) / n); return [q.x, q.y]; }).flat(), c, w);
}).join('');
/** Flor de pétalos largos en punto de margarita. */
const florPetalos = (x, y, r, c, n = 9) => `<g transform="translate(${x} ${y})">${Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360) / n + 12})"><ellipse cx="${r * 0.6}" rx="${r * 0.42}" ry="${r * 0.23}" fill="${mezclar(c, i % 3 ? '#ffffff' : '#22304a', i % 3 ? 0.16 : 0.08)}" stroke="${mezclar(c, '#22304a', 0.4)}" stroke-width="${r * 0.06}"/><path d="M${r * 0.3} 0H${r * 0.9}" stroke="#fff" stroke-opacity=".5" stroke-width="${r * 0.08}"/></g>`).join('')}<circle r="${r * 0.17}" fill="#c9a24a"/></g>`;
/** Ramita del aro: dos flores y dos hojas. Centro, giro y si va en espejo. */
const ramita = ([x, y, g, espejo], c) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(1 ${espejo ? -1 : 1})"><g fill="none" stroke="#77702a" stroke-linecap="round"><path d="M-38 2Q-12-14 28-3" stroke-width="2.8"/><path d="M-17-5Q-2-1 8 9" stroke-width="2.2"/></g>${hoja(-15, -6, 22, -50, '#77702a')}${hoja(-30, 0, 17, 24, '#8d8a3c')}${florPetalos(37, 1, 16, c)}${florPetalos(10, 11, 12.5, c, 8)}</g>`;
// Aro de flores: las siete ramitas que rodean a la Virgen Niña, en las medidas del esquema.
const ARO = [[412, 246, 0], [235, 359, -61, 1], [604, 350, 61, 1], [186, 575, -91], [657, 570, 91], [241, 783, -129, 1], [617, 765, 128, 1]];

/** Virgen con Niño, calcada de la pieza real (coordenadas de la foto, 1200 × 1500). */
const VIRGEN_NINO = {
  manto: [[520, 200, 560, 165, 610, 145, 660, 138, 715, 150, 770, 180, 815, 222, 845, 270, 868, 312], [584, 425, 592, 470, 598, 510, 594, 560, 585, 605, 570, 632, 573, 658], [908, 535, 905, 590, 915, 670, 925, 780, 935, 880, 945, 950, 960, 1040, 976, 1115],
    [803, 938, 755, 943, 700, 962, 640, 1005, 570, 1055, 505, 1108], [447, 1075, 480, 1088, 503, 1108, 500, 1165], [300, 1182, 325, 1145, 350, 1105, 375, 1083], [902, 1098, 895, 1135, 860, 1195, 800, 1245, 730, 1285, 650, 1308, 552, 1305], [270, 1358, 268, 1390, 264, 1430]],
  piel: [[415, 440, 425, 470, 445, 510, 468, 540, 473, 560, 470, 582, 500, 597, 530, 620, 562, 652], [585, 803, 576, 824, 560, 832], [560, 848, 556, 880, 545, 904, 515, 905, 490, 912, 478, 924, 470, 953, 440, 972, 420, 982, 396, 1015], [376, 870, 387, 890, 415, 912, 450, 923, 478, 923], [403, 902, 415, 935, 413, 962, 421, 980],
    [545, 904, 545, 925, 520, 960, 490, 1000, 460, 1040, 430, 1070, 395, 1083, 365, 1065, 347, 1030, 337, 977], [300, 830, 304, 855, 300, 886, 325, 872, 348, 868], [350, 850, 352, 896, 390, 902], [352, 860, 374, 864, 380, 880], [392, 902, 345, 907, 310, 935, 293, 970, 295, 1010, 310, 1060, 338, 1105],
    [298, 822, 260, 870, 228, 915, 210, 965, 220, 1010, 245, 1060, 265, 1115, 293, 1180], [285, 1190, 240, 1197, 205, 1215, 190, 1250, 192, 1300, 215, 1340, 245, 1357, 268, 1355], [285, 1190, 288, 1212, 260, 1228, 232, 1245], [284, 1218, 289, 1235, 265, 1254, 246, 1269], [268, 1258, 279, 1278, 262, 1292, 243, 1302, 265, 1311, 278, 1330, 269, 1354]],
  manga: [[203, 982, 165, 1020, 150, 1080, 170, 1110, 190, 1130], [149, 1085, 138, 1110, 150, 1150, 195, 1205]],
  ojos: [[472, 516, 495, 519, 517, 505], [450, 831, 468, 838, 493, 834], [520, 837, 538, 838, 556, 837]],
  // Flores: posición, tamaño y tono dentro de la gama elegida.
  flores: [[312, 172, 50, 2], [237, 212, 47, 1], [263, 297, 50, 0], [350, 250, 42, 1], [332, 328, 36, 3], [443, 200, 56, 0], [408, 345, 46, 2], [457, 278, 36, 4], [532, 262, 45, 1], [510, 337, 42, 3], [645, 260, 48, 2], [592, 240, 27, 4], [627, 325, 63, 0], [597, 392, 31, 4], [663, 440, 27, 2], [718, 387, 46, 1], [752, 335, 46, 3], [843, 357, 46, 2], [845, 465, 44, 1], [775, 447, 54, 0], [920, 393, 42, 1], [988, 372, 50, 0], [905, 492, 48, 2], [1050, 455, 48, 2], [987, 448, 25, 4], [1015, 537, 41, 0], [975, 500, 36, 3], [1070, 520, 33, 1]],
  hojas: [205, 268, 212, 290, 290, 223, 298, 246, 364, 194, 382, 209, 516, 205, 405, 245, 384, 287, 410, 277, 566, 245, 566, 294, 551, 312, 452, 333, 470, 353, 476, 371, 697, 293, 688, 335, 548, 368, 554, 395, 655, 380, 648, 412, 672, 405, 705, 448, 780, 381, 808, 397, 896, 348, 880, 426, 952, 441, 1045, 392, 1068, 381, 960, 561, 1052, 571],
  pelo: [305, 815, 308, 770, 320, 730, 345, 685, 380, 655, 415, 637, 465, 635, 520, 640, 565, 662, 595, 700, 602, 760, 590, 790, 578, 798, 562, 766, 540, 766, 512, 776, 480, 764, 450, 748, 418, 746, 416, 786, 402, 806, 410, 830, 375, 838, 352, 850, 320, 846],
};
function virgenConNino(manto, flores) {
  semilla = 11;
  const V = VIRGEN_NINO;
  const trazos = (lista, c, w) => lista.map((n) => cordon(n, c, w)).join('');
  const tonos = [[12, -0.2, 1.3], [-19, -0.06, 1.05], [-4, -0.14, 0.85], [20, 0.1, 1.4], [-24, 0.05, 0.95]].map((t) => variar(flores, ...t));
  const P = Array.from({ length: V.pelo.length / 2 }, (_, i) => [V.pelo[i * 2], V.pelo[i * 2 + 1]]);
  const dentro = (x, y) => P.reduce((si, [a, b], i) => { const [e, g] = P.at(i - 1); return (b > y) !== (g > y) && x < ((e - a) * (y - b)) / (g - b) + a ? !si : si; }, false);
  let pelo = `<path d="M${P.map((v) => v.join(' ')).join('L')}Z" fill="#5f421a" stroke="#5f421a" stroke-width="6" stroke-linejoin="round"/>`;
  for (let y = 640, k = 0; y < 850; y += 13.5, k++) for (let x = 300 + (k % 2) * 8; x < 605; x += 16) {
    const [a, b] = [x + azar() * 6 - 3, y + azar() * 6 - 3];
    if (dentro(a, b)) pelo += nudoFrances(a, b, 9.6, azar() < 0.5 ? '#96702f' : '#87622a');
  }
  let verde = '';
  for (let i = 0; i < V.hojas.length; i += 2) verde += nudoFrances(V.hojas[i], V.hojas[i + 1], 15, '#6b7a2e');
  return trazos(V.manto, manto, 19) + trazos(V.manga, '#d6d0bf', 13) + trazos(V.piel, '#cf8b74', 15.5) + cordon([404, 400, 425, 428, 470, 455, 520, 478, 578, 492], '#c98a1f', 18) + trazos(V.ojos, '#4a3c3d', 9) + pelo + V.flores.map(([x, y, R, t]) => racimo(x, y, R, tonos[t])).join('') + verde;
}

function virgen(d) {
  const { manto, flores } = d.c;
  const m = d.modelo;
  const piel = '#c98a78';
  let s;
  if (m.virgen === 'nina') {
    // La Virgen y su corona de nudos son siempre las mismas; los modelos añaden flores en el manto y el aro alrededor.
    semilla = 5;
    const corona = Array.from({ length: 37 }, (_, i) => polar(275, 238, 137, 138, 143.4 + (i * 286) / 36));
    const hojaManto = (x, y, l, g) => hoja(x, y, l, g, '#77702a');
    s = `<g transform="translate(-39.9 -38.2) scale(.687)">${m.aro ? ARO.map((n) => ramita(n, flores)).join('') : ''}<g transform="translate(154 190) scale(.963)">${corona.map(([x, y]) => nudoFrances(x, y, 6.6, '#b98322')).join('')}
      ${cordonDe('M382 246C392 184 340 137 282 138C214 139 166 184 168 246C168 280 172 304 177 326M382 246C312 232 262 272 233 330C208 382 186 440 184 540C206 586 236 610 273 610C322 609 354 580 352 536C351 512 345 492 337 474L298 471C272 446 248 402 236 350', manto, 8)}
      ${cordonDe('M382 246C378 284 350 314 314 325L306 333L309 342L301 351C280 368 246 360 233 345M205 398Q223 418 243 399M337 474C336 440 331 408 317 391C308 388 306 402 306 420C305 432 306 444 310 456C304 448 300 441 295 440C292 452 301 462 304 472', piel, 7)}${cordonDe('M298 309Q302 320 313 316', '#3b3b40', 4)}</g>
      ${m.manto ? `${hojaManto(379, 709, 31, -117)}${hojaManto(397, 740, 32, 33)}${florPetalos(403, 714, 19, flores, 10)}${florPetalos(363, 720, 13.5, flores)}${florPetalos(383, 742, 12.5, flores)}${hojaManto(495, 392, 22, -72)}${hojaManto(469, 416, 22, -32)}${florPetalos(479, 388, 14, flores)}${florPetalos(501, 407, 11, flores, 8)}` : ''}</g>`;
  } else if (m.virgen === 'esperanza') {
    const c = Array.from({ length: 13 }, (_, i) => [90 + i * 6.4, 112 + Math.sin(i * 0.5) * 3 + (i % 2) * 7]);
    s = `<g transform="translate(85 66) scale(1.4)">${hilo('M100 106C104 92 122 84 138 88C150 91 157 97 160 106M96 124C82 160 68 236 50 310C80 312 104 324 126 340C104 300 90 268 93 226C96 186 102 158 114 134', manto, 3.6)}
      ${hilo('M112 172C116 186 134 192 146 178M108 176C104 190 114 204 96 226H154M146 178C150 194 164 202 154 226C168 240 186 268 181 292C179 304 172 312 165 320', '#6f5a33', 3.4)}
      ${hilo('M158 124C159 138 160 146 154 152L156 157C150 168 138 170 122 156M136 168L139 184M102 230C106 252 114 262 118 282C130 298 144 308 158 316M126 236C124 256 136 268 140 284C152 296 160 298 172 296M158 300L176 298M158 306L178 304', piel, 3)}${hilo('M143 143Q147 149 152 146', '#3b3b40', 2)}<g transform="scale(1)">${c.map(([x, y], i) => flor(x, y, i % 3 ? 4 : 5, flores)).join('')}</g></g>`;
  } else {
    // Con nombre, la figura sube y se reduce para dejarle sitio debajo.
    s = `<g transform="${d.textos.nombre ? 'translate(106 155) scale(.235)' : 'translate(84 158) scale(.272)'}">${virgenConNino(manto, flores)}</g>`;
  }
  const nombre = d.modelo.campos.includes('nombre') ? d.textos.nombre : '';
  const nina = m.virgen === 'nina';
  if (nombre) s += nina ? texto(nombre, 250, 537, 42, d, 190) : texto(nombre, 250, 513, 46, d, 230);
  // Con el aro, las puntas del lazo son más cortas para no tapar las ramitas de arriba.
  const lazo = m.aro ? `<g transform="translate(250 84) scale(.56)">${lazoEncaje(0, 0)}</g>` : lazoEncaje(250, 84);
  return bastidor(false, s, lazo);
}

function alianzas(d) {
  const redondo = d.op.forma === 'Redondo, 17 cm';
  const [rx, ry] = redondo ? [176, 172] : [160, 208];
  let s = '';
  for (let g = 105; g <= 262; g += 17) { const [x, y] = polar(250, 350, rx, ry, g); s += hoja(x, y, 32, g + 58) + hoja(x, y, 28, g + 128) + (Math.round((g - 105) / 17) % 2 ? flor(x + 4, y - 6, 9, d.c.flores) + flor(x - 8, y + 7, 7, d.c.flores) : ''); }
  for (let g = -82; g <= 78; g += 13) { const [x, y] = polar(250, 350, rx, ry, g); s += hoja(x, y, 22, g - 60, '#8b9468') + flor(x + 6, y - 5, 4.6, '#efe3c4', '#c9962f') + flor(x - 7, y + 4, 4, '#efe3c4', '#c9962f'); }
  const y0 = redondo ? 268 : 262;
  s += texto(d.textos.novios, 250, y0, 45, d, redondo ? 232 : 206) + texto(d.textos.fecha, 250, y0 + 48, 31, d, 190);
  s += `<g fill="none" stroke-width="7"><circle cx="238" cy="${y0 + 128}" r="25" stroke="#c79a3a"/><circle cx="264" cy="${y0 + 132}" r="22" stroke="#d9b458"/></g>${lazoTela(250, y0 + 104, 0.78, d.c.terciopelo)}`;
  return bastidor(redondo, s);
}

const lapiz = document.createElement('canvas').getContext('2d');
/** Ancho real de un texto y lo que baja desde su centro, con la letra elegida. */
function medir(t, tam, letra) {
  const px = tam * TAMANO[letra];
  lapiz.font = `${px}px L-${letra}`;
  const m = lapiz.measureText(t);
  return { ancho: Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight), abajo: px * 0.28 + m.actualBoundingBoxDescent };
}

/** Parte la frase en líneas. `max` puede ser un largo o una lista de largos, línea a línea. */
function partir(t, max) {
  const r = [];
  const limite = () => (Array.isArray(max) ? max[Math.min(r.length, max.length - 1)] : max);
  for (const parrafo of t.split('\n')) {
    let l = [];
    for (const p of parrafo.split(/\s+/).filter(Boolean)) {
      if (l.length && [...l, p].join(' ').length > limite()) {
        // Una «y» o una «a» sueltas quedan mejor al empezar la línea siguiente.
        const suelta = l.length > 1 && /^[yaeo]$/i.test(l.at(-1)) ? [l.pop()] : [];
        r.push(l.join(' '));
        l = [...suelta, p];
      } else l.push(p);
    }
    if (l.length) r.push(l.join(' '));
  }
  return r;
}

function panuelo(d) {
  const encaje = d.pieza.encaje;
  let s;
  if (encaje) {
    let o = '';
    for (let i = 0; i < 20; i++) { const k = 42 + i * 27.2; o += `<circle cx="${k}" cy="30" r="14"/><circle cx="${k}" cy="570" r="14"/><circle cx="30" cy="${k}" r="14"/><circle cx="570" cy="${k}" r="14"/>`; }
    s = `<g filter="url(#sombra)"><g fill="#fdfcf8" stroke="#cfc4ae" stroke-width="1.5">${o}</g><rect x="28" y="28" width="544" height="544" fill="url(#encaje)"/></g><path d="M28 28L140 140M572 28L460 140M28 572L140 460M572 572L460 460" stroke="#cfc4ae" stroke-width="2"/><rect x="136" y="136" width="328" height="328" fill="#fcfbf8"/><rect x="136" y="136" width="328" height="328" fill="url(#trama)"/><rect x="136" y="136" width="328" height="328" fill="none" stroke="#cfc4ae" stroke-width="4" stroke-dasharray="6 5"/>`;
  } else {
    s = `<g filter="url(#sombra)"><rect x="30" y="30" width="540" height="540" fill="#fdfdfc"/></g><rect x="30" y="30" width="540" height="540" fill="url(#trama)"/><g fill="none" stroke="#c9ccd4">${[64, 72, 80, 88].map((k) => `<rect x="${k}" y="${k}" width="${600 - 2 * k}" height="${600 - 2 * k}"/>`).join('')}</g>`;
  }
  const oblicuo = d.op.posicion === 'En la esquina, en oblicuo';
  const frase = d.modelo.fija ?? d.textos.frase;
  const breve = frase.length < 14;
  const { campos } = d.modelo;
  const [aFrase, hFrase] = oblicuo ? (breve ? [42, 50] : [32, 37]) : breve ? [46, 62] : [36, 46];
  // Hacia la esquina hay menos tela: las líneas se van acortando.
  const bloques = partir(frase, oblicuo ? [36, 21, 16, 14] : encaje ? 22 : 26).map((t) => ({ t, a: aFrase, h: hFrase }));
  if (d.modelo.flores) bloques.push({ flores: 1, h: oblicuo ? 46 : 58 });
  if (campos.includes('inicial')) bloques.push({ t: d.textos.inicial, a: oblicuo ? 70 : 92, h: oblicuo ? 76 : 104 });
  if (campos.includes('nombre') && d.textos.nombre) bloques.push({ t: d.textos.nombre, a: oblicuo ? 36 : 40, h: oblicuo ? 42 : 56 });
  if (campos.includes('fecha') && d.textos.fecha) bloques.push({ t: d.textos.fecha, a: oblicuo ? 25 : 28, h: oblicuo ? 34 : 40 });
  if (d.modelo.cruz) bloques.push({ cruz: 1, h: oblicuo ? 62 : 76 });
  const alto = bloques.reduce((t, b) => t + b.h, 0);
  const pintarBloque = (b, x, y, e, ancho) => b.flores ? ramillete(x, y, 1.15 * e, d.c.flores)
    : b.cruz ? `<g transform="translate(${x} ${y}) scale(${0.56 * e})">${cruz(0, -20)}</g>` : texto(b.t, x, y, b.a * e, d, ancho);

  if (oblicuo) {
    // Se borda girado 45°, centrado en la diagonal, sin invadir nunca el marco interior.
    const [esquina, fondo] = encaje ? [456, 222] : [504, 318];
    const orden = [...bloques].reverse();
    /** Coloca las líneas desde la esquina del marco; cada una necesita tanta distancia como la mitad de su ancho. */
    const colocar = (e) => {
      let v = d.modelo.cruz ? 10 : 16;
      let subir = 0;
      const filas = orden.map((b) => {
        const centro = v + (b.h * e) / 2;
        const m = b.t ? medir(b.t, b.a * e, d.letra) : { ancho: (b.flores ? 104 : 36) * e, abajo: (b.h * e) / 2 };
        subir = Math.max(subir, m.ancho / 2 - (centro - m.abajo) + 4);
        v += b.h * e;
        return { b, centro };
      });
      return { filas, subir, tope: v + subir };
    };
    let e = encaje ? 0.8 : 1;
    let plan = colocar(e);
    while (plan.tope > fondo && e > 0.25) { e -= 0.03; plan = colocar(e); }
    s += `<g transform="translate(${esquina} ${esquina}) rotate(-45)">${plan.filas.map(({ b, centro }) => pintarBloque(b, 0, -(centro + plan.subir), e, 9999)).join('')}</g>`;
  } else {
    const e = Math.min(1, (encaje ? 300 : 410) / alto);
    let y = 300 - (alto * e) / 2;
    for (const b of bloques) { s += pintarBloque(b, 300, y + (b.h * e) / 2, e, encaje ? 292 : 400); y += b.h * e; }
  }
  return svg(600, 600, s);
}

const DIBUJOS = { cinta, virgen, alianzas, panuelo };

function encajar(raiz) {
  for (const t of raiz.querySelectorAll('text')) {
    const l = t.getComputedTextLength();
    if (l > Number(t.dataset.max)) t.setAttribute('font-size', (Number(t.getAttribute('font-size')) * Number(t.dataset.max)) / l);
  }
}

// ---------- Formulario ----------
const f = $('opciones');
let datos;
let pieza;
const elegidos = new Set(); // colores que la clienta ya ha escogido
/** Color de partida de cada modelo: su posición en la paleta. */
const deSerie = (k, m) => (k === 'motivo' && m.patron === 'flores') || (k === 'flores' && m.virgen === 'nina') ? 5 : k === 'manto' && m.virgen === 'nino' ? HILOS.length : PALETAS[k].inicial;

const modeloDe = (p) => p.modelos.find((m) => m.id === f.elements.modelo?.value) ?? p.modelos[0];
const enFecha = (v) => v.split('-').reverse().join('.');

function radio(nombre, valor, contenido, marcada, clase = '') {
  const l = crear('label', { className: clase });
  l.append(crear('input', { type: 'radio', name: nombre, value: valor, checked: marcada }), ...contenido);
  return l;
}
function grupo(titulo, clase, hijos, id = '') {
  const g = crear('fieldset', { id });
  const d = crear('div', { className: clase });
  d.append(...hijos);
  g.append(crear('legend', { textContent: titulo }), d);
  return g;
}

function paleta(clave) {
  const p = PALETAS[clave];
  const hijos = p.valores.map(([c, n], i) => {
    const l = radio(`color-${clave}`, `${n}|${c}`, [], i === p.inicial);
    l.style.setProperty('--c', c);
    l.title = n;
    l.firstChild.setAttribute('aria-label', n);
    return l;
  });
  if (p.libre) {
    const s = crear('input', { type: 'color', value: '#8a9a5b' });
    s.setAttribute('aria-label', `${p.titulo}: elegir otro`);
    const l = radio(`color-${clave}`, 'otro', [s, 'Otro color'], false, 'otro');
    s.addEventListener('input', () => { l.firstChild.checked = true; elegidos.add(clave); pintar(); });
    hijos.push(l);
  }
  hijos.push(crear('p', { className: 'nombre', id: `nombre-${clave}` }));
  return grupo(p.titulo, 'colores', hijos, `g-${clave}`);
}
function color(clave) {
  const v = f.elements[`color-${clave}`].value;
  if (v !== 'otro') { const [n, c] = v.split('|'); return [c, n]; }
  const c = f.querySelector(`#g-${clave} [type="color"]`).value;
  return [c, `Otro (${c})`];
}

function montar() {
  const precio = (m) => crear('b', { textContent: `${m.desde ? 'Desde ' : ''}${euros(m.precio)}` });
  const partes = [grupo('Modelo', 'lista', pieza.modelos.map((m, i) => radio('modelo', m.id, [crear('span', { textContent: m.nombre }), precio(m)], i === 0)))];
  for (const o of pieza.opciones ?? []) partes.push(grupo(o.titulo, 'lista', o.valores.map((v, i) => radio(`op-${o.id}`, v.nombre, [crear('span', { textContent: v.nombre }), ...(v.precio ? [crear('b', { textContent: `+ ${euros(v.precio)}` })] : [])], i === 0))));

  const usados = [...new Set(pieza.modelos.flatMap((m) => m.campos))];
  const caja = crear('fieldset', { className: 'datos', id: 'g-textos' });
  caja.append(crear('legend', { textContent: 'Texto' }));
  for (const c of Object.keys(CAMPOS).filter((k) => usados.includes(k))) {
    const largo = c === 'frase' || c === 'idea';
    const l = crear('label', { id: `campo-${c}`, className: largo ? 'ancho' : '' });
    const e = largo ? crear('textarea', { name: c, rows: c === 'idea' ? 4 : 2, maxLength: c === 'idea' ? 600 : 160 }) : crear('input', { name: c, type: c === 'fecha' ? 'date' : 'text', maxLength: c === 'inicial' ? 2 : 45, autocomplete: 'off' });
    if (c !== 'fecha') e.placeholder = c === 'idea' ? 'Colores, flores, símbolos, referencias…' : `Por ejemplo, ${CAMPOS[c][1]}`;
    l.append(crear('span'), e);
    caja.append(l);
  }
  caja.append(crear('p', { id: 'aviso-frase', className: 'nota ancho' }));
  partes.push(caja, grupo('Tipo de letra', 'tarjetas letras', pieza.letras.map((l, i) => { const s = crear('span', { textContent: `Letra ${i + 1}` }); s.style.fontFamily = `L-${l}`; return radio('letra', l, [s], i === 0); }), 'g-letra'));
  partes.push(...pieza.colores.map(paleta));
  const u = crear('label', { textContent: 'Unidades ' });
  u.append(crear('input', { name: 'unidades', type: 'number', min: 1, value: 1, step: 1, inputMode: 'numeric' }));
  const cantidad = crear('fieldset', { className: 'datos' });
  cantidad.append(crear('legend', { textContent: 'Cantidad' }), u);
  partes.push(cantidad);
  $('campos').replaceChildren(...partes);
}

/** Todo lo que hace falta para dibujar y para el resumen. */
function leer(p, conFormulario = true) {
  const m = conFormulario ? modeloDe(p) : p.modelos[0];
  const escrito = {};
  const textos = {};
  for (const c of m.campos) {
    const v = conFormulario ? f.elements[c].value.trim() : '';
    escrito[c] = v;
    const ejemplo = (m.opcionales ?? []).includes(c) ? '' : CAMPOS[c][1];
    textos[c] = c === 'fecha' ? ((v || ejemplo) && enFecha(v || ejemplo)) : v || ejemplo;
  }
  const c = {};
  const nombres = {};
  for (const k of p.colores) [c[k], nombres[k]] = conFormulario ? color(k) : PALETAS[k].valores[deSerie(k, m)];
  const op = Object.fromEntries((p.opciones ?? []).map((o) => [o.id, conFormulario ? f.elements[`op-${o.id}`].value : o.valores[0].nombre]));
  const lineas = ['frase', 'nombre', 'iniciales', 'fecha'].filter((k) => textos[k]).map((k) => textos[k].replace(/\s+/g, ' '));
  return { pieza: p, modelo: m, letra: conFormulario ? f.elements.letra.value : p.letras[0], escrito, textos, lineas, c, nombres, op };
}

function pintar() {
  const m = modeloDe(pieza);
  // Cada modelo empieza con sus colores habituales, salvo los que ya se hayan elegido.
  for (const k of pieza.colores) if (!elegidos.has(k)) f.elements[`color-${k}`][deSerie(k, m)].checked = true;
  for (const k of Object.keys(CAMPOS)) {
    const l = $(`campo-${k}`);
    if (!l) continue;
    l.hidden = !m.campos.includes(k);
    l.firstChild.textContent = CAMPOS[k][0] + ((m.opcionales ?? []).includes(k) ? ' (opcional)' : '');
  }
  const conTexto = m.campos.some((k) => k !== 'idea') || Boolean(m.fija);
  $('g-textos').hidden = !m.campos.length;
  $('g-letra').hidden = !conTexto;
  if ($('g-texto')) $('g-texto').hidden = !conTexto;
  if (pieza.dibujo === 'panuelo' && $('g-flores')) $('g-flores').hidden = !m.flores;

  if ($('g-padrenuestro')) $('g-padrenuestro').hidden = !llevaRosario(pieza, m);

  const d = leer(pieza);
  for (const k of pieza.colores) $(`nombre-${k}`).textContent = d.nombres[k];
  document.querySelector('.muestra').classList.toggle('con-detalle', pieza.dibujo === 'cinta');
  $('lienzo').innerHTML = DIBUJOS[pieza.dibujo](d);
  $('ampliacion').innerHTML = ampliada(d);
  encajar($('lienzo'));
  encajar($('ampliacion'));
  repartir($('lienzo'));

  const frase = d.escrito.frase ?? '';
  const larga = m.maximo && frase.length > m.maximo * 1.25; // el máximo es orientativo: se deja margen
  $('aviso-frase').textContent = !m.campos.includes('frase') ? '' : larga ? `Tu frase tiene ${frase.length} caracteres y es algo larga: el precio puede variar.` : `Lo habitual son unos ${m.maximo} caracteres.`;

  const n = Number(f.elements.unidades.value);
  const valida = Number.isInteger(n) && n >= 1;
  const extras = (pieza.opciones ?? []).map((o) => o.valores.find((v) => v.nombre === d.op[o.id])).filter((v) => v.precio);
  const unidad = m.precio + extras.reduce((a, v) => a + v.precio, 0);
  const desde = m.desde || larga;
  const total = `${desde ? 'desde ' : ''}${euros(n * unidad + pieza.envio)}`;
  $('total').replaceChildren(...(valida ? [`${n} × ${euros(unidad)} + ${euros(pieza.envio)} de envío a España = `, crear('b', { textContent: total })] : ['Indica al menos 1 unidad.']));
  $('condiciones').textContent = m.nota ?? '';
  $('condiciones').hidden = !m.nota;

  const faltan = m.campos.filter((k) => k !== 'idea' && !(m.opcionales ?? []).includes(k) && !d.escrito[k]).map((k) => CAMPOS[k][0].toLowerCase());
  $('falta').hidden = !faltan.length;
  $('falta').textContent = `Te falta por escribir: ${new Intl.ListFormat('es').format(faltan)}. En la vista previa se ven datos inventados.`;
  $('copiar').disabled = !valida;
  $('copiar').textContent = 'Copiar pedido';

  const visible = (k) => !$(`g-${k}`)?.hidden;
  $('resumen').value = [
    `Hola, me gustaría encargar: ${pieza.titulo}`, '',
    `Modelo: ${m.nombre}`,
    ...(pieza.opciones ?? []).map((o) => `${o.titulo}: ${d.op[o.id]}`),
    ...(m.fija ? [`Frase: ${m.fija.replace(/\n/g, ' / ')}`] : []),
    ...m.campos.map((k) => `${k === 'idea' ? 'Mi idea' : CAMPOS[k][0]}: ${(k === 'fecha' && d.escrito[k] ? d.escrito[k].split('-').reverse().join('/') : d.escrito[k]) || ((m.opcionales ?? []).includes(k) || k === 'idea' ? 'no' : 'por confirmar')}`),
    ...(conTexto ? [`Letra: ${pieza.letras.indexOf(d.letra) + 1}`] : []),
    ...pieza.colores.filter(visible).map((k) => `${PALETAS[k].titulo}: ${d.nombres[k]}`), '',
    `Unidades: ${valida ? n : 'por confirmar'}`,
    ...(valida ? [`Total: ${total}, con envío a España`] : []),
  ].join('\n');
}

function indice() {
  document.title = 'Diseña tu pieza';
  $('titulo').textContent = 'Diseña tu pieza';
  $('descripcion').textContent = 'Elige qué te gustaría encargar.';
  const minimo = (p) => Math.min(...p.modelos.map((m) => m.precio));
  $('piezas-disenables').replaceChildren(...datos.configuradores.map((p) => {
    const li = crear('li');
    const a = crear('a', { href: `#${p.id}`, innerHTML: DIBUJOS[p.dibujo](leer(p, false)) });
    a.append(crear('strong', { textContent: p.titulo }), crear('span', { textContent: `Desde ${euros(minimo(p))}` }));
    li.append(a);
    return li;
  }), ...(datos.recordatorios ? [(() => {
    const li = crear('li');
    const a = crear('a', { href: 'recordatorios.html' });
    a.append(crear('img', { src: window.FOTOS?.['formato-2'] ?? 'recordatorios/formato-2.webp', alt: '' }), crear('strong', { textContent: 'Recordatorio' }), crear('span', { textContent: `Desde ${euros(datos.recordatorios)} por unidad` }));
    li.append(a);
    return li;
  })()] : []));
  encajar($('piezas-disenables'));
  $('piezas-disenables').querySelectorAll('a').forEach(repartir);
}

function abrir() {
  pieza = datos.configuradores.find((p) => p.id === location.hash.slice(1));
  $('indice').hidden = Boolean(pieza);
  $('taller').hidden = !pieza;
  // Los dibujos comparten tramas y sombras: no puede quedar uno oculto delante de otro.
  $('piezas-disenables').replaceChildren();
  $('lienzo').replaceChildren();
  if (!pieza) return indice();
  document.title = pieza.boton;
  $('titulo').textContent = pieza.boton;
  $('descripcion').textContent = pieza.descripcion;
  elegidos.clear();
  montar();
  pintar();
  scrollTo(0, 0);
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
f.addEventListener('input', (e) => { const k = pieza.colores.find((x) => e.target.closest(`#g-${x}`)); if (k) elegidos.add(k); pintar(); });
f.addEventListener('submit', (e) => e.preventDefault());
$('otra').addEventListener('click', (e) => { e.preventDefault(); location.hash = ''; });
addEventListener('hashchange', abrir);

datos = window.CONFIGURADORES ?? await fetch('configuradores.json', { cache: 'no-cache' }).then((r) => r.json());
abrir();
const repintar = () => (pieza ? pintar() : indice());
document.fonts.addEventListener('loadingdone', repintar);
document.fonts.ready.then(repintar);
