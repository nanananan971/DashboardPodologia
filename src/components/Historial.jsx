import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { CONDITION_GROUPS } from '../lib/conditions'
import { TREATMENT_GROUPS, PROGRESS_LEVELS } from '../lib/treatments'
import { imprimirFichaPaciente } from '../lib/pdfFicha'
import InformePacienteModal from './InformePacienteModal'

export default function Historial({ session, professionalId, initialPatientId, onPatientChange, profile }) {
  const activeProfessionalId = professionalId || session?.user?.id

  const [patients, setPatients] = useState([])
  const [loadingPatients, setLoadingPatients] = useState(true)
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '')
  const [busqueda, setBusqueda] = useState('')
  const [showMobileSelector, setShowMobileSelector] = useState(!initialPatientId)

  const [notes, setNotes] = useState([])
  const [loadingNotes, setLoadingNotes] = useState(false)
  const [nuevaNota, setNuevaNota] = useState('')
  const [nuevaNotaTratamientos, setNuevaNotaTratamientos] = useState([])
  const [nuevaNotaProgreso, setNuevaNotaProgreso] = useState('en_progreso')
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const [conditions, setConditions] = useState([])
  const [conditionsNotes, setConditionsNotes] = useState('')
  const [treatments, setTreatments] = useState([])
  const [treatmentNotes, setTreatmentNotes] = useState('')
  const [savingFicha, setSavingFicha] = useState(false)
  const [fichaDirty, setFichaDirty] = useState(false)
  const [fichaMensaje, setFichaMensaje] = useState('')

  // Acordeones para no saturar la pantalla del celular
  const [openPatologias, setOpenPatologias] = useState(false)
  const [openTratamientos, setOpenTratamientos] = useState(false)

  const [showInformePacienteModal, setShowInformePacienteModal] = useState(false)

  useEffect(() => {
    if (activeProfessionalId) fetchPatients()
  }, [activeProfessionalId])

  useEffect(() => {
    setSelectedPatientId(initialPatientId || '')
    if (initialPatientId) setShowMobileSelector(false)
  }, [initialPatientId])

  useEffect(() => {
    if (selectedPatientId) {
      fetchNotes(selectedPatientId)
      const paciente = patients.find((p) => p.id === selectedPatientId)
      if (paciente) {
        setConditions(Array.isArray(paciente.conditions) ? paciente.conditions : [])
        setConditionsNotes(paciente.conditions_notes || '')
        setTreatments(Array.isArray(paciente.treatment_recommendations) ? paciente.treatment_recommendations : [])
        setTreatmentNotes(paciente.treatment_notes || '')
      }
    } else {
      setNotes([])
    }
  }, [selectedPatientId, patients])

  const fetchPatients = async () => {
    setLoadingPatients(true)
    const { data, error } = await supabase
      .from('patients')
      .select(
        'id, full_name, rut, phone, email, medical_history, allergies, conditions, conditions_notes, treatment_recommendations, treatment_notes'
      )
      .eq('professional_id', activeProfessionalId)
      .order('full_name', { ascending: true })

    if (error) console.error('Error al cargar pacientes:', error.message)
    setPatients(data || [])
    setLoadingPatients(false)
  }

  const fetchNotes = async (patientId) => {
    setLoadingNotes(true)
    const { data, error } = await supabase
      .from('clinical_notes')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error al cargar historial:', error.message)
    } else {
      setNotes(data || [])
    }
    setLoadingNotes(false)
  }

  const handleSelectPatient = (id) => {
    setSelectedPatientId(id)
    setShowMobileSelector(false)
    onPatientChange?.(id)
    setMensaje('')
    setFichaMensaje('')
    setNuevaNotaTratamientos([])
    setNuevaNotaProgreso('en_progreso')
    setFichaDirty(false)
  }

  const toggleCondition = (key) => {
    setConditions((prev) => (prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key]))
    setFichaDirty(true)
  }

  const toggleTreatment = (key) => {
    setTreatments((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]))
    setFichaDirty(true)
  }

  const toggleNuevaNotaTratamiento = (key) => {
    setNuevaNotaTratamientos((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]))
  }

  const handleGuardarFicha = async () => {
    if (!selectedPatientId) return
    setSavingFicha(true)
    setFichaMensaje('')

    const { error } = await supabase
      .from('patients')
      .update({
        conditions,
        conditions_notes: conditionsNotes.trim() || null,
        treatment_recommendations: treatments,
        treatment_notes: treatmentNotes.trim() || null,
      })
      .eq('id', selectedPatientId)

    if (error) {
      setFichaMensaje('Error al guardar: ' + error.message)
    } else {
      setFichaMensaje('Ficha actualizada.')
      setFichaDirty(false)
      setPatients((prev) =>
        prev.map((p) =>
          p.id === selectedPatientId
            ? {
                ...p,
                conditions,
                conditions_notes: conditionsNotes,
                treatment_recommendations: treatments,
                treatment_notes: treatmentNotes,
              }
            : p
        )
      )
      setTimeout(() => setFichaMensaje(''), 2500)
    }
    setSavingFicha(false)
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    if (!nuevaNota.trim() || !selectedPatientId) return

    setGuardando(true)
    setMensaje('')

    const { error } = await supabase.from('clinical_notes').insert([
      {
        patient_id: selectedPatientId,
        professional_id: activeProfessionalId,
        notes: nuevaNota.trim(),
        treatments_applied: nuevaNotaTratamientos,
        progress_level: nuevaNotaProgreso,
      },
    ])

    if (error) {
      setMensaje('Error al guardar la nota: ' + error.message)
    } else {
      setNuevaNota('')
      setNuevaNotaTratamientos([])
      setNuevaNotaProgreso('en_progreso')
      fetchNotes(selectedPatientId)
    }
    setGuardando(false)
  }

  const handleDeleteNote = async (id) => {
    if (!window.confirm('¿Eliminar esta entrada del historial?')) return
    const { error } = await supabase.from('clinical_notes').delete().eq('id', id)
    if (error) {
      alert('Error al eliminar: ' + error.message)
    } else {
      fetchNotes(selectedPatientId)
    }
  }

  const pacientesFiltrados = patients.filter((p) => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return true
    return p.full_name?.toLowerCase().includes(q) || p.rut?.toLowerCase().includes(q)
  })

  const pacienteActivo = patients.find((p) => p.id === selectedPatientId)
  const totalSesiones = notes.length

  const formatFecha = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleString('es-CL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const treatmentLabel = (key) =>
    TREATMENT_GROUPS.flatMap((g) => g.items).find((t) => t.key === key)?.label || key

  const progressLabel = (val) =>
    PROGRESS_LEVELS.find((p) => p.value === val)?.label || val

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-extrabold tracking-tight text-slate-900">Historial Clínico</h3>
        <p className="text-xs text-slate-500">Ficha podológica, patologías y evolución por sesión.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Selector de pacientes (colapsable en móvil cuando ya hay un paciente elegido) */}
        <div
          className={`rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4 lg:col-span-1 ${
            pacienteActivo && !showMobileSelector ? 'hidden lg:block' : 'block'
          }`}
        >
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar paciente o RUN..."
            className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base font-medium text-slate-800 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
          />

          {loadingPatients ? (
            <div className="space-y-2">
              <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : pacientesFiltrados.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">Sin pacientes coincidentes.</p>
          ) : (
            <div className="max-h-[320px] space-y-1.5 overflow-y-auto lg:max-h-[520px]">
              {pacientesFiltrados.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectPatient(p.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs transition cursor-pointer ${
                    selectedPatientId === p.id
                      ? 'bg-sky-50 font-extrabold text-sky-800 ring-1 ring-sky-200'
                      : 'font-semibold text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate pr-2 capitalize">{p.full_name}</span>
                  {Array.isArray(p.conditions) && p.conditions.length > 0 && (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {p.conditions.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contenido clínico */}
        <div className="space-y-4 lg:col-span-2">
          {!pacienteActivo ? (
            <div className="hidden min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center lg:flex">
              <p className="text-xs font-semibold text-slate-500">
                Selecciona un paciente a la izquierda para revisar su ficha clínica.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Cabecera del paciente + botón cambiar paciente en móvil */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="truncate text-base font-extrabold text-slate-900 capitalize">
                      {pacienteActivo.full_name}
                    </h4>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      {pacienteActivo.rut && <span>RUN: {pacienteActivo.rut}</span>}
                      {pacienteActivo.phone && <span>Tel: {pacienteActivo.phone}</span>}
                    </div>
                  </div>

                  <button
                    onClick={() => setShowMobileSelector(true)}
                    className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer lg:hidden"
                  >
                    Cambiar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:items-center">
                  <button
                    onClick={() => imprimirFichaPaciente(pacienteActivo, notes, profile)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    PDF Ficha Interna
                  </button>
                  <button
                    onClick={() => setShowInformePacienteModal(true)}
                    className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                  >
                    Informe Paciente
                  </button>
                  <span className="col-span-2 text-center text-[11px] font-bold text-slate-400 sm:ml-auto sm:text-right">
                    {totalSesiones} sesión{totalSesiones !== 1 ? 'es' : ''} registrada{totalSesiones !== 1 ? 's' : ''}
                  </span>
                </div>

                {(pacienteActivo.allergies || pacienteActivo.medical_history) && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-2.5 text-xs">
                    {pacienteActivo.allergies && (
                      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-medium text-amber-900">
                        <strong>Alergias:</strong> {pacienteActivo.allergies}
                      </p>
                    )}
                    {pacienteActivo.medical_history && (
                      <p className="rounded-xl bg-slate-50 px-3 py-2 text-slate-700">
                        <strong>Antecedentes:</strong> {pacienteActivo.medical_history}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Barra flotante de guardar ficha si hubo cambios */}
              {(fichaDirty || fichaMensaje) && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3">
                  <span className="text-xs font-bold text-sky-900">
                    {fichaMensaje || 'Tienes cambios sin guardar en la ficha'}
                  </span>
                  {fichaDirty && (
                    <button
                      onClick={handleGuardarFicha}
                      disabled={savingFicha}
                      className="shrink-0 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
                    >
                      {savingFicha ? 'Guardando...' : 'Guardar Ficha'}
                    </button>
                  )}
                </div>
              )}

              {/* Acordeón 1: Patologías */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
                <button
                  type="button"
                  onClick={() => setOpenPatologias((v) => !v)}
                  className="flex w-full items-center justify-between p-4 text-left cursor-pointer"
                >
                  <div>
                    <h5 className="text-sm font-extrabold text-slate-900">Patologías Podológicas</h5>
                    <p className="text-xs text-slate-500">
                      {conditions.length > 0
                        ? `${conditions.length} seleccionada(s)`
                        : 'Toca para marcar condiciones de base'}
                    </p>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                    {openPatologias ? 'Ocultar' : 'Editar'}
                  </span>
                </button>

                {openPatologias && (
                  <div className="space-y-3 border-t border-slate-100 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {CONDITION_GROUPS.map((group) => (
                        <div key={group.group} className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3">
                          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-sky-900">
                            {group.group}
                          </p>
                          <div className="space-y-1.5">
                            {group.items.map((item) => {
                              const isChecked = conditions.includes(item.key)
                              return (
                                <label
                                  key={item.key}
                                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 text-xs transition ${
                                    isChecked
                                      ? 'border-sky-300 bg-sky-50 font-bold text-sky-950'
                                      : 'border-slate-200/80 bg-white text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleCondition(item.key)}
                                    className="h-4 w-4 shrink-0 accent-sky-600"
                                  />
                                  <span className="leading-snug">{item.label}</span>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Observaciones</label>
                      <textarea
                        value={conditionsNotes}
                        onChange={(e) => {
                          setConditionsNotes(e.target.value)
                          setFichaDirty(true)
                        }}
                        rows="2"
                        placeholder="Observaciones adicionales..."
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-medium text-slate-800 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Acordeón 2: Tratamientos */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
                <button
                  type="button"
                  onClick={() => setOpenTratamientos((v) => !v)}
                  className="flex w-full items-center justify-between p-4 text-left cursor-pointer"
                >
                  <div>
                    <h5 className="text-sm font-extrabold text-slate-900">Tratamientos Recomendados</h5>
                    <p className="text-xs text-slate-500">
                      {treatments.length > 0
                        ? `${treatments.length} indicado(s)`
                        : 'Toca para indicar tratamientos o tópicos'}
                    </p>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                    {openTratamientos ? 'Ocultar' : 'Editar'}
                  </span>
                </button>

                {openTratamientos && (
                  <div className="space-y-3 border-t border-slate-100 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {TREATMENT_GROUPS.map((group) => (
                        <div key={group.group} className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3">
                          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
                            {group.group}
                          </p>
                          <div className="space-y-1.5">
                            {group.items.map((item) => {
                              const isChecked = treatments.includes(item.key)
                              return (
                                <label
                                  key={item.key}
                                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 text-xs transition ${
                                    isChecked
                                      ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-950'
                                      : 'border-slate-200/80 bg-white text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleTreatment(item.key)}
                                    className="h-4 w-4 shrink-0 accent-emerald-600"
                                  />
                                  <span className="leading-snug">{item.label}</span>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Posología / Indicaciones</label>
                      <textarea
                        value={treatmentNotes}
                        onChange={(e) => {
                          setTreatmentNotes(e.target.value)
                          setFichaDirty(true)
                        }}
                        rows="2"
                        placeholder="Ej. Aplicar crema con urea 30% cada noche..."
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-base font-medium text-slate-800 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Nueva entrada de sesión */}
              <form
                onSubmit={handleAddNote}
                className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h5 className="text-sm font-extrabold text-slate-900">Registrar Nueva Sesión</h5>
                  <select
                    value={nuevaNotaProgreso}
                    onChange={(e) => setNuevaNotaProgreso(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-bold text-slate-700 outline-none focus:border-sky-600 sm:text-xs"
                  >
                    {PROGRESS_LEVELS.map((o) => (
                      <option key={o.value} value={o.value}>
                        Evolución: {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  value={nuevaNota}
                  onChange={(e) => setNuevaNota(e.target.value)}
                  rows="3"
                  placeholder="Describe el procedimiento realizado..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-base font-medium text-slate-800 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />

                <div>
                  <p className="mb-1.5 text-xs font-bold text-slate-600">Tratamientos aplicados hoy:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {TREATMENT_GROUPS.flatMap((g) => g.items).map((item) => (
                      <label
                        key={item.key}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          nuevaNotaTratamientos.includes(item.key)
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={nuevaNotaTratamientos.includes(item.key)}
                          onChange={() => toggleNuevaNotaTratamiento(item.key)}
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                </div>

                {mensaje && <p className="text-xs font-semibold text-red-600">{mensaje}</p>}

                <button
                  type="submit"
                  disabled={guardando || !nuevaNota.trim()}
                  className="w-full rounded-xl bg-sky-600 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-50 cursor-pointer sm:w-auto sm:px-5"
                >
                  {guardando ? 'Guardando...' : '+ Guardar Sesión'}
                </button>
              </form>

              {/* Evolución cronológica */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
                <h5 className="text-sm font-extrabold text-slate-900">Evolución Cronológica</h5>
                {loadingNotes ? (
                  <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100" />
                ) : notes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                    Sin atenciones previas registradas.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {notes.map((n) => (
                      <li
                        key={n.id}
                        className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-sky-900">
                              {formatFecha(n.created_at)}
                            </span>
                            {n.progress_level && (
                              <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                {progressLabel(n.progress_level)}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleDeleteNote(n.id)}
                            className="text-xs font-bold text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{n.notes}</p>
                        {Array.isArray(n.treatments_applied) && n.treatments_applied.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {n.treatments_applied.map((key) => (
                              <span
                                key={key}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                              >
                                {treatmentLabel(key)}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showInformePacienteModal && pacienteActivo && (
        <InformePacienteModal
          paciente={pacienteActivo}
          profile={profile}
          onClose={() => setShowInformePacienteModal(false)}
        />
      )}
    </div>
  )
}