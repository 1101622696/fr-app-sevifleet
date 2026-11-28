import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { Notify } from 'quasar'
import { cacheLocal } from 'src/services/almacen'
import { guardarSecreto, obtenerSecreto } from 'src/services/secureStorage'
import * as gps from 'src/services/gps'
import { hablar } from 'src/services/voz'
import { nuevoUuid } from 'src/utils/uuid'
import { fechaHora } from 'src/utils/formato'
import { useAuthStore } from './auth'
import { useCatalogosStore } from './catalogos'
import { useSincronizacionStore } from './sincronizacion'

// Ronda en moto (solo motos sin GPS físico):
// - Empezar: el GPS arranca de una vez (aunque no haya señal) y la ronda entra a la cola.
// - Mientras el servidor no confirme la ronda, los puntos se GUARDAN en el celular sin enviarse
//   (el plugin borra los puntos que el servidor acepta; si la ronda no existiera, se perderían).
// - Confirmada (procesador "iniciar_viaje"): se activa el envío automático.
// - Finalizar: se detiene el GPS y el cierre entra a la cola, detrás del inicio.
// Todo queda guardado en el celular para retomarlo si la app se cierra o el celular se reinicia.

const CLAVE_RONDA = 'ronda_activa'
const CLAVE_SIN_CONFIRMAR = 'rondas_sin_confirmar'
const CLAVE_PREOPS = 'preoperacionales_recientes'
const CLAVE_TOKEN = 'tokenGps'
const MENSAJE_VELOCIDAD = 'Exceso de velocidad. Por favor, reduzca la velocidad.'

export const useRondaStore = defineStore('ronda', () => {
  const ronda = ref(null) // { viajeId, usuarioId, vehiculoId, placa, horaInicio, preoperacionalUuid, maximaKmh }
  const sinConfirmar = ref([]) // viajeIds que el servidor todavía no conoce
  const velocidadKmh = ref(null)
  const distanciaKm = ref(0)
  const puntosPendientes = ref(0)
  const ultimoPuntoEn = ref(null)

  const activa = computed(() => !!ronda.value)
  const confirmada = computed(() => !!ronda.value && !sinConfirmar.value.includes(ronda.value.viajeId))

  const config = () => useCatalogosStore().configuracion ?? {}
  const limite = () => config().limiteVelocidadKmh ?? 60

  const guardarRonda = () => (ronda.value ? cacheLocal.guardar(CLAVE_RONDA, { ...ronda.value }) : cacheLocal.borrar(CLAVE_RONDA))
  const guardarSinConfirmar = () => cacheLocal.guardar(CLAVE_SIN_CONFIRMAR, [...sinConfirmar.value])

  const opcionesGps = async () => ({
    viajeId: ronda.value?.viajeId ?? null,
    tokenGps: await obtenerSecreto(CLAVE_TOKEN),
    envioActivo: sinConfirmar.value.length === 0,
    distanciaFiltroM: config().distanciaFiltroM ?? 20,
    intervaloEnvioSegundos: config().intervaloEnvioSegundos ?? 60,
  })

  const aplicarConfig = async () => gps.actualizarConfig(await opcionesGps())

  const actualizarPendientes = async () => {
    try {
      puntosPendientes.value = await gps.puntosSinEnviar()
    } catch {
      // el plugin aún no está listo
    }
  }

  // Envío manual (ej. al confirmar o al finalizar), solo si no hay rondas sin confirmar
  const enviarSiSePuede = async () => {
    if (sinConfirmar.value.length === 0) await gps.enviarPendientes()
    await actualizarPendientes()
  }

  // ---------------------------------------------------------------------
  // Aviso de voz: N puntos seguidos sobre el límite, con pausa entre avisos
  // ---------------------------------------------------------------------
  let excesosSeguidos = 0
  let ultimoAviso = 0

  const revisarVelocidad = (kmh) => {
    const minimo = config().puntosConsecutivosExceso ?? 3
    const pausaMs = (config().minutosEntreAlertasVelocidad ?? 2) * 60 * 1000
    excesosSeguidos = kmh != null && kmh > limite() ? excesosSeguidos + 1 : 0
    if (excesosSeguidos >= minimo && Date.now() - ultimoAviso > pausaMs) {
      ultimoAviso = Date.now()
      hablar(MENSAJE_VELOCIDAD)
    }
  }

  const alPunto = (punto) => {
    if (!ronda.value || punto.sample) return // "sample": lecturas de calibración que el plugin no guarda
    const ms = punto.coords?.speed
    const kmh = ms != null && ms >= 0 ? Math.round(ms * 3.6) : null
    velocidadKmh.value = kmh
    ultimoPuntoEn.value = Date.now()
    distanciaKm.value = Math.round(((punto.odometer ?? 0) / 1000) * 100) / 100
    puntosPendientes.value += 1
    if (kmh != null && kmh > (ronda.value.maximaKmh ?? 0)) {
      ronda.value.maximaKmh = kmh
      guardarRonda()
    }
    revisarVelocidad(kmh)
  }

  // Respuesta del servidor a un envío del plugin
  const alRespuestaHttp = async (respuesta) => {
    if (respuesta.success) {
      actualizarPendientes()
      return
    }
    if (![401, 403].includes(respuesta.status)) return
    // Token GPS vencido o inválido: se pide uno nuevo con la sesión normal (si hay señal)
    try {
      const { api } = await import('src/services/api')
      const { data } = await api.get('/viajes/token-gps')
      await guardarSecreto(CLAVE_TOKEN, data.tokenGps)
      await aplicarConfig()
    } catch {
      // sin red o sin sesión: se intenta en la próxima respuesta
    }
  }

  // ---------------------------------------------------------------------
  // Arranque de la app (boot/ronda.js)
  // ---------------------------------------------------------------------
  const iniciar = async () => {
    ronda.value = (await cacheLocal.leer(CLAVE_RONDA))?.valor ?? null
    sinConfirmar.value = (await cacheLocal.leer(CLAVE_SIN_CONFIRMAR))?.valor ?? []
    if (!gps.gpsDisponible) return

    const estado = await gps.prepararGps(await opcionesGps())
    gps.alRecibirPunto(alPunto)
    gps.alResponderServidor(alRespuestaHttp)

    if (ronda.value) {
      // La ronda seguía pero el GPS quedó apagado (ej. "Forzar detención"): se reanuda
      if (!estado?.enabled) await gps.reanudarCaptura()
      distanciaKm.value = await gps.odometroKm()
    } else if (estado?.enabled) {
      // GPS encendido sin ronda (no debería pasar): se apaga para no gastar batería
      await gps.detenerCaptura()
    }
    await actualizarPendientes()
  }

  // ---------------------------------------------------------------------
  // Preoperacionales recientes (para saber sin señal si hay uno vigente)
  // ---------------------------------------------------------------------
  const registrarPreoperacional = async ({ uuid, vehiculoId, realizadoEn }) => {
    const usuarioId = useAuthStore().usuario?.id
    const lista = (await cacheLocal.leer(CLAVE_PREOPS))?.valor ?? []
    const hace24h = Date.now() - 24 * 3600 * 1000
    const nueva = [{ uuid, vehiculoId, realizadoEn, usuarioId }, ...lista].filter((p) => new Date(p.realizadoEn).getTime() > hace24h)
    await cacheLocal.guardar(CLAVE_PREOPS, nueva)
  }

  // El más reciente del usuario para ese vehículo dentro de la vigencia, o null
  const preoperacionalVigente = async (vehiculoId) => {
    const horas = config().horasVigenciaPreoperacional ?? 12
    const usuarioId = useAuthStore().usuario?.id
    const lista = (await cacheLocal.leer(CLAVE_PREOPS))?.valor ?? []
    const desde = Date.now() - horas * 3600 * 1000
    return (
      lista
        .filter((p) => p.usuarioId === usuarioId && p.vehiculoId === vehiculoId && new Date(p.realizadoEn).getTime() > desde)
        .sort((a, b) => new Date(b.realizadoEn) - new Date(a.realizadoEn))[0] ?? null
    )
  }

  // ---------------------------------------------------------------------
  // Empezar, confirmar, rechazar, finalizar
  // ---------------------------------------------------------------------

  // preoperacional: el vigente guardado en el celular, o null (el servidor busca uno)
  const empezar = async ({ vehiculo, preoperacional }) => {
    if (ronda.value) throw new Error('Ya tienes una ronda en curso')

    const viajeId = nuevoUuid()
    const horaInicio = new Date().toISOString()
    ronda.value = {
      viajeId,
      usuarioId: useAuthStore().usuario?.id,
      vehiculoId: vehiculo.id,
      placa: vehiculo.placa,
      horaInicio,
      preoperacionalUuid: preoperacional?.uuid ?? null,
      maximaKmh: 0,
    }
    sinConfirmar.value = [...sinConfirmar.value, viajeId]
    await Promise.all([guardarRonda(), guardarSinConfirmar()])
    distanciaKm.value = 0
    velocidadKmh.value = null
    ultimoPuntoEn.value = null
    excesosSeguidos = 0

    // Primero la configuración (viajeId en los puntos, envío apagado), luego el GPS
    await aplicarConfig()
    await gps.empezarCaptura()

    // Si el preoperacional todavía está en la cola, la ronda espera a que ese se envíe primero
    const cola = useSincronizacionStore()
    const preopEnCola = preoperacional && cola.pendientes.some((i) => i.uuid === preoperacional.uuid)
    await cola.encolar({
      tipo: 'iniciar_viaje',
      uuid: viajeId,
      descripcion: `Inicio de ronda ${vehiculo.placa} · ${fechaHora(horaInicio)}`,
      dependeDe: preopEnCola ? preoperacional.uuid : null,
      payload: { id: viajeId, vehiculoId: vehiculo.id, preoperacionalUuid: preoperacional?.uuid ?? null, horaInicio },
    })
  }

  // Lo llama el procesador "iniciar_viaje" cuando el servidor registró la ronda
  const confirmar = async (viajeId, tokenGps) => {
    if (tokenGps) await guardarSecreto(CLAVE_TOKEN, tokenGps)
    sinConfirmar.value = sinConfirmar.value.filter((id) => id !== viajeId)
    await guardarSinConfirmar()
    await aplicarConfig()
    await enviarSiSePuede()
  }

  // El servidor rechazó la ronda (ej. no encontró preoperacional vigente)
  const rechazar = async (viajeId, mensaje) => {
    Notify.create({
      type: 'negative',
      message: 'La ronda no se pudo registrar',
      caption: mensaje,
      timeout: 0,
      actions: [{ label: 'Entendido', color: 'white' }],
    })
    if (ronda.value?.viajeId === viajeId) {
      await gps.detenerCaptura()
      ronda.value = null
      velocidadKmh.value = null
      await guardarRonda()
    }
    // Si ya se había finalizado, su cierre quedaría esperando para siempre: se quita
    const cola = useSincronizacionStore()
    const cierre = cola.items.find((i) => i.uuid === `fin-${viajeId}`)
    if (cierre) await cola.descartar(cierre.id)

    // Sus puntos se enviarán y el servidor los ignorará (no hay ronda); así no bloquean a las demás
    sinConfirmar.value = sinConfirmar.value.filter((id) => id !== viajeId)
    await guardarSinConfirmar()
    await aplicarConfig()
    await enviarSiSePuede()
  }

  const finalizar = async () => {
    if (!ronda.value) return
    const actual = { ...ronda.value }
    const horaFin = new Date().toISOString()
    const distancia = gps.gpsDisponible ? await gps.odometroKm() : distanciaKm.value

    await gps.detenerCaptura()

    await useSincronizacionStore().encolar({
      tipo: 'finalizar_viaje',
      uuid: `fin-${actual.viajeId}`,
      descripcion: `Fin de ronda ${actual.placa} · ${fechaHora(horaFin)}`,
      dependeDe: actual.viajeId, // si el inicio sigue en la cola, el cierre espera
      payload: {
        viajeId: actual.viajeId,
        horaFin,
        distanciaTotalKm: distancia,
        // Si la app se reinició en plena ronda la máxima puede estar incompleta: el servidor la recalcula con los puntos
        velocidadMaximaKmh: actual.maximaKmh || null,
      },
    })

    ronda.value = null
    velocidadKmh.value = null
    await guardarRonda()
    await aplicarConfig() // quita el viajeId de los extras
    await enviarSiSePuede()
  }

  return {
    ronda,
    activa,
    confirmada,
    sinConfirmar,
    velocidadKmh,
    distanciaKm,
    puntosPendientes,
    ultimoPuntoEn,
    limite,
    iniciar,
    actualizarPendientes,
    enviarSiSePuede,
    registrarPreoperacional,
    preoperacionalVigente,
    empezar,
    confirmar,
    rechazar,
    finalizar,
  }
})
