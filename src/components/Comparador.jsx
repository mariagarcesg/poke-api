import { Fragment } from 'react'

// 255 es el valor máximo posible de una estadística base en la PokeAPI.
const STAT_MAX = 255

const FILAS = [
  { etiqueta: 'HP', clave: 'hp' },
  { etiqueta: 'Fuerza', clave: 'fuerza' },
  { etiqueta: 'Defensa', clave: 'defensa' },
  { etiqueta: 'Velocidad', clave: 'velocidad' },
]

function total(pokemon) {
  return FILAS.reduce((suma, fila) => suma + pokemon[fila.clave], 0)
}

function Comparador({ seleccion, maximo, onQuitar, onLimpiar }) {
  return (
    <section className="comparador">
      <header className="comparador-cabecera">
        <strong>Comparador</strong>
        <span className="comparador-cuenta">
          {seleccion.length}/{maximo} seleccionados
        </span>

        {seleccion.length > 0 && (
          <button type="button" className="btn-secundario" onClick={onLimpiar}>
            Limpiar
          </button>
        )}
      </header>

      {seleccion.length === 0 ? (
        <p className="comparador-vacio">
          Toca hasta {maximo} Pokémon para comparar sus características.
        </p>
      ) : (
        <div
          className="comparador-tabla"
          style={{ gridTemplateColumns: `auto repeat(${seleccion.length}, 1fr)` }}
        >
          {/* Esquina vacía sobre la columna de etiquetas. */}
          <span />

          {seleccion.map((p) => (
            <div className="comparador-col" key={p.id}>
              <button
                type="button"
                className="comparador-quitar"
                onClick={() => onQuitar(p)}
                aria-label={`Quitar a ${p.nombre}`}
              >
                ✕
              </button>

              <img src={p.imagen} alt={p.nombre} />
              <h3 className="comparador-nombre">{p.nombre}</h3>

              <div className="tipos">
                {p.tipos.map((tipo) => (
                  <span key={tipo} className="tipo">{tipo}</span>
                ))}
              </div>
            </div>
          ))}

          {FILAS.map((fila) => {
            // Con un solo Pokémon no hay nada que destacar.
            const mejor =
              seleccion.length > 1
                ? Math.max(...seleccion.map((p) => p[fila.clave]))
                : null

            return (
              <Fragment key={fila.clave}>
                <span className="comparador-etiqueta">{fila.etiqueta}</span>

                {seleccion.map((p) => (
                  <div
                    key={p.id}
                    className={`comparador-valor ${p[fila.clave] === mejor ? 'mejor' : ''}`}
                  >
                    <div className="stat-bar">
                      <div
                        className="stat-fill"
                        style={{ width: `${(p[fila.clave] / STAT_MAX) * 100}%` }}
                      />
                    </div>
                    <span className="stat-value">{p[fila.clave]}</span>
                  </div>
                ))}
              </Fragment>
            )
          })}

          <span className="comparador-etiqueta">Total</span>
          {seleccion.map((p) => {
            const mejor =
              seleccion.length > 1
                ? Math.max(...seleccion.map((otro) => total(otro)))
                : null

            return (
              <div
                key={p.id}
                className={`comparador-valor total ${total(p) === mejor ? 'mejor' : ''}`}
              >
                <span className="stat-value">{total(p)}</span>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default Comparador
