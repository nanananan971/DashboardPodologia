const ICONS = {
  inicio: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  agenda: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  pacientes: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  historial: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  configuracion: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  perfil: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
};

const MENU_ITEMS = [
  { id: 'inicio', label: 'Inicio', shortLabel: 'Inicio' },
  { id: 'agenda', label: 'Agenda', shortLabel: 'Agenda' },
  { id: 'pacientes', label: 'Pacientes', shortLabel: 'Pacientes' },
  { id: 'historial', label: 'Historial Clínico', shortLabel: 'Historial' },
  { id: 'configuracion', label: 'Configuración', shortLabel: 'Ajustes' },
  { id: 'perfil', label: 'Perfil', shortLabel: 'Perfil' },
];

const MOBILE_PRIMARY_TABS = ['inicio', 'agenda', 'pacientes', 'historial'];

const NavButton = ({ item, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-xs font-bold transition-all cursor-pointer ${
      isActive
        ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    }`}
  >
    <span className={isActive ? 'text-sky-600' : 'text-slate-400'}>{ICONS[item.id]}</span>
    <span>{item.label}</span>
  </button>
);

export default function Sidebar({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  profile,
  onLogout,
}) {
  const isSecondaryActive = activeTab === 'configuracion' || activeTab === 'perfil';

  return (
    <>
      {/* Sidebar fijo en escritorio */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between border-r border-slate-200/80 bg-white p-4 md:flex">
        <div>
          <div className="mb-6 flex items-center gap-3 px-2 pt-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-sm font-black text-white shadow-xs">
              P
            </div>
            <div className="min-w-0">
              <span className="block truncate text-xs font-extrabold tracking-wide text-slate-900 uppercase">
                PodoCore
              </span>
              <span className="block truncate text-[11px] font-medium text-slate-400">
                Gestión Podológica
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {MENU_ITEMS.map((item) => (
              <NavButton
                key={item.id}
                item={item}
                isActive={activeTab === item.id}
                onClick={() => setActiveTab(item.id)}
              />
            ))}
          </nav>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="truncate text-xs font-bold text-slate-800">
              {profile?.full_name || 'Profesional'}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {profile?.clinic_name || 'Consulta Podológica'}
            </p>
          </div>
        </div>
      </aside>

      {/* Barra de navegación inferior fija en móvil (Thumb-zone) */}
      <nav
        aria-label="Navegación principal móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {MOBILE_PRIMARY_TABS.map((tabId) => {
            const item = MENU_ITEMS.find((m) => m.id === tabId);
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                onClick={() => {
                  setActiveTab(tabId);
                  setIsOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors cursor-pointer ${
                  isActive ? 'text-sky-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-sky-100/80 text-sky-700' : ''
                  }`}
                >
                  {ICONS[tabId]}
                </span>
                <span className={`text-[10px] leading-none ${isActive ? 'font-extrabold' : 'font-semibold'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            onClick={() => setIsOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors cursor-pointer ${
              isSecondaryActive || isOpen ? 'text-sky-600' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <span
              className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                isSecondaryActive || isOpen ? 'bg-sky-100/80 text-sky-700' : ''
              }`}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </span>
            <span className={`text-[10px] leading-none ${isSecondaryActive ? 'font-extrabold' : 'font-semibold'}`}>
              Más
            </span>
          </button>
        </div>
      </nav>

      {/* Cajón inferior móvil (Ajustes, Perfil, Salir) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/40 backdrop-blur-xs md:hidden"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200" />

            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-900">
                  {profile?.full_name || 'Mi Cuenta'}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {profile?.clinic_name || 'Gestión Podológica'}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5">
              {MENU_ITEMS.filter((i) => !MOBILE_PRIMARY_TABS.includes(i.id)).map((item) => (
                <NavButton
                  key={item.id}
                  item={item}
                  isActive={activeTab === item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsOpen(false);
                  }}
                />
              ))}
            </div>

            {onLogout && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-xs font-bold text-red-600 transition active:scale-[0.99] cursor-pointer"
              >
                Cerrar sesión
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}