import React from 'react';
import { CalendarCheck2 } from 'lucide-react';

export type ActiveTab = 'asistente' | 'habitaciones' | 'reservas' | 'trazabilidad';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenBooking: () => void;
  reservationCount: number;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'asistente', label: 'Asistente' },
  { id: 'habitaciones', label: 'Habitaciones' },
  { id: 'reservas', label: 'Reservas' },
  { id: 'trazabilidad', label: 'Trazabilidad' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenBooking,
  reservationCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE3DF] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-2.5 sm:gap-8 sm:px-6 sm:py-3.5 lg:px-8">
        {/* Zona 1: Marca en una sola línea */}
        <button
          type="button"
          onClick={() => onSelectTab('asistente')}
          className="font-display text-left text-base font-semibold tracking-tight text-[#14221C] whitespace-nowrap shrink-0 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173F35]"
        >
          Hotel Montaña Verde
        </button>

        {/* Zona 2: Enlaces de navegación en una sola línea */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173F35] ${
                  isActive
                    ? 'text-[#173F35]'
                    : 'text-[#52605A] hover:text-[#14221C]'
                }`}
              >
                {item.id === 'reservas'
                  ? `${item.label} (${reservationCount})`
                  : item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#173F35]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zona 3: Acción primaria única */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#173F35] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#235A4B] whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F35]"
          >
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Reservar</span>
            <span className="hidden sm:inline">Reservar estadía</span>
          </button>
        </div>
      </div>

      {/* Navegación compacta para móvil (<768px) */}
      <nav
        aria-label="Navegación móvil"
        className="grid grid-cols-4 gap-1 border-t border-[#ECEFED] px-3 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`rounded-md px-1.5 py-1.5 text-center text-[11px] font-medium whitespace-nowrap truncate transition-colors ${
                isActive
                  ? 'bg-[#173F35] text-white'
                  : 'text-[#52605A] hover:bg-[#EFF3F0] hover:text-[#14221C]'
              }`}
            >
              {item.id === 'reservas'
                ? `${item.label} (${reservationCount})`
                : item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
