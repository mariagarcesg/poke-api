import { useEffect, useState } from 'react'
import Buscador from './Buscador.jsx'
import Catalogo from './Catalogo.jsx'
import Comparador from './Comparador.jsx'
import FiltroTipos from './FiltroTipos.jsx'
import PokemonCard from './PokemonCard.jsx'
import { buscarPokemones, MAX_RESULTADOS } from '../services/pokeapi.js'
import {
  alternarFavorito,
  guardarFavoritos,
  leerFavoritos,
} from '../services/favoritos.js'
import { guardarMostrarTodo, leerMostrarTodo } from '../services/preferencias.js'

const MAX_COMPARAR = 3


const ESPERA_MS = 250

function Pokedex({ estudiante }) {
  const [query, setQuery] = useState('')
  const [resultados, setResultados] = useState([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [vista, setVista] = useState('catalogo')
  const [favoritos, setFavoritos] = useState(() => leerFavoritos(estudiante.cedula))
  // Con esta opción las pokébolas no se muestran: se ve directo al Pokémon.
  const [mostrarTodo, setMostrarTodo] = useState(leerMostrarTodo)

  // Modo comparador: al tocar una tarjeta se selecciona en vez de abrirse.
  const [comparando, setComparando] = useState(false)
  const [seleccion, setSeleccion] = useState([])
  // Filtro por tipo: vacío significa "todos".
  const [tipos, setTipos] = useState([])

  function alternarTipo(tipo) {
    setTipos((actual) =>
      actual.includes(tipo) ? actual.filter((t) => t !== tipo) : [...actual, tipo],
    )
  }

  // Basta con que coincida uno de los tipos elegidos.
  function pasaFiltro(p) {
    return tipos.length === 0 || p.tipos.some((t) => tipos.includes(t))
  }

  function alternarMostrarTodo() {
    const nuevo = !mostrarTodo
    guardarMostrarTodo(nuevo)
    setMostrarTodo(nuevo)
  }

  function alternarComparador() {
    // Al salir del modo se descarta la selección: no sirve fuera de él.
    if (comparando) setSeleccion([])
    setComparando(!comparando)
  }

  function alternarSeleccion(p) {
    setSeleccion((actual) => {
      if (actual.some((s) => s.id === p.id)) {
        return actual.filter((s) => s.id !== p.id)
      }
      // Al llegar al tope hay que quitar alguno antes de añadir otro.
      return actual.length >= MAX_COMPARAR ? actual : [...actual, p]
    })
  }

  function estaSeleccionado(id) {
    return seleccion.some((s) => s.id === id)
  }

  function alternar(p) {
    const nuevos = alternarFavorito(favoritos, p)
    guardarFavoritos(estudiante.cedula, nuevos)
    setFavoritos(nuevos)
  }

  function esFavorito(id) {
    return favoritos.some((f) => f.id === id)
  }

  const texto = query.trim().toLowerCase()
  const buscando = texto !== ''

  // En favoritos la lista ya está en memoria, así que se filtra en local;
  // en el catálogo la búsqueda va contra la PokeAPI.
  useEffect(() => {
    if (!query.trim() || vista === 'favoritos') {
      setResultados([])
      setError('')
      setCargando(false)
      return
    }

    // Si se sigue escribiendo, la respuesta de la consulta anterior se
    // ignora para que no pise a la de la última tecla.
    let cancelado = false

    setCargando(true)
    setError('')

    const temporizador = setTimeout(() => {
      buscarPokemones(query.trim())
        .then((lista) => {
          if (!cancelado) setResultados(lista)
        })
        .catch((err) => {
          if (cancelado) return
          setResultados([])
          setError(err.message)
        })
        .finally(() => {
          if (!cancelado) setCargando(false)
        })
    }, ESPERA_MS)

    return () => {
      cancelado = true
      clearTimeout(temporizador)
    }
  }, [query, vista])

  function coincideNombre(p) {
    if (!buscando) return true
    return p.nombre.toLowerCase().includes(texto) || String(p.id).startsWith(texto)
  }

  // Las tres listas (búsqueda, catálogo y favoritos) se pintan igual.
  function rejilla(lista) {
    return (
      <div className="catalogo">
        {lista.map((p) => (
          <PokemonCard
            key={p.id}
            pokemon={p}
            favorito={esFavorito(p.id)}
            onFavorito={alternar}
            abierta={mostrarTodo}
            comparando={comparando}
            seleccionado={comparando && estaSeleccionado(p.id)}
            onSeleccionar={alternarSeleccion}
          />
        ))}
      </div>
    )
  }

  const encontrados = resultados.filter(pasaFiltro)
  const favoritosVisibles = favoritos.filter(
    (f) => pasaFiltro(f) && coincideNombre(f),
  )

  return (
    <>
      <Buscador query={query} onQuery={setQuery} cargando={cargando} />

      <main>
        <FiltroTipos
          activos={tipos}
          onAlternar={alternarTipo}
          onLimpiar={() => setTipos([])}
        />

        <div className="pestanas">
          <button
            type="button"
            className={vista === 'catalogo' ? 'activa' : ''}
            onClick={() => setVista('catalogo')}
          >
            Catálogo
          </button>
          <button
            type="button"
            className={vista === 'favoritos' ? 'activa' : ''}
            onClick={() => setVista('favoritos')}
          >
            ★ Favoritos ({favoritos.length})
          </button>

          <div className="acciones">
            {/* Interruptor: el botón es la pista y el .perilla se desliza. */}
            <button
              type="button"
              className={`switch ${mostrarTodo ? 'activa' : ''}`}
              onClick={alternarMostrarTodo}
              role="switch"
              aria-checked={mostrarTodo}
            >
              {/* El texto nombra la acción, no el estado: con las pokébolas
                  ocultas lo que se ofrece es traerlas de vuelta. */}
              <span className="switch-texto">
                {mostrarTodo ? 'Mostrar pokebola' : 'Cerrar pokebola'}
              </span>
              <span className="switch-pista" aria-hidden="true">
                <span className="switch-perilla" />
              </span>
            </button>

            <button
              type="button"
              className={comparando ? 'activa' : ''}
              onClick={alternarComparador}
              aria-pressed={comparando}
            >
              Comparador
            </button>
          </div>
        </div>

        {comparando && (
          <Comparador
            seleccion={seleccion}
            maximo={MAX_COMPARAR}
            onQuitar={alternarSeleccion}
            onLimpiar={() => setSeleccion([])}
          />
        )}

        {/* Mientras hay algo escrito, la búsqueda sustituye al catálogo
            paginado; al vaciar el campo vuelve solo. */}
        {vista === 'catalogo' && buscando ? (
          <section className="catalogo-seccion">
            {error && <p className="error">❌ {error}</p>}

            {!error && cargando && resultados.length === 0 && (
              <p className="loading">⏳ Buscando...</p>
            )}

            {!error && !cargando && encontrados.length === 0 && (
              <p className="vacio">
                Ningún Pokémon coincide con «{query.trim()}»
                {tipos.length > 0 && ' y los tipos seleccionados'}.
              </p>
            )}

            {encontrados.length > 0 && (
              <>
                {rejilla(encontrados)}
                {resultados.length === MAX_RESULTADOS && (
                  <p className="aviso-resultados">
                    Se muestran los primeros {MAX_RESULTADOS} resultados.
                    Escribe un poco más para afinar la búsqueda.
                  </p>
                )}
              </>
            )}
          </section>
        ) : vista === 'catalogo' ? (
          <Catalogo
            esFavorito={esFavorito}
            onFavorito={alternar}
            abiertas={mostrarTodo}
            comparando={comparando}
            estaSeleccionado={estaSeleccionado}
            onSeleccionar={alternarSeleccion}
            pasaFiltro={pasaFiltro}
          />
        ) : favoritos.length === 0 ? (
          <p className="vacio">
            Todavía no has guardado favoritos. Presiona la ☆ de cualquier
            Pokémon para agregarlo.
          </p>
        ) : favoritosVisibles.length === 0 ? (
          <p className="vacio">
            Ninguno de tus favoritos coincide con lo que buscas.
          </p>
        ) : (
          rejilla(favoritosVisibles)
        )}
      </main>
    </>
  )
}

export default Pokedex
