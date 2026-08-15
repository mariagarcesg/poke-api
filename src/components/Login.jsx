import { useState } from 'react'
import { login } from '../services/estudiantes.js'

function Login({ onLogin }) {
  const [cedula, setCedula] = useState('')
  const [password, setPassword] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!cedula.trim() || !password) return

    setCargando(true)
    setError('')
    try {
      onLogin(await login(cedula, password))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <p className="login-subtitulo">Ingresa con tus datos de estudiante</p>

        <form onSubmit={handleSubmit}>
          <label>
            Cédula
            <input
              type="text"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              placeholder="30123456"
              autoFocus
            />
          </label>

          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>

          <button type="submit" disabled={cargando}>
            {cargando ? 'Verificando...' : 'Entrar'}
          </button>
        </form>

        {error && <p className="error">❌ {error}</p>}
      </div>
    </div>
  )
}

export default Login
