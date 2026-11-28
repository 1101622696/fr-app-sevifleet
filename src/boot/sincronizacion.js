import { defineBoot } from '#q-app/wrappers'
import { watch } from 'vue'
import { App } from '@capacitor/app'
import { api } from 'src/services/api'
import { iniciarAlmacen } from 'src/services/almacen'
import { registrarProcesador } from 'src/services/procesadores'
import { useAuthStore } from 'src/stores/auth'
import { useRedStore } from 'src/stores/red'
import { useSincronizacionStore } from 'src/stores/sincronizacion'
import { useCatalogosStore } from 'src/stores/catalogos'
import { esNativo } from 'src/utils/plataforma'
// Registra cómo se envía cada tipo de registro de la cola (preoperacional, ronda...)
import 'src/procesadores'

const INTERVALO_MS = 60 * 1000

export default defineBoot(async ({ store }) => {
  const auth = useAuthStore(store)
  const red = useRedStore(store)
  const sincronizacion = useSincronizacionStore(store)
  const catalogos = useCatalogosStore(store)

  await red.iniciar()
  try {
    await iniciarAlmacen()
    await Promise.all([sincronizacion.iniciar(), catalogos.cargarDesdeCache()])
  } catch (error) {
    console.error('No se pudo abrir el almacenamiento local:', error)
  }

  // Solo en desarrollo: un tipo de registro de prueba para ensayar la cola
  if (process.env.DEV) {
    registrarProcesador('prueba', () => api.get('/usuarios/perfil/me'))
  }

  const alHaberConexion = ({ forzarCatalogos = false } = {}) => {
    if (!auth.isAuthenticated || !red.conectado) return
    sincronizacion.procesar()
    catalogos.actualizar({ forzar: forzarCatalogos })
  }

  // Volvió la señal
  watch(
    () => red.conectado,
    (conectado) => conectado && alHaberConexion(),
  )

  // Entró (login) o renovó la sesión después de estar sin conexión
  watch(
    () => auth.accessToken,
    (actual, anterior) => {
      if (actual && !anterior) alHaberConexion({ forzarCatalogos: true })
    },
  )

  // La app vuelve al primer plano
  if (esNativo) App.addListener('resume', () => alHaberConexion())

  // Reintento periódico mientras haya pendientes
  setInterval(() => {
    if (sincronizacion.pendientes.length > 0) alHaberConexion()
  }, INTERVALO_MS)

  alHaberConexion()
})
