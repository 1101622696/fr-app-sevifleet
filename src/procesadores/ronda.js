import { Notify } from 'quasar'
import { api } from 'src/services/api'
import { registrarProcesador } from 'src/services/procesadores'
import { useRondaStore } from 'src/stores/ronda'
import { esReintentable } from 'src/stores/sincronizacion'
import { mensajeDeError } from 'src/utils/errores'

// Inicio de ronda: si el servidor la registra, se activa el envío de puntos.
// Si la rechaza (sin preoperacional vigente, moto no rastreable...), se detiene el GPS.
registrarProcesador('iniciar_viaje', async (item) => {
  const ronda = useRondaStore()
  try {
    const { data } = await api.post('/viajes', item.payload)
    await ronda.confirmar(item.payload.id, data.tokenGps)
    if (data.advertencias?.length) {
      Notify.create({ type: 'warning', message: data.advertencias.join(' '), timeout: 6000 })
    }
  } catch (error) {
    if (!esReintentable(error)) await ronda.rechazar(item.payload.id, mensajeDeError(error))
    throw error
  }
})

// Fin de ronda. El servidor es idempotente: si ya estaba finalizada (reintento) responde
// con la existente, y si el cierre automático la había cerrado, los datos de la app la reemplazan.
registrarProcesador('finalizar_viaje', async (item) => {
  const { viajeId, ...cuerpo } = item.payload
  await api.patch(`/viajes/${viajeId}/finalizar`, cuerpo)
  Notify.create({ type: 'positive', message: 'Ronda finalizada y enviada', timeout: 3000 })
})
