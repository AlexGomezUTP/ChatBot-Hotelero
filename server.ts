import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  HABITACIONES,
  HOTEL,
  MealPlanKey,
  PLANES_ALIMENTACION,
  Reservation,
  RoomKey,
  SEED_RESERVATIONS,
  TRACEABILITY_MATRIX,
} from './src/shared/hotelConfig';
import {
  calculateQuote,
  calculateRoomAvailability,
  detectarIntencion,
  diffDaysIso,
  formatCop,
  generarRespuestaDetallada,
  normalizar,
} from './src/shared/chatbotEngine';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'reservations.json');

function loadReservations(): Reservation[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(SEED_RESERVATIONS, null, 2), 'utf-8');
      return [...SEED_RESERVATIONS];
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (err) {
    console.error('Error cargando reservas, usando respaldo inicial:', err);
  }
  return [...SEED_RESERVATIONS];
}

function saveReservations(reservations: Reservation[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(reservations, null, 2), 'utf-8');
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function generateBookingCode(existing: Reservation[]): string {
  const existingCodes = new Set(existing.map((r) => r.codigo));
  for (let i = 0; i < 50; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `HMV-${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return `HMV-${Date.now().toString().slice(-4)}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  let reservations: Reservation[] = loadReservations();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.get('/api/hotel', (_req: Request, res: Response) => {
    res.json({
      hotel: HOTEL,
      habitaciones: HABITACIONES,
      planesAlimentacion: PLANES_ALIMENTACION,
      traceability: TRACEABILITY_MATRIX,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.get('/api/availability', (req: Request, res: Response) => {
    const checkIn = typeof req.query.checkIn === 'string' ? req.query.checkIn : '2026-11-25';
    const checkOut = typeof req.query.checkOut === 'string' ? req.query.checkOut : '2026-11-27';

    if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) {
      res.status(400).json({ error: 'Formato de fechas inválido. Usa YYYY-MM-DD.' });
      return;
    }

    const nights = diffDaysIso(checkIn, checkOut);
    if (nights <= 0 || nights > 30) {
      res.status(400).json({
        error: 'El rango de fechas debe ser entre 1 y 30 noches con salida posterior a la entrada.',
      });
      return;
    }

    const rooms = calculateRoomAvailability(checkIn, checkOut, reservations);
    res.json({ checkIn, checkOut, nights, rooms });
  });

  app.get('/api/reservations', (_req: Request, res: Response) => {
    res.json({ reservations });
  });

  app.post('/api/reservations', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const roomKey = body.roomKey as RoomKey;
    const mealPlan = (body.mealPlan ?? 'solo_alojamiento') as MealPlanKey;
    const checkIn = body.checkIn;
    const checkOut = body.checkOut;
    const guests = Number(body.guests);
    const guestName = typeof body.guestName === 'string' ? body.guestName.trim() : '';
    const guestEmail = typeof body.guestEmail === 'string' ? body.guestEmail.trim() : '';
    const guestPhone = typeof body.guestPhone === 'string' ? body.guestPhone.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 240) : '';
    const privacyConsent = body.privacyConsent === true;

    if (!['individual', 'doble', 'familiar'].includes(roomKey)) {
      res.status(400).json({ error: 'Tipo de habitación no válido.' });
      return;
    }
    if (!['solo_alojamiento', 'desayuno_incluido', 'media_pension'].includes(mealPlan)) {
      res.status(400).json({ error: 'Plan de alimentación no válido.' });
      return;
    }
    if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) {
      res.status(400).json({ error: 'Las fechas de entrada y salida deben ser válidas.' });
      return;
    }
    const nights = diffDaysIso(checkIn, checkOut);
    if (nights <= 0 || nights > 30) {
      res.status(400).json({ error: 'La estadía debe tener entre 1 y 30 noches.' });
      return;
    }

    const room = HABITACIONES[roomKey];
    if (!Number.isInteger(guests) || guests < 1 || guests > room.capacidad) {
      res.status(400).json({
        error: `La ${room.nombre} admite entre 1 y ${room.capacidad} persona(s).`,
      });
      return;
    }
    if (guestName.length < 2 || guestName.length > 80) {
      res.status(400).json({ error: 'Ingresa el nombre completo del huésped.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }
    if (!privacyConsent) {
      res.status(400).json({
        error: 'Debes autorizar el tratamiento de datos personales (Ley 1581 de 2012) para continuar.',
      });
      return;
    }

    const availability = calculateRoomAvailability(checkIn, checkOut, reservations);
    const targetRoom = availability.find((a) => a.roomKey === roomKey);
    if (!targetRoom || !targetRoom.isAvailable) {
      res.status(409).json({
        error: `No hay unidades disponibles de ${room.nombre} entre ${checkIn} y ${checkOut}. Por favor elige otras fechas o categoría.`,
      });
      return;
    }

    const quote = calculateQuote(roomKey, nights, guests, mealPlan);
    const newReservation: Reservation = {
      id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      codigo: generateBookingCode(reservations),
      roomKey,
      guestName,
      guestEmail,
      guestPhone: guestPhone || 'No registrado',
      checkIn,
      checkOut,
      guests,
      mealPlan,
      totalCop: quote.grandTotal,
      privacyConsent: true,
      status: 'confirmada',
      notes,
      createdAt: new Date().toISOString(),
    };

    reservations = [newReservation, ...reservations];
    saveReservations(reservations);

    res.status(201).json({ reservation: newReservation, quote });
  });

  app.delete('/api/reservations/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const exists = reservations.some((r) => r.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Reserva no encontrada.' });
      return;
    }
    reservations = reservations.filter((r) => r.id !== id);
    saveReservations(reservations);
    res.json({ ok: true, deletedId: id });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const mode = body.mode === 'ai' ? 'ai' : 'rules';
    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const defaultDates =
      body.defaultDates &&
      isValidIsoDate(body.defaultDates.checkIn) &&
      isValidIsoDate(body.defaultDates.checkOut) &&
      diffDaysIso(body.defaultDates.checkIn, body.defaultDates.checkOut) > 0
        ? body.defaultDates
        : { checkIn: '2026-11-25', checkOut: '2026-11-27' };

    if (!message) {
      res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      return;
    }

    const ruleResult = generarRespuestaDetallada(message, reservations, defaultDates);

    // En modo determinista o cuando la intención es "salir", respondemos directo con el motor de reglas.
    if (mode === 'rules' || ruleResult.intencion === 'salir') {
      res.json({
        engine: 'rules',
        ...ruleResult,
      });
      return;
    }

    // Modo Concierge IA (Gemini) grounded en datos reales del hotel
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'El modo Concierge IA requiere configurar GEMINI_API_KEY en el servidor (Settings > Secrets). Puedes usar el modo Motor Reglas (Base) en cualquier momento.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const activeCheckIn = ruleResult.detectedDates?.valid
        ? ruleResult.detectedDates.checkIn
        : defaultDates.checkIn;
      const activeCheckOut = ruleResult.detectedDates?.valid
        ? ruleResult.detectedDates.checkOut
        : defaultDates.checkOut;
      const liveAvailability = calculateRoomAvailability(
        activeCheckIn,
        activeCheckOut,
        reservations,
      );

      const contextSnapshot = {
        hotel: HOTEL,
        habitaciones: Object.values(HABITACIONES).map((r) => ({
          key: r.key,
          nombre: r.nombre,
          capacidad: r.capacidad,
          precioNocheCop: r.precio,
          servicios: r.servicios,
          areaM2: r.areaM2,
          cama: r.cama,
        })),
        planesAlimentacion: PLANES_ALIMENTACION,
        disponibilidadConsultada: {
          checkIn: activeCheckIn,
          checkOut: activeCheckOut,
          habitaciones: liveAvailability.map((a) => ({
            nombre: a.nombre,
            disponibles: a.availableUnits,
            totales: a.totalUnits,
            disponible: a.isAvailable,
            precioNoche: formatCop(a.precioNoche),
          })),
        },
      };

      const historyText = history
        .map((m: { role?: string; content?: string }) =>
          `${m.role === 'user' ? 'Huésped' : 'Asistente'}: ${String(m.content ?? '').slice(0, 300)}`,
        )
        .join('\n');

      const prompt = [
        historyText ? `Historial reciente:\n${historyText}` : '',
        `Consulta actual del huésped: "${message}"`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `Eres el asistente anfitrión oficial de Hotel Montaña Verde (Colombia).
Responde siempre en español claro, cálido y conciso (máximo 110 palabras).
Usa exclusivamente los datos reales del hotel proporcionados en el contexto JSON. No inventes precios, habitaciones ni servicios inexistentes. Si te preguntan por algo no contemplado (por ejemplo mascotas o transporte), indica amablemente que se confirma directamente en recepción (${HOTEL.telefono}).
Si el huésped quiere reservar, invítalo a usar el botón "Reservar" o indicar sus fechas DD/MM/AAAA.
Contexto actualizado del hotel:
${JSON.stringify(contextSnapshot)}`,
        },
      });

      const aiText = response.text?.trim();
      if (!aiText) {
        res.status(502).json({ error: 'El modelo no devolvió una respuesta válida.' });
        return;
      }

      res.json({
        engine: 'ai',
        intencion: ruleResult.intencion,
        texto: aiText,
        finalizar: false,
        card: ruleResult.card,
        detectedDates: ruleResult.detectedDates,
        detectedRoom: ruleResult.detectedRoom,
      });
    } catch (err) {
      console.error('Error en Gemini API:', err);
      const errMessage = err instanceof Error ? err.message : 'Error consultando Gemini API';
      res.status(502).json({
        error: `No se pudo obtener respuesta de Gemini (${errMessage}). Cambia a Motor Reglas para continuar sin interrupciones.`,
      });
    }
  });

  // Endpoint de verificación de casos de prueba (equivalente a la celda 9 del notebook + pruebas extendidas)
  app.post('/api/tests/run', (_req: Request, res: Response) => {
    const cases = [
      {
        id: 'T01',
        requisito: 'HU01 / RF02',
        entrada: '¿Cuál es el horario de check-in?',
        esperado: 'horarios',
        obtenido: detectarIntencion('¿Cuál es el horario de check-in?'),
        normalizado: normalizar('¿Cuál es el horario de check-in?'),
      },
      {
        id: 'T02',
        requisito: 'HU02 / RF03',
        entrada: 'Quiero saber si tienen desayuno',
        esperado: 'alimentacion',
        obtenido: detectarIntencion('Quiero saber si tienen desayuno'),
        normalizado: normalizar('Quiero saber si tienen desayuno'),
      },
      {
        id: 'T03',
        requisito: 'HU05 / RF01',
        entrada: '¿Qué habitaciones tienen?',
        esperado: 'habitaciones',
        obtenido: detectarIntencion('¿Qué habitaciones tienen?'),
        normalizado: normalizar('¿Qué habitaciones tienen?'),
      },
      {
        id: 'T04',
        requisito: 'HU04',
        entrada: '¿Hay disponibilidad para mi reserva?',
        esperado: 'disponibilidad',
        obtenido: detectarIntencion('¿Hay disponibilidad para mi reserva?'),
        normalizado: normalizar('¿Hay disponibilidad para mi reserva?'),
      },
      {
        id: 'T05',
        requisito: 'HU03 / RF05',
        entrada: 'salir',
        esperado: 'salir',
        obtenido: detectarIntencion('salir'),
        normalizado: normalizar('salir'),
      },
      {
        id: 'T06',
        requisito: 'RF04',
        entrada: 'xyz123',
        esperado: 'generica',
        obtenido: detectarIntencion('xyz123'),
        normalizado: normalizar('xyz123'),
      },
      {
        id: 'T07',
        requisito: 'RNF02',
        entrada: '  HABITACIÓN   DOBLE  ',
        esperado: 'habitaciones',
        obtenido: detectarIntencion('  HABITACIÓN   DOBLE  '),
        normalizado: normalizar('  HABITACIÓN   DOBLE  '),
      },
      {
        id: 'T08',
        requisito: 'HU04 (Fechas)',
        entrada: '20/12/2026 al 23/12/2026',
        esperado: 'disponibilidad',
        obtenido: detectarIntencion('20/12/2026 al 23/12/2026'),
        normalizado: normalizar('20/12/2026 al 23/12/2026'),
      },
    ].map((c) => ({
      ...c,
      passed: c.obtenido === c.esperado,
    }));

    res.json({
      executedAt: new Date().toISOString(),
      total: cases.length,
      passed: cases.filter((c) => c.passed).length,
      cases,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hotel Montaña Verde server listening on http://localhost:${PORT}`);
  });
}

startServer();
