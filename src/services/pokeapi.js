// El frontend ya no habla con la PokeAPI: consulta al backend, que es quien
// la llama, normaliza los datos y cachea las respuestas. Aquí solo quedan
// las rutas.
import { pedir } from './api.js'

export const POR_PAGINA = 20
export const MAX_RESULTADOS = 12

export function getPokemon(query) {
  const nombre = String(query).trim().toLowerCase()

  return pedir(`/pokemon/${encodeURIComponent(nombre)}`)
}

export function getCatalogo(pagina = 1) {
  return pedir(`/catalogo?pagina=${pagina}`)
}

// Búsqueda en vivo: una sola petición por pausa de tecleo, en vez de una por
// cada Pokémon que se va a pintar.
export async function buscarPokemones(query, limite = MAX_RESULTADOS) {
  const texto = query.trim()
  if (!texto) return []

  return pedir(`/buscar?q=${encodeURIComponent(texto)}&limite=${limite}`)
}

export function getEvoluciones(id) {
  return pedir(`/pokemon/${id}/evoluciones`)
}
