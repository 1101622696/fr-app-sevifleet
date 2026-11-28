import { defineStore } from 'pinia'
import { ref } from 'vue'
import { Network } from '@capacitor/network'

// Estado de la red del celular. "conectado" significa que hay wifi o datos;
// no garantiza que el servidor responda (eso lo descubre cada petición).
export const useRedStore = defineStore('red', () => {
  const conectado = ref(true)
  const tipo = ref('unknown') // wifi | cellular | none | unknown

  const iniciar = async () => {
    const estado = await Network.getStatus()
    conectado.value = estado.connected
    tipo.value = estado.connectionType
    Network.addListener('networkStatusChange', (nuevo) => {
      conectado.value = nuevo.connected
      tipo.value = nuevo.connectionType
    })
  }

  return { conectado, tipo, iniciar }
})
