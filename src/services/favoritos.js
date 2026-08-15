
function clave(cedula) {
  return `favoritos:${cedula}`
}

export function leerFavoritos(cedula) {
  try {
    return JSON.parse(localStorage.getItem(clave(cedula))) ?? []
  } catch {
    // El valor guardado quedó corrupto: empezamos con la lista vacía.
    return []
  }
}

export function guardarFavoritos(cedula, favoritos) {
  localStorage.setItem(clave(cedula), JSON.stringify(favoritos))
}

// Devuelve una lista nueva con el Pokémon agregado o quitado.
// Guardamos el objeto completo para poder pintar la tarjeta sin volver
// a consultar la PokeAPI.
export function alternarFavorito(favoritos, pokemon) {
  return favoritos.some((f) => f.id === pokemon.id)
    ? favoritos.filter((f) => f.id !== pokemon.id)
    : [...favoritos, pokemon]
}
