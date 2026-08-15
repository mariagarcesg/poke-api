
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function pedir(ruta, opciones) {
  let res

  try {
    res = await fetch(`${API_URL}${ruta}`, opciones)
  } catch {
    // Aquí no hay respuesta: o el servidor está apagado, o no hay red, o
    // CORS bloqueó la petición.
    throw new Error('No se pudo conectar con la API. ¿Está encendida?')
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    // `detail` es el campo con el que FastAPI manda sus errores.
    throw new Error(data?.detail ?? `La API respondió ${res.status}`)
  }

  return data
}

export function enviar(ruta, cuerpo) {
  return pedir(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
}
