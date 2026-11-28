import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from 'src/services/api'
import { cacheLocal } from 'src/services/almacen'
import { useAuthStore } from './auth'
import { useRedStore } from './red'

// Datos que la app necesita para trabajar SIN señal. Se descargan cuando hay red
// y quedan guardados en el celular:
// - vehiculos: catálogo liviano (placa, tipo, vencimientos, último kilometraje)
// - plantillas: formularios del preoperacional vigentes (moto y carro)
// - configuracion: parámetros GPS, límite de velocidad, vigencia del preoperacional
// - solicitudes: solicitudes aprobadas del usuario (para el preoperacional de carro)

const MAX_EDAD_MS = 30 * 60 * 1000 // con señal, se refrescan si tienen más de 30 minutos

const FUENTES = {
  vehiculos: { url: '/vehiculos/catalogo', extraer: (d) => d.vehiculos },
  plantillas: { url: '/preoperacionales/plantillas/activas', extraer: (d) => d },
  configuracion: { url: '/viajes/configuracion', extraer: (d) => d },
  solicitudes: { url: '/solicitudes/mias/aprobadas', extraer: (d) => d, delUsuario: true },
}

export const useCatalogosStore = defineStore('catalogos', () => {
  const vehiculos = ref([])
  const plantillas = ref([])
  const configuracion = ref(null)
  const solicitudes = ref([])
  const actualizadoEn = ref({}) // { vehiculos: ms, plantillas: ms, ... }
  const actualizando = ref(false)

  const destinos = { vehiculos, plantillas, configuracion, solicitudes }

  const vehiculoPorId = computed(() => new Map(vehiculos.value.map((v) => [v.id, v])))
  const plantillaDe = (tipoVehiculo) => plantillas.value.find((p) => p.tipoVehiculo === tipoVehiculo) ?? null
  const tieneDatos = computed(() => vehiculos.value.length > 0 && plantillas.value.length > 0)

  // Al abrir la app: lo guardado se muestra de inmediato, haya o no señal
  const cargarDesdeCache = async () => {
    for (const clave of Object.keys(FUENTES)) {
      try {
        const guardado = await cacheLocal.leer(clave)
        if (guardado) {
          destinos[clave].value = guardado.valor
          actualizadoEn.value = { ...actualizadoEn.value, [clave]: guardado.actualizadoEn }
        }
      } catch (error) {
        console.warn(`No se pudo leer ${clave} del celular`, error)
      }
    }
  }

  let enCurso = null

  const ejecutarActualizacion = async ({ forzar = false } = {}) => {
    const auth = useAuthStore()
    const red = useRedStore()
    if (!auth.isAuthenticated || !red.conectado) return

    const ahora = Date.now()
    const vencidas = Object.keys(FUENTES).filter((c) => forzar || !actualizadoEn.value[c] || ahora - actualizadoEn.value[c] > MAX_EDAD_MS)
    if (vencidas.length === 0) return

    actualizando.value = true
    try {
      // Cada fuente por separado: si una falla, las demás se guardan igual
      await Promise.allSettled(
        vencidas.map(async (clave) => {
          const { data } = await api.get(FUENTES[clave].url)
          const valor = FUENTES[clave].extraer(data)
          destinos[clave].value = valor
          await cacheLocal.guardar(clave, valor)
          actualizadoEn.value = { ...actualizadoEn.value, [clave]: Date.now() }
        }),
      )
    } finally {
      actualizando.value = false
    }
  }

  const actualizar = (opciones) => {
    enCurso ??= ejecutarActualizacion(opciones).finally(() => {
      enCurso = null
    })
    return enCurso
  }

  // Al cerrar sesión: se borra lo que es de la persona (sus solicitudes)
  const limpiarDatosDeUsuario = async () => {
    for (const [clave, fuente] of Object.entries(FUENTES)) {
      if (!fuente.delUsuario) continue
      destinos[clave].value = []
      delete actualizadoEn.value[clave]
      await cacheLocal.borrar(clave).catch(() => {})
    }
  }

  return {
    vehiculos,
    plantillas,
    configuracion,
    solicitudes,
    actualizadoEn,
    actualizando,
    vehiculoPorId,
    tieneDatos,
    plantillaDe,
    cargarDesdeCache,
    actualizar,
    limpiarDatosDeUsuario,
  }
})
