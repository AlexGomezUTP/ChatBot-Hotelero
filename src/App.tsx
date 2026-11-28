import { useCallback, useEffect, useState } from 'react';
import { MealPlanKey, Reservation, RoomKey } from './shared/hotelConfig';
import {
  calculateRoomAvailability,
  diffDaysIso,
  RoomAvailabilityItem,
} from './shared/chatbotEngine';
import { ActiveTab, TopBar } from './components/TopBar';
import { ChatMessage, ChatWorkspace } from './components/ChatWorkspace';
import { RoomsCatalog } from './components/RoomsCatalog';
import { ReservationsPanel } from './components/ReservationsPanel';
import { TraceabilityView } from './components/TraceabilityView';
import { BookingModal } from './components/BookingModal';

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    content:
      '¡Hola! Soy el asistente virtual de Hotel Montaña Verde. Puedes consultarme por horarios, opciones de alimentación, habitaciones o disponibilidad indicando tus fechas (ejemplo: "20/12/2026 al 23/12/2026").',
    timestamp: nowTimeLabel(),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('asistente');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ]);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [chatMode, setChatMode] = useState<'rules' | 'ai'>('rules');
  const [aiConfigured, setAiConfigured] = useState(false);
  const [sending, setSending] = useState(false);

  const [checkIn, setCheckIn] = useState('2026-11-25');
  const [checkOut, setCheckOut] = useState('2026-11-27');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(true);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingRoomKey, setBookingRoomKey] = useState<RoomKey>('doble');
  const [bookingCheckIn, setBookingCheckIn] = useState('2026-12-20');
  const [bookingCheckOut, setBookingCheckOut] = useState('2026-12-23');
  const [bookingMealPlan, setBookingMealPlan] =
    useState<MealPlanKey>('desayuno_incluido');

  const fetchInitialData = useCallback(async () => {
    setLoadingReservations(true);
    try {
      const [hotelRes, reservationsRes] = await Promise.all([
        fetch('/api/hotel'),
        fetch('/api/reservations'),
      ]);
      if (hotelRes.ok) {
        const hotelData = await hotelRes.json();
        setAiConfigured(Boolean(hotelData.aiConfigured));
      }
      if (reservationsRes.ok) {
        const resData = await reservationsRes.json();
        if (Array.isArray(resData.reservations)) {
          setReservations(resData.reservations);
        }
      }
    } catch (err) {
      console.error('Error cargando estado inicial del hotel:', err);
    } finally {
      setLoadingReservations(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const nights = diffDaysIso(checkIn, checkOut);
  const availability: RoomAvailabilityItem[] =
    nights > 0
      ? calculateRoomAvailability(checkIn, checkOut, reservations)
      : calculateRoomAvailability('2026-11-25', '2026-11-27', reservations);

  const handleChangeDates = (nextIn: string, nextOut: string) => {
    setCheckIn(nextIn);
    setCheckOut(nextOut);
  };

  const handleOpenBooking = (
    roomKey: RoomKey = 'doble',
    customIn?: string,
    customOut?: string,
    mealPlan: MealPlanKey = 'desayuno_incluido',
  ) => {
    setBookingRoomKey(roomKey);
    setBookingCheckIn(customIn || (nights > 0 ? checkIn : '2026-12-20'));
    setBookingCheckOut(customOut || (nights > 0 ? checkOut : '2026-12-23'));
    setBookingMealPlan(mealPlan);
    setBookingOpen(true);
  };

  const handleSendMessage = async (text: string) => {
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      content: text,
      timestamp: nowTimeLabel(),
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode: chatMode,
          defaultDates: nights > 0 ? { checkIn, checkOut } : undefined,
          history: nextHistory.slice(-8).map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'error',
            content: data.error || 'No se pudo procesar tu consulta en este momento.',
            timestamp: nowTimeLabel(),
          },
        ]);
        return;
      }

      if (data.detectedDates?.valid) {
        setCheckIn(data.detectedDates.checkIn);
        setCheckOut(data.detectedDates.checkOut);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          content: data.texto,
          intencion: data.intencion,
          engine: data.engine,
          card: data.card,
          timestamp: nowTimeLabel(),
        },
      ]);

      if (data.finalizar) {
        setSessionEnded(true);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          content: 'Error de red al comunicarse con el servidor del hotel.',
          timestamp: nowTimeLabel(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = () => {
    setMessages([createWelcomeMessage()]);
    setSessionEnded(false);
  };

  const handleRestartSession = () => {
    setSessionEnded(false);
    setMessages((prev) => [
      ...prev,
      {
        id: `restart-${Date.now()}`,
        role: 'assistant',
        content:
          'Nueva sesión iniciada. ¿En qué más te puedo ayudar hoy (horarios, alimentación, habitaciones o disponibilidad)?',
        timestamp: nowTimeLabel(),
      },
    ]);
  };

  const handleReservationCreated = (reservation: Reservation) => {
    setReservations((prev) => [reservation, ...prev]);
  };

  const handleDeleteReservation = async (id: string) => {
    const response = await fetch(`/api/reservations/${id}`, {
      method: 'DELETE',
    });
    if (response.ok) {
      setReservations((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleAskChatAboutRoom = (roomKey: RoomKey) => {
    setActiveTab('asistente');
    const cIn = checkIn.split('-').reverse().join('/');
    const cOut = checkOut.split('-').reverse().join('/');
    handleSendMessage(`Disponibilidad habitación ${roomKey} del ${cIn} al ${cOut}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] text-[#14221C]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenBooking={() => handleOpenBooking('doble')}
        reservationCount={reservations.length}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {activeTab === 'asistente' && (
          <ChatWorkspace
            messages={messages}
            sessionEnded={sessionEnded}
            chatMode={chatMode}
            aiConfigured={aiConfigured}
            sending={sending}
            checkIn={checkIn}
            checkOut={checkOut}
            nights={nights}
            availability={availability}
            onChangeMode={setChatMode}
            onSendMessage={handleSendMessage}
            onClearChat={handleClearChat}
            onRestartSession={handleRestartSession}
            onChangeDates={handleChangeDates}
            onOpenBooking={handleOpenBooking}
          />
        )}

        {activeTab === 'habitaciones' && (
          <RoomsCatalog
            checkIn={checkIn}
            checkOut={checkOut}
            nights={nights}
            availability={availability}
            onChangeDates={handleChangeDates}
            onReserveRoom={(roomKey) => handleOpenBooking(roomKey, checkIn, checkOut)}
            onAskChatAboutRoom={handleAskChatAboutRoom}
          />
        )}

        {activeTab === 'reservas' && (
          <ReservationsPanel
            reservations={reservations}
            loading={loadingReservations}
            onDeleteReservation={handleDeleteReservation}
            onNewReservation={() => handleOpenBooking('doble')}
          />
        )}

        {activeTab === 'trazabilidad' && <TraceabilityView />}
      </main>

      <footer className="border-t border-[#DCE3DF] bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-4 py-5 text-xs text-[#52605A] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            Hotel Montaña Verde · Asistente de alojamiento y alimentación
          </span>
          <span>
            Tratamiento de datos conforme a Ley 1581 de 2012 · Prototipo sin pasarela bancaria
          </span>
        </div>
      </footer>

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialRoomKey={bookingRoomKey}
        initialCheckIn={bookingCheckIn}
        initialCheckOut={bookingCheckOut}
        initialMealPlan={bookingMealPlan}
        onReservationCreated={handleReservationCreated}
      />
    </div>
  );
}
