import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  HABITACIONES,
  HOTEL,
  MealPlanKey,
  PLANES_ALIMENTACION,
  Reservation,
  RoomKey,
} from '../shared/hotelConfig';
import {
  calculateQuote,
  diffDaysIso,
  formatCop,
  formatDisplayDate,
} from '../shared/chatbotEngine';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRoomKey: RoomKey;
  initialCheckIn: string;
  initialCheckOut: string;
  initialMealPlan?: MealPlanKey;
  onReservationCreated: (reservation: Reservation) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  initialRoomKey,
  initialCheckIn,
  initialCheckOut,
  initialMealPlan = 'desayuno_incluido',
  onReservationCreated,
}) => {
  const [roomKey, setRoomKey] = useState<RoomKey>(initialRoomKey);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(HABITACIONES[initialRoomKey].capacidad);
  const [mealPlan, setMealPlan] = useState<MealPlanKey>(initialMealPlan);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedReservation, setConfirmedReservation] =
    useState<Reservation | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRoomKey(initialRoomKey);
      setCheckIn(initialCheckIn);
      setCheckOut(initialCheckOut);
      setGuests(HABITACIONES[initialRoomKey].capacidad);
      setMealPlan(initialMealPlan);
      setErrorMsg(null);
      setConfirmedReservation(null);
    }
  }, [isOpen, initialRoomKey, initialCheckIn, initialCheckOut, initialMealPlan]);

  if (!isOpen) return null;

  const selectedRoom = HABITACIONES[roomKey];
  const nights = diffDaysIso(checkIn, checkOut);
  const validNights = nights > 0 && nights <= 30 ? nights : 1;
  const quote = calculateQuote(roomKey, validNights, guests, mealPlan);

  const handleRoomChange = (nextKey: RoomKey) => {
    setRoomKey(nextKey);
    const maxCap = HABITACIONES[nextKey].capacidad;
    if (guests > maxCap) {
      setGuests(maxCap);
    }
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (nights <= 0) {
      setErrorMsg('La fecha de salida debe ser posterior a la fecha de entrada.');
      return;
    }
    if (guestName.trim().length < 2) {
      setErrorMsg('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (!privacyConsent) {
      setErrorMsg(
        'Debes aceptar el tratamiento de datos personales (Ley 1581 de 2012) para confirmar.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomKey,
          checkIn,
          checkOut,
          guests,
          mealPlan,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          guestPhone: guestPhone.trim(),
          notes: notes.trim(),
          privacyConsent,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'No fue posible registrar la reserva.');
        return;
      }
      setConfirmedReservation(data.reservation);
      onReservationCreated(data.reservation);
    } catch {
      setErrorMsg('Error de conexión al registrar la reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221C]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#DCE3DF] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#ECEFED] px-6 py-4">
          <div>
            <h2
              id="booking-modal-title"
              className="font-display text-xl font-semibold text-[#14221C]"
            >
              {confirmedReservation
                ? 'Reserva confirmada'
                : 'Registrar reserva en Hotel Montaña Verde'}
            </h2>
            <p className="mt-0.5 text-xs text-[#52605A]">
              Verificación en tiempo real contra reservas existentes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de reserva"
            className="rounded-lg p-2 text-[#52605A] transition-colors hover:bg-[#EFF3F0] hover:text-[#14221C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedReservation ? (
          <div className="space-y-6 p-6">
            <div className="rounded-lg border border-[#C6DDD3] bg-[#F1F7F4] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#173F35]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-[#14221C]">
                    Tu estadía quedó registrada con el código{' '}
                    <span className="font-mono text-[#173F35]">
                      {confirmedReservation.codigo}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-[#52605A]">
                    Las fechas del{' '}
                    <span className="font-mono">
                      {formatDisplayDate(confirmedReservation.checkIn)}
                    </span>{' '}
                    al{' '}
                    <span className="font-mono">
                      {formatDisplayDate(confirmedReservation.checkOut)}
                    </span>{' '}
                    ya bloquean automáticamente esa unidad para evitar reservas superpuestas.
                  </p>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-4 border-y border-[#ECEFED] py-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-[#52605A]">Huésped titular</dt>
                <dd className="mt-0.5 font-medium text-[#14221C]">
                  {confirmedReservation.guestName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52605A]">Habitación y ocupación</dt>
                <dd className="mt-0.5 font-medium text-[#14221C]">
                  {HABITACIONES[confirmedReservation.roomKey].nombre} ·{' '}
                  {confirmedReservation.guests} persona(s)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52605A]">Plan de alimentación</dt>
                <dd className="mt-0.5 font-medium text-[#14221C]">
                  {PLANES_ALIMENTACION[confirmedReservation.mealPlan].nombre}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52605A]">Total estimado</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#173F35]">
                  {formatCop(confirmedReservation.totalCop)}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#173F35] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#235A4B]"
              >
                Volver al asistente
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#8F2424]"
              >
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-room"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Categoría de habitación
                </label>
                <select
                  id="booking-room"
                  value={roomKey}
                  onChange={(e) => handleRoomChange(e.target.value as RoomKey)}
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] bg-white px-3 py-2.5 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                >
                  {Object.values(HABITACIONES).map((room) => (
                    <option key={room.key} value={room.key}>
                      {room.nombre} ({formatCop(room.precio)}/noche)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="booking-guests"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Huéspedes (máx. {selectedRoom.capacidad})
                </label>
                <select
                  id="booking-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] bg-white px-3 py-2.5 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                >
                  {Array.from({ length: selectedRoom.capacidad }, (_, i) => i + 1).map(
                    (num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? 'persona' : 'personas'}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="booking-checkin"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Fecha de entrada (Check-in {HOTEL.check_in})
                </label>
                <input
                  id="booking-checkin"
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] bg-white px-3 py-2.5 font-mono text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-checkout"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Fecha de salida (Check-out {HOTEL.check_out})
                </label>
                <input
                  id="booking-checkout"
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] bg-white px-3 py-2.5 font-mono text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#35453E]">
                Plan de alimentación
              </span>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {Object.values(PLANES_ALIMENTACION).map((plan) => {
                  const selected = mealPlan === plan.key;
                  return (
                    <button
                      key={plan.key}
                      type="button"
                      onClick={() => setMealPlan(plan.key)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#173F35] bg-[#F1F7F4]'
                          : 'border-[#DCE3DF] bg-white hover:border-[#B6C4BD]'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#14221C]">
                        {plan.nombre}
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#52605A]">
                        {plan.precioPorPersonaNoche === 0
                          ? 'Incluido en base'
                          : `+${formatCop(plan.precioPorPersonaNoche)}/p/n`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-name"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Nombre completo del titular
                </label>
                <input
                  id="booking-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Ej. Andrés Felipe Morales"
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] px-3 py-2.5 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-email"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Correo electrónico
                </label>
                <input
                  id="booking-email"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="nombre@ejemplo.com"
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] px-3 py-2.5 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Teléfono (opcional)
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+57 300 000 0000"
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] px-3 py-2.5 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-notes"
                  className="block text-xs font-medium text-[#35453E]"
                >
                  Notas o requerimientos (opcional)
                </label>
                <input
                  id="booking-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Llegada tarde o dieta vegetariana"
                  className="mt-1.5 w-full rounded-lg border border-[#CFD8D3] px-3 py-2.5 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-lg border border-[#DCE3DF] bg-[#F7F8F6] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-[#52605A]">
                  Alojamiento ({validNights}{' '}
                  {validNights === 1 ? 'noche' : 'noches'})
                </span>
                <span className="font-mono text-[#14221C]">
                  {formatCop(quote.lodgingTotal)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-[#52605A]">
                  Alimentación ({quote.mealPlanName} · {guests} pers.)
                </span>
                <span className="font-mono text-[#14221C]">
                  {formatCop(quote.mealsTotal)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#DCE3DF] pt-2.5 text-base font-semibold text-[#14221C]">
                <span>Total estimado</span>
                <span className="font-mono text-[#173F35]">
                  {formatCop(quote.grandTotal)}
                </span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#52605A]">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#CFD8D3] accent-[#173F35]"
              />
              <span>
                Autorizo el tratamiento de mis datos personales únicamente para gestionar esta simulación/reserva en Hotel Montaña Verde conforme a la{' '}
                <strong className="font-semibold text-[#14221C]">
                  Ley 1581 de 2012 (Colombia)
                </strong>
                . No ingreses datos bancarios ni contraseñas.
              </span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#CFD8D3] px-4 py-2.5 text-sm font-medium text-[#35453E] transition-colors hover:bg-[#F7F8F6]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#173F35] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#235A4B] disabled:opacity-60"
              >
                {submitting ? 'Verificando fechas...' : 'Confirmar reserva'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
