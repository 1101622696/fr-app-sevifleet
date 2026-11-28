import { defineStore } from 'pinia'
import axios from 'axios'
import { ref } from 'vue'
import { Notify } from 'quasar'

export const useVehiculosStore = defineStore('vehiculos', () => {
  const vehiculos = ref([])
  const loading = ref(false)

  const listar = async () => {
    loading.value = true
    try {
      const { data } = await axios.get('/api/vehiculos')
      vehiculos.value = data
    } catch (error) {
      console.log(error)
      Notify.create({ type: 'negative', message: 'Error al cargar vehículos' })
    } finally {
      loading.value = false
    }
  }

  const listarById = async (id) => {
    loading.value = true
    try {
      const { data } = await axios.get(`/api/vehiculos/${id}`)
      return data
    } catch (error) {
      console.log(error)
      Notify.create({
        type: 'negative',
        message: 'Error al cargar el vehículo',
      })
      throw error
    } finally {
      loading.value = false
    }
  }

  const crear = async (payload) => {
    const { data } = await axios.post('/api/vehiculos', payload)
    vehiculos.value.push(data)
    return data
  }

  const editar = async (id, payload) => {
    const { data } = await axios.put(`/api/vehiculos/${id}`, payload)
    const index = vehiculos.value.findIndex((v) => v.id === id)
    if (index !== -1) {
      vehiculos.value[index] = data
    }
    return data
  }

  const desactivar = async (id) => {
    const { data } = await axios.patch(`/api/vehiculos/${id}/desactivar`)

    const index = vehiculos.value.findIndex((v) => v.id === id)
    if (index !== -1) {
      vehiculos.value[index] = data
    }

    return data
  }

  const cargaMasiva = async (archivo) => {
    const formData = new FormData()
    formData.append('archivo', archivo)

    const { data } = await axios.post('/api/vehiculos/carga-masiva', formData)
    return data
  }

  return { vehiculos, loading, listar, listarById, crear, editar, desactivar, cargaMasiva }
})
