import { useEffect, useState } from 'react'
import PokemonCard from './PokemonCard.jsx'
import { getCatalogo } from '../services/pokeapi.js'

// Marca los tramos de páginas que se omiten.
const SALTO = '…'

// Devuelve la primera, la última y las vecinas de la actual, con saltos
// donde queden huecos: 1 … 6 7 8 … 45
function paginasVisibles(actual, total) {
  const cercanas = new Set([1, total, actual - 1, actual, actual + 1])
  // En los extremos se enseñan tres seguidas para que la fila no encoja.
  if (actual <= 3) [2, 3, 4].forEach((n) => cercanas.add(n))
  if (actual >= total - 2) [total - 3, total - 2, total - 1].forEach((n) => cercanas.add(n))

  const numeros = [...cercanas].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b)

  return numeros.flatMap((n, i) =>
    i > 0 && n - numeros[i - 1] > 1 ? [SALTO, n] : [n],
  )
}

function Catalogo({
  esFavorito,
  onFavorito,
  abiertas = false,
  comparando = false,
  estaSeleccionado,
  onSeleccionar,
  pasaFiltro = () => true,
}) {
  const [pagina, setPagina] = useState(1)
  const [pokemones, setPokemones] = useState([])
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // Si el usuario cambia de página antes de que termine la petición
    // anterior, ignoramos su respuesta para no pintar datos viejos.
    let cancelado = false

    setCargando(true)
    setError('')

    getCatalogo(pagina)
      .then((data) => {
        if (cancelado) return
        setPokemones(data.pokemones)
        setTotalPaginas(data.totalPaginas)
      })
      .catch((err) => {
        if (cancelado) return
        setPokemones([])
        setError(err.message)
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })

    return () => {
      cancelado = true
    }
  }, [pagina])

  if (error) {
    return <p className="error">❌ {error}</p>
  }

  const visibles = pokemones.filter(pasaFiltro)

  return (
    <section className="catalogo-seccion">
      {cargando ? (
        <p className="loading">⏳ Cargando catálogo...</p>
      ) : visibles.length === 0 ? (
        // El filtro se aplica sobre la página cargada, no sobre toda la
        // PokeAPI: puede haber coincidencias en otras páginas.
        <p className="vacio">
          Ningún Pokémon de esta página es de los tipos seleccionados. Prueba
          en otra página.
        </p>
      ) : (
        <div className="catalogo">
          {visibles.map((pokemon) => (
            <PokemonCard
              key={pokemon.id}
              pokemon={pokemon}
              favorito={esFavorito(pokemon.id)}
              onFavorito={onFavorito}
              abierta={abiertas}
              comparando={comparando}
              seleccionado={comparando && estaSeleccionado(pokemon.id)}
              onSeleccionar={onSeleccionar}
            />
          ))}
        </div>
      )}

      <div className="paginacion">
        <button
          type="button"
          onClick={() => setPagina((p) => p - 1)}
          disabled={pagina === 1 || cargando}
        >
          ← Anterior
        </button>

        {totalPaginas ? (
          <div className="paginas">
            {paginasVisibles(pagina, totalPaginas).map((n, i) =>
              n === SALTO ? (
                <span key={`salto-${i}`} className="salto">…</span>
              ) : (
                <button
                  key={n}
                  type="button"
                  className={`pagina ${n === pagina ? 'activa' : ''}`}
                  onClick={() => setPagina(n)}
                  disabled={cargando}
                  aria-current={n === pagina ? 'page' : undefined}
                >
                  {n}
                </button>
              ),
            )}
          </div>
        ) : (
          <span>Página {pagina}</span>
        )}

        <button
          type="button"
          onClick={() => setPagina((p) => p + 1)}
          disabled={pagina === totalPaginas || cargando}
        >
          Siguiente →
        </button>
      </div>
    </section>
  )
}

export default Catalogo
