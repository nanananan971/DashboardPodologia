import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import Profesionales from './Profesionales'

export default function Configuracion({ session, profile, onProfileSaved }) {
  const [clinicName, setClinicName] = useState('')
  const [professionalName, setProfessionalName] = useState('')
  const [requiereAbono, setRequiereAbono] = useState(false)
  const [montoAbono, setMontoAbono] = useState(5000)
  const [minBookingHours, setMinBookingHours] = useState(0)

  const [servicios, setServicios] = useState([])
  const [nuevoServicioNombre, setNuevoServicioNombre] = useState('')
  const [nuevoServicioPrecio, setNuevoServicioPrecio] = useState('')

  const [modalidades, setModalidades] = useState({ presencial: true, domicilio: false })
  const [direccionConsulta, setDireccionConsulta] = useState('')

  const [comunasCobertura, setComunasCobertura] = useState([])
  const [nuevaComuna, setNuevaComuna] = useState('')

  const [instrucciones, setInstrucciones] = useState([])
  const [nuevaInstruccion, setNuevaInstruccion] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    if (session?.user?.id) {
      fetchProfile()
    }
  }, [session])

  const fetchProfile = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'clinic_name, full_name, requiere_abono, monto_abono, min_booking_hours, servicios, modalidades, direccion_consulta, comunas_cobertura, mensaje_bienvenida'
      )
      .eq('id', session.user.id)
      .maybeSingle()

    if (error) {
      console.error('Error al cargar configuración:', error.message)
    } else if (data) {
      setClinicName(data.clinic_name || '')
      setProfessionalName(data.full_name || '')
      setRequiereAbono(Boolean(data.requiere_abono))
      setMontoAbono(data.monto_abono ?? 5000)
      setMinBookingHours(Number(data.min_booking_hours ?? 0))
      setServicios(Array.isArray(data.servicios) ? data.servicios : [])
      setModalidades(data.modalidades || { presencial: true, domicilio: false })
      setDireccionConsulta(data.direccion_consulta || '')
      setComunasCobertura(Array.isArray(data.comunas_cobertura) ? data.comunas_cobertura : [])
      setInstrucciones(Array.isArray(data.mensaje_bienvenida) ? data.mensaje_bienvenida : [])
    }
    setLoading(false)
  }

  const handleAddServicio = (e) => {
    e.preventDefault()
    if (!nuevoServicioNombre.trim()) return
    if (servicios.length >= 10) {
      alert('Máximo 10 servicios.')
      return
    }
    setServicios([
      ...servicios,
      {
        id: Date.now().toString(),
        nombre: nuevoServicioNombre.trim(),
        precio: Number(nuevoServicioPrecio) || 0,
      },
    ])
    setNuevoServicioNombre('')
    setNuevoServicioPrecio('')
  }

  const handleRemoveServicio = (id) => {
    setServicios(servicios.filter((s) => s.id !== id))
  }

  const handleAddComuna = (e) => {
    e?.preventDefault()
    const nombreLimpio = nuevaComuna.trim()
    if (!nombreLimpio) return
    if (comunasCobertura.some((c) => c.toLowerCase() === nombreLimpio.toLowerCase())) {
      setNuevaComuna('')
      return
    }
    setComunasCobertura([...comunasCobertura, nombreLimpio])
    setNuevaComuna('')
  }

  const handleRemoveComuna = (comunaAEliminar) => {
    setComunasCobertura(comunasCobertura.filter((c) => c !== comunaAEliminar))
  }

  const handleAddInstruccion = (e) => {
    e?.preventDefault()
    const textoLimpio = nuevaInstruccion.trim()
    if (!textoLimpio) return
    if (instrucciones.length >= 6) {
      alert('Máximo 6 instrucciones.')
      return
    }
    setInstrucciones([...instrucciones, textoLimpio])
    setNuevaInstruccion('')
  }

  const handleRemoveInstruccion = (indexAEliminar) => {
    setInstrucciones(instrucciones.filter((_, idx) => idx !== indexAEliminar))
  }

  const guardar = async (overrides = {}) => {
    const montoLimpio = Number(overrides.monto_abono ?? montoAbono) || 0
    const abonoActivo = Boolean(overrides.requiere_abono ?? requiereAbono)
    const margenHorasLimpio = Math.max(0, Number(overrides.min_booking_hours ?? minBookingHours) || 0)

    if (abonoActivo && montoLimpio <= 0) {
      setMensaje('Ingresa un monto de abono mayor a $0.')
      return
    }

    setSaving(true)
    setMensaje('')

    const payload = {
      id: session.user.id,
      clinic_name: clinicName.trim() || null,
      full_name: professionalName.trim() || null,
      requiere_abono: abonoActivo,
      monto_abono: montoLimpio,
      min_booking_hours: margenHorasLimpio,
      servicios,
      modalidades,
      direccion_consulta: direccionConsulta.trim() || null,
      comunas_cobertura: comunasCobertura,
      mensaje_bienvenida: instrucciones,
      ...overrides,
    }

    const { error } = await supabase.from('profiles').upsert(payload)

    if (error) {
      setMensaje('Error al guardar: ' + error.message)
    } else {
      setMinBookingHours(margenHorasLimpio)
      setMensaje('Cambios guardados con éxito.')
      onProfileSaved?.()
      setTimeout(() => setMensaje(''), 2500)
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-28 w-full animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-40 w-full animate-pulse rounded-2xl bg-slate-100" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-extrabold tracking-tight text-slate-900">Configuración</h3>
        <p className="text-xs text-slate-500">Personaliza tu formulario público de reservas y reglas de agenda.</p>
      </div>

      {mensaje && (
        <div className="sticky top-16 z-20 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-xs font-bold text-emerald-800 shadow-xs">
          {mensaje}
        </div>
      )}

      {/* Formulario Público */}
      <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div>
          <h4 className="text-base font-extrabold text-slate-900">Formulario de Reserva</h4>
          <p className="text-xs text-slate-500">Servicios, modalidades e instrucciones visibles para tus pacientes.</p>
        </div>

        {/* Modalidades */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Modalidades de Atención
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={modalidades.presencial}
                onChange={(e) => setModalidades({ ...modalidades, presencial: e.target.checked })}
                className="h-4 w-4 accent-sky-600"
              />
              Atención en Consulta / Presencial
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={modalidades.domicilio}
                onChange={(e) => setModalidades({ ...modalidades, domicilio: e.target.checked })}
                className="h-4 w-4 accent-sky-600"
              />
              Atención a Domicilio
            </label>
          </div>
        </div>

        {/* Servicios */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Servicios y Tarifas ({servicios.length}/10)
          </label>

          <form onSubmit={handleAddServicio} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              placeholder="Ej. Podología clínica integral"
              value={nuevoServicioNombre}
              onChange={(e) => setNuevoServicioNombre(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:col-span-7 sm:text-xs"
            />
            <input
              type="number"
              placeholder="Valor CLP (ej. 25000)"
              value={nuevoServicioPrecio}
              onChange={(e) => setNuevoServicioPrecio(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:col-span-3 sm:text-xs"
            />
            <button
              type="submit"
              disabled={servicios.length >= 10 || !nuevoServicioNombre.trim()}
              className="rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer sm:col-span-2"
            >
              + Añadir
            </button>
          </form>

          {servicios.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40">
              {servicios.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <span className="min-w-0 truncate font-bold text-slate-800">{s.nombre}</span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono font-extrabold text-slate-900">
                      ${s.precio.toLocaleString('es-CL')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveServicio(s.id)}
                      className="font-bold text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs italic text-slate-400">Agrega al menos un servicio arriba.</p>
          )}
        </div>

        {/* Dirección y Comunas */}
        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          {modalidades.presencial && (
            <div className={!modalidades.domicilio ? 'sm:col-span-2' : ''}>
              <label className="mb-1 block text-xs font-bold text-slate-700">Dirección de la Consulta</label>
              <input
                type="text"
                value={direccionConsulta}
                onChange={(e) => setDireccionConsulta(e.target.value)}
                placeholder="Ej. Av. Providencia 1234, Of. 502"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
              />
            </div>
          )}

          {modalidades.domicilio && (
            <div className={!modalidades.presencial ? 'sm:col-span-2' : ''}>
              <label className="mb-1 block text-xs font-bold text-slate-700">Comunas de Cobertura</label>
              <div className="mb-2 flex gap-2">
                <input
                  type="text"
                  value={nuevaComuna}
                  onChange={(e) => setNuevaComuna(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddComuna()
                    }
                  }}
                  placeholder="Ej. Ñuñoa"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddComuna}
                  disabled={!nuevaComuna.trim()}
                  className="shrink-0 rounded-xl bg-sky-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                >
                  + Añadir
                </button>
              </div>

              <div className="flex min-h-[38px] flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-2">
                {comunasCobertura.length > 0 ? (
                  comunasCobertura.map((comuna, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-900"
                    >
                      {comuna}
                      <button
                        type="button"
                        onClick={() => handleRemoveComuna(comuna)}
                        className="ml-1 text-sky-700 hover:text-red-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="text-xs italic text-slate-400">Sin comunas agregadas.</span>
                )}
              </div>
            </div>
          )}

          {/* Instrucciones previas */}
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Indicaciones previas para el paciente ({instrucciones.length}/6)
            </label>
            <div className="mb-2.5 flex gap-2">
              <input
                type="text"
                value={nuevaInstruccion}
                onChange={(e) => setNuevaInstruccion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddInstruccion()
                  }
                }}
                placeholder="Ej. Asistir sin esmalte de uñas"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
              />
              <button
                type="button"
                onClick={handleAddInstruccion}
                disabled={!nuevaInstruccion.trim() || instrucciones.length >= 6}
                className="shrink-0 rounded-xl bg-sky-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
              >
                + Añadir
              </button>
            </div>

            {instrucciones.length > 0 && (
              <div className="space-y-1.5">
                {instrucciones.map((inst, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                  >
                    <span className="min-w-0 truncate">{inst}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveInstruccion(index)}
                      className="shrink-0 font-bold text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => guardar()}
          className="w-full rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60 cursor-pointer sm:w-auto sm:px-5"
        >
          {saving ? 'Guardando...' : 'Guardar configuración'}
        </button>
      </div>

      {/* Margen de Anticipación para Agendar */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div>
          <h4 className="text-base font-extrabold text-slate-900">Margen Mínimo de Anticipación</h4>
          <p className="text-xs text-slate-500">
            Define con cuántas horas de anticipación mínima debe agendar un paciente. Usa <strong>0</strong> para no aplicar margen.
          </p>
        </div>

        <div className="max-w-xs">
          <label className="mb-1 block text-xs font-bold text-slate-700">Horas mínimas de anticipación</label>
          <input
            type="number"
            min="0"
            max="168"
            value={minBookingHours}
            onChange={(e) => setMinBookingHours(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-semibold text-slate-800 outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            {minBookingHours > 0
              ? `Las horas dentro de las próximas ${minBookingHours}h no estarán disponibles para reservar.`
              : 'Sin restricción de horas previas.'}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => guardar()}
          className="w-full rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60 cursor-pointer sm:w-auto sm:px-5"
        >
          {saving ? 'Guardando...' : 'Guardar margen de anticipación'}
        </button>
      </div>

      {/* Datos de la clínica */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h4 className="text-base font-extrabold text-slate-900">Datos de la Clínica</h4>
        <p className="mb-4 text-xs text-slate-500">Aparecen en recordatorios e informes PDF.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            guardar({})
          }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nombre de la Clínica</label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              placeholder="Ej. Centro Podológico Ñuñoa"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nombre del Profesional</label>
            <input
              type="text"
              value={professionalName}
              onChange={(e) => setProfessionalName(e.target.value)}
              placeholder="Ej. Dra. Camila Rojas"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 focus:bg-white sm:text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60 cursor-pointer sm:w-auto sm:px-5"
            >
              {saving ? 'Guardando...' : 'Guardar datos de clínica'}
            </button>
          </div>
        </form>
      </div>

      {/* Configuración de Abono */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div>
          <h4 className="text-base font-extrabold text-slate-900">Configuración de Abono</h4>
          <p className="text-xs text-slate-500">
            Define si se solicita abono al reservar y el monto configurado para el enlace de cobro.
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <input
            type="checkbox"
            checked={requiereAbono}
            onChange={(e) => setRequiereAbono(e.target.checked)}
            className="h-4 w-4 accent-sky-600"
          />
          <span className="text-xs font-bold text-slate-800">Solicitar abono al reservar</span>
        </label>

        {requiereAbono && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
            <label className="mb-1 block text-xs font-bold text-slate-700">Monto del abono (CLP)</label>
            <input
              type="number"
              min="1"
              value={montoAbono}
              onChange={(e) => setMontoAbono(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-medium outline-none focus:border-sky-600 sm:max-w-xs sm:text-xs"
            />
          </div>
        )}

        <button
          type="button"
          disabled={saving}
          onClick={() => guardar()}
          className="w-full rounded-xl bg-sky-600 px-4 py-3 text-xs font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60 cursor-pointer sm:w-auto sm:px-5"
        >
          {saving ? 'Guardando...' : 'Guardar configuración de abono'}
        </button>
      </div>

      {/* Profesionales */}
      <div className="border-t border-slate-200 pt-5">
        <h4 className="mb-1 text-base font-extrabold text-slate-900">Equipo y Plan</h4>
        <p className="mb-4 text-xs text-slate-500">Gestiona los accesos vinculados a tu clínica.</p>
        {profile ? (
          <Profesionales profile={profile} />
        ) : (
          <p className="text-xs text-slate-400">Cargando cuenta...</p>
        )}
      </div>
    </div>
  )
}