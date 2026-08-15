// Las claves son las que devuelve la PokeAPI en `tipos`.
export const TIPOS = [
  { clave: 'grass', etiqueta: 'Planta', icono: '/tipo-grass.png' },
  { clave: 'fire', etiqueta: 'Fuego', icono: '/tipo-fire.png' },
  { clave: 'water', etiqueta: 'Agua', icono: '/tipo-water.png' },
  { clave: 'flying', etiqueta: 'Volador', icono: '/tipo-flying.png' },
  { clave: 'poison', etiqueta: 'Veneno', icono: '/tipo-poison.png' },
]

function FiltroTipos({ activos, onAlternar, onLimpiar }) {
  return (
    <div className="filtros">
      {TIPOS.map((tipo) => {
        const activo = activos.includes(tipo.clave)

        return (
          <button
            key={tipo.clave}
            type="button"
            className={`filtro ${activo ? 'activo' : ''}`}
            onClick={() => onAlternar(tipo.clave)}
            aria-pressed={activo}
          >
            <img src={tipo.icono} alt="" />
            {tipo.etiqueta}
          </button>
        )
      })}

      {activos.length > 0 && (
        <button type="button" className="btn-secundario" onClick={onLimpiar}>
          Quitar filtros
        </button>
      )}
    </div>
  )
}

export default FiltroTipos
