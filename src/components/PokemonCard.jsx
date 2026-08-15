import { useState } from 'react'
import ModalEleccion from './ModalEleccion.jsx'

function PokemonCard({
  pokemon,
  favorito = false,
  onFavorito,
  abierta = false,
  comparando = false,
  seleccionado = false,
  onSeleccionar,
}) {
  const { nombre, imagen } = pokemon
  const [abierto, setAbierto] = useState(false)

  // En modo comparador la tarjeta selecciona; si no, abre la Pokédex.
  function activar() {
    if (comparando) onSeleccionar(pokemon)
    else setAbierto(true)
  }

  return (
    <article
      // Un favorito se muestra como Master Ball en vez de pokébola normal.
      // "abierta" es el modo Mostrar todo: sin pokébola, solo el Pokémon.
      className={`card ${favorito ? 'master' : ''} ${abierta ? 'abierta' : ''} ${
        seleccionado ? 'seleccionada' : ''
      }`}
      role="button"
      tabIndex={0}
      aria-label={comparando ? `Comparar a ${nombre}` : `Elegir a ${nombre}`}
      aria-pressed={comparando ? seleccionado : undefined}
      onClick={activar}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          activar()
        }
      }}
    >
      {/* Lo único que se ve en reposo: la pokébola cerrada. Al pasar el mouse
          la tapa se levanta y deja salir al Pokémon con su ficha. */}
      <div className="bola" aria-hidden="true">
        <div className="bola-tapa">
          {favorito && <span className="master-m">M</span>}
          <span className="bola-brillo" />
          <span className="bola-boton" />
        </div>
        <div className="bola-base" />
      </div>

      {/* El botón solo aparece si quien usa la tarjeta pasa el manejador. */}
      {onFavorito && (
        <button
          type="button"
          className={`btn-favorito ${favorito ? 'activo' : ''}`}
          // Sin esto el clic llegaría a la tarjeta y abriría el modal.
          onClick={(e) => {
            e.stopPropagation()
            onFavorito(pokemon)
          }}
          aria-pressed={favorito}
          title={favorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}
        >
          {favorito ? '★' : '☆'}
        </button>
      )}

      {/* Sale de la bola y sobresale por encima del nombre. */}
      <img className="card-img" src={imagen} alt={nombre} loading="lazy" />

      {/* Al abrirse la bola solo se presenta al Pokémon: sus características
          se ven al hacer clic, en el modal. */}
      <h2 className="card-nombre">{nombre}</h2>

      {abierto && (
        <ModalEleccion pokemon={pokemon} onCerrar={() => setAbierto(false)} />
      )}
    </article>
  )
}

export default PokemonCard
