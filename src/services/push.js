import { FirebaseMessaging } from '@capacitor-firebase/messaging'
import { esNativo } from 'src/utils/plataforma'

// Notificaciones push (solo APK). Pide permiso (Android 13+ lo exige), obtiene el
// token, lo registra en el backend y escucha cuando Firebase lo cambia.
let listenersInstalados = false

export const activarPush = async ({ registrar, alTocar }) => {
  if (!esNativo) return false
  try {
    const permiso = await FirebaseMessaging.requestPermissions()
    if (permiso.receive !== 'granted') return false

    const { token } = await FirebaseMessaging.getToken()
    if (token) await registrar(token)

    if (!listenersInstalados) {
      await FirebaseMessaging.addListener('tokenReceived', ({ token: nuevo }) => registrar(nuevo))
      await FirebaseMessaging.addListener('notificationActionPerformed', ({ notification }) =>
        alTocar(notification?.data ?? {}),
      )
      listenersInstalados = true
    }
    return true
  } catch (error) {
    console.warn('No se pudieron activar las notificaciones:', error)
    return false
  }
}

// A qué pantalla llevar al tocar una notificación
export const rutaParaNotificacion = (data, esAdmin) => {
  switch (data?.tipo) {
    case 'falla_critica':
      return esAdmin ? (data.preoperacionalId ? `/admin/preoperacionales/${data.preoperacionalId}` : '/admin/alertas') : '/app'
    case 'solicitud_creada':
      return esAdmin ? '/admin/solicitudes' : '/app/solicitudes'
    case 'solicitud_actualizada':
      return '/app/solicitudes'
    default:
      return esAdmin ? '/admin' : '/app'
  }
}
