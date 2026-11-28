import React from 'react';
import { Calendar, Check, Users, Utensils } from 'lucide-react';
import {
  HABITACIONES,
  HOTEL,
  HOTEL_MEDIA,
  PLANES_ALIMENTACION,
  RoomKey,
} from '../shared/hotelConfig';
import {
  formatCop,
  formatDisplayDate,
  RoomAvailabilityItem,
} from '../shared/chatbotEngine';

interface RoomsCatalogProps {
  checkIn: string;
  checkOut: string;
  nights: number;
  availability: RoomAvailabilityItem[];
  onChangeDates: (checkIn: string, checkOut: string) => void;
  onReserveRoom: (roomKey: RoomKey) => void;
  onAskChatAboutRoom: (roomKey: RoomKey) => void;
}

export const RoomsCatalog: React.FC<RoomsCatalogProps> = ({
  checkIn,
  checkOut,
  nights,
  availability,
  onChangeDates,
  onReserveRoom,
  onAskChatAboutRoom,
}) => {
  return (
    <div className="space-y-12">
      <section className="flex flex-col gap-6 border-b border-[#DCE3DF] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#52605A]">
            HU05 · Alojamiento y servicios
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#14221C] sm:text-4xl text-balance">
            Habitaciones en medio del bosque de niebla
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#52605A]">
            Tarifas por noche en pesos colombianos con disponibilidad en tiempo real. Selecciona tus fechas para comprobar unidades libres sin superposiciones.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#DCE3DF] bg-white p-4">
          <div>
            <label
              htmlFor="catalog-checkin"
              className="block text-xs font-medium text-[#52605A]"
            >
              Entrada
            </label>
            <input
              id="catalog-checkin"
              type="date"
              value={checkIn}
              onChange={(e) => onChangeDates(e.target.value, checkOut)}
              className="mt-1 rounded-lg border border-[#CFD8D3] px-3 py-2 font-mono text-xs text-[#14221C] focus:border-[#173F35] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="catalog-checkout"
              className="block text-xs font-medium text-[#52605A]"
            >
              Salida
            </label>
            <input
              id="catalog-checkout"
              type="date"
              value={checkOut}
              onChange={(e) => onChangeDates(checkIn, e.target.value)}
              className="mt-1 rounded-lg border border-[#CFD8D3] px-3 py-2 font-mono text-xs text-[#14221C] focus:border-[#173F35] focus:outline-none"
            />
          </div>
          <div className="pb-2 pl-1 font-mono text-xs text-[#35453E]">
            {nights > 0 ? `${nights} noche${nights > 1 ? 's' : ''}` : 'Rango inválido'}
          </div>
        </div>
      </section>

      <section aria-label="Catálogo de habitaciones" className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {Object.values(HABITACIONES).map((room) => {
          const avail = availability.find((a) => a.roomKey === room.key);
          const isAvailable = avail ? avail.isAvailable : true;
          const remaining = avail ? avail.availableUnits : room.unidadesTotales;

          return (
            <article
              key={room.key}
              className="flex flex-col overflow-hidden rounded-xl border border-[#DCE3DF] bg-white"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E7ECE8]">
                <img
                  src={room.imagen}
                  alt={`${room.nombre} en Hotel Montaña Verde`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-display text-xl font-semibold text-[#14221C]">
                      {room.nombre}
                    </h2>
                    <span className="font-mono text-sm font-semibold text-[#173F35]">
                      {formatCop(room.precio)}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#52605A]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {room.capacidad} {room.capacidad === 1 ? 'persona' : 'personas'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{room.areaM2} m²</span>
                    <span aria-hidden="true">·</span>
                    <span>{room.cama}</span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#52605A]">
                    {room.subtitulo}
                  </p>

                  <ul className="mt-4 space-y-1.5 border-t border-[#ECEFED] pt-4 text-sm text-[#35453E]">
                    {room.servicios.map((servicio) => (
                      <li key={servicio} className="flex items-center gap-2">
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[#173F35]"
                          aria-hidden="true"
                        />
                        <span>{servicio}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 border-t border-[#ECEFED] pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#52605A]">
                      {formatDisplayDate(checkIn)} – {formatDisplayDate(checkOut)}
                    </span>
                    <span
                      className={`font-medium ${
                        isAvailable ? 'text-[#173F35]' : 'text-[#8F2424]'
                      }`}
                    >
                      {isAvailable
                        ? `${remaining} disponible${remaining > 1 ? 's' : ''}`
                        : 'Completa en estas fechas'}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={!isAvailable || nights <= 0}
                      onClick={() => onReserveRoom(room.key)}
                      className="flex-1 rounded-lg bg-[#173F35] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#235A4B] disabled:cursor-not-allowed disabled:bg-[#B8C4BE]"
                    >
                      {isAvailable ? 'Reservar' : 'No disponible'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskChatAboutRoom(room.key)}
                      className="rounded-lg border border-[#CFD8D3] px-3.5 py-2.5 text-sm font-medium text-[#35453E] transition-colors hover:bg-[#F7F8F6] whitespace-nowrap shrink-0"
                    >
                      Cotizar en chat
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section
        aria-label="Alimentación y horarios"
        className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-[#DCE3DF] bg-white lg:grid-cols-12"
      >
        <div className="lg:col-span-5">
          <img
            src={HOTEL_MEDIA.restaurante}
            alt="Terraza del restaurante y desayuno campestre en Hotel Montaña Verde"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover lg:h-full"
          />
        </div>
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-[#52605A]">
              HU01 · HU02 · Restaurante y horarios
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#14221C]">
              Gastronomía regional y horarios de servicio
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52605A]">
              El desayuno puede añadirse al momento de reservar según la tarifa elegida o solicitarse a la carta durante el horario de restaurante.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#ECEFED] py-4 sm:grid-cols-4">
              <div>
                <div className="text-xs text-[#52605A]">Check-in</div>
                <div className="mt-1 font-mono text-base font-semibold text-[#14221C]">
                  {HOTEL.check_in}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#52605A]">Check-out</div>
                <div className="mt-1 font-mono text-base font-semibold text-[#14221C]">
                  {HOTEL.check_out}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#52605A]">Desayuno</div>
                <div className="mt-1 font-mono text-base font-semibold text-[#14221C]">
                  {HOTEL.desayuno}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#52605A]">Restaurante</div>
                <div className="mt-1 font-mono text-base font-semibold text-[#14221C]">
                  {HOTEL.restaurante}
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {Object.values(PLANES_ALIMENTACION).map((plan) => (
                <div
                  key={plan.key}
                  className="rounded-lg border border-[#ECEFED] bg-[#F7F8F6] p-4"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#14221C]">
                    <Utensils className="h-3.5 w-3.5 text-[#173F35]" aria-hidden="true" />
                    <span>{plan.nombre}</span>
                  </div>
                  <div className="mt-1 font-mono text-xs font-medium text-[#173F35]">
                    {plan.precioPorPersonaNoche === 0
                      ? 'Sin cargo adicional'
                      : `+${formatCop(plan.precioPorPersonaNoche)} / persona / noche`}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#52605A]">
                    {plan.descripcion}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-[#52605A]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {HOTEL.politicaCancelacion}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
