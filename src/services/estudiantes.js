import { enviar } from './api.js'

export async function login(cedula, password) {
  const data = await enviar('/login', { cedula, password })

  return data.estudiante
}
