import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REVISAR, clasificarTexto, clasificarVision, extraerPrecio, huella, resolver } from '../src/clasificar.mjs';
import { limpiarTexto } from '../src/construir.mjs';

const config = JSON.parse(readFileSync('config.json', 'utf8'));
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
test('recordatorio con virgencita = recordatorio', () => {
  assert.deepEqual(texto('Recordatorios de bautizo con virgencita'), ['Recordatorios']);
});
test('foto de conjunto y combinaciones reales', () => {
  assert.deepEqual(texto('Rosarios, cintas de ramo, pañuelos y virgencitas'), ['Virgencitas', 'Rosarios', 'Cintas de ramo', 'Pañuelos']);
  assert.deepEqual(texto('Conjunto de pañuelo y rosario de bautizo'), ['Rosarios', 'Pañuelos']);
});
test('hashtags solo si no son un bloque repetido', () => {
  assert.deepEqual(texto('Para Paloma 💜 #virgencita'), ['Virgencitas']);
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
test('precio', () => {
  assert.equal(extraerPrecio('Precio: 25 €'), '25 €');
  assert.equal(extraerPrecio('12,50€'), '12,50 €');
  assert.equal(extraerPrecio('Pequeño 20 €, grande 30 euros'), 'Desde 20 €');
  assert.equal(extraerPrecio('Boda 22.05.2027'), '');
});
test('tu columna manda y los recordatorios esperan tu permiso', () => {
  const f = { categorias: '', categoria_auto: 'Rosarios', visible: '', precio: '', precio_auto: '20 €', estado: 'activa' };
  assert.deepEqual(resolver(f, config), { categorias: ['Rosarios'], publicar: true, precio: '20 €' });
  assert.deepEqual(resolver({ ...f, categorias: 'cintas de ramo, panuelos' }, config).categorias, ['Cintas de ramo', 'Pañuelos']);
  assert.equal(resolver({ ...f, visible: 'no' }, config).publicar, false);
  assert.equal(resolver({ ...f, estado: 'borrada' }, config).publicar, false);
  assert.equal(resolver({ ...f, categoria_auto: REVISAR }, config).publicar, false);
  assert.equal(resolver({ ...f, categoria_auto: 'Recordatorios' }, config).publicar, false);
  assert.equal(resolver({ ...f, categoria_auto: 'Recordatorios', visible: 'sí' }, config).publicar, true);
});
test('huella y texto limpio', () => {
  assert.notEqual(huella({ texto: 'a' }, config), huella({ texto: 'b' }, config));
  assert.deepEqual(limpiarTexto('Pañuelo de María\nBordado\n\n#a #ñandú'), { texto: 'Pañuelo de María\nBordado', titulo: 'Pañuelo de María' });
});
