import { useState } from 'react'
import Login from './components/Login.jsx'
import Pokedex from './components/Pokedex.jsx'
import { borrarSesion, guardarSesion, leerSesion } from './services/sesion.js'

function App() {
  // El inicializador perezoso lee localStorage una sola vez, al montar.
  const [estudiante, setEstudiante] = useState(leerSesion)

  function entrar(datos) {
    guardarSesion(datos)
    setEstudiante(datos)
  }

  function salir() {
    borrarSesion()
    setEstudiante(null)
  }

  // Marco de bosque, siempre presente: decorativo y sin capturar clics.
  const marco = <div className="marco" aria-hidden="true" />

  if (!estudiante) {
    return (
      <>
        {marco}
        <Login onLogin={entrar} />
      </>
    )
  }

  return (
    <div className="app">
      {marco}

      <div className="sesion">
        <span>
          Hola, <strong>{estudiante.nombre}</strong> · {estudiante.carrera}
        </span>
        <button type="button" className="btn-salir" onClick={salir}>
          Cerrar sesión
        </button>
      </div>

      <Pokedex estudiante={estudiante} />
    </div>
  )
}

export default App
