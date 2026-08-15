import { Fragment, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { getEvoluciones } from '../services/pokeapi.js'

// 255 es el valor máximo posible de una estadística base en la PokeAPI.
const STAT_MAX = 255

// Las teclas azules del panel derecho son decorativas.
const TECLAS = Array.from({ length: 12 })

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <div className="stat-bar">
        <div className="stat-fill" style={{ width: `${(value / STAT_MAX) * 100}%` }} />
      </div>
      <span className="stat-value">{value}</span>
    </div>
  )
}

// La cadena por niveles: cada fila es un nivel y las flechas van entre ellos.
function Evoluciones({ etapas }) {
  return (
    <div className="evoluciones">
      {etapas.map((nivel, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="evo-flecha" aria-hidden="true">▶</span>}

          <div className="evo-nivel">
            {nivel.map((evo) => (
              <div
                key={evo.id}
                className={`evo ${evo.esActual ? 'evo-actual' : ''}`}
              >
                <img src={evo.imagen} alt="" loading="lazy" />
                <span className="evo-nombre">{evo.nombre}</span>
                {evo.motivo && <span className="evo-motivo">{evo.motivo}</span>}
              </div>
            ))}
          </div>
        </Fragment>
      ))}
    </div>
  )
}

function ModalEleccion({ pokemon, onCerrar }) {
  const { id, nombre, imagen, tipos, fuerza, defensa, velocidad, hp } = pokemon
  // Frase de apertura: se desmonta sola cuando termina de difuminarse.
  const [grito, setGrito] = useState(true)
  // La cadena evolutiva no viene con el Pokémon: son dos peticiones más,
  // así que se piden aquí, solo cuando se abre la ficha.
  const [etapas, setEtapas] = useState([])
  const [cargandoEvo, setCargandoEvo] = useState(true)

  useEffect(() => {
    let cancelado = false
    setCargandoEvo(true)

    getEvoluciones(id)
      .then((datos) => {
        if (!cancelado) setEtapas(datos)
      })
      .catch(() => {
        // La ficha sigue siendo útil sin la cadena: se omite en silencio.
        if (!cancelado) setEtapas([])
      })
      .finally(() => {
        if (!cancelado) setCargandoEvo(false)
      })

    return () => {
      cancelado = true
    }
  }, [id])

  // Marca en qué punto de la cadena está el Pokémon que se abrió.
  const cadena = etapas.map((nivel) =>
    nivel.map((evo) => ({ ...evo, esActual: evo.id === id })),
  )

  useEffect(() => {
    function alPulsar(e) {
      if (e.key === 'Escape') onCerrar()
    }

    document.addEventListener('keydown', alPulsar)
    // Con el modal abierto la página de atrás no debe seguir desplazándose.
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', alPulsar)
      document.body.style.overflow = ''
    }
  }, [onCerrar])

  // Va en un portal porque la tarjeta es un círculo con overflow: hidden;
  // dentro de ella el modal quedaría recortado.
  return createPortal(
    <div
      className="modal-fondo"
      role="dialog"
      aria-modal="true"
      aria-label={`${nombre}, yo te elijo`}
      // Los eventos de un portal siguen burbujeando por el árbol de React
      // hasta la tarjeta, así que cortamos la propagación aquí.
      onClick={(e) => {
        e.stopPropagation()
        onCerrar()
      }}
    >
      {grito && (
        <p
          className="grito"
          aria-hidden="true"
          onAnimationEnd={() => setGrito(false)}
        >
          {/* Un único hijo: con grid, cada trozo de texto suelto sería un
              item aparte y la frase se partiría en varias líneas. */}
          <span>
            ¡<span className="lcd-nombre">{nombre}</span>, yo te elijo!
          </span>
        </p>
      )}

      <div className="pokedex" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-cerrar"
          onClick={(e) => {
            e.stopPropagation()
            onCerrar()
          }}
          aria-label="Cerrar"
        >
          ✕
        </button>

        {/* --- Tapa izquierda: lente, pantalla y controles --- */}
        <div className="pokedex-izq">
          <div className="pokedex-top" aria-hidden="true">
            <span className="lente" />
            <span className="luz luz-roja" />
            <span className="luz luz-amarilla" />
            <span className="luz luz-verde" />
          </div>

          <div className="pantalla-marco">
            <div className="pantalla-puntos" aria-hidden="true">
              <span />
              <span />
            </div>

            <div className="pantalla">
              <img src={imagen} alt={nombre} />
            </div>

            <div className="pantalla-pie" aria-hidden="true">
              <span className="punto-rojo" />
              <span className="rejilla" />
            </div>
          </div>

          <div className="controles" aria-hidden="true">
            <span className="boton-negro" />
            <span className="boton-verde" />
            <span className="cruceta" />
          </div>
        </div>

        <div className="bisagra" aria-hidden="true" />

        {/* --- Tapa derecha: la ficha en la pantalla verde --- */}
        <div className="pokedex-der">
          <div className="pantalla-lcd">
            <p className="lcd-frase">
              ¡<span className="lcd-nombre">{nombre}</span>, yo te elijo!
            </p>

            <p className="lcd-id">N.º {String(id).padStart(3, '0')}</p>

            <div className="tipos">
              {tipos.map((tipo) => (
                <span key={tipo} className="tipo">{tipo}</span>
              ))}
            </div>

            <div className="stats">
              <Stat label="HP" value={hp} />
              <Stat label="Fuerza" value={fuerza} />
              <Stat label="Defensa" value={defensa} />
              <Stat label="Velocidad" value={velocidad} />
            </div>

            {/* Sin cadena no se muestra nada: hay Pokémon que no evolucionan. */}
            {cargandoEvo ? (
              <p className="evo-cargando">Buscando evoluciones...</p>
            ) : (
              cadena.length > 0 && (
                <div className="evo-bloque">
                  <h3 className="evo-titulo">Evoluciones</h3>
                  <Evoluciones etapas={cadena} />
                </div>
              )
            )}
          </div>

          <div className="teclado" aria-hidden="true">
            {TECLAS.map((_, i) => (
              <span key={i} />
            ))}
          </div>

          <div className="fila-botones" aria-hidden="true">
            <span className="pastilla-verde" />
            <span className="pastilla-amarilla" />
          </div>

          <div className="fila-botones" aria-hidden="true">
            <span className="duo">
              <span />
              <span />
            </span>
            <span className="boton-amarillo" />
          </div>

          <div className="ranuras" aria-hidden="true">
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default ModalEleccion
