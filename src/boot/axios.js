import { defineBoot } from '#q-app/wrappers'
import { api } from 'src/services/api'
import { useAuthStore } from 'src/stores/auth'
import { cargarVersionApp, versionApp, desactualizada } from 'src/services/versionApp'

// Interceptores de sesión:
// 1. Agrega el accessToken a cada petición.
// 2. Si una petición responde 401 (token vencido o ausente), renueva la sesión UNA vez
//    y la repite. Si la renovación es rechazada por el servidor, manda al login.
// 3. Si el backend exige cambiar la contraseña (403), manda a esa pantalla.
// 4. En el APK manda X-App-Version; si el backend responde 426 (versión vieja), manda a /actualizar.
//
// Las peticiones de auth (login, refresh, logout, cambio inicial) llevan { _sinSesion: true }
// para que no entren en este ciclo.
//
// IMPORTANTE: aquí NO hay spinner global. Con el GPS y la sincronización en segundo plano,
// un spinner por petición bloquearía la pantalla todo el tiempo. Cada pantalla muestra su carga.

export default defineBoot(async ({ router, store }) => {
  const auth = useAuthStore(store)
  await cargarVersionApp()

  api.interceptors.request.use(async (config) => {
    if (versionApp()) config.headers['X-App-Version'] = versionApp()
    if (config._sinSesion) return config

    // Abrió sin señal y ya volvió la red: renovar antes de la primera petición
    if (!auth.accessToken && auth.modoSinConexion) await auth.refrescar()

    if (auth.accessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${auth.accessToken}`
    }
    return config
  })

  api.interceptors.response.use(
    (respuesta) => respuesta,
    async (error) => {
      const config = error.config
      const status = error.response?.status
      const codigo = error.response?.data?.codigo

      if (status === 426 && codigo === 'APP_DESACTUALIZADA') {
        desactualizada.versionMinima = error.response.data.versionMinima
        desactualizada.urlDescarga = error.response.data.urlDescarga
        if (router.currentRoute.value.path !== '/actualizar') router.replace('/actualizar')
        return Promise.reject(error)
      }

      if (!config || config._sinSesion) return Promise.reject(error)

      if (status === 401 && !config._reintento) {
        config._reintento = true
        const resultado = await auth.refrescar()

        if (resultado === 'ok') {
          config.headers.Authorization = `Bearer ${auth.accessToken}`
          return api(config)
        }
        if (resultado === 'rechazada' || resultado === 'sin_sesion') {
          router.replace('/login')
        }
        // 'sin_red': se conserva la sesión; la pantalla muestra el error de conexión
      }

      if (status === 403 && codigo === 'CAMBIO_PASSWORD_REQUERIDO') {
        router.replace('/cambiar-password-inicial')
      }

      return Promise.reject(error)
    },
  )
})
