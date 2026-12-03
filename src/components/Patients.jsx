import { useState, useEffect } from 'react'
import { supabase } from '../supabase'

export default function Patients({ session, professionalId, onVerHistorial }) {
  const activeProfessionalId = professionalId || session?.user?.id

  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [formData, setFormData] = useState({
    full_name: '',
    rut: '',
    phone: '',
    email: '',
    medical_history: '',
    allergies: '',
  })
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    if (activeProfessionalId) fetchPatients()
  }, [activeProfessionalId])

  const fetchPatients = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .eq('professional_id', activeProfessionalId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error al cargar pacientes:', error.message)
    } else {
      setPatients(data || [])
    }
    setLoading(false)
  }

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleAddPatient = async (e) => {
    e.preventDefault()
    setMensaje('')

    const newPatient = {
      full_name: formData.full_name,
      professional_id: activeProfessionalId,
    }

    if (formData.rut) newPatient.rut = formData.rut
    if (formData.phone) newPatient.phone = formData.phone
    if (formData.email) newPatient.email = formData.email
    if (formData.medical_history) newPatient.medical_history = formData.medical_history
    if (formData.allergies) newPatient.allergies = formData.allergies

    const { error } = await supabase.from('patients').insert([newPatient])

    if (error) {
      setMensaje('Error al registrar paciente: ' + error.message)
    } else {
      setMensaje('Paciente registrado con éxito.')
      setFormData({
        full_name: '',
        rut: '',
        phone: '',
        email: '',
        medical_history: '',
        allergies: '',
      })
      fetchPatients()
      setTimeout(() => {
        setShowForm(false)
        setMensaje('')
      }, 800)
    }
  }

  const pacientesFiltrados = patients.filter((p) => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return true
    return (
      p.full_name?.toLowerCase().includes(q) ||
      p.rut?.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight text-slate-900">Pacientes</h3>
          <p className="text-xs text-slate-500">Directorio y acceso rápido a fichas clínicas.</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="w-full rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 active:scale-[0.98] cursor-pointer sm:w-auto sm:py-2.5"
        >
          + Nuevo Paciente
        </button>
      </div>

      {/* Buscador sticky en móvil */}
      <div className="relative">
        <svg
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, RUN o teléfono..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-base font-medium text-slate-900 shadow-2xs outline-none focus:border-sky-600 sm:max-w-md sm:text-xs"
        />
      </div>

      {/* Listado */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-6">
        <div className="mb-3.5 flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Registrados ({pacientesFiltrados.length})
          </h4>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : pacientesFiltrados.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
            <p className="text-xs font-medium text-slate-500">
              {patients.length === 0
                ? 'Aún no tienes pacientes registrados.'
                : 'No se encontraron coincidencias.'}
            </p>
          </div>
        ) : (
          <>
            {/* Vista tarjetas en móvil / tablet */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:hidden">
              {pacientesFiltrados.map((patient) => {
                const inicial = (patient.full_name || '?').trim().charAt(0).toUpperCase()
                return (
                  <div
                    key={patient.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-black text-sky-800">
                        {inicial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-slate-900 capitalize">
                          {patient.full_name}
                        </p>
                        <div className="mt-1 space-y-0.5 text-xs text-slate-500">
                          {patient.rut && <p>RUN: {patient.rut}</p>}
                          {patient.phone && (
                            <p>
                              Tel:{' '}
                              <a href={`tel:${patient.phone}`} className="font-semibold text-sky-700">
                                {patient.phone}
                              </a>
                            </p>
                          )}
                          {!patient.rut && !patient.phone && <p className="italic text-slate-400">Sin datos extra</p>}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onVerHistorial?.(patient.id)}
                      className="mt-3 w-full rounded-xl border border-sky-200 bg-white py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-50 active:scale-[0.99] cursor-pointer"
                    >
                      Ver ficha clínica →
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Tabla en escritorio */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">RUN</th>
                    <th className="px-4 py-3">Teléfono</th>
                    <th className="px-4 py-3">Correo</th>
                    <th className="px-4 py-3 text-right">Ficha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pacientesFiltrados.map((patient) => (
                    <tr key={patient.id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-slate-900 capitalize">{patient.full_name}</td>
                      <td className="px-4 py-3">{patient.rut || '—'}</td>
                      <td className="px-4 py-3">{patient.phone || '—'}</td>
                      <td className="px-4 py-3">{patient.email || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => onVerHistorial?.(patient.id)}
                          className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 cursor-pointer"
                        >
                          Ver historial
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal Bottom-Sheet para Nuevo Paciente */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowForm(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-extrabold text-slate-900">Nuevo Paciente</h4>
              <button
                onClick={() => setShowForm(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddPatient} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Nombre Completo *</label>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleInputChange}
                  required
                  placeholder="Ej. Juan Pérez"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-semibold text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">RUN / ID</label>
                <input
                  type="text"
                  name="rut"
                  value={formData.rut}
                  onChange={handleInputChange}
                  placeholder="12.345.678-9"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-semibold text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Teléfono</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+56912345678"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-semibold text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Correo</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="correo@ejemplo.com"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-semibold text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Alergias</label>
                <input
                  type="text"
                  name="allergies"
                  value={formData.allergies}
                  onChange={handleInputChange}
                  placeholder="Ej. Penicilina, látex..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-semibold text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">Antecedentes Médicos</label>
                <textarea
                  name="medical_history"
                  value={formData.medical_history}
                  onChange={handleInputChange}
                  rows="2"
                  placeholder="Diabetes, hipertensión, etc."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-semibold text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
              </div>

              {mensaje && (
                <p
                  className={`text-center text-xs font-bold sm:col-span-2 ${
                    mensaje.includes('éxito') ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {mensaje}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-3 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 py-3 text-xs font-bold text-white shadow-xs hover:bg-sky-700 cursor-pointer"
                >
                  Guardar Paciente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}