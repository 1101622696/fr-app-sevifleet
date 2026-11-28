import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin'
import { esNativo } from 'src/utils/plataforma'

// Dónde vive el refresh token:
// - APK: Keystore de Android (cifrado por el sistema operativo).
// - Navegador (panel web): sessionStorage. Se borra al cerrar la pestaña: en un
//   computador compartido nadie queda con la sesión abierta. Nunca en localStorage.
const CLAVE = 'refreshToken'

export const guardarRefreshToken = async (token) => {
  try {
    if (esNativo) await SecureStoragePlugin.set({ key: CLAVE, value: token })
    else sessionStorage.setItem(CLAVE, token)
  } catch (error) {
    console.error('No se pudo guardar el refresh token:', error)
  }
}

export const obtenerRefreshToken = async () => {
  try {
    if (esNativo) {
      const { value } = await SecureStoragePlugin.get({ key: CLAVE })
      return value || null
    }
    return sessionStorage.getItem(CLAVE)
  } catch {
    return null // el plugin lanza error si la clave no existe
  }
}

export const borrarRefreshToken = async () => {
  try {
    if (esNativo) await SecureStoragePlugin.remove({ key: CLAVE })
    else sessionStorage.removeItem(CLAVE)
  } catch {
    // si no existía, no importa
  }
}

// Otros secretos (ej. el token GPS del plugin de ubicación). Mismo lugar seguro.
export const guardarSecreto = async (clave, valor) => {
  try {
    if (esNativo) await SecureStoragePlugin.set({ key: clave, value: valor })
    else sessionStorage.setItem(clave, valor)
  } catch (error) {
    console.error(`No se pudo guardar ${clave}:`, error)
  }
}

export const obtenerSecreto = async (clave) => {
  try {
    if (esNativo) return (await SecureStoragePlugin.get({ key: clave })).value || null
    return sessionStorage.getItem(clave)
  } catch {
    return null
  }
}

export const borrarSecreto = async (clave) => {
  try {
    if (esNativo) await SecureStoragePlugin.remove({ key: clave })
    else sessionStorage.removeItem(clave)
  } catch {
    // no existía
  }
}
