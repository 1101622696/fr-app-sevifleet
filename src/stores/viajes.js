import { defineStore } from 'pinia'
import axios from 'axios'
import { ref } from 'vue'
import { Notify } from 'quasar'

export const usedViajesStore = defineStore('dviajes', () => {
  const dviajes = ref([])
  const loading = ref(false)

  const listar = async () => {
    loading.value = true
    try {
      const { data } = await axios.get('/api/dviajes')
      dviajes.value = data
    } catch (error) {
      console.log(error)
      Notify.create({ type: 'negative', message: 'Error al cargar viajes' })
    } finally {
      loading.value = false
    }
  }

  const listarById = async (id) => {
    loading.value = true
    try {
      const { data } = await axios.get(`/api/dviajes/${id}`)
      dviajes.value = data
    } catch (error) {
      console.log(error)
      Notify.create({ type: 'negative', message: 'Error al cargar viajes' })
    } finally {
      loading.value = false
    }
  }

  const crear = async (payload) => {
    const { data } = await axios.post('/api/dviajes', payload)
    dviajes.value.push(data)
    return data
  }

  return { dviajes, loading, listar, listarById, crear }
})