import { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Agenda from './components/Agenda';
import Pacientes from './components/Patients';
import Historial from './components/Historial';
import Configuracion from './components/Configuracion';
import Perfil from './components/Perfil';
import Login from './components/Login';
import Onboarding from './components/Onboarding';
import './App.css';

const TAB_TITLES = {
  inicio: 'Inicio',
  agenda: 'Agenda',
  pacientes: 'Pacientes',
  historial: 'Historial Clínico',
  configuracion: 'Configuración',
  perfil: 'Perfil',
};

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inicio');
  const [recordatoriosActivos, setRecordatoriosActivos] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [historialPatientId, setHistorialPatientId] = useState(null);
  const [profile, setProfile] = useState(null);
  const [equipo, setEquipo] = useState([]);
  const [viewingProfessionalId, setViewingProfessionalId] = useState(null);

  const handleSelectProfile = (selectedProfile) => {
    setProfile(selectedProfile);
    if (selectedProfile?.id) {
      setViewingProfessionalId(selectedProfile.id);
      localStorage.setItem('active_profile_id', selectedProfile.id);
    }
  };

  const fetchEquipo = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, specialty, user_id')
      .or(`user_id.eq.${userId},id.eq.${userId}`);

    if (error) {
      console.error('Error al cargar equipo/perfiles:', error.message);
      setEquipo([]);
    } else {
      setEquipo(data || []);
      const savedProfileId = localStorage.getItem('active_profile_id');
      const active = (data || []).find((p) => p.id === savedProfileId);
      if (active) {
        setProfile(active);
        setViewingProfessionalId(active.id);
      }
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user?.id) {
        fetchEquipo(session.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
      if (session?.user?.id) {
        fetchEquipo(session.user.id);
      } else {
        setProfile(null);
        setEquipo([]);
        localStorage.removeItem('active_profile_id');
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchEquipo]);

  const handleLogout = async () => {
    localStorage.removeItem('active_profile_id');
    setProfile(null);
    await supabase.auth.signOut();
  };

  const goToHistorialDePaciente = (patientId) => {
    setHistorialPatientId(patientId);
    setActiveTab('historial');
  };

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-50 font-sans text-slate-600">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          <span className="text-xs font-medium text-slate-500">Cargando panel...</span>
        </div>
      </div>
    );
  }

  if (!session) return <Login />;

  if (!profile) {
    return (
      <Onboarding
        session={session}
        onCompleted={(profesionalSeleccionado) => handleSelectProfile(profesionalSeleccionado)}
      />
    );
  }

  const mostrarSelectorEquipo = equipo.length > 1;
  const viendoOtroProfesional = viewingProfessionalId && viewingProfessionalId !== profile.id;
  const nombreProfesionalActivo = equipo.find((p) => p.id === viewingProfessionalId)?.full_name;

  return (
    <div className="flex min-h-dvh bg-slate-50/80 font-sans text-slate-900 antialiased">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        equipo={equipo}
        profile={profile}
        viewingProfessionalId={viewingProfessionalId}
        onSelectProfile={handleSelectProfile}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-black text-white shadow-xs md:hidden">
              P
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                {TAB_TITLES[activeTab] || 'Panel'}
              </h1>
              <p className="truncate text-[11px] font-medium text-slate-400 md:hidden">
                {nombreProfesionalActivo || profile.full_name || session.user.email}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {mostrarSelectorEquipo && (
              <select
                value={viewingProfessionalId || profile.id}
                onChange={(e) => {
                  const p = equipo.find((item) => item.id === e.target.value);
                  if (p) handleSelectProfile(p);
                }}
                className="max-w-[140px] truncate rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-sky-600 sm:max-w-[200px]"
              >
                {equipo.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id === profile.id ? `${p.full_name || 'Mi Perfil'} (Yo)` : p.full_name || 'Sin nombre'}
                  </option>
                ))}
              </select>
            )}

            <span className="hidden max-w-[200px] truncate text-xs font-medium text-slate-500 md:inline">
              {profile.full_name || session.user.email}
            </span>

            <button
              onClick={handleLogout}
              className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer md:inline-flex"
            >
              Salir
            </button>
          </div>
        </header>

        {viendoOtroProfesional && (
          <div className="border-b border-amber-200/80 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 sm:px-6">
            Viendo agenda de <strong>{nombreProfesionalActivo}</strong>.{' '}
            <button
              onClick={() => handleSelectProfile(profile)}
              className="font-bold underline underline-offset-2 hover:text-amber-950 cursor-pointer"
            >
              Volver a mi perfil
            </button>
          </div>
        )}

        <main
          key={activeTab}
          className="mx-auto w-full max-w-5xl flex-1 px-3.5 pt-4 pb-24 sm:px-6 sm:pt-6 md:pb-10 lg:px-8"
        >
          {activeTab === 'inicio' && (
            <Dashboard
              session={session}
              professionalId={viewingProfessionalId}
              recordatoriosActivos={recordatoriosActivos}
              onNavigate={setActiveTab}
              profile={profile}
            />
          )}
          {activeTab === 'agenda' && (
            <Agenda
              session={session}
              professionalId={viewingProfessionalId}
              recordatoriosActivos={recordatoriosActivos}
              profile={profile}
            />
          )}
          {activeTab === 'pacientes' && (
            <Pacientes
              session={session}
              professionalId={viewingProfessionalId}
              onVerHistorial={goToHistorialDePaciente}
            />
          )}
          {activeTab === 'historial' && (
            <Historial
              session={session}
              professionalId={viewingProfessionalId}
              initialPatientId={historialPatientId}
              onPatientChange={setHistorialPatientId}
              profile={profile}
            />
          )}
          {activeTab === 'configuracion' && (
            <Configuracion
              session={session}
              profile={profile}
              recordatoriosActivos={recordatoriosActivos}
              setRecordatoriosActivos={setRecordatoriosActivos}
              onProfileSaved={() => fetchEquipo(session.user.id)}
            />
          )}
          {activeTab === 'perfil' && (
            <Perfil session={session} onProfileSaved={() => fetchEquipo(session.user.id)} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;