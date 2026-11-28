import BackgroundGeolocation from '@transistorsoft/capacitor-background-geolocation'
import { esNativo } from 'src/utils/plataforma'

// Envoltura del plugin Transistorsoft. El plugin:
// - captura un punto cada N metros (20 por defecto) y se detiene solo cuando la moto está quieta;
// - guarda los puntos en SU PROPIA base de datos nativa (sobreviven a cierres y reinicios);
// - los envía por lotes con su HTTP nativo, aunque la pantalla esté apagada.
//
// Cada punto lleva extras.viajeId: así un punto que se envía días después llega a su ronda.
// IMPORTANTE: el plugin borra los puntos apenas el servidor responde 2xx. Si se enviaran
// antes de que exista la ronda en el servidor, se descartarían. Por eso el envío
// automático se apaga mientras haya alguna ronda sin confirmar.

const URL_PUNTOS = `${process.env.API_URL}/api/viajes/puntos-lote`

export const gpsDisponible = esNativo

// Puntos por lote: aprox. los que se capturan en el intervalo de envío (moto a ~25 km/h)
const umbralEnvio = (distanciaFiltroM, intervaloEnvioSegundos) =>
  Math.max(5, Math.round((intervaloEnvioSegundos * 7) / distanciaFiltroM))

export const construirConfig = ({ viajeId = null, tokenGps = null, envioActivo = false, distanciaFiltroM = 20, intervaloEnvioSegundos = 60 }) => ({
  // Captura
  desiredAccuracy: BackgroundGeolocation.DESIRED_ACCURACY_HIGH,
  distanceFilter: distanciaFiltroM,
  stopTimeout: 5, // minutos quieta antes de pausar la captura
  stopOnTerminate: false, // sigue aunque cierren la app
  startOnBoot: true, // y si se reinicia el celular a mitad de ronda
  // Android permite seguir en segundo plano con el servicio en primer plano (notificación fija),
  // sin pedir "ubicación todo el tiempo"
  locationAuthorizationRequest: 'WhenInUse',
  notification: {
    title: 'Ronda en curso',
    text: 'Registrando tu recorrido. Toca para abrir la app.',
  },

  // Envío
  url: URL_PUNTOS,
  method: 'POST',
  httpRootProperty: 'puntos',
  batchSync: true,
  maxBatchSize: 200,
  autoSync: envioActivo && !!tokenGps,
  autoSyncThreshold: umbralEnvio(distanciaFiltroM, intervaloEnvioSegundos),
  headers: tokenGps ? { Authorization: `Bearer ${tokenGps}` } : {},
  extras: viajeId ? { viajeId } : {},
  maxDaysToPersist: 7,

  logLevel: process.env.DEV ? BackgroundGeolocation.LOG_LEVEL_VERBOSE : BackgroundGeolocation.LOG_LEVEL_WARNING,
  debug: false,
})

// Se llama en CADA arranque de la app (lo exige el plugin). Con reset (por defecto),
// la configuración se reconstruye desde el estado guardado de la ronda.
export const prepararGps = async (opciones) => {
  if (!esNativo) return null
  return BackgroundGeolocation.ready(construirConfig(opciones))
}

export const actualizarConfig = (opciones) => (esNativo ? BackgroundGeolocation.setConfig(construirConfig(opciones)) : null)

export const empezarCaptura = async () => {
  if (!esNativo) return
  await BackgroundGeolocation.resetOdometer()
  await BackgroundGeolocation.start()
  await BackgroundGeolocation.changePace(true) // empieza a capturar ya, sin esperar a detectar movimiento
}

// Tras un cierre forzado o un reinicio: sigue la misma ronda (no reinicia la distancia)
export const reanudarCaptura = async () => {
  await BackgroundGeolocation.start()
  await BackgroundGeolocation.changePace(true)
}

export const detenerCaptura = () => (esNativo ? BackgroundGeolocation.stop() : null)

export const estadoGps = () => BackgroundGeolocation.getState()

export const odometroKm = async () => !esNativo ? 0 : Math.round(((await BackgroundGeolocation.getOdometer()) / 1000) * 100) / 100

export const puntosSinEnviar = () => (esNativo ? BackgroundGeolocation.getCount() : Promise.resolve(0))

// Envía lo pendiente ahora (no falla si no hay red: el plugin reintenta después)
export const enviarPendientes = async () => {
  if (!esNativo) return
  try {
    await BackgroundGeolocation.sync()
  } catch {
    // sin red o sin token: queda para después
  }
}

export const alRecibirPunto = (callback) => BackgroundGeolocation.onLocation(callback, () => {})
export const alResponderServidor = (callback) => BackgroundGeolocation.onHttp(callback)

// --- Permisos y ajustes del celular ---

export const estadoPermisos = async () => {
  if (!esNativo) return null
  const proveedor = await BackgroundGeolocation.getProviderState()
  return {
    gpsEncendido: proveedor.gps || proveedor.enabled,
    autorizado: [BackgroundGeolocation.AUTHORIZATION_STATUS_ALWAYS, BackgroundGeolocation.AUTHORIZATION_STATUS_WHEN_IN_USE].includes(proveedor.status),
  }
}

export const pedirPermisoUbicacion = () => BackgroundGeolocation.requestPermission()

// Pantalla de Android para quitar la optimización de batería a la app
export const abrirOptimizacionBateria = async () => {
  const solicitud = await BackgroundGeolocation.deviceSettings.showIgnoreBatteryOptimizations()
  return BackgroundGeolocation.deviceSettings.show(solicitud)
}

// Ajustes propios del fabricante (Xiaomi, Huawei, Oppo, Samsung...), si el celular los tiene
export const abrirAjustesFabricante = async () => {
  const solicitud = await BackgroundGeolocation.deviceSettings.showPowerManager()
  return BackgroundGeolocation.deviceSettings.show(solicitud)
}
