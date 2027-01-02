import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FUERA, REVISAR, clasificarPrevio, clasificarTexto, clasificarVision, etiquetar, extraerPrecio, huella, resolver } from '../src/clasificar.mjs';
import { limpiarTexto } from '../src/construir.mjs';

const config = JSON.parse(readFileSync('config.json', 'utf8'));
const oculto = { ...config, ocultarHastaRevisar: ['Recordatorios'] }; // la opción sigue disponible
const texto = (t) => clasificarTexto(t, config.categorias)?.categorias ?? null;

test('cada pieza por su nombre, con o sin tildes', () => {
  assert.deepEqual(texto('Pañuelo de bautizo para Constanza'), ['Pañuelos']);
  assert.deepEqual(texto('PAÑUELITO bordado'), ['Pañuelos']);
  assert.deepEqual(texto('Virgencita para Lucía'), ['Virgencitas']);
  assert.deepEqual(texto('Rosario bordado para la vela de João'), ['Rosarios']);
  assert.deepEqual(texto('Cinta de ramo para M & D'), ['Cintas de ramo']);
});
test('rosario largo de boda = solo cinta de ramo', () => {
  assert.deepEqual(texto('Cinta de ramo con rosario bordado, frase y fecha'), ['Cintas de ramo']);
  assert.deepEqual(texto('Rosario bordado para la boda de R y J.A'), ['Cintas de ramo']);
  assert.deepEqual(texto('Rosario para Araceli #cintaderamo'), ['Cintas de ramo']);
  assert.deepEqual(texto('Rosario para el ramo de novia'), ['Cintas de ramo']);
});
test('rosario de bautizo sigue siendo rosario aunque los hashtags hablen de bodas', () => {
  assert.deepEqual(texto('Rosario de bautizo para Araceli #boda #novia'), ['Rosarios']);
});
test('rosarios para testigos y hashtag #virgencita', () => {
  assert.deepEqual(texto('Rosarios personalizados para los testigos de la boda'), ['Rosarios']);
  assert.equal(texto('Feliz sábado #virgencita'), null);
});
test('recordatorio con virgencita = recordatorio', () => {
  assert.deepEqual(texto('Recordatorios de bautizo con virgencita'), ['Recordatorios']);
});
test('nombrar al niño Jesús no convierte la pieza en virgencita', () => {
  assert.equal(texto('Jesusito de mi vida, eres niño como yo 🤎 niño Jesús #navidad #niño #bautizo'), null);
  assert.deepEqual(texto('Rosario con el niño Jesús para su bautizo'), ['Rosarios']);
});
test('un Niño Jesús es un encargo especial, nunca una virgencita', () => {
  const virgencitas = config.categorias.find((c) => c.nombre === 'Virgencitas');
  assert.ok(Object.keys(virgencitas.etiquetas).every((e) => e.startsWith('Virgen')));
  const f = { id: '1', categorias: '', texto: 'Bastidor con niño Jesús con oración #virgenbordada #niñojesus' };
  assert.deepEqual(texto(f.texto), ['Encargos especiales']);
  assert.deepEqual(etiquetar(f, ['Encargos especiales'], config), ['Niño Jesús']);
  assert.deepEqual(texto('Virgen con niño Jesús en bastidor'), ['Virgencitas']);
  const foto = { Virgencitas: 0.9, otros: 0.1 };
  assert.deepEqual(clasificarVision(foto, 'Divino Niño, escucha nuestras plegarias', 0.6).categorias, [REVISAR]);
  assert.deepEqual(clasificarVision(foto, 'Virgen María con el Niño Jesús', 0.6).categorias, ['Virgencitas']);
  const [inicial, tipos] = ['clasificacion-inicial.json', 'etiquetas-iniciales.json'].map((a) => JSON.parse(readFileSync(a, 'utf8')));
  for (const [id, e] of Object.entries(tipos)) if (e.includes('Niño Jesús')) assert.equal(inicial[id], 'Encargos especiales', id);
});
test('foto de conjunto y combinaciones reales', () => {
  assert.deepEqual(texto('Rosarios, cintas de ramo, pañuelos y virgencitas'), ['Virgencitas', 'Rosarios', 'Cintas de ramo', 'Pañuelos']);
  assert.deepEqual(texto('Conjunto de pañuelo y rosario de bautizo'), ['Rosarios', 'Pañuelos']);
});
test('hashtags solo si no son un bloque repetido', () => {
  assert.deepEqual(texto('Para Paloma 💜 #rosario'), ['Rosarios']);
  assert.equal(texto('Feliz domingo #rosario #pañuelo #virgencita #recordatorio'), null);
  assert.equal(texto('Buenos días'), null);
});
test('visión: la cinta dudosa va a revisar y la ocasión la resuelve', () => {
  const cinta = { Rosarios: 0.5, 'Cintas de ramo': 0.4, otros: 0.1 };
  assert.deepEqual(clasificarVision(cinta, '', 0.6).categorias, [REVISAR]);
  assert.deepEqual(clasificarVision(cinta, 'Su bautizo', 0.6).categorias, ['Rosarios']);
  assert.deepEqual(clasificarVision(cinta, 'Su boda', 0.6).categorias, ['Cintas de ramo']);
  assert.deepEqual(clasificarVision({ Pañuelos: 0.8, otros: 0.2 }, '', 0.6).categorias, ['Pañuelos']);
  assert.deepEqual(clasificarVision({ Pañuelos: 0.5, Recordatorios: 0.3, otros: 0.2 }, '', 0.6).categorias, [REVISAR]);
  assert.deepEqual(clasificarVision({ otros: 0.9, Pañuelos: 0.1 }, '', 0.6).categorias, [REVISAR]);
});
test('fotos ajenas fuera y clasificación revisada primero', () => {
  assert.deepEqual(clasificarPrevio({ id: '1', texto: 'Foto inspiración Pinterest' }, config).categorias, [FUERA]);
  assert.deepEqual(clasificarPrevio({ id: '1', texto: 'Foto de Pinterest' }, config, { 1: 'Rosarios, Pañuelos' }).categorias, ['Rosarios', 'Pañuelos']);
  assert.equal(clasificarPrevio({ id: '1', texto: 'Rosario' }, config), null);
  const f = { categorias: '', categoria_auto: FUERA, visible: '', estado: 'activa' };
  assert.equal(resolver(f, config).publicar, false);
  assert.equal(resolver({ ...f, categorias: 'Rosarios' }, config).publicar, true);
});
test('la clasificación revisada solo usa categorías que existen', () => {
  const nombres = new Set([FUERA, ...config.categorias.map((c) => c.nombre)]);
  const inicial = JSON.parse(readFileSync('clasificacion-inicial.json', 'utf8'));
  for (const v of Object.values(inicial)) for (const c of v.split(', ')) assert.ok(nombres.has(c), c);
});
test('etiquetas: las tuyas, las revisadas y las del texto', () => {
  const f = { id: '1', categorias: '', texto: 'Virgen de la Esperanza con corona de margaritas #virgenniña' };
  assert.deepEqual(etiquetar(f, ['Virgencitas'], config), ['Virgen de la Esperanza']);
  assert.deepEqual(etiquetar(f, ['Virgencitas'], config, { 1: 'Virgen con niño' }), ['Virgen con niño']);
  assert.deepEqual(etiquetar({ ...f, categorias: 'Virgencitas, virgen nina' }, ['Virgencitas'], config, { 1: 'Virgen con niño' }), ['Virgen Niña']);
  assert.deepEqual(resolver({ ...f, categorias: 'Virgen Niña', categoria_auto: 'Virgencitas', visible: '' }, config).categorias, ['Virgencitas']);
  const todas = new Set(config.categorias.flatMap((c) => Object.keys(c.etiquetas ?? {})));
  for (const v of Object.values(JSON.parse(readFileSync('etiquetas-iniciales.json', 'utf8')))) for (const e of v.split(', ')) assert.ok(todas.has(e), e);
});
test('precio', () => {
  assert.equal(extraerPrecio('Precio: 25 €'), '25 €');
  assert.equal(extraerPrecio('12,50€'), '12,50 €');
  assert.equal(extraerPrecio('Pequeño 20 €, grande 30 euros'), 'Desde 20 €');
  assert.equal(extraerPrecio('Boda 22.05.2027'), '');
});
test('tu columna manda y se puede exigir tu permiso en una categoría', () => {
  const f = { categorias: '', categoria_auto: 'Rosarios', visible: '', precio: '', precio_auto: '20 €', estado: 'activa' };
  assert.deepEqual(resolver(f, config), { categorias: ['Rosarios'], publicar: true, precio: '20 €' });
  assert.deepEqual(resolver({ ...f, categorias: 'cintas de ramo, panuelos' }, config).categorias, ['Cintas de ramo', 'Pañuelos']);
  assert.equal(resolver({ ...f, visible: 'no' }, config).publicar, false);
  assert.equal(resolver({ ...f, estado: 'borrada' }, config).publicar, false);
  assert.equal(resolver({ ...f, categoria_auto: REVISAR }, config).publicar, false);
  assert.equal(resolver({ ...f, categoria_auto: 'Recordatorios' }, oculto).publicar, false);
  assert.equal(resolver({ ...f, categoria_auto: 'Recordatorios', visible: 'sí' }, oculto).publicar, true);
});
test('con el permiso activado, lo ya revisado se publica y lo nuevo espera', () => {
  const f = { id: '1', categorias: '', categoria_auto: 'Recordatorios', visible: '', estado: 'activa' };
  assert.equal(resolver(f, oculto, { 1: 'Recordatorios' }).publicar, true);
  assert.equal(resolver(f, oculto, { 2: 'Recordatorios' }).publicar, false);
  assert.equal(resolver({ ...f, visible: 'no' }, oculto, { 1: 'Recordatorios' }).publicar, false);
});
test('los recordatorios nuevos se publican sin esperar', () => {
  assert.equal(resolver({ id: '9', categorias: '', categoria_auto: 'Recordatorios', visible: '', estado: 'activa' }, config).publicar, true);
});
test('huella y texto limpio', () => {
  assert.notEqual(huella({ texto: 'a' }, config), huella({ texto: 'b' }, config));
  assert.deepEqual(limpiarTexto('Pañuelo de María\nBordado\n\n#a #ñandú'), { texto: 'Pañuelo de María\nBordado', titulo: 'Pañuelo de María' });
});
test('configuradores: precios, campos y categorías válidos', () => {
  const { configuradores } = JSON.parse(readFileSync('configuradores.json', 'utf8'));
  const categorias = new Map(config.categorias.map((c) => [c.nombre, Object.keys(c.etiquetas ?? {})]));
  const campos = ['frase', 'nombre', 'novios', 'iniciales', 'inicial', 'fecha', 'idea'];
  for (const c of configuradores) {
    assert.ok(categorias.has(c.categoria), c.id);
    if (c.etiqueta) assert.ok(categorias.get(c.categoria).includes(c.etiqueta), c.id);
    assert.ok(c.envio > 0 && c.letras.length && c.modelos.length, c.id);
    for (const m of c.modelos) {
      assert.ok(m.precio > 0, m.id);
      assert.ok(m.campos.every((x) => campos.includes(x)), m.id);
      if (m.campos.includes('frase')) assert.ok(m.maximo > 0, m.id);
    }
  }
});
