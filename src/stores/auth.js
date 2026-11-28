import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { Network } from '@capacitor/network'
import { api } from 'src/services/api'
import { guardarRefreshToken, obtenerRefreshToken, borrarRefreshToken } from 'src/services/secureStorage'
import { guardarPerfil, leerPerfil, borrarPerfil } from 'src/services/perfilLocal'
import { esNativo } from 'src/utils/plataforma'

// Sesión:
// - accessToken: solo en memoria (vence en 15 min).
// - refreshToken: en el Keystore (APK) o sessionStorage (web). Nunca en memoria del store.
// - usuario: en memoria + copia básica en Preferences para abrir sin señal.
//
// "Modo sin conexión": el celular tiene sesión guardada pero no hay red para renovarla.
// El conductor puede seguir trabajando; cuando vuelve la señal, la sesión se renueva sola.
// La sesión SOLO se cierra cuando el servidor la rechaza (401), nunca por falta de red.

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref(null)
  const usuario = ref(null)
  const modoSinConexion = ref(false)

  // Primer ingreso: el login devuelve este token en vez de la sesión
  const tokenCambioPassword = ref(null)
  const usuarioCambio = ref(null)

  const isAuthenticated = computed(() => !!usuario.value && (!!accessToken.value || modoSinConexion.value))
  const rol = computed(() => usuario.value?.rol ?? null)
  const esAdmin = computed(() => rol.value === 'administrador')
  // En el APK todos entran a la vista de conductor; en la web el admin entra al panel
  const rutaInicio = computed(() => (esAdmin.value && !esNativo ? '/admin' : '/app'))

  const aplicarSesion = async (datos) => {
    accessToken.value = datos.accessToken
    usuario.value = datos.usuario
    modoSinConexion.value = false
    tokenCambioPassword.value = null
    usuarioCambio.value = null
    await guardarRefreshToken(datos.refreshToken)
    if (esNativo) await guardarPerfil(datos.usuario)
  }

  const cerrarSesionLocal = async () => {
    accessToken.value = null
    usuario.value = null
    modoSinConexion.value = false
    tokenCambioPassword.value = null
    usuarioCambio.value = null
    await borrarRefreshToken()
    await borrarPerfil()
  }

  // ---------------------------------------------------------------------
  // Refresh: UNA sola petición a la vez. Si varias peticiones vencen juntas,
  // todas esperan el mismo refresh (con rotación, dos refresh simultáneos
  // invalidarían la sesión).
  // Resultado: 'ok' | 'sin_red' | 'rechazada' | 'sin_sesion'
  // ---------------------------------------------------------------------
  let refrescoEnCurso = null

  const ejecutarRefresco = async ({ timeout } = {}) => {
    const refreshToken = await obtenerRefreshToken()
    if (!refreshToken) return 'sin_sesion'

    try {
      const { data } = await api.post('/auth/refresh', { refreshToken }, { _sinSesion: true, timeout })
      await aplicarSesion(data)
      return 'ok'
    } catch (error) {
      // Solo un 401 significa que la sesión ya no sirve. Sin red o con el servidor
      // caído (5xx) se conserva la sesión para reintentar después.
      if (error.response?.status === 401) {
        await cerrarSesionLocal()
        return 'rechazada'
      }
      if (usuario.value) modoSinConexion.value = true
      return 'sin_red'
    }
  }

  const refrescar = (opciones) => {
    refrescoEnCurso ??= ejecutarRefresco(opciones).finally(() => {
      refrescoEnCurso = null
    })
    return refrescoEnCurso
  }

  // Al abrir la app (boot/sesion.js)
  const iniciar = async () => {
    const refreshToken = await obtenerRefreshToken()
    if (!refreshToken) return

    const { connected } = await Network.getStatus()
    const resultado = connected ? await refrescar({ timeout: 8000 }) : 'sin_red'

    if (resultado === 'sin_red' && esNativo) {
      const perfil = await leerPerfil()
      if (perfil) {
        usuario.value = perfil
        modoSinConexion.value = true
      }
    }
  }

  // ---------------------------------------------------------------------
  // Acciones de la pantalla
  // ---------------------------------------------------------------------

  // Devuelve 'ok' o 'cambio_password'. Los errores se lanzan para que la página los muestre.
  const login = async (cedula, password) => {
    const { data } = await api.post('/auth/login', { cedula, password }, { _sinSesion: true })
    if (data.requiereCambioPassword) {
      tokenCambioPassword.value = data.tokenCambioPassword
      usuarioCambio.value = data.usuario
      return 'cambio_password'
    }
    await aplicarSesion(data)
    return 'ok'
  }

  const cambiarPasswordInicial = async (passwordNueva) => {
    const { data } = await api.post(
      '/auth/cambiar-password-inicial',
      { passwordNueva },
      { _sinSesion: true, headers: { Authorization: `Bearer ${tokenCambioPassword.value}` } },
    )
    await aplicarSesion(data)
  }

  const cancelarCambioPassword = () => {
    tokenCambioPassword.value = null
    usuarioCambio.value = null
  }

  // Cambio voluntario desde el perfil: el backend cierra las demás sesiones y entrega una nueva
  const cambiarPassword = async (passwordActual, passwordNueva) => {
    const { data } = await api.post('/auth/cambiar-password', { passwordActual, passwordNueva })
    await aplicarSesion(data)
  }

  const logout = async () => {
    const refreshToken = await obtenerRefreshToken()
    if (refreshToken) {
      // Si no hay red no importa: el token se borra del celular igual
      await api.post('/auth/logout', { refreshToken }, { _sinSesion: true, timeout: 5000 }).catch(() => {})
    }
    await cerrarSesionLocal()
  }

  return {
    accessToken,
    usuario,
    modoSinConexion,
    tokenCambioPassword,
    usuarioCambio,
    isAuthenticated,
    rol,
    esAdmin,
    rutaInicio,
    iniciar,
    refrescar,
    login,
    cambiarPasswordInicial,
    cancelarCambioPassword,
    cambiarPassword,
    logout,
    cerrarSesionLocal,
  }
})
