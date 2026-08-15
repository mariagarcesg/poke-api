// Preferencias de visualización, compartidas por todas las vistas.
const CLAVE_MOSTRAR_TODO = 'mostrarTodo'

export function leerMostrarTodo() {
  return localStorage.getItem(CLAVE_MOSTRAR_TODO) === 'true'
}

export function guardarMostrarTodo(valor) {
  localStorage.setItem(CLAVE_MOSTRAR_TODO, String(valor))
}
