import { defineStore } from 'pinia'
import axios from 'axios'
import { ref } from 'vue'
import { Notify } from 'quasar'

export const useUsuariosStore = defineStore('usuarios', () => {
  const usuarios = ref([])
  const loading = ref(false)

  const listar = async () => {
    loading.value = true
    try {
      const { data } = await axios.get('/api/usuarios')
      usuarios.value = data
    } catch (error) {
      console.log(error)
      Notify.create({ type: 'negative', message: 'Error al cargar usuarios' })
    } finally {
      loading.value = false
    }
  }

  const listarById = async (id) => {
    loading.value = true
    try {
      const { data } = await axios.get(`/api/usuarios/${id}`)
      return data
    } catch (error) {
      console.log(error)
      Notify.create({
        type: 'negative',
        message: 'Error al cargar el usuario',
      })
      throw error
    } finally {
      loading.value = false
    }
  }

  const crear = async (payload) => {
    const { data } = await axios.post('/api/usuarios', payload)
    usuarios.value.push(data)
    return data
  }

  const editar = async (id, payload) => {
    const { data } = await axios.put(`/api/usuarios/${id}`, payload)
    const index = usuarios.value.findIndex((u) => u.id === id)
    if (index !== -1) {
      usuarios.value[index] = data
    }
    return data
  }

  const cambiarPassword = async (id, payload) => {
    await axios.patch(`/api/usuarios/${id}/password`, payload)
  }

  const desactivar = async (id) => {
    const { data } = await axios.patch(`/api/usuarios/${id}/desactivar`)

    const index = usuarios.value.findIndex((u) => u.id === id)
    if (index !== -1) {
      usuarios.value[index] = data
    }

    return data
  }

  return { usuarios, loading, listar, listarById, crear, editar, cambiarPassword, desactivar }
})
