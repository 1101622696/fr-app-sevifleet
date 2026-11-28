import { useRouter } from 'vue-router'
import { api } from 'src/services/api'
import { useAuthStore } from 'src/stores/auth'
import { activarPush, rutaParaNotificacion } from 'src/services/push'

// Activa las notificaciones una vez que hay sesión con conexión (lo llaman los layouts)
export default function usePush() {
  const router = useRouter()
  const auth = useAuthStore()

  const iniciarPush = async () => {
    if (!auth.accessToken) return false
    return activarPush({
      registrar: (fcmToken) => api.post('/usuarios/registrar-token-fcm', { fcmToken }).catch(() => {}),
      alTocar: (data) => router.push(rutaParaNotificacion(data, auth.esAdmin)),
    })
  }

  return { iniciarPush }
}
