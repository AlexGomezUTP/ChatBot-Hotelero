import React, { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import {
  HABITACIONES,
  HOTEL,
  PLANES_ALIMENTACION,
  Reservation,
} from '../shared/hotelConfig';
import { diffDaysIso, formatCop, formatDisplayDate } from '../shared/chatbotEngine';

interface ReservationsPanelProps {
  reservations: Reservation[];
  loading: boolean;
  onDeleteReservation: (id: string) => Promise<void>;
  onNewReservation: () => void;
}

export const ReservationsPanel: React.FC<ReservationsPanelProps> = ({
  reservations,
  loading,
  onDeleteReservation,
  onNewReservation,
}) => {
  const [query, setQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState<string>('todas');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = reservations.filter((r) => {
    const matchesRoom = roomFilter === 'todas' || r.roomKey === roomFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.codigo.toLowerCase().includes(q) ||
      r.guestName.toLowerCase().includes(q) ||
      r.guestEmail.toLowerCase().includes(q);
    return matchesRoom && matchesQuery;
  });

  const handleDelete = async (res: Reservation) => {
    setDeletingId(res.id);
    try {
      await onDeleteReservation(res.id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#DCE3DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#52605A]">
            Control de ocupación · Prevención de superposiciones
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#14221C]">
            Reservas registradas
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#52605A]">
            Cada reserva confirmada bloquea inventario en las fechas correspondientes. Puedes cancelar o suprimir datos conforme a la Ley 1581 de 2012.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewReservation}
          className="inline-flex items-center gap-2 rounded-lg bg-[#173F35] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#235A4B] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nueva reserva</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A73]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por código HMV o huésped..."
            aria-label="Buscar reservas"
            className="w-full rounded-lg border border-[#CFD8D3] bg-white py-2 pl-9 pr-3 text-sm text-[#14221C] focus:border-[#173F35] focus:outline-none"
          />
        </div>

        <div
          className="flex items-center gap-1 rounded-lg bg-[#ECEFED] p-1"
          role="group"
          aria-label="Filtrar por tipo de habitación"
        >
          {[
            { key: 'todas', label: 'Todas' },
            { key: 'individual', label: 'Individual' },
            { key: 'doble', label: 'Doble' },
            { key: 'familiar', label: 'Familiar' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRoomFilter(opt.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                roomFilter === opt.key
                  ? 'bg-white text-[#14221C] shadow-xs'
                  : 'text-[#52605A] hover:text-[#14221C]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 rounded-xl border border-[#DCE3DF] bg-white p-6">
          <div className="h-10 animate-pulse rounded bg-[#ECEFED]" />
          <div className="h-10 animate-pulse rounded bg-[#ECEFED]" />
          <div className="h-10 animate-pulse rounded bg-[#ECEFED]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DCE3DF] bg-white p-10 text-center">
          <p className="font-display text-lg font-medium text-[#14221C]">
            No hay reservas para este criterio
          </p>
          <p className="mt-1 text-sm text-[#52605A]">
            Prueba limpiar el filtro de búsqueda o registra una nueva estadía.
          </p>
          <button
            type="button"
            onClick={onNewReservation}
            className="mt-4 rounded-lg bg-[#173F35] px-4 py-2 text-sm font-medium text-white hover:bg-[#235A4B]"
          >
            Registrar primera reserva
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#DCE3DF] bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE3DF] bg-[#F7F8F6] text-xs font-medium text-[#52605A]">
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Huésped</th>
                <th className="px-4 py-3">Habitación</th>
                <th className="px-4 py-3">Fechas</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFED]">
              {filtered.map((res) => {
                const nights = diffDaysIso(res.checkIn, res.checkOut);
                return (
                  <tr key={res.id} className="hover:bg-[#FAFBFA]">
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#173F35]">
                      {res.codigo}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#14221C]">{res.guestName}</div>
                      <div className="text-xs text-[#52605A]">{res.guestEmail}</div>
                    </td>
                    <td className="px-4 py-3.5 text-[#35453E]">
                      <div>{HABITACIONES[res.roomKey].nombre}</div>
                      <div className="text-xs text-[#52605A]">
                        {res.guests} {res.guests === 1 ? 'huésped' : 'huéspedes'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#35453E]">
                      <div>
                        {formatDisplayDate(res.checkIn)} → {formatDisplayDate(res.checkOut)}
                      </div>
                      <div className="text-[#52605A]">
                        {nights} noche{nights > 1 ? 's' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#35453E]">
                      {PLANES_ALIMENTACION[res.mealPlan].nombre}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-[#14221C]">
                      {formatCop(res.totalCop)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={deletingId === res.id}
                        onClick={() => handleDelete(res)}
                        aria-label={`Cancelar y eliminar datos de ${res.codigo}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5D4D4] px-2.5 py-1.5 text-xs font-medium text-[#8F2424] transition-colors hover:bg-[#FDF2F2] disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{deletingId === res.id ? 'Eliminando...' : 'Eliminar'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-[#52605A]">{HOTEL.politicaDatos}</p>
    </div>
  );
};
