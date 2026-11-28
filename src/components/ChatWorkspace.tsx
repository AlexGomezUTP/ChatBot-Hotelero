import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  LogOut,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  BedDouble,
} from 'lucide-react';
import {
  HABITACIONES,
  HOTEL,
  HOTEL_MEDIA,
  MealPlanKey,
  PLANES_ALIMENTACION,
  RoomKey,
} from '../shared/hotelConfig';
import {
  ChatStructuredCard,
  formatCop,
  formatDisplayDate,
  Intencion,
  RoomAvailabilityItem,
} from '../shared/chatbotEngine';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  intencion?: Intencion;
  engine?: 'rules' | 'ai';
  card?: ChatStructuredCard;
  timestamp: string;
}

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  sessionEnded: boolean;
  chatMode: 'rules' | 'ai';
  aiConfigured: boolean;
  sending: boolean;
  checkIn: string;
  checkOut: string;
  nights: number;
  availability: RoomAvailabilityItem[];
  onChangeMode: (mode: 'rules' | 'ai') => void;
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => void;
  onRestartSession: () => void;
  onChangeDates: (checkIn: string, checkOut: string) => void;
  onOpenBooking: (
    roomKey: RoomKey,
    customCheckIn?: string,
    customCheckOut?: string,
    mealPlan?: MealPlanKey,
  ) => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  sessionEnded,
  chatMode,
  aiConfigured,
  sending,
  checkIn,
  checkOut,
  nights,
  availability,
  onChangeMode,
  onSendMessage,
  onClearChat,
  onRestartSession,
  onChangeDates,
  onOpenBooking,
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending || sessionEnded) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  const handleQuickPrompt = async (promptText: string) => {
    if (sending) return;
    if (sessionEnded) {
      onRestartSession();
    }
    await onSendMessage(promptText);
  };

  const renderStructuredCard = (card: ChatStructuredCard) => {
    if (card.type === 'horarios') {
      return (
        <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-lg border border-[#DCE3DF] bg-[#F7F8F6] p-3 sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-[#52605A]">Check-in</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#14221C]">
              {HOTEL.check_in}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#52605A]">Check-out</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#14221C]">
              {HOTEL.check_out}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#52605A]">Desayuno</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#14221C]">
              {HOTEL.desayuno}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#52605A]">Restaurante</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#14221C]">
              {HOTEL.restaurante}
            </div>
          </div>
        </div>
      );
    }

    if (card.type === 'alimentacion') {
      return (
        <div className="mt-3 space-y-2.5 rounded-lg border border-[#DCE3DF] bg-[#F7F8F6] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3DF] pb-2 text-xs text-[#35453E]">
            <span>
              Desayuno: <strong className="font-mono">{HOTEL.desayuno}</strong>
            </span>
            <span>
              Restaurante: <strong className="font-mono">{HOTEL.restaurante}</strong>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {Object.values(PLANES_ALIMENTACION).map((plan) => (
              <div
                key={plan.key}
                className="rounded-md border border-[#E2E8E4] bg-white p-2.5"
              >
                <div className="text-xs font-semibold text-[#14221C]">
                  {plan.nombre}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#173F35]">
                  {plan.precioPorPersonaNoche === 0
                    ? 'Tarifa base'
                    : `+${formatCop(plan.precioPorPersonaNoche)}/p/n`}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (card.type === 'habitaciones') {
      return (
        <div className="mt-3 space-y-2">
          {Object.values(HABITACIONES).map((room) => (
            <div
              key={room.key}
              className="flex flex-col gap-3 rounded-lg border border-[#DCE3DF] bg-[#F7F8F6] p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <img
                  src={room.imagen}
                  alt={room.nombre}
                  referrerPolicy="no-referrer"
                  className="h-14 w-20 shrink-0 rounded-md object-cover bg-[#DCE3DF]"
                />
                <div>
                  <div className="text-sm font-semibold text-[#14221C]">
                    {room.nombre}
                  </div>
                  <div className="text-xs text-[#52605A]">
                    {room.capacidad} {room.capacidad === 1 ? 'persona' : 'personas'} ·{' '}
                    <span className="font-mono font-medium text-[#173F35]">
                      {formatCop(room.precio)}/noche
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#52605A]">
                    {room.servicios.join(' · ')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenBooking(room.key)}
                className="rounded-md bg-[#173F35] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#235A4B] whitespace-nowrap shrink-0"
              >
                Reservar
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (
      (card.type === 'disponibilidad' || card.type === 'cotizacion') &&
      card.availability
    ) {
      const cIn = card.checkIn ?? checkIn;
      const cOut = card.checkOut ?? checkOut;
      const nCount = card.nights ?? nights;

      return (
        <div className="mt-3 space-y-2.5 rounded-lg border border-[#DCE3DF] bg-[#F7F8F6] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3DF] pb-2 text-xs">
            <span className="font-medium text-[#14221C]">
              Rango:{' '}
              <span className="font-mono">
                {formatDisplayDate(cIn)} – {formatDisplayDate(cOut)}
              </span>
            </span>
            <span className="font-mono text-[#52605A]">
              {nCount} noche{nCount > 1 ? 's' : ''}
            </span>
          </div>

          {card.quote && (
            <div className="rounded-md border border-[#C6DDD3] bg-white p-2.5 text-xs">
              <div className="flex items-center justify-between font-medium text-[#14221C]">
                <span>
                  Cotización {card.quote.roomName} ({card.quote.mealPlanName})
                </span>
                <span className="font-mono font-semibold text-[#173F35]">
                  {formatCop(card.quote.grandTotal)}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {card.availability.map((item) => (
              <div
                key={item.roomKey}
                className="flex items-center justify-between gap-3 rounded-md border border-[#E2E8E4] bg-white px-3 py-2"
              >
                <div>
                  <div className="text-xs font-semibold text-[#14221C]">
                    {item.nombre}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#52605A]">
                    <span className="font-mono">
                      {formatCop(item.precioNoche * Math.max(1, nCount))}
                    </span>{' '}
                    total ({item.capacidad} pers. máx.) ·{' '}
                    <span
                      className={
                        item.isAvailable
                          ? 'font-medium text-[#173F35]'
                          : 'font-medium text-[#8F2424]'
                      }
                    >
                      {item.isAvailable
                        ? `${item.availableUnits} de ${item.totalUnits} disponible${item.availableUnits > 1 ? 's' : ''}`
                        : 'Completa'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!item.isAvailable}
                  onClick={() => onOpenBooking(item.roomKey, cIn, cOut)}
                  className="rounded-md bg-[#173F35] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#235A4B] disabled:cursor-not-allowed disabled:bg-[#C7D0CB] whitespace-nowrap shrink-0"
                >
                  {item.isAvailable ? 'Reservar' : 'Ocupada'}
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-8">
      {/* Banner editorial principal */}
      <section className="relative flex min-h-[168px] items-end overflow-hidden rounded-xl border border-[#DCE3DF] bg-[#14221C] sm:h-44">
        <img
          src={HOTEL_MEDIA.hero}
          alt="Vista arquitectónica de Hotel Montaña Verde en el bosque andino"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#14221C]/95 via-[#14221C]/60 to-[#14221C]/20"
        />
        <div className="relative z-10 flex w-full flex-col gap-2.5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#D6E3DC]">
              {HOTEL.ubicacion}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl text-balance">
              Asistente de alojamiento y alimentación
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#E4ECE8]">
            <span>Check-in {HOTEL.check_in}</span>
            <span aria-hidden="true">·</span>
            <span>Check-out {HOTEL.check_out}</span>
            <span aria-hidden="true">·</span>
            <span>Desayuno {HOTEL.desayuno}</span>
          </div>
        </div>
      </section>

      {/* Espacio de trabajo principal en 2 columnas */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Columna izquierda: Chatbot mejorado */}
        <section
          aria-label="Asistente conversacional del hotel"
          className="flex flex-col overflow-hidden rounded-xl border border-[#DCE3DF] bg-white lg:col-span-8"
        >
          {/* Barra de herramientas del chat */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFED] px-4 py-3 sm:px-5">
            <div
              className="flex items-center gap-1 rounded-lg bg-[#ECEFED] p-1"
              role="group"
              aria-label="Motor de conversación"
            >
              <button
                type="button"
                onClick={() => onChangeMode('rules')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  chatMode === 'rules'
                    ? 'bg-white text-[#14221C] shadow-xs'
                    : 'text-[#52605A] hover:text-[#14221C]'
                }`}
              >
                Motor Reglas (Base)
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('ai')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  chatMode === 'ai'
                    ? 'bg-white text-[#14221C] shadow-xs'
                    : 'text-[#52605A] hover:text-[#14221C]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#173F35]" aria-hidden="true" />
                <span>Concierge IA (Gemini)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {!sessionEnded && (
                <button
                  type="button"
                  onClick={() => handleQuickPrompt('salir')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] px-3 py-1.5 text-xs font-medium text-[#35453E] transition-colors hover:bg-[#F7F8F6] whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salir</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClearChat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] px-3 py-1.5 text-xs font-medium text-[#35453E] transition-colors hover:bg-[#F7F8F6] whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Limpiar</span>
              </button>
            </div>
          </div>

          {chatMode === 'ai' && !aiConfigured && (
            <div className="border-b border-[#EAD9B7] bg-[#FDF9EE] px-4 py-2.5 text-xs text-[#6E4E14] sm:px-5">
              Concierge IA usa el servidor con Gemini. Si aún no hay clave configurada en Secrets, puedes cambiar a Motor Reglas (Base) para consultas instantáneas.
            </div>
          )}

          {/* Historial de mensajes */}
          <div
            ref={scrollRef}
            data-testid="chat-messages"
            aria-live="polite"
            className="h-[340px] space-y-4 overflow-y-auto px-4 py-4 sm:px-6 xl:h-[360px]"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isError = msg.role === 'error';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed sm:max-w-[84%] ${
                      isUser
                        ? 'bg-[#173F35] text-white'
                        : isError
                          ? 'border border-[#E5B8B8] bg-[#FDF2F2] text-[#8F2424]'
                          : 'border border-[#E2E8E4] bg-[#FFFFFF] text-[#14221C]'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                    {msg.card && renderStructuredCard(msg.card)}
                  </div>
                  <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-[#6B7A73]">
                    <span>{isUser ? 'Tú' : isError ? 'Aviso' : 'Asistente'}</span>
                    {msg.intencion && !isUser && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">intención: {msg.intencion}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{msg.timestamp}</span>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-4 py-3 text-xs text-[#52605A]">
                  Procesando consulta...
                </div>
              </div>
            )}
          </div>

          {/* Botones rápidos (preservando historial) */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#ECEFED] bg-[#FAFBFA] px-4 py-2.5 sm:px-5">
            <button
              type="button"
              onClick={() => handleQuickPrompt('¿Cuál es el horario de check-in?')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#35453E] transition-colors hover:border-[#173F35] hover:text-[#173F35] whitespace-nowrap shrink-0"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Horarios</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickPrompt('Quiero saber sobre el desayuno y restaurante')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#35453E] transition-colors hover:border-[#173F35] hover:text-[#173F35] whitespace-nowrap shrink-0"
            >
              <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Alimentación</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickPrompt('¿Qué habitaciones tienen y qué servicios incluyen?')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#35453E] transition-colors hover:border-[#173F35] hover:text-[#173F35] whitespace-nowrap shrink-0"
            >
              <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Habitaciones</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickPrompt(
                  `Disponibilidad del ${formatDisplayDate(checkIn)} al ${formatDisplayDate(checkOut)}`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-3 py-1.5 text-xs font-medium text-[#35453E] transition-colors hover:border-[#173F35] hover:text-[#173F35] whitespace-nowrap shrink-0"
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Disponibilidad</span>
            </button>
          </div>

          {/* Entrada de mensaje o estado de sesión finalizada (HU03) */}
          {sessionEnded ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3DF] bg-[#F1F7F4] px-5 py-4">
              <p className="text-sm font-medium text-[#14221C]">
                Conversación finalizada. Puedes revisar el historial o abrir una nueva sesión.
              </p>
              <button
                type="button"
                onClick={onRestartSession}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#173F35] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#235A4B] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Iniciar nueva conversación</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2.5 border-t border-[#DCE3DF] bg-white p-4"
            >
              <label htmlFor="chat-input" className="sr-only">
                Escribe tu consulta para el asistente del hotel
              </label>
              <input
                id="chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ej: ¿Hay disponibilidad del 20/12/2026 al 23/12/2026?"
                disabled={sending}
                className="flex-1 rounded-lg border border-[#CFD8D3] bg-white px-3.5 py-2.5 text-sm text-[#14221C] placeholder:text-[#78867F] focus:border-[#173F35] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#173F35] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#235A4B] disabled:cursor-not-allowed disabled:bg-[#B8C4BE] whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Enviar</span>
              </button>
            </form>
          )}
        </section>

        {/* Columna derecha: Verificador de fechas en tiempo real + Privacidad */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-[#DCE3DF] bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-[#14221C]">
              Disponibilidad en tiempo real
            </h2>
            <p className="mt-1 text-xs text-[#52605A]">
              Verifica ocupación sin superposiciones antes de reservar.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rail-checkin"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Entrada
                </label>
                <input
                  id="rail-checkin"
                  type="date"
                  value={checkIn}
                  onChange={(e) => onChangeDates(e.target.value, checkOut)}
                  className="mt-1 w-full rounded-lg border border-[#CFD8D3] px-2.5 py-2 font-mono text-xs text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="rail-checkout"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Salida
                </label>
                <input
                  id="rail-checkout"
                  type="date"
                  value={checkOut}
                  onChange={(e) => onChangeDates(checkIn, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#CFD8D3] px-2.5 py-2 font-mono text-xs text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-[#52605A]">
              <span>Duración estimada</span>
              <span className="font-mono font-medium text-[#14221C]">
                {nights > 0 ? `${nights} noche${nights > 1 ? 's' : ''}` : 'Fechas inválidas'}
              </span>
            </div>

            <div className="mt-4 divide-y divide-[#ECEFED] border-t border-[#ECEFED]">
              {availability.map((item) => (
                <div
                  key={item.roomKey}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-[#14221C]">
                      {item.nombre}
                    </div>
                    <div className="mt-0.5 text-xs text-[#52605A]">
                      <span className="font-mono">{formatCop(item.precioNoche)}</span>/noche ·{' '}
                      <span
                        className={
                          item.isAvailable
                            ? 'font-medium text-[#173F35]'
                            : 'font-medium text-[#8F2424]'
                        }
                      >
                        {item.isAvailable
                          ? `${item.availableUnits} libre${item.availableUnits > 1 ? 's' : ''}`
                          : 'Completa'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!item.isAvailable || nights <= 0}
                    onClick={() => onOpenBooking(item.roomKey, checkIn, checkOut)}
                    className="rounded-lg border border-[#CFD8D3] px-3 py-1.5 text-xs font-medium text-[#14221C] transition-colors hover:border-[#173F35] hover:text-[#173F35] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    Reservar
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={nights <= 0}
              onClick={() =>
                handleQuickPrompt(
                  `Disponibilidad del ${formatDisplayDate(checkIn)} al ${formatDisplayDate(checkOut)}`,
                )
              }
              className="mt-3 w-full rounded-lg bg-[#EFF3F0] px-4 py-2.5 text-xs font-semibold text-[#173F35] transition-colors hover:bg-[#E2EBE6] disabled:opacity-50"
            >
              Consultar estas fechas en el chat
            </button>
          </div>

          <div className="rounded-xl border border-[#DCE3DF] bg-white p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[#173F35]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-[#14221C]">
                  Privacidad y datos personales
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52605A]">
                  {HOTEL.politicaDatos}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
