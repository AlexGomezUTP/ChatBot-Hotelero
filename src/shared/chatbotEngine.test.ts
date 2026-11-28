import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuote,
  calculateRoomAvailability,
  datesOverlap,
  detectarIntencion,
  generarRespuestaDetallada,
  normalizar,
  parseDateRange,
} from './chatbotEngine';
import { SEED_RESERVATIONS } from './hotelConfig';

test('RNF02 normalizar elimina tildes, espacios extra y pasa a minúsculas', () => {
  assert.equal(normalizar('  ¿Cuál es la   HABITACIÓN? '), '¿cual es la habitacion?');
  assert.equal(normalizar('Alimentación   y   Desayuno'), 'alimentacion y desayuno');
  assert.equal(normalizar(null), '');
});

test('Pruebas base del notebook (Cell 9): intenciones principales HU01-HU05 y RF01-RF05', () => {
  const casos: Array<[string, string]> = [
    ['¿Cuál es el horario de check-in?', 'horarios'],
    ['Quiero saber si tienen desayuno', 'alimentacion'],
    ['¿Qué habitaciones tienen?', 'habitaciones'],
    ['¿Hay disponibilidad para mi reserva?', 'disponibilidad'],
    ['salir', 'salir'],
    ['xyz123', 'generica'],
  ];

  for (const [mensaje, esperado] of casos) {
    assert.equal(detectarIntencion(mensaje), esperado);
  }
});

test('HU03 salir detecta variaciones con tildes o puntuación y marca finalizar=true', () => {
  assert.equal(detectarIntencion('¡Adiós!'), 'salir');
  const res = generarRespuestaDetallada('salir', SEED_RESERVATIONS);
  assert.equal(res.finalizar, true);
  assert.equal(res.intencion, 'salir');
});

test('HU04 parseDateRange valida fechas DD/MM/AAAA y rechaza fechas inválidas o invertidas', () => {
  const ok = parseDateRange('Quiero consultar del 20/12/2026 al 23/12/2026');
  assert.ok(ok?.valid);
  assert.equal(ok?.checkIn, '2026-12-20');
  assert.equal(ok?.checkOut, '2026-12-23');
  assert.equal(ok?.nights, 3);

  const febInvalid = parseDateRange('31/02/2026 al 02/03/2026');
  assert.equal(febInvalid?.valid, false);

  const reversed = parseDateRange('25/12/2026 al 20/12/2026');
  assert.equal(reversed?.valid, false);
});

test('Prevención de reservas superpuestas permite check-in el mismo día de check-out y bloquea solapamientos', () => {
  // Seed reservation 1 ocupa la única Habitación Familiar del 2026-11-25 al 2026-11-27
  assert.equal(datesOverlap('2026-11-25', '2026-11-27', '2026-11-26', '2026-11-28'), true);
  assert.equal(datesOverlap('2026-11-25', '2026-11-27', '2026-11-27', '2026-11-29'), false);

  const defaultAvail = calculateRoomAvailability('2026-11-25', '2026-11-27', SEED_RESERVATIONS);
  const familiarDefault = defaultAvail.find((r) => r.roomKey === 'familiar');
  const dobleDefault = defaultAvail.find((r) => r.roomKey === 'doble');
  assert.equal(familiarDefault?.isAvailable, false);
  assert.equal(dobleDefault?.isAvailable, true);

  const decAvail = calculateRoomAvailability('2026-12-20', '2026-12-23', SEED_RESERVATIONS);
  assert.equal(decAvail.every((r) => r.isAvailable), true);
});

test('calculateQuote calcula alojamiento y planes de alimentación correctamente', () => {
  const solo = calculateQuote('doble', 3, 2, 'solo_alojamiento');
  assert.equal(solo.lodgingTotal, 660000);
  assert.equal(solo.mealsTotal, 0);
  assert.equal(solo.grandTotal, 660000);

  const conDesayuno = calculateQuote('doble', 3, 2, 'desayuno_incluido');
  assert.equal(conDesayuno.mealsTotal, 168000);
  assert.equal(conDesayuno.grandTotal, 828000);
});
