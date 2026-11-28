export type RoomKey = 'individual' | 'doble' | 'familiar';

export type MealPlanKey = 'solo_alojamiento' | 'desayuno_incluido' | 'media_pension';

export interface HotelConfig {
  nombre: string;
  ubicacion: string;
  check_in: string;
  check_out: string;
  desayuno: string;
  restaurante: string;
  telefono: string;
  politicaCancelacion: string;
  politicaDatos: string;
}

export interface RoomConfig {
  key: RoomKey;
  nombre: string;
  subtitulo: string;
  capacidad: number;
  precio: number;
  unidadesTotales: number;
  areaM2: number;
  cama: string;
  servicios: string[];
  imagen: string;
}

export interface MealPlanConfig {
  key: MealPlanKey;
  nombre: string;
  descripcion: string;
  precioPorPersonaNoche: number;
}

export interface Reservation {
  id: string;
  codigo: string;
  roomKey: RoomKey;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  guests: number;
  mealPlan: MealPlanKey;
  totalCop: number;
  privacyConsent: boolean;
  status: 'confirmada' | 'cancelada';
  notes?: string;
  createdAt: string;
}

export interface TraceabilityRow {
  codigo: string;
  categoria: 'HU' | 'RF' | 'RNF';
  descripcion: string;
  implementacionOriginal: string;
  mejoraImplementada: string;
}

export const HOTEL: HotelConfig = {
  nombre: 'Hotel Montaña Verde',
  ubicacion: 'Reserva Bosque de Niebla, Eje Cafetero · Colombia',
  check_in: '15:00',
  check_out: '12:00',
  desayuno: '06:30 - 09:30',
  restaurante: '12:00 - 21:00',
  telefono: '+57 (606) 340 8120',
  politicaCancelacion:
    'Cancelación gratuita hasta 48 horas antes de la hora de check-in (15:00).',
  politicaDatos:
    'Tratamiento conforme a la Ley 1581 de 2012 (Colombia): solo registramos los datos mínimos para gestionar tu estadía y puedes solicitar su eliminación inmediata desde el panel de reservas.',
};

export const HABITACIONES: Record<RoomKey, RoomConfig> = {
  individual: {
    key: 'individual',
    nombre: 'Habitación Individual',
    subtitulo: 'Refugio silencioso para viajeros solos y trabajo remoto',
    capacidad: 1,
    precio: 150000,
    unidadesTotales: 2,
    areaM2: 24,
    cama: '1 cama semidoble artesanal',
    servicios: ['Wi-Fi', 'TV', 'baño privado', 'escritorio'],
    imagen: '/src/assets/images/room_individual_montana_1795647048582.jpg',
  },
  doble: {
    key: 'doble',
    nombre: 'Habitación Doble',
    subtitulo: 'Balcón panorámico frente al valle andino para parejas',
    capacidad: 2,
    precio: 220000,
    unidadesTotales: 2,
    areaM2: 34,
    cama: '1 cama King en roble natural',
    servicios: ['Wi-Fi', 'TV', 'baño privado', 'aire acondicionado'],
    imagen: '/src/assets/images/room_doble_montana_1795647049654.jpg',
  },
  familiar: {
    key: 'familiar',
    nombre: 'Habitación Familiar',
    subtitulo: 'Dos ambientes conectados con vista al bosque y minibar',
    capacidad: 4,
    precio: 320000,
    unidadesTotales: 1,
    areaM2: 52,
    cama: '1 cama King + 2 camas sencillas',
    servicios: ['Wi-Fi', 'TV', 'baño privado', 'aire acondicionado', 'minibar'],
    imagen: '/src/assets/images/room_familiar_montana_1795647049739.jpg',
  },
};

export const PLANES_ALIMENTACION: Record<MealPlanKey, MealPlanConfig> = {
  solo_alojamiento: {
    key: 'solo_alojamiento',
    nombre: 'Solo alojamiento',
    descripcion: 'Tarifa base de habitación. Puedes ordenar a la carta en el restaurante.',
    precioPorPersonaNoche: 0,
  },
  desayuno_incluido: {
    key: 'desayuno_incluido',
    nombre: 'Con desayuno campestre',
    descripcion: 'Incluye desayuno diario (06:30 - 09:30) con café de origen, fruta fresca y pan artesanal.',
    precioPorPersonaNoche: 28000,
  },
  media_pension: {
    key: 'media_pension',
    nombre: 'Media pensión',
    descripcion: 'Incluye desayuno diario y almuerzo o cena del menú regional en nuestro restaurante (12:00 - 21:00).',
    precioPorPersonaNoche: 75000,
  },
};

export const HOTEL_MEDIA = {
  hero: '/src/assets/images/hotel_montana_verde_hero_1795647048741.jpg',
  restaurante: '/src/assets/images/hotel_restaurante_desayuno_1795647050098.jpg',
};

export const SEED_RESERVATIONS: Reservation[] = [
  {
    id: 'res-seed-1',
    codigo: 'HMV-1042',
    roomKey: 'familiar',
    guestName: 'Laura Gómez Restrepo',
    guestEmail: 'laura.gomez@ejemplo.co',
    guestPhone: '+57 310 442 1890',
    checkIn: '2026-11-25',
    checkOut: '2026-11-27',
    guests: 4,
    mealPlan: 'desayuno_incluido',
    totalCop: 864000,
    privacyConsent: true,
    status: 'confirmada',
    notes: 'Llegada estimada 16:00',
    createdAt: '2026-11-20T14:20:00.000Z',
  },
  {
    id: 'res-seed-2',
    codigo: 'HMV-1048',
    roomKey: 'doble',
    guestName: 'Carlos Andrés Mejía',
    guestEmail: 'c.mejia@ejemplo.co',
    guestPhone: '+57 315 881 0921',
    checkIn: '2026-11-28',
    checkOut: '2026-11-30',
    guests: 2,
    mealPlan: 'media_pension',
    totalCop: 740000,
    privacyConsent: true,
    status: 'confirmada',
    notes: 'Aniversario · Vista al valle',
    createdAt: '2026-11-22T09:15:00.000Z',
  },
  {
    id: 'res-seed-3',
    codigo: 'HMV-1051',
    roomKey: 'individual',
    guestName: 'Sofía Vargas Ochoa',
    guestEmail: 'sofia.vargas@ejemplo.co',
    guestPhone: '+57 301 774 3310',
    checkIn: '2026-12-05',
    checkOut: '2026-12-08',
    guests: 1,
    mealPlan: 'solo_alojamiento',
    totalCop: 450000,
    privacyConsent: true,
    status: 'confirmada',
    notes: 'Requiere escritorio cerca de ventana',
    createdAt: '2026-11-24T17:45:00.000Z',
  },
];

export const TRACEABILITY_MATRIX: TraceabilityRow[] = [
  {
    codigo: 'HU01',
    categoria: 'HU',
    descripcion: 'Consultar horarios del hotel (check-in, check-out, desayuno, restaurante).',
    implementacionOriginal: 'Intención horarios y botón Horarios.',
    mejoraImplementada: 'Respuesta estructurada con tarjeta visual, preservación del historial y detección ampliada (check-out, recepción, salida).',
  },
  {
    codigo: 'HU02',
    categoria: 'HU',
    descripcion: 'Consultar opciones de alimentación.',
    implementacionOriginal: 'Intención alimentacion y botón Alimentación.',
    mejoraImplementada: 'Detalle de horarios más comparativa de tarifas (Solo alojamiento, Con desayuno, Media pensión) con cálculo por persona/noche.',
  },
  {
    codigo: 'HU03',
    categoria: 'HU',
    descripcion: 'Salir del chatbot.',
    implementacionOriginal: 'Comandos salir y botón Limpiar (finalizar no cerraba sesión).',
    mejoraImplementada: 'Cierre formal de sesión al detectar salir/adiós/chao con estado finalizado y botón para iniciar nueva conversación o limpiar.',
  },
  {
    codigo: 'HU04',
    categoria: 'HU',
    descripcion: 'Consultar disponibilidad de habitaciones por fechas.',
    implementacionOriginal: 'Lista estática DISPONIBILIDAD sin parseo real ni reservas.',
    mejoraImplementada: 'Motor real de fechas DD/MM/AAAA y YYYY-MM-DD, validación de calendario, prevención de superposición y reserva directa.',
  },
  {
    codigo: 'HU05',
    categoria: 'HU',
    descripcion: 'Consultar servicios y características de habitaciones.',
    implementacionOriginal: 'Intención habitaciones y listado plano en texto.',
    mejoraImplementada: 'Tarjetas interactivas con fotografía, área m², capacidad, servicios, tarifa COP/noche y acción directa de reserva.',
  },
  {
    codigo: 'RF01',
    categoria: 'RF',
    descripcion: 'Entrada de texto para el usuario.',
    implementacionOriginal: 'gr.Textbox en Gradio.',
    mejoraImplementada: 'Barra de chat accesible con envío por Enter, botones rápidos que no borran el historial y selector de modo Reglas / IA.',
  },
  {
    codigo: 'RF02',
    categoria: 'RF',
    descripcion: 'Detección de horario / hora / check-in.',
    implementacionOriginal: 'Reglas por palabras clave en detectar_intencion().',
    mejoraImplementada: 'Clasificador determinista ampliado + soporte conversacional opcional con Gemini en servidor.',
  },
  {
    codigo: 'RF03',
    categoria: 'RF',
    descripcion: 'Detección de comida / desayuno / restaurante.',
    implementacionOriginal: 'Reglas por palabras clave en detectar_intencion().',
    mejoraImplementada: 'Detección de alimentación, planes gastronómicos y cálculo automático dentro de cotizaciones.',
  },
  {
    codigo: 'RF04',
    categoria: 'RF',
    descripcion: 'Respuesta genérica ante entradas no reconocidas.',
    implementacionOriginal: 'Mensaje genérico con sugerencias.',
    mejoraImplementada: 'Fallback determinista claro en modo Reglas y respuesta contextual con Gemini en modo Concierge IA.',
  },
  {
    codigo: 'RF05',
    categoria: 'RF',
    descripcion: 'Detección del comando salir.',
    implementacionOriginal: 'Set de palabras clave de salida.',
    mejoraImplementada: 'Detección tolerante a signos de puntuación y tildes, con transición real de estado de sesión.',
  },
  {
    codigo: 'RNF01',
    categoria: 'RNF',
    descripcion: 'Separación de configuración y sin credenciales en código.',
    implementacionOriginal: 'Configuración separada sin API keys.',
    mejoraImplementada: 'GEMINI_API_KEY exclusivamente en process.env del servidor Express (/api/chat), nunca expuesta al cliente.',
  },
  {
    codigo: 'RNF02',
    categoria: 'RNF',
    descripcion: 'Normalización de entradas (espacios, minúsculas, tildes).',
    implementacionOriginal: 'Función normalizar() con unicodedata NFD.',
    mejoraImplementada: 'Función normalizar() en TypeScript con NFD, limpieza de espacios y pruebas unitarias automatizadas.',
  },
  {
    codigo: 'RNF03',
    categoria: 'RNF',
    descripcion: 'Protección de datos personales (Ley 1581 de 2012).',
    implementacionOriginal: 'Aviso estático de prototipo académico.',
    mejoraImplementada: 'Autorización explícita obligatoria en reservas, minimización de datos y eliminación inmediata (derecho de supresión).',
  },
  {
    codigo: 'RNF04',
    categoria: 'RNF',
    descripcion: 'Arquitectura modular y documentada.',
    implementacionOriginal: 'Notebook monolítico de Colab.',
    mejoraImplementada: 'Separación estricta entre configuración, motor NLP/reglas testeado, servidor Express y UI modular React.',
  },
  {
    codigo: 'RNF05',
    categoria: 'RNF',
    descripcion: 'Respuestas estructuradas y lenguaje sencillo.',
    implementacionOriginal: 'Markdown básico en burbujas de Gradio.',
    mejoraImplementada: 'Tarjetas ricas con formato COP tabular, acciones directas y legibilidad WCAG AA.',
  },
];
