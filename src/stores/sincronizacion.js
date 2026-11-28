import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { colaLocal } from 'src/services/almacen'
import { obtenerProcesador } from 'src/services/procesadores'
import { borrarArchivosDe } from 'src/services/archivosLocales'
import { esErrorDeRed, mensajeDeError, codigoDeError } from 'src/utils/errores'
import { useAuthStore } from './auth'
import { useRedStore } from './red'

// Cola de sincronización: todo lo que el conductor hace se guarda primero aquí
// y se envía cuando hay señal.
//
// Reglas:
// - Orden de llegada (FIFO). Un ítem con "dependeDe" espera a que ese otro se envíe
//   (ej. la ronda espera a su preoperacional).
// - Error de red o del servidor (5xx, 401, 429): se reintenta con espera creciente.
// - Rechazo del servidor (otro 4xx): queda "rechazado" con el motivo, para que el
//   conductor lo vea. No se reintenta solo.
// - Cada ítem pertenece a un usuario: solo se envía con la sesión de ese usuario.

const ESPERAS_MS = [30, 60, 120, 300, 600, 900].map((s) => s * 1000) // 30 s ... 15 min
// APP_DESACTUALIZADA: lo pendiente NO se pierde; se envía cuando instalen la versión nueva
const CODIGOS_REINTENTABLES = ['PREOPERACIONAL_NO_SINCRONIZADO', 'ARCHIVOS_FALTANTES', 'JOB_EN_EJECUCION', 'APP_DESACTUALIZADA']

export const esReintentable = (error) => {
  if (error?.reintentable === true) return true
  if (error?.reintentable === false) return false
  if (esErrorDeRed(error)) return true
  const status = error?.response?.status
  if (!status) return true
  if (status >= 500 || [401, 408, 429].includes(status)) return true
  return CODIGOS_REINTENTABLES.includes(codigoDeError(error))
}

export const useSincronizacionStore = defineStore('sincronizacion', () => {
  const items = ref([])
  const sincronizando = ref(false)
  const ultimaSincronizacion = ref(null)

  const usuarioId = () => useAuthStore().usuario?.id ?? null

  const delUsuario = computed(() => items.value.filter((i) => i.usuarioId === usuarioId()))
  const pendientes = computed(() => delUsuario.value.filter((i) => i.estado !== 'rechazado'))
  const rechazados = computed(() => delUsuario.value.filter((i) => i.estado === 'rechazado'))
  // Ítems de otra persona que usó este celular (no se pueden enviar con esta sesión)
  const deOtrosUsuarios = computed(() => items.value.filter((i) => i.usuarioId !== usuarioId()))

  const recargar = async () => {
    items.value = await colaLocal.listar()
  }

  const iniciar = async () => {
    await colaLocal.resetearEnviando()
    await recargar()
  }

  /**
   * Agrega un registro a la cola y trata de enviarlo de una vez si hay señal.
   * @param {{ tipo: string, uuid: string, descripcion: string, payload: object, dependeDe?: string }} registro
   */
  const encolar = async (registro) => {
    const existente = await colaLocal.obtenerPorUuid(registro.uuid)
    if (!existente) {
      await colaLocal.insertar({ ...registro, usuarioId: usuarioId() })
    }
    await recargar()
    procesar()
  }

  // ---------------------------------------------------------------------
  // Envío. Una sola ejecución a la vez.
  // ---------------------------------------------------------------------
  let enCurso = null

  const ejecutar = async () => {
    const auth = useAuthStore()
    const red = useRedStore()
    if (!auth.isAuthenticated || !red.conectado) return

    sincronizando.value = true
    try {
      const todos = await colaLocal.listar()
      const sinEnviar = new Set(todos.map((i) => i.uuid))
      const ahora = Date.now()

      for (const item of todos) {
        if (item.estado === 'rechazado' || item.usuarioId !== auth.usuario?.id) continue
        if (item.proximoIntento > ahora) continue
        if (item.dependeDe && sinEnviar.has(item.dependeDe)) continue

        const procesador = obtenerProcesador(item.tipo)
        if (!procesador) continue

        await colaLocal.actualizar(item.id, { estado: 'enviando' })
        await recargar()

        try {
          await procesador(item, {
            guardarProgreso: async (payload) => {
              item.payload = payload
              await colaLocal.actualizar(item.id, { payload })
            },
          })
          await colaLocal.eliminar(item.id)
          await borrarArchivosDe(item.uuid)
          sinEnviar.delete(item.uuid)
        } catch (error) {
          const intentos = item.intentos + 1
          if (esReintentable(error)) {
            await colaLocal.actualizar(item.id, {
              estado: 'pendiente',
              intentos,
              proximoIntento: Date.now() + ESPERAS_MS[Math.min(intentos - 1, ESPERAS_MS.length - 1)],
              ultimoError: mensajeDeError(error, error?.message),
            })
            // Sin red no tiene sentido seguir con los demás
            if (esErrorDeRed(error)) break
          } else {
            await colaLocal.actualizar(item.id, {
              estado: 'rechazado',
              intentos,
              ultimoError: mensajeDeError(error, error?.message),
            })
          }
        }
        await recargar()
      }
      ultimaSincronizacion.value = Date.now()
    } finally {
      sincronizando.value = false
      await recargar()
    }
  }

  const procesar = () => {
    enCurso ??= ejecutar().finally(() => {
      enCurso = null
    })
    return enCurso
  }

  // Reintentar ya (ignora la espera); sirve también para un rechazado tras corregir algo
  const reintentar = async (id) => {
    await colaLocal.actualizar(id, { estado: 'pendiente', proximoIntento: 0 })
    await recargar()
    return procesar()
  }

  const reintentarTodo = async () => {
    for (const item of pendientes.value) await colaLocal.actualizar(item.id, { proximoIntento: 0 })
    await recargar()
    return procesar()
  }

  // Borra el registro y sus fotos del celular. NO se puede deshacer.
  const descartar = async (id) => {
    const item = items.value.find((i) => i.id === id)
    if (!item) return
    await colaLocal.eliminar(id)
    await borrarArchivosDe(item.uuid)
    await recargar()
  }

  return {
    items,
    sincronizando,
    ultimaSincronizacion,
    pendientes,
    rechazados,
    deOtrosUsuarios,
    iniciar,
    recargar,
    encolar,
    procesar,
    reintentar,
    reintentarTodo,
    descartar,
  }
})
