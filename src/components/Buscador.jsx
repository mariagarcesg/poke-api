// Ya no hay botón "Buscar": el resultado se filtra solo mientras se escribe,
// así que el input es todo el buscador. El form sigue existiendo para que
// Enter no recargue la página y para el rol de búsqueda.
function Buscador({ query, onQuery, cargando }) {
  return (
    <form
      className="busqueda"
      role="search"
      onSubmit={(e) => e.preventDefault()}
    >
      {/* Decorativo: sin texto alternativo para no repetirle nada a un
          lector de pantalla. */}
      <img className="icono-pokegear" src="/pokegear.png" alt="" />

      <div className="campo-busqueda">
        <input
          type="text"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="pikachu, charizard, 25..."
          aria-label="Buscar Pokémon"
          autoComplete="off"
        />

        {/* La ✕ solo estorba cuando no hay nada escrito. */}
        {query && (
          <button
            type="button"
            className="limpiar-busqueda"
            onClick={() => onQuery('')}
            aria-label="Limpiar búsqueda"
          >
            ✕
          </button>
        )}
      </div>

      {/* Hueco fijo: el aviso aparece y desaparece sin mover el input. */}
      <span className="estado-busqueda" aria-live="polite">
        {cargando ? '⏳' : ''}
      </span>
    </form>
  )
}

export default Buscador
