import { ref, reactive, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { mensajeDeError } from 'src/utils/errores'

// Tabla paginada en el servidor (q-table @request). El backend responde
// { datos, total, pagina, porPagina, totalPaginas }.
// filtros: objeto reactivo; al cambiar, vuelve a la página 1.
// url: texto o función (para rutas que cambian, ej. el mes del análisis).
export default function useTablaServidor(url, filtros, { porPagina = 20 } = {}) {
  const $q = useQuasar()
  const filas = ref([])
  const cargando = ref(false)
  const paginacion = ref({ page: 1, rowsPerPage: porPagina, rowsNumber: 0 })

  const limpiar = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== ''))

  const cargar = async (props) => {
    const { page, rowsPerPage } = props?.pagination ?? paginacion.value
    cargando.value = true
    try {
      const destino = typeof url === 'function' ? url() : url
      if (!destino) return
      const { data } = await api.get(destino, { params: { ...limpiar(filtros), pagina: page, porPagina: rowsPerPage } })
      filas.value = data.datos
      paginacion.value = { page: data.pagina, rowsPerPage: data.porPagina, rowsNumber: data.total }
    } catch (error) {
      $q.notify({ type: 'negative', message: mensajeDeError(error, 'No se pudo cargar la lista') })
    } finally {
      cargando.value = false
    }
  }

  let espera = null
  watch(
    () => ({ ...filtros }),
    () => {
      clearTimeout(espera)
      espera = setTimeout(() => cargar({ pagination: { ...paginacion.value, page: 1 } }), 300)
    },
    { deep: true },
  )

  return { filas, cargando, paginacion, cargar, alPedir: cargar }
}

// Atajo para crear los filtros
export const crearFiltros = (iniciales) => reactive({ ...iniciales })
