import {
  HABITACIONES,
  HOTEL,
  MealPlanKey,
  PLANES_ALIMENTACION,
  Reservation,
  RoomKey,
} from './hotelConfig';

export type Intencion =
  | 'salir'
  | 'disponibilidad'
  | 'habitaciones'
  | 'alimentacion'
  | 'horarios'
  | 'reservar'
  | 'generica';

export interface ParsedDateRange {
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  valid: boolean;
  error?: string;
}

export interface RoomAvailabilityItem {
  roomKey: RoomKey;
  nombre: string;
  capacidad: number;
  precioNoche: number;
  servicios: string[];
  totalUnits: number;
  occupiedUnits: number;
  availableUnits: number;
  isAvailable: boolean;
  imagen: string;
}

export interface QuoteBreakdown {
  roomKey: RoomKey;
  roomName: string;
  nights: number;
  guests: number;
  mealPlan: MealPlanKey;
  mealPlanName: string;
  lodgingTotal: number;
  mealsTotal: number;
  grandTotal: number;
}

export interface ChatStructuredCard {
  type: 'horarios' | 'alimentacion' | 'habitaciones' | 'disponibilidad' | 'cotizacion';
  checkIn?: string;
  checkOut?: string;
  nights?: number;
  availability?: RoomAvailabilityItem[];
  quote?: QuoteBreakdown;
}

export interface BotEngineResponse {
  intencion: Intencion;
  texto: string;
  finalizar: boolean;
  card?: ChatStructuredCard;
  detectedDates?: ParsedDateRange;
  detectedRoom?: RoomKey;
}

/**
 * RNF02: Normaliza una entrada eliminando espacios redundantes,
 * convirtiendo a minúsculas y removiendo tildes/diacríticos mediante NFD.
 */
export function normalizar(texto: unknown): string {
  if (typeof texto !== 'string') {
    return '';
  }
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function stripTrailingPunctuation(texto: string): string {
  return texto.replace(/[¿?¡!.,;:]+/g, '').trim();
}

export function formatCop(amount: number): string {
  return `$${amount.toLocaleString('es-CO')} COP`;
}

export function formatDisplayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function toValidIsoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function diffDaysIso(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

/**
 * Extrae y valida un rango de fechas en formato DD/MM/AAAA o AAAA-MM-DD.
 * Ejemplo soportado: "20/10/2026 al 22/10/2026", "2026-12-20 a 2026-12-23".
 */
export function parseDateRange(texto: string): ParsedDateRange | null {
  const dmyMatches = [...texto.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g)];
  const isoMatches = [...texto.matchAll(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g)];

  let firstIso: string | null = null;
  let secondIso: string | null = null;

  if (dmyMatches.length >= 2) {
    const [, d1, m1, y1] = dmyMatches[0];
    const [, d2, m2, y2] = dmyMatches[1];
    firstIso = toValidIsoDate(Number(y1), Number(m1), Number(d1));
    secondIso = toValidIsoDate(Number(y2), Number(m2), Number(d2));
    if (!firstIso || !secondIso) {
      return {
        checkIn: '',
        checkOut: '',
        nights: 0,
        valid: false,
        error: 'Una de las fechas ingresadas no existe en el calendario. Verifica día y mes (DD/MM/AAAA).',
      };
    }
  } else if (isoMatches.length >= 2) {
    const [, y1, m1, d1] = isoMatches[0];
    const [, y2, m2, d2] = isoMatches[1];
    firstIso = toValidIsoDate(Number(y1), Number(m1), Number(d1));
    secondIso = toValidIsoDate(Number(y2), Number(m2), Number(d2));
    if (!firstIso || !secondIso) {
      return {
        checkIn: '',
        checkOut: '',
        nights: 0,
        valid: false,
        error: 'Una de las fechas ingresadas no es válida en el calendario.',
      };
    }
  } else if (dmyMatches.length === 1 || isoMatches.length === 1) {
    return {
      checkIn: '',
      checkOut: '',
      nights: 0,
      valid: false,
      error: 'Indica tanto la fecha de entrada como la de salida (por ejemplo: 20/12/2026 al 23/12/2026).',
    };
  } else {
    return null;
  }

  const nights = diffDaysIso(firstIso, secondIso);
  if (nights <= 0) {
    return {
      checkIn: firstIso,
      checkOut: secondIso,
      nights: 0,
      valid: false,
      error: 'La fecha de salida debe ser posterior a la fecha de entrada (mínimo 1 noche).',
    };
  }

  if (nights > 30) {
    return {
      checkIn: firstIso,
      checkOut: secondIso,
      nights,
      valid: false,
      error: 'Para estadías superiores a 30 noches contáctanos directamente en recepción.',
    };
  }

  return {
    checkIn: firstIso,
    checkOut: secondIso,
    nights,
    valid: true,
  };
}

export function extractRoomKey(texto: string): RoomKey | undefined {
  const norm = normalizar(texto);
  if (/\bfamiliar(es)?\b|\bfamilia\b/.test(norm)) return 'familiar';
  if (/\bdoble(s)?\b|\bpareja\b|\bking\b/.test(norm)) return 'doble';
  if (/\bindividual(es)?\b|\bsencilla\b|\bsolo\b/.test(norm)) return 'individual';
  return undefined;
}

export function extractGuests(texto: string): number | undefined {
  const norm = normalizar(texto);
  const match = /\b(\d+)\s*(persona|personas|huesped|huespedes|adulto|adultos)\b/.exec(norm);
  if (!match) return undefined;
  const num = Number(match[1]);
  return num >= 1 && num <= 10 ? num : undefined;
}

export function extractMealPlan(texto: string): MealPlanKey | undefined {
  const norm = normalizar(texto);
  if (norm.includes('media pension') || norm.includes('almuerzo') || norm.includes('cena')) {
    return 'media_pension';
  }
  if (norm.includes('con desayuno') || norm.includes('desayuno incluido')) {
    return 'desayuno_incluido';
  }
  if (norm.includes('solo alojamiento') || norm.includes('sin desayuno')) {
    return 'solo_alojamiento';
  }
  return undefined;
}

/**
 * Detecta si dos rangos [startA, endA) y [startB, endB) se superponen.
 * El check-out el mismo día del siguiente check-in NO se considera superposición.
 */
export function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  return startA < endB && endA > startB;
}

export function calculateRoomAvailability(
  checkIn: string,
  checkOut: string,
  reservations: Reservation[],
): RoomAvailabilityItem[] {
  const keys: RoomKey[] = ['individual', 'doble', 'familiar'];
  return keys.map((key) => {
    const room = HABITACIONES[key];
    const occupiedUnits = reservations.filter(
      (res) =>
        res.status === 'confirmada' &&
        res.roomKey === key &&
        datesOverlap(checkIn, checkOut, res.checkIn, res.checkOut),
    ).length;
    const availableUnits = Math.max(0, room.unidadesTotales - occupiedUnits);
    return {
      roomKey: key,
      nombre: room.nombre,
      capacidad: room.capacidad,
      precioNoche: room.precio,
      servicios: room.servicios,
      totalUnits: room.unidadesTotales,
      occupiedUnits,
      availableUnits,
      isAvailable: availableUnits > 0,
      imagen: room.imagen,
    };
  });
}

export function calculateQuote(
  roomKey: RoomKey,
  nights: number,
  guests: number,
  mealPlan: MealPlanKey = 'solo_alojamiento',
): QuoteBreakdown {
  const room = HABITACIONES[roomKey];
  const plan = PLANES_ALIMENTACION[mealPlan];
  const clampedGuests = Math.max(1, Math.min(guests, room.capacidad));
  const lodgingTotal = room.precio * nights;
  const mealsTotal = plan.precioPorPersonaNoche * clampedGuests * nights;
  return {
    roomKey,
    roomName: room.nombre,
    nights,
    guests: clampedGuests,
    mealPlan,
    mealPlanName: plan.nombre,
    lodgingTotal,
    mealsTotal,
    grandTotal: lodgingTotal + mealsTotal,
  };
}

/**
 * Detecta la intención principal mediante palabras/frases clave normalizadas.
 * Mantiene compatibilidad total con las pruebas del notebook (HU01-HU05, RF01-RF05).
 */
export function detectarIntencion(texto: string): Intencion {
  const norm = normalizar(texto);
  const cleanExitCheck = stripTrailingPunctuation(norm);

  if (
    ['salir', 'exit', 'terminar', 'cerrar', 'adios', 'chao', 'hasta luego'].includes(
      cleanExitCheck,
    )
  ) {
    return 'salir';
  }

  const parsedDates = parseDateRange(norm);
  if (parsedDates) {
    return 'disponibilidad';
  }

  if (
    [
      'disponibilidad',
      'habitaciones disponibles',
      'hay habitaciones',
      'reservar',
      'reserva',
      'cotizar',
      'cotizacion',
      'disponible',
      'fechas',
    ].some((p) => norm.includes(p))
  ) {
    return 'disponibilidad';
  }

  if (
    [
      'habitacion',
      'habitaciones',
      'servicios',
      'caracteristicas',
      'comodidades',
      'precio',
      'tarifa',
      'cuarto',
      'individual',
      'doble',
      'familiar',
    ].some((p) => norm.includes(p))
  ) {
    return 'habitaciones';
  }

  if (
    [
      'comida',
      'desayuno',
      'restaurante',
      'alimentacion',
      'almuerzo',
      'cena',
      'media pension',
      'menu',
    ].some((p) => norm.includes(p))
  ) {
    return 'alimentacion';
  }

  if (
    ['horario', 'hora', 'check in', 'check-in', 'check out', 'check-out', 'entrada', 'salida'].some(
      (p) => norm.includes(p),
    )
  ) {
    return 'horarios';
  }

  return 'generica';
}

export function generarRespuestaDetallada(
  mensaje: string,
  reservations: Reservation[],
  defaultDates: { checkIn: string; checkOut: string } = {
    checkIn: '2026-11-25',
    checkOut: '2026-11-27',
  },
): BotEngineResponse {
  const intencion = detectarIntencion(mensaje);
  const parsedDates = parseDateRange(mensaje);
  const detectedRoom = extractRoomKey(mensaje);
  const detectedGuests = extractGuests(mensaje);
  const detectedMealPlan = extractMealPlan(mensaje);

  if (intencion === 'salir') {
    return {
      intencion,
      texto:
        'Gracias por conversar con el asistente de Hotel Montaña Verde. Cerramos esta sesión; cuando quieras consultar fechas o retomar una reserva, puedes iniciar una nueva conversación.',
      finalizar: true,
    };
  }

  if (intencion === 'horarios') {
    return {
      intencion,
      finalizar: false,
      texto: `Horarios oficiales de ${HOTEL.nombre}: Check-in a las ${HOTEL.check_in}, Check-out a las ${HOTEL.check_out}, Desayuno de ${HOTEL.desayuno} y Restaurante de ${HOTEL.restaurante}.`,
      card: { type: 'horarios' },
    };
  }

  if (intencion === 'alimentacion') {
    return {
      intencion,
      finalizar: false,
      texto: `Nuestro restaurante atiende de ${HOTEL.restaurante} y el desayuno campestre se sirve de ${HOTEL.desayuno}. Puedes elegir Solo alojamiento, Con desayuno campestre (+${formatCop(PLANES_ALIMENTACION.desayuno_incluido.precioPorPersonaNoche)}/persona/noche) o Media pensión (+${formatCop(PLANES_ALIMENTACION.media_pension.precioPorPersonaNoche)}/persona/noche).`,
      card: { type: 'alimentacion' },
    };
  }

  if (intencion === 'habitaciones') {
    if (detectedRoom && parsedDates?.valid) {
      const availability = calculateRoomAvailability(
        parsedDates.checkIn,
        parsedDates.checkOut,
        reservations,
      );
      const quote = calculateQuote(
        detectedRoom,
        parsedDates.nights,
        detectedGuests ?? HABITACIONES[detectedRoom].capacidad,
        detectedMealPlan ?? 'solo_alojamiento',
      );
      return {
        intencion: 'disponibilidad',
        finalizar: false,
        detectedDates: parsedDates,
        detectedRoom,
        texto: `Aquí tienes la disponibilidad y cotización para ${quote.roomName} del ${formatDisplayDate(parsedDates.checkIn)} al ${formatDisplayDate(parsedDates.checkOut)} (${parsedDates.nights} noches).`,
        card: {
          type: 'cotizacion',
          checkIn: parsedDates.checkIn,
          checkOut: parsedDates.checkOut,
          nights: parsedDates.nights,
          availability,
          quote,
        },
      };
    }

    return {
      intencion,
      finalizar: false,
      detectedRoom,
      texto:
        'Contamos con tres categorías de alojamiento rodeadas de bosque andino: Habitación Individual ($150.000 COP/noche), Habitación Doble ($220.000 COP/noche) y Habitación Familiar ($320.000 COP/noche).',
      card: { type: 'habitaciones' },
    };
  }

  if (intencion === 'disponibilidad') {
    if (parsedDates && !parsedDates.valid) {
      return {
        intencion,
        finalizar: false,
        detectedDates: parsedDates,
        texto: parsedDates.error ?? 'Las fechas ingresadas no son válidas.',
      };
    }

    const activeCheckIn = parsedDates?.valid ? parsedDates.checkIn : defaultDates.checkIn;
    const activeCheckOut = parsedDates?.valid ? parsedDates.checkOut : defaultDates.checkOut;
    const nights = diffDaysIso(activeCheckIn, activeCheckOut);
    const availability = calculateRoomAvailability(activeCheckIn, activeCheckOut, reservations);
    const availableNames = availability
      .filter((a) => a.isAvailable)
      .map((a) => `${a.nombre} (${a.availableUnits} disp.)`);

    const dateLabel = `${formatDisplayDate(activeCheckIn)} al ${formatDisplayDate(activeCheckOut)}`;

    if (detectedRoom) {
      const roomAvail = availability.find((a) => a.roomKey === detectedRoom);
      const quote = calculateQuote(
        detectedRoom,
        nights,
        detectedGuests ?? HABITACIONES[detectedRoom].capacidad,
        detectedMealPlan ?? 'solo_alojamiento',
      );
      const statusText = roomAvail?.isAvailable
        ? `Sí tenemos disponibilidad (${roomAvail.availableUnits} unidad${roomAvail.availableUnits > 1 ? 'es' : ''}) para ${roomAvail.nombre} del ${dateLabel}. Total estimado: ${formatCop(quote.grandTotal)} por ${nights} noche${nights > 1 ? 's' : ''}.`
        : `Para las fechas ${dateLabel}, la ${HABITACIONES[detectedRoom].nombre} se encuentra completa. Puedes revisar las otras opciones disponibles abajo o probar otras fechas.`;

      return {
        intencion,
        finalizar: false,
        detectedDates: parsedDates ?? { checkIn: activeCheckIn, checkOut: activeCheckOut, nights, valid: true },
        detectedRoom,
        texto: statusText,
        card: {
          type: 'disponibilidad',
          checkIn: activeCheckIn,
          checkOut: activeCheckOut,
          nights,
          availability,
          quote,
        },
      };
    }

    const intro = parsedDates?.valid
      ? `Disponibilidad verificada en tiempo real del ${dateLabel} (${nights} noche${nights > 1 ? 's' : ''}): `
      : `Escenario actual del ${dateLabel} (${nights} noche${nights > 1 ? 's' : ''}). Para consultar otras fechas escribe el rango en formato DD/MM/AAAA (por ejemplo, 20/12/2026 al 23/12/2026). `;

    const summary =
      availableNames.length > 0
        ? `Habitaciones disponibles: ${availableNames.join(', ')}.`
        : 'No hay habitaciones disponibles para ese rango de fechas; intenta otras fechas.';

    return {
      intencion,
      finalizar: false,
      detectedDates: parsedDates ?? { checkIn: activeCheckIn, checkOut: activeCheckOut, nights, valid: true },
      texto: `${intro}${summary}`,
      card: {
        type: 'disponibilidad',
        checkIn: activeCheckIn,
        checkOut: activeCheckOut,
        nights,
        availability,
      },
    };
  }

  return {
    intencion: 'generica',
    finalizar: false,
    texto:
      'No encontré una intención específica para tu mensaje. Puedo ayudarte con horarios, alimentación, habitaciones o disponibilidad por fechas (ejemplo: "20/12/2026 al 23/12/2026"). También puedes escribir "salir" para terminar la sesión.',
  };
}
