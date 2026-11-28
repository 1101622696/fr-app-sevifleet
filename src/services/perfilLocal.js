import { Preferences } from '@capacitor/preferences'

// Datos básicos del usuario (no sensibles) guardados en el celular.
// Sirven para abrir la app SIN señal: con el refresh token en el Keystore y este
// perfil, el conductor entra en modo sin conexión y puede hacer su preoperacional.
const CLAVE = 'perfil'

export const guardarPerfil = async (usuario) => {
  const { id, cedula, nombre, email, rol } = usuario
  await Preferences.set({ key: CLAVE, value: JSON.stringify({ id, cedula, nombre, email, rol }) })
}

export const leerPerfil = async () => {
  try {
    const { value } = await Preferences.get({ key: CLAVE })
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export const borrarPerfil = () => Preferences.remove({ key: CLAVE })
