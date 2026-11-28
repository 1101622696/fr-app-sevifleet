import { Notify } from 'quasar'
import { api } from 'src/services/api'
import { registrarProcesador } from 'src/services/procesadores'
import { leerArchivo } from 'src/services/archivosLocales'
import { subirConUrlFirmada } from 'src/services/subidaFirmada'
import { cacheLocal } from 'src/services/almacen'
import { useCatalogosStore } from 'src/stores/catalogos'
import { codigoDeError } from 'src/utils/errores'

// Envío de un preoperacional (lo ejecuta la cola cuando hay señal):
// 1. Pide URLs firmadas y sube las fotos y la firma directo a Supabase.
//    Cada archivo subido queda anotado: con señal débil, el siguiente intento
//    solo sube lo que faltó.
// 2. Registra el preoperacional. Si el backend ya lo tenía (reintento), responde
//    con el existente y no se duplica.

const clave = (a) => `${a.tipo}-${a.orden}`

registrarProcesador('preoperacional', async (item, { guardarProgreso }) => {
  let p = { ...item.payload }
  const subidos = new Set(p._subidos ?? [])
  const faltan = p._archivos.filter((a) => !subidos.has(clave(a)))

  // --- 1. Archivos ---
  if (faltan.length > 0) {
    const novedades = p._archivos.filter((a) => a.tipo === 'novedad').length
    const { data } = await api.post('/preoperacionales/archivos/urls-subida', { uuidCliente: p.uuidCliente, novedades })

    if (!data.yaRegistrado) {
      for (const destino of data.archivos) {
        const local = p._archivos.find((a) => a.tipo === destino.tipo && a.orden === destino.orden)
        if (!local || subidos.has(clave(local))) continue

        const blob = await leerArchivo(local.ruta, destino.contentType)
        if (!blob) {
          const error = new Error(`La foto "${local.tipo}" ya no está en el celular. Descarta este registro y haz el preoperacional de nuevo.`)
          error.reintentable = false
          throw error
        }

        await subirConUrlFirmada(destino.signedUrl, blob, destino.contentType)
        subidos.add(clave(local))
        p = { ...p, _subidos: [...subidos] }
        await guardarProgreso(p)
      }
    }
  }

  // --- 2. Registro ---
  // eslint-disable-next-line no-unused-vars
  const { _archivos, _subidos, _resumen, ...cuerpo } = p
  let respuesta
  try {
    respuesta = (await api.post('/preoperacionales', cuerpo)).data
  } catch (error) {
    // El servidor no encontró algún archivo: en el siguiente intento se suben todos otra vez
    if (codigoDeError(error) === 'ARCHIVOS_FALTANTES') await guardarProgreso({ ...p, _subidos: [] })
    throw error
  }

  // La solicitud usada ya quedó completada: se quita de las aprobadas guardadas
  if (cuerpo.solicitudId) {
    const catalogos = useCatalogosStore()
    catalogos.solicitudes = catalogos.solicitudes.filter((s) => s.id !== cuerpo.solicitudId)
    await cacheLocal.guardar('solicitudes', catalogos.solicitudes).catch(() => {})
  }

  const { consecutivo, resultado } = respuesta.preoperacional
  Notify.create({
    type: resultado === 'no_conforme' ? 'warning' : 'positive',
    message: `Preoperacional ${_resumen?.placa ?? ''} enviado · N.° ${consecutivo}`,
    caption:
      resultado === 'no_conforme'
        ? 'Se reportó una falla crítica: el administrador ya fue alertado.'
        : respuesta.advertencias?.join(' ') || undefined,
    timeout: 5000,
  })
})
