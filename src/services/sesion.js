const CLAVE = 'estudiante'

export function guardarSesion(estudiante) {
  localStorage.setItem(CLAVE, JSON.stringify(estudiante))
}

export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE))
  } catch {
    // El valor guardado quedó corrupto: lo tratamos como si no hubiera sesión.
    return null
  }
}

export function borrarSesion() {
  localStorage.removeItem(CLAVE)
}
