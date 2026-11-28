import { ref } from 'vue'
import { api } from 'src/services/api'

// Lista de sucursales para los selectores (se pide una vez por sesión)
const sucursales = ref([])
let pedido = null

export default function useSucursales() {
  const cargar = async ({ forzar = false } = {}) => {
    if (forzar) pedido = null
    pedido ??= api
      .get('/sucursales')
      .then(({ data }) => {
        sucursales.value = Array.isArray(data) ? data : (data.datos ?? [])
      })
      .catch(() => {
        pedido = null
      })
    return pedido
  }

  const opciones = () => sucursales.value.map((s) => ({ label: s.nombre, value: s.id }))

  return { sucursales, cargar, opciones }
}
