import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import CitaDetalleModal from './CitaDetalleModal'
import { formatHoraLegible } from '../lib/datetime'

const STATUS_BADGE = {
  confirmed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
  confirmado: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80',
  agendado: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80',
  cancelled: 'bg-red-50 text-red-700 ring-1 ring-red-200/80',
  cancelado: 'bg-red-50 text-red-700 ring-1 ring-red-200/80',
  completado: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
}

const STATUS_LABEL = {
  confirmed: 'Confirmada',
  confirmado: 'Confirmada',
  pending: 'Pendiente',
  agendado: 'Agendada',
  cancelled: 'Cancelada',
  cancelado: 'Cancelada',
  completado: 'Completada',
}

export default function Dashboard({ session, professionalId, onNavigate, profile }) {
  const activeProfessionalId = professionalId || session?.user?.id

  const [appointments, setAppointments] = useState([])
  const [loadingAppts, setLoadingAppts] = useState(true)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [totalPacientes, setTotalPacientes] = useState(null)

  useEffect(() => {
    if (activeProfessionalId) {
      fetchTodayAppointments()
      fetchTotalPacientes()
    }
  }, [activeProfessionalId])

  const fetchTodayAppointments = async () => {
    setLoadingAppts(true)

    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date()
    endOfDay.setHours(23, 59, 59, 999)

    const { data, error } = await supabase
      .from('appointments')
      .select('*, patients (full_name, phone, email)')
      .eq('professional_id', activeProfessionalId)
      .gte('start_time', startOfDay.toISOString())
      .lte('start_time', endOfDay.toISOString())
      .order('start_time', { ascending: true })

    if (error) {
      console.error('Error al cargar citas de hoy:', error.message)
    } else {
      setAppointments(data || [])
    }
    setLoadingAppts(false)
  }

  const fetchTotalPacientes = async () => {
    const { count, error } = await supabase
      .from('patients')
      .select('id', { count: 'exact', head: true })
      .eq('professional_id', activeProfessionalId)

    if (!error) setTotalPacientes(count ?? 0)
  }

  const handleEditFromDetail = () => {
    setSelectedAppointment(null)
    onNavigate?.('agenda')
  }

  const handleCancelFromDetail = async (appointment) => {
    const { error } = await supabase.from('appointments').delete().eq('id', appointment.id)
    if (error) {
      console.error('Error al cancelar la cita:', error.message)
    } else {
      setSelectedAppointment(null)
      fetchTodayAppointments()
    }
  }

  const citasConfirmadasHoy = appointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'confirmado'
  ).length
  const citasPendientesHoy = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'agendado'
  ).length

  const saludo = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Buenos días'
    if (h < 19) return 'Buenas tardes'
    return 'Buenas noches'
  })()

  return (
    <div className="space-y-5">
      {/* Encabezado limpio */}
      <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {saludo}
          </h2>
          <p className="text-xs font-medium capitalize text-slate-500 sm:text-sm">
            {new Date().toLocaleDateString('es-CL', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>
      </div>

      {/* KPIs en 3 columnas compactas también en móvil */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-5">
          <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
            Hoy
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 sm:text-3xl">
              {appointments.length}
            </span>
            <span className="hidden text-xs font-medium text-slate-400 sm:inline">citas</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-5">
          <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
            Conf / Pend
          </span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl font-black text-emerald-600 sm:text-3xl">
              {citasConfirmadasHoy}
            </span>
            <span className="text-xs font-bold text-slate-300">/</span>
            <span className="text-lg font-extrabold text-amber-500 sm:text-2xl">
              {citasPendientesHoy}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-5">
          <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
            Pacientes
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-sky-700 sm:text-3xl">
              {totalPacientes ?? '—'}
            </span>
            <span className="hidden text-xs font-medium text-slate-400 sm:inline">total</span>
          </div>
        </div>
      </div>

      {/* Acciones rápidas en 2 columnas iguales en móvil */}
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
        <button
          onClick={() => onNavigate?.('agenda')}
          className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-3.5 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 active:scale-[0.98] cursor-pointer sm:px-5"
        >
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Agendar cita</span>
        </button>

        <button
          onClick={() => onNavigate?.('pacientes')}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-[0.98] cursor-pointer sm:px-5"
        >
          <svg className="h-4 w-4 shrink-0 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          <span>Nuevo paciente</span>
        </button>
      </div>

      {/* Agenda del día */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div className="mb-3.5 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">Agenda de Hoy</h3>
            <p className="text-[11px] text-slate-400 sm:text-xs">Toca una cita para ver detalles o enviar WhatsApp</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
            {appointments.length}
          </span>
        </div>

        {loadingAppts ? (
          <div className="space-y-2.5">
            <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-10 text-center">
            <p className="text-xs font-bold text-slate-700">Sin citas agendadas para hoy</p>
            <button
              onClick={() => onNavigate?.('agenda')}
              className="mt-2 text-xs font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              Abrir agenda →
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {appointments.map((app) => (
              <button
                key={app.id}
                onClick={() => setSelectedAppointment(app)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3 text-left transition hover:border-sky-300 hover:bg-sky-50/30 active:scale-[0.995] cursor-pointer sm:p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-sky-50 font-mono text-xs font-black text-sky-800 ring-1 ring-sky-200/70">
                    {formatHoraLegible(app.start_time)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-slate-900 capitalize sm:text-sm">
                      {app.patients?.full_name || 'Paciente desconocido'}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          app.modalidad === 'domicilio'
                            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/70'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {app.modalidad === 'domicilio' ? 'Domicilio' : 'Consulta'}
                      </span>
                      {app.servicio && (
                        <span className="truncate text-[11px] font-medium text-slate-500">
                          · {app.servicio}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    STATUS_BADGE[app.status] || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {STATUS_LABEL[app.status] || app.status}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedAppointment && (
        <CitaDetalleModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onEdit={handleEditFromDetail}
          onCancelAppointment={handleCancelFromDetail}
          profile={profile}
        />
      )}
    </div>
  )
}