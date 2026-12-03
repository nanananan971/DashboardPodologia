import { useState } from 'react'
import { supabase } from '../supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMensaje('')

    const identifier = email.trim().toLowerCase()

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: identifier,
        password,
      })

      const isSuccess = !authError

      const { data: backendRes, error: rpcError } = await supabase.rpc('attempt_login', {
        p_identifier: identifier,
        p_is_success: isSuccess,
      })

      if (rpcError) {
        console.error('Error en RPC de seguridad:', rpcError)
      }

      if (!isSuccess) {
        setMensaje(backendRes?.message || 'Error en las credenciales.')
      }
    } catch (err) {
      setMensaje('Ocurrió un error inesperado al procesar el acceso.')
      console.error(err)
    }

    setLoading(false)
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 font-sans">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-[380px] rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-9"
      >
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-600 text-sm font-black text-white">
            P
          </div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Acceso Profesionales</h2>
          <p className="mt-0.5 text-xs text-slate-400">Ingresa con tu cuenta habilitada</p>
        </div>

        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-bold text-slate-700">Correo</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-sm"
          />
        </div>

        <div className="mb-6">
          <label className="mb-1.5 block text-xs font-bold text-slate-700">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-sky-600 focus:bg-white sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-sky-600 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60 cursor-pointer sm:text-sm"
        >
          {loading ? 'Entrando...' : 'Iniciar Sesión'}
        </button>

        {mensaje && <p className="mt-4 text-center text-xs font-semibold text-red-600">{mensaje}</p>}
      </form>
    </div>
  )
}